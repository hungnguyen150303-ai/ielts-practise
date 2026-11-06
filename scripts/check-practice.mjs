import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {passages,listening,speaking,writing,band,normalize} from '../app/exam-data.ts';
import {zip} from '../lib/browser-files.ts';
const base=process.env.PRACTICE_TEST_URL||'http://127.0.0.1:5173';
assert.ok(new URL(base).hostname==='127.0.0.1','Smoke test must use local preview only');
for(const groups of [passages,listening]){const qs=groups.flatMap(p=>p.questions);assert.equal(qs.length,40);assert.deepEqual(qs.map(q=>q.n),Array.from({length:40},(_,i)=>i+1));assert.ok(qs.every(q=>q.answer.length));}
assert.equal(speaking.flatMap(p=>p.questions).length,11);assert.equal(writing.length,2);assert.equal(band(30),7);assert.equal(band(39),9);assert.equal(normalize(' TRUE. '),'true');
const wordCount=passages.flatMap(p=>p.paragraphs).join(' ').trim().split(/\s+/).length;assert.ok(wordCount>=2150&&wordCount<=2750,`Reading word count: ${wordCount}`);
const auth=await fetch(base+'/signin-with-chatgpt?return_to=/',{redirect:'manual'});const cookie=auth.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie,'local sign-in cookie');
const headers={'Content-Type':'application/json',Cookie:cookie};
async function call(path,method='GET',body){const r=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined});assert.equal(r.status,200,await r.clone().text());return r.json();}
const id=randomUUID();const answers=Object.fromEntries([['reading',passages],['listening',listening]].map(([s,groups])=>[s,Object.fromEntries(groups.flatMap(p=>p.questions).map(q=>[q.n,q.answer[0]]))]));
const state={id,systemFixture:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),answers,essays:['Local test essay one','Local test essay two'],recordings:{},completed:['reading','listening'],deadlines:{},flags:[],notes:'Local smoke test only',highlights:[],mock:false};
await call('/api/practice','POST',state);assert.equal((await call('/api/practice?fixture=1')).id,id);
const wave=new Uint8Array(16044);const w=new DataView(wave.buffer);for(const[i,s]of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let j=0;j<s.length;j++)wave[i+j]=s.charCodeAt(j);w.setUint32(4,16036,true);w.setUint32(16,16,true);w.setUint16(20,1,true);w.setUint16(22,1,true);w.setUint32(24,8000,true);w.setUint32(28,16000,true);w.setUint16(32,2,true);w.setUint16(34,16,true);w.setUint32(40,16000,true);
const upload=await fetch(base+`/api/practice?action=recording&id=${id}&q=s1`,{method:'POST',headers:{Cookie:cookie,'Content-Type':'audio/wav'},body:wave});assert.equal(upload.status,200,await upload.text());
state.recordings={s1:{duration:1,mime:'audio/wav',saved:true}};const saved=await call('/api/practice?action=submit','POST',state);assert.equal(saved.scores.reading.raw,40);assert.equal(saved.scores.listening.raw,40);assert.ok(saved.submittedAt);
const same=await call('/api/practice?action=submit','POST',{...state,essays:['changed','changed']});assert.equal(same.essays[0],state.essays[0]);
const recording=await fetch(base+`/api/practice?action=recording&id=${id}&q=s1`,{headers:{Cookie:cookie}});assert.deepEqual(new Uint8Array(await recording.arrayBuffer()),wave);
const unauth=await fetch(base+'/api/practice?action=history');assert.equal(unauth.status,401);
const mcp=async(name,args={})=>call('/mcp','POST',{jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}});
const tools=await call('/mcp','POST',{jsonrpc:'2.0',id:1,method:'tools/list'});assert.equal(tools.result.tools.length,4);
const read=await mcp('read_ielts_submission',{submission_id:id});assert.equal(JSON.parse(read.result.content[0].text).essays[1],state.essays[1]);
const audio=await mcp('read_ielts_recording',{submission_id:id,question_id:'s1'});assert.equal(audio.result.content[0].type,'audio');assert.equal(Buffer.from(audio.result.content[0].data,'base64').length,wave.length);
await mcp('save_ielts_feedback',{submission_id:id,feedback:'LOCAL TEST ONLY: feedback round-trip works.'});const withFeedback=await call('/api/practice?action=submission&id='+id);assert.match(withFeedback.feedback,/round-trip/);
const archive=await zip([{name:'Bài-làm.md',blob:new Blob(['hello IELTS'])},{name:'Speaking-s1.wav',blob:new Blob([wave],{type:'audio/wav'})}]);await writeFile('.sites-runtime/export-check.zip',new Uint8Array(await archive.arrayBuffer()));
console.log(JSON.stringify({ok:true,questions:[40,40],readingWords:wordCount,tests:'draft, audio upload/playback, scoring, immutable submission, auth, MCP read/audio/feedback, ZIP generation'}));
