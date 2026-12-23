const dotenv=require('dotenv')
dotenv.config()

const express=require('express')
const cors=require('cors')
const userRouter=require('./routes/user')
const chatRouter=require('./routes/chat')

const app=express()

app.use(cors())
app.use(express.json())
app.use('/api/user',userRouter)
app.use('/api/chat',chatRouter)


app.listen(process.env.PORT, () => {
  console.log(`后端服务已启动: http://localhost:${process.env.PORT}`)
})