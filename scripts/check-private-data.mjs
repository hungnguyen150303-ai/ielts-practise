// Reports filenames/counts only. Never prints secret values or file contents.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});
const env=fs.existsSync('.env.local')?fs.readFileSync('.env.local','utf8'):'';
const match=env.match(/^\s*OPENAI_API_KEY\s*=\s*(.+?)\s*$/m);const key=match?.[1]?.replace(/^['"]|['"]$/g,'');
const paths=git('ls-files','-z','--cached','--others','--exclude-standard').split('\0').filter(Boolean);
const forbidden=paths.filter(p=>(/(^|\/)(\.env[^/]*|\.dev\.vars[^/]*|\.wrangler|\.sites-runtime|private-data|recordings|reports|backups|outputs)(\/|$)/.test(p)&&p!=='.env.example')||/\.(wav|webm|mp3|m4a|ogg|pem|key)$/i.test(p));
const candidates=paths.filter(p=>fs.existsSync(p)&&fs.statSync(p).isFile());let secretFound=false;for(const p of candidates){const b=fs.readFileSync(p);if(key&&key.length>20&&b.includes(Buffer.from(key)))secretFound=true;if(/sk-(?:proj-)?[A-Za-z0-9_-]{40,}/.test(b.toString('utf8')))secretFound=true;}
let historicalSecret=false;const objects=git('rev-list','--objects','--all').split('\n').filter(Boolean);for(const entry of objects){const oid=entry.split(' ')[0];if(git('cat-file','-t',oid).trim()!=='blob')continue;const b=execFileSync('git',['cat-file','blob',oid],{maxBuffer:64*1024*1024});if(key&&key.length>20&&b.includes(Buffer.from(key)))historicalSecret=true;if(/sk-(?:proj-)?[A-Za-z0-9_-]{40,}/.test(b.toString('utf8')))historicalSecret=true;}
const safe=!forbidden.length&&!secretFound&&!historicalSecret;console.log(JSON.stringify({safe,sourceFiles:candidates.length,privateFilesTracked:forbidden,secretInSource:secretFound,secretInHistory:historicalSecret}));if(!safe)process.exit(1);
