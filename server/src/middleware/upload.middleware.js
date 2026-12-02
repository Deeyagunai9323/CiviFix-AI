const multer=require('multer');
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:10*1024*1024,files:1,fields:3,fieldSize:256,parts:5}}).single('file');
module.exports=(req,res,next)=>upload(req,res,e=>e?res.status(e.code==='LIMIT_FILE_SIZE'?413:400).json({success:false,message:e.code==='LIMIT_FILE_SIZE'?'File exceeds 10 MB':'Invalid multipart upload'}):next());
