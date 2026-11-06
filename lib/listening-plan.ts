import {getExam} from '../app/exam-catalog';
import {revisedDialogues} from '../app/listening/revised-dialogues';
import {moreDialogues} from '../app/listening/revised-dialogues-more';
export type ListeningStep={kind:'speech';role:string;text:string;part:number;label:string}|{kind:'pause';seconds:number;part:number;label:string};
export type ListeningCheckpoint={version:2;part:number;step:number;phase:'ready'|'speech'|'pause'|'review'|'done';startedAt:string;pauseUntil?:number};
const rolePattern=/(?:^|\s)([A-Z][A-Za-z]*(?: [A-Z])?|[ABC]):\s+/g;
export function dialogueTurns(script:string){const matches=[...script.matchAll(rolePattern)];if(!matches.length)return [{role:'Speaker',text:script.trim()}];const out:{role:string;text:string}[]=[];if(matches[0].index!>0){const text=script.slice(0,matches[0].index).trim();if(text)out.push({role:'Speaker',text});}for(let i=0;i<matches.length;i++){const text=script.slice(matches[i].index!+matches[i][0].length,matches[i+1]?.index??script.length).trim();if(text)out.push({role:matches[i][1],text});}return out;}
export function splitScript(script:string,marker:string){const at=script.indexOf(marker);if(at<0)throw new Error('Thiếu mốc chia nhóm câu hỏi: '+marker);const before=script.slice(0,at).trim();const tail=script.slice(at).trim();const roles=[...script.slice(0,at).matchAll(rolePattern)];const role=roles.at(-1)?.[1];return [before,role&&!/^[A-Z][A-Za-z]*(?: [A-Z])?:\s/.test(tail)?role+': '+tail:tail] as [string,string];}
const partOneMarkers:Record<string,string>={
 'academic-01':'Administrator: There are places available on Thursday.',
 'academic-02':'Caller: Is the course in the main hall?',
 'academic-03':'Caller: How long is the route?',
 'academic-04':'Caller: How long is the walk?',
 'academic-05':'Where is the class?',
 'academic-06':'Customer: How much is the course?',
 'academic-07':'Each lesson lasts forty minutes.',
 'academic-08':'Student: What is the fee?',
 'academic-09':'Do you need step-free access?',
 'academic-10':'Resident: Understood. My surname is Nolan.'
};
export function listeningGroups(examId:string,index:number){const source=getExam(examId).listening[index];if(!source)throw new Error('Part không hợp lệ');if(index===3)return [source.script];if(index===0)return splitScript(source.script,partOneMarkers[examId]);const replacement=(revisedDialogues[examId]||moreDialogues[examId])?.[index-1];if(!replacement)throw new Error('Script nghe chưa sẵn sàng');return replacement;}
export function recordingTranscript(examId:string,index:number){return listeningGroups(examId,index).join('\n\n');}
function speech(text:string,role:string,part:number,label:string):ListeningStep[]{const chunks:string[]=[];for(const sentence of text.match(/[^.!?]+(?:[.!?]+|$)/g)||[text]){let chunk='';for(const word of sentence.trim().split(/\s+/)){if(chunk&&chunk.length+word.length>180){chunks.push(chunk);chunk='';}chunk+=(chunk?' ':'')+word;}if(chunk)chunks.push(chunk);}return chunks.map(text=>({kind:'speech',text,role,part,label}));}
export function buildListeningPart(examId:string,index:number){const part=index+1;const source=getExam(examId).listening[index];if(!source)throw new Error('Part không hợp lệ');const groups=listeningGroups(examId,index);const first=part*10-9;const split=source.questions.filter(q=>q.type==='choice').length||5;const groupEnd=index===3?first+9:first+split-1;const steps:ListeningStep[]=[];const announce=(text:string,label:string)=>steps.push(...speech(text,'Narrator',part,label));
 announce(`Part ${part}. ${source.context} You now have ${index===3?'one minute':'thirty seconds'} to look at questions ${first} to ${groupEnd}.`,'Giới thiệu Part '+part);
 steps.push({kind:'pause',seconds:index===3?60:30,part,label:`Đọc câu ${first}–${groupEnd}`});
 for(let i=0;i<groups.length;i++){const start=i===0?first:first+split;const end=i===0?groupEnd:first+9;if(i>0){announce(`Now look at questions ${start} to ${end}. You have thirty seconds.`,'Hướng dẫn nhóm câu tiếp theo');steps.push({kind:'pause',seconds:30,part,label:`Đọc câu ${start}–${end}`});}announce(`Now listen and answer questions ${start} to ${end}.`,'Bắt đầu nhóm câu');for(const turn of dialogueTurns(groups[i]))steps.push(...speech(turn.text,turn.role,part,`Đang nghe câu ${start}–${end}`));}
 announce(`That is the end of Part ${part}.`,'Kết thúc Part '+part);
 if(index<3){announce('You have thirty seconds to check your answers.','Hướng dẫn kiểm tra');steps.push({kind:'pause',seconds:30,part,label:'Kiểm tra đáp án Part '+part});}else announce('The listening recordings have finished. You now have two minutes to check your answers.','Hướng dẫn kiểm tra cuối bài');return steps;}
export function listeningPlan(examId:string){return [0,1,2,3].map(i=>buildListeningPart(examId,i));}
export function voicesForRole(voices:SpeechSynthesisVoice[],role:string,roles:string[]){const english=voices.filter(v=>v.lang.toLowerCase().startsWith('en'));const ordered=[...english.filter(v=>v.lang.toLowerCase().startsWith('en-gb')),...english.filter(v=>!v.lang.toLowerCase().startsWith('en-gb'))];const index=role==='Narrator'?0:1+roles.indexOf(role);return ordered.length?ordered[Math.max(0,index)%ordered.length]:null;}
