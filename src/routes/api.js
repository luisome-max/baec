const express = require('express');
const crypto = require('crypto');
const { getDb } = require('../config/database');
const { authenticateParticipant } = require('../middleware/auth');
const { calculateCognitiveProfile, determineLevel } = require('../utils/metrics');

const router = express.Router();
const VALID_MASCOTS = ['fox', 'panda', 'cat', 'owl', 'rabbit', 'axolotl'];
const VALID_GAMES = ['visual_search', 'cancellation', 'stroop', 'tracking', 'change_detection', 'time_pressure'];

router.post('/register', (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ error: 'El nombre completo es obligatorio (2 a 100 caracteres)' });
    }
    const rawAge = parseInt(req.body.age, 10);
    const age = Number.isInteger(rawAge) && rawAge >= 5 && rawAge <= 120 ? rawAge : null;
    const mascot = VALID_MASCOTS.includes(req.body.mascot) ? req.body.mascot : 'fox';
    const id = crypto.randomUUID();
    getDb().prepare('INSERT INTO participants (id, name, age, mascot) VALUES (?, ?, ?, ?)').run(id, name, age, mascot);
    res.json({ id, name, age, mascot, xp: 0, coins: 0, level: 1, levelName: 'Explorador Cognitivo' });
  } catch (err) {
    res.status(500).json({ error: 'No fue posible registrar el participante' });
  }
});

router.put('/participant/mascot', authenticateParticipant, (req, res) => {
  const mascot = req.body.mascot;
  if (!VALID_MASCOTS.includes(mascot)) return res.status(400).json({ error: 'Mascota invalida' });
  const info = getDb().prepare('UPDATE participants SET mascot = ? WHERE id = ?').run(mascot, req.participantId);
  if (info.changes === 0) return res.status(404).json({ error: 'Participante no encontrado' });
  res.json({ success: true, mascot });
});

router.get('/participant/:id', authenticateParticipant, (req, res) => {
  try {
    if (req.params.id !== req.participantId) return res.status(403).json({ error: 'Acceso restringido' });
    const db = getDb();
    const participant = db.prepare('SELECT * FROM participants WHERE id = ?').get(req.params.id);
    if (!participant) return res.status(404).json({ error: 'Participante no encontrado' });
    const results = db.prepare('SELECT * FROM game_results WHERE participant_id = ? ORDER BY completed_at').all(req.params.id);
    const achievements = db.prepare('SELECT * FROM achievements WHERE participant_id = ?').all(req.params.id);
    const rankRow = db.prepare('SELECT COUNT(*) AS ahead FROM participants WHERE xp > ?').get(participant.xp);
    const totalRow = db.prepare('SELECT COUNT(*) AS total FROM participants').get();
    const ranking = { position: rankRow.ahead + 1, total: totalRow.total };
    res.json({ participant, results, achievements, ranking, profile: calculateCognitiveProfile(results) });
  } catch (err) {
    res.status(500).json({ error: 'No fue posible obtener los datos' });
  }
});

router.post('/game-result', authenticateParticipant, (req, res) => {
  try {
    const db = getDb();
    const participant = db.prepare('SELECT * FROM participants WHERE id = ?').get(req.participantId);
    if (!participant) return res.status(404).json({ error: 'Participante no encontrado' });

    const body = req.body || {};
    if (!VALID_GAMES.includes(body.gameType)) return res.status(400).json({ error: 'Tipo de juego invalido' });

    const num = (value, min, max, fallback) => {
      const n = Number(value);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, n));
    };

    const levelReached = Math.round(num(body.levelReached, 1, 5, 1));
    const accuracy = num(body.accuracy, 0, 100, 0);
    const avgReactionTime = num(body.avgReactionTime, 0, 600000, 0);
    const errors = Math.round(num(body.errors, 0, 100000, 0));
    const omissions = Math.round(num(body.omissions, 0, 100000, 0));
    const totalTime = num(body.totalTime, 0, 86400, 0);
    const score = Math.round(num(body.score, 0, 100, 0));

    db.prepare(
      'INSERT INTO game_results (participant_id, game_type, level_reached, accuracy, avg_reaction_time, errors, omissions, total_time, score, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(req.participantId, body.gameType, levelReached, accuracy, avgReactionTime, errors, omissions, totalTime, score, JSON.stringify(body.details || {}));

    const xpEarned = Math.round(score * 1.5) + levelReached * 10;
    const coinsEarned = Math.round(score * 0.5) + (accuracy >= 90 ? 20 : 0);
    const newXp = participant.xp + xpEarned;
    const newCoins = participant.coins + coinsEarned;
    const levelInfo = determineLevel(newXp);
    const updatedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
    db.prepare("UPDATE participants SET xp = ?, coins = ?, level = ?, level_name = ?, last_active = ? WHERE id = ?")
      .run(newXp, newCoins, levelInfo.level, levelInfo.name, updatedAt, req.participantId);


    const newAchievements = unlockAchievements(db, req.participantId, { score, accuracy, levelReached });

    res.json({
      xpEarned, coinsEarned, newXp, newCoins, levelInfo, newAchievements,
      leveledUp: levelInfo.level > participant.level
    });
  } catch (err) {
    console.error('FALLO REAL AL GUARDAR:', err); res.status(500).json({ error: 'Detalle: ' + err.message });
  }
});

function unlockAchievements(db, participantId, performance) {
  const owned = new Set(
    db.prepare('SELECT achievement_key FROM achievements WHERE participant_id = ?').all(participantId).map(r => r.achievement_key)
  );
  const distinctGames = db.prepare('SELECT COUNT(DISTINCT game_type) AS n FROM game_results WHERE participant_id = ?').get(participantId).n;
  const totalPlays = db.prepare('SELECT COUNT(*) AS n FROM game_results WHERE participant_id = ?').get(participantId).n;

  const candidates = [
    { key: 'first_game', name: 'Primer Desafio', ok: totalPlays >= 1 },
    { key: 'perfect_score', name: 'Perfeccion Absoluta', ok: performance.accuracy >= 100 },
    { key: 'speed_demon', name: 'Velocidad Mental', ok: performance.score >= 90 },
    { key: 'level_3', name: 'Nivel Intermedio', ok: performance.levelReached >= 3 },
    { key: 'level_5', name: 'Nivel Maximo', ok: performance.levelReached >= 5 },
    { key: 'high_accuracy', name: 'Precision Quirurgica', ok: performance.accuracy >= 95 },
    { key: 'all_games', name: 'Explorador Completo', ok: distinctGames >= 6 },
    { key: 'dedicated', name: 'Dedicacion Total', ok: totalPlays >= 10 },
    { key: 'master_hidden', name: 'Maestro Oculto', ok: totalPlays >= 30 }
  ];

  const unlocked = [];
  const insert = db.prepare('INSERT OR IGNORE INTO achievements (participant_id, achievement_key) VALUES (?, ?)');
  candidates.forEach(c => {
    if (c.ok && !owned.has(c.key)) {
      insert.run(participantId, c.key);
      unlocked.push({ key: c.key, name: c.name });
    }
  });
  return unlocked;
}

router.get('/ranking', (req, res) => {
  try {
    const rows = getDb().prepare(
      'SELECT p.id, p.name, p.xp, p.level_name, p.mascot, COALESCE(AVG(g.score), 0) AS avg_score, COUNT(g.id) AS games_played FROM participants p LEFT JOIN game_results g ON p.id = g.participant_id GROUP BY p.id ORDER BY p.xp DESC LIMIT 50'
    ).all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'No fue posible obtener el ranking' });
  }
});

router.get('/certificate/:id', authenticateParticipant, (req, res) => {
  try {
    if (req.params.id !== req.participantId) return res.status(403).json({ error: 'Acceso restringido' });
    const db = getDb();
    const participant = db.prepare('SELECT * FROM participants WHERE id = ?').get(req.params.id);
    if (!participant) return res.status(404).json({ error: 'Participante no encontrado' });
    const results = db.prepare('SELECT * FROM game_results WHERE participant_id = ?').all(req.params.id);
    const achievements = db.prepare('SELECT * FROM achievements WHERE participant_id = ?').all(req.params.id);
    res.json({
      participant, results, achievements,
      profile: calculateCognitiveProfile(results),
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: 'No fue posible generar el certificado' });
  }
});

module.exports = router;