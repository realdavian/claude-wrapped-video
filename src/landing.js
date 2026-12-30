// The Ride and The Deal: the aura falls out of the sky and lands on the beat. Tokens spray out from behind it, and a ring of light runs outwards. HIT is a bar of the full ride.
import {THREE,PAL,rng,clamp} from './lib.js';
export const HIT=52.5,DROP=52.08;
// how far it still has to fall (1 to 0), and how much it is squashed: a stretch on the way down, a flat landing, and a wobble that dies away
export const fall=b=>b>=HIT?0:1-clamp((b-DROP)/(HIT-DROP))**2;
export const squash=b=>{const h=b-HIT;return h<0?-.16*clamp((b-DROP)/(HIT-DROP)):.30*Math.exp(-h*6.5)*Math.cos(h*22)};
export function landing(parent,y,glyphs){const g=new THREE.Group(),r=rng(52),v=x=>({value:x});g.position.set(0,y,-.6);parent.add(g);
  const spray=glyphs(210,(i,P,D)=>{const a=r()*6.283,q=1.6+5.2*r();P[i*3]=Math.cos(a)*q;P[i*3+1]=Math.sin(a)*q*.92+.5;P[i*3+2]=-1+6*r()*r();D[i*4]=r()<.7?(r()<.5?0:1):Math.floor(r()*32);D[i*4+1]=.24+.42*r();D[i*4+2]=.4+.6*r();D[i*4+3]=r()},null,g,120);spray.renderOrder=15;
  const light=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,uniforms:{e:v(0),a:v(0)},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float e,a;${PAL}void main(){float d=length(p),x=(d-e*.86)/(.035+.05*e);gl_FragColor=vec4(mix(vec3(1.,.80,.52),mix(CLAY,VIO,smoothstep(.3,.9,d)),smoothstep(0.,.4,d)),(exp(-d*d*9.)*.8+exp(-x*x)*.55*smoothstep(1.,.8,d))*a);}`}));light.renderOrder=14;light.frustumCulled=false;g.add(light);
  return b=>{const h=b-HIT;g.visible=h>=0&&h<1.3;if(!g.visible)return;const s=.2+1.0*(1-Math.exp(-h*7))+.14*h;spray.scale.set(s,s,s);spray.position.y=-1.3*h*h;spray.material.uniforms.uA.value=1-clamp((h-.35)/.8);light.material.uniforms.e.value=1-Math.exp(-h*7);light.material.uniforms.a.value=Math.exp(-h*7.5)}}
