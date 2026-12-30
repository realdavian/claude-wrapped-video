import * as THREE from 'three';
import opentype from 'opentype.js';
import f300 from '../assets/unb300.ttf'; import f400 from '../assets/unb400.ttf';
import serif from '../assets/serif.woff2'; import inter4 from '../assets/inter4.woff2'; import inter5 from '../assets/inter5.woff2'; import mono from '../assets/mono.woff2'; import unbw from '../assets/unbounded-latin.woff2';
export const BPM=125,BAR=240/BPM,BARS=60,DUR=BARS*BAR+3;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
export const outExpo=x=>x>=1?1:x<=0?0:1-2**(-10*x),outBack=(x,s=1.7)=>{x=clamp(x)-1;return 1+(s+1)*x*x*x+s*x*x},inOut=x=>{x=clamp(x);return x<.5?4*x*x*x:1-(-2*x+2)**3/2};
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const buf=u=>u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength);
const F={300:opentype.parse(buf(f300)),400:opentype.parse(buf(f400))};
export async function loadFonts(){for(const[n,d,w]of[['CSerif',serif,'400'],['CInter',inter4,'400'],['CInter',inter5,'500'],['CMono',mono,'500'],['CUnb',unbw,'200 900']]){const f=new FontFace(n,buf(d),{weight:w});await f.load();document.fonts.add(f)}}
// kick envelope, matching music.py
export function kick(b){if(b<6||b>=60)return 0;const i=Math.floor(b),q=(b-i)*4,k=Math.floor(q);
  if(i>=24&&i<34||i>=40&&i<44||i===35&&k===3)return 0;return Math.exp(-(q-k)*4.2)*(i<8?.35:i>=34&&i<36?.7:1)}
// monotone cubic through keys: slow stays slow, whooshes accelerate and settle with no overshoot
export function pchip(xs,ys){const n=xs.length,h=[],d=[],m=new Array(n).fill(0);for(let i=0;i<n-1;i++){h[i]=xs[i+1]-xs[i];d[i]=(ys[i+1]-ys[i])/h[i]}
  for(let i=1;i<n-1;i++)if(d[i-1]*d[i]>0){const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i])}
  return x=>{if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];let l=0,r=n-1;while(r-l>1){const k=l+r>>1;xs[k]<=x?l=k:r=k}
    const t=(x-xs[l])/h[l],t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*ys[l]+(t3-2*t2+t)*h[l]*m[l]+(-2*t3+3*t2)*ys[r]+(t3-t2)*h[l]*m[r]}}
// ------- text as real geometry; every glyph is animated in the vertex shader
export const U={uB:{value:0},uT:{value:0},uKick:{value:0},uRes:{value:new THREE.Vector2(1,1)},uBG:{value:null}};
export const PAL=`const vec3 INK=vec3(.078,.078,.075),CLAY=vec3(.851,.467,.341),DEEP=vec3(.757,.373,.235),APR=vec3(.949,.643,.361),CRM=vec3(.941,.933,.902);
const vec3 IND=vec3(.10,.08,.30),VIO=vec3(.30,.15,.52),LIL=vec3(.80,.73,.98),MAG=vec3(.74,.20,.43),RED=vec3(.90,.30,.11),AMB=vec3(.97,.73,.27);
vec2 flow(vec2 p,float t,float a,float k){for(int i=1;i<6;i++){float f=float(i);p.x+=a/f*sin(f*k*p.y+t+f*1.7);p.y+=a/f*cos(f*k*p.x+t*.8+f*2.3);}return p;}
// Patterns that flow. flow() at a changing time boils in place: bands swell, split and vanish. So its time stands still, and carry() moves the place where it is looked up:
// a steady drift v, and slow bends that only ever slide rows and columns past each other. Bands travel and bend, and can never pop in or out. At t=0 nothing has moved.
vec2 carry(vec2 p,float t,vec2 v,float a){p-=v*t;p.x+=a*(sin(p.y*1.7+t*.21)-sin(p.y*1.7));p.y+=a*(sin(p.x*1.5-t*.17+1.)-sin(p.x*1.5+1.));return p;}
float streak(float x,float e){return pow(.5+.5*sin(x),e);}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
const TV=`attribute vec3 aC;attribute float aI;uniform float uB,uIn,uOut,uSt,uDur,uMode,uKick,uHero;varying vec3 vN,vP,vV;varying float vA,vZ;
mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0,-s,0,1,0,s,0,c);}
void main(){float x=clamp((uB-uIn-aI*uSt)/uDur,0.,1.);float e=1.-pow(1.-x,4.);float o=clamp((uB-uOut-aI*uSt*.4)/.28,0.,1.);o=o*o;
vec3 p=position-aC,n=normal;float k=1.-e;mat3 R=mat3(1.);vec3 off=vec3(0.);
if(uMode<.5){R=rx(k*.9);off=vec3(0.,-k*.9,0.);}else if(uMode<1.5){R=ry(k*2.4)*rx(k*1.3);off=vec3(k*(aC.x*.55),k*1.2,k*9.);}else{off=vec3(0.,0.,-k*26.);}
R=rx(-o*1.1)*R;off+=vec3(0.,o*1.6,o*2.);p*=1.+uHero*uKick*.035;p.z*=1.+uHero*uKick*.5;
vA=smoothstep(0.,.35,x)*(1.-o);vec4 v=modelViewMatrix*vec4(R*p+aC+off,1.);vN=normalize(normalMatrix*(R*n));vP=position;vV=v.xyz;vZ=-v.z;vA*=smoothstep(.7,2.6,vZ);gl_Position=projectionMatrix*v;}`;
const TF=`precision highp float;uniform vec3 uCol;uniform float uAlpha,uT,uSide,uGold;varying vec3 vN,vP,vV;varying float vA,vZ;${PAL}
void main(){if(vA<.01)discard;vec3 c=uCol;if(uSide>.5){float f=smoothstep(.55,.95,abs(vN.z));vec2 w=flow(carry(vP.xy*.5+vP.z*.6,uT,vec2(.10,.05),.15),30.,.35,1.6);float g=.5+.5*sin(w.x*2.2+w.y*1.7);
vec3 s=mix(VIO,RED,smoothstep(.1,.6,g));s=mix(s,APR,smoothstep(.55,.95,g));s*=.78+.5*max(0.,dot(normalize(vN),normalize(vec3(.4,.7,.55))));vec3 fr=mix(uCol,mix(uCol,APR,.55),smoothstep(.72,1.,g)*.35);
if(uGold>.5)fr=mix(AMB,CRM,.35+.5*g);c=mix(s,fr,f);}gl_FragColor=vec4(c,vA*uAlpha);}`;
const cache={};
function glyph(ch,w,depth,q){const k=ch+w+depth+'_'+q;if(cache[k]!==undefined)return cache[k];const P=F[w].charToGlyph(ch).getPath(0,0,1);const sp=new THREE.ShapePath();
  for(const c of P.commands){if(c.type==='M')sp.moveTo(c.x,-c.y);else if(c.type==='L')sp.lineTo(c.x,-c.y);else if(c.type==='Q')sp.quadraticCurveTo(c.x1,-c.y1,c.x,-c.y);else if(c.type==='C')sp.bezierCurveTo(c.x1,-c.y1,c.x2,-c.y2,c.x,-c.y)}
  if(!P.commands.length)return cache[k]=null;
  // non-zero winding: split outers from holes by area sign of the largest contour
  const subs=sp.subPaths.filter(s=>s.getPoints().length>2),ar=subs.map(s=>THREE.ShapeUtils.area(s.getPoints(8)));const big=ar.reduce((a,b)=>Math.abs(b)>Math.abs(a)?b:a,0),sg=Math.sign(big);
  const sh=[];subs.forEach((s,i)=>{if(Math.sign(ar[i])===sg){const S=new THREE.Shape();S.curves=s.curves;S._pts=s.getPoints(8);sh.push(S)}});
  subs.forEach((s,i)=>{if(Math.sign(ar[i])!==sg){const p=s.getPoints(4)[0];let best=sh[0],ba=1e9;for(const S of sh){const bb=new THREE.Box2().setFromPoints(S._pts);if(bb.containsPoint(p)){const a=bb.getSize(new THREE.Vector2());if(a.x*a.y<ba){ba=a.x*a.y;best=S}}}const H=new THREE.Path();H.curves=s.curves;best.holes.push(H)}});
  let g=depth?new THREE.ExtrudeGeometry(sh,{depth,curveSegments:q,bevelEnabled:true,bevelSize:.008,bevelThickness:.012,bevelSegments:2}):new THREE.ShapeGeometry(sh,q);if(g.index)g=g.toNonIndexed();if(depth)g.translate(0,0,-depth);return cache[k]=g}
export function measure(s,w=300,ls=-.045){let x=0;for(const c of s)x+=F[w].charToGlyph(c).advanceWidth/F[w].unitsPerEm+ls;return x-ls}
export function text(parent,s,o={}){const{x=0,y=0,z=0,size:sz0=1,fit=0,w=300,ls=-.045,depth=0,color=0xf0eee6,b=0,out=999,st=.02,dur=.55,mode=0,align='l',alpha=1,hero=0,gold=0,order=20}=o;
  let W=measure(s,w,ls),size=fit?Math.min(o.size||1e9,fit/W):sz0;const pos=[],nor=[],ac=[],ai=[];let cx=align==='c'?-W/2:align==='r'?-W:0,i=0;const centers=[];
  for(const c of s){const g=glyph(c,w,depth,depth?9:7),adv=F[w].charToGlyph(c).advanceWidth/F[w].unitsPerEm+ls;if(g){const p=g.attributes.position,n=g.attributes.normal;g.computeBoundingBox();const m=g.boundingBox.getCenter(new THREE.Vector3());const C=[(cx+m.x)*size,m.y*size,m.z*size];centers.push({ch:c,x:x+C[0],y:y+C[1],h:(g.boundingBox.max.y-g.boundingBox.min.y)*size});
      for(let k=0;k<p.count;k++){pos.push((cx+p.getX(k))*size,p.getY(k)*size,p.getZ(k)*size);nor.push(n.getX(k),n.getY(k),n.getZ(k));ac.push(...C);ai.push(i)}}cx+=adv;i++}
  const G=new THREE.BufferGeometry();const A=(n,a,k)=>G.setAttribute(n,new THREE.Float32BufferAttribute(a,k));A('position',pos,3);A('normal',nor,3);A('aC',ac,3);A('aI',ai,1);
  const M=new THREE.ShaderMaterial({vertexShader:TV,fragmentShader:TF,transparent:true,depthWrite:depth>0,side:depth?THREE.FrontSide:THREE.DoubleSide,uniforms:{uB:U.uB,uT:U.uT,uKick:U.uKick,uIn:{value:b},uOut:{value:out},uSt:{value:st},uDur:{value:dur},uMode:{value:mode},uCol:{value:new THREE.Color().setHex(color,THREE.LinearSRGBColorSpace)},uAlpha:{value:alpha},uSide:{value:depth?1:0},uHero:{value:hero},uGold:{value:gold}}});
  const me=new THREE.Mesh(G,M);me.position.set(x,y,z);me.frustumCulled=false;me.renderOrder=order;me.userData={from:b-.02,to:out+.6,centers,size,W:W*size};parent.add(me);return me}
export function canvasPlane(parent,wpx,hpx,scale,draw,o={}){const c=document.createElement('canvas');c.width=wpx*scale;c.height=hpx*scale;const g=c.getContext('2d');const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=16;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.premultiplyAlpha=true;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:!!o.dw,depthTest:o.dt!==false,uniforms:{m:{value:t},a:{value:1}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 u;uniform sampler2D m;uniform float a;void main(){vec4 c=texture2D(m,u);if(c.a<.004)discard;gl_FragColor=c*a;}`,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  const me=new THREE.Mesh(new THREE.PlaneGeometry(wpx/100,hpx/100),m);me.renderOrder=o.order??-10;parent.add(me);let last=null;
  me.userData.redraw=(...a)=>{const k=JSON.stringify(a);if(k===last)return;last=k;g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,wpx,hpx);draw(g,wpx,hpx,...a);t.needsUpdate=true};if(!o.lazy)me.userData.redraw();return me}
export function rr(g,x,y,w,h,r,f,s,lw=1){g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw;g.stroke()}}
// Two things three.js does not know, and that cost most of a frame on Apple chips.
// quiet(): several drawings into one multi-sampled picture need it saved once, after the last, and not after each. (The target is bound first: three.js picks the surface by its sample count.)
export const quiet=(r,rt,scene,cam)=>{r.setRenderTarget(rt);const n=rt.samples;rt.samples=0;try{r.render(scene,cam)}finally{rt.samples=n}};
// done(): nobody reads this target's depth again, so it need not be written back to memory. Call it while the target is still bound.
export const done=r=>{const g=r.getContext();g.invalidateFramebuffer(g.FRAMEBUFFER,[g.DEPTH_ATTACHMENT])};
// save(): the one time a multi-sampled picture is written out, without its depth.
// screen(): the texture a film plays on inside another scene
export const screen=(w,h,anisotropy)=>new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,colorSpace:THREE.NoColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy});
let NONE,EYE;export const save=(r,rt)=>{NONE??=new THREE.Scene();EYE??=new THREE.Camera();r.setRenderTarget(rt);done(r);r.render(NONE,EYE)};   // made late, because the flames flicker by object number
export {THREE};
