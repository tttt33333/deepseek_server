const sqlite3=require('sqlite3').verbose()
const db=new sqlite3.Database('./deepseek.sqlite3')

// 这是SQLite的规定，官网原话：
// 如果执行成功，`this`对象将包含两个属性，分别是`lastID`和`changes`。
// 其中`lastID`包含最后插入的行ID的值，`changes`包含此查询影响的行数。
db.runAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {    // ← function
      if (err) reject(err)
      else resolve({ id: this.lastID })
    })
  })


// 用户表
db.run(`CREATE TABLE IF NOT EXISTS user (
  id INTEGER PRIMARY KEY AUTOINCREMENT, 
  username TEXT NOT NULL UNIQUE,        
  password TEXT NOT NULL,               
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP 
)`)

// 会话表 (一个用户可以有多个聊天窗口)
db.run(`CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT DEFAULT '新的对话',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
)`)


// 消息表 (一个会话里有多条消息)
db.run(`CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
)`)

module.exports=db