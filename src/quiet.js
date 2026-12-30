// A quiet year: only the chat panel. They ask, Claude looks through the year twice, finds nothing, and writes a kind note. No ride, no numbers, no aura.
import {canvasPlane,pchip,clamp,ss,lerp,BAR} from './lib.js';
import {LAST,FOUND,PACE,LINES,looking} from './quiettime.js';export {LAST,FOUND,looking};
const W=640,SIZE=35,LH=48,GAP=31,X0=290,Y0=286;
// each line of the note is its own small plane, so only the one being written is redrawn
export function buildNote(root,px,lines){let y=Y0;const c=canvasPlane(root,W,30,3,g=>{g.font='400 15px CInter';g.fillStyle='#8f8c83';g.fillText('Art after claude-wrapped by Rald (MIT).',14,20)},{order:-17});c.position.set(...px(X0+W/2,1050,.22));
  return[{update(b){c.visible=b>14;c.material.uniforms.a.value=ss(14.2,14.7,b)}},...lines.map((s,k)=>{const words=s.split(' '),m=document.createElement('canvas').getContext('2d');m.font=`400 ${SIZE}px CSerif`;let x=14,r=0;const at=[];
    for(const w of words){if(w==='/'){x=14;r++;continue}const l=m.measureText(w).width;if(x+l>W-46){x=14;r++}at.push([w,x,r]);x+=l+m.measureText(' ').width}
    const h=(r+1)*LH+14,p=canvasPlane(root,W,h,3,(g,_,__,n)=>{g.font=`400 ${SIZE}px CSerif`;at.forEach(([w,x,r],i)=>{const a=clamp(n-i);if(a<=0)return;g.globalAlpha=a;g.fillStyle='#f0eee6';g.fillText(w,x,38+r*LH+(1-a)*6)})},{lazy:1,order:-17});
    p.position.set(...px(X0+W/2,y+h/2,.22));y+=(r+1)*LH+GAP;return{p,n:at.length,end:y,update(b,redraw){p.visible=b>LINES[k];if(redraw&&p.visible)p.userData.redraw(+Math.min(at.length,(b-LINES[k])/PACE).toFixed(2))}}})]}
// the same opening shot as every film, and then hardly any movement: it only follows the words
const K=[[0,540,640,21,-24,7,-5,58],[.62,455,575,8.6,-9,4,-1,54],[.95,440,585,7,-5,3,0,54],[2.62,512,590,8,5,-1,.6,54],[3,545,590,8.6,7,-2,0,54],[3.55,600,300,11.4,-5,3,.8,58],[4.3,500,268,8.2,-5,2,.4,56],[6.3,478,262,7,4,1,-.3,56],[7.3,600,400,10.9,3,1,-.3,58],[9.4,602,470,11,2,.5,-.2,58],[12,602,505,11.15,-1.5,0,.2,58],[14,602,514,11.2,-1.5,0,.2,58],[LAST,602,514,10.9,0,0,0,58]];
const t=K[0].map((_,i)=>i&&pchip(K.map(k=>k[0]),K.map(k=>k[i]))),R=Math.PI/180;
export function shoot(cam,b,px,wide){const[x,y]=px(t[1](b),t[2](b)),d=t[3](b),yw=t[4](b)*R,pt=t[5](b)*R;cam.position.set(x+Math.sin(yw)*Math.cos(pt)*d,y-Math.sin(pt)*d,Math.cos(yw)*Math.cos(pt)*d);cam.rotation.order='YXZ';cam.rotation.set(pt,yw,t[6](b)*R+Math.sin(b*1.9)*.003);cam.fov=t[7](b)*(wide?.92:1);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);cam.matrixWorldInverse.copy(cam.matrixWorld).invert()}
export const speed=b=>Math.abs(t[3](b+.01)-t[3](b))+Math.abs(t[1](b+.01)-t[1](b))/100;
export const light=b=>ss(0,.18,b)*(1-ss(LAST-.55,LAST-.05,b));
