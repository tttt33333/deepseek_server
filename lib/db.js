const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');

// 数据库文件：默认项目根目录下的 deepseek.db，可在 .env 里用 DB_FILE 覆盖
const DB_FILE = path.resolve(__dirname, '..', process.env.DB_FILE || 'deepseek.db');

const db = new sqlite3.Database(DB_FILE);

// 打开外键约束，on delete cascade 才会生效
db.exec('PRAGMA foreign_keys = ON');

// 启动时自动建表 + 插入初始数据（schema.sql 可重复执行）
db.exec(fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8'), (err) => {
  if (err) {
    console.error('初始化数据库失败:', err.message);
  } else {
    console.log(`SQLite 已就绪: ${DB_FILE}`);
  }
});

// 把 sqlite3 的回调 API 包成 Promise，用起来和之前一样
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

// ---------- 会话 ----------

async function listSessions() {
  return all('SELECT id, title, created_at, updated_at FROM sessions ORDER BY updated_at DESC');
}

async function getSession(id) {
  return get('SELECT id, title, created_at, updated_at FROM sessions WHERE id = ?', [id]);
}

async function createSession(title) {
  const { lastID } = await run('INSERT INTO sessions (title) VALUES (?)', [title]);
  return getSession(lastID);
}

// ---------- 消息 ----------

async function listMessages(sessionId) {
  return all(
    'SELECT id, role, content, created_at FROM messages WHERE session_id = ? ORDER BY id ASC',
    [sessionId]
  );
}

async function saveMessage(sessionId, role, content) {
  await run('INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)', [
    sessionId,
    role,
    content,
  ]);
}

async function touchSession(sessionId) {
  await run('UPDATE sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [sessionId]);
}

// 某个会话里最后一条 user 消息（用于判断要不要重复存）
async function _lastUser(sessionId) {
  return get(
    "SELECT content FROM messages WHERE session_id = ? AND role = 'user' ORDER BY id DESC LIMIT 1",
    [sessionId]
  );
}

// 重置：清掉所有非初始数据
// 初始数据：会话 id 1、2，消息 id 1~4
async function resetAll() {
  await run('DELETE FROM messages WHERE id > 4');
  await run('DELETE FROM sessions WHERE id > 2');
}

module.exports = {
  db,
  listSessions,
  getSession,
  createSession,
  listMessages,
  saveMessage,
  touchSession,
  _lastUser,
  resetAll,
};
