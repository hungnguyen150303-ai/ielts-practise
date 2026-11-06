// Local end-to-end check. --audio=<local mono16k WAV> also invokes Codex
// with its STT transcript. Default silence fixture uses no inference quota.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:5173';const audioPath=process.argv.find(x=>x.startsWith('--audio='))?.slice(8);
const login=await fetch(base+'/signin-with-chatgpt?return_to=/',{redirect:'manual'});const cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
const headers={Cookie:cookie,'Content-Type':'application/json',Origin:base};
async function call(url,method='GET',body){const r=await fetch(base+url,{method,headers,body:body?JSON.stringify(body):undefined});const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));return data;}
assert.equal((await call('/api/speech')).ready,true);
let wav=Buffer.alloc(32044);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(32000,40);if(audioPath)wav=await readFile(audioPath);
const prep=await fetch(base+'/api/speech',{method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'audio/wav'},body:wav});const transcription=await prep.json();assert.equal(prep.status,200,JSON.stringify(transcription));assert.equal(transcription.model,'small.en');if(audioPath)assert.ok(transcription.text.trim());else assert.equal(transcription.text,'','Silence must remain untranscribed');
const cross=await fetch(base+'/api/speech',{method:'POST',headers:{Cookie:cookie,Origin:'https://untrusted.invalid','Content-Type':'audio/wav'},body:wav});assert.equal(cross.status,403);
const id=randomUUID();const draft={id,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),answers:{reading:{},listening:{}},essays:['',''],recordings:{s1:{duration:transcription.duration,mime:'audio/wav',saved:true}},completed:['speaking'],deadlines:{},flags:[],systemFixture:true,notes:'Synthetic local STT integration check, not a learner attempt.',highlights:[],mock:false};
const uploaded=await fetch(base+`/api/practice?action=recording&id=${id}&q=s1`,{method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'audio/wav'},body:wav});assert.equal(uploaded.status,200);await call('/api/practice?action=submit','POST',draft);
const derivative=await fetch(base+`/api/grade?action=audio&id=${id}&q=s1`,{method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'audio/wav'},body:wav});assert.equal(derivative.status,200);
let report;for(let i=0;i<3;i++){report=await call('/api/grade','POST',{id});if(report.status==='complete'||report.status==='needs_retry')break;}
assert.equal(report.status,'complete',JSON.stringify(report));const answer=report.units.find(j=>j.unit==='s1');assert.equal(answer.evidence,'stt');assert.equal(answer.result.criteria.first.band,null);assert.equal(answer.result.criteria.fourth.band,null);if(audioPath)assert.equal(answer.result.transcript,transcription.text);else assert.equal(answer.result.assessable,false);assert.equal(report.bands.speaking,null);assert.equal(report.bands.overall,null);
const saved=await call('/api/practice?action=submission&id='+id);assert.ok(saved.feedback.includes('Speaking'));const again=await call('/api/grade','POST',{id});assert.equal(again.units.find(j=>j.unit==='s1').finishedAt,answer.finishedAt);await writeFile('.sites-runtime/chatgpt-flow-check.json',JSON.stringify({id,transcription,report},null,2));
console.log(JSON.stringify({ok:true,id,transcript:transcription.text,checks:'Prepare small.en, CSRF, automatic per-question STT + Codex, persisted report, original transcript, band limits, result reuse',liveCodex:!!audioPath}));
