"""Original score, synthesised from scratch. 125 BPM, 60 bars + tail. No samples."""
import numpy as np, sys
from functools import lru_cache
from scipy.signal import butter,sosfilt,fftconvolve,stft,istft
from scipy.io import wavfile
SR=48000;BPM=125;BEAT=60/BPM;BAR=4*BEAT;S16=BEAT/4;BARS=60;TAIL=3.0
N=int((BARS*BAR+TAIL)*SR);rng=np.random.default_rng(26)
def bus():return np.zeros((N+SR*6,2))
B={k:bus() for k in('kick','drums','bass','chords','pad','arp','lead','fx','verb','dry')}
def at(bar,step=0):return bar*BAR+step*S16
def put(b,t,x,g=1,pan=0,send=0):
    i=int(round(t*SR))
    if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    if i<0:x=x[-i:];i=0
    n=min(len(x),len(B[b])-i);B[b][i:i+n]+=x[:n]*g
    if send:B['verb'][i:i+n]+=x[:n]*g*send
def tt(d):return np.arange(int(d*SR))/SR
def flt(x,kind,f,o=2):return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x,axis=0)
def noise(d):return rng.standard_normal(int(d*SR))
def hz(m):return 440*2**((m-69)/12)
def adsr(n,a,d,s,r,gate):
    t=np.arange(n)/SR;e=np.minimum(t/a,1)*(s+(1-s)*np.exp(-np.maximum(t-a,0)/d))
    return e*np.where(t<gate,1,np.exp(-(t-gate)/r))
def saw(f,d,ph=0):
    t=tt(d);x=np.zeros(len(t));k=1  # additive: alias free
    p=2*np.pi*f*t+ph
    for k in range(1,min(48,int(16000/f))+1):x+=np.sin(k*p)/k
    return x*.6
def sweep(x,f0,f1,kind='low',curve=1.0,res=0):
    """time varying filter via STFT masking"""
    y=np.zeros_like(x)
    for c in range(x.shape[1]):
        f,t,Z=stft(x[:,c],SR,nperseg=1024,noverlap=768)
        u=(t/max(t[-1],1e-9))**curve;fc=f0*(f1/f0)**u
        r=(f[:,None]+1)/fc[None]
        m=1/np.sqrt(1+r**8) if kind=='low' else 1/np.sqrt(1+(1/r)**8)
        if res:m=m+res*np.exp(-(np.log2(r)/.18)**2)
        _,o=istft(Z*m,SR,nperseg=1024,noverlap=768);n=min(len(o),len(y));y[:n,c]=o[:n]
    return y
# ---------- drums
t=tt(.42);kick=np.sin(2*np.pi*(48*t+ (165-48)/38*(1-np.exp(-38*t))))*np.exp(-t*7.5)
kick=np.tanh(kick*2.1)*.85+flt(noise(.42),'high',3000)*np.exp(-t*260)*.18
def mkclap():
    d=.34;t=tt(d);n=flt(noise(d),'band',[900,5200]);e=sum(np.where(t>=o,np.exp(-(t-o)*95),0) for o in(0,.011,.022))+.55*np.exp(-t*17);return n*e*.42
clap=mkclap();t=tt(.2);snare=np.sin(2*np.pi*190*t)*np.exp(-t*28)*.5+flt(noise(.2),'high',1500)*np.exp(-t*20)*.35
@lru_cache(None)
def hat(d,g=1):
    t=tt(.05+d*3);return flt(noise(.05+d*3),'high',7800,4)*np.exp(-t/d)*g
def groove(b,full=True,hats=True,claps=True):
    for q in range(4):
        put('kick',at(b,q*4),kick,.95)
        if claps and q%2:put('drums',at(b,q*4),clap,.85,0,.16)
        if hats:put('drums',at(b,q*4+2),hat(.075),.34,.12,.04)
    if full:
        for s in range(16):
            sw=.012 if s%2 else 0
            put('drums',at(b,s)+sw,hat(.018),[.2,.09,.13,.11][s%4]*rng.uniform(.85,1.1),-.3 if s%2 else .28)
        for s in(7,10,15):put('drums',at(b,s),snare,.07,.35,.1)
def fill(b,start=8):
    for i,s in enumerate(range(start,16)):put('drums',at(b,s),snare,.18+.05*i,(-1)**i*.35,.2)
# ---------- harmony: IV V iii vi, the uplifting one
CH=[[53,60,64,67,69],[55,59,62,67,71],[52,59,62,67,71],[57,60,64,67,72]];RT=[41,43,40,45]
def supersaw(ms,d,gate,a=.006,dec=.25,s=.55,r=.09):
    n=int(d*SR);o=np.zeros((n,2));e=adsr(n,a,dec,s,r,gate)
    for m in ms:
        for i,c in enumerate((-13,-7,0,6,12)):
            x=saw(hz(m)*2**(c/1200),d,rng.uniform(0,6.28))[:n];p=(i-2)/2.4
            o[:,0]+=x*np.cos((p+1)*np.pi/4);o[:,1]+=x*np.sin((p+1)*np.pi/4)
    return o*e[:,None]*.05
_c={}
KEY=0
def stab(ci,gate,fc):
    k=(ci,gate,fc,KEY)
    if k not in _c:_c[k]=flt(flt(supersaw([m+KEY for m in CH[ci]],gate+.35,gate),'low',fc),'high',190)
    return _c[k]
STAB=[(0,2.2),(3,1.6),(6,2.6),(10,1.6),(12,1.2),(14,1.6)]
def chords(b,fc,g=1,pat=STAB):
    for s,l in pat:put('chords',at(b,s),stab(b%4,l*S16,fc),g,0,.18)
def pad(b,bars,fc0,fc1,g=1,ci=None):
    d=bars*BAR+1.2;x=np.zeros((int(d*SR),2))
    for k in range(bars):
        y=supersaw([m+KEY for m in CH[(b+k)%4 if ci is None else ci]],BAR+1.2,BAR,.25,2,.9,.45);i=int(k*BAR*SR);n=min(len(y),len(x)-i);x[i:i+n]+=y[:n]
    put('pad',at(b),flt(sweep(x,fc0,fc1),'high',150),g,0,.3)
@lru_cache(None)
def bassn(m,l,br=1):
    d=l+.08;n=int(d*SR);x=saw(hz(m),d)[:n];sub=np.sin(2*np.pi*hz(m)*tt(d)[:n]);e=adsr(n,.004,.16,.55,.03,l)
    y=flt(x,'low',420+700*br)*.55+flt(x,'band',[500,1900])*.22*br*np.exp(-tt(d)[:n]*14)+sub*.6
    return np.tanh(y*1.5)*e*.5
BP=[(0,2,0),(3,1.5,0),(6,1.5,12),(8,1.5,0),(10,1,12),(11,1.6,0),(14,1.6,12)]
def bass(b,br=1,g=1):
    for s,l,o in BP:
        m=RT[b%4]+o+KEY
        if s==14 and b%4==3:m=43+KEY
        put('bass',at(b,s),bassn(m,l*S16,br),g)
@lru_cache(None)
def pluck(m,d=.5,br=1):
    t=tt(d);f=hz(m);return (np.sin(2*np.pi*f*t+1.7*br*np.exp(-t*20)*np.sin(2*np.pi*f*2*t))+.25*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*24))*np.exp(-t*8.5)*np.minimum(t/.002,1)*.3
def arp(b,g=1,oc=12,br=1,dens=16):
    c=CH[b%4];sq=[0,2,4,1,3,2,4,3]
    for s in range(0,16,16//dens):
        m=KEY+c[sq[s%8]]+oc+(12 if s%16 in(7,13) else 0);v=[1,.55,.75,.6][s%4]
        for k,(dl,gg) in enumerate(((0,1),(3*S16,.34),(6*S16,.15))):put('arp',at(b,s)+dl,pluck(m,.45,br),g*v*gg,(-1)**(k+s)*(.3+.25*k),.14)
@lru_cache(None)
def vox(m,l,m0=None):  # formant "vocal chop"
    d=l+.12;t=tt(d);n=len(t);f=hz(m)*np.ones(n)
    if m0:f=hz(m0)*(hz(m)/hz(m0))**np.minimum(t/.045,1)
    f=f*(1+.005*np.sin(2*np.pi*5.6*t)*np.minimum(t/.2,1));p=2*np.pi*np.cumsum(f)/SR
    x=sum(np.sin(k*p)/k for k in range(1,26));y=np.zeros(n)
    for fc,bw,gg in((760,150,1),(1220,190,.75),(2700,380,.4),(3600,500,.18)):y+=flt(x,'band',[fc-bw,fc+bw])*gg
    return (y*.7+.22*np.sin(p))*adsr(n,.009,.2,.7,.04,l)*.55
HOOK=[[(0,76,2.6),(3,79,2.4),(6,81,1.7),(8,79,2.4),(11,76,2.4),(14,74,1.8)],[(0,74,2.6),(3,76,2.4),(6,79,1.7),(8,76,2.4),(11,74,2.4),(14,71,1.8)],
      [(0,71,2.6),(3,74,2.4),(6,76,1.7),(8,79,2.4),(11,81,2.4),(14,83,1.8)],[(0,84,2.8),(3,83,2.4),(6,81,1.7),(8,79,2.6),(11,76,3.6)]]
def hook(b,g=1,oc=0):
    pm=None
    for s,m,l in HOOK[b%4]:
        x=vox(m+oc-12+KEY,l*S16,pm and pm+oc-12+KEY);pm=m
        for dl,gg,pn in((0,1,0),(3*S16,.26,-.6),(6*S16,.13,.6)):put('lead',at(b,s)+dl,x,g*gg,pn,.22)
# ---------- fx
def impact(tm,g=1):
    t=tt(2.6);put('fx',tm,np.sin(2*np.pi*(34*t+26/5*(1-np.exp(-5*t))))*np.exp(-t*2.1)*.8,g)
    put('fx',tm,flt(noise(2.6),'high',1400)*np.exp(-t*2.4)*.2,g,0,.45)
def riser(t1,d,g=1):
    x=np.stack([noise(d),noise(d)],1);e=(tt(d)/d)**2.2;put('fx',t1-d,sweep(x,300,11000,'low',1,.5)*e[:len(x),None]*.24,g,0,.2)
    t=tt(d);f=220*2**(2*(t/d)**1.4);put('fx',t1-d,np.sin(2*np.pi*np.cumsum(f)/SR)*e*.09,g,0,.3)
def whoosh(tc,g=1,d=1.1):  # peaks at tc, where the camera moves fastest
    x=np.stack([noise(d*1.5),noise(d*1.5)],1);t=tt(d*1.5);e=np.where(t<d,(t/d)**3,np.exp(-(t-d)*9));x=flt(x,'band',[350,5200]);p=np.clip(t/d-.5,-.5,.5)
    x[:,0]*=e*(.7-p);x[:,1]*=e*(.7+p);put('fx',tc-d,x*.3,g,0,.25)
def click(tm,g=1):
    t=tt(.03);put('fx',tm,flt(noise(.03),'band',[1800,7000])*np.exp(-t*240)*.9+np.sin(2*np.pi*rng.uniform(300,420)*t)*np.exp(-t*160)*.3,g,rng.uniform(-.25,.25),.1)
def bell(tm,m,g=1,pan=0):
    t=tt(2.4);f=hz(m);put('fx',tm,(np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+.5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*4)+.25*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*8))*.16,g,pan,.5)
# ---------- arrangement (all bars below are film bars; the flight starts at bar 8)
SEND=3.0;THINK=3.5;REPLY=4.5;CARD=6.0;CLICK=7.0;ENTER=8
import json;keys=json.load(open('src/typing.json'))
for k in keys:click(k*BAR,rng.uniform(.4,.65))
click(SEND*BAR,1.2);pad(0,8,240,900,.75)
for b in range(0,8):arp(b,.12+.03*b,0,.35,8 if b<4 else 16)
for s,m in((0,72),(1,79)):bell(at(3,s),m,.35,.2)                 # sent
for k in range(8):bell(THINK*BAR+k*BEAT/2,[84,88,91,88,86,91,95,91][k],.13,.5*(-1)**k)   # thinking shimmer
for s,m in((0,76),(1,83),(2,88)):bell(at(6,s),m,.5,-.2+.2*s)      # video handed over
click(CLICK*BAR,1.6)
for b in(6,7):groove(b,claps=b>6);bass(b,.8);chords(b,3600);hook(b,.6)    # heard through the thumbnail, see mix.py
riser(at(8),1*BAR,1.5);whoosh(at(8)-.05,1.6,1.5)
def drop(b0,b1,fc,hk=0,ar=0,br=1,cg=1):
    for b in range(b0,b1):
        groove(b);bass(b,br);chords(b,fc,cg)
        if hk:hook(b,hk)
        if ar:arp(b,ar)
        if b%4==3 and b!=23:fill(b,12)
impact(at(8),1.25);drop(8,12,4800,hk=.75,ar=.4)
impact(at(12),.8);drop(12,16,3400,ar=.5)
impact(at(16),.8);drop(16,20,4600,hk=.5,ar=.5)
impact(at(20),.8);drop(20,23,2600,ar=.75,cg=.8,br=.6);groove(23,False);bass(23,.5);chords(23,1500,.7);arp(23,.6)
def choir(b,ms,bars,g=1,a=.7):
    d=bars*BAR+1.4;x=supersaw(ms,d,bars*BAR,a,2,.95,.6)
    y=sum(flt(x,'band',[f-w,f+w])*gg for f,w,gg in((640,170,1),(1080,210,.8),(2650,420,.35)))+flt(x,'low',330)*.5
    put('pad',at(b),y,g,0,.8)
# 24-26 the dark. everything the boss is made of is already here, quietly, and only ever grows
impact(at(24),.8);pad(24,2,300,900,.9)
for q in range(7):put('fx',at(24,q*4),flt(noise(.03),'band',[2500,6000])*np.exp(-tt(.03)*200),.4,.4*(-1)**q,.4)
arp(24,.3,0,.4,8);riser(at(26),1.85*BAR,.55)
for q,g in((4,.16),(8,.2),(12,.24),(16,.28),(20,.32),(24,.36),(26,.3),(28,.4),(30,.34)):put('kick',at(24,q),kick,g,0,.5)      # a heartbeat that quickens
# 26-34 THE HIGHER BEING. music stays under the voice, answers it between lines
choir(24,[41,53,60,65],4,.75,4.4);choir(28,[43,55,62,67,71],2,.85,.6)
choir(30,[45,57,64,69,72,76],2,1.35,.03);choir(32,[41,53,60,65,69,77],1.95,1.2,.3)
t=tt(10*BAR);f=np.where(t<6*BAR,43.65,np.where(t<8*BAR,55,43.65));put('bass',at(24),np.tanh(1.6*np.sin(2*np.pi*np.cumsum(f)/SR))*np.minimum(t/5.2,1)**1.3*.4,1)
for k in range(-16,56):
    if 14<=k<16:continue
    bell(at(26)+k*BEAT/2,[84,91,88,96,93,100,95,98][k%8],.035+.0012*max(k,-12),.7*(-1)**k)
for b,g in((26,.55),(28,.45),(30,1.5),(32,.8)):impact(at(b),g)
for b in range(26,34):
    if b not in(26,28,30,32):put('kick',at(b),kick,.35,0,.5)
riser(at(30),1.2*BAR,.8);bell(at(30),79,1.2);bell(at(30),91,.9)
# 34-36 charging, two bars
impact(at(34),1.3);pad(34,2,700,9500,1.1);choir(34,[48,60,64,67,76],1,1.2,.05);choir(35,[50,62,66,69,78],.9,1.4,.05)
d=1.9*BAR;t=tt(d);f=43.65*2**(1.6*(t/d)**1.7);ph=2*np.pi*np.cumsum(f)/SR
trem=.55+.45*np.sin(2*np.pi*np.cumsum(5+22*(t/d)**2)/SR)
put('bass',at(34),np.tanh(2.5*(np.sin(ph)+.5*np.sin(2*ph)+.3*np.sin(3*ph)))*trem*(.3+.45*t/d),1)
for q in range(7):put('kick',at(34)+q*BEAT,kick,.62+.03*q)
for x in range(0,16,2):put('drums',at(34,x),snare,.24+.012*x,.25*(-1)**x,.18)
for k in range(28):put('drums',at(35)+k*S16*.5,snare,.24+.016*k,.3*(-1)**k,.15)
riser(at(36)-S16*2,1.85*BAR,1.7)
# 36-40 RUSH
impact(at(36),1.35)
for b in range(36,40):
    groove(b);bass(b,1.15);chords(b,6400,1.05);hook(b,.9);arp(b,.7)
    for x in range(1,16,2):put('drums',at(b,x),hat(.03),.16,.4*(-1)**x)
fill(39,8);riser(at(40),1.5*BAR,.8)
# 40-44 out of usage (everything audible here lives in 'dry')
def dry(tm,x,g=1,pan=0):put('dry',tm,x,g,pan)
t=tt(.32)
for dl,fz in((0,196),(.17,146.8)):dry(at(40,5)+dl,np.tanh(2*np.sin(2*np.pi*fz*t))*np.exp(-t*11)*.3,1)
def cricket(tm,g=1,pan=.4):
    for k in range(3):
        t=tt(.045);dry(tm+k*.062,np.sin(2*np.pi*4350*t+.6*np.sin(2*np.pi*70*t))*np.sin(np.pi*t/.045)**2*.12,g,pan)
for x,p in((12,.5),(16+4,-.5),(16+12,.5)):cricket(at(40,x),1,p);cricket(at(40,x)+.34,.8,p)
t=tt(.25);dry(at(41,8),np.sin(2*np.pi*(880*t-900*t*t))*np.exp(-t*14)*.16,1,.1)   # one lonely blip
for x,m in((0,79),(1,84),(2,88),(3,91),(4,96)):
    t=tt(1.6);f=hz(m);dry(at(42,2+x),(np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*5))*np.exp(-t*3)*.11,1,.15*x-.3)
def tick(tm,g=1):
    t=tt(.03);dry(tm,flt(noise(.03),'band',[1800,7000])*np.exp(-t*240)*.9+np.sin(2*np.pi*360*t)*np.exp(-t*160)*.35,g)
tick(at(43),1.3)
for k in range(8):tick(at(43,4+k*1.0),.75)
tick(at(43,13.5),1.5)
KEY=2
riser(at(44),.95*BAR,1.5)
for k in range(16):put('drums',at(43,8)+k*S16*.5,snare,.12+.03*k,.3*(-1)**k,.15)
# 44-48 BURN, up a whole tone
impact(at(44),1.45)
for b in range(44,48):
    groove(b);bass(b,1.2);chords(b,7200,1.1);hook(b,1.0);arp(b,.7);choir(b,[m+KEY for m in CH[b%4]],1,.55,.02)
    for x in range(1,16,2):put('drums',at(b,x),hat(.03),.16,.4*(-1)**x)
    if b in(45,47):fill(b,12)
impact(at(46),1.0)
impact(at(48),.8);drop(48,52,3900,ar=.7,cg=.9)
# 52-56 the aura, as in The Ride. Half a bar of held breath, then it lands on beat 3 and the hook comes back
def drip(f):
    t=tt(.09);return np.sin(2*np.pi*np.cumsum(f*(1+1.1*t/.09))/SR)*np.exp(-t*38)*np.minimum(t/.003,1)
def splash(tm,g=1):
    t=tt(1.1);x=np.stack([noise(1.1),noise(1.1)],1);e=np.minimum(t/.012,1)*np.exp(-t*5.2);put('fx',tm,sweep(x,6500,900,'low',.7,.4)*e[:len(x),None]*.34,g,0,.35)
    for k in range(9):put('fx',tm+.10+.055*k+rng.uniform(0,.03),drip(rng.uniform(700,1700)),g*.16*np.exp(-k*.16),rng.uniform(-.7,.7),.3)
riser(at(52,8),.9*BAR,1.1);whoosh(at(52,8)-.30,1.5);impact(at(52),.45);pad(52,1,900,7000,.6);arp(52,.55)
for k in range(8):put('drums',at(52)+k*S16,snare,.10+.022*k,.3*(-1)**k,.15)
impact(at(52,8),1.4);splash(at(52,8)+.01,1.6)
for x,m in((0,84),(1,88),(2,91),(3,96)):bell(at(52,8+x),m+KEY,.8,.3*(-1)**x)
for q in(8,12):put('kick',at(52,q),kick,.9)
put('drums',at(52,12),snare,.5,0,.2);bass(53,.8,.9);bass(54,.9);bass(55,.9)
for b in(53,54,55):groove(b);chords(b,[0,3800,4600,5400][b-52],.9);arp(b,.7);hook(b,.65 if b<54 else .8);pad(b,1,2000,2800,.45)
for x,m,p in((0,91,-.3),(6,88,.3)):bell(at(54,x),m+KEY,.45,p)
fill(55,8)
riser(at(56),2*BAR,.9)
impact(at(56),1.2);drop(56,60,6200,hk=.9,ar=.55)
impact(at(60),1.25);put('chords',at(60),flt(supersaw([m+KEY for m in(41,53,60,64,67,72,76)],3.4,1.1,.004,1.4,.5,.7),'low',5200),1.7,0,.5)
for x,m in((0,84),(2,88),(4,91),(6,96)):bell(at(60,x),m+KEY,.7,.3*(-1)**x)
for b in(12,16,20,24,48,56):whoosh(at(b)-.28,.9)
for k,v in B.items():np.save(f'out/stem_{k}.npy',v.astype(np.float32))
