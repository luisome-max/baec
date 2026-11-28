const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

let db = null;

function initDatabase() {
  if (db) return db;
  const configured = process.env.DB_PATH;
  const dbFile = configured
    ? path.resolve(configured)
    : path.join(__dirname, '..', '..', 'data', 'baec.db');
  const dir = path.dirname(dbFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  db = new DatabaseSync(dbFile);
  console.log('Base de datos en uso: ' + dbFile);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      age INTEGER,
      mascot TEXT DEFAULT 'fox',
      xp INTEGER DEFAULT 0,
      coins INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      level_name TEXT DEFAULT 'Explorador Cognitivo',
      created_at TEXT DEFAULT (datetime('now')),
      last_active TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS game_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      participant_id TEXT NOT NULL,
      game_type TEXT NOT NULL,
      level_reached INTEGER DEFAULT 1,
      accuracy REAL DEFAULT 0,
      avg_reaction_time REAL DEFAULT 0,
      errors INTEGER DEFAULT 0,
      omissions INTEGER DEFAULT 0,
      total_time REAL DEFAULT 0,
      score INTEGER DEFAULT 0,
      details TEXT,
      completed_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (participant_id) REFERENCES participants(id)
    );
    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      participant_id TEXT NOT NULL,
      achievement_key TEXT NOT NULL,
      unlocked_at TEXT DEFAULT (datetime('now')),
      UNIQUE(participant_id, achievement_key)
    );
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_results_participant ON game_results(participant_id);
    CREATE INDEX IF NOT EXISTS idx_results_game ON game_results(game_type);
  `);

  const user = process.env.ADMIN_USER || 'admin';
  const existing = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(user);
  if (!existing) {
    const initial = process.env.ADMIN_INITIAL_PASSWORD || 'ADMINBAEC';
    const hash = bcrypt.hashSync(initial, 12);
    db.prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)').run(user, hash);
    console.log('Usuario administrador creado: ' + user);
  }
  return db;
}

function getDb() {
  return db || initDatabase();
}

module.exports = { initDatabase, getDb };