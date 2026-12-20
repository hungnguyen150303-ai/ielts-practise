import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough,Writable} from 'node:stream';
import {assessWithChatGPT} from './chatgpt-assessor.mjs';
import {assessmentError,selectAssessmentModel} from './codex-assessment-errors.mjs';
const models=[{model:'available-default',isDefault:true,supportedReasoningEfforts:[{reasoningEffort:'medium'}],defaultReasoningEffort:'medium'},{model:'available-choice',supportedReasoningEfforts:[{reasoningEffort:'low'}],defaultReasoningEffort:'low'}];
assert.deepEqual(selectAssessmentModel(models,'unavailable-model'),{model:'available-default',effort:'medium'});
assert.equal(selectAssessmentModel(models,'available-choice').model,'available-choice');
assert.throws(()=>selectAssessmentModel([],null),/model khả dụng/);
assert.match(assessmentError({message:JSON.stringify({error:{code:'model_not_found',message:'private learner text'}})}),/Model chấm bài/);
assert.match(assessmentError({codexErrorInfo:'usageLimitExceeded'}),/hạn mức sử dụng/);
assert.match(assessmentError({code:'rate_limit_exceeded'}),/giới hạn tốc độ/);
assert.match(assessmentError({code:'streamDisconnected'}),/gián đoạn/);
assert.ok(!assessmentError({message:'sk-private-credential private learner text'}).includes('private'));
function fakeServer(failed=false){const requests=[];const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();const emit=msg=>child.stdout.write(JSON.stringify(msg)+'\n');child.kill=()=>{child.stdout.end();queueMicrotask(()=>child.emit('exit',0));};child.stdin=new Writable({write(bytes,encoding,done){const req=JSON.parse(String(bytes));if(!req.method){done();return;}requests.push(req);queueMicrotask(()=>{let result={};if(req.method==='account/read')result={account:{type:'chatgpt'}};if(req.method==='config/read')result={config:{model:'unavailable-model',mcp_servers:{test:{}}}};if(req.method==='model/list')result=req.params.cursor?{data:models,nextCursor:null}:{data:[],nextCursor:'page2'};if(req.method==='thread/start'){assert.equal(req.params.model,'available-default');assert.equal(req.params.config.mcp_servers.test.enabled,false);result={thread:{id:'synthetic-thread'},model:req.params.model};}if(req.id!==undefined)emit({id:req.id,result});if(req.method==='turn/start'){assert.equal(req.params.effort,'medium');if(failed){const error={message:'model_not_found'};emit({method:'error',params:{error}});emit({method:'turn/completed',params:{turn:{status:'failed',error}}});}else{emit({method:'item/completed',params:{item:{type:'agentMessage',text:'{"ok":true}'}}});emit({method:'turn/completed',params:{turn:{status:'completed'}}});}}});done();}});return {requests,spawnProcess:()=>child};}
const body={instructions:'Synthetic assessment.',prompt:'Return ok true.',schema:{type:'object',properties:{ok:{type:'boolean'}}}};
const mock=fakeServer();const result=await assessWithChatGPT(body,{spawnProcess:mock.spawnProcess,timeout:3000});assert.equal(JSON.parse(result.text).ok,true);assert.equal(mock.requests.filter(r=>r.method==='model/list').length,2,'Catalog pagination must be followed');assert.deepEqual(mock.requests.find(r=>r.method==='turn/start').params.outputSchema,body.schema);
const failed=fakeServer(true);await assert.rejects(assessWithChatGPT(body,{spawnProcess:failed.spawnProcess,timeout:3000}),/Model chấm bài/);
console.log('Codex bridge checks passed: available catalog model, pagination, valid reasoning effort, exact schema, tool isolation, safe failure diagnostics. No network used.');
