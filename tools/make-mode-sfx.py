"""Synthesise the sounds of Boss Rush, Page Turner, Hot Potato, Ink Shortage and Doodle Storm. Mono 16-bit 32 kHz."""
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=32000;OUT=Path(__file__).resolve().parents[1]/'dist/assets/Sounds/Sfx';rng=np.random.default_rng(115)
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
def bell(t,at,f,d,g=1):u=np.clip(t-at,0,9);return (t>=at)*(np.sin(2*np.pi*f*u)+.42*np.sin(2*np.pi*f*2*u)*np.exp(-u/(d*.5))+.18*np.sin(2*np.pi*f*3.01*u)*np.exp(-u/(d*.3)))*np.exp(-u/d)*np.clip(u/.002,0,1)*g
def gate(t,at):return (t>=at)
def bubble(t,at,f,d,g=1):u=np.clip(t-at,0,9);p=2*np.pi*np.cumsum(np.where(t>=at,f*(1+2.6*np.clip(u/d,0,1)**1.6),0))/SR;return gate(t,at)*np.sin(p)*np.exp(-u/(d*.45))*np.clip(u/.003,0,1)*g
def strokes(t,times,lo=1500,hi=7000,d=.05,g=1):
    """pencil strokes: grainy, each with its own pressure"""
    x=np.zeros(len(t));grain=band(white(t),lo,hi)*(.55+.45*np.sign(np.sin(2*np.pi*190*t+3*np.sin(2*np.pi*7*t))))
    for i,a in enumerate(times):x+=grain*env(t,a,d*rng.uniform(.8,1.25),1.2)*g*rng.uniform(.6,1)
    return x
def paper(t,at,d,lo=900,hi=7500,g=1,flutter=26):
    """a sheet moving through the air, rattling a little"""
    return band(white(t),lo,hi)*env(t,at,d,1.3)*(.65+.35*np.sin(2*np.pi*flutter*(t-at)*(1+(t-at))))*g
def stamp():
    t=T(.55);return thump(t,.06,165,48,.03,.13,2.4)+hit(t,.06,300,2600,.022,1.9)+hit(t,.06,2600,9000,.006,.7)+paper(t,0,.08,700,3200,.35)+hit(t,.20,900,3400,.02,.28)+thump(t,.20,120,90,.02,.04,.35)
def cards():
    """three cards dealt on to the table, then a rising chime"""
    t=T(.9);x=np.zeros(len(t))
    for i in range(3):a=.02+.10*i;x+=paper(t,a,.09,1500,8000,.9)+hit(t,a+.075,700,4600,.012,1.2)+thump(t,a+.075,230,120,.01,.03,.7)
    for i,f in enumerate((587,740,880)):x+=bell(t,.30+.07*i,f,.17,.34)
    return x
def dash():t=T(.45);return band(white(t),300,2600)*env(t,0,.40,1.6)*1.4+sweep(t,220+520*(t/.45)**1.8,env(t,0,.42,1.5)*.30)+paper(t,.05,.3,1800,8000,.5,40)
def pick():
    t=T(1.0);x=hit(t,0,900,5200,.014,1.0)+thump(t,0,240,110,.015,.05,.8)
    for i,f in enumerate((523,659,784,1047,1319)):x+=bell(t,.02+.055*i,f,.22+.04*i,.46)
    return x+band(white(t),6000,14000)*np.exp(-t/.3)*np.clip(t/.05,0,1)*.10
def curl():
    """paper creaking as the corner lifts"""
    t=T(1.1);x=paper(t,.02,.55,1100,6500,.55,11)+paper(t,.45,.6,1500,8000,.5,17);p=.04
    while p<.95:x+=hit(t,p,1800,7000,.004,rng.uniform(.25,.8));p+=rng.uniform(.03,.09)
    return x
def turn():
    """the whole page going over: lift, a big rush of air, and the slap as it lands"""
    t=T(1.35);x=paper(t,0,.35,1200,7000,.9,19)+paper(t,.18,.85,260,3800,1.6,13)+paper(t,.35,.6,2500,10000,.55,33)
    return x+thump(t,.93,140,58,.03,.10,1.5)+hit(t,.93,500,4800,.028,1.6)+paper(t,.98,.3,1500,8000,.4,44)
def floaty():
    t=T(1.25);v=1+.018*np.sin(2*np.pi*6.2*t);f=(330+560*(1-(1-np.clip(t/.8,0,1))**2))*v;x=sweep(t,f,env(t,.0,1.2,.8)*.55)+sweep(t,f*2.005,env(t,.05,1.1,1.2)*.13)
    for i in range(7):x+=bell(t,.25+.11*i,rng.choice([1175,1397,1760,2093,2349]),.13,.13)
    return x
def barrels():
    """wooden barrels tumbling closer"""
    t=T(1.15);x=low(white(t),240)*env(t,0,1.1,.7)*(.6+.4*np.sin(2*np.pi*11*t*(1+.5*t)))*2.2
    for i in range(9):a=.03+1.02*(i/9)**.85;x+=thump(t,a,rng.uniform(170,260),rng.uniform(80,110),.015,.06,rng.uniform(.8,1.5))+modes(t,a,[(rng.uniform(360,460),.7),(rng.uniform(820,980),.4)],.035,.7)+hit(t,a,500,2600,.01,.6)
    return x
def fast():
    """a tape wound forward, faster and faster"""
    t=T(1.05);u=t/1.05;r=9+30*u;ph=np.cumsum(r)/SR;f=420+1500*u**1.6+260*np.sign(np.sin(2*np.pi*ph));return sweep(t,f,np.clip(t/.03,0,1)*np.clip((1.05-t)/.12,0,1)*.42)+band(white(t),1200,6000)*(.4+.6*(np.sin(2*np.pi*ph)>0))*env(t,0,1.05,.7)*.45+hit(t,.96,900,6000,.02,1.0)
def dark():
    """clunk of the switch, the hum dying, then a torch clicking on"""
    t=T(1.35);d=np.exp(-np.clip(t-.03,0,9)/.32);return hit(t,.02,500,4200,.010,2.0)+thump(t,.02,190,70,.02,.07,1.6)+sweep(t,118*(1-.55*np.clip(t/.9,0,1)),d*.8)+sweep(t,236*(1-.55*np.clip(t/.9,0,1)),d*.35)+hit(t,.92,2200,8000,.004,1.0)+hit(t,.965,1400,6000,.006,1.2)+modes(t,.965,[(2300,.5),(3900,.3)],.03,.4)
def brawl():
    """ringside bell, three strikes"""
    t=T(1.35);x=np.zeros(len(t))
    for i in range(3):a=.01+.17*i;x+=modes(t,a,[(1046,1),(2093*1.004,.6),(2790,.5),(4180,.3),(5630,.2)],.42,.62)+hit(t,a,2500,9000,.004,.9)
    return x
def golden():
    t=T(1.4);x=np.zeros(len(t));S=[1047,1175,1319,1568,1760,2093,2349,2637]
    for i in range(16):x+=bell(t,.045*i,S[min(7,i//2)+0]*(1 if i%2 else 1.5),.20,.24)
    return x+band(white(t),7000,14500)*env(t,0,1.35,1)*.07
def drumroll():
    """a snare roll that tightens and swells, stopping dead where the cymbal goes"""
    t=T(2.25);x=np.zeros(len(t));p=0;i=0
    while p<2.20:
        g=.22+.95*(p/2.2)**1.8;g*=1 if i%2 else .82;n=int(.09*SR);k=int(p*SR);m=min(n,len(t)-k);u=np.arange(m)/SR
        w=rng.standard_normal(m);x[k:k+m]+=g*(np.sin(2*np.pi*(188*u+34*.01*(1-np.exp(-u/.01))))*np.exp(-u/.030)*.9+band(w,1300,8500)*np.exp(-u/.034)*1.1)
        p+=.060-.026*(p/2.2)+rng.uniform(-.002,.002);i+=1
    return x
def swap():
    """cymbal, a puff of steam and the sizzle of something too hot to hold"""
    t=T(1.05);cy=modes(t,0,[(3127,.5),(4211,.5),(5333,.45),(6871,.4),(8123,.3),(9720,.2)],.55,.5)+band(white(t),4500,14000)*np.exp(-t/.28)*.75
    return cy+thump(t,0,150,55,.03,.12,1.8)+hit(t,0,300,2600,.05,1.1)+band(white(t),2800,9000)*np.clip(t/.08,0,1)*np.exp(-t/.32)*(.6+.4*np.sin(2*np.pi*43*t+4*np.sin(2*np.pi*9*t)))*.55
def dry():t=T(.26);return strokes(t,[.0,.075,.14],2200,9000,.06,1.5)+hit(t,.0,1200,5200,.004,.8)+modes(t,.0,[(2650,.3),(3920,.2)],.02,.4)
def gulp():t=T(.17);return bubble(t,0,310,.10,1.1)+bubble(t,.045,420,.08,.6)+hit(t,0,500,1800,.012,.3)
def splash():
    t=T(.5);x=thump(t,0,210,90,.02,.05,.9)+band(white(t),500,4200)*np.exp(-((t-.02)/.03)**2)*1.5
    for _ in range(9):x+=bubble(t,rng.uniform(.03,.32),rng.uniform(380,900),rng.uniform(.03,.07),rng.uniform(.2,.5))
    return x
def inklow():
    """the last of a drink through a straw"""
    t=T(.7);x=np.zeros(len(t));p=0
    while p<.52:x+=bubble(t,p,rng.uniform(150,260),.05,rng.uniform(.5,1))+hit(t,p,700,3200,.008,.35);p+=rng.uniform(.028,.055)
    return x+band(white(t),900,3600)*env(t,0,.6,.7)*.30
def drip():t=T(.24);return bubble(t,.01,640,.09,1.0)+bubble(t,.07,980,.06,.45)
def draw():
    t=T(.78);a=[.0,.07,.13,.21,.27,.33,.42,.48,.54,.60,.66];return strokes(t,a,1300,7200,.075,1.5)+thump(t,0,150,110,.02,.03,.4)
def inked():t=T(.2);return thump(t,0,420,190,.012,.035,1.2)+hit(t,0,1100,6200,.007,1.0)+bell(t,.012,880,.05,.35)
def early():t=T(.6);return hit(t,0,1500,8000,.008,.8)+bell(t,0,1319,.12,.7)+bell(t,.075,1976,.22,.75)+bell(t,.075,2637,.16,.2)
def jackpot():
    t=T(1.15);x=thump(t,0,200,80,.02,.08,1.0)
    for i,f in enumerate((784,988,1175,1568,1976,2349)):x+=bell(t,.05*i,f,.30,.5)
    for i in range(12):x+=bell(t,.30+.045*i,rng.choice([2093,2349,2637,3136]),.07,.14)
    return x
def storm():
    """paper thunder, with the pencil already scratching under it"""
    t=T(1.5);r=np.interp(t,np.linspace(0,1.5,24),rng.uniform(.35,1,24));x=low(white(t),190)*np.exp(-t/.55)*np.clip(t/.01,0,1)*r*5.5+hit(t,0,400,5200,.05,1.8)+hit(t,.06,600,4200,.07,1.1)
    return x+strokes(t,list(np.arange(.45,1.35,.075)),1500,7500,.08,.75)
def land():t=T(.4);return thump(t,0,165,60,.022,.085,2.0)+hit(t,0,380,2500,.020,1.6)+hit(t,.045,600,3600,.014,.5)+modes(t,0,[(410,.5),(890,.3)],.05,.5)
if __name__=='__main__':
    for n,f,p in((115,stamp,.7),(116,cards,.5),(117,dash,.5),(118,pick,.56),(119,curl,.46),(120,turn,.66),(121,floaty,.46),(122,barrels,.62),(123,fast,.44),(124,dark,.6),(125,brawl,.46),(126,golden,.42),(127,drumroll,.6),(128,swap,.62),(129,dry,.5),(130,gulp,.44),(131,splash,.5),(132,inklow,.5),(133,drip,.42),(134,draw,.48),(135,inked,.42),(136,early,.48),(137,jackpot,.52),(138,storm,.66),(139,land,.6)):
        name={stamp:'RoundStamp',cards:'CardsDealt',dash:'CardDash',pick:'CardPick',curl:'PageCurl',turn:'PageTurn',floaty:'PageFloaty',barrels:'PageBarrels',fast:'PageFast',dark:'PageDark',brawl:'PageBrawl',golden:'PageGolden',drumroll:'DrumRoll',swap:'PotatoSwap',dry:'InkDry',gulp:'InkGulp',splash:'InkSplash',inklow:'InkLow',drip:'InkDrip',draw:'DoodleDraw',inked:'DoodleInked',early:'DoodleEarly',jackpot:'DoodleJackpot',storm:'StormStart',land:'DoodleLand'}[f];save(f'S_0{n}_{name}.wav',f(),p)
