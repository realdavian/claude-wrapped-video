// Hands finished frames to the local recorder. The film and the story cards both save through here.
// Where the computer has a video chip, the page encodes as it draws: the two overlap, and no picture is ever unpacked, squeezed to JPEG and sent across. Elsewhere (and for stills) every frame goes out as a JPEG.
// open(k, options): makes part k ready to draw. A film is one part, every card is a part of its own, and only one is open at a time.
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export async function save(open,{parts=1,seeds=97}={}){const q=new URLSearchParams(location.hash.slice(1)),w=+q.get('w'),h=+q.get('h'),fps=+q.get('fps'),sub=+q.get('sub'),key=q.get('key'),post=(p,b,x='')=>fetch(`/${p}?key=${key}${x}`,{method:'POST',body:b}).then(r=>{if(!r.ok)throw Error(p+' '+r.status)});
  try{const list=q.get('at')?q.get('at').split(',').map(Number):null,o={save:1,direct:!list&&+q.get('chip')&&!!window.VideoEncoder};let E=null,part=-1,M=0;
    // A laptop with two graphics cards can lose the first picture: Windows moves the browser to the other card, and until that is done, everything comes out black without a word. So each part draws one picture for nobody, and is set up again if the card went away meanwhile.
    const lost=()=>E.gl.isContextLost()||!!E.shown.getContext('webgl2')?.isContextLost();
    const ready=async k=>{for(let n=0;;n++){E?.dispose();E=null;try{E=await open(k,w,h,o);E.frame(list?list[0]:0,{sub:1});const g=E.shown.getContext('webgl2');g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));await wait(n||k?60:300);if(!lost()){part=k;M=list?Infinity:Math.round(E.DUR*fps);return}if(n>7)throw Error('The graphics card kept going away.')}catch(e){if(!n&&/WebGL context/.test(e.message)||n>7)throw e}await wait(700)}};
    await ready(0);const x=E.gl.getExtension('WEBGL_debug_renderer_info');await post('info',x?E.gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'unknown');
    const N=list?list.length:M*parts,draw=async i=>{const k=list?0:Math.floor(i/M);if(k!==part)await ready(k);const f=list?i:i%M;E.frame(list?list[i]:f/fps,{sub,seed:Math.floor(f/3)%seeds})};
    const cfg={codec:'avc1.640033',width:w,height:h,framerate:fps,bitrate:+q.get('chip')*1e6,hardwareAcceleration:'prefer-hardware',latencyMode:'quality',avc:{format:'annexb'}};
    const chip=!list&&+q.get('chip')&&window.VideoEncoder&&(await VideoEncoder.isConfigSupported(cfg).catch(()=>0)).supported;await post('start',chip?'ivf':'mjpeg','&n='+N);
    if(!chip){let held=null,sent=0,falls=0;for(let i=0;i<=N;i++){let d=null;if(i<N){await draw(i);d=Uint8Array.from(atob(E.shown.toDataURL('image/jpeg',.95).slice(23)),x=>x.charCodeAt(0))}else await wait(100);   // not toBlob: it waits for the browser to be idle, and on Windows that can be a second for every picture
        if(lost()){if(++falls>5)throw Error('The graphics card kept going away.');part=-1;held=null;i=sent-1;continue}   // the news comes late, so each picture is held back until the next one has gone well
        if(held){await post('frame',held,'&n=1');sent++}held=d}}
    else{let buf=[],n=0,size=0,bad=null,sent=Promise.resolve();const V=new VideoEncoder({error:e=>bad=e,output:k=>{const b=new Uint8Array(12+k.byteLength),d=new DataView(b.buffer);d.setUint32(0,k.byteLength,true);d.setUint32(4,Math.round(k.timestamp*fps/1e6),true);k.copyTo(b.subarray(12));buf.push(b);n++;size+=b.length}});
      {const b=new Uint8Array(32),d=new DataView(b.buffer);b.set([68,75,73,70,0,0,32,0,72,50,54,52]);d.setUint16(12,w,true);d.setUint16(14,h,true);d.setUint32(16,fps,true);d.setUint32(20,1,true);d.setUint32(24,N,true);buf.push(b)}   // IVF: the simplest wrapping that gives every picture its time
      const send=()=>{if(!n)return;const b=new Blob(buf),x='&n='+n;buf=[];n=size=0;const p=sent.then(()=>post('frame',b,x));p.catch(e=>bad??=e);sent=p};
      V.configure(cfg);
      for(let i=0;i<N;i++){await draw(i);const f=new VideoFrame(E.shown,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});V.encode(f,{keyFrame:i%M%(fps*2)===0});f.close();   // every part opens on a whole picture, so the run can be cut there
        while(V.encodeQueueSize>1&&!bad)await new Promise(r=>{V.addEventListener('dequeue',r,{once:true});setTimeout(r,500)});   // one frame ahead of the chip and no more: a longer queue only makes the two fight over memory, and is slower
        if(lost())bad??=Error('the graphics card went away');if(bad)throw Error('video chip: '+(bad.message||bad));if(size>4e6){await sent;send()}}
      await V.flush();if(lost())bad??=Error('the graphics card went away');if(bad)throw Error('video chip: '+(bad.message||bad));send();await sent}
    await post('done','')}catch(e){await post('error',String(e.stack||e))}}
