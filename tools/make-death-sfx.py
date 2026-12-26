"""Synthesise the death animation sounds (numpy + scipy). Mono 16-bit 32 kHz."""
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=32000;OUT=Path(__file__).resolve().parents[1]/'dist/assets/Sounds/Sfx';rng=np.random.default_rng(96)
def T(d):return np.arange(int(SR*d))/SR
def band(x,lo,hi,o=2):return sosfilt(butter(o,(lo,min(hi,15500)),'bandpass',fs=SR,output='sos'),x)
def low(x,f):return sosfilt(butter(2,f,'lowpass',fs=SR,output='sos'),x)
def white(t):return rng.standard_normal(len(t))
def room(x,mix=.10,d=.09):
    """a few short, dark reflections so nothing sounds pasted on"""
    y=x.copy()
    for ms,g in((11,.5),(19,.38),(31,.26),(47,.17)):
        k=int(SR*ms/1000);y[k:]+=low(x,3800)[:-k]*g*mix*3
    return y
def save(n,x,peak,drive=1.4):
    x=room(x);x=x-x.mean();f=int(.02*SR);x[-f:]*=np.linspace(1,0,f)**1.5;x[:40]*=np.linspace(0,1,40)
    x=np.tanh(x/np.abs(x).max()*drive)/np.tanh(drive)*peak
    with wave.open(str(OUT/n),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
    print(n,round(len(x)/SR,2),'s')
def hit(t,at,lo,hi,d,g=1):u=np.clip(t-at,0,9);return (t>=at)*band(white(t),lo,hi)*np.exp(-u/d)*g
def modes(t,at,fs,d,g=1):
    """struck metal: inharmonic partials, high ones dying first"""
    u=np.clip(t-at,0,9);return (t>=at)*sum(a*np.sin(2*np.pi*f*u+i)*np.exp(-u/(d/(1+.55*i))) for i,(f,a) in enumerate(fs))*np.clip(u/.0012,0,1)*g
def thump(t,at,f0,f1,k,d,g=1):u=np.clip(t-at,0,9);return (t>=at)*np.sin(2*np.pi*(f1*u+(f0-f1)*k*(1-np.exp(-u/k))))*np.exp(-u/d)*np.clip(u/.001,0,1)*g
def sweep(t,f,env):return np.sin(2*np.pi*np.cumsum(f)/SR)*env
STEEL=[(1480,1),(2310,.7),(3720,.6),(5230,.4),(7100,.25)]

def env(t,at,d,p=2):return np.where((t>=at)&(t<at+d),np.sin(np.pi*np.clip((t-at)/d,0,1))**p,0)
def flute(t,f,e,air=.10):p=2*np.pi*np.cumsum(f)/SR;return (np.sin(p)+.28*np.sin(2*p)+.10*np.sin(3*p))*e+band(white(t),900,5000)*e*air
def blast():
    """boom, falling debris, and a whistle as he goes up"""
    t=T(1.15);x=thump(t,0,130,34,.05,.26,2.6)+hit(t,0,120,1500,.10,2.0)+hit(t,0,2000,9000,.020,1.2)
    for _ in range(14):at=rng.uniform(.08,.7);x+=hit(t,at,700,5000,.010,rng.uniform(.1,.35))
    f=520+980*np.clip((t-.08)/.75,0,1)**.7;return x+flute(t,f,env(t,.08,.95,1.2)*.42)
def slic():
    """steel ring-out through crisp paper"""
    t=T(.5);return band(white(t),2600,12000)*np.exp(-((t-.035)/.028)**2)*1.9+modes(t,.03,[(2900,.7),(4370,.5),(6810,.35),(9200,.2)],.17,.7)+band(white(t),700,4200)*np.clip((t-.04)/.01,0,1)*np.exp(-np.clip(t-.05,0,9)/.05)*1.1+hit(t,.075,300,1500,.03,.7)
def zap():
    t=T(.95);p=2*np.pi*np.cumsum(98+6*np.sin(2*np.pi*7*t))/SR;buzz=np.sign(np.sin(p))*.5+np.sign(np.sin(2.01*p))*.35+np.sin(5*p)*.3;gate=.55+.45*np.sign(np.sin(2*np.pi*22*t+3*np.sin(2*np.pi*3*t)))
    x=band(buzz,90,6500)*gate*.9
    for _ in range(46):at=rng.uniform(0,.86);x+=hit(t,at,2500,13000,rng.uniform(.0015,.006),rng.uniform(.5,1.5))
    return x*np.clip((.92-t)/.06,0,1)+hit(t,0,1200,10000,.012,1.6)
def pop():t=T(.3);return hit(t,0,400,9000,.007,2.6)+thump(t,0,420,120,.010,.045,1.8)+hit(t,.012,1500,7000,.03,.5)
def holes():
    """five slaps through stiff paper"""
    t=T(.62);x=np.zeros(len(t))
    for i in range(5):at=.02+.075*i;x+=hit(t,at,350,2400,.014,1.5-.12*i)+hit(t,at,2600,9000,.005,1.0)+thump(t,at,260-14*i,110,.012,.035,1.0)
    return x+hit(t,.36,900,4500,.05,.35)
def spinout():
    """a top wound up and running down"""
    t=T(1.15);r=15*np.exp(-t/.62)+2.2;ph=2*np.pi*np.cumsum(r)/SR;f=300+430*np.exp(-t/.5);e=np.clip(t/.03,0,1)*np.clip((1.12-t)/.25,0,1);return flute(t,f*(1+.10*np.sin(ph)),e*(.30+.25*np.sin(ph)),.05)+band(white(t),350,2600)*e*(.5+.5*np.sin(ph))**2*1.1
def rubout():
    t=T(1.15);x=np.zeros(len(t));at=.02
    for i in range(9):d=.13-.004*i;x+=env(t,at,d,.8)*band(white(t),260+20*(i%2)*6,1900+300*(i%2))*(1+.45*np.sin(2*np.pi*(74+18*(i%2))*t))*1.2+env(t,at,d,1)*np.sin(2*np.pi*np.cumsum(520+260*(i%2)+500*np.clip((t-at)/d,0,1))/SR)*.12;at+=d*.94
    return x
def fallaway():t=T(.75);f=1250*np.exp(-t/.42)+130;return flute(t,f*(1+.02*np.sin(2*np.pi*9*t)),np.clip(t/.02,0,1)*np.clip((.74-t)/.2,0,1)*.7,.08)
def thud():t=T(.3);return thump(t,0,135,48,.022,.075,2.2)+hit(t,0,160,1100,.024,1.4)+hit(t,.010,1200,4500,.016,.4)+hit(t,.055,500,2600,.03,.22)
def bonk():
    """hollow coconut"""
    t=T(.3);return modes(t,0,[(415,1.2),(873,.7),(1390,.35)],.055,1.4)+hit(t,0,600,3200,.005,1.0)+thump(t,0,240,150,.01,.05,.9)
def stars():
    t=T(1.0);x=np.zeros(len(t))
    for i,(at,f) in enumerate(((0,1568),(.12,1976),(.24,1760),(.36,2349),(.50,1976),(.64,2637))):u=np.clip(t-at,0,9);x+=(t>=at)*np.sin(2*np.pi*f*(1+.012*np.sin(2*np.pi*17*u))*u)*np.exp(-u/.10)*np.clip(u/.004,0,1)*(1-.09*i)+(t>=at)*.25*np.sin(2*np.pi*f*2.76*u)*np.exp(-u/.03)
    return x
def wobble():t=T(.6);r=7+11*t/.6;ph=2*np.pi*np.cumsum(r)/SR;return flute(t,235-70*t/.6+70*np.sin(ph),np.clip(t/.02,0,1)*np.exp(-t/.26)*.9,.06)
def split():
    """one slow clean tear"""
    t=T(.55);x=np.zeros(len(t));at=.0
    while at<.34:x+=hit(t,at,900,rng.uniform(4000,10000),.004,rng.uniform(.5,1.1)*(1-.8*at/.34));at+=rng.uniform(.004,.011)
    return x+band(white(t),1400,7000)*env(t,0,.40,1)*.5+hit(t,.40,300,2200,.03,.5)
def ash():
    t=T(1.0);x=band(white(t),1800,8000)*env(t,0,.95,1.3)*.45
    for _ in range(90):at=rng.beta(1.6,2.2)*.9;x+=hit(t,at,2000,9000,.0018,rng.uniform(.15,.7))
    return x+band(white(t),200,900)*env(t,.05,.6,1.5)*.35
def deflate():
    """the rude noise a balloon makes"""
    t=T(1.35);u=t/1.35;w=np.sin(2*np.pi*np.cumsum(3.0+5*u)/SR);f=150+95*u+42*w+26*np.sin(2*np.pi*13*t);p=2*np.pi*np.cumsum(f)/SR;flap=np.clip(np.sin(p),0,1)**.55;x=band(flap-flap.mean(),110,4200)*1.6+band(white(t),1200,7000)*flap*.75
    return x*np.clip(t/.02,0,1)*np.clip((1-u)/.12,0,1)*(.75+.25*np.sin(2*np.pi*np.cumsum(9+8*u)/SR))
def flutter():
    t=T(.9);x=np.zeros(len(t))
    for i in range(6):at=.02+.13*i;x+=env(t,at,.11,1.5)*band(white(t),500+90*i,3200+300*i)*(1-.10*i)*(1+.5*np.sin(2*np.pi*58*t))
    return x
def gone():t=T(.42);return band(white(t),300,2600)*np.exp(-((t-.05)/.05)**2)*1.4+thump(t,.02,210,80,.02,.08,.9)+flute(t,680*np.exp(-t/.12)+160,np.exp(-t/.08)*.35)
def quiver():t=T(.6);w=np.exp(-t/.13);return hit(t,0,500,4500,.010,1.7)+thump(t,0,260,120,.012,.05,1.4)+modes(t,0,[(196,1),(402,.5),(790,.25)],.16,.9)*(1+.8*np.sin(2*np.pi*14*t))*w**.3
def clatter():
    t=T(.38);x=np.zeros(len(t))
    for at,g in((0,1),(.075,.6),(.13,.42),(.175,.3),(.21,.2)):x+=(hit(t,at,900,6500,.006,1.4)+modes(t,at,[(1240,.6),(2180,.4),(3650,.25)],.028,.8)+thump(t,at,230,140,.01,.025,.7))*g
    return x
for n,f,p in (('096_DeathBlast',blast,.74),('097_DeathSlice',slic,.6),('098_DeathZap',zap,.5),('099_DeathPop',pop,.68),('100_PaperHoles',holes,.62),('101_SpinOut',spinout,.48),('102_RubOut',rubout,.52),('103_FallAway',fallaway,.42),('104_BodyThud',thud,.7),('105_Bonk',bonk,.58),('106_DizzyStars',stars,.36),('107_Wobble',wobble,.44),('108_PaperSplit',split,.52),('109_AshFall',ash,.46),('110_Deflate',deflate,.52),('111_Flutter',flutter,.42),('112_Gone',gone,.5),('113_StickQuiver',quiver,.58),('114_Clatter',clatter,.5)):save(f'S_0{n}.wav',f(),p)
