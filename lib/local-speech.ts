import {env} from 'cloudflare:workers';
import {z} from 'zod';
const transcriptionSchema=z.object({model:z.literal('small.en'),engine:z.literal('faster-whisper'),text:z.string().max(12000),duration:z.number().positive().max(185),speechDuration:z.number().min(0).max(185),loadSeconds:z.number().min(0),transcriptionSeconds:z.number().min(0),segments:z.array(z.object({start:z.number(),end:z.number(),text:z.string(),avgLogprob:z.number(),words:z.array(z.object({word:z.string(),start:z.number(),end:z.number(),probability:z.number()}))})).max(1000)});
export type Transcription=z.infer<typeof transcriptionSchema>;
type SpeechEnv={IELTS_STT_AVAILABLE?:string;IELTS_CHATGPT_BRIDGE_URL?:string;IELTS_CHATGPT_BRIDGE_TOKEN?:string};
export function speechReady(){return !!import.meta.env.DEV&&(env as unknown as SpeechEnv).IELTS_STT_AVAILABLE==='1';}
export function validateWav(bytes:ArrayBuffer,maxSeconds=185){if(bytes.byteLength<44||bytes.byteLength>44+maxSeconds*32000)throw new Error('Bản ghi quá dài hoặc chưa có âm thanh.');const v=new DataView(bytes);const str=(n:number)=>String.fromCharCode(...new Uint8Array(bytes,n,4));if(str(0)!=='RIFF'||str(8)!=='WAVE'||str(12)!=='fmt '||v.getUint16(20,true)!==1||v.getUint16(22,true)!==1||v.getUint32(24,true)!==16000||v.getUint16(34,true)!==16||str(36)!=='data'||v.getUint32(40,true)!==bytes.byteLength-44)throw new Error('Cần WAV PCM mono 16 kHz, 16-bit.');}
export async function localTranscription(bytes:ArrayBuffer):Promise<Transcription>{
 if(!speechReady())throw new Error('small.en chưa sẵn sàng. Cài STT local và khởi động lại IELTS Studio.');validateWav(bytes);
 const c=env as unknown as SpeechEnv;const url=new URL(c.IELTS_CHATGPT_BRIDGE_URL!);url.pathname='/transcribe';
 const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+c.IELTS_CHATGPT_BRIDGE_TOKEN,'Content-Type':'audio/wav'},body:bytes,signal:AbortSignal.timeout(310000)});const result:any=await r.json();if(!r.ok)throw new Error(result.error||'STT local chưa xử lý được bản ghi.');return transcriptionSchema.parse(result);
}
