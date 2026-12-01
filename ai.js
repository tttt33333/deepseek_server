const axios = require('axios');
const db = require('./lib/db');

// AI 流式对话
// 请求体：{ sessionId: number, messages: [{ role, content }, ...] }
module.exports = async function aiChat(req, res) {
  let assistantContent = ''; // 流式过程中累加，结束时一次落库
  try {
    const { sessionId, messages } = req.body;

    // 校验 sessionId
    const session = await db.getSession(Number(sessionId));
    if (!session) {
      res.status(400).json({ error: '会话不存在' });
      return;
    }

    // 存 user 消息（最后一条 user 就是本次提问，避免重复存）
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      const lastDbUser = await db._lastUser(Number(sessionId));
      if (!lastDbUser || lastDbUser.content !== lastUserMsg.content) {
        await db.saveMessage(Number(sessionId), 'user', lastUserMsg.content);
      }
    }

    // 1. 请求上游，responseType: 'stream' 表示拿到一段一段的流
    const upstream = await axios.post(
      'https://api.siliconflow.cn/v1/chat/completions',
      {
        model: 'Qwen/Qwen2.5-7B-Instruct',
        messages: messages,
        stream: true,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
        },
        responseType: 'stream',
      }
    );

    // 2. 告诉前端这是流式响应
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // 3. 上游每来一段，就解析出文字转发给前端
    let buffer = '';
    let ended = false;

    const finish = async () => {
      if (ended) return;
      ended = true;
      res.write('data: [DONE]\n\n');
      res.end();
      // 落库 assistant 消息 + 更新会话时间
      if (assistantContent) {
        try {
          await db.saveMessage(Number(sessionId), 'assistant', assistantContent);
          await db.touchSession(Number(sessionId));
        } catch (e) {
          console.error('落库失败:', e.message);
        }
      }
    };

    upstream.data.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop(); // 最后半行先存着，等下一段拼完整

      for (const line of lines) {
        const text = line.trim();
        if (!text.startsWith('data:')) continue;

        const data = text.slice(5).trim();
        if (data === '[DONE]') return finish();

        try {
          const content = JSON.parse(data).choices?.[0]?.delta?.content;
          if (content) {
            assistantContent += content; // 累加，用于结束时落库
            res.write(`data: ${JSON.stringify({ content })}\n\n`);
          }
        } catch (e) {
          // 解析失败的片段直接跳过
        }
      }
    });

    upstream.data.on('end', finish);
    upstream.data.on('error', finish);

    // 前端中途断开也要把已生成的半截内容存下来
    res.on('close', () => {
      if (!ended && assistantContent) {
        db.saveMessage(Number(sessionId), 'assistant', assistantContent)
          .then(() => db.touchSession(Number(sessionId)))
          .catch(e => console.error('断连落库失败:', e.message));
      }
      upstream.data?.destroy?.();
    });
  } catch (error) {
    console.error('AI 接口报错:', error.response?.data || error.message);
    if (res.headersSent) return res.end();
    res.status(500).json({ error: 'AI 回复失败了，请检查控制台报错' });
  }
};
