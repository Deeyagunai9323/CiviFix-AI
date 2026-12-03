const { test } = require('node:test');
const assert = require('node:assert/strict');
const { AppError, normalize, notFound, errorHandler, rateLimitMessage } = require('../src/middleware/error.middleware');
const cases = [
 [new AppError(400,'Invalid priority'),400,'Invalid priority'],
 [new AppError(404,'Complaint not found'),404,'Complaint not found'],
 [{type:'entity.parse.failed',message:'secret body'},400,'Malformed JSON body'],
 [{type:'entity.too.large'},413,'Request body too large'],
 [{code:'LIMIT_FILE_SIZE'},413,'File exceeds 10 MB'],
 [{code:'LIMIT_UNEXPECTED_FILE'},400,'Invalid multipart upload'],
 [{code:'ER_DUP_ENTRY',message:'secret SQL'},409,'Conflicting record'],
 [{code:'ER_LOCK_DEADLOCK'},409,'Concurrent change; retry request'],
 [{code:'ER_LOCK_WAIT_TIMEOUT'},409,'Concurrent change; retry request'],
 [{code:'ECONNREFUSED'},503,'Service temporarily unavailable'],
 [new Error('secret SQL and password'),500,'Internal server error'],
 [{status:400,message:'secret raw exception'},400,'Bad Request'],
 [new AppError(500,'secret'),500,'Internal server error'],
 [{status:200,message:'invalid error'},500,'Internal server error']
];
for (const [error,status,message] of cases) test(`${status}: ${message}`,()=>assert.deepEqual(normalize(error),[status,message]));
test('404 forwarding',()=>notFound({}, {}, e=>assert.deepEqual(normalize(e),[404,'Route not found'])));
test('JSON response',()=>{const res={status(n){assert.equal(n,400);return this;},json(b){assert.deepEqual(b,{success:false,message:'Invalid priority'});}};errorHandler(new AppError(400,'Invalid priority'),{},res,()=>assert.fail());});
test('headers already sent',()=>{const e=new Error('stream');errorHandler(e,{}, {headersSent:true}, actual=>assert.equal(actual,e));});
test('rate limit shape',()=>assert.equal(rateLimitMessage.success,false));
