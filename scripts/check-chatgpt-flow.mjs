// Local end-to-end checks. --live additionally grades one sample essay using
// the logged-in ChatGPT account (uses plan limits; never API credentials).
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:5173';const live=process.argv.includes('--live');
const login=await fetch(base+'/signin-with-chatgpt?return_to=/',{redirect:'manual'});const cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie,'Local server must be running');
const headers={Cookie:cookie,'Content-Type':'application/json',Origin:base};
async function call(url,method='GET',body,status=200){const r=await fetch(base+url,{method,headers,body:body?JSON.stringify(body):undefined});const data=await r.json();assert.equal(r.status,status,JSON.stringify(data));return data;}
const id=randomUUID();
const essay='The chart compares commuting methods in Bellford in 2000 and 2020. Overall, cars remained the most popular form of transport, although their share fell considerably. Buses and bicycles both increased, while walking stayed the same. In 2000, 55% of commuters travelled by car, compared with 25% using buses. Cycling and walking each accounted for 10%. By 2020, car use had fallen by 15 percentage points to 40%. Bus use rose to 30%, narrowing the gap between the two leading modes. Cycling doubled to 20%, whereas walking was unchanged at 10%. Together, the three alternatives to cars represented 60% in 2020, up from 45% in 2000. Thus, transport became less dependent on cars over the period.';
const draft={id,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),answers:{reading:{},listening:{}},essays:[live?essay:'',''],recordings:{s1:{duration:1,mime:'audio/wav',saved:true}},completed:['speaking'],deadlines:{},flags:[],notes:'Synthetic ChatGPT bridge/handoff test, not a learner attempt.',highlights:[],mock:false};
const wav=Buffer.alloc(32044);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(32000,40);
const upload=await fetch(base+`/api/practice?action=recording&id=${id}&q=s1`,{method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'audio/wav'},body:wav});assert.equal(upload.status,200);await call('/api/practice?action=submit','POST',draft);
let report=await call('/api/grade?id='+id);assert.equal(report.provider,'chatgpt');
if(live){assert.equal(report.configured,true);const responses=await Promise.all([call('/api/grade','POST',{id}),call('/api/grade','POST',{id})]);report=responses.find(r=>r.units.some(j=>j.status==='done'))||responses[0];const writing=report.units.find(j=>j.unit==='w1');assert.equal(writing?.status,'done',JSON.stringify(report));assert.equal(writing.attempts,1);assert.equal(writing.result.assessable,true);assert.equal(report.bands.writing,null);console.log('Real ChatGPT Writing assessment passed; no API key used.');}
report=await call('/api/grade','POST',{id});assert.equal(report.status,'waiting_chat');assert.equal(report.missingAudio.length,0);assert.ok(!report.units.some(j=>j.unit==='s1'),'Unsupported audio must not be sent for inference');
const handoff=await call('/api/grade?action=handoff&id='+id);assert.equal(handoff.recordings[0].filename,'Speaking-Part-1-s1.wav');assert.equal(handoff.schema.properties.submissionId.const,id);assert.match(handoff.instructions,/không thực sự nghe/);
const result={assessable:false,summary:'Synthetic silence fixture: no usable speech.',criteria:Object.fromEntries(['first','lexical','grammar','fourth'].map(k=>[k,{band:null,reason:'No speech evidence.'}])),errors:[],improvements:['Record an audible response.'],sampleAnswer:'',transcript:null};
const payload={version:1,submissionId:id,assessments:[{unit:'s1',result},{unit:'speaking',result}]};
await call('/api/grade?action=import&id='+id,'POST',{...payload,submissionId:randomUUID()},400);
await call('/api/grade?action=import&id='+id,'POST',{...payload,assessments:[{unit:'s2',result}]},400);
await call('/api/grade?action=import&id='+id,'POST',{...payload,assessments:[{unit:'s1',result:{...result,criteria:{...result.criteria,first:{band:9.5,reason:'invalid'}}}}]},400);
assert.ok(!(await call('/api/grade?id='+id)).units.some(j=>j.unit==='s1'),'Invalid reports must not write results');
const cross=await fetch(base+'/api/grade?action=import&id='+id,{method:'POST',headers:{...headers,Origin:'https://untrusted.invalid'},body:JSON.stringify(payload)});assert.equal(cross.status,403);
report=await call('/api/grade?action=import&id='+id,'POST',payload);assert.equal(report.status,'complete');assert.equal(report.bands.speaking,null);assert.equal(report.bands.overall,null);
const imported=report.units.find(j=>j.unit==='s1');report=await call('/api/grade?action=import&id='+id,'POST',payload);assert.equal(report.units.find(j=>j.unit==='s1').finishedAt,imported.finishedAt,'Duplicate import must preserve original result');
const saved=await call('/api/practice?action=submission&id='+id);assert.ok(saved.feedback.includes('Speaking'));assert.ok(!JSON.stringify(saved).includes('sk-proj-'));await writeFile('.sites-runtime/chatgpt-flow-check.json',JSON.stringify({id,report},null,2));
console.log('Handoff checks passed: per-question files, no audio inference, strict import, wrong attempt/question/band rejection, CSRF, idempotency, silence/Overall gating, local report persistence.');
