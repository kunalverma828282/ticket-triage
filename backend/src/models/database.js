// models/database.js
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/tickets.db');

let db;

function getDb() {
  if (!db) {
    // Ensure directory exists
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initSchema(db);
  }
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      message     TEXT    NOT NULL,
      category    TEXT    NOT NULL,
      priority    TEXT    NOT NULL,
      is_urgent   INTEGER NOT NULL DEFAULT 0,
      confidence  REAL    NOT NULL DEFAULT 0,
      keywords    TEXT    NOT NULL DEFAULT '[]',
      signals     TEXT    NOT NULL DEFAULT '{}',
      custom_rule TEXT    DEFAULT NULL,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);
}

function insertTicket(data) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO tickets (message, category, priority, is_urgent, confidence, keywords, signals, custom_rule)
    VALUES (@message, @category, @priority, @is_urgent, @confidence, @keywords, @signals, @custom_rule)
  `);
  const result = stmt.run({
    message: data.message,
    category: data.category,
    priority: data.priority,
    is_urgent: data.isUrgent ? 1 : 0,
    confidence: data.confidence,
    keywords: JSON.stringify(data.keywords || []),
    signals: JSON.stringify(data.signals || {}),
    custom_rule: data.customRule ? JSON.stringify(data.customRule) : null
  });
  return getTicketById(result.lastInsertRowid);
}

function getTicketById(id) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
  return row ? deserialize(row) : null;
}

function listTickets(limit = 50) {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM tickets ORDER BY created_at DESC LIMIT ?').all(limit);
  return rows.map(deserialize);
}

function deserialize(row) {
  return {
    id: row.id,
    message: row.message,
    category: row.category,
    priority: row.priority,
    isUrgent: row.is_urgent === 1,
    confidence: row.confidence,
    keywords: JSON.parse(row.keywords),
    signals: JSON.parse(row.signals),
    customRule: row.custom_rule ? JSON.parse(row.custom_rule) : null,
    createdAt: row.created_at
  };
}

// For tests — use an in-memory DB
function useInMemoryDb() {
  db = new Database(':memory:');
  db.pragma('journal_mode = WAL');
  initSchema(db);
  return db;
}

module.exports = { getDb, insertTicket, getTicketById, listTickets, useInMemoryDb };
