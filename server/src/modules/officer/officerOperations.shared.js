const db = require('../../config/db');
const {randomUUID} = require('crypto');
const {notify} = require('../../services/notification.service');
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const ok=(res,data,status=200)=>res.status(status).json({success:true,data});
const handle=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(e){if(e.status)return res.status(e.status).json({success:false,message:e.message});if(e.code==='ER_DUP_ENTRY')return res.status(409).json({success:false,message:'Conflicting record'});if(e.code==='ER_LOCK_DEADLOCK'||e.code==='ER_LOCK_WAIT_TIMEOUT')return res.status(409).json({success:false,message:'Concurrent change; retry request'});next(e);}};
const rows=async(c,q,p=[]) => (await c.execute(q,p))[0];
const tx=async fn=>{const c=await db.getConnection();try{await c.beginTransaction();const r=await fn(c);await c.commit();return r;}catch(e){await c.rollback();throw e;}finally{c.release();}};
function note(v,max=1000,required=false){if(v==null&&!required)return null;if(typeof v!=='string'||v.trim().length>max||(required&&!v.trim()))fail(400,'Invalid reason or note');return v.trim();}
async function audit(c,u,action,type,id,metadata={}){await c.execute('INSERT INTO audit_logs (actor_id,action,target_type,target_id,metadata) VALUES (?,?,?,?,?)',[u,action,type,id,JSON.stringify(metadata)]);}
async function history(c,p,u,status,message){await c.execute('INSERT INTO complaint_status_history (id,complaint_id,actor_id,from_status,to_status,note) VALUES (?,?,?,?,?,?)',[randomUUID(),p.id,u,p.status,status,message]);}
async function complaint(c,id,lock=false){const [p]=await rows(c,'SELECT * FROM complaints WHERE id=?'+(lock?' FOR UPDATE':''),[id]);if(!p)fail(404,'Complaint not found');return p;}
const select=`SELECT c.id,c.description,c.address,c.status,c.priority,c.priority_score AS score,c.base_score AS baseScore,c.override_reason AS overrideReason,c.severity,c.department_id AS departmentId,c.ward_id AS wardId,c.admin_id AS adminId,c.master_id AS masterId,c.photo_id AS photoId,c.audio_id AS audioId,c.created_at AS createdAt,c.resolved_at AS resolvedAt,c.version,cat.name AS category,d.name AS department,w.ward_name AS ward FROM complaints c JOIN complaint_categories cat ON cat.id=c.category_id JOIN departments d ON d.id=c.department_id LEFT JOIN wards w ON w.id=c.ward_id`;
const reviewSelect=`SELECT r.id,r.complaint_id AS complaintId,r.assignment_id AS assignmentId,r.requested_by AS requestedBy,r.officer_id AS officerId,r.completion_note AS completionNote,r.decision,r.decision_reason AS decisionReason,r.requested_at AS requestedAt,r.reviewed_at AS reviewedAt,c.status AS complaintStatus,c.priority FROM reviews r JOIN complaints c ON c.id=r.complaint_id`;
module.exports = { db, randomUUID, notify, fail, ok, handle, rows, tx, note, audit, history, complaint, select, reviewSelect };
