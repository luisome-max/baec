const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { getDb } = require('../config/database');
const { authenticateAdmin } = require('../middleware/auth');
const { calculateCognitiveProfile, GAME_LABELS } = require('../utils/metrics');

const router = express.Router();

router.post('/login', (req, res) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    const admin = getDb().prepare('SELECT * FROM admin_users WHERE username = ?').get(username);
    if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
      return res.status(401).json({ error: 'Credenciales invalidas' });
    }
    const token = jwt.sign(
      { id: admin.id, role: 'admin', username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.SESSION_EXPIRY || '24h' }
    );
    res.json({ token, username: admin.username });
  } catch (err) {
    res.status(500).json({ error: 'Error de autenticacion' });
  }
});

router.get('/participants', authenticateAdmin, (req, res) => {
  try {
    const db = getDb();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * pageSize;
    const search = String(req.query.search || '').trim();
    const allowedSort = ['name', 'xp', 'created_at', 'level', 'last_active'];
    const sortField = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'created_at';
    const sortOrder = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const where = search ? ' WHERE p.name LIKE ?' : '';
    const params = search ? ['%' + search + '%'] : [];

    const total = db.prepare('SELECT COUNT(*) AS total FROM participants p' + where).get(...params).total;
    const rows = db.prepare(
      'SELECT p.*, COUNT(g.id) AS games_played, COALESCE(AVG(g.score), 0) AS avg_score, COALESCE(AVG(g.accuracy), 0) AS avg_accuracy FROM participants p LEFT JOIN game_results g ON g.participant_id = p.id'
      + where + ' GROUP BY p.id ORDER BY p.' + sortField + ' ' + sortOrder + ' LIMIT ? OFFSET ?'
    ).all(...params, pageSize, offset);

    res.json({ participants: rows, total, page, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
  } catch (err) {
    res.status(500).json({ error: 'No fue posible obtener participantes' });
  }
});

router.get('/stats', authenticateAdmin, (req, res) => {
  try {
    const db = getDb();
    const totalParticipants = db.prepare('SELECT COUNT(*) AS n FROM participants').get().n;
    const totalGames = db.prepare('SELECT COUNT(*) AS n FROM game_results').get().n;
    const avgScore = db.prepare('SELECT AVG(score) AS v FROM game_results').get().v || 0;
    const avgAccuracy = db.prepare('SELECT AVG(accuracy) AS v FROM game_results').get().v || 0;
    const gameStats = db.prepare(
      'SELECT game_type, COUNT(*) AS plays, AVG(score) AS avg_score, AVG(accuracy) AS avg_accuracy, AVG(avg_reaction_time) AS avg_rt FROM game_results GROUP BY game_type'
    ).all();
    const levelDistribution = db.prepare('SELECT level_name, COUNT(*) AS count FROM participants GROUP BY level_name ORDER BY count DESC').all();
    const recentActivity = db.prepare(
      'SELECT p.name, g.game_type, g.score, g.completed_at FROM game_results g JOIN participants p ON p.id = g.participant_id ORDER BY g.completed_at DESC LIMIT 20'
    ).all();
    res.json({
      totalParticipants, totalGames,
      avgScore: Math.round(avgScore * 10) / 10,
      avgAccuracy: Math.round(avgAccuracy * 10) / 10,
      gameStats, levelDistribution, recentActivity
    });
  } catch (err) {
    res.status(500).json({ error: 'No fue posible obtener estadisticas' });
  }
});

router.get('/participant/:id', authenticateAdmin, (req, res) => {
  try {
    const db = getDb();
    const participant = db.prepare('SELECT * FROM participants WHERE id = ?').get(req.params.id);
    if (!participant) return res.status(404).json({ error: 'Participante no encontrado' });
    const results = db.prepare('SELECT * FROM game_results WHERE participant_id = ? ORDER BY completed_at').all(req.params.id);
    const achievements = db.prepare('SELECT * FROM achievements WHERE participant_id = ?').all(req.params.id);
    res.json({ participant, results, achievements, profile: calculateCognitiveProfile(results) });
  } catch (err) {
    res.status(500).json({ error: 'No fue posible obtener el detalle' });
  }
});

router.delete('/participant/:id', authenticateAdmin, (req, res) => {
  try {
    const db = getDb();
    db.exec('BEGIN');
    try {
      db.prepare('DELETE FROM achievements WHERE participant_id = ?').run(req.params.id);
      db.prepare('DELETE FROM game_results WHERE participant_id = ?').run(req.params.id);
      const info = db.prepare('DELETE FROM participants WHERE id = ?').run(req.params.id);
      db.exec('COMMIT');
      if (info.changes === 0) return res.status(404).json({ error: 'Participante no encontrado' });
      res.json({ success: true });
    } catch (inner) {
      db.exec('ROLLBACK');
      throw inner;
    }
  } catch (err) {
    res.status(500).json({ error: 'No fue posible eliminar el registro' });
  }
});

router.get('/export/pdf', authenticateAdmin, (req, res) => {
  try {
    const db = getDb();
    const participants = db.prepare('SELECT * FROM participants ORDER BY xp DESC').all();
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="BAEC_Reporte.pdf"');
    doc.pipe(res);

    doc.fontSize(20).fillColor('#1a237e').text('BAEC - Reporte General', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(11).fillColor('#333333');
    doc.text('Bateria de Atencion y Evaluacion Cognitiva', { align: 'center' });
    doc.text('Fundacion Universitaria de Popayan - Programa de Psicologia', { align: 'center' });
    doc.text('Neuropsicologia | Generado: ' + new Date().toLocaleDateString('es-CO'), { align: 'center' });
    doc.moveDown(1);
    doc.fontSize(13).fillColor('#1a237e').text('Total de participantes: ' + participants.length);
    doc.moveDown(0.6);

    participants.forEach((p, index) => {
      if (doc.y > 690) doc.addPage();
      const results = db.prepare('SELECT * FROM game_results WHERE participant_id = ?').all(p.id);
      const profile = calculateCognitiveProfile(results);
      doc.fontSize(12).fillColor('#1a237e').text((index + 1) + '. ' + p.name);
      doc.fontSize(9).fillColor('#555555');
      doc.text('Nivel: ' + p.level_name + ' | XP: ' + p.xp + ' | Monedas: ' + p.coins + ' | Edad: ' + (p.age || 'N/A'));
      doc.text('Desafios completados: ' + results.length + ' | Puntaje general: ' + profile.overallScore + '/100');
      if (profile.strengths.length) doc.text('Fortalezas: ' + profile.strengths.join(', '));
      if (profile.weaknesses.length) doc.text('Por fortalecer: ' + profile.weaknesses.join(', '));
      doc.moveDown(0.7);
    });

    if (doc.y > 650) doc.addPage();
    doc.fontSize(8).fillColor('#777777').text(
      'Documento de caracter academico y educativo. No constituye diagnostico clinico.',
      { align: 'center' }
    );
    doc.end();
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: 'No fue posible generar el PDF' });
    else res.end();
  }
});

router.get('/export/excel', authenticateAdmin, async (req, res) => {
  try {
    const db = getDb();
    const participants = db.prepare('SELECT * FROM participants ORDER BY xp DESC').all();
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'BAEC Platform';

    const sheet = workbook.addWorksheet('Participantes');
    sheet.columns = [
      { header: 'Nombre', key: 'name', width: 32 },
      { header: 'Edad', key: 'age', width: 8 },
      { header: 'Nivel', key: 'level_name', width: 24 },
      { header: 'XP', key: 'xp', width: 10 },
      { header: 'Monedas', key: 'coins', width: 10 },
      { header: 'Mascota', key: 'mascot', width: 14 },
      { header: 'Desafios', key: 'games', width: 12 },
      { header: 'Puntaje promedio', key: 'avg_score', width: 18 },
      { header: 'Precision promedio', key: 'avg_accuracy', width: 20 },
      { header: 'Registro', key: 'created_at', width: 22 }
    ];
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A237E' } };

    participants.forEach(p => {
      const results = db.prepare('SELECT score, accuracy FROM game_results WHERE participant_id = ?').all(p.id);
      const avgScore = results.length ? results.reduce((a, r) => a + r.score, 0) / results.length : 0;
      const avgAcc = results.length ? results.reduce((a, r) => a + r.accuracy, 0) / results.length : 0;
      sheet.addRow({
        name: p.name, age: p.age || '', level_name: p.level_name, xp: p.xp, coins: p.coins,
        mascot: p.mascot, games: results.length,
        avg_score: Math.round(avgScore * 10) / 10,
        avg_accuracy: Math.round(avgAcc * 10) / 10,
        created_at: p.created_at
      });
    });

    const detail = workbook.addWorksheet('Resultados');
    detail.columns = [
      { header: 'Participante', key: 'name', width: 32 },
      { header: 'Desafio', key: 'game_label', width: 30 },
      { header: 'Nivel alcanzado', key: 'level_reached', width: 16 },
      { header: 'Precision (%)', key: 'accuracy', width: 15 },
      { header: 'T. reaccion (ms)', key: 'avg_reaction_time', width: 18 },
      { header: 'Errores', key: 'errors', width: 10 },
      { header: 'Omisiones', key: 'omissions', width: 12 },
      { header: 'Tiempo (s)', key: 'total_time', width: 12 },
      { header: 'Puntaje', key: 'score', width: 10 },
      { header: 'Fecha', key: 'completed_at', width: 22 }
    ];
    detail.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    detail.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A237E' } };

    const allResults = db.prepare(
      'SELECT g.*, p.name FROM game_results g JOIN participants p ON p.id = g.participant_id ORDER BY g.completed_at DESC'
    ).all();
    allResults.forEach(r => {
      detail.addRow({
        name: r.name, game_label: GAME_LABELS[r.game_type] || r.game_type,
        level_reached: r.level_reached, accuracy: r.accuracy,
        avg_reaction_time: Math.round(r.avg_reaction_time), errors: r.errors,
        omissions: r.omissions, total_time: r.total_time, score: r.score,
        completed_at: r.completed_at
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="BAEC_Datos.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: 'No fue posible generar el Excel' });
    else res.end();
  }
});

router.put('/password', authenticateAdmin, (req, res) => {
  try {
    const current = String(req.body.currentPassword || '');
    const next = String(req.body.newPassword || '');
    if (next.length < 8) return res.status(400).json({ error: 'La nueva contrasena debe tener al menos 8 caracteres' });
    const db = getDb();
    const admin = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(req.admin.id);
    if (!admin || !bcrypt.compareSync(current, admin.password_hash)) {
      return res.status(401).json({ error: 'Contrasena actual incorrecta' });
    }
    db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(next, 12), admin.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'No fue posible actualizar la contrasena' });
  }
});

module.exports = router;