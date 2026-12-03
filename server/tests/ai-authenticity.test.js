const {test} = require('node:test');
const assert = require('node:assert/strict');
const {verifyEvidence,analyzeImage,validateLocation} = require('../src/services/aiClient.service');
const data={evidenceStatus:'consistent',reasons:[],needsManualReview:false,physicalIncidentVerified:false};
function setup(t,fn){const old=process.env.AI_INTERNAL_KEY;process.env.AI_INTERNAL_KEY='x'.repeat(64);t.after(()=>{if(old===undefined)delete process.env.AI_INTERNAL_KEY;else process.env.AI_INTERNAL_KEY=old;});t.mock.method(global,'fetch',fn);}
test('evidence connector sends image and UTF8 description',async t=>{const image=Buffer.from('image'); setup(t,async(url,opts)=>{assert.equal(url,'http://127.0.0.1:8000/v1/verify-evidence');assert.equal(opts.headers['X-Internal-Key'],'x'.repeat(64));assert.equal(Buffer.from(opts.headers['X-Complaint-Description'],'base64').toString('utf8'),'खड्डा');assert.equal(opts.body,image);return {ok:true,json:async()=>({success:true,data})};});assert.equal((await verifyEvidence(image,'image/png','खड्डा')).needsManualReview,false);});
test('mismatch always requires review',async t=>{setup(t,async()=>({ok:true,json:async()=>({success:true,data:{...data,evidenceStatus:'mismatch'}})}));assert.equal((await verifyEvidence(Buffer.from('x'),'image/png','pothole')).needsManualReview,true);});
test('false incident verification claim rejected',async t=>{setup(t,async()=>({ok:true,json:async()=>({success:true,data:{...data,physicalIncidentVerified:true}})}));await assert.rejects(verifyEvidence(Buffer.from('x'),'image/png','pothole'),{status:503});});
test('provider failure becomes 503',async t=>{setup(t,async()=>({ok:false,status:503}));await assert.rejects(verifyEvidence(Buffer.from('x'),'image/png','pothole'),{status:503});});
test('invalid image becomes 422',async t=>{setup(t,async()=>({ok:false,status:422}));await assert.rejects(verifyEvidence(Buffer.from('x'),'image/png','pothole'),{status:422});});
test('previous connectors remain exported',()=>{assert.equal(typeof analyzeImage,'function');assert.equal(typeof validateLocation,'function');});
