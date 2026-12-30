// The story cards: up to eight silent five-second loops of the same year, 1080x1920, made to be posted one after another.
import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';import {record} from './record.mjs';
export const EACH=5;const NAME={cover:'cover',prompts:'prompts',word:'favourite-word',tokens:'tokens',clock:'clock',cast:'co-stars',aura:'aura',end:'summary',quiet:'happy-holidays'},OURS=new RegExp(`^\\d-(${Object.values(NAME).join('|')})\\.mp4$`);
// Day One has no favourite word yet, and a quiet year has nothing to count
export const cards=f=>f.story==='quiet'?['quiet']:['cover','prompts',...(f.story==='first'?[]:['word']),'tokens','clock','cast','aura','end'];
export const files=f=>cards(f).map((c,i)=>`${i+1}-${NAME[c]}.mp4`);
export const page=(f,list=cards(f))=>`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000}canvas{height:100vh}</style><script type="application/json" id="script">${JSON.stringify({cards:list,script:f}).replace(/</g,'\\u003c')}</script><script>${fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../dist/cards.js'),'utf8').replace(/<\/script/gi,'<\\/script')}</script>`;
const ff=a=>new Promise((ok,no)=>{const p=spawn('ffmpeg',['-v','error','-y',...a],{stdio:['ignore','inherit','inherit']});p.on('error',no);p.on('close',c=>c?no(Error('ffmpeg stopped with code '+c)):ok())});
// They are drawn in one go, by one browser, and then cut apart without being saved a second time. Nothing in the folder is touched until all of them are there.
export async function stories(f,dir,o={}){const names=files(f);fs.mkdirSync(dir,{recursive:true});const tmp=fs.mkdtempSync(path.join(dir,'.making-')),tidy=()=>fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5}),all=path.join(tmp,'all.mp4');process.on('exit',tidy);
  try{await record({html:page(f),dur:EACH*names.length,every:EACH,chip:16,rate:18,crf:20,...o,out:all});
    if(names.length>1)await ff(['-i',all,'-map','0:v','-c','copy','-f','segment','-segment_frames',names.slice(1).map((_,i)=>(i+1)*EACH*30).join(','),'-reset_timestamps','1','-segment_format_options','movflags=+faststart',path.join(tmp,'%d.mp4')]);else fs.renameSync(all,path.join(tmp,'0.mp4'));
    const got=fs.readdirSync(tmp).filter(x=>/^\d+\.mp4$/.test(x));if(got.length!==names.length)throw Error(`${got.length} of ${names.length} cards came out.`);
    for(const x of fs.readdirSync(dir))if(OURS.test(x)&&!names.includes(x))fs.rmSync(path.join(dir,x));   // last time's set, when it was numbered differently
    names.forEach((x,i)=>fs.renameSync(path.join(tmp,i+'.mp4'),path.join(dir,x)));return names.map(x=>path.join(dir,x))}finally{process.off('exit',tidy);tidy()}}
