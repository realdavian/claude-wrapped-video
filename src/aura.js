// one emblem per aura, all in the film's marbled glass. Same height and the same lowest point (-1.88), so each stands on the same trophy base.
import * as THREE from 'three';
export const AURAS={
 pair:['The Pair','Programmer','Back and forth, prompt by prompt.'],
 conductor:['The','Conductor','You ran an orchestra of agents.'],
 night:['The Night','Shift','Your best ideas showed up after 10 PM.'],
 shipper:['The','Shipper','Less talk, more diffs.'],
 detective:['The','Detective','You read before you write.']};
const flatUV=(g,k=.30)=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)*k+p.getZ(i)*.12,.5+p.getY(i)*k);return g};   // marbling that flows across an extruded shape instead of tiling on its edges
// tick(bar, 0..1): how far it has settled onto the trophy base.  mat(tint, scale) -> material; tint runs from warm amber (-.25) to violet (1.3).  returns {g, tick(bar)}
export function emblem(kind,mat){
 const g=new THREE.Group(),W=()=>mat(-.25,5),C=()=>mat(1.3,5),add=(geo,m,x=0,y=0,z=0,p=g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o};let tick=()=>{};
 if(kind==='conductor'){                                  // one centre, many players in orbit
  add(new THREE.SphereGeometry(.82,56,40),W());const orb=[];for(const[i,rx,rz]of[[0,1.12,.80],[1,1.12,-.80]]){const o=new THREE.Group();o.rotation.order='ZXY';o.rotation.set(rx,0,rz);g.add(o);add(new THREE.TorusGeometry(1.62,.075,20,140),C(),0,0,0,o);const s=new THREE.Group();o.add(s);for(let k=0;k<3;k++){const a=k*Math.PI*2/3+i;add(new THREE.SphereGeometry(.27,36,28),k%2?W():C(),Math.cos(a)*1.62,Math.sin(a)*1.62,0,s)}orb.push(s)}
  tick=b=>orb.forEach((s,i)=>s.rotation.z=b*(i?-.9:.9))}
 else if(kind==='night'){                                 // a soft crescent holding a star
  const s=new THREE.Shape(),R=1.5,r=1.22,d=.72,x=(R*R-r*r+d*d)/(2*d),y=Math.sqrt(R*R-x*x),a=Math.atan2(y,x),q=Math.atan2(y,x-d);s.absarc(0,0,R,a,Math.PI*2-a,false);s.absarc(d,0,r,-q,q-Math.PI*2+0,true);
  const e=new THREE.ExtrudeGeometry(s,{depth:.30,bevelEnabled:true,bevelThickness:.30,bevelSize:.30,bevelOffset:-.06,bevelSegments:14,curveSegments:90});e.translate(0,0,-.15);const m=add(flatUV(e),W(),0,-.14,0);m.rotation.z=.42;
  const st=new THREE.Shape();for(let i=0;i<10;i++){const t=Math.PI/2+i*Math.PI/5,k=i%2?.24:.50;st[i?'lineTo':'moveTo'](Math.cos(t)*k,Math.sin(t)*k)}st.closePath();const se=new THREE.ExtrudeGeometry(st,{depth:.12,bevelEnabled:true,bevelThickness:.12,bevelSize:.10,bevelSegments:8});se.translate(0,0,-.06);const o=add(flatUV(se),C(),.80,.38,0);tick=b=>{o.position.y=.38+.07*Math.sin(b*2.2);o.rotation.z=.16*Math.sin(b*1.4)}}
 else if(kind==='shipper'){                               // a rocket, already leaving
  const k=new THREE.Group();g.add(k);const L=(p,m)=>add(new THREE.LatheGeometry(p.map(([x,y])=>new THREE.Vector2(x,y)),64),m,0,0,0,k),c=new THREE.SplineCurve([[.50,-.95],[.70,-.35],[.70,.35],[.50,.95]].map(p=>new THREE.Vector2(...p))).getPoints(30).map(p=>[p.x,p.y]);L([[0,-.95],...c],W());
  L([[.50,.95],[.42,1.18],[.28,1.45],[.12,1.68],[0,1.76]],C());add(new THREE.SphereGeometry(.27,36,28),C(),0,.38,.56,k).scale.z=.55;
  const f=new THREE.Shape();f.moveTo(0,.55);f.quadraticCurveTo(.62,.20,.66,-.62);f.quadraticCurveTo(.34,-.36,0,-.36);f.closePath();for(let i=0;i<3;i++){const p=new THREE.Group();p.rotation.y=i*Math.PI*2/3+Math.PI/6*5;k.add(p);const e=new THREE.ExtrudeGeometry(f,{depth:.10,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelSegments:7,curveSegments:24});e.translate(.52,-.55,-.05);add(flatUV(e,.4),C(),0,0,0,p)}
  const fl=L([[0,-1.88],[.10,-1.66],[.27,-1.32],[.32,-1.10],[.24,-.96],[0,-.93]],W());tick=b=>{fl.scale.set(1+.07*Math.sin(b*31),1,1+.07*Math.sin(b*31));k.position.y=.03*Math.sin(b*3)}}
 else if(kind==='detective'){                             // a magnifying glass
  const k=new THREE.Group();k.rotation.z=.62;g.add(k);add(new THREE.TorusGeometry(1.02,.24,48,130),W(),0,.62,0,k);const l=add(new THREE.SphereGeometry(.92,56,40),mat(.95,2.2,.42),0,.62,0,k);l.scale.z=.24;add(new THREE.CylinderGeometry(.15,.15,.34,36),W(),0,-.76,0,k);add(new THREE.CapsuleGeometry(.27,1.0,14,40),C(),0,-1.55,0,k);tick=(b,st=0)=>{k.rotation.z=(.62+.05*Math.sin(b*1.7))*(1-st);k.position.set(-.42*(1-st),.30+.14*st,0)}}
 else{const t=new THREE.TorusGeometry(1.42,.46,56,140);add(t,W(),-.71,0,0);add(t,C(),.71,0,0).rotation.x=Math.PI/2}
 return{g,tick}}
