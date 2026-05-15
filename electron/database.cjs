const path = require('path');
const fs = require('fs');
const { app } = require('electron');

let db = null;
let SQL = null;

// ========== 初始化 ==========

function getDbPath() {
  return path.join(app.getPath('userData'), 'clipboard.db');
}

async function init() {
  const initSqlJs = require('sql.js');
  SQL = await initSqlJs();

  const dbPath = getDbPath();

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA journal_mode = OFF');
  db.run('PRAGMA synchronous = NORMAL');

  db.run(`
    CREATE TABLE IF NOT EXISTS clips (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      type        TEXT    NOT NULL CHECK(type IN ('text', 'image')),
      content     TEXT,
      image_path  TEXT,
      hash        TEXT    NOT NULL,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
      is_pinned   INTEGER NOT NULL DEFAULT 0
    )
  `);

  db.run('CREATE INDEX IF NOT EXISTS idx_clips_created_at ON clips(created_at DESC)');
  db.run('CREATE INDEX IF NOT EXISTS idx_clips_type ON clips(type)');
  db.run('CREATE INDEX IF NOT EXISTS idx_clips_pinned ON clips(is_pinned)');

  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  const defaults = {
    retention_days: '3',
    max_items: '500',
    monitoring_paused: 'false',
  };

  for (const [key, value] of Object.entries(defaults)) {
    db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  }

  save();
  return db;
}

function save() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(getDbPath(), Buffer.from(data));
}

// ========== 辅助：查询结果转换 ==========

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function exec(sql, params = []) {
  db.run(sql, params);
  save();
}

// ========== 剪切记录 CRUD ==========

function addClip(type, content, imagePath, hash) {
  const result = exec(
    'INSERT INTO clips (type, content, image_path, hash) VALUES (?, ?, ?, ?)',
    [type, content, imagePath, hash]
  );
  return queryOne('SELECT last_insert_rowid() as id').id;
}

function getClips({ search, limit, offset } = {}) {
  let sql = 'SELECT * FROM clips';
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push("(type = 'text' AND content LIKE ?)");
    params.push(`%${search}%`);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY is_pinned DESC, created_at DESC';

  if (limit != null) {
    sql += ' LIMIT ?';
    params.push(limit);
  }
  if (offset != null) {
    sql += ' OFFSET ?';
    params.push(offset);
  }

  return queryAll(sql, params);
}

function getClipById(id) {
  return queryOne('SELECT * FROM clips WHERE id = ?', [id]);
}

function getClipCount() {
  const row = queryOne('SELECT COUNT(*) as count FROM clips');
  return row ? row.count : 0;
}

function searchClips(query) {
  return queryAll(
    `SELECT * FROM clips
     WHERE type = 'text' AND content LIKE ?
     ORDER BY is_pinned DESC, created_at DESC
     LIMIT 100`,
    [`%${query}%`]
  );
}

function togglePin(id) {
  const clip = getClipById(id);
  if (!clip) return null;
  const newPin = clip.is_pinned ? 0 : 1;
  exec('UPDATE clips SET is_pinned = ? WHERE id = ?', [newPin, id]);
  return newPin;
}

function deleteClip(id) {
  const clip = getClipById(id);
  if (!clip) return null;
  exec('DELETE FROM clips WHERE id = ?', [id]);
  return clip;
}

function getLastHash() {
  const row = queryOne('SELECT hash FROM clips ORDER BY id DESC LIMIT 1');
  return row ? row.hash : null;
}

// ========== 清理 ==========

function cleanupExpired(retentionDays) {
  const before = getClipCount();
  exec(
    `DELETE FROM clips
     WHERE is_pinned = 0
       AND created_at < datetime('now', 'localtime', '-' || ? || ' days')`,
    [retentionDays]
  );
  return before - getClipCount();
}

function cleanupExcess(maxItems) {
  const count = getClipCount();
  if (count <= maxItems) return 0;

  const excess = count - maxItems;
  exec(
    `DELETE FROM clips WHERE id IN (
       SELECT id FROM clips
       WHERE is_pinned = 0
       ORDER BY created_at ASC
       LIMIT ?
     )`,
    [excess]
  );
  return excess;
}

// ========== 设置 ==========

function getSetting(key) {
  const row = queryOne('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? row.value : null;
}

function setSetting(key, value) {
  exec('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
    key,
    String(value),
  ]);
}

// ========== 关闭 ==========

function close() {
  if (db) {
    save();
    db.close();
    db = null;
  }
}

module.exports = {
  init,
  addClip,
  getClips,
  getClipById,
  getClipCount,
  searchClips,
  togglePin,
  deleteClip,
  getLastHash,
  cleanupExpired,
  cleanupExcess,
  getSetting,
  setSetting,
  close,
};
