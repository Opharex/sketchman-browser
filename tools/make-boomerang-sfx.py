"""Synthesise the boomerang sounds (numpy only). Mono 16-bit 44.1 kHz."""
import numpy as np,wave
from pathlib import Path
SR=44100;OUT=Path(__file__).resolve().parents[1]/'dist/assets/Sounds/Sfx';rng=np.random.default_rng(21)
def T(d):return np.arange(int(SR*d))/SR
def svf(x,f,q,mode='bp'):
    """state-variable filter with a moving cutoff"""
    f=np.broadcast_to(f,x.shape);lo=bd=0.;o=np.empty_like(x);k=1/q
    g=np.tan(np.pi*np.clip(f,20,SR*.45)/SR);a=1/(1+g*(g+k))
    for i in range(len(x)):
        v3=x[i]-lo;v1=a[i]*bd+g[i]*a[i]*v3;v2=lo+g[i]*v1;bd=2*v1-bd;lo=2*v2-lo
        o[i]=v1*k if mode=='bp' else v2 if mode=='lp' else x[i]-k*v1-v2
    return o
def env(t,a,d,p=1.):return np.clip(t/a,0,1)**p*np.exp(-np.clip(t-a,0,9)/d)
def save(n,x,peak):
    x=x-x.mean();f=int(.004*SR);x[-f:]*=np.linspace(1,0,f);x[:32]*=np.linspace(0,1,32)
    x=np.tanh(x/np.abs(x).max()*1.25)/np.tanh(1.25)*peak
    with wave.open(str(OUT/n),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
    print(n,round(len(x)/SR,2),'s')
def modes(t,fs,ds,am):return sum(a*np.sin(2*np.pi*f*t*(1+.012*np.exp(-t/.01)))*np.exp(-t/d) for f,d,a in zip(fs,ds,am))
def throw():
    t=T(.34);n=rng.standard_normal(len(t))
    arm=svf(n,500+2600*np.exp(-((t-.075)/.045)**2),1.6)*np.exp(-((t-.075)/.040)**2)       # arm whip
    wup=np.zeros_like(t)
    for i,c in enumerate((.135,.195,.255,.31)):wup+=np.exp(-((t-c)/.014)**2)*(.62-.13*i)  # first turns leaving the hand
    blade=svf(n,np.linspace(1500,900,len(t)),3.2)*wup
    grunt=np.sin(2*np.pi*(150*t+30*np.exp(-t/.03)))*env(t,.01,.035)*.25
    return arm*1.3+blade*1.1+svf(n,3800,1.2)*np.exp(-((t-.08)/.028)**2)*.35+grunt
def spin():
    t=T(.105);n=rng.standard_normal(len(t));e=np.exp(-((t-.042)/.018)**2)                 # one blade pass
    return svf(n,650+900*np.exp(-((t-.042)/.03)**2),2.8)*e+.35*np.sin(2*np.pi*175*t)*e
def hit():
    t=T(.20);n=rng.standard_normal(len(t))
    return modes(t,(410,985,1630,2480),(.045,.03,.018,.01),(1,.75,.45,.3))+svf(n,2600,1)*np.exp(-t/.004)*.9+np.sin(2*np.pi*(95*t+2.2*(1-np.exp(-t/.02))))*np.exp(-t/.045)*.8
def catch():
    t=T(.26);n=rng.standard_normal(len(t));o=np.zeros_like(t)
    o+=svf(n,1500,.9)*np.exp(-t/.009)*1.2+svf(n,700,1.2)*np.exp(-t/.022)*.9                # palm slap
    u=np.clip(t-.012,0,9)*(t>.012);o+=modes(u,(620,1290,2050),(.05,.028,.014),(.8,.5,.25))*(t>.012)
    o+=np.sin(2*np.pi*(120*t+1.6*(1-np.exp(-t/.018))))*np.exp(-t/.05)*.8
    u=np.clip(t-.055,0,9);o+=svf(n,900,2.5)*np.exp(-((t-.085)/.02)**2)*.35                 # settles into the grip
    return o
save('S_0050_BoomerangThrow.wav',throw(),.58);save('S_0051_BoomerangSpin.wav',spin(),.55)
save('S_0052_BoomerangHit.wav',hit(),.54);save('S_0053_BoomerangCatch.wav',catch(),.50)
