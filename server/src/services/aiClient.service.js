const { AppError } = require('../middleware/error.middleware');
const crypto = require('node:crypto');
async function checkMedia(buffer, mimeType) {
    const key = process.env.AI_INTERNAL_KEY;
    if (!key || key.length < 32) throw new AppError(503, 'AI service not configured');
    let response;
    try {
        response = await fetch('http://127.0.0.1:8000/v1/media/check', {
            method: 'POST', redirect: 'error',
            headers: {'Content-Type': mimeType, 'X-Internal-Key': key},
            body: buffer, signal: AbortSignal.timeout(15000)
        });
        if (!response.ok) throw new Error('AI HTTP failure');
        const result = await response.json();
        const d = result.data;
        if (result.success !== true || d?.size !== buffer.length || d.mimeType !== mimeType || d.sha256 !== crypto.createHash('sha256').update(buffer).digest('hex')) throw new Error('Invalid AI response');
        return {mimeType, size: d.size, transportVerified: true};
    } catch {
        throw new AppError(503, 'AI service unavailable');
    }
}
async function transcribe(buffer, mimeType) {
    const key = process.env.AI_INTERNAL_KEY;
    if (!key || key.length < 32) throw new AppError(503, 'AI service not configured');
    try {
        const response = await fetch('http://127.0.0.1:8000/v1/transcribe', {
            method: 'POST', redirect: 'error',
            headers: {'Content-Type': mimeType, 'X-Internal-Key': key},
            body: buffer, signal: AbortSignal.timeout(75000)
        });
        if (response.status === 422) throw new AppError(422, 'Audio or transcription invalid; use a clear recording of at most 30 seconds');
        if (!response.ok) throw new Error('AI HTTP failure');
        const result = await response.json();
        const d = result.data;
        if (result.success !== true || typeof d?.transcript !== 'string' || !d.transcript.trim() || d.transcript.length > 16000 || !['en','hi','mr',null].includes(d.language)) throw new Error('Invalid AI response');
        return {transcript: d.transcript, language: d.language, needsLanguageConfirmation: d.language === null, method: 'Sarvam AI'};
    } catch (e) {
        if (e instanceof AppError) throw e;
        throw new AppError(503, 'Transcription service unavailable');
    }
}
async function extractVoice(transcript, language) {
    const key = process.env.AI_INTERNAL_KEY;
    if (!key || key.length < 32) throw new AppError(503, 'AI service not configured');
    try {
        const response = await fetch('http://127.0.0.1:8000/v1/extract', {
            method: 'POST', redirect: 'error',
            headers: {'Content-Type': 'application/json', 'X-Internal-Key': key},
            body: JSON.stringify({transcript, language}), signal: AbortSignal.timeout(75000)
        });
        if (!response.ok) throw new Error('AI HTTP failure');
        const result = await response.json();
        const d = result.data;
        const categories = ['Pothole','Garbage','Water leakage','Streetlight','Waterlogging','Infrastructure','Other'];
        if (result.success !== true || !d || d.language !== language ||
            !(d.category === null || categories.includes(d.category)) ||
            !Array.isArray(d.categoryOptions) || d.categoryOptions.length > 7 || !d.categoryOptions.every(x=>categories.includes(x)) ||
            !(d.address === null || (typeof d.address === 'string' && d.address.trim() && d.address.length <= 250))) throw new Error('Invalid AI response');
        return {category:d.category, categoryOptions:[...new Set(d.categoryOptions)], address:d.address, language};
    } catch {
        throw new AppError(503, 'Extraction service unavailable');
    }
}
async function analyzeImage(buffer, mimeType) {
    const key = process.env.AI_INTERNAL_KEY;
    if (!key || key.length < 32) throw new AppError(503, 'AI service not configured');
    try {
        const response = await fetch('http://127.0.0.1:8000/v1/analyze-image', {
            method:'POST', redirect:'error', headers:{'Content-Type':mimeType,'X-Internal-Key':key},
            body:buffer, signal:AbortSignal.timeout(75000)
        });
        if (response.status === 422) throw new AppError(422,'Invalid or unsupported image content');
        if (!response.ok) throw new Error('AI HTTP failure');
        const result = await response.json(), d = result.data;
        const cats = ['Pothole','Garbage','Water leakage','Streetlight','Waterlogging','Infrastructure','Other'];
        const validText = (x,n) => x === null || (typeof x === 'string' && x.length <= n);
        const validScore = x => x === null || (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 10);
        if (result.success !== true || !d || !Array.isArray(d.issues) || d.issues.length > 20 ||
            !d.issues.every(i=>i && cats.includes(i.category) && validText(i.description,1500) && validText(i.explanation,1000) && validScore(i.damageLevel) && validScore(i.safetyRisk) && [null,'Low','Medium','High'].includes(i.severity)) ||
            !(d.category === null || (d.issues.length===1 && d.category===d.issues[0].category)) ||
            !['consistent','mismatch','insufficient','not_provided'].includes(d.evidenceStatus) || typeof d.needsManualReview !== 'boolean') throw new Error('Invalid AI response');
        return {category:d.category, issues:d.issues.map(({category,description,explanation,damageLevel,safetyRisk,severity})=>({category,description,explanation,damageLevel,safetyRisk,severity})), evidenceStatus:d.evidenceStatus, needsManualReview:d.needsManualReview || !d.issues.length || d.evidenceStatus!=='consistent', needsCitizenConfirmation:true, method:'Gemini image analysis'};
    } catch(e) {
        if (e instanceof AppError) throw e;
        throw new AppError(503,'Image analysis service unavailable');
    }
}
async function validateLocation(coords, reportedArea) {
    const key = process.env.AI_INTERNAL_KEY;
    if (!key || key.length < 32) throw new AppError(503, 'AI service not configured');
    try {
        const response = await fetch('http://127.0.0.1:8000/v1/validate-location', {
            method:'POST', redirect:'error',
            headers:{'Content-Type':'application/json','X-Internal-Key':key},
            body:JSON.stringify({coords,reportedArea}), signal:AbortSignal.timeout(30000)
        });
        if (response.status === 429) throw new AppError(429,'Location service busy; retry later');
        if (!response.ok) throw new Error('Location HTTP failure');
        const result = await response.json(), d = result.data;
        const statuses = ['matched','mismatch','unconfirmed','not_found','missing_coordinates','geocoder_disabled'];
        if (result.success !== true || !d || !statuses.includes(d.locationStatus) ||
            ![null,true,false].includes(d.areaMatch) ||
            !(d.mappedAddress === null || (typeof d.mappedAddress === 'string' && d.mappedAddress.length <= 1000)) ||
            d.physicalIncidentVerified !== false ||
            d.needsManualReview !== (d.locationStatus !== 'matched') ||
            (d.locationStatus === 'matched' && (!d.mappedAddress || d.areaMatch !== true)) ||
            (d.locationStatus === 'mismatch' && (!d.mappedAddress || d.areaMatch !== false))) throw new Error('Invalid location response');
        return {coords, reportedArea, mappedAddress:d.mappedAddress, areaMatch:d.areaMatch,
            locationStatus:d.locationStatus, needsManualReview:d.needsManualReview,
            physicalIncidentVerified:false, needsCitizenConfirmation:true,
            attribution:d.mappedAddress ? '© OpenStreetMap contributors' : null};
    } catch(e) {
        if (e instanceof AppError) throw e;
        throw new AppError(503,'Location service unavailable');
    }
}
async function verifyEvidence(buffer, mimeType, description) {
    const key = process.env.AI_INTERNAL_KEY;
    if (!key || key.length < 32) throw new AppError(503, 'AI service not configured');
    try {
        const response = await fetch('http://127.0.0.1:8000/v1/verify-evidence', {
            method:'POST', redirect:'error',
            headers:{'Content-Type':mimeType,'X-Internal-Key':key,'X-Complaint-Description':Buffer.from(description,'utf8').toString('base64')},
            body:buffer, signal:AbortSignal.timeout(75000)
        });
        if (response.status === 422) throw new AppError(422,'Invalid or unsupported image content');
        if (!response.ok) throw new Error('AI HTTP failure');
        const result = await response.json(), d = result.data;
        if (result.success !== true || !d || !['consistent','mismatch','insufficient','not_provided'].includes(d.evidenceStatus) ||
            !Array.isArray(d.reasons) || d.reasons.length > 20 || !d.reasons.every(x=>typeof x==='string' && x.length<=500) ||
            typeof d.needsManualReview !== 'boolean' || d.physicalIncidentVerified !== false) throw new Error('Invalid assessment');
        return {evidenceStatus:d.evidenceStatus,reasons:d.reasons,needsManualReview:d.needsManualReview || d.reasons.length>0 || d.evidenceStatus!=='consistent',physicalIncidentVerified:false,needsCitizenConfirmation:true};
    } catch(e) {
        if (e instanceof AppError) throw e;
        throw new AppError(503,'Evidence assessment service unavailable');
    }
}
async function calculatePriority(input) {
    const key = process.env.AI_INTERNAL_KEY;
    if (!key || key.length < 32) throw new AppError(503, 'AI service not configured');
    try {
        const response = await fetch('http://127.0.0.1:8000/v1/calculate-priority', {
            method:'POST', redirect:'error', headers:{'Content-Type':'application/json','X-Internal-Key':key},
            body:JSON.stringify(input), signal:AbortSignal.timeout(10000)
        });
        if (!response.ok) throw new Error('Priority HTTP failure');
        const result = await response.json(), d = result.data;
        const fields = ['damageLevel','safetyRisk','locationImpact','reportCount'];
        const missing = fields.slice(0,3).some(k=>input[k]===null);
        if (result.success!==true || !d || fields.some(k=>d[k]!==input[k]) || d.previewOnly!==true || d.needsManualReview!==missing ||
            (missing ? d.priorityScore!==null || d.priority!==null : !Number.isFinite(d.priorityScore) || d.priorityScore<0 || d.priorityScore>100 || !['Low','Medium','High','Critical'].includes(d.priority))) throw new Error('Invalid priority response');
        return {...input,priorityScore:d.priorityScore,priority:d.priority,needsManualReview:missing,previewOnly:true,method:'Python severity formula'};
    } catch(e) { throw new AppError(503,'Priority service unavailable'); }
}
async function clusterPreview(report, candidates) {
    const key=process.env.AI_INTERNAL_KEY;
    if (!key || key.length<32) throw new AppError(503,'AI service not configured');
    try {
        const response=await fetch('http://127.0.0.1:8000/v1/cluster-preview', {method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-Internal-Key':key},body:JSON.stringify({report,candidates}),signal:AbortSignal.timeout(120000)});
        if(response.status===429) throw new AppError(429,'Clustering busy; retry later');
        if(!response.ok) throw new Error('AI unavailable');
        const result=await response.json(), d=result.data;
        if(result.success!==true || typeof d?.possibleDuplicate!=='boolean' || (d.possibleDuplicate ? !candidates.some(x=>x.ticket_id===d.matchingTicketId) : d.matchingTicketId!==null)) throw new Error('Invalid response');
        return d;
    } catch(e) { if(e instanceof AppError) throw e; throw new AppError(503,'Clustering service unavailable'); }
}
module.exports = { checkMedia, transcribe, extractVoice, analyzeImage, validateLocation, verifyEvidence, calculatePriority, clusterPreview };
