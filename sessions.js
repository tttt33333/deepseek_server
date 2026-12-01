const express = require('express');
const db = require('./lib/db');
const { handle } = require('./lib/route');

const router = express.Router();

// 会话列表（左侧大列表）
router.get('/', handle(async () => {
  return db.listSessions();
}));

// 新建会话
router.post('/', handle(async (req) => {
  const title = (req.body?.title || '新会话').slice(0, 100);
  return db.createSession(title);
}));

// 重置：清掉所有非初始数据（页面关闭时调用）
router.delete('/reset', handle(async () => {
  await db.resetAll();
  return { ok: true };
}));

// 单条会话详情（含历史消息）
router.get('/:id', handle(async (req) => {
  const id = Number(req.params.id);
  const session = await db.getSession(id);
  if (!session) throw new Error('会话不存在');
  const messages = await db.listMessages(id);
  return { ...session, messages };
}));

module.exports = router;
