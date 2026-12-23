const express=require('express')
const router=express.Router()
const axios=require('axios')
const auth=require('../middleware/auth')
const db=require('../db')




router.post('/chat',auth,(async (req,res)=>{
  const {message}=req.body
  let sessionId=req.body.sessionId
  const userId=req.user.id

  const msg=[{role:'user',content:message}]
  
  if(!message){
    return res.status(400).json({code:-1,message:'消息不能为空'})
  }
  if(!sessionId){
    const {id}=await db.runAsync(`INSERT INTO sessions (user_id,title) VALUES (?,?)`, [userId,message])
    sessionId=id
    // 插入消息
    await db.runAsync(`INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)`, [id, 'user', message])
  }else{
    // 直接往传来的会话里去创建
    await db.runAsync(`INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)`, [sessionId, 'user', message])
  }
  // node就是不允许写res.headers[xxx]=yyy这种写法，必须用res.setHeader()方法
  // 因为前端是axios做了封装，而后端必须要求严格，防止服务器崩溃
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  

  try{
    const response= await axios.post(
    'https://api.siliconflow.cn/v1/chat/completions',
      {
        model: 'Qwen/Qwen2.5-7B-Instruct',
        messages: msg,
        stream: true,
      },
      {
        responseType: 'stream',
        timeout: 60000, 
        headers: {
          'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
  )

  let buffer=''
  response.data.on('data', (chunk) => {
    buffer+=chunk.toString('utf-8')
    let lines=buffer.split('\n')
    buffer=lines.pop()
    //pop用于删除并返回数组最后一个元素
    // 这里我本来还想拿一个新的元素去接，后来想了想还赋值给buffer的话下次还能继续累加

    for(let line of lines){
      if (!line.trim().startsWith('data:')) continue 
      // 有可能是垃圾数据，需要过滤掉
      const lineData=line.trim().slice(5).trim()
      if(lineData==='[DONE]') return
      else{
        // 原始：data: {"choices":[{"delta":{"content":"你"}}]}
        // 需要提取出content给前端
        let data=JSON.parse(lineData)
        res.write(`data: ${JSON.stringify({ content: data.choices[0].delta.content })}\n\n`) 
        // 给前端的时候也需要以data开头
      }
      
    }

    
    
   })
  response.data.on('end', () => {
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`)
    res.end()
  })
  // await db.runAsync(`INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)`, [sessionId, 'assistant', response.data.choices[0].message.content])
  // res.json(response.data) //这是非流式返回
  }catch(err){
    console.error(err.message)
    return res.status(500).json({code:-1,message:err.message})
  }

}))

module.exports=router
