#!/usr/bin/env node
// Claude Wrapped, the film. Reads local Claude Code and Cowork history, writes one self-contained page (or an MP4 and a set of story cards), opens it. Nothing is uploaded.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawn} from 'node:child_process';
import {stats} from './stats.mjs';import {script,resting,missing} from './script.mjs';import {demo} from './demo.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),args=process.argv.slice(2),has=k=>args.includes(k),val=(k,d)=>{const i=args.indexOf(k);return i>-1&&args[i+1]&&!args[i+1].startsWith('--')?args[i+1]:d};
const HELP=`Claude Wrapped, the film: your 2026 with Claude as a short 3D film with music.

  claude-wrapped-video                    make the film and play it in your browser
  claude-wrapped-video --video            save it as an MP4 (1080x1920, 30 fps), with a set of story cards
                                          for Instagram: 5-second loops with music. Needs Chrome and ffmpeg
  claude-wrapped-video --small            the same, with a lighter MP4 for messaging (720x1280, 30 fps)
  claude-wrapped-video --cards            only the story cards
  claude-wrapped-video --write-script f   write every on-screen word to f, to edit
  claude-wrapped-video --script f         use your edited script

  claude-wrapped-video --check            print counts only, to see what your computer has

  --demo   made-up numbers      --out <file>   where to save      --no-open   do not open it
  --no-cards   only the film

Saved in ${path.join('~','claude-wrapped-2026')}: the film in video, the cards in stories.`;
const die=m=>{console.error(m);process.exit(1)};
const known=['--video','--small','--cards','--no-cards','--write-script','--script','--demo','--out','--no-open','--check','--help','-h'];const DEMO=has('--demo')?val('--demo','night'):'';if(DEMO&&!['maker','deal','newbie','night','peace','away','quiet'].includes(DEMO)){console.error(`There is no demo called ${DEMO}. Try --demo on its own.`);process.exit(1)}
if(has('--cards')&&(has('--video')||has('--small')||has('--no-cards')))die('--cards makes only the story cards. Leave it out to get the film too.');
const bad=args.find(a=>a.startsWith('-')&&!known.includes(a));if(bad)die(`Unknown option ${bad}\n\n${HELP}`);
if(has('--help')||has('-h')){console.log(HELP);process.exit()}
if(has('--check')){console.log(await(await import('./check.mjs')).check());process.exit()}
for(const k of['--script','--write-script','--out'])if(has(k)&&!val(k))die(`${k} needs a file name.`);
let f;
if(has('--script')){try{f=JSON.parse(fs.readFileSync(val('--script'),'utf8'))}catch(e){die(`Could not read ${val('--script')}: ${e.message}`)}const miss=missing(f);if(miss.length)die(`The script is missing: ${miss.join(', ')}. Start from --write-script.`)}
else{console.error(has('--demo')?'Using made-up numbers.':'Reading your Claude history…');const t=has('--demo')?demo(DEMO):await stats();if(resting(t)&&!has('--demo'))console.error('Nothing from 2026 before today on this computer, so this is a short film. Used Claude on another computer? Run it there.');if(!t.prompts&&!resting(t))die('There are signs of Claude in 2026 on this computer, but none of the prompts are left, so there is not enough for a film. Try --demo to see one.');f=script(t)}
if(has('--write-script')){const p=path.resolve(val('--write-script'));fs.writeFileSync(p,JSON.stringify(f,null,2));console.log(p);process.exit()}
const video=has('--video')||has('--small'),home=path.join(os.homedir(),`claude-wrapped-2026${has('--demo')?'-demo':''}`);
let out=path.resolve(val('--out',video?path.join(home,'video',`claude-wrapped-2026${has('--small')?'-small':''}.mp4`):path.join(os.homedir(),`claude-wrapped-video-2026${has('--demo')?'-demo':''}.html`)));if(video)fs.mkdirSync(path.dirname(out),{recursive:true});
const open=p=>{if(has('--no-open'))return;const[c,a]=process.platform==='darwin'?['open',[p]]:process.platform==='win32'?['explorer',[p]]:['xdg-open',[p]];spawn(c,a,{stdio:'ignore',detached:true}).on('error',()=>{}).unref()};
// one line that keeps count, for the film and again for the cards
let slow=false;const tty=process.stderr.isTTY,meter=what=>{const t0=Date.now();let last=0;return e=>{if(e.renderer){slow=/swiftshader|llvmpipe|basic render/i.test(e.renderer);console.error(slow?`No graphics chip found. The processor has to draw ${what}, which can take hours. A normal laptop or desktop is much faster.`:`Recording ${what}…`)}else if(e.next)console.error(`${e.why} Trying ${e.next} instead.`);else if(e.retry)console.error('The video chip stopped, so this starts again the slower way.');else if(e.done){const now=Date.now();if(e.done<e.total*.02)return;if(now-last>(tty?500:15000)||e.done===e.total){last=now;const s=(now-t0)/1000,left=Math.round(s/e.done*(e.total-e.done));process.stderr.write(`${tty?'\r':''}  ${Math.floor(e.done/e.total*100)}%  about ${left>90?Math.round(left/60)+' min':left+' s'} left   ${tty?'':'\n'}`)}}}};
const make=async dir=>{const{stories,cards}=await import('./stories.mjs'),n=cards(f).length;await stories(f,dir,{log:meter(n>1?`your ${n} story cards`:'your story card')});if(tty)console.error()};
if(has('--cards')){const dir=path.resolve(val('--out',path.join(home,'stories')));try{await make(dir)}catch(e){die(`\nCould not make the story cards. ${e.message}`)}console.log(dir);open(dir);process.exit()}
const[SCORE,LEN]={peace:['assets/score-peace.m4a',129.024],away:['assets/score-away.m4a',99.557],break:['assets/score-break.m4a',104.64],first:['assets/score-first.m4a',72.12],ride:['assets/score-ride.m4a',75.96],quiet:['assets/score-quiet.m4a',31.68]}[f.story]||['assets/score.m4a',118.2];
const BONK=f.tokens?.ran?'assets/bonk.wav':'',BONKAT=18*1.92,BONKLEAD=2.3; // only for people who kept hitting limits, so it is mixed in here and not part of the soundtracks
const read=p=>fs.readFileSync(path.join(root,p)),page=a=>{const m={AUDIO:a,BONK:BONK?read(BONK).toString('base64'):'',SCRIPT:JSON.stringify(f).replace(/</g,'\\u003c'),FILM:read('dist/film.js').toString().replace(/<\/script/gi,'<\\/script')};return read('template/player.html').toString().replace(/\/\*(AUDIO|BONK|SCRIPT|FILM)\*\//g,(_,k)=>m[k])};
if(!video)fs.writeFileSync(out,page('data:audio/mp4;base64,'+read(SCORE).toString('base64')));
else{const{record}=await import('./record.mjs'),small=has('--small');
  try{await record({html:page(''),audio:path.join(root,SCORE),sfx:BONK?{file:path.join(root,BONK),at:BONKAT,lead:BONKLEAD}:null,dur:LEN,out,...(small?{w:720,h:1280,crf:26,rate:3.2}:{}),log:meter('the film')})}catch(e){ // no video, but never no film
    const name=out.replace(/\.[^./\\]+$/,'');out=name+(has('--out')&&fs.existsSync(name+'.html')?'-film':'')+'.html';fs.writeFileSync(out,page('data:audio/mp4;base64,'+read(SCORE).toString('base64')));process.exitCode=1;console.error(`\nCould not save a video. ${e.message}\nHere is the film as a web page instead. It plays in any current browser, with sound:`)}if(tty)console.error()}
console.log(out);
// The cards come second, so that whatever happens to them, the film is already there.
if(video&&!process.exitCode&&!has('--no-cards')){const dir=has('--out')?out.replace(/\.[^./\\]+$/,'')+'-stories':path.join(home,'stories');
  if(slow)console.error('Skipped the story cards, as they would take hours too. To make them anyway, run this again with --cards.');
  else try{await make(dir);console.log(dir);open(dir)}catch(e){process.exitCode=1;console.error(`\nThe film is saved, but the story cards could not be made. ${e.message}\nTo try only the cards again, run this with --cards.`)}}
open(out);
