"""Mixes the stems from music.py. Seconds, not minutes."""
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;BPM=125;BEAT=60/BPM;BAR=4*BEAT;S16=BEAT/4;BARS=60;TAIL=3.0
N=int((BARS*BAR+TAIL)*SR);rng=np.random.default_rng(7)
B={k:np.load(f'out/stem_{k}.npy').astype(np.float64) for k in('kick','drums','bass','chords','pad','arp','lead','fx','verb','dry')}
def at(bar,step=0):return bar*BAR+step*S16
def tt(d):return np.arange(int(d*SR))/SR
def noise(d):return rng.standard_normal(int(d*SR))
def flt(x,kind,f,o=2):return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x,axis=0)
# ---------- mix
sc=np.ones(N+SR*6);d=tt(.36);duck=1-.78*np.exp(-(d/.13)**2)
for b in range(BARS):
    if b<6 or 24<=b<34 or 40<=b<44:continue
    for q in range(4):
        if b==35 and q==3:continue
        i=int(at(b,q*4)*SR);sc[i:i+len(duck)]=np.minimum(sc[i:i+len(duck)],duck)
ir_t=tt(2.6);ir=np.stack([noise(2.6),noise(2.6)],1)*np.exp(-ir_t*2.7)[:,None]*np.minimum(ir_t/.012,1)[:,None];ir=flt(flt(ir,'low',6500),'high',280);ir/=np.sqrt((ir**2).sum(0))
wet=np.stack(list(ThreadPoolExecutor(2).map(lambda c:fftconvolve(B['verb'][:,c],ir[:,c])[:len(sc)],(0,1))),1)
G={'kick':.62,'drums':1.25,'bass':.8,'chords':2.5,'pad':1.7,'arp':1.45,'lead':1.75,'fx':.75}
mix=np.zeros_like(wet)
for k,g in G.items():
    x=B[k]*g
    if k in('bass','chords','pad','arp'):x=x*sc[:,None]
    if k=='lead':x=x*(.45+.55*sc[:,None])
    print(k,'rms',round(20*np.log10(np.sqrt((x[:N]**2).mean())+1e-9),1));mix+=x
# bars 6-8 play 'inside the thumbnail': muffled and small, opening up as the camera is pulled in
from scipy.signal import stft,istft
def tvlp(x,fcs):
    y=np.zeros_like(x)
    for c in(0,1):
        f,t,Z=stft(x[:,c],SR,nperseg=1024,noverlap=768);fc=fcs(t/t[-1]);_,o=istft(Z/np.sqrt(1+((f[:,None]+1)/fc[None])**8),SR,nperseg=1024,noverlap=768);n=min(len(o),len(y));y[:n,c]=o[:n]
    return y
a,b=int(at(6)*SR),int(at(8)*SR);seg=sum(B[k][a:b]*G[k]*(sc[a:b,None] if k in('bass','chords') else 1) for k in('kick','drums','bass','chords','lead'))
u=np.linspace(0,1,b-a)[:,None];new=tvlp(seg,lambda u:np.where(u<.5,420,420*(20**np.clip((u-.5)/.47,0,1))))*(.42+.5*np.clip((u-.5)*2,0,1)**2)
new[u[:,0]>.965]*=np.linspace(1,0,(u[:,0]>.965).sum())[:,None]**.5
mix[a:b]+=new-seg
wet[a:b]*=np.where(u<.5,.35,.35+.65*(u-.5)*2)
mix+=wet*(.5+.5*sc[:,None])*.75;mix=mix[:N]
def fade(i,n,out):
    mix[i:i+n]*=np.linspace(1,0,n)[:,None] if out else np.linspace(0,1,n)[:,None]
e=int(at(26)*SR);n=int(1.6*SR);sw=mix[e:e+n][::-1]*(np.linspace(0,1,n)**2.2)[:,None];mix[e-n:e]+=sw*.45       # the arrival, reversed under the last bar: it leans into its own hit
a=int(at(40)*SR);L=int(.62*SR);u=np.arange(L)/L;pos=a-int(.12*SR)+np.cumsum((1-u)**1.4)            # the tape stops
src=mix.copy();i0=pos.astype(int);fr=(pos-i0)[:,None];mix[a:a+L]=(src[i0]*(1-fr)+src[i0+1]*fr)*np.minimum(1,(1-u)*4)[:,None]
g=np.zeros(int((at(44)-at(40))*SR)-L);c=int((at(43,2)-at(40))*SR)-L;g[c:]=np.linspace(0,1,len(g)-c)**1.3;mix[a+L:a+L+len(g)]*=g[:,None]
low=flt(mix,'low',120);mix=mix-low+low.mean(1,keepdims=True)              # mono low end
mix=flt(mix,'high',28);mix/=np.percentile(np.abs(mix),99.7);mix=np.tanh(mix*1.05)
V=np.load('out/stem_voice.npy')[:N].astype(float);W=np.load('out/stem_whisper.npy')[:N].astype(float)
e=np.sqrt(np.maximum(flt((V**2).mean(1),'low',3),0));mix*=(1-.72*np.clip(e/.15,0,1))[:,None]      # everything bows when it speaks
tb=np.arange(N)/SR/BAR;ease=lambda a,b:(lambda u:u*u*(3-2*u))(np.clip((tb-a)/(b-a),0,1))
vb=np.abs(flt(V.mean(1),'band',[700,5500]));vb=np.maximum(flt(vb,'low',2.5),0);vb=np.roll(vb,-int(.09*SR));vb=np.clip(vb/(.30*np.percentile(vb[int(at(27)*SR):int(at(35)*SR)],90)),0,1)
pres=flt(mix,'band',[700,5500]);mix-=pres*(np.maximum(.80*vb,.90*ease(33.9,33.97)*(1-ease(34.7,34.95))))[:,None]                                      # carve speech frequencies only; sub and impacts stay
lift=1+.45*ease(33.0,33.05)*(1-ease(33.8,33.95))+1.0*ease(33.9,33.98)*(1-ease(34.95,35.4));V=V*lift[:,None]       # last line: over the impact, not under it
mix*=(1-.35*ease(33.93,34.0)*(1-ease(34.6,35.0)))[:,None]
mix=np.tanh(mix)+V*.95+B['dry'][:N]*1.1+W*.8                                  # the voice never shares a saturator with the sub
from scipy.ndimage import maximum_filter1d,uniform_filter1d
pk=maximum_filter1d(np.abs(mix).max(1),int(.012*SR));gr=np.minimum(1,.98/np.maximum(pk,1e-9));mix*=uniform_filter1d(gr,int(.010*SR))[:,None]   # transparent look-ahead limiter
f=int(1.6*SR);mix[-f:]*=np.cos(np.linspace(0,np.pi/2,f))[:,None]**1.5
wavfile.write('out/score_raw.wav',SR,(mix/np.abs(mix).max()*.95*32767).astype(np.int16))
sec=[np.sqrt((mix[int(at(b)*SR):int(at(b+4)*SR)]**2).mean()) for b in range(0,60,4)];print('section dB',[round(20*np.log10(x),1) for x in sec],'dur',N/SR)
