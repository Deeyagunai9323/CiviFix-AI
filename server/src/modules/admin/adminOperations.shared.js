const db = require('../../config/db');
const {randomUUID} = require('crypto');
const {notify} = require('../../services/notification.service');
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const ok=(res,data,status=200)=>res.status(status).json({success:true,data});
const handle=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(e){if(e.status)return res.status(e.status).json({success:false,message:e.message});if(e.code==='ER_DUP_ENTRY')return res.status(409).json({success:false,message:'Conflicting record'});next(e);}};
const rows=async(c,q,p=[]) => (await c.execute(q,p))[0];
const tx=async fn=>{const c=await db.getConnection();try{await c.beginTransaction();const result=await fn(c);await c.commit();return result;}catch(e){await c.rollback();throw e;}finally{c.release();}};
const { scope, visible } = require('../../middleware/scope.middleware');
const select=`SELECT c.id,c.description,c.address,c.status,c.priority,c.priority_score AS score,c.severity,c.department_id AS departmentId,c.ward_id AS wardId,c.admin_id AS adminId,c.photo_id AS photoId,c.latitude,c.longitude,c.deadline,c.version,c.created_at AS createdAt,cat.name AS category,d.name AS department FROM complaints c JOIN complaint_categories cat ON cat.id=c.category_id JOIN departments d ON d.id=c.department_id`;
async function complaint(c,id,u,lock=false){const r=await rows(c,`SELECT c.* FROM complaints c WHERE c.id=? AND ${visible}${lock?' FOR UPDATE':''}`,[id,u,u]);if(!r.length)fail(404,'Complaint not found in your scope');return r[0];}
function note(v,max=1000,required=false){if(v==null&&!required)return null;if(typeof v!=='string'||v.trim().length>max||(required&&!v.trim()))fail(400,'Invalid text field');return v.trim();}
async function transition(c,record,u,status,message){await c.execute('UPDATE complaints SET status=?,version=version+1 WHERE id=?',[status,record.id]);await c.execute('INSERT INTO complaint_status_history (id,complaint_id,actor_id,from_status,to_status,note) VALUES (?,?,?,?,?,?)',[randomUUID(),record.id,u,record.status,status,message]);const recipients=await rows(c,'SELECT id,citizen_id FROM complaints WHERE id=? OR master_id=?',[record.id,record.id]);for(const x of recipients)await notify(c,x.citizen_id,x.id,'Complaint update',message,status);}
async function audit(c,u,action,id){await c.execute('INSERT INTO audit_logs (actor_id,action,target_type,target_id) VALUES (?,?,?,?)',[u,action,'COMPLAINT',id]);}
module.exports = { db, randomUUID, notify, fail, ok, handle, rows, tx, scope, visible, select, complaint, note, transition, audit };
