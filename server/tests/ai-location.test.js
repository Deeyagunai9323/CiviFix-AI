const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validateLocation, analyzeImage} = require('../src/services/aiClient.service');
const coords = {lat:18.599,lng:73.762};
const data = {locationStatus:'matched',mappedAddress:'Wakad, Pune',areaMatch:true,needsManualReview:false,physicalIncidentVerified:false};
function setup(t, response) {
    const prior=process.env.AI_INTERNAL_KEY;
    process.env.AI_INTERNAL_KEY='x'.repeat(64);
    t.after(()=>{if(prior===undefined) delete process.env.AI_INTERNAL_KEY; else process.env.AI_INTERNAL_KEY=prior;});
    return t.mock.method(global,'fetch',response);
}
test('location connector uses correct endpoint, coordinates and internal key',async t=>{
    const mock=setup(t,async (url,opts)=>{
        assert.equal(url,'http://127.0.0.1:8000/v1/validate-location');
        assert.equal(opts.headers['X-Internal-Key'],'x'.repeat(64));
        assert.deepEqual(JSON.parse(opts.body),{coords,reportedArea:'Wakad'});
        return {ok:true,json:async()=>({success:true,data})};
    });
    const d=await validateLocation(coords,'Wakad');
    assert.equal(d.locationStatus,'matched'); assert.equal(d.physicalIncidentVerified,false); assert.equal(mock.mock.callCount(),1);
});
test('provider failure becomes 503',async t=>{
    setup(t,async()=>({ok:false,status:503}));
    await assert.rejects(validateLocation(coords,'Wakad'),{status:503});
});
test('busy response becomes 429',async t=>{
    setup(t,async()=>({ok:false,status:429}));
    await assert.rejects(validateLocation(coords,'Wakad'),{status:429});
});
test('invalid claim of incident verification is rejected',async t=>{
    setup(t,async()=>({ok:true,json:async()=>({success:true,data:{...data,physicalIncidentVerified:true}})}));
    await assert.rejects(validateLocation(coords,'Wakad'),{status:503});
});
test('prior image connector remains exported',()=>assert.equal(typeof analyzeImage,'function'));
