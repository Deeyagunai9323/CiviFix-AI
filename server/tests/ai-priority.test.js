const {test}=require('node:test');
const assert=require('node:assert/strict');
const {calculatePriority,verifyEvidence}=require('../src/services/aiClient.service');
const input={damageLevel:7,safetyRisk:8,locationImpact:6,reportCount:1};
const data={...input,priorityScore:64.33,priority:'Medium',needsManualReview:false,previewOnly:true};
function setup(t,fn){const old=process.env.AI_INTERNAL_KEY;process.env.AI_INTERNAL_KEY='x'.repeat(64);t.after(()=>{if(old===undefined)delete process.env.AI_INTERNAL_KEY;else process.env.AI_INTERNAL_KEY=old});t.mock.method(global,'fetch',fn);}
test('priority connector request',async t=>{setup(t,async(url,opts)=>{assert.equal(url,'http://127.0.0.1:8000/v1/calculate-priority');assert.equal(opts.headers['X-Internal-Key'],'x'.repeat(64));assert.deepEqual(JSON.parse(opts.body),input);return {ok:true,json:async()=>({success:true,data})}});assert.equal((await calculatePriority(input)).priorityScore,64.33)});
test('provider unavailable',async t=>{setup(t,async()=>({ok:false,status:503}));await assert.rejects(calculatePriority(input),{status:503})});
test('reject authoritative claim',async t=>{setup(t,async()=>({ok:true,json:async()=>({success:true,data:{...data,previewOnly:false}})}));await assert.rejects(calculatePriority(input),{status:503})});
test('reject out of range score',async t=>{setup(t,async()=>({ok:true,json:async()=>({success:true,data:{...data,priorityScore:101}})}));await assert.rejects(calculatePriority(input),{status:503})});
test('missing score',async t=>{const draft={...input,locationImpact:null};setup(t,async()=>({ok:true,json:async()=>({success:true,data:{...draft,priorityScore:null,priority:null,needsManualReview:true,previewOnly:true}})}));assert.equal((await calculatePriority(draft)).needsManualReview,true)});
test('previous connector preserved',()=>assert.equal(typeof verifyEvidence,'function'));
