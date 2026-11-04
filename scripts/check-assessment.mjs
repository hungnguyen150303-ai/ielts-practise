import assert from 'node:assert/strict';
import {assessmentSchema,scoreBands,expectedUnits,half} from '../lib/assessment.ts';
const assessment=(band)=>assessmentSchema.parse({assessable:true,summary:'test',criteria:Object.fromEntries(['first','lexical','grammar','fourth'].map(x=>[x,{band,reason:'evidence'}])),errors:[],improvements:['practice'],sampleAnswer:'',transcript:null});
const job=(unit,band)=>({unit,status:'done',startedAt:new Date().toISOString(),model:'test',attempts:1,result:assessment(band)});
const state={completed:['reading','listening'],scores:{listening:{estimatedBand:6.5},reading:{estimatedBand:6.5}},essays:['task one','task two'],recordings:Object.fromEntries(Array.from({length:11},(_,i)=>['s'+(i+1),{}]))};
assert.equal(half(6.25),6.5);assert.equal(half(6.75),7);
const jobs=[job('w1',5),job('w2',5),...Array.from({length:11},(_,i)=>job('s'+(i+1),7)),job('speaking',7)];
assert.equal(scoreBands(state,jobs).overall,6.5);assert.equal(scoreBands(state,jobs.filter(j=>j.unit!=='s11')).overall,null);assert.equal(scoreBands(state,jobs.filter(j=>j.unit!=='w2')).writing,null);assert.equal(scoreBands({...state,completed:['reading']},jobs).overall,null);assert.equal(expectedUnits(state).length,14);
const weighted=[job('w1',6),job('w2',7)];assert.equal(scoreBands(state,weighted).writing,6.5);assert.throws(()=>assessment(7.3));assert.throws(()=>assessment(10));console.log('Assessment checks passed: weighting, rounding, coverage, schema validation.');
