// Clawd: a block body, two claws, four stubby legs, and eyes that do all the acting. Origin = middle of the body.
import {THREE,U,PAL,lerp,clamp,ss} from '../lib.js';import {rounded} from '../box.js';
export const BODY={w:.85,h:.63,d:.42,leg:.29};
export function makeClawd(parent,order=3){
 const g=new THREE.Group();parent.add(g);const v=x=>({value:x}),u={uT:U.uT,uK:v(1)};
 const skin=new THREE.ShaderMaterial({uniforms:u,vertexShader:`varying vec3 n,p,v;void main(){n=normalize(normalMatrix*normal);p=(modelMatrix*vec4(position,1.)).xyz;vec4 m=modelViewMatrix*vec4(position,1.);v=m.xyz;gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec3 n,p,v;uniform float uT,uK;${PAL}void main(){vec3 N=normalize(n),V=normalize(-v);float nv=max(0.,dot(N,V));vec2 w=flow(carry(p.xy*.55,uT-100.,vec2(.06,.04),.10),40.,.3,1.6);float g=.5+.5*sin(w.x*2.+w.y*2.);vec3 c=mix(vec3(.86,.35,.15),vec3(.95,.50,.22),g*.6);
 float top=max(0.,N.y),lf=max(0.,-N.x);c*=.50+.36*max(0.,dot(N,normalize(vec3(.1,.45,.9))))+.34*top;c+=mix(RED,APR,.45)*lf*.34*uK;c+=RED*.07*uK*smoothstep(2.2,.4,p.x)*max(0.,N.z);c+=LIL*pow(1.-nv,2.6)*.40;c+=CRM*pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.35,.55,.75)))),26.)*.35;gl_FragColor=vec4(c,1.);}`});
 const ink=new THREE.ShaderMaterial({uniforms:u,vertexShader:skin.vertexShader,fragmentShader:`varying vec3 n,p,v;uniform float uT,uK;${PAL}void main(){vec3 N=normalize(n),V=normalize(-v);gl_FragColor=vec4(vec3(.055,.045,.07)+LIL*pow(1.-max(0.,dot(N,V)),3.)*.25+CRM*pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.35,.55,.75)))),30.)*.25,1.);}`});
 const shine=new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(1,.98,.94,THREE.LinearSRGBColorSpace)});
 const box=(w,h,d,r=.035)=>rounded(w,h,d,5,r),M=(p,geo,m,x=0,y=0,z=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;o.frustumCulled=false;o.renderOrder=order;p.add(o);return o};
 M(g,box(BODY.w*2,BODY.h*2,BODY.d*2,.045),skin);
 const legs=[-.615,-.325,.36,.62].map(x=>{const l=new THREE.Group();l.position.set(x,-BODY.h+.04,0);g.add(l);M(l,box(.165,BODY.leg+.04,BODY.d*2-.02,.03),skin,0,-(BODY.leg+.04)/2,0);return l});
 const unit=box(1,1,1,.05),claw=[-1,1].map(s=>({s,a:M(g,unit,skin),b:M(g,unit,skin)}));
 // eyes: one set of little shapes per feeling, swapped like sprites
 const eyes=[-.476,.50].map((x,i)=>{const e=new THREE.Group(),o={};e.position.set(x,.113,BODY.d);g.add(e);const s=i?1:-1,S=k=>{o[k]=new THREE.Group();e.add(o[k]);return o[k]},bar=(p,x,y,l,r)=>M(p,box(.085,l,.05,.02),ink,x,y,.012,r);
  M(S('open'),box(.162,.32,.05,.02),ink,0,0,.012);{const w=S('wide');M(w,box(.205,.39,.05,.025),ink,0,.02,.012);M(w,box(.062,.085,.02,.008),shine,.04,.12,.036);M(w,box(.036,.045,.02,.006),shine,-.045,-.07,.036)}
  {const h=S('happy');bar(h,-.058,0,.21,-.62);bar(h,.058,0,.21,.62)}{const q=S('squeeze');bar(q,0,.055,.21,-s*1.02);bar(q,0,-.055,.21,s*1.02)}M(S('sleepy'),box(.2,.075,.05,.02),ink,0,-.05,.012);return{e,o,x}});
 const blush=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.17,.085),new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(.93,.27,.27,THREE.LinearSRGBColorSpace),transparent:true,opacity:0,depthWrite:false}));m.position.set(s*.63,-.13,BODY.d+.006);m.renderOrder=order+1;g.add(m);return m});
 const api={g,legs,eyes,claw,hug:0,
  face(k,lx=0,ly=0,blink=0,warm=0){for(const{e,o,x}of eyes){for(const n in o)o[n].visible=n===k;e.position.x=x+lx*.075;e.position.y=.113+ly*.07;e.scale.y=(k==='open'||k==='wide')?Math.max(.12,1-blink):1}blush.forEach(m=>m.material.opacity=.55*warm)},
  // h: 0 claws at the sides, 1 wrapped round a mug held at (0,my,mz)
  arms(h,my=-.22,mz=.98,wag=0){api.hug=h;const z0=lerp(-BODY.d,-.16,h),z1=lerp(BODY.d,mz+.14,h),H=lerp(.44,.30,ss(0,.5,h)),y=lerp(-.12,my+.02,h),k=ss(.45,1,h),W=lerp(.27,.26,h);for(const{s,a,b}of claw){a.position.set(s*(BODY.w+W/2-.015),y+(1-h)*wag*(s>0?1:.8),(z0+z1)/2);a.scale.set(W+.03,H,z1-z0);b.visible=k>.01;const xi=lerp(BODY.w+.1,.335,k),xo=BODY.w+W-.0;b.position.set(s*(xi+xo)/2,y,mz);b.scale.set(xo-xi,H,.28)}},
  walk(sw){legs.forEach((l,i)=>l.rotation.x=sw*(i%2?1:-1))}};
 api.arms(0);api.face('open');return api}
