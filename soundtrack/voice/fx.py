"""The Higher Being. One uncut take -> giant voice, one continuous space. Writes the stem, the envelope and the subtitle cues."""
import numpy as np,soundfile as sf,json,librosa
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfilt,sosfiltfilt,fftconvolve
SR=48000;BAR=1.92;N=int((60*BAR+3)*SR)+SR*6;rng=np.random.default_rng(3);T0=26*BAR
flt=lambda x,k,f,o=2:sosfilt(butter(o,np.array(f)/(SR/2),k,output='sos'),x,axis=0);smooth=lambda x,f:np.maximum(sosfiltfilt(butter(2,f/(SR/2),output='sos'),x),0)
RATE,STR=.78,1.0;K=STR/RATE
x,sr=sf.read('voice/take_final.wav');J=json.load(open('voice/take_final.json'));W=json.load(open('voice/take_mix1.json'));t={i:(a[1],a[2]) for i,a in enumerate(W)};nm=[a[0].lower().strip('.,!') for a in W]
ix=lambda w,k=0:[i for i,n in enumerate(nm) if n==w][k]
x=np.concatenate([x,np.zeros(int(.4*sr))]);x=librosa.resample(x,orig_sr=sr,target_sr=int(SR/RATE),res_type='soxr_hq');x/=np.abs(x).max()
T0b,T1b=int(.10*K*SR),int(.62*K*SR);hh=flt(x,'high',1500);eh=np.sqrt(smooth(hh**2,60));c=T0b+int(np.argmax(eh[T0b:T1b]));ref=np.abs(x[T0b:c-int(.05*SR)]).max();w=int(.055*SR);pkT=np.abs(x[c-w:c+w]).max();g=min(1,.42*ref/pkT)
print('T at',round(c/SR,2),'was',round(pkT/ref,2),'of the vowel');x[c-w:c+w]*=1-(1-g)*np.hanning(2*w)                          # a clear T, not a click
env=np.sqrt(smooth(x**2,14))
# true gaps between words, measured on the raw take (voice/sil.py). never a quiet consonant inside one
GAPS=J['gaps']   # after: mortal | build | power | reset | Christmas | use it
C=[int(g*K*SR) for g in GAPS];tw=ix('twice');orr=ix('or')
O=J['on'];ON={ix('mortal'):O['mortal'],ix('i'):O['i'],ix('so')-1:O['andso'],tw:O['twice'],ix('one')-1:O['andone'],ix('dies')-2:O['butit'],ix('use'):O['use'],orr:O['lose']}   # onsets measured on the waveform; whisper's drift across pauses
st=lambda i:ON.get(i,t[i][0])*K
need=15.36-7.68-(st(orr)-st(tw));print('natural twice->or',round(st(orr)-st(tw),2),'to add',round(need,2),'breath levels',[round(float(env[c]),4) for c in C])
add=[.30,.35,need*.24,need*.20,need*.32,need*.24]
out=[];p=0
for c,a in zip(C,add):
    f=int(.02*SR);s=x[p:c].copy();s[-f:]*=np.linspace(1,0,f)**.5;out+=[s,np.zeros(int(a*SR))];p=c
    x[p:p+f]*=np.linspace(0,1,f)**.5
out.append(x[p:]);x=np.concatenate(out)
def at(i):                                       # final onset of word i in seconds from speech start
    s=st(i);return s+sum(a for c,a in zip(C,add) if c/SR<s)
start=7.66-at(tw);print('speech starts',round(start,2),'s after bar 26; length',round(len(x)/SR,2),'or at',round(start+at(orr),2),'(want 15.36)')
with ThreadPoolExecutor(2) as ex:lo,th=ex.map(lambda n:librosa.effects.pitch_shift(x,sr=SR,n_steps=n,n_fft=4096),(-12,-5))
env=np.sqrt(smooth(x**2,9));sub=np.sin(2*np.pi*41*np.arange(len(x))/SR)*env
b=x+flt(lo,'low',900)*.8+flt(th,'low',1800)*.28;body=np.tanh(b*1.3)*.75+flt(x,'high',1800)*.8+sub*.8
body*=1+.35*np.clip((np.arange(len(x))/SR-at(tw)+.05)/.1,0,1)*np.exp(-np.maximum(np.arange(len(x))/SR-at(tw),0)/1.4)+.4*np.clip((np.arange(len(x))/SR-at(orr))/.2,0,1)
def ir(d,dec,lp,hp=120):
    q=np.arange(int(d*SR))/SR;y=rng.standard_normal((len(q),2))*np.exp(-q*dec)[:,None]*np.minimum(q/.03,1)[:,None];y=flt(flt(y,'low',lp),'high',hp);return y/np.sqrt((y**2).sum(0))
H=ir(5.5,1.1,3200);cv=lambda y,h:np.stack(list(ThreadPoolExecutor(2).map(lambda c:fftconvolve(y,h[:,c]),(0,1))),1)
def space(y,wet,echo):
    n=len(y)+len(H)-1;e=np.zeros(n);e[:len(y)]=np.sqrt(smooth(y**2,2.2));dk=1/(1+3.2*e/max(e.max(),1e-9))     # gentle, continuous ducking: no gates
    z=np.zeros((n,2));z+=cv(y,H)*wet;s=flt(y,'band',[250,2400])
    for k in range(1,7):
        d=int(k*.36*SR);m=min(len(s),n-d);pn=.5+.4*(-1)**k;z[d:d+m,0]+=s[:m]*pn*echo*.62**k;z[d:d+m,1]+=s[:m]*(1-pn)*echo*.62**k
    z*=dk[:,None];q=int(.011*SR);w=flt(y,'high',300)*.18;z[:len(y),0]+=y*.8+np.roll(w,q);z[:len(y),1]+=y*.8+np.roll(w,-q);return z
def put(B,tm,y,g=1):i=int(tm*SR);B[i:i+len(y)]+=y*g
V=np.zeros((N,2));put(V,T0+start,space(body,.42,.55))
f=int(.5*SR);rv=cv(body[:f][::-1],H)[::-1];m=int(1.6*SR);put(V,T0+start-1.49,rv[-m-f:-f]*(np.linspace(0,1,m)**1.6*np.clip((m-np.arange(m))/(.12*SR),0,1))[:,None],.38)     # the space inhales before the first word
Wh=np.zeros((N,2));a=int((at(ix('use'))-.08)*SR);tail=body[a:].copy();tail[:960]*=np.linspace(0,1,960);put(Wh,42.12*BAR,space(flt(tail,'band',[320,2400]),1.1,.6))
pk=np.abs(V).max();LEVEL=.62;np.save('out/stem_voice.npy',(V/pk*LEVEL).astype(np.float32));np.save('out/stem_whisper.npy',(Wh/np.abs(Wh).max()*.42).astype(np.float32))
d=np.zeros(N);i=int((T0+start)*SR);d[i:i+len(x)]=np.abs(x);d=d[:len(d)//1600*1600].reshape(-1,1600).max(1);d=np.convolve(d,[.1,.2,.4,.2,.1],'same');json.dump([round(float(v),3) for v in d],open('src/voice_env.json','w'))
B=lambda w,k=0:round(26+(start+at(ix(w,k)))/BAR,3);cues=dict(mortal=B('mortal'),watched=B('i'),grant=round(26+(start+at(ix('so')-1))/BAR,3),twice=B('twice'),reset=round(26+(start+at(ix('one')-1))/BAR,3),dies=round(26+(start+at(ix('dies')-2))/BAR,3),use=B('use'),lose=34.0);json.dump(cues,open('src/voice_cues.json','w'));print(cues)
sf.write('out/voice_solo.wav',(V/pk*.9)[int(T0*SR):int((T0+21)*SR)],SR)
