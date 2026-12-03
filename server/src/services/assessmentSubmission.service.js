const {createHash}=require('node:crypto');
const {AppError}=require('../middleware/error.middleware');
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const fail=(status,message)=>{throw new AppError(status,message);};
async function lockAssessment(conn,user,id,input){
 if(typeof id!=='string'||!uuid.test(id))fail(400,'Invalid assessment ID');
 const [rows]=await conn.execute('SELECT *, (expires_at > UTC_TIMESTAMP()) AS is_fresh FROM ai_assessments WHERE id=? AND citizen_id=? FOR UPDATE',[id,user]);
 const row=rows[0];
 if(!row)fail(404,'Assessment not found');
 if(row.complaint_id||!['Completed','Review required'].includes(row.assessment_status))fail(409,'Assessment is not available for submission');
 if(Number(row.is_fresh)!==1)fail(409,'Assessment expired; run AI assessment again');
 const hash=createHash('sha256').update(JSON.stringify(input)).digest('hex');
 if(row.input_hash!==hash||row.photo_id!==input.photoId||(row.audio_id??null)!==input.audioId||row.assessment_type!==input.source)fail(409,'Complaint inputs changed; run AI assessment again');
 for(const k of ['image_result','extraction_result','priority_result'])if(typeof row[k]==='string')row[k]=JSON.parse(row[k]);
 return row;
}
function provisionalFields(row,category){
 const image=row.image_result;
 const issue=image?.category===category&&image?.issues?.length===1?image.issues[0]:null;
 return {impact:issue?.severity==='High'?'Severe':issue?.severity==='Low'?'Minor':'Moderate',hazard:Number.isFinite(issue?.safetyRisk)&&issue.safetyRisk>=7,locationImpact:'Normal',transcript:typeof row.extraction_result?.speech?.transcript==='string'?row.extraction_result.speech.transcript:null};
}
async function consumeAssessment(conn,user,id,complaintId){
 const [r]=await conn.execute("UPDATE ai_assessments SET assessment_status='Consumed', complaint_id=? WHERE id=? AND citizen_id=? AND complaint_id IS NULL AND assessment_status IN ('Completed','Review required') AND expires_at>UTC_TIMESTAMP()",[complaintId,id,user]);
 if(r.affectedRows!==1)fail(409,'Assessment no longer available');
}
module.exports={lockAssessment,provisionalFields,consumeAssessment};
