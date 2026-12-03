const {test}=require('node:test');
const assert=require('node:assert/strict');
const enabled=process.env.CIVIFIX_WRITE_TEST==='1';
const env=process.env;
const base=env.CIVIFIX_TEST_URL||'http://localhost:5000';
const tokens={admin:env.CIVIFIX_ADMIN_TOKEN,officer:env.CIVIFIX_OFFICER_TOKEN};
async function request(role,method,path,body){
 const r=await fetch(base+path,{method,headers:{Authorization:`Bearer ${tokens[role]}`,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(20000)});
 assert.match(r.headers.get('content-type')||'',/application\/json/);
 const j=await r.json(); assert.equal(j.success,r.status<400,`${method} ${path}`);return {status:r.status,data:j.data??j.user};
}
async function ok(role,method,path,body,status=200){const r=await request(role,method,path,body);assert.equal(r.status,status,`${method} ${path}`);return r.data;}
async function race(a,b,success){const results=await Promise.all([a(),b()]);assert.deepEqual(results.map(r=>r.status).sort((a,b)=>a-b),[success,409]);return results.findIndex(r=>r.status===success);}
const getComplaint=id=>ok('officer','GET',`/api/officer/complaints/${id}`);
const getWorker=id=>ok('admin','GET',`/api/admin/workers/${id}`);
const assign=(id,workerId)=>request('admin','POST',`/api/admin/complaints/${id}/assign`,{workerId,instructions:'Phase 9.4 test only'});
const review=id=>request('admin','POST',`/api/admin/complaints/${id}/request-review`,{completionNote:'Phase 9.4 test only'});
const getAssignments=()=>ok('admin','GET','/api/admin/assignments');
const active=a=>['Assigned','In progress'].includes(a.status);
test('isolated write concurrency workflow',{skip:!enabled,timeout:180000},async t=>{
 assert.equal(env.CIVIFIX_WRITE_CONFIRM,'DISPOSABLE_TEST_DATABASE');
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname),'Local test server required');
 assert.ok(tokens.admin&&tokens.officer,'Set test account tokens');
 const ids=[env.CIVIFIX_TEST_COMPLAINT_A,env.CIVIFIX_TEST_COMPLAINT_B], workers=[env.CIVIFIX_TEST_WORKER_A,env.CIVIFIX_TEST_WORKER_B,env.CIVIFIX_TEST_WORKER_C], media=env.CIVIFIX_TEST_AFTER_MEDIA;
 assert.ok([...ids,...workers,media].every(x=>typeof x==='string'&&/^[A-Za-z0-9-]{1,40}$/.test(x)),'Set fixture IDs');
 assert.equal(new Set(ids).size,2);assert.equal(new Set(workers).size,3);
 const me=await ok('admin','GET','/api/auth/me');const adminId=me.id||me.user?.id;
 // Auth response is validated using complaint adminId and worker access even if /me wraps user differently.
 const complaints=await Promise.all(ids.map(getComplaint)); const ws=await Promise.all(workers.map(getWorker));
 for(const c of complaints){assert.equal(c.status,'Submitted');assert.equal(c.masterId,null);assert.ok(c.adminId);assert.equal(c.adminId,complaints[0].adminId);assert.equal(c.departmentId,complaints[0].departmentId);assert.equal(c.wardId,complaints[0].wardId);if(adminId)assert.equal(c.adminId,adminId);}
 for(const w of ws){assert.equal(w.availability,'Available');assert.ok(w.active);assert.equal(w.departmentId,complaints[0].departmentId);}
 const existing=await getAssignments();assert.ok(!existing.some(a=>ids.includes(a.complaint_id)||workers.includes(a.worker_id)),'Use fresh fixtures with no assignment history');
 let winner,loser,assignmentId,reviewId;
 await t.test('concurrent priority updates preserve version and score',async()=>{
  const before=await getComplaint(ids[0]); const results=await Promise.all(['High','Critical'].map(priority=>ok('officer','PATCH',`/api/officer/complaints/${ids[0]}/priority`,{priority,reason:'Phase 9.4 concurrency test'})));
  assert.deepEqual(results.map(x=>x.version).sort((a,b)=>a-b),[before.version+1,before.version+2]);
  const after=await getComplaint(ids[0]);assert.equal(after.version,before.version+2);assert.equal(after.score,before.score);assert.equal(after.priority,results.find(x=>x.version===after.version).priority);assert.ok(!('deadline' in after));
 });
 await t.test('same worker cannot serve two simultaneous complaints',async()=>{
  const i=await race(()=>assign(ids[0],workers[0]),()=>assign(ids[1],workers[0]),201);winner=ids[i];loser=ids[1-i];
  assert.equal((await getComplaint(winner)).status,'Assigned');assert.equal((await getComplaint(loser)).status,'Submitted');assert.equal((await getWorker(workers[0])).availability,'Busy');
  const rows=(await getAssignments()).filter(a=>a.worker_id===workers[0]&&active(a));assert.equal(rows.length,1);assert.equal(rows[0].complaint_id,winner);assert.equal(rows[0].due_at,null);assignmentId=rows[0].id;
 });
 assert.ok(winner&&loser&&assignmentId,'Previous race must pass before continuing');
 await t.test('same complaint cannot receive two active assignments',async()=>{
  const i=await race(()=>assign(loser,workers[1]),()=>assign(loser,workers[2]),201);
  const rows=(await getAssignments()).filter(a=>a.complaint_id===loser&&active(a));assert.equal(rows.length,1);assert.equal(rows[0].worker_id,workers[i+1]);assert.equal((await getWorker(workers[2-i])).availability,'Available');
 });
 await t.test('duplicate repair start is rejected',async()=>{
  const start=()=>request('admin','PATCH',`/api/admin/assignments/${assignmentId}/start`,{});await race(start,start,200);assert.equal((await getComplaint(winner)).status,'In progress');
 });
 await t.test('review without after-photo leaves state unchanged',async()=>{
  const before=await getComplaint(winner);assert.equal((await review(winner)).status,409);const after=await getComplaint(winner);assert.equal(after.status,'In progress');assert.equal(after.version,before.version);assert.equal((await getWorker(workers[0])).availability,'Busy');
 });
 await t.test('concurrent review requests create only one pending review',async()=>{
  await ok('admin','POST',`/api/admin/complaints/${winner}/evidence`,{mediaId:media,type:'AFTER',note:'Phase 9.4 test evidence'},201);
  const results=await Promise.all([review(winner),review(winner)]);assert.deepEqual(results.map(r=>r.status).sort((a,b)=>a-b),[201,409]);reviewId=results.find(r=>r.status===201).data.id;
  assert.equal((await getComplaint(winner)).status,'Awaiting approval');assert.equal((await getWorker(workers[0])).availability,'Available');
 });
 assert.ok(reviewId,'Review must exist before approval');
 await t.test('duplicate officer approval is rejected',async()=>{
  const approve=()=>request('officer','PATCH',`/api/officer/reviews/${reviewId}/decision`,{decision:'Approved',reason:'Phase 9.4 test only'});await race(approve,approve,200);assert.equal((await getComplaint(winner)).status,'Resolved');assert.equal((await ok('officer','GET',`/api/officer/reviews/${reviewId}`)).decision,'Approved');
 });
 await t.test('parallel dashboard reads satisfy count invariants',async()=>{
  const data=await Promise.all(Array.from({length:10},()=>ok('officer','GET','/api/officer/dashboard')));for(const d of data){assert.equal(d.total,d.pending+d.resolved+d.rejected);assert.ok(d.critical<=d.pending);}
 });
});

test('real MySQL transaction helper rolls back a write after injected failure',{skip:!enabled,timeout:30000},async()=>{
 assert.equal(env.CIVIFIX_WRITE_CONFIRM,'DISPOSABLE_TEST_DATABASE');
 assert.equal(env.DB_NAME,'civifix_test_94','Explicitly set DB_NAME=civifix_test_94 in the test terminal');
 const {db,tx,rows}=require('../src/modules/admin/adminOperations.shared');
 try {
  const [database]=await rows(db,'SELECT DATABASE() AS name');assert.equal(database.name,'civifix_test_94');
  const id=env.CIVIFIX_TEST_WORKER_C;assert.ok(id);
  const [before]=await rows(db,'SELECT full_name FROM workers WHERE id=?',[id]);assert.ok(before,'Test worker missing');
  const marker=`Rollback test ${require('crypto').randomUUID()}`;
  const error=new Error('Intentional rollback test failure');
  await assert.rejects(tx(async c=>{
   await c.execute('UPDATE workers SET full_name=? WHERE id=?',[marker,id]);
   const [changed]=await rows(c,'SELECT full_name FROM workers WHERE id=?',[id]);assert.equal(changed.full_name,marker);throw error;
  }),e=>e===error);
  const [after]=await rows(db,'SELECT full_name FROM workers WHERE id=?',[id]);assert.equal(after.full_name,before.full_name);
 } finally {await db.end();}
});
