"""Synthesise the sounds for The Eraser mode (numpy + scipy). Mono 16-bit 44.1 kHz."""
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;OUT=Path(__file__).resolve().parents[1]/'dist/assets/Sounds/Sfx';rng=np.random.default_rng(66)
def T(d):return np.arange(int(SR*d))/SR
def band(x,lo,hi,o=2):return sosfilt(butter(o,(lo,hi),'bandpass',fs=SR,output='sos'),x)
def white(t):return rng.standard_normal(len(t))
def save(n,x,peak):
    x=x-x.mean();f=int(.012*SR);x[-f:]*=np.linspace(1,0,f);x[:32]*=np.linspace(0,1,32)
    x=np.tanh(x/np.abs(x).max()*1.3)/np.tanh(1.3)*peak
    with wave.open(str(OUT/n),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
    print(n,round(len(x)/SR,2),'s')
def stroke(t,at,d,lo,hi,squeak=0,f0=700):
    """rubber dragged over paper: stick-slip chatter over soft noise"""
    u=np.clip(t-at,0,9);on=t>=at;e=on*np.sin(np.pi*np.clip(u/d,0,1))**.6
    rate=95+60*np.sin(np.pi*np.clip(u/d,0,1));chat=(np.sin(2*np.pi*np.cumsum(rate)/SR)>.2)*.7+.3
    f=f0*(1+.25*np.sin(np.pi*np.clip(u/d,0,1)));sq=np.sin(2*np.pi*np.cumsum(f*on)/SR)
    return e*(band(white(t),lo,hi)*chat+band(white(t),120,420)*.8+squeak*sq*chat*.12)
def rub():
    t=T(.42);return stroke(t,0,.13,500,3200,1,760)+stroke(t,.125,.13,420,2600,1,640)*.9+stroke(t,.255,.14,500,3300,1,810)
def swipe():
    t=T(.62);e=np.where(t<.2,(t/.2)**2,np.exp(-(t-.2)/.13));w=np.zeros_like(t)
    for lo,hi,a in((140,520,1.6),(500,2400,1),(2200,7000,.4)):w+=band(white(t),lo,hi)*a
    return w*e+stroke(t,.1,.36,380,2400,1.4,520)*.8+np.sin(2*np.pi*np.cumsum(150-110*np.clip(t/.4,0,1))/SR)*e*.9
def warn():
    """two quick knuckle-taps on the desk with a rising hum"""
    t=T(.4);x=np.zeros_like(t)
    for at,f in((0,210),(.13,265)):
        u=np.clip(t-at,0,9);x+=(t>=at)*(np.sin(2*np.pi*(f*u+1.8*(1-np.exp(-u/.012))))*np.exp(-u/.05)*1.4+band(white(t),900,3800)*np.exp(-u/.006))
    return x
def fall():
    """cartoon drop then a springy boing back onto the page"""
    t=T(.62);d=np.clip(t/.2,0,1);x=np.sin(2*np.pi*np.cumsum(900-560*d)/SR)*(t<.2)*.45*np.sin(np.pi*d)**.5
    u=np.clip(t-.2,0,9);f=170+210*np.clip(u/.3,0,1)+55*np.sin(2*np.pi*17*u)*np.exp(-u/.16)
    p=2*np.pi*np.cumsum(f*(t>=.2))/SR;return x+(t>=.2)*(np.sin(p)+.45*np.sin(2*p)+.2*np.sin(3*p))*np.exp(-u/.15)
save('S_0066_EraserRub.wav',rub(),.46);save('S_0067_EraserSwipe.wav',swipe(),.6);save('S_0068_EraserWarn.wav',warn(),.5);save('S_0069_PitBounce.wav',fall(),.5)
