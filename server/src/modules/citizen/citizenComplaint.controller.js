const s=require('../../services/complaint.service');
const wrap=(fn,status=200)=>async(req,res,next)=>{try{res.status(status).json({success:true,data:await fn(req)});}catch(e){next(e);}};
module.exports={analyze:wrap(r=>s.preview(r.body)),duplicates:wrap(r=>s.duplicates(r.body)),submit:wrap(r=>s.submit(r.user.id,r.body),201),list:wrap(r=>s.list(r.user.id)),get:wrap(r=>s.get(r.user.id,r.params.id)),history:wrap(r=>s.timeline(r.user.id,r.params.id)),feedback:wrap(r=>s.feedback(r.user.id,r.params.id,r.body)),reopen:wrap(r=>s.reopen(r.user.id,r.params.id,r.body)),wrap};
