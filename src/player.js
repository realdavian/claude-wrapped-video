// Live player and frame server in one: plays in sync with the soundtrack, or (#render) hands finished frames to the local recorder.
import {make as film} from './film.js';
const $=q=>document.querySelector(q),script=JSON.parse($('#script').textContent),q=new URLSearchParams(location.hash.slice(1));
const fail=e=>{$('#msg').textContent='This film needs WebGL 2. Try it in a current Chrome, Edge, Safari or Firefox. ('+(e.message||e)+')';document.body.dataset.s='error';throw e};
const make=async(w,h,o={})=>{const c=document.createElement('canvas');const E=await film(c,w,h,{script,...o});return{c,E,w,h}};
// Saving. Where the computer has a video chip, the page encodes as it draws: the two overlap, and no picture is ever unpacked, squeezed to JPEG and sent across. Elsewhere (and for stills) every frame goes out as a JPEG.
async function render(){const w=+q.get('w'),h=+q.get('h'),fps=+q.get('fps'),sub=+q.get('sub'),key=q.get('key'),post=(p,b,x='')=>fetch(`/${p}?key=${key}${x}`,{method:'POST',body:b}).then(r=>{if(!r.ok)throw Error(p+' '+r.status)});
  try{const{c,E}=await make(w,h,{save:1,direct:!q.get('at')&&+q.get('chip')&&!!window.VideoEncoder});const g=E.gl,x=g.getExtension('WEBGL_debug_renderer_info');await post('info',x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'unknown');
    const list=q.get('at')?q.get('at').split(',').map(Number):null,N=list?list.length:Math.round(E.DUR*fps),draw=i=>E.frame(list?list[i]:i/fps,{sub,seed:Math.floor(i/3)%97});
    const cfg={codec:'avc1.640033',width:w,height:h,framerate:fps,bitrate:+q.get('chip')*1e6,hardwareAcceleration:'prefer-hardware',latencyMode:'quality',avc:{format:'annexb'}};
    const chip=!list&&+q.get('chip')&&window.VideoEncoder&&(await VideoEncoder.isConfigSupported(cfg).catch(()=>0)).supported;await post('start',chip?'ivf':'mjpeg','&n='+N);
    if(!chip)for(let i=0;i<N;i++){draw(i);await post('frame',Uint8Array.from(atob(E.shown.toDataURL('image/jpeg',.95).slice(23)),x=>x.charCodeAt(0)),'&n=1')}   // not toBlob: it waits for the browser to be idle, and on Windows that can be a second for every picture
    else{let buf=[],n=0,size=0,bad=null,sent=Promise.resolve();const V=new VideoEncoder({error:e=>bad=e,output:k=>{const b=new Uint8Array(12+k.byteLength),d=new DataView(b.buffer);d.setUint32(0,k.byteLength,true);d.setUint32(4,Math.round(k.timestamp*fps/1e6),true);k.copyTo(b.subarray(12));buf.push(b);n++;size+=b.length}});
      {const b=new Uint8Array(32),d=new DataView(b.buffer);b.set([68,75,73,70,0,0,32,0,72,50,54,52]);d.setUint16(12,w,true);d.setUint16(14,h,true);d.setUint32(16,fps,true);d.setUint32(20,1,true);d.setUint32(24,N,true);buf.push(b)}   // IVF: the simplest wrapping that gives every picture its time
      const send=()=>{if(!n)return;const b=new Blob(buf),x='&n='+n;buf=[];n=size=0;const p=sent.then(()=>post('frame',b,x));p.catch(e=>bad??=e);sent=p};
      V.configure(cfg);
      for(let i=0;i<N;i++){draw(i);const f=new VideoFrame(E.shown,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});V.encode(f,{keyFrame:i%(fps*2)===0});f.close();
        while(V.encodeQueueSize>1&&!bad)await new Promise(r=>{V.addEventListener('dequeue',r,{once:true});setTimeout(r,500)});   // one frame ahead of the chip and no more: a longer queue only makes the two fight over memory, and is slower
        if(bad)throw Error('video chip: '+(bad.message||bad));if(size>4e6){await sent;send()}}
      await V.flush();if(bad)throw Error('video chip: '+(bad.message||bad));send();await sent}
    await post('done','')}catch(e){await post('error',String(e.stack||e))}}
async function play(){const wide=q.has('wide')&&!/peace|away|break/.test(script.story),au=$('audio');let P,dirty=false;const R=wide?16/9:9/16,dpr=Math.min(2,devicePixelRatio||1);
  const fit=Math.min(innerHeight,innerWidth/R)*dpr,sizes=[1080,810,608,432].filter((x,i,a)=>x<=fit*(wide?1:R)*1.25||i===a.length-1);
  // pick the largest picture this computer can draw in time
  for(const s of sizes){const w=wide?Math.round(s*16/9/2)*2:s&~1,h=wide?s&~1:Math.round(s*16/9/2)*2;try{P=await make(w,h,s<700?{lite:1,samples:2}:{})}catch(e){fail(e)}
    const g=P.E.gl,px=new Uint8Array(4);let worst=0;for(const t of P.E.probe){P.E.frame(t);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);const a=performance.now();for(let k=1;k<4;k++){P.E.frame(t+k/60);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)}worst=Math.max(worst,(performance.now()-a)/3)}
    if(worst<13||s===sizes[sizes.length-1])break;P.E.dispose()}
  $('#stage').prepend(P.c);document.body.dataset.s='ready';document.body.dataset.w=P.w;P.E.frame(P.E.poster||20.6,{sub:8});const D=P.E.DUR; // the title is the poster
  let base=0,wall=0,n=0,last=0;
  const now=()=>{const a=au.currentTime;if(au.paused)return a;const t=base+(performance.now()-wall)/1000;if(Math.abs(t-a)>.06){base=a;wall=performance.now();return a}return t};
  const seek=t=>{au.currentTime=Math.max(0,Math.min(D-.05,t));base=au.currentTime;wall=performance.now();dirty=true};
  const toggle=()=>{if(au.paused){if(au.currentTime>D-.2)seek(0);au.play()}else au.pause()};
  au.onplay=()=>{base=au.currentTime;wall=performance.now();document.body.dataset.s='play'};au.onpause=()=>{document.body.dataset.s=au.currentTime>D-.3?'end':'pause';dirty=true};
  // the one sound that depends on the person: the bonk against the glass, started exactly on time
  const raw=$('#bonk').textContent.trim(),AT=18*P.E.BAR,LEAD=2.3;let ac,snd,hit;const quiet=()=>{try{hit?.stop()}catch{}hit=null;au.volume=1};if(raw){au.addEventListener('play',()=>{try{if(ac)return ac.resume();ac=new(window.AudioContext||webkitAudioContext)();ac.decodeAudioData(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer).then(x=>{snd=x}).catch(()=>{})}catch{}});au.addEventListener('pause',quiet);au.addEventListener('seeking',quiet)}
  const cl=x=>Math.max(0,Math.min(1,x)),bonk=t=>{const d=AT-t;if(snd&&d<1&&d>-2)au.volume=1-.82*cl((.03-d)/.03)*cl((d+.85)/.5);   // the music dips for a moment, so the bonk takes that beat (the recorder does the same)
    if(snd&&!hit&&!au.paused&&d>.03&&d<LEAD+.3){hit=ac.createBufferSource();hit.buffer=snd;hit.connect(ac.destination);hit.start(ac.currentTime+Math.max(0,d-LEAD),Math.max(0,LEAD-d));window.film.bonk=(window.film.bonk||0)+1}};
  const loop=()=>{requestAnimationFrame(loop);if(au.paused&&!dirty)return;dirty=false;const t=now();bonk(t);P.E.frame(Math.min(t,D-.02),{seed:(n++>>1)%97});$('#bar i').style.width=t/D*100+'%'};loop();
  $('#go').onclick=e=>{e.stopPropagation();toggle()};$('#stage').onclick=toggle;const bar=$('#bar'),at=e=>seek((e.clientX-bar.getBoundingClientRect().left)/bar.clientWidth*D);bar.onpointerdown=e=>{e.stopPropagation();bar.setPointerCapture(e.pointerId);at(e);bar.onpointermove=at};bar.onpointerup=()=>bar.onpointermove=null;bar.onclick=e=>e.stopPropagation();
  addEventListener('keydown',e=>{if(e.key===' '||e.key==='k'){e.preventDefault();toggle()}else if(e.key==='ArrowRight')seek(au.currentTime+5);else if(e.key==='ArrowLeft')seek(au.currentTime-5);else if(e.key==='f')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()});
  addEventListener('wheel',e=>{if(au.paused&&document.body.dataset.s!=='ready')seek(au.currentTime+e.deltaY*.003)},{passive:true});window.film={seek,toggle,audio:au,P}}
q.has('render')?render():play().catch(fail);
