import {localRecording} from './browser-files';
export async function toAssessmentWav(blob:Blob):Promise<Blob>{
 const decoder=new OfflineAudioContext(1,1,16000);
 const audio=await decoder.decodeAudioData(await blob.arrayBuffer());
 if(!Number.isFinite(audio.duration)||audio.duration<=0||audio.duration>185)throw new Error('Bản ghi phải dài hơn 0 và không quá 3 phút.');
 const ctx=new OfflineAudioContext(1,Math.ceil(Math.min(audio.duration,180)*16000),16000);
 const source=ctx.createBufferSource();source.buffer=audio;source.connect(ctx.destination);source.start();
 const pcm=(await ctx.startRendering()).getChannelData(0);const bytes=new ArrayBuffer(44+pcm.length*2);const v=new DataView(bytes);
 const str=(offset:number,text:string)=>{for(let i=0;i<text.length;i++)v.setUint8(offset+i,text.charCodeAt(i));};
 str(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,pcm.length*2,true);for(let i=0;i<pcm.length;i++){const n=Math.max(-1,Math.min(1,pcm[i]));v.setInt16(44+i*2,n<0?n*32768:n*32767,true);}return new Blob([bytes],{type:'audio/wav'});
}
export async function prepareAssessmentAudio(id:string,questions:string[],onProgress?:(message:string)=>void){for(const q of questions){onProgress?.('Đang chuẩn bị bản ghi '+q+'…');const cacheKey=id+'/'+q+'/assessment';let wav=await localRecording(cacheKey);if(!wav){let source=await localRecording(id+'/'+q);if(!source){const r=await fetch(`/api/practice?action=recording&id=${id}&q=${q}`);if(!r.ok)throw new Error('Chưa tải được bản ghi '+q);source=await r.blob();}try{wav=await toAssessmentWav(source);}catch{throw new Error('Trình duyệt chưa giải mã được bản ghi '+q+'. Hãy mở bằng Chrome/Edge và thử lại. Bản gốc vẫn được lưu.');}await localRecording(cacheKey,wav);}const r=await fetch(`/api/grade?action=audio&id=${id}&q=${q}`,{method:'POST',headers:{'Content-Type':'audio/wav'},body:wav});if(!r.ok){const body=await r.json() as any;throw new Error(body.error||'Chưa chuẩn bị được âm thanh');}}}
