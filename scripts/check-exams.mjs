// Original exam content and per-exam persistence; no model or learner microphone calls.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import {randomUUID} from 'node:crypto';
const context=vm.createContext({});const cache=new Map();
async function load(id){if(cache.has(id))return cache.get(id);const source=await fs.readFile(id,'utf8');const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;const m=new vm.SourceTextModule(js,{context,identifier:id});cache.set(id,m);await m.link((s,p)=>load(path.resolve(path.dirname(p.identifier),s+'.ts')));return m;}
const catalog=await load(path.resolve('app/exam-catalog.ts'));await catalog.evaluate();const {exams,getExam}=catalog.namespace;
assert.equal(exams.length,3);assert.equal(new Set(exams.map(e=>e.id)).size,3);assert.equal(getExam().id,'academic-01');assert.throws(()=>getExam('invalid'));
const counts=[];
for(const e of exams){assert.equal(e.passages.length,3);assert.equal(e.listening.length,4);for(const groups of [e.passages,e.listening]){const qs=groups.flatMap(p=>p.questions);assert.equal(qs.length,40,e.id);assert.deepEqual(Array.from(qs,q=>q.n),Array.from({length:40},(_,i)=>i+1));for(const q of qs){assert.ok(q.answer.length&&q.answer.every(a=>a.trim()),e.id+': '+q.n);if(q.type==='choice')assert.ok(q.options.some(o=>o.startsWith(q.answer[0]+'.')));}}
 assert.equal(e.writing.length,2);assert.equal(e.speaking.flatMap(p=>p.questions).length,11);assert.deepEqual(Array.from(e.speaking,p=>p.questions.length),[6,1,4]);assert.equal(e.chartData.reduce((s,r)=>s+r.a,0),100);assert.equal(e.chartData.reduce((s,r)=>s+r.b,0),100);assert.ok(e.chartData.every(r=>r.a<=e.chart.max&&r.b<=e.chart.max));const words=e.passages.flatMap(p=>p.paragraphs).join(' ').trim().split(/\s+/).length;assert.ok(words>=2150&&words<=2750,`${e.id}: ${words} Reading words`);counts.push({exam:e.id,readingWords:words,listeningWords:e.listening.map(p=>p.script.split(/\s+/).length)});
}
assert.equal(new Set(exams.flatMap(e=>e.passages.map(p=>p.title))).size,9);assert.equal(new Set(exams.flatMap(e=>e.writing.map(p=>p.prompt))).size,6);
const base=process.env.PRACTICE_TEST_URL||'http://127.0.0.1:5173';assert.equal(new URL(base).hostname,'127.0.0.1');
// Fixture drafts use their own key and submitted fixtures are always hidden.
const signIn=await fetch(base+'/signin-with-chatgpt?return_to=/',{redirect:'manual'});const actualCookie=signIn.headers.get('set-cookie')?.split(';')[0];assert.ok(actualCookie);
const headers={'Content-Type':'application/json',Cookie:actualCookie};
async function call(query,method='GET',body){const r=await fetch(base+'/api/practice'+query,{method,headers,body:body?JSON.stringify(body):undefined});assert.equal(r.status,200,await r.clone().text());return r.json();}
const before=await call('');const beforeHistory=await call('?action=history');
for(const e of exams){const state={id:randomUUID(),examId:e.id,systemFixture:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),answers:Object.fromEntries([['reading',e.passages],['listening',e.listening]].map(([s,g])=>[s,Object.fromEntries(g.flatMap(p=>p.questions).map(q=>[q.n,q.answer[0]]))])),essays:['Fixture Task 1','Fixture Task 2'],recordings:{},completed:['reading','listening'],deadlines:{},flags:[],notes:'Automated exam regression fixture',highlights:[],mock:false};await call('','POST',state);assert.equal((await call('?fixture=1')).examId,e.id);const saved=await call('?action=submit','POST',state);assert.equal(saved.examId,e.id);assert.equal(saved.scores.reading.raw,40,e.id);assert.equal(saved.scores.listening.raw,40,e.id);assert.ok(saved.archivedAt);const read=await fetch(base+'/mcp',{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'read_ielts_submission',arguments:{submission_id:state.id}}})});const m=JSON.parse((await read.json()).result.content[0].text);assert.equal(m.writingPrompts[1].prompt,e.writing[1].prompt);assert.equal(m.speakingPrompts[0].questions[0].text,e.speaking[0].questions[0].text);assert.deepEqual(m.task1Chart.years,Array.from(e.chart.years));}
assert.deepEqual(await call(''),before,'Fixtures must not replace the learner draft');assert.deepEqual(await call('?action=history'),beforeHistory,'Fixtures must never appear in learner history');
console.log(JSON.stringify({ok:true,exams:counts,checks:'content, scoring, immutable exam identity, correct MCP prompts/chart, hidden fixtures, learner draft preserved'}));
