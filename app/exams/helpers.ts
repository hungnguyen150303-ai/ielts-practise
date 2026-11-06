import type {Question} from '../exam-data';
export const gap=(n:number,text:string,answer:string):Question=>({n,text,answer:[answer]});
export const tf=(n:number,text:string,answer:'TRUE'|'FALSE'|'NOT GIVEN'):Question=>({n,text,answer:[answer],type:'tf'});
export const choice=(n:number,text:string,answer:string,options:string[]):Question=>({n,text,answer:[answer],type:'choice',options});
export function speakingSet(part1:string[],cue:string,bullets:string[],part3:string[],titles:string[]){return [{part:1,title:titles[0],desc:'Introduction and interview · 4–5 minutes',questions:part1.map((text,i)=>({id:'s'+(i+1),text}))},{part:2,title:titles[1],desc:'Long turn · 1 minute to prepare, up to 2 minutes to speak',questions:[{id:'s7',text:cue,bullets}]},{part:3,title:titles[2],desc:'Discussion · 4–5 minutes',questions:part3.map((text,i)=>({id:'s'+(i+8),text}))}];}
