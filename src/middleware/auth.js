const jsonwebtoken=require('jsonwebtoken')

function auth(req,res,next){
  const token=req.headers.authorization
  if(!token){
    return res.status(401).json({code:-1,message:'未登录'})
  }
  try{
    const decoded=jsonwebtoken.verify(token,process.env.JWT_SECRET)
    req.user=decoded
    next()
  }catch(err){
    return res.status(401).json({code:-1,message:'登录过期'})
  }
}

module.exports=auth