-- SQLite 初始化脚本
-- 服务启动时会自动执行本文件（可重复执行）；也可以手动：sqlite3 deepseek.db < schema.sql
-- 初始会话 id 固定为 1、2，reset 时只删 id > 2 的

CREATE TABLE IF NOT EXISTS sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
  role       TEXT NOT NULL,
  content    TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_session ON messages (session_id);

-- ========== 初始种子数据（可重复执行，不会重复插入） ==========

INSERT OR IGNORE INTO sessions (id, title, created_at, updated_at) VALUES
  (1, '初始化会话 1', '2025-01-01 00:00:00', '2025-01-01 00:00:00'),
  (2, '初始化会话 2', '2025-01-01 00:00:01', '2025-01-01 00:00:01');

INSERT INTO messages (id, session_id, role, content, created_at)
SELECT 1, 1, 'user', '你好，请介绍一下你自己', '2025-01-01 00:00:00'
WHERE NOT EXISTS (SELECT 1 FROM messages WHERE id = 1);

INSERT INTO messages (id, session_id, role, content, created_at)
SELECT 2, 1, 'assistant', '你好！我是基于 Qwen2.5 的 AI 助手，可以帮你回答问题、写代码、写作等，有什么可以帮你的？', '2025-01-01 00:00:01'
WHERE NOT EXISTS (SELECT 1 FROM messages WHERE id = 2);

INSERT INTO messages (id, session_id, role, content, created_at)
SELECT 3, 2, 'user', '帮我写一个快速排序', '2025-01-01 00:00:00'
WHERE NOT EXISTS (SELECT 1 FROM messages WHERE id = 3);

INSERT INTO messages (id, session_id, role, content, created_at)
SELECT 4, 2, 'assistant', '好的，这是 JavaScript 版本的快速排序：

```js
function quickSort(arr) {
  if (arr.length <= 1) return arr;
  const pivot = arr[0];
  const left = arr.slice(1).filter(x => x < pivot);
  const right = arr.slice(1).filter(x => x >= pivot);
  return [...quickSort(left), pivot, ...quickSort(right)];
}
```', '2025-01-01 00:00:01'
WHERE NOT EXISTS (SELECT 1 FROM messages WHERE id = 4);
