const express = require('express');
const cors = require('cors');
require('dotenv').config();

const aiChat = require('./ai');
const sessionsRouter = require('./sessions');

const app = express();

// 中间件
app.use(cors());
app.use(express.json());

// 会话管理（列表、新建、详情、重置）
app.use('/api/sessions', sessionsRouter);

// AI 流式对话（带 sessionId 落库）
app.post('/api/chat', aiChat);

// 启动服务
app.listen(process.env.PORT || 3000, () => {
  console.log(`✅ 后端服务已启动: http://localhost:${process.env.PORT || 3000}`);
});
