import {PAL} from './lib.js';
// scenes s0..s6 are the liquid-silk gradients from claude-wrapped by Rald (potakaaa), MIT. s7 and all wiring are new.
export const BGF=`precision highp float;uniform vec2 R,uOff,uEC,uVC;uniform float T,K,uMA,uMB,uER,uDim,uRoll,uZoom,uDay,uPulse;uniform int A,B;varying vec2 vU;${PAL}
// t: time. m: the middle of this scene's time on screen, when its pattern stands exactly as it was drawn
vec3 s0(vec2 q,float t,float m){vec2 w=flow(carry(q*vec2(1.25,1.0)+vec2(.35,.15),t-m,vec2(.030,-.034),.12),m*.22,.52,1.7);float f=sin(w.x*1.7+w.y*1.15),g=sin(w.y*2.4-w.x*.8+f*1.6);vec3 c=mix(IND*.55,VIO,.5+.5*g);c+=LIL*pow(max(0.,1.-abs(f+.28)*3.2),3.)*.55;float rib=smoothstep(.0,.55,f);vec3 rc=mix(DEEP*.75,RED,.5+.5*g);rc=mix(rc,APR,smoothstep(.55,1.,f)*.85);c=mix(c,rc,rib);c+=CRM*streak(w.x*4.2+w.y*3.1+g*2.2,16.)*.28;float sh=smoothstep(1.62,.78,q.y+(1.-q.x)*.42);return mix(IND*.22+INK*.35,c,sh);}
vec3 s1(vec2 q,float t,float m){vec2 w=flow(carry(q+vec2(2.,.5),t-m,vec2(.07,0.),.05),m*.2,.2,1.25);float u=1.-(w.y-.3*w.x+.24)/1.6;vec3 c=INK*.5;c=mix(c,AMB,smoothstep(.52,.7,u));c=mix(c,RED,smoothstep(.64,.84,u));c=mix(c,MAG,smoothstep(.8,1.0,u));c=mix(c,VIO*.75,smoothstep(.96,1.22,u));c+=AMB*.22*exp(-length(q-vec2(.95,.5))*3.);return c;}
vec3 s2(vec2 q,float t){vec2 w=flow(q,t*.2,.035,2.2);float v=w.y*.62+w.x*.3;vec3 c=mix(CRM,mix(CRM,APR,.35),smoothstep(.2,.55,v));c=mix(c,INK*.45,smoothstep(.42,.74,v));vec2 ce=vec2(.6+.02*sin(t*.3),.62+.02*cos(t*.24)),d=w-ce;float r=length(d)/(1.+uPulse*.05);vec3 oc=mix(RED,DEEP,.35);oc=mix(oc,APR,smoothstep(.2,-.34,d.y+d.x*.45)*.75);oc*=mix(1.,.2,smoothstep(-.02,.36,d.y-d.x*.15));c=mix(c,oc,smoothstep(.43,.2,r));c+=CRM*.1*smoothstep(.12,.0,length(d+vec2(.12,.14)));return c;}
vec3 s3(vec2 q,float t,float m){vec2 d=flow(q,t*.2,.012,4.)-flow(uEC,t*.2,.012,4.);float r=length(d),a=atan(d.y,d.x),R0=uER;float e=a+(t-m)*.05,n=.5+.5*sin(e*3.+m*.25+1.3*sin(e*5.-m*.2)),hi=.5+.5*sin(a-2.2+.5*sin(t*.1));float sc=.278/max(R0,.05);float I=r>R0?exp(-(r-R0)*sc*(3.2+7.*n)*(1.-uPulse*.22)*uDim):exp(-(R0-r)*46.*sc);I*=.35+.65*hi;vec3 c=mix(INK*.45,IND*.5,smoothstep(.2,1.7,q.y));c=mix(c,VIO,smoothstep(.02,.3,I));c=mix(c,MAG,smoothstep(.2,.5,I));c=mix(c,CLAY,smoothstep(.38,.68,I));c=mix(c,APR,smoothstep(.6,.85,I));c=mix(c,CRM,smoothstep(.82,1.,I));return c;}
vec3 s4(vec2 q,float t,float m){vec2 w=flow(carry(mat2(.94,.34,-.34,.94)*q*vec2(1.,.5)+vec2(.2,0.),t-m,vec2(.012,.036),.07),m*.2,.3,1.5);float x=w.x*5.5+1.7*sin(w.y*1.9)-2.1,f=.5+.5*sin(x),g=.5+.5*sin(w.y*1.5+x*.35);float lit=smoothstep(-.3,.75,q.x+.12*sin(q.y*1.7+1.))*(.6+.4*smoothstep(1.78,.3,q.y));vec3 fold=mix(IND*.7,VIO*.8,f);fold=mix(fold,mix(MAG,RED,g),smoothstep(.35,.9,f)*.9);fold=mix(fold,APR,pow(f,9.)*.75);fold+=LIL*pow(.5+.5*sin(x+2.5),18.)*.4+CRM*streak(x*2.+w.y*3.,22.)*.14;return mix(INK*.4+IND*.12,fold,lit);}
vec3 s5(vec2 q,float t,float m){vec2 d=q-uVC;float r=length(d),a=atan(d.y,d.x)+1.5/(r*3.+.4)-t*.12;a+=.22*(sin(r*7.-t*.22)-sin(r*7.-m*.22));vec2 w=flow(vec2(cos(a),sin(a))*r*2.4,m*.2,.34,1.9);float f=.5+.5*sin(w.x*2.6+w.y*1.9),g=.5+.5*sin(w.y*3.1-w.x*1.3+f*2.);vec3 c=mix(IND*.5,VIO,g);c=mix(c,MAG,f*g*.8);c=mix(c,mix(DEEP,RED,g),smoothstep(.45,.9,f));c=mix(c,APR,smoothstep(.8,1.,f)*.8);c+=LIL*streak(w.x*5.+w.y*3.+g*3.,14.)*.3;c=mix(c,mix(APR,CRM,.5),exp(-r*13.)*.8);c+=CRM*streak(w.x*7.-w.y*4.+f*4.,20.)*.2;float fall=smoothstep(.78,.2,r)*smoothstep(1.2,.78,q.y);return mix(INK*.4+IND*.12,c,fall);}
vec3 s6(vec2 q,float t,float m){vec2 w=flow(carry(mat2(.8,-.6,.6,.8)*q*1.15+vec2(1.7,.4),t-m,vec2(.034,.026),.12),m*.2,.5,1.6);float f=.5+.5*sin(w.x*1.6+w.y*1.2),g=.5+.5*sin(w.y*2.2-w.x+f*3.);vec3 c=mix(VIO*.8,MAG*.85,g);c=mix(c,mix(DEEP,RED,g)*.92,smoothstep(.3,.8,f));c+=LIL*pow(max(0.,1.-abs(f-.3)*4.),3.)*.22;c+=APR*streak(w.x*4.+w.y*3.+g*2.,18.)*.3;float lo=smoothstep(.74,.56,q.y+.05*sin(w.x*2.));return mix(INK*.5+IND*.06,c,lo);}
vec3 s7(vec2 q,float t,float m){vec2 w=flow(carry(q*1.1+vec2(.3,1.),t-m,vec2(.03,.018),.12),m*.12,.45,1.5);float f=.5+.5*sin(w.x*1.8+w.y*1.3),g=.5+.5*sin(w.y*2.1-w.x+f*2.);vec3 c=mix(vec3(.012,.011,.022),IND*.42,g*.8);c=mix(c,VIO*.45,smoothstep(.6,1.,f)*.7);vec3 h=mix(DEEP*.7,AMB,g);c=mix(c,h,uDay*smoothstep(.35,1.,f)*.75);return c;}
vec3 scene(int i,vec2 q,float t,float m){if(i==0)return s0(q,t,m);if(i==1)return s1(q,t,m);if(i==2)return s2(q,t);if(i==3)return s3(q,t,m);if(i==4)return s4(q,t,m);if(i==5)return s5(q,t,m);if(i==6)return s6(q,t,m);return s7(q,t,m);}
void main(){vec2 p=(vU-.5)*vec2(R.x/R.y,-1.)*1.7778;float s=sin(uRoll),c0=cos(uRoll);p=mat2(c0,-s,s,c0)*p*uZoom;vec2 q=p+vec2(.5,.8889)+uOff;
 vec3 c=K>=1.?scene(B,q,T,uMB):K<=0.?scene(A,q,T,uMA):mix(scene(A,q,T,uMA),scene(B,q,T,uMB),K);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
export const FSV=`varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
// billboarded glyphs: bits in the tunnel, the sea of tokens, tears
export const GV=`attribute vec3 iP;attribute vec4 iD;uniform float uT,uB,uKick,uA,uFar,uLift;uniform vec3 uCam;varying vec2 vU;varying float vA,vC,vH;varying vec2 vG;
vec3 pal(float x){return vec3(0.);}
float wave(vec2 p,float t){return sin(p.x*.16+t*1.1)*1.0+sin(p.y*.21-t*1.5+p.x*.05)*.95+sin((p.x+p.y)*.37+t*1.9)*.42+sin(p.x*.71-p.y*.53+t*2.6)*.2;}
void main(){vU=uv;vG=vec2(mod(iD.x,8.),floor(iD.x/8.));vec3 p=iP;float sz=iD.y;vH=0.;
#ifdef SEA
 float S=.62;vec2 g=iP.xz+floor(uCam.xz/S)*S;vec2 id=floor(g/S+.5);float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);float h2=fract(h*97.31);vG=vec2(floor(h*8.),floor(h2*4.));float w=wave(g,uT);vH=w*.5+.0;p=vec3(g.x+(h-.5)*.5,uLift+w,g.y+(h2-.5)*.5);sz=.40+.16*h2+.12*max(0.,w);
#endif
#ifdef TEAR
 float ph=fract(uB*1.5+iD.w);float side=iD.z>.5?1.:-1.;p=vec3(side*(.24+ph*(1.2+iP.x*1.6)),-.05-ph*1.2+ph*(1.-ph)*2.2*iP.y-ph*ph*2.,.6+ph*7.*iP.z);sz=iD.y*(1.-ph*.35);
#endif
 vec4 v=modelViewMatrix*vec4(p,1.);float d=-v.z;v.xy+=position.xy*sz*(1.+uKick*.18);gl_Position=projectionMatrix*v;vC=iD.z;
 vA=uA*smoothstep(uFar,uFar*.45,d)*smoothstep(.35,2.2,d);
#ifdef TEAR
 vA=uA*smoothstep(0.,.08,ph)*smoothstep(1.,.6,ph);
#endif
 vA*=.72+.28*sin(uB*6.2832*2.+iD.w*40.);if(vA<.004)gl_Position=vec4(2.,2.,2.,1.);}`;
export const GF=`precision highp float;uniform sampler2D m;uniform float uInk;varying vec2 vU,vG;varying float vA,vC,vH;${PAL}
void main(){float a=texture2D(m,(vec2(vG.x,7.-vG.y)+vU)/8.).a;a*=vA;if(a<.01)discard;vec3 c;
#ifdef SEA
 float h=clamp(vH*.62+.42,0.,1.);c=mix(IND*1.7,VIO*1.5,smoothstep(0.,.25,h));c=mix(c,mix(MAG,RED,.5),smoothstep(.22,.5,h));c=mix(c,APR,smoothstep(.45,.75,h));c=mix(c,CRM,smoothstep(.78,1.,h));
#else
#ifdef TEAR
 c=mix(vec3(.55,.75,1.),CRM,.35);
#else
 c=vC<.3?CRM:vC<.55?APR:vC<.75?LIL:vC<.9?CLAY:AMB;c=mix(c,INK,uInk);
#endif
#endif
 gl_FragColor=vec4(c,a);}`;
export const SILKV=`varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vN=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);vV=v.xyz;gl_Position=projectionMatrix*v;}`;
export const RIBF=`precision highp float;varying vec2 vU;varying vec3 vN,vV;uniform float uT,uA,uS;${PAL}
float line(float x,float e){float d=fwidth(x);return mix(streak(x,e),.79/sqrt(e)*.7,smoothstep(.35,1.5,d));}
void main(){vec2 q=vec2(vU.x*uS,vU.y*1.4);vec2 w=flow(carry(q,uT,vec2(.075,0.),.10),40.,.32,1.8);float f=.5+.5*sin(w.x*1.9+w.y*3.+uS),g=.5+.5*sin(w.y*4.-w.x*.7+f*2.);vec3 c=mix(VIO*.9,MAG,g*.6);c=mix(c,mix(DEEP,RED,g),smoothstep(.35,.8,f));c=mix(c,APR,smoothstep(.72,1.,f)*.9);c+=LIL*pow(max(0.,1.-abs(f-.25)*4.),3.)*.35;c+=CRM*line(w.x*3.+w.y*9.,18.)*.3;
float nv=abs(dot(normalize(vN),normalize(-vV)));c*=.45+.75*nv;c+=LIL*pow(max(0.,1.-nv),4.)*.25;float d=-vV.z;float a=smoothstep(0.,.22,vU.y)*smoothstep(1.,.78,vU.y)*uA*smoothstep(0.,.07,vU.x)*smoothstep(1.,.93,vU.x)*smoothstep(1.5,7.,d)*smoothstep(130.,50.,d);if(a<.004)discard;gl_FragColor=vec4(c,a*.92);}`;
export const GLASSF=`precision highp float;varying vec2 vU;varying vec3 vN,vV;uniform float uT,uV,uA,uS;${PAL}
float line(float x,float e){float d=fwidth(x);return mix(streak(x,e),.79/sqrt(e)*.7,smoothstep(.35,1.5,d));}
void main(){vec3 N=normalize(vN),V=normalize(-vV);float nv=max(0.,dot(N,V));float A1=vU.x*6.2832,A2=vU.y*6.2832;A1-=uT*.062;A2+=uT*.080;A1+=.22*sin(A2+uT*.11);A2+=.22*sin(A1-uT*.09);   // the glass is carried along both ways round
vec2 w=flow(vec2(cos(A1)*uS*.42+sin(A2)*.55,sin(A1)*uS*.42+cos(A2)*.55),57.2,.4,1.7);float f=.5+.5*sin(w.x*2.+w.y*1.6),g=.5+.5*sin(w.y*2.6-w.x+f*2.4);
vec3 a=mix(DEEP,RED,g);a=mix(a,APR,smoothstep(.4,.95,f));a=mix(a,mix(CRM,APR,.35),smoothstep(.7,1.,g)*.6);vec3 b=mix(VIO*1.25,vec3(.52,.33,.86),g);b=mix(b,LIL,smoothstep(.4,.95,f));b=mix(b,CRM,smoothstep(.75,1.,g)*.5);
vec3 c=mix(a,b,smoothstep(.25,.75,uV+.28*sin(A1)));c+=mix(APR,CRM,.5)*line(w.x*6.+w.y*5.+g*3.,20.)*.55;vec3 L1=normalize(vec3(-.45,.75,.55)),L2=normalize(vec3(.7,-.3,.5));vec3 R=reflect(-V,N);c*=.62+.5*max(0.,dot(N,L1));c+=CRM*pow(max(0.,dot(R,L1)),42.)*.95+mix(LIL,APR,.4)*pow(max(0.,dot(R,L2)),16.)*.35;c+=mix(CRM,LIL,.45)*pow(max(0.,1.-nv),2.6)*.75;gl_FragColor=vec4(c,uA);}`;
// the Higher Being
export const BOSSF=`precision highp float;varying vec2 vU;uniform float uT,uA,uCor,uEye,uVoice,uPow,uKick;${PAL}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
void main(){vec2 p=(vU-.5)*vec2(4.,4.);p.y-=.28;float r=length(p),a=atan(p.y,p.x);
 float n=.5+.5*sin(a*3.+uT*.3+1.3*sin(a*5.-uT*.25));float I=exp(-max(0.,r-.62)*(2.1+3.4*n)/(1.+uVoice*.9+uPow*.8+uKick*.2));
 float ray=pow(.5+.5*sin(a*8.+.0),7.)*.75+pow(.5+.5*sin(a*24.+sin(uT*.4)*2.),10.)*.35+pow(.5+.5*sin(a*61.-uT*.9),6.)*.18;ray*=exp(-max(0.,r-.6)*(1.25-.45*uPow-.35*uVoice))*(.35+.9*uVoice+.7*uPow);
 vec3 c=vec3(0.);float X=I+ray*.8;c=mix(c,VIO,smoothstep(.02,.3,X));c=mix(c,MAG*.9,smoothstep(.2,.5,X));c=mix(c,CLAY,smoothstep(.38,.7,X));c=mix(c,mix(APR,AMB,uPow),smoothstep(.6,.9,X));c=mix(c,CRM,smoothstep(.85,1.25,X));c*=mix(.5,1.,uCor);float al=smoothstep(.0,.32,X)*mix(.55,1.,uCor);
 // hooded silhouette
 float head=length(p*vec2(1.12,.92)-vec2(0.,-.02))-.44;float cowl=length((p-vec2(0.,.18))*vec2(1.25,.8))-.46;vec2 s=p-vec2(0.,-1.75);float sh=length(s*vec2(.62,.98))-1.06;float neck=max(abs(p.x)-.30-.35*max(0.,-p.y-.35),abs(p.y+.55)-.4);float hd=smin(head,cowl,.16);float d=smin(smin(hd,neck,.24),sh,.34);
 vec2 fl=flow(p*1.6,uT*.25,.3,1.8);float fold=.5+.5*sin(fl.x*5.+fl.y*1.5);vec3 bod=mix(vec3(.015,.012,.025),IND*.55,fold*.35*smoothstep(0.,-.8,d));bod+=mix(RED,APR,.5)*exp(d*16.)*(.75+uVoice)*mix(.55,1.,uCor);bod=mix(bod,bod+VIO*.4*fold,smoothstep(-.2,-1.6,p.y)*.6);
 float m=smoothstep(.012,-.012,d);c=mix(c,bod,m);al=max(al,m);
 // the void where a face should be, and the eyes
 float fc=length((p-vec2(0.,-.03))*vec2(1.25,1.))-.33;c=mix(c,vec3(.004,.003,.01),smoothstep(.05,-.06,fc)*m);
 for(int i=0;i<2;i++){float sd=i==0?-1.:1.;vec2 e=p-vec2(sd*.145,.0);float t=sd*.30;e=mat2(cos(t),-sin(t),sin(t),cos(t))*e;float op=.002+.034*uEye;float ed=length(e/vec2(.092,op))-1.;float gl=exp(-length(e*vec2(1.,2.3))*13.)*uEye*(.85+uVoice*1.3);c+=mix(RED,AMB,.55)*gl;c=mix(c,vec3(1.,.97,.86),smoothstep(.35,-.2,ed)*uEye);}
 float edge=smoothstep(2.,1.15,r);float bot=smoothstep(-2.2,-1.3,p.y);gl_FragColor=vec4(c,al*uA*max(edge,m)*bot);}`;
export const FLAMEF=`precision highp float;varying vec2 vU;uniform float uT,uA;${PAL}
void main(){vec2 p=(vU-.5)*vec2(2.4,3.2);p.y+=.55;vec2 w=p;w.y-=uT*2.6;w=flow(w*vec2(1.7,.8),uT*1.3,.22,2.6);float n=.5+.5*sin(w.x*3.+w.y*4.);float wd=.62*smoothstep(-1.,-.1,p.y)*smoothstep(1.9,-.15,p.y)+.05;float d=abs(p.x)/(wd*(.8+.45*n));float f=smoothstep(1.,.15,d)*smoothstep(-1.05,-.6,p.y)*smoothstep(2.05,.5,p.y+n*.6);vec3 c=mix(RED,AMB,smoothstep(.1,.6,f));c=mix(c,vec3(1.,.96,.8),smoothstep(.55,1.,f));gl_FragColor=vec4(c*f*uA*.8,f*uA*.12);}`;
export const CODEF=`precision highp float;varying vec2 vU;varying vec3 vV;uniform float uB,uA,uP,uW,uLen,uGold,uSeed;${PAL}
void main(){float row=floor(vU.x*uW),fx=fract(vU.x*uW);float z=vU.y*uLen;float rs=h1(vec2(row,uSeed));float cell=5.+rs*9.;float zz=z/cell+rs*17.;float id=floor(zz),fz=fract(zz);float h=h1(vec2(id,row+uSeed*31.)),h2=h1(vec2(id+9.,row*3.+uSeed));float on=step(.30,h)*step(.06,fz)*step(fz,.30+.66*h2);float bar=smoothstep(.20,.27,fx)*smoothstep(.80,.73,fx);vec3 c=h2<.34?CLAY:h2<.52?LIL:h2<.72?APR:h2<.84?MAG:CRM;c=mix(c,mix(AMB,CRM,h2),uGold*.6);float tw=.6+.4*sin(uB*12.566+h*40.);c*=tw;c=mix(vec3(dot(c,vec3(.33)))*.42,c*1.15,uP);float d=-vV.z;float a=on*bar*uA*smoothstep(150.,55.,d)*smoothstep(.6,3.,d);if(a<.01)discard;gl_FragColor=vec4(c,a*mix(.5,.95,uP));}`;
export const TOWV=`attribute vec3 iO;attribute vec3 iD;uniform float uGrow,uKick;varying vec3 vP,vN;varying float vH,vD,vS;void main(){float g=clamp(uGrow*1.6-iD.y*.6,0.,1.);g=1.-pow(1.-g,3.);float H=max(.12,iD.x*mix(1.,g,iD.z));H*=1.+uKick*.05*iD.z;vec3 p=position;p.y=(p.y+.5)*H;vP=vec3(position.xz,p.y);vN=normal;vH=H;vS=iD.y;vec4 v=modelViewMatrix*vec4(p*vec3(1.55,1.,2.9)+iO,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`;
export const TOWF=`precision highp float;varying vec3 vP,vN;varying float vH,vD,vS;uniform float uB;${PAL}
void main(){float y=vP.z;vec2 uvw=abs(vN.x)>.5?vec2(vP.y*2.9,y):vec2(vP.x*1.55,y);vec2 g=uvw*vec2(3.2,2.6);vec2 id=floor(g),f=fract(g);float h=h1(id+vS*91.);float win=step(.35,h)*step(.18,f.x)*step(f.x,.82)*step(.25,f.y)*step(f.y,.75);float k=clamp(y/16.,0.,1.);vec3 c=mix(IND*.9,VIO,smoothstep(0.,.18,k));c=mix(c,MAG,smoothstep(.12,.4,k));c=mix(c,RED,smoothstep(.35,.65,k));c=mix(c,AMB,smoothstep(.62,1.,k));vec3 b=c*.34;c=mix(b,c*1.25+.08,win*(.55+.45*sin(uB*12.566+h*50.)));if(vN.y>.5)c=mix(APR,CRM,.4)*smoothstep(0.,1.5,vH)+c*.5;c+=APR*.6*smoothstep(.35,0.,vH-y)*smoothstep(.6,2.,vH);float a=smoothstep(170.,90.,vD)*smoothstep(.4,2.,vD);if(a<.01)discard;gl_FragColor=vec4(c,a);}`;
export const POSTF=`precision highp float;varying vec2 vU;uniform sampler2D uTex,uBl;uniform vec2 R;uniform float uCA,uFade,uDesat,uSeed,uGrain,uBloom,uFl;uniform vec3 uFlC;${PAL}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
void main(){vec2 d=vU-.5;vec3 c;c.r=texture2D(uTex,vU-d*uCA).r;c.g=texture2D(uTex,vU).g;c.b=texture2D(uTex,vU+d*uCA).b;c+=texture2D(uBl,vU).rgb*uBloom;c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),uDesat);c*=1.-.32*dot(d,d)*1.6;c=mix(c,uFlC,uFl);
vec2 gp=gl_FragCoord.xy/(R.y/1920.*1.5)+uSeed*vec2(37.1,17.3);float g=.62*vn(gp)+.38*h1(gl_FragCoord.xy+uSeed*7.7);float l=dot(c,vec3(.3,.59,.11));c+=(g-.5)*uGrain*(.55+1.6*l*(1.-l));c*=uFade;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
