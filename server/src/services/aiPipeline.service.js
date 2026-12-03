const db = require('../config/db');
const ai = require('./aiClient.service');
const repo = require('./aiAssessment.service');
const {AppError} = require('../middleware/error.middleware');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname,'../../private-media');
const MAX = 10*1024*1024;
const uuid = x => typeof x==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
function normalize(b={}) {
    if (!b || typeof b!=='object' || Array.isArray(b)) throw new AppError(400,'Invalid complaint inputs');
    const {photoId,audioId=null,source,language,category,description,address,coords=null,reportedArea=''}=b;
    const text=(v,n)=>typeof v==='string' && v.trim().length>0 && v.length<=n;
    if (!uuid(photoId)||!['photo','voice'].includes(source)||!['en','hi','mr'].includes(language)||!text(category,100)||!text(description,1500)||!text(address,250)||typeof reportedArea!=='string'||reportedArea.length>250||(source==='voice'?!uuid(audioId):audioId!==null)||(coords!==null&&(!Number.isFinite(coords?.lat)||!Number.isFinite(coords?.lng)||Math.abs(coords.lat)>90||Math.abs(coords.lng)>180))) throw new AppError(400,'Valid complaint inputs and media required');
    return {photoId:photoId.toLowerCase(),audioId:audioId?.toLowerCase()??null,source,language,category:category.trim(),description:description.trim(),address:address.trim(),coords:coords===null?null:{lat:Number(coords.lat.toFixed(7)),lng:Number(coords.lng.toFixed(7))},reportedArea:reportedArea.trim()};
}
async function loadMedia(id,owner,voice=false){
    const [rows]=await db.execute('SELECT storage_key,mime_type,file_size,file_hash,purpose FROM media WHERE id=? AND uploaded_by=?',[id,owner]);
    const m=rows[0];
    if(!m||!/^[a-f0-9-]{36}\.(jpg|png|webp|wav|webm|ogg)$/.test(m.storage_key)) throw new AppError(404,'Media not found');
    if(m.purpose!==(voice?'VOICE':'COMPLAINT')||!(voice?['audio/wav','audio/webm','audio/ogg']:['image/jpeg','image/png','image/webp']).includes(m.mime_type)) throw new AppError(415,'Invalid media type');
    if(Number(m.file_size)>MAX) throw new AppError(413,'Media too large');
    let buffer;
    try {const file=path.join(root,m.storage_key); const st=await fs.lstat(file); if(!st.isFile()||st.size>MAX||st.size!==Number(m.file_size)) throw Error(); buffer=await fs.readFile(file);}catch{throw new AppError(404,'Media unavailable');}
    if(buffer.length!==Number(m.file_size)||crypto.createHash('sha256').update(buffer).digest('hex')!==m.file_hash) throw new AppError(409,'Media integrity check failed');
    return {buffer,mime:m.mime_type,hash:m.file_hash};
}
async function assess(owner,body){
    const input=normalize(body);
    const [cats]=await db.execute('SELECT c.id,c.name,c.department_id,d.name AS department FROM complaint_categories c JOIN departments d ON d.id=c.department_id WHERE c.name=? AND c.active=1 AND d.active=1',[input.category]);
    if(!cats.length) throw new AppError(400,'Invalid category');
    input.category=cats[0].name;
    const photo=await loadMedia(input.photoId,owner);
    const audio=input.audioId?await loadMedia(input.audioId,owner,true):null;
    const id=await repo.createAssessment(owner,input);
    try {
        let extraction=null;
        if(audio){const speech=await ai.transcribe(audio.buffer,audio.mime); extraction={speech,details:speech.language?await ai.extractVoice(speech.transcript,speech.language):null};}
        const image=await ai.analyzeImage(photo.buffer,photo.mime);
        const location=await ai.validateLocation(input.coords,input.reportedArea);
        const authenticity=await ai.verifyEvidence(photo.buffer,photo.mime,input.description);
        const [reuse]=await db.execute('SELECT 1 FROM complaints c JOIN media m ON m.id=c.photo_id WHERE c.citizen_id=? AND m.uploaded_by=? AND m.file_hash=? LIMIT 1',[owner,owner,photo.hash]);
        authenticity.exactImageReuse=reuse.length>0;
        authenticity.needsManualReview=authenticity.needsManualReview||authenticity.exactImageReuse;
        let duplicate={possibleDuplicate:null,searchTruncated:false,assessed:false};
        if(input.coords){const {lat,lng}=input.coords;
            const [rows]=await db.execute(`SELECT id AS ticket_id,description,status,latitude AS lat,longitude AS lon FROM complaints WHERE category_id=? AND master_id IS NULL AND status IN ('Submitted','Assigned','In progress','Awaiting approval','Returned') AND latitude IS NOT NULL AND longitude IS NOT NULL AND 6371000*2*ASIN(SQRT(LEAST(1,POWER(SIN(RADIANS(latitude-?)/2),2)+COS(RADIANS(?))*COS(RADIANS(latitude))*POWER(SIN(RADIANS(longitude-?)/2),2))))<=50 ORDER BY id LIMIT 21`,[cats[0].id,lat,lat,lng]);
            const candidates=rows.slice(0,20).map(x=>({...x,category:input.category,lat:Number(x.lat),lon:Number(x.lon)}));
            const result=candidates.length?await ai.clusterPreview({category:input.category,description:input.description,lat,lon:lng},candidates):{possibleDuplicate:false};
            duplicate={possibleDuplicate:result.possibleDuplicate,searchTruncated:rows.length>20,assessed:true};
        }
        const issue=image.issues.length===1&&image.category===input.category?image.issues[0]:null;
        // Geographic match does not establish location sensitivity. Never invent a score.
        const priority=await ai.calculatePriority({damageLevel:issue?.damageLevel??null,safetyRisk:issue?.safetyRisk??null,locationImpact:null,reportCount:1});
        const needsManualReview=true; // Trusted location sensitivity and cluster count still pending.
        const results={extraction,image,location,authenticity,duplicate,priority,needsManualReview};
        if(!await repo.saveAssessment(id,owner,results)) throw new AppError(409,'Assessment state changed');
        return {assessmentId:id,category:input.category,categoryId:cats[0].id,department:cats[0].department,departmentId:cats[0].department_id,severity:issue?.severity??null,...results,needsCitizenConfirmation:true,previewOnly:true,reviewReasons:['Trusted location sensitivity not available','Report count is provisional; no complaint linked']};
    }catch(e){try{await repo.failAssessment(id,owner);}catch{} throw e;}
}
module.exports={normalize,assess};
