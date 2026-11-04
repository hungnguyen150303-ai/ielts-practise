// Exercises the real grading state machine with an in-memory local bucket and
// mocked provider responses. No API key or network requests are used.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import * as zod from 'zod';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const values=new Map();let version=0;
const bucket={
 async get(key){const item=values.get(key);return item?{etag:item.etag,json:async()=>JSON.parse(item.text),arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer}:null;},
 async head(key){return values.has(key)?{etag:values.get(key).etag}:null;},
 async put(key,value,options={}){const old=values.get(key);const condition=options.onlyIf;if(condition?.etagDoesNotMatch==='*'&&old)return null;if(condition?.etagMatches&&old?.etag!==condition.etagMatches)return null;const etag=String(++version);values.set(key,{text:typeof value==='string'?value:'{}',etag});return {etag};}
};
const config={BUCKET:bucket,OPENAI_API_KEY:'fixture-key-never-usable',IELTS_AI_ENABLED:'1',IELTS_GRADING_PROVIDER:'api'};
let calls=0;let mode='success';let audioAssessable=true;
const result=(band,assessable=true)=>({assessable,summary:'Fixture result — not an AI evaluation.',criteria:Object.fromEntries(['first','lexical','grammar','fourth'].map(k=>[k,{band:assessable?band:null,reason:'Synthetic evidence for state-machine tests.'}])),errors:[],improvements:['Fixture improvement'],sampleAnswer:'',transcript:null});
const context=vm.createContext({Response,Request,Headers,URL,AbortSignal,Uint8Array,ArrayBuffer,DataView,btoa,console,fetch:async(url,options)=>{calls++;assert.ok(url.startsWith('https://api.openai.com/v1/'));const body=JSON.parse(options.body);assert.equal(body.store,false);if(mode==='quota')return Response.json({error:{type:'insufficient_quota',code:'credit_balance_exhausted'}},{status:429});if(mode==='rate')return Response.json({error:{type:'rate_limit_exceeded'}},{status:429});if(mode==='bad_json')return Response.json({status:'completed',output:[{content:[{type:'output_text',text:'not json'}]}]});let value;if(url.endsWith('/responses')){assert.equal(body.text.format.strict,true);const prompt=JSON.parse(body.input);value=result(prompt.learnerAnswer?(prompt.task.title.includes('1')?6:7):7);return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(value)}]}]});}assert.equal(body.messages[1].content[1].input_audio.format,'wav');value=result(7,audioAssessable);return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]});}});
const cache=new Map();
const synthetic=(id,values)=>new vm.SyntheticModule(Object.keys(values),function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context,identifier:id});
async function load(id){if(cache.has(id))return cache.get(id);if(id==='cloudflare:workers'){const m=synthetic(id,{env:config});cache.set(id,m);return m;}if(id==='zod'){const m=synthetic(id,{z:zod.z});cache.set(id,m);return m;}const source=await fs.readFile(id,'utf8');const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;const module=new vm.SourceTextModule(js,{context,identifier:id,initializeImportMeta(meta){meta.env={DEV:true};}});cache.set(id,module);await module.link(async(spec,parent)=>{if(spec==='cloudflare:workers'||spec==='zod')return load(spec);const resolved=path.resolve(path.dirname(parent.identifier),spec);return load(resolved.endsWith('.ts')?resolved:resolved+'.ts');});return module;}
const module=await load(path.join(root,'lib/ai-grading.ts'));await module.evaluate();const {gradeNext,gradeReport}=module.namespace;
const state=(id,recordings={})=>({id,essays:['sample task one','sample task two'],recordings,completed:['listening','reading'],scores:{listening:{estimatedBand:6.5},reading:{estimatedBand:6.5}}});
const save=async s=>bucket.put(`owner/submissions/${s.id}.json`,JSON.stringify(s));
const id='full-fixture-01';const s=state(id,Object.fromEntries(Array.from({length:11},(_,i)=>['s'+(i+1),{saved:true}])));await save(s);for(let i=1;i<=11;i++)await bucket.put(`owner/assessment-audio/${id}/s${i}.wav`,new Uint8Array([1]));
const before=calls;await Promise.all([gradeNext('owner',id),gradeNext('owner',id)]);assert.equal(calls-before,1,'Atomic job lease must prevent duplicate provider calls');
let report;for(let i=0;i<20;i++){report=await gradeNext('owner',id);if(report.status==='complete')break;}
assert.equal(report.status,'complete');assert.equal(report.units.length,14);assert.equal(report.bands.writing,6.5);assert.equal(report.bands.speaking,7);assert.equal(report.bands.overall,6.5);assert.ok(JSON.parse(values.get(`owner/submissions/${id}.json`).text).feedback.includes('Báo cáo'));
const completedCalls=calls;await gradeNext('owner',id);assert.equal(calls,completedCalls,'Completed submission must not call provider again');
const partialId='partial-fixture-01';const partial=state(partialId,{s1:{saved:true}});partial.essays=['sample',''];await save(partial);await bucket.put(`owner/assessment-audio/${partialId}/s1.wav`,new Uint8Array([1]));audioAssessable=false;for(let i=0;i<4;i++)report=await gradeNext('owner',partialId);assert.equal(report.bands.writing,null);assert.equal(report.bands.speaking,null);assert.equal(report.bands.overall,null);audioAssessable=true;
const quotaId='quota-fixture-01';await save(state(quotaId));mode='quota';report=await gradeNext('owner',quotaId);assert.equal(report.status,'needs_retry');assert.match(report.message,/credit/);const stopped=calls;await gradeNext('owner',quotaId);assert.equal(calls,stopped,'Quota failures must not automatically retry');mode='success';report=await gradeNext('owner',quotaId,true);assert.equal(report.units.find(j=>j.unit==='w1').status,'done');assert.equal(report.units.find(j=>j.unit==='w1').attempts,2);
const missingId='missing-fixture-01';await save(state(missingId,{s1:{saved:true}}));report=await gradeNext('owner',missingId);assert.ok(report.units.some(j=>j.unit==='w1'&&j.status==='done'),'Writing must work even while audio conversion is pending');await gradeNext('owner',missingId);report=await gradeReport('owner',missingId);assert.equal(report.status,'waiting_audio');
config.IELTS_AI_ENABLED='0';const disabledId='disabled-fixture-01';await save(state(disabledId));const blocked=calls;report=await gradeNext('owner',disabledId);assert.equal(report.status,'waiting_setup');assert.equal(calls,blocked);
console.log('Fixture checks passed: duplicate leases, persisted report, partial/silent samples, weighting/overall, quota pause/retry, missing audio, disabled provider. No live AI requests used.');
