import {spawn} from 'node:child_process';
import {access,mkdir,mkdtemp,writeFile,unlink,rmdir,readdir} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./stt/transcribe.py',import.meta.url));
function paths(){const home=process.env.IELTS_STT_HOME||path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'.local','share'),'IELTSStudio','stt');return {home,python:process.env.IELTS_STT_PYTHON||path.join(home,'venv',process.platform==='win32'?'Scripts/python.exe':'bin/python')};}
export async function sttAvailable(){const {home,python}=paths();try{await access(python);const snapshots=path.join(home,'models','models--Systran--faster-whisper-small.en','snapshots');for(const name of await readdir(snapshots)){try{await access(path.join(snapshots,name,'model.bin'));return true;}catch{}}return false;}catch{return false;}}
export async function transcribeLocally(bytes){
 const {home,python}=paths();
 const wav=Buffer.from(bytes);if(wav.length<44||wav.length>6500000||wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE'||wav.toString('ascii',12,16)!=='fmt '||wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||wav.readUInt32LE(24)!==16000||wav.readUInt16LE(34)!==16||wav.toString('ascii',36,40)!=='data'||wav.readUInt32LE(40)!==wav.length-44||wav.length>44+185*32000)throw new Error('Cần WAV PCM mono 16 kHz, tối đa 3 phút.');
 if(!await sttAvailable())throw new Error('small.en chưa sẵn sàng trên máy. Xem hướng dẫn cài STT local trong README.');
 const temp=path.join(home,'temporary-audio');await mkdir(temp,{recursive:true});const folder=await mkdtemp(path.join(temp,'speaking-'));const audio=path.join(folder,'response.wav');
 try{await writeFile(audio,wav);return await new Promise((resolve,reject)=>{
  const childEnv={...process.env,HF_HUB_OFFLINE:'1',HF_HUB_DISABLE_TELEMETRY:'1'};for(const key of Object.keys(childEnv))if(/^(OPENAI_|CODEX_API_KEY$)/.test(key))delete childEnv[key];
  const child=spawn(python,[script,audio,'--home',home],{windowsHide:true,stdio:['ignore','pipe','pipe'],env:childEnv});let output='',overflow=false;
  const timeout=setTimeout(()=>{child.kill();reject(new Error('small.en xử lý quá 5 phút. Thử lại khi máy bớt tải.'));},300000);
  child.stdout.setEncoding('utf8');child.stdout.on('data',chunk=>{output+=chunk;if(output.length>500000){overflow=true;child.kill();}});child.stderr.on('data',()=>{});
  child.on('error',()=>{clearTimeout(timeout);reject(new Error('Không khởi động được STT local. Kiểm tra môi trường Python.'));});
  child.on('close',code=>{clearTimeout(timeout);if(code!==0||overflow){reject(new Error('small.en chưa đọc được bản ghi. Audio gốc vẫn được giữ để thử lại.'));return;}try{const result=JSON.parse(output);if(result.model!=='small.en'||typeof result.text!=='string'||result.text.length>12000||!Number.isFinite(result.duration))throw new Error();resolve(result);}catch{reject(new Error('STT trả dữ liệu chưa hợp lệ.'));}});
 });}finally{await unlink(audio).catch(()=>{});await rmdir(folder).catch(()=>{});}
}
