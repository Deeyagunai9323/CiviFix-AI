const {test}=require('node:test');
const assert=require('node:assert/strict');
// Replace only the database adapter in this isolated test worker. No MySQL connection.
const dbPath=require.resolve('../src/config/db');
let calls=[];
const db={execute:async(sql,args)=>{calls.push({sql,args});return [[{id:1,department_id:1,department:'Road Maintenance'}]]},getConnection:async()=>{throw new Error('Unexpected database write in validation test')}};
require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:db};
const {preview,submit}=require('../src/services/complaint.service');
const good={category:'Pothole',description:'Test road damage',address:'Test road',coords:{lat:18.6,lng:73.75}};
for(const [name,b] of [['missing category',{...good,category:''}],['invalid coordinates',{...good,coords:{lat:91,lng:73}}],['invalid language',{...good,language:'invalid'}],['invalid hazard',{...good,hazard:'true'}]]) test(name,async()=>{calls=[];await assert.rejects(preview(b),e=>e.status===400);assert.equal(calls.length,0);});
test('invalid submission rejected before transaction',async()=>{await assert.rejects(submit('test-citizen',{}),e=>e.status===400);});
test('valid preview uses bound category and no deadline',async()=>{calls=[];const x=await preview(good);assert.equal(x.department,'Road Maintenance');assert.equal(x.score,45);assert.equal(x.priority,'Medium');assert.ok(!('deadline' in x));assert.deepEqual(calls[0].args,['Pothole']);});
