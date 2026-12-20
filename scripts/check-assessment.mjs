import assert from 'node:assert/strict';
import {assessmentSchema,scoreBands,expectedUnits,half,criterionRows,recognitionQuality,transcriptMean,reportMarkdown,speakingScoreMode} from '../lib/assessment.ts';
const assessment=(band)=>assessmentSchema.parse({assessable:true,summary:'test',criteria:Object.fromEntries(['first','lexical','grammar','fourth'].map(x=>[x,{band,reason:'evidence'}])),errors:[],improvements:['practice'],sampleAnswer:'',transcript:null});
const job=(unit,band)=>({unit,status:'done',startedAt:new Date().toISOString(),model:'test',attempts:1,result:assessment(band)});
const state={completed:['reading','listening'],scores:{listening:{estimatedBand:6.5},reading:{estimatedBand:6.5}},essays:['task one','task two'],recordings:Object.fromEntries(Array.from({length:11},(_,i)=>['s'+(i+1),{}]))};
assert.equal(half(6.25),6.5);assert.equal(half(6.75),7);
const jobs=[job('w1',5),job('w2',5),...Array.from({length:11},(_,i)=>job('s'+(i+1),7)),job('speaking',7)];
assert.equal(scoreBands(state,jobs).overall,6.5);assert.equal(scoreBands(state,jobs.filter(j=>j.unit!=='s11')).overall,null);assert.equal(scoreBands(state,jobs.filter(j=>j.unit!=='w2')).writing,null);assert.equal(scoreBands({...state,completed:['reading']},jobs).overall,null);assert.equal(expectedUnits(state).length,14);
const weighted=[job('w1',6),job('w2',7)];assert.equal(scoreBands(state,weighted).writing,6.5);assert.throws(()=>assessment(7.3));assert.throws(()=>assessment(10));console.log('Assessment checks passed: weighting, rounding, coverage, schema validation.');

// Transcript-practice scoring never treats ASR confidence as pronunciation.
const sttJobs=jobs.map(j=>j.unit.startsWith('s')?{...j,evidence:'stt',result:{...j.result,criteria:{...j.result.criteria,first:{band:null,reason:'excluded'},fourth:{band:null,reason:'excluded'}}}}:j);
assert.equal(speakingScoreMode(sttJobs),'transcript');assert.equal(scoreBands(state,sttJobs).speaking,7);assert.equal(scoreBands(state,sttJobs).overall,6.5);
const summary=sttJobs.find(j=>j.unit==='speaking');summary.result.criteria.lexical.band=5;summary.result.criteria.grammar.band=6;
assert.equal(transcriptMean(summary.result),5.5);assert.equal(scoreBands(state,sttJobs).speaking,5.5,'Use the holistic summary, not the average of per-question bands');
summary.result.criteria.first.band=9;summary.result.criteria.fourth.band=9;assert.equal(scoreBands(state,sttJobs).speaking,5.5,'Excluded criteria cannot affect the transcript score');
assert.deepEqual(criterionRows('speaking',summary.result,'stt').map(c=>c.key),['lexical','grammar']);assert.equal(criterionRows('w1',jobs[0].result,'text').length,4);
assert.equal(scoreBands(state,sttJobs.filter(j=>j.unit!=='s11')).speaking,null,'A full attempt needs all questions processed');
const blankPart=sttJobs.map(j=>j.unit==='s7'?{...j,result:{...j.result,assessable:false}}:j);assert.equal(scoreBands(state,blankPart).speaking,null,'A missing usable Part 2 prevents an overall estimate');
const oneShortAnswer=sttJobs.map(j=>j.unit==='s1'?{...j,result:{...j.result,assessable:false}}:j);assert.equal(scoreBands(state,oneShortAnswer).speaking,5.5,'One unassessable short answer does not discard other supported Part 1 evidence');
const q=recognitionQuality({text:'I like green tea',segments:[{words:[{word:'green',probability:.4},{word:'tea',probability:.9}]}]});assert.equal(q.wordCount,4);assert.equal(q.uncertainWordCount,1);assert.deepEqual(q.uncertainWords,['green']);assert.ok(!('band' in q));assert.match(q.note,/không phải điểm Pronunciation/);assert.equal(recognitionQuality({text:'Hello'}).uncertainWordCount,null,'Missing confidence cannot mean perfect clarity');
const markdown=reportMarkdown(state,sttJobs,{s1:q});assert.match(markdown,/Speaking qua transcript/);assert.match(markdown,/Overall luyện/);assert.ok(!markdown.includes('- Pronunciation:'));assert.ok(!markdown.includes('- Fluency & Coherence:'));
console.log('Transcript practice checks passed: two-criterion formula, holistic summary, three-Part coverage, excluded criteria, uncertain STT words, labelled practice export.');
