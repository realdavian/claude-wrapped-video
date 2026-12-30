// The jump to light speed inside the sun: tokens drift by, and smear into lines as the speed multiplies, and on the snap the lines close into a tunnel of light.
// Everything hangs on the camera, so the lines always run from the middle of the picture outwards, and curl as we spin. `d` is how far we have flown and `v` how fast, 0 to 1.
import {THREE,PAL,rng} from './lib.js';
const v=x=>({value:x}),FAR=140,LONG=90,N=2600;
// Every star is a token: an upright piece of code while we drift, smeared into a line of light as we speed up. The first third fly from the start, big enough to read, and the rest join in with the speed.
const SV=`attribute vec4 iS;uniform float uD,uLen,uA,uV,uTw,uUp;uniform vec2 uBend;varying float vT,vX,vK,vH,vO,vG;varying vec2 vA;void main(){
float z=${LONG}.-mod(iS.z*${FAR+LONG}.-uD,${FAR+LONG}.),t=position.y+.5,L=uLen*(.55+.9*iS.w),h=max(.05,-z),slow=1.-smoothstep(.05,.40,uV),fat=.55+1.5*iS.w*iS.w,wd=(.0145+.014*iS.w)*h+.34,one=2.*wd*h/iS.y;
vO=1.-smoothstep(1.15,4.5,L/one);L=max(L,one);z-=t*L;float far=max(.05,-z),w=mix((.0024+.0012*slow)*fat*far+.012,wd,vO);
float an=iS.x+uTw*max(0.,-z);vec2 r=vec2(cos(an),sin(an));vA=vec2(cos(an-uUp),sin(an-uUp));vec3 p=vec3(r*iS.y+vec2(-r.y,r.x)*position.x*2.*w,z);p.xy+=uBend*z*z;
vT=t;vX=position.x*2.;vH=fract(iS.w*7.31+iS.x);vG=mod(floor(iS.w*4096.),32.);vK=uA*(iS.w<.34?1.:iS.w<.62?1.-slow:(1.-slow)*(1.-smoothstep(.5,.9,uV)))*smoothstep(${FAR}.,60.,far)*smoothstep(.6,4.,far);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const SF=`precision highp float;varying float vT,vX,vK,vH,vO,vG;varying vec2 vA;uniform float uV,uKick,uW;uniform sampler2D uAt;${PAL}void main(){vec3 c=vH<.24?CLAY:vH<.42?AMB:vH<.56?APR:vH<.72?MAG*1.15:vH<.90?LIL:CRM;c=mix(vec3(dot(c,vec3(.33))),c,1.35);
float y=vT*2.-1.,line=(1.-vX*vX)*smoothstep(0.,.06,vT)*pow(max(.0001,1.-vT),.7)*mix(1.,.58,smoothstep(.32,.60,uV)),dot0;
vec2 q=(vec2(-vA.y,vA.x)*vX-vA*y)*.68+.5;float i=floor(vG+.5);vec2 e=smoothstep(vec2(.02),vec2(.09),q)*smoothstep(vec2(.02),vec2(.09),1.-q);q=clamp(q,.02,.98);dot0=e.x*e.y*1.25*texture2D(uAt,vec2(mod(i,8.)+q.x,7.-floor(i/8.)+q.y)/8.).a;
gl_FragColor=vec4(max(mix(c,CRM,.25*smoothstep(.12,.0,vT)*(1.-vO)),0.)*mix(1.75,1.05,smoothstep(.30,.50,uV))*(1.+.35*uKick*(1.-uW)),mix(line,dot0,vO)*vK*(1.-uW*mix(.62,.25,smoothstep(.25,.75,uV))));}`;
const WV=`varying vec3 vP;uniform vec2 uBend;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(uBend*position.z*position.z,0.),1.);}`;
// a hoop of light that we fly through
const HV=`varying vec2 vQ;void main(){vQ=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,HF=`precision highp float;varying vec2 vQ;uniform vec3 uC;uniform float uK;${PAL}void main(){float d=abs(length(vQ)-6.2);gl_FragColor=vec4(mix(uC,CRM,.6*smoothstep(.09,.0,d))*1.5,uK*(smoothstep(.12,.03,d)+.35*smoothstep(1.1,.0,d)));}`;
// noise that closes on itself around the tunnel (x repeats after n cells)
const WF=`precision highp float;varying vec3 vP;uniform float uD,uW,uHole,uTw;${PAL}
float vn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float x0=mod(i.x,n),x1=mod(i.x+1.,n);return mix(mix(h1(vec2(x0,i.y)),h1(vec2(x1,i.y)),f.x),mix(h1(vec2(x0,i.y+1.)),h1(vec2(x1,i.y+1.)),f.x),f.y);}
void main(){float z=-vP.z,a=atan(vP.y,vP.x)/6.28318+.5-uTw*z/6.28318,s=z+uD;float n1=vn(vec2(a*14.,s*.020),14.),n2=vn(vec2(a*46.,s*.034+7.),46.),n3=vn(vec2(a*150.,s*.05+3.),150.);
float cl=smoothstep(.25,.85,n1*.6+n2*.4),ln=pow(max(.0001,n3),5.)*(.35+cl);float hu=fract(vn(vec2(a*7.+3.,s*.006),7.)*1.7+n2*.25);vec3 hot=hu<.33?mix(VIO,MAG,hu*3.):hu<.66?mix(MAG,CLAY,hu*3.-1.):mix(CLAY,AMB,hu*3.-2.);vec3 c=mix(IND*.7,hot,cl*.85);c+=mix(hot,mix(LIL,APR,hu),.55)*ln*.9;
float deep=smoothstep(30.,190.,z);c=mix(c,mix(AMB,CLAY,.45),deep*.55);float r=9./max(1.,z);float al=uW*smoothstep(.5,6.,z)*(1.-(1.-smoothstep(uHole*.8,uHole+.02,r))*step(.001,uHole));gl_FragColor=vec4(c,al);}`;
export function warp(atlas){const g=new THREE.Group(),r=rng(77),q=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(1,1,1,24),s=new Float32Array(N*4);q.index=p.index;q.setAttribute('position',p.attributes.position);
  for(let i=0;i<N;i++)s.set([r()*Math.PI*2,1.0+25*Math.pow(r(),1.05),r(),r()],i*4);q.setAttribute('iS',new THREE.InstancedBufferAttribute(s,4));q.instanceCount=N;
  const u={uD:v(0),uLen:v(0),uA:v(0),uV:v(0),uW:v(0),uHole:v(0),uTw:v(0),uUp:v(0),uKick:v(0),uBend:v(new THREE.Vector2()),uAt:v(atlas)},mk=(geo,vs,fs,o,b)=>{const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:b}));m.frustumCulled=false;m.renderOrder=o;g.add(m);return m};
  const tube=new THREE.CylinderGeometry(9,9,240,96,24,true);tube.rotateX(Math.PI/2);tube.translate(0,0,-118);const wall=mk(tube,WV,WF,90,THREE.NormalBlending),stars=mk(q,SV,SF,91,THREE.AdditiveBlending);
  const HC=[[.96,.42,.26],[.86,.22,.55],[1.,.72,.28],[.68,.55,1.]],hg=new THREE.RingGeometry(5,7.4,128,1),hoop=Array.from({length:8},(_,i)=>{const h=new THREE.Mesh(hg,new THREE.ShaderMaterial({vertexShader:HV,fragmentShader:HF,uniforms:{uC:v(new THREE.Vector3(...HC[i%4])),uK:v(0)},transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));h.frustumCulled=false;h.renderOrder=92;g.add(h);return h});
  return{g,tick({d,v:sp,a,jump,hole,up,bend,spin,kick,hoops,hoopA}){const B=.0036,c=Math.cos(spin),n=Math.sin(spin),bx=B*(bend[0]*c-bend[1]*n),by=B*(bend[0]*n+bend[1]*c);u.uBend.value.set(bx,by);u.uKick.value=kick;
    hoop.forEach((h,i)=>{const z=d-hoops[i];h.visible=z<-.3&&z>-130;h.position.set(bx*z*z,by*z*z,z);h.material.uniforms.uK.value=hoopA*Math.min(1,(z+130)/70)*.9});u.uD.value=d;u.uV.value=sp;u.uA.value=a;u.uW.value=jump;u.uHole.value=hole;u.uTw.value=.0075*sp;u.uUp.value=up;u.uLen.value=.02+80*sp**1.8*(1+.6*jump);wall.visible=jump>.001;stars.visible=a>.001}}}
