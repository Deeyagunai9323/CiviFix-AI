const db=require('../config/db');
const {randomUUID}=require('crypto');
const {assess,band}=require('./priority.service');
const {candidates}=require('./duplicate.service');
const {notify}=require('./notification.service');
const { AppError } = require('../middleware/error.middleware');
function fail(status,message){throw new AppError(status,message);}
function text(v,max){return typeof v==='string'&&v.trim().length>0&&v.trim().length<=max;}
function draft(b){
 if(!b||!text(b.category,100)||!text(b.description,1500)||!text(b.address,250))fail(400,'Category, description and address are required');
 const d={...b,category:b.category.trim(),description:b.description.trim(),address:b.address.trim(),impact:b.impact??'Moderate',hazard:b.hazard??false,locationImpact:b.locationImpact??'Normal',source:b.source??'photo',language:b.language??'en',coords:b.coords??null};
 if(!['Minor','Moderate','Severe'].includes(d.impact)||typeof d.hazard!=='boolean'||!['Normal','Sensitive'].includes(d.locationImpact)||!['photo','voice'].includes(d.source)||!['en','hi','mr'].includes(d.language))fail(400,'Invalid complaint fields');
 if(d.coords&&(!Number.isFinite(d.coords.lat)||!Number.isFinite(d.coords.lng)||Math.abs(d.coords.lat)>90||Math.abs(d.coords.lng)>180))fail(400,'Invalid coordinates');
 if(d.transcript!=null&&!text(d.transcript,10000))fail(400,'Invalid transcript');
 return d;
}
async function category(conn,name,lock=false){const [rows]=await conn.execute(`SELECT c.id,c.department_id,d.name AS department FROM complaint_categories c JOIN departments d ON d.id=c.department_id WHERE c.name=? AND c.active=1 AND d.active=1${lock?' FOR UPDATE':''}`,[name]);if(!rows.length)fail(400,'Invalid category');return rows[0];}
async function preview(b){const d=draft(b);const c=await category(db,d.category);return {...assess(d),department:c.department};}
async function duplicates(b){const d=draft(b);const c=await category(db,d.category);return candidates(db,d,c.id);}
async function ownedMedia(conn,id,user,type,purpose){if(typeof id!=='string'||id.length!==36)fail(400,`${type} media ID required`);const [r]=await conn.execute('SELECT id FROM media WHERE id=? AND uploaded_by=? AND media_type=? AND purpose=?',[id,user,type,purpose]);if(!r.length)fail(400,'Invalid or unauthorized media');}
async function history(conn,id,actor,from,to,note){await conn.execute('INSERT INTO complaint_status_history (id,complaint_id,actor_id,from_status,to_status,note) VALUES (?,?,?,?,?,?)',[randomUUID(),id,actor,from,to,note]);}
async function submit(user,b){let d=draft(b);let a=assess(d);let snapshot=null;
 const clustering=require('./aiClusterSubmission.service');
 if(b.linkDuplicate!==undefined&&typeof b.linkDuplicate!=='boolean')fail(400,'Invalid duplicate confirmation');
 if(b.linkDuplicate===true){
  if(!b.assessmentId||b.confirmed!==true||b.masterId!=null)fail(400,'Confirmed assessment required for AI linking');
  const input=require('./aiPipeline.service').normalize(b);
  snapshot=await clustering.findCandidate(db,require('./aiClient.service'),input);
 }
 const conn=await db.getConnection();let id;
 try{await conn.beginTransaction();const c=await category(conn,d.category,true);
 let assessment=null;
 if(b.assessmentId!==undefined){
  const {normalize}=require('./aiPipeline.service');
  const {lockAssessment,provisionalFields,consumeAssessment}=require('./assessmentSubmission.service');
  if(b.confirmed!==true||b.masterId!=null)fail(400,'Confirm assessment; do not supply a master ID');
  const input=normalize(b);
  assessment=await lockAssessment(conn,user,b.assessmentId,input);
  d={...input,...provisionalFields(assessment,input.category),masterId:null};
  a=assess(d);
  a.method='Provisional rule-based estimate; AI review required';
  a.reasons.push('Saved AI assessment requires review; location sensitivity and report count not finalized.');
  const issue=assessment.image_result?.issues?.[0];
  if(assessment.image_result?.category===d.category&&assessment.image_result.issues?.length===1&&['Low','Medium','High'].includes(issue?.severity))a.severity=issue.severity;
  const aiScore=clustering.provisionalScore(assessment,d.category,1);
  if(aiScore)a=aiScore;
  if(snapshot&&!aiScore)fail(409,'Evidence or location requires review before linking');
 }
 await ownedMedia(conn,d.photoId,user,'IMAGE','COMPLAINT');if(d.audioId!=null)await ownedMedia(conn,d.audioId,user,'AUDIO','VOICE');if(d.masterId!=null&&typeof d.masterId!=='string')fail(400,'Invalid master ID');
 let master=snapshot?await clustering.lockCandidate(conn,snapshot,c.id):null;if(d.masterId){const matches=await candidates(conn,d,c.id);if(!matches.some(x=>x.id===d.masterId))fail(409,'Matching complaint no longer available');const [r]=await conn.execute('SELECT * FROM complaints WHERE id=? FOR UPDATE',[d.masterId]);master=r[0];if(!master||master.master_id||!['Submitted','Assigned','In progress','Awaiting approval','Returned'].includes(master.status))fail(409,'Matching complaint no longer available');}
 id=`CVF-${new Date().getUTCFullYear()}-${randomUUID().replace(/-/g,'').slice(0,16).toUpperCase()}`;
 await conn.execute(`INSERT INTO complaints (id,citizen_id,category_id,department_id,description,address,latitude,longitude,photo_id,audio_id,source,language,transcript,impact,hazard,location_impact,severity,priority,priority_score,base_score,analysis_method,analysis_reasons,master_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,[id,user,c.id,c.department_id,d.description,d.address,d.coords?.lat??null,d.coords?.lng??null,d.photoId,d.audioId??null,d.source,d.language,d.transcript??null,d.impact,d.hazard,d.locationImpact,a.severity,a.priority,a.score,a.base??a.score,a.method,JSON.stringify(a.reasons),master?.id??null]);
 await history(conn,id,user,null,'Submitted','Complaint submitted by citizen.');
 if(master&&assessment){await clustering.updateMaster(conn,master,d.category);await history(conn,master.id,user,master.status,master.status,'An additional citizen report was linked.');}
 else if(master&&!master.override_reason&&!String(master.analysis_method).startsWith('Provisional AI formula')&&!String(master.analysis_method).includes('AI review required')){const [[n]]=await conn.execute('SELECT COUNT(DISTINCT citizen_id) AS n FROM complaints WHERE id=? OR master_id=?',[master.id,master.id]);const base=Math.max(master.base_score??master.priority_score??0,a.score);const score=Math.min(100,base+Math.min(10,Math.floor(Math.log2(Number(n.n))*2)));const p=master.override_reason?master.priority:band(score);await conn.execute('UPDATE complaints SET base_score=?,priority_score=?,priority=? WHERE id=?',[base,score,p,master.id]);await history(conn,master.id,user,master.status,master.status,'An additional citizen report was linked.');}
 if(assessment)await require('./assessmentSubmission.service').consumeAssessment(conn,user,assessment.id,id);
 await notify(
    conn,
    user,
    id,
    'Complaint submitted',
    'Your civic report has been received.',
    'SUBMITTED'
);

// Notify the active Central Admin
if (!master) {
    const [admins] = await conn.execute(
        `SELECT id
         FROM users
         WHERE role_id = 2
         AND active = 1`
    );

    for (const admin of admins) {
        await notify(
            conn,
            admin.id,
            id,
            'New civic complaint',
            `A new ${d.category} complaint has been submitted.`,
            'SUBMITTED'
        );
    }
}

await conn.commit();
 }catch(e){await conn.rollback();throw e;}finally{conn.release();}return get(user,id);}
const select=`SELECT c.id,c.citizen_id AS citizenId,c.master_id AS masterId,c.description,c.address,c.latitude,c.longitude,c.photo_id AS photoId,c.audio_id AS audioId,c.source,c.language,c.impact,c.hazard,c.location_impact AS locationImpact,c.created_at AS createdAt,cat.name AS category,d.name AS department,COALESCE(m.status,c.status) AS status,COALESCE(m.priority,c.priority) AS priority,COALESCE(m.priority_score,c.priority_score) AS score,COALESCE(m.severity,c.severity) AS severity,CASE WHEN m.id IS NULL THEN c.resolved_at ELSE m.resolved_at END AS resolvedAt,c.analysis_method AS method,c.analysis_reasons AS reasons FROM complaints c JOIN complaint_categories cat ON cat.id=c.category_id JOIN departments d ON d.id=c.department_id LEFT JOIN complaints m ON m.id=c.master_id`;
function shape(x){const {latitude,longitude,...r}=x;return {...r,score:r.score==null?null:Number(r.score),hazard:!!r.hazard,coords:latitude===null?null:{lat:Number(latitude),lng:Number(longitude)},photo:r.photoId?`/api/media/${r.photoId}`:null};}
async function list(user){const [r]=await db.execute(select+' WHERE c.citizen_id=? ORDER BY c.created_at DESC',[user]);return r.map(shape);}
async function get(user,id){const [r]=await db.execute(select+' WHERE c.citizen_id=? AND c.id=?',[user,id]);if(!r.length)fail(404,'Complaint not found');return shape(r[0]);}
async function timeline(user,id){const c=await get(user,id);const [r]=await db.execute(`SELECT h.id,h.to_status AS status,r.role_name AS actor,h.note,h.created_at AS at FROM complaint_status_history h JOIN users u ON h.actor_id=u.id JOIN roles r ON r.id=u.role_id WHERE h.complaint_id=? OR h.complaint_id=? ORDER BY h.created_at,h.id`,[id,c.masterId??id]);return r;}
async function feedback(user,id,b){if(!Number.isInteger(b.rating)||b.rating<1||b.rating>5||(b.note!=null&&typeof b.note!=='string')||(b.note?.length??0)>500)fail(400,'Rating must be 1–5 and note at most 500 characters');const c=await get(user,id);if(!['Resolved','Closed'].includes(c.status))fail(409,'Complaint is not resolved');await db.execute('INSERT INTO complaint_feedback (id,complaint_id,citizen_id,rating,note) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE rating=?,note=?',[randomUUID(),id,user,b.rating,b.note??null,b.rating,b.note??null]);return {rating:b.rating,note:b.note??null};}
async function reopen(user,id,b){if(!text(b.note,500))fail(400,'Reason required');const conn=await db.getConnection();try{await conn.beginTransaction();const [r]=await conn.execute('SELECT id,master_id FROM complaints WHERE id=? AND citizen_id=?',[id,user]);if(!r.length)fail(404,'Complaint not found');const target=r[0].master_id??id;const [m]=await conn.execute('SELECT status,admin_id FROM complaints WHERE id=? FOR UPDATE',[target]);if(m[0]?.status!=='Resolved')fail(409,'Only resolved complaints can be disputed');await conn.execute("UPDATE complaints SET status='Returned',resolved_at=NULL WHERE id=?",[target]);await history(conn,target,user,'Resolved','Returned',b.note.trim());await notify(conn,user,id,'Complaint reopened','Your dispute was recorded.','REOPENED');if(m[0].admin_id)await notify(conn,m[0].admin_id,target,'Repair disputed','A citizen disputed the repair.','REOPENED');await conn.commit();}catch(e){await conn.rollback();throw e;}finally{conn.release();}return get(user,id);}
module.exports={fail,preview,duplicates,submit,list,get,timeline,feedback,reopen};
