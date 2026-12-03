const router = require('express').Router();
const db = require('../config/db');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const {rateLimit} = require('express-rate-limit');
const {authenticateToken} = require('../middleware/auth.middleware');
const {authorizeRoles} = require('../middleware/rbac.middleware');
const {rateLimitMessage} = require('../middleware/error.middleware');
const {checkMedia, transcribe, extractVoice, analyzeImage, validateLocation, verifyEvidence, calculatePriority} = require('../services/aiClient.service');
const root = path.resolve(__dirname, '../../private-media');
const MAX = 10 * 1024 * 1024;
const limit = rateLimit({windowMs:60000,limit:10,message:rateLimitMessage});
const handleMedia = (speech, image = false, evidence = false) => async (req,res,next) => {
    try {
        const id = req.body?.mediaId;
        const description = req.body?.description;
        if (evidence && (typeof description !== 'string' || !description.trim() || description.length > 1500)) return res.status(400).json({success:false,message:'Valid description required'});
        if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) return res.status(400).json({success:false,message:'Invalid media ID'});
        const [rows] = await db.execute("SELECT storage_key,mime_type,file_size,file_hash,purpose FROM media WHERE id=? AND uploaded_by=? AND purpose IN ('COMPLAINT','VOICE')", [id,req.user.id]);
        const m = rows[0];
        if (!m || !/^[a-f0-9-]{36}\.(jpg|png|webp|wav|webm|ogg)$/.test(m.storage_key)) return res.status(404).json({success:false,message:'Media not found'});
        if (Number(m.file_size) > MAX) return res.status(413).json({success:false,message:'Media too large'});
        if (speech && (m.purpose !== 'VOICE' || !['audio/wav','audio/webm','audio/ogg'].includes(m.mime_type))) return res.status(415).json({success:false,message:'Voice audio required'});
        if (image && (m.purpose !== 'COMPLAINT' || !['image/jpeg','image/png','image/webp'].includes(m.mime_type))) return res.status(415).json({success:false,message:'Complaint image required'});
        const file = path.join(root,m.storage_key);
        let buffer;
        try {
            const stat = await fs.lstat(file);
            if (!stat.isFile() || stat.size > MAX || stat.size !== Number(m.file_size)) throw new Error('Invalid file');
            buffer = await fs.readFile(file);
        } catch { return res.status(404).json({success:false,message:'Media unavailable'}); }
        if (buffer.length !== Number(m.file_size) || crypto.createHash('sha256').update(buffer).digest('hex') !== m.file_hash) return res.status(409).json({success:false,message:'Media integrity check failed'});
        let result;
        try { result = evidence ? await verifyEvidence(buffer,m.mime_type,description.trim()) : await (image ? analyzeImage : speech ? transcribe : checkMedia)(buffer,m.mime_type); }
        catch (e) { if (e.status === 503) return res.status(503).json({success:false,message:e.message}); throw e; }
        if (evidence) {
            const [matches] = await db.execute('SELECT 1 FROM complaints c JOIN media m ON m.id=c.photo_id WHERE c.citizen_id=? AND m.uploaded_by=? AND m.file_hash=? LIMIT 1',[req.user.id,req.user.id,m.file_hash]);
            const exactImageReuse = matches.length > 0;
            const reasons = [...result.reasons];
            if (exactImageReuse) reasons.push('Identical photograph already used in your submitted complaint');
            const needsManualReview = result.needsManualReview || exactImageReuse;
            result = {...result,reasons,exactImageReuse,possibleReusedImage:exactImageReuse,reuseScope:'own submitted complaints; exact SHA-256 only',locationStatus:'not_assessed',verificationStatus:needsManualReview?'Review required':'Evidence consistent',needsManualReview,method:'Gemini evidence assessment + SHA-256'};
        }
        if (image && !evidence) {
            const issues = [];
            for (const issue of result.issues) {
                const [rows] = await db.execute('SELECT c.id,c.department_id,d.name AS department FROM complaint_categories c JOIN departments d ON d.id=c.department_id WHERE c.name=? AND c.active=1 AND d.active=1',[issue.category]);
                if (!rows.length) { result.needsManualReview=true; continue; }
                issues.push({...issue,categoryId:rows[0].id,departmentId:rows[0].department_id,department:rows[0].department});
            }
            const selected = result.category && issues.length===1 && issues[0].category===result.category ? issues[0] : null;
            result = {...result,issues,categoryOptions:[...new Set(issues.map(i=>i.category))],category:selected?.category ?? null,categoryId:selected?.categoryId ?? null,departmentId:selected?.departmentId ?? null,department:selected?.department ?? null};
        }
        res.json({success:true,data:{mediaId:id,...result}});
    } catch(e) { next(e); }
};
router.post('/media-check', authenticateToken, authorizeRoles('citizen'), limit, handleMedia(false));
router.post('/transcribe', authenticateToken, authorizeRoles('citizen'), limit, handleMedia(true));
router.post('/analyze-image', authenticateToken, authorizeRoles('citizen'), limit, handleMedia(false,true));
router.post('/verify-evidence', authenticateToken, authorizeRoles('citizen'), limit, handleMedia(false,true,true));
router.post('/extract', authenticateToken, authorizeRoles('citizen'), limit, async (req,res,next) => {
    try {
        const {transcript, language} = req.body || {};
        if (typeof transcript !== 'string' || !transcript.trim() || transcript.length > 10000 || !['en','hi','mr'].includes(language)) return res.status(400).json({success:false,message:'Valid transcript and language required'});
        const d = await extractVoice(transcript.trim(), language);
        let categoryId = null, departmentId = null, department = null;
        if (d.category) {
            const [rows] = await db.execute('SELECT c.id,c.department_id,d.name AS department FROM complaint_categories c JOIN departments d ON d.id=c.department_id WHERE c.name=? AND c.active=1 AND d.active=1',[d.category]);
            if (rows.length) { categoryId=rows[0].id; departmentId=rows[0].department_id; department=rows[0].department; }
            else d.category=null;
        }
        const description = transcript.trim().length <= 1500 ? transcript.trim() : null;
        const missingFields = [];
        if (!d.category) missingFields.push('category');
        if (!description) missingFields.push('description');
        if (!d.address) missingFields.push('address');
        res.json({success:true,data:{...d,categoryId,departmentId,department,description,missingFields,coords:null,needsCitizenConfirmation:true,method:'Gemini text extraction'}});
    } catch(e) { if (e.status === 503) return res.status(503).json({success:false,message:e.message}); next(e); }
});
router.post('/validate-location', authenticateToken, authorizeRoles('citizen'), limit, async (req,res,next) => {
    try {
        const {coords = null, reportedArea = ''} = req.body || {};
        if (typeof reportedArea !== 'string' || reportedArea.length > 250 ||
            (coords !== null && (!coords || typeof coords !== 'object' || Array.isArray(coords) ||
            !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng) || Math.abs(coords.lat)>90 || Math.abs(coords.lng)>180))) {
            return res.status(400).json({success:false,message:'Invalid coordinates or reported area'});
        }
        const data = await validateLocation(coords === null ? null : {lat:coords.lat,lng:coords.lng},reportedArea.trim());
        res.json({success:true,data});
    } catch(e) {
        if (e.status === 503 || e.status === 429) return res.status(e.status).json({success:false,message:e.message});
        next(e);
    }
});
router.post('/calculate-priority', authenticateToken, authorizeRoles('citizen'), limit, async (req,res,next) => {
    try {
        const {damageLevel=null,safetyRisk=null,locationImpact=null,reportCount} = req.body || {};
        if (![damageLevel,safetyRisk,locationImpact].every(v=>v===null || (Number.isFinite(v)&&v>=0&&v<=10)) || !Number.isInteger(reportCount) || reportCount<0 || reportCount>1000000) return res.status(400).json({success:false,message:'Invalid priority inputs'});
        const data = await calculatePriority({damageLevel,safetyRisk,locationImpact,reportCount});
        res.json({success:true,data});
    } catch(e) { if(e.status===503) return res.status(503).json({success:false,message:e.message}); next(e); }
});
module.exports = router;
