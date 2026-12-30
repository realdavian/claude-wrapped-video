// One film, four shapes. 'reset' and 'limit' are the 60-bar ride in main.js. 'peace' and 'away' leave it part-way: the camera backs out of the screen into the cabin. 'break' (No Drama) flies on into the office.
import {create} from './main.js';import {buildCabin,clock,END} from './cabin/scene.js';import {buildOffice,START,FILM,END as LAST} from './office/scene.js';import {BAR,DUR} from './lib.js';
const F60=115.2;                                             // frames in a bar at 60 fps; both joins sit on whole frames
export const CUT={peace:{at:5035/F60,away:0},away:{at:3267/F60,away:1768/F60}};
// shown: the canvas that holds the frame just drawn. With opt.direct, whoever saves the film reads it from there, and it is not copied to the shared canvas first.
export async function make(canvas,W,H,opt={}){let shown=canvas;const put=(g,x)=>{shown=x;if(!opt.direct)g.drawImage(x,0,0)};
  if(opt.script.story==='break'){const a=document.createElement('canvas'),k=document.createElement('canvas'),ride=await create(a,W,H,{...opt,office:true}),office=await buildOffice(k,W,H,opt),g=canvas.getContext('2d',{alpha:false});canvas.width=W;canvas.height=H;
    return{get shown(){return shown},DUR:LAST*BAR,BAR,W,H,gl:k.getContext('webgl2'),probe:[28.4*BAR,41*BAR,45*BAR],dispose(){[a,k].forEach(lose)},
      frame(t,o={}){const b=t/BAR,on=b<FILM;if(on)ride.frame(t,o);if(b<START)put(g,a);else{office.frame(b,{...o,film:on?a:null});put(g,k)}}}}
  const c=CUT[opt.script.story];if(!c){const E=await create(canvas,W,H,opt);return{...E,shown:canvas,gl:canvas.getContext('webgl2'),probe:E.probe||[34,71,90],dispose(){lose(canvas)}}}
  const a=document.createElement('canvas'),k=document.createElement('canvas'),film=await create(a,W,H,opt),cabin=await buildCabin(k,W,H,{...opt,away:c.away}),g=canvas.getContext('2d',{alpha:false});canvas.width=W;canvas.height=H;
  const dur=(END-c.away)*BAR;
  return{get shown(){return shown},DUR:dur,BAR,W,H,gl:k.getContext('webgl2'),probe:[34,c.at*BAR+1.2,c.at*BAR+9],dispose(){[a,k].forEach(lose)},
    frame(t,o={}){const b=t/BAR;if(b<c.at-1e-6){film.frame(clock(b,c.away)*BAR,o);put(g,a)}else{cabin.frame(b+c.away);put(g,k)}}}}
const lose=c=>c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
export {DUR};
