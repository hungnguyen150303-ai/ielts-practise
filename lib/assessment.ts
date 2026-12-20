import {z} from 'zod';
export const criterionSchema=z.object({band:z.number().min(0).max(9).multipleOf(.5).nullable(),reason:z.string().max(2500)}).strict();
export const assessmentSchema=z.object({assessable:z.boolean(),summary:z.string().max(4000),criteria:z.object({first:criterionSchema,lexical:criterionSchema,grammar:criterionSchema,fourth:criterionSchema}).strict(),errors:z.array(z.object({quote:z.string().max(1200),correction:z.string().max(1600),explanation:z.string().max(2000),timestamp:z.string().max(80).nullable()}).strict()).max(15),improvements:z.array(z.string().max(2000)).max(8),sampleAnswer:z.string().max(7000),transcript:z.string().max(12000).nullable()}).strict();
export type Assessment=z.infer<typeof assessmentSchema>;
export type UnitId='w1'|'w2'|'speaking'|`s${number}`;
export type SpeakingMode='transcript'|'audio'|'pending';
export type RecognitionQuality={wordCount:number;uncertainWordCount:number|null;uncertainWords:string[];note:string};
export type GradeJob={unit:UnitId;status:'running'|'done'|'error';phase?:'transcribing'|'assessing';phaseStartedAt?:string;startedAt:string;finishedAt?:string;result?:Assessment;error?:string;attempts:number;model:string;evidence?:'text'|'audio'|'stt'};
export type GradeReport={status:'complete'|'processing'|'waiting_setup'|'needs_retry'|'waiting_audio'|'waiting_chat'|'no_work';message:string;units:GradeJob[];missingAudio:string[];nextUnit:UnitId|null;bands:{listening:number|null;reading:number|null;writing:number|null;speaking:number|null;overall:number|null};feedback:string;configured:boolean;provider:'chatgpt'|'api';speakingMode:SpeakingMode;recognition:Record<string,RecognitionQuality>;totalUnits:number;transcription:{total:number;completed:number;activeUnit:UnitId|null};};
export function half(n:number){return Math.round((n+Number.EPSILON)*2)/2;}
export function assessmentMean(a?:Assessment){if(!a?.assessable)return null;const bands=Object.values(a.criteria).map(c=>c.band);return bands.every((x):x is number=>typeof x==='number')?bands.reduce((s,n)=>s+n,0)/4:null;}
// Language practice through ASR uses two criteria, separately from IELTS bands.
export function transcriptMean(a?:Assessment){if(!a?.assessable)return null;const {lexical,grammar}=a.criteria;return typeof lexical.band==='number'&&typeof grammar.band==='number'?(lexical.band+grammar.band)/2:null;}
export function speakingScoreMode(jobs:GradeJob[]):SpeakingMode{const speech=jobs.filter(j=>j.unit.startsWith('s'));if(speech.some(j=>j.evidence==='stt'))return 'transcript';return speech.some(j=>j.evidence==='audio'||assessmentMean(j.result)!==null)?'audio':'pending';}
export function criterionRows(unit:UnitId,result:Assessment,evidence?:GradeJob['evidence']){
 const labels=unit.startsWith('w')?{first:'Task Achievement / Response',lexical:'Lexical Resource',grammar:'Grammar',fourth:'Coherence & Cohesion'}:{first:'Fluency & Coherence',lexical:'Lexical Resource',grammar:'Grammar',fourth:'Pronunciation'};
 const keys:(keyof Assessment['criteria'])[]=!unit.startsWith('w')&&evidence==='stt'?['lexical','grammar']:['first','lexical','grammar','fourth'];
 return keys.map(key=>({key,label:labels[key],...result.criteria[key]}));
}
export function recognitionQuality(t:{text:string;segments?:{words?:{word:string;probability:number}[]}[]}):RecognitionQuality{
 const words=(t.segments||[]).flatMap(s=>s.words||[]).filter(w=>typeof w.word==='string'&&Number.isFinite(w.probability)&&w.probability>=0&&w.probability<=1);
 const uncertain=words.filter(w=>w.probability<.65);
 return {wordCount:t.text.trim()?t.text.trim().split(/\s+/u).length:0,uncertainWordCount:words.length?uncertain.length:null,uncertainWords:[...new Set(uncertain.map(w=>w.word.trim()).filter(Boolean))].slice(0,12),note:'Các từ này có độ tin cậy STT dưới 0.65; nên nghe lại để đối chiếu. Tiếng ồn, micro và cách nói đều có thể ảnh hưởng. Đây không phải điểm Pronunciation hoặc kết luận phát âm sai.'};
}
export function scoreBands(s:any,jobs:GradeJob[]){
 const find=(unit:UnitId)=>jobs.find(j=>j.unit===unit&&j.status==='done')?.result;
 const task1=assessmentMean(find('w1')),task2=assessmentMean(find('w2'));
 const mode=speakingScoreMode(jobs),mean=mode==='transcript'?transcriptMean:assessmentMean;
 const speakingResult=mean(find('speaking'));
 const groups=[[1,2,3,4,5,6],[7],[8,9,10,11]];
 const allFinished=groups.flat().every(n=>!!find(`s${n}`));
 // Process all questions; require usable language in each Part. A short or
 // silent individual response is not assigned a score or silently invented.
 const enoughSpeech=mode==='transcript'?allFinished&&groups.every(group=>group.some(n=>mean(find(`s${n}`))!==null)):groups.flat().every(n=>mean(find(`s${n}`))!==null);
 const bands={listening:s.completed?.includes('listening')?s.scores?.listening?.estimatedBand??null:null,reading:s.completed?.includes('reading')?s.scores?.reading?.estimatedBand??null:null,writing:task1!==null&&task2!==null?half((task1+2*task2)/3):null,speaking:enoughSpeech&&speakingResult!==null?half(speakingResult):null,overall:null as number|null};
 if([bands.listening,bands.reading,bands.writing,bands.speaking].every(x=>typeof x==='number'))bands.overall=half((bands.listening!+bands.reading!+bands.writing!+bands.speaking!)/4);
 return bands;
}
export function expectedUnits(s:any):UnitId[]{const units:UnitId[]=[];if(s.essays?.[0]?.trim())units.push('w1');if(s.essays?.[1]?.trim())units.push('w2');for(let i=1;i<=11;i++)if(s.recordings?.[`s${i}`])units.push(`s${i}`);if(Object.keys(s.recordings||{}).length)units.push('speaking');return units;}
export function resultMarkdown(unit:UnitId,result:Assessment,evidence?:GradeJob['evidence']){const title=unit==='w1'?'Writing Task 1':unit==='w2'?'Writing Task 2':unit==='speaking'?'Speaking — tổng hợp':`Speaking Part ${Number(unit.slice(1))<=6?1:unit==='s7'?2:3} · câu ${unit.slice(1)}`;return `## ${title}\n${evidence==='stt'?'Điểm luyện qua transcript: chỉ tính Từ vựng và Ngữ pháp.\n':''}${result.summary}\n${result.assessable?'':'Chưa đủ dữ liệu để cho điểm.\n'}${criterionRows(unit,result,evidence).map(c=>`- ${c.label}: ${c.band===null?'Chưa đủ dữ liệu':c.band} — ${c.reason}`).join('\n')}\n\n${result.errors.length?'### Lỗi & cách sửa\n'+result.errors.map(e=>`- ${e.timestamp?'['+e.timestamp+'] ':''}“${e.quote}” → “${e.correction}”\n  ${e.explanation}`).join('\n'):''}\n\n### Cần cải thiện\n${result.improvements.map(x=>'- '+x).join('\n')}\n\n${result.sampleAnswer?'### Gợi ý diễn đạt\n'+result.sampleAnswer:''}\n\n${result.transcript?'### Transcript\n'+result.transcript:''}`;}
export function reportMarkdown(s:any,jobs:GradeJob[],recognition:Record<string,RecognitionQuality>={}){
 const bands=scoreBands(s,jobs),limited=speakingScoreMode(jobs)==='transcript';
 const basis=limited?'Speaking qua transcript = trung bình Từ vựng và Ngữ pháp trong nhận xét tổng hợp, làm tròn 0.5. Fluency & Coherence và Pronunciation không tham gia cách tính này. Overall luyện = trung bình 4 kỹ năng, với Speaking theo 2 tiêu chí; không tương đương Overall IELTS chính thức.':'Điểm thực hành theo các tiêu chí có đủ bằng chứng.';
 return `# Báo cáo IELTS Studio\nBand thực hành do AI ước lượng; đề tự biên soạn chưa chuẩn hóa.\n\n${basis}\n\n${Object.entries(bands).map(([k,v])=>`${limited&&k==='speaking'?'Speaking qua transcript':limited&&k==='overall'?'Overall luyện (Speaking 2 tiêu chí)':k}: ${v===null?'Chờ đủ dữ liệu':v.toFixed(1)}`).join(' · ')}\n\n${jobs.filter(j=>j.status==='done'&&j.result).map(j=>resultMarkdown(j.unit,j.result!,j.evidence)).join('\n\n')}\n\n${Object.entries(recognition).map(([unit,q])=>`### Chất lượng nhận dạng ${unit}\nSTT nhận được ${q.wordCount} từ. ${q.uncertainWordCount===null?'Chưa có dữ liệu độ tin cậy từng từ.':`${q.uncertainWordCount} từ cần đối chiếu audio${q.uncertainWords.length?': '+q.uncertainWords.join(', '):''}.`} ${q.note}`).join('\n\n')}\n\nOverall cần Nghe/Đọc hoàn thành và cả hai task Writing. Speaking qua transcript cần xử lý đủ 11 câu, có dữ liệu ngôn ngữ ở cả 3 Part và nhận xét tổng hợp đủ Từ vựng/Ngữ pháp. Bản ghi trống không được tự gán điểm.`;
}
