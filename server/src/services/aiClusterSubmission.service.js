const {AppError}=require('../middleware/error.middleware');
const ACTIVE=['Submitted','Assigned','In progress','Awaiting approval','Returned'];
const fail=(s,m)=>{throw new AppError(s,m)};
async function findCandidate(db,ai,input){
 if(!input.coords)fail(400,'Coordinates required for duplicate linking');
 const {lat,lng}=input.coords;
 const [rows]=await db.execute(`SELECT c.id AS ticket_id,c.description,c.status,c.latitude AS lat,c.longitude AS lon,c.category_id FROM complaints c JOIN complaint_categories cat ON cat.id=c.category_id WHERE cat.name=? AND c.master_id IS NULL AND c.status IN ('Submitted','Assigned','In progress','Awaiting approval','Returned') AND c.latitude IS NOT NULL AND c.longitude IS NOT NULL AND 6371000*2*ASIN(SQRT(LEAST(1,POWER(SIN(RADIANS(c.latitude-?)/2),2)+COS(RADIANS(?))*COS(RADIANS(c.latitude))*POWER(SIN(RADIANS(c.longitude-?)/2),2))))<=50 ORDER BY c.id LIMIT 21`,[input.category,lat,lat,lng]);
 if(rows.length>20)fail(409,'Too many candidates; manual review required');
 const candidates=rows.map(x=>({...x,category:input.category,lat:Number(x.lat),lon:Number(x.lon)}));
 if(!candidates.length)fail(409,'Matching complaint no longer available');
 const result=await ai.clusterPreview({category:input.category,description:input.description,lat,lon:lng},candidates);
 const chosen=candidates.find(x=>x.ticket_id===result.matchingTicketId);
 if(!result.possibleDuplicate||!chosen)fail(409,'Matching complaint no longer available');
 return chosen;
}
async function lockCandidate(conn,snapshot,categoryId){
 const [rows]=await conn.execute('SELECT * FROM complaints WHERE id=? FOR UPDATE',[snapshot.ticket_id]);
 const m=rows[0];
 if(!m||m.master_id||!ACTIVE.includes(m.status)||Number(m.category_id)!==Number(categoryId)||m.description!==snapshot.description||m.latitude==null||m.longitude==null||Number(m.latitude)!==snapshot.lat||Number(m.longitude)!==snapshot.lon)fail(409,'Matching complaint changed; assess again');
 return m;
}
function json(v){return typeof v==='string'?JSON.parse(v):v;}
function provisionalScore(row,category,count){
 const image=json(row?.image_result),loc=json(row?.location_result),auth=json(row?.authenticity_result);
 const issue=image?.category===category&&image.issues?.length===1?image.issues[0]:null;
 if(!issue||loc?.locationStatus!=='matched'||auth?.evidenceStatus!=='consistent'||!['Low','Medium','High'].includes(issue.severity)||![issue.damageLevel,issue.safetyRisk].every(x=>Number.isFinite(x)&&x>=0&&x<=10))return null;
 // Explicit provisional policy, not verified location sensitivity. Mirrors severity.py thresholds.
 const base=4*issue.damageLevel+3*issue.safetyRisk+2*5;
 const raw=base+Math.min(10,count/3);
 const priority=issue.safetyRisk===10||raw>=85?'Critical':raw>=65?'High':raw>=35?'Medium':'Low';
 return {base:Math.round(base*100)/100,score:Math.round(raw*100)/100,priority,severity:issue.severity,method:'Provisional AI formula; location sensitivity unverified',reasons:['Location impact baseline 5; not GIS-verified',`Distinct non-rejected reporting citizens: ${count}`,'Requires manual review']};
}
async function updateMaster(conn,master,category){
 if(master.override_reason)return false;
 const [[count]]=await conn.execute("SELECT COUNT(DISTINCT citizen_id) AS n FROM complaints WHERE (id=? OR master_id=?) AND status <> 'Rejected'",[master.id,master.id]);
 const [rows]=await conn.execute("SELECT image_result,location_result,authenticity_result FROM ai_assessments WHERE complaint_id=? AND assessment_status='Consumed' ORDER BY created_at DESC LIMIT 1",[master.id]);
 const a=provisionalScore(rows[0],category,Number(count.n));
 if(!a)return false;
 await conn.execute('UPDATE complaints SET base_score=?,priority_score=?,priority=?,analysis_method=?,analysis_reasons=? WHERE id=?',[a.base,a.score,a.priority,a.method,JSON.stringify(a.reasons),master.id]);
 return true;
}
module.exports={findCandidate,lockCandidate,provisionalScore,updateMaster};
