// The Claude app window, built from layered planes so the camera has real depth to move through.
import {THREE,canvasPlane,rr,U,PAL,clamp,ss,outExpo,outBack,inOut,lerp} from './lib.js';
import keys from './typing.json';import {buildNote,looking,FOUND} from './quiet.js';
export const PROMPT='its the end of the year, wrap 2026 up for me';
const BG='#262624',SIDE='#1f1e1d',CARD='#30302e',LINE='rgba(222,220,209,.14)',TX='#f5f4ed',MUT='#a6a39a',CLAY='#d97757';
export const px=(x,y,z=0)=>[(x-500)/100,(650-y)/100,z];
export function drawSpark(g,x,y,r,col,rot=0,wob=0){g.save();g.translate(x,y);g.rotate(rot);g.strokeStyle=col;g.lineCap='round';g.lineWidth=r*.2;for(let i=0;i<8;i++){const l=r*(i%2?.72:1)*(1+wob*Math.sin(i*2.4+rot*9)*.22);g.save();g.rotate(i*Math.PI/4);g.beginPath();g.moveTo(0,r*.12);g.lineTo(0,l);g.stroke();g.restore()}g.restore()}
const SAY='That was quite a year. I went back through all of it and made you something. Turn the sound on.';
const SEND=3,THINK=3.5;
// more: extra bars for Claude to say more (F.say, one line per |) before the video arrives
export function buildApp(root,wide,F,more=0){
  const Q=F.note,REPLY=Q?FOUND:4.5,CARD_T=Q?1e9:6+more,CLICK=7+more,RESP=(F.say||SAY).split('|').flatMap((l,i)=>[...(i?['\n']:[]),...l.split(' ')]);
  const L=[];const add=(m,x,y,z)=>{const p=px(x,y,z);m.position.set(...p);L.push(m);return m};
  // room behind the window
  const room=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.ShaderMaterial({uniforms:{uT:U.uT,uB:U.uB,uGo:{value:F.note?-12:0}},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 p;uniform float uT,uB,uGo;${PAL}
    void main(){vec2 q=p.xy*.075+vec2(.6,.9);vec2 w=flow(carry(q,uT-20.+uGo,vec2(.05,.03),.12),3.2,.5,1.5);float f=.5+.5*sin(w.x*1.7+w.y*1.2),g=.5+.5*sin(w.y*2.3-w.x+f*2.);vec3 c=mix(IND*.5,VIO*.9,g);c=mix(c,mix(DEEP,RED,g),smoothstep(.55,.95,f)*.85);c=mix(c,APR,smoothstep(.86,1.,f)*.6);c+=LIL*streak(w.x*4.+w.y*3.,18.)*.16;
    float d=length(p.xy*vec2(1.,.8));c*=.5*smoothstep(26.,5.,d)+.10;gl_FragColor=vec4(c,1.);}`}));room.position.z=-2.2;room.renderOrder=-30;root.add(room);L.push(room);
  add(canvasPlane(root,1500,1800,.5,g=>{g.filter='blur(50px)';g.fillStyle='rgba(0,0,0,.62)';g.beginPath();g.roundRect(270,290,960,1270,40);g.fill()},{order:-26}),500,690,-1);
  const win=add(canvasPlane(root,1000,1300,3,g=>{rr(g,1,1,998,1298,22,BG,'rgba(255,255,255,.16)',1.5);g.save();g.beginPath();g.roundRect(1,1,998,1298,22);g.clip();g.fillStyle=SIDE;g.fillRect(0,0,220,1300);g.fillStyle=LINE;g.fillRect(220,0,1,1300);
    [['#ff5f57',26],['#febc2e',48],['#28c840',70]].forEach(([c,x])=>{g.fillStyle=c;g.beginPath();g.arc(x,28,6.5,0,7);g.fill()});
    g.fillStyle=TX;g.font='400 25px CSerif';g.fillText('Claude',24,84);g.font='400 14.5px CInter';[['+  New chat',124,TX],['Chats',160,MUT],['Projects',194,MUT],['Artifacts',228,MUT],['Code',262,MUT]].forEach(([s,y,c])=>{g.fillStyle=c;g.fillText(s,24,y)});
    g.fillStyle='rgba(166,163,154,.65)';g.font='400 12px CInter';g.fillText('Recents',24,316);[150,118,164,96,140,126,158,104].forEach((w,i)=>{rr(g,24,338+i*32,w,9,4.5,'rgba(222,220,209,.13)')});
    g.beginPath();g.arc(38,1262,13,0,7);g.fillStyle='#5b4a8a';g.fill();rr(g,60,1257,86,9,4.5,'rgba(222,220,209,.2)');g.restore()},{order:-24,dw:true}),500,650,0);
  const greet=add(canvasPlane(root,660,120,3,g=>{drawSpark(g,132,62,21,CLAY,.12);g.fillStyle='#dedcd1';g.font='400 43px CSerif';g.fillText('Happy holidays',172,76)},{order:-20}),610,470,.12);
  // composer
  const comp=add(canvasPlane(root,700,170,4,(g,w,h,n,caret,press,reply)=>{g.save();g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=22;g.shadowOffsetY=6;rr(g,20,14,660,132,20,CARD,'rgba(222,220,209,.22)',1.2);g.restore();
    g.font='400 20px CInter';const s=reply!==null?reply:PROMPT.slice(0,n);g.fillStyle=s?TX:'#8f8c83';g.fillText(s||(reply!==null?'Reply to Claude':'How can I help you today?'),42,56);const tw=s?g.measureText(s).width:0;if(caret){g.fillStyle=CLAY;g.fillRect(43+tw,38,2.4,24)}
    g.strokeStyle=MUT;g.lineWidth=1.8;g.beginPath();g.moveTo(52,107);g.lineTo(52,123);g.moveTo(44,115);g.lineTo(60,115);g.stroke();g.fillStyle=MUT;g.font='400 14.5px CInter';g.textAlign='right';g.fillText(F.model,610,120);g.textAlign='left';
    const k=s?1:.4;g.save();g.translate(644,115);g.scale(1-press*.16,1-press*.16);rr(g,-17,-17,34,34,10,`rgba(217,119,87,${k})`);g.strokeStyle='#fff';g.lineWidth=2.3;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(0,8);g.lineTo(0,-8);g.moveTo(-6.5,-2);g.lineTo(0,-8.5);g.lineTo(6.5,-2);g.stroke();g.restore()},{lazy:1,order:-18}),610,612,.34);
  const bub=add(canvasPlane(root,520,90,4,g=>{rr(g,20,16,480,54,16,'#141413',null);g.fillStyle=TX;g.font='400 20px CInter';const w=g.measureText(PROMPT).width;g.fillText(PROMPT,20+(480-w)/2,50)},{order:-17}),680,150,.4);
  const think=add(canvasPlane(root,620,70,3,(g,w,h,ph,msg,done)=>{drawSpark(g,34,36,15,CLAY,ph*.55,done?0:1);g.font='400 19px CSerif';const W=g.measureText(msg).width,x=62;if(done){g.fillStyle=MUT}else{const gr=g.createLinearGradient(x-90+(ph%1.6)/1.6*(W+180),0,x+(ph%1.6)/1.6*(W+180),0);gr.addColorStop(0,'#8f8c83');gr.addColorStop(.5,'#ffffff');gr.addColorStop(1,'#8f8c83');g.fillStyle=gr}g.fillText(msg,x,42)},{lazy:1,order:-17}),590,232,.22);
  const resp=add(canvasPlane(root,660,F.say?220:120,4,(g,w,h,n)=>{g.font='400 24px CSerif';let x=16,y=38;const N=Math.floor(n);RESP.forEach((s,i)=>{if(s==='\n'){x=16;y+=34;return}const W=g.measureText(s+' ').width;if(x+W>640){x=16;y+=36}if(i<=N){g.globalAlpha=i===N?n-N:1;g.fillStyle='#f0eee6';g.fillText(s,x,y)}x+=W})},{lazy:1,order:-17}),606,F.say?348:318,.22);
  const note=Q&&buildNote(root,px,Q);
  // the video card. its screen is a hole into the world: it resets depth so the flight behind it shows through
  const CW=wide?560:330,CH=wide?315:587,cy=wide?590:706,cx=wide?600:480;
  const card=new THREE.Group();card.position.set(...px(cx,cy,.5));root.add(card);
  const frame=canvasPlane(card,CW+80,CH+130,3,g=>{g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=34;g.shadowOffsetY=12;rr(g,28,28,CW+24,CH+70,18,CARD,'rgba(222,220,209,.2)',1.2);g.restore();g.fillStyle=TX;g.font='500 16px CInter';g.fillText('claude-wrapped-2026.mp4',44,CH+66);g.fillStyle=MUT;g.font='400 13px CInter';g.textAlign='right';g.fillText(F.length||'1:58',CW+36,CH+66)},{order:-16});frame.position.set(0,-.25,0);
  const portal=new THREE.Mesh(new THREE.PlaneGeometry(CW/100,CH/100),new THREE.ShaderMaterial({uniforms:{uBG:U.uBG,uRes:U.uRes,s:{value:new THREE.Vector2(CW,CH)},dim:{value:0}},transparent:true,depthFunc:THREE.AlwaysDepth,
    vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 u;uniform sampler2D uBG;uniform vec2 uRes,s;void main(){vec2 p=(u-.5)*s,q=abs(p)-s*.5+10.;float d=length(max(q,0.))-10.;if(d>0.)discard;gl_FragColor=vec4(texture2D(uBG,gl_FragCoord.xy/uRes).rgb,1.);gl_FragDepth=1.;}`}));
  portal.position.z=.02;portal.renderOrder=-15;card.add(portal);
  const play=canvasPlane(card,CW,CH,3,(g,w,h,hov,a)=>{g.globalAlpha=a;const gr=g.createRadialGradient(w/2,h/2,20,w/2,h/2,h*.6);gr.addColorStop(0,'rgba(12,10,16,.18)');gr.addColorStop(1,'rgba(12,10,16,.55)');rr(g,0,0,w,h,10,gr);const r=44*(1+hov*.12);g.fillStyle='rgba(240,238,230,.95)';g.beginPath();g.arc(w/2,h/2,r,0,7);g.fill();g.fillStyle='#141413';g.beginPath();g.moveTo(w/2-12,h/2-18);g.lineTo(w/2+20,h/2);g.lineTo(w/2-12,h/2+18);g.closePath();g.fill()},{lazy:1,order:60,dt:false});play.position.z=.04;
  const cur=canvasPlane(root,60,60,5,g=>{g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=6;g.shadowOffsetY=2;g.beginPath();g.moveTo(14,8);g.lineTo(14,43);g.lineTo(22.5,35);g.lineTo(28.5,48);g.lineTo(34.5,45.3);g.lineTo(28.6,32.6);g.lineTo(40,31.6);g.closePath();g.fillStyle='#fff';g.fill();g.restore();g.lineWidth=2;g.strokeStyle='#111';g.stroke()},{order:70,dt:false});
  root.updateMatrixWorld(true);
  return{thumb:px(cx,cy,.52),CW,CH,update(b,redraw){
    if(redraw){let n=0;for(const k of keys)if(k<=b)n++;const typing=b<2.75;comp.userData.redraw(b<SEND?n:0,typing?1:(Math.floor(b*3.8)%2),+clamp(1-Math.abs(b-SEND)/.07).toFixed(2),b<SEND+.02?null:'');
      think.userData.redraw(+(Math.min(b,REPLY+.05)*2.4).toFixed(3),b>=REPLY?F.thought||'Thought for a year':Q?looking(b):b<4?'Thinking':F.thinking,b>=REPLY?1:0);
      if(!Q)resp.userData.redraw(+clamp((b-REPLY-.05)/(1.2+more*.8)*RESP.length,-1,RESP.length-.001).toFixed(2));
      if(!Q)play.userData.redraw(+(ss(6.75,6.95,b-more)-ss(7,7.1,b-more)*.8).toFixed(2),+(1-ss(7.02,7.32,b-more)).toFixed(3))}
    const e=inOut((b-SEND-.02)/.55);comp.position.y=lerp(px(0,612)[1],px(0,1200)[1],e);comp.position.z=lerp(.34,.2,e);greet.material.uniforms.a.value=1-ss(SEND,SEND+.22,b);greet.position.y=px(0,470)[1]+ss(SEND,SEND+.4,b)*1.4;greet.position.z=.12+ss(SEND,SEND+.4,b)*.5;
    const f=outBack((b-SEND)/.6,1.1);bub.visible=b>=SEND;bub.position.set(lerp(px(585)[0],px(680)[0],f),lerp(px(0,570)[1],px(0,150)[1],f),.4+Math.sin(clamp((b-SEND)/.6)*Math.PI)*1.3);
    think.visible=b>THINK;think.material.uniforms.a.value=ss(THINK,THINK+.2,b);resp.visible=b>REPLY&&!Q;if(Q)note.forEach(l=>l.update(b,redraw));
    const c=clamp((b-CARD_T)/.5);card.visible=b>CARD_T;const s=c<1?outBack(c,1.5):1;card.scale.setScalar(Math.max(.001,s));card.position.z=.5+(1-s)*3;card.rotation.y=(1-outExpo(clamp((b-CARD_T)/.9)))*-.9;card.rotation.x=(1-outExpo(clamp((b-CARD_T)/.9)))*.35;
    const cm=inOut((b-more-6.35)/.5),P=px(cx,cy,.75);cur.visible=!Q&&b>6.2+more&&b<7.35+more;cur.position.set(lerp(P[0]+3.6,P[0]+.12,cm),lerp(P[1]-3.4,P[1]-.2,cm),1);const pr=clamp(1-Math.abs(b-CLICK)/.06);cur.scale.setScalar(1-.14*pr);cur.material.uniforms.a.value=ss(6.2,6.35,b-more)-ss(7.12,7.3,b-more)}}
}
