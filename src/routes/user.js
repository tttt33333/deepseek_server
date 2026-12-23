const express=require('express')
const bcrypt=require('bcryptjs')
const jwt=require('jsonwebtoken')
const router=express.Router()
const db=require('../db')

// 注册接口
router.post('/register',(req,res)=>{
  const {username,password}=req.body
  if(!username||!password){
    return res.status(400).json({code:-1,message:'用户名或密码不能为空'})
  }
  const hashedPassword=bcrypt.hashSync(password,10)
  // 检查用户名是否存在
  db.get(`SELECT * FROM user WHERE username=?`,[username],(err,row)=>{
    if(err){
      console.error(err.message)
      return res.status(500).json({code:-1,message:err.message})
    }
    if(row){
      return res.status(400).json({code:-1,message:'用户名已存在'})
    }
  })
  db.run(`INSERT INTO user (username, password) VALUES (?, ?)`,[username,hashedPassword])
  res.json({code:0,message:'注册成功'})
})

// 登录接口
router.post('/login',(req,res)=>{
  const {username,password}=req.body
  if(!username||!password){
    return res.status(400).json({code:-1,message:'用户名或密码不能为空'})
  }
  db.get(`SELECT * FROM user WHERE username=?`,[username],(err,row)=>{
    if(err){
      console.error(err.message)
      return res.status(500).json({code:-1,message:err.message})
    }
    if(!row){
      return res.status(400).json({code:-1,message:'用户名不存在'})
    }
    if(!bcrypt.compareSync(password,row.password)){
      return res.status(400).json({code:-1,message:'密码错误'})
    }
    res.json({code:0,message:'登录成功',token:jwt.sign({id: row.id, username: row.username},process.env.JWT_SECRET,{expiresIn:'8h'})})
  })
  
  
})


module.exports=router