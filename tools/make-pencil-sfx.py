"""Synthesise the Giant Pencil and Shockwave overheat sounds (numpy + scipy). Mono 16-bit 44.1 kHz."""
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;OUT=Path(__file__).resolve().parents[1]/'dist/assets/Sounds/Sfx';rng=np.random.default_rng(70)
def T(d):return np.arange(int(SR*d))/SR
def band(x,lo,hi,o=2):return sosfilt(butter(o,(lo,hi),'bandpass',fs=SR,output='sos'),x)
def white(t):return rng.standard_normal(len(t))
def save(n,x,peak):
    x=x-x.mean();f=int(.012*SR);x[-f:]*=np.linspace(1,0,f);x[:32]*=np.linspace(0,1,32)
    x=np.tanh(x/np.abs(x).max()*1.3)/np.tanh(1.3)*peak
    with wave.open(str(OUT/n),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
    print(n,round(len(x)/SR,2),'s')
def tone(t,at,f,decay,p=(1,.4,.2)):
    u=np.clip(t-at,0,9);return (t>=at)*sum(a*np.sin(2*np.pi*f*(k+1)*u) for k,a in enumerate(p))*np.exp(-u/decay)*np.clip(u/.002,0,1)
def stroke(t,at,d,lo,hi):
    u=np.clip(t-at,0,9);e=(t>=at)*np.sin(np.pi*np.clip(u/d,0,1))**.7;return band(white(t),lo,hi)*e*(1+.4*np.sign(np.sin(2*np.pi*190*t)))
def swing():
    """a long piece of wood through air: low whoosh with a rising then falling edge"""
    t=T(.34);e=np.sin(np.pi*np.clip(t/.27,0,1))**2.2;x=band(white(t),160,620)*e*1.6+band(white(t),600,2600)*e**1.6*1.1
    return x*(1+.35*np.sin(2*np.pi*(26+40*t)*t))+stroke(t,.02,.18,3000,8000)*.22
def hit():
    """hollow wooden thwack, then a fast scribble as the thing turns to ink"""
    t=T(.42);x=band(white(t),700,4200)*np.exp(-t/.007)*1.7+tone(t,0,205,.05,(1,.6,.5))*1.5+tone(t,0,642,.03,(.8,.3))+np.sin(2*np.pi*(95*t+2.2*(1-np.exp(-t/.014))))*np.exp(-t/.06)*1.3
    for i in range(4):x+=stroke(t,.07+i*.062,.07,1700+i*350,6200)*(.62-.09*i)
    return x
def launch():
    t=T(.32);f=420+1500*np.clip(t/.24,0,1)**1.6;return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.13)*.38*np.clip(t/.01,0,1)+stroke(t,0,.26,1500,7500)*1.0
def pop():
    """ink bursting: soft boom, wet splat, paper flutter"""
    t=T(.55);x=np.sin(2*np.pi*(62*t+3.4*(1-np.exp(-t/.02))))*np.exp(-t/.10)*1.5+band(white(t),240,1500)*np.exp(-t/.055)*1.5+band(white(t),1500,6500)*np.exp(-t/.022)
    for _ in range(9):
        at=rng.uniform(.05,.3);u=np.clip(t-at,0,9);f=rng.uniform(420,1100);x+=(t>=at)*np.sin(2*np.pi*(f*u-900*u*u))*np.exp(-u/.018)*rng.uniform(.12,.34)
    return x
def overheat():
    """power dropping out, steam escaping"""
    t=T(.85);f=60+520*np.exp(-t/.16);p=2*np.pi*np.cumsum(f)/SR
    return (np.sin(p)+.5*np.sign(np.sin(p*1.01))*.6)*np.exp(-t/.2)*.9+band(white(t),2400,9000)*np.clip(t/.05,0,1)*np.exp(-np.clip(t-.12,0,9)/.2)*.75+tone(t,.0,155,.05)
def charged():
    t=T(.42);return tone(t,0,660,.05)+tone(t,.075,880,.06)+tone(t,.15,1320,.13,(1,.3,.12))+band(white(t),3000,9000)*np.exp(-((t-.16)/.03)**2)*.2
save('S_0070_PencilSwing.wav',swing(),.5);save('S_0071_PencilHit.wav',hit(),.62);save('S_0072_InkLaunch.wav',launch(),.42);save('S_0073_InkBurst.wav',pop(),.62);save('S_0074_Overheat.wav',overheat(),.5);save('S_0075_Recharged.wav',charged(),.42)
