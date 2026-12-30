// Story cards are seamless loops. The film's patterns drift one way for ever, so here every moving part of a shader is swapped for one that goes round a whole number of times.
// In a card, the film's clock uT is an angle: 0 to 2 pi over the loop. Whatever only sees sin and cos of whole multiples of it ends exactly where it began.
import {THREE,U} from '../lib.js';import * as S from '../shaders.js';
export const DUR=5,TAU=Math.PI*2,LP={value:0};            // LP: 0 to 1 over the loop
const must=(s,a,b)=>{if(!s.includes(a))throw Error('Loop: the film’s shader changed: '+a.slice(0,60));return s.replaceAll(a,b)};
const CARRY=/vec2 carry\(vec2 p,float t,vec2 v,float a\)\{.*?return p;\}/s;
// the drift becomes a circle, and the bends travel on, one wave per loop
const ROUND='vec2 carry(vec2 p,float t,vec2 v,float a){vec2 d=v*2.2;p+=d*sin(t)+vec2(-d.y,d.x)*.7*cos(t);p.x+=a*1.2*sin(p.y*1.7+t);p.y+=a*1.2*sin(p.x*1.5-t+1.);return p;}';
export const round=s=>s.replace(CARRY,ROUND);
const glass=s=>must(must(must(s,'A1-=uT*.062;A2+=uT*.080;','A1+=.55*sin(uT);A2+=.55*cos(uT);'),'A2+uT*.11','A2+uT'),'A1-uT*.09','A1-uT');
const sea=s=>must(must(must(must(s,'+t*1.1)','+t)'),'-t*1.5+','-t*2.+'),'+t*1.9)','+t*2.)'),'+t*2.6)','+t*3.)');
export function loopify(root){root.traverse(o=>{for(const m of [].concat(o.material||[])){if(!m.isShaderMaterial||m.userData.loop)continue;m.userData.loop=1;
  let f=round(m.fragmentShader),v=round(m.vertexShader);if(m.fragmentShader===S.GLASSF)f=glass(f);if(m.vertexShader===S.GV)v=sea(v);m.fragmentShader=f;m.vertexShader=v;m.needsUpdate=true}})}
export const BGF=(()=>{let s=round(S.BGF);
  s=must(s,'flow(q,t*.2,.035,2.2)','flow(carry(q,t,vec2(.012,.008),.02),18.4,.035,2.2)');s=must(s,'.02*sin(t*.3)','.015*sin(t)');s=must(s,'.02*cos(t*.24)','.015*cos(t)');
  s=must(s,'flow(q,t*.2,.012,4.)-flow(uEC,t*.2,.012,4.)','flow(q,21.6,.012,4.)-flow(uEC,21.6,.012,4.)');s=must(s,'a+(t-m)*.05','a+.10*sin(t-m)');s=must(s,'sin(e*5.-m*.2)','sin(e*5.-m*.2+t-m)');s=must(s,'.5*sin(t*.1)','.5*sin(t-m)');
  s=must(s,'gl_FragColor=vec4(clamp(c,0.,1.),1.);','gl_FragColor=vec4(clamp(c*uBk,0.,1.),1.);');s=must(s,'uDay,uPulse;','uDay,uPulse,uBk;');
  return must(must(s,'-t*.12;a+=.22*(sin(r*7.-t*.22)-sin(r*7.-m*.22))',';a+=.30*sin(r*6.-(t-m))'),'m*.2,.34,1.9','m*.2+.25*sin(t-m),.34,1.9')})();
// the background's own clock, in the middle of each scene's time on screen in the film: there its pattern stands as it was drawn
export const MID={0:68.8,1:80.3,2:91.8,3:108,4:184,5:195.2,6:208.2,7:131};
// flames and smoke: every term climbs, and all of them come round together
export const RISE='vec2 rise(vec2 p,float t,float a,float k,float n){for(int i=1;i<5;i++){float f=float(i);p.x+=a/f*sin(f*k*p.y+f*n*t+f*1.7);p.y+=a/f*cos(f*k*p.x+f*t+f*2.3);}return p;}';
export {THREE,U};
