"""Synthesise the Stapler, Steel Ruler and Rubber Band Glove sounds (numpy + scipy). Mono 16-bit 44.1 kHz."""
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;OUT=Path(__file__).resolve().parents[1]/'dist/assets/Sounds/Sfx';rng=np.random.default_rng(76)
def T(d):return np.arange(int(SR*d))/SR
def band(x,lo,hi,o=2):return sosfilt(butter(o,(lo,min(hi,20000)),'bandpass',fs=SR,output='sos'),x)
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
def chomp():
    """hinge creak-flick, then the head slamming on to the anvil"""
    t=T(.24);return hit(t,.004,2200,7000,.006,.5)+modes(t,.01,[(920,.5),(1730,.4)],.018,.5)+hit(t,.055,700,5200,.010,1.6)+modes(t,.055,STEEL,.030,.8)+thump(t,.055,260,120,.012,.035,1.1)+modes(t,.083,[(2650,.5),(4100,.3)],.02,.4)
def staple_in():
    """ka-CHUNK: spring, bite into wood, legs folding over"""
    t=T(.36);return thump(t,0,210,74,.018,.075,1.7)+hit(t,0,500,3600,.014,1.8)+modes(t,.002,STEEL,.045,.55)+hit(t,.040,1400,6000,.010,.9)+modes(t,.040,[(1980,.8),(3050,.5),(4700,.3)],.05,.5)+hit(t,.075,240,1200,.05,.5)
def wind():
    """a spring being squeezed: ratchet clicks climbing in pitch"""
    t=T(.36);x=band(white(t),300,1100)*np.clip(t/.3,0,1)*.10
    for i in range(9):at=.005+.036*i;x+=hit(t,at,1500+220*i,6000,.0045,.55+.04*i)+modes(t,at,[(720+95*i,.7),(1510+190*i,.4)],.012,.5)
    f=130+190*(t/.36)**1.5;return x+sweep(t,f,(t/.36)*.22)*(1+.6*np.sign(np.sin(2*np.pi*np.cumsum(f*.5)/SR)))
def ready():
    t=T(.2);return hit(t,0,2500,9000,.004,.9)+modes(t,0,[(2100,.9),(3180,.55),(5300,.3)],.06,.8)+modes(t,.035,[(2800,.5),(4240,.3)],.07,.6)
def launch():
    """spring let go: slam, boing, rushing air"""
    t=T(.62);f=95+210*np.exp(-t/.10)*(1+.35*np.sin(2*np.pi*(21*t-9*t*t)));b=sweep(t,f,np.exp(-t/.17))+.45*sweep(t,f*2.02,np.exp(-t/.11));e=np.clip(t/.02,0,1)*np.exp(-t/.13)
    return thump(t,0,170,46,.03,.13,1.7)+hit(t,0,600,5200,.018,1.6)+modes(t,.002,STEEL,.05,.6)+b*.85+band(white(t),500,3400)*e*1.0
def block():t=T(.16);return thump(t,0,330,150,.01,.035,1.2)+hit(t,0,600,3400,.012,1.4)+hit(t,.018,1500,5000,.008,.5)
def breaks():
    t=T(.46);x=thump(t,0,190,70,.02,.08,1.3)+hit(t,0,500,4200,.03,1.6)
    for _ in range(16):at=rng.uniform(.01,.26);x+=hit(t,at,rng.uniform(700,1600),rng.uniform(2800,6500),rng.uniform(.005,.018),rng.uniform(.25,.8))
    return x
def bend():
    """thin steel complaining as it bows"""
    t=T(.52);u=t/.52;x=np.zeros(len(t));p=0
    while p<.5:g=.45+.5*p/.5;x+=modes(t,p,[(610+720*p,.8),(1370+1300*p,.55),(2480+2100*p,.3)],.028,g*rng.uniform(.5,1));p+=rng.uniform(.012,.026)*(1.25-u[int(p*SR)]*.6)
    f=180+260*u**1.4;return x+sweep(t,f,u*.35)*(1+.5*np.sin(2*np.pi*31*t))+band(white(t),1800,6500)*u*.06
def twang():
    """the desk-ruler dwrrrrrrb: a flapping tone that speeds up as it dies, with a slap on every beat"""
    t=T(.95);r=17+30*(1-np.exp(-t/.33));ph=np.cumsum(r)/SR;e=np.exp(-t/.24);beat=.5+.5*np.cos(2*np.pi*ph)
    f=118+68*(1-np.exp(-t/.3));p=2*np.pi*np.cumsum(f)/SR;body=(np.sin(p)+.6*np.sin(2.01*p)+.42*np.sin(3.98*p+1)+.25*np.sin(6.9*p))*e*(.35+.65*beat**1.5)
    clack=np.zeros(len(t));edges=np.where(np.diff(np.floor(ph)))[0]
    for i in edges:
        if i/SR<.7:k=np.clip(t-i/SR,0,9);clack+=(t>=i/SR)*np.exp(-k/.006)*np.exp(-i/SR/.2)
    air=band(white(t),700,4200)*np.exp(-((t-.035)/.03)**2)*1.3
    return body*1.15+band(white(t),900,4200)*clack*.9+modes(t,.01,[(1240,.5),(2660,.35),(4300,.2)],.13,.5)*(.4+.6*beat)+hit(t,0,900,5000,.012,1.2)+air
def slap():t=T(.22);return band(white(t),900,4600)*np.exp(-((t-.03)/.022)**2)*1.2+hit(t,.045,1100,6500,.007,1.7)+modes(t,.045,[(1650,.6),(2980,.4)],.03,.5)
def rhit():t=T(.34);return hit(t,0,900,7500,.010,1.9)+thump(t,0,300,92,.014,.07,1.6)+modes(t,0,[(1180,.8),(1930,.6),(3340,.45),(5120,.3)],.10,.7)
def ping():t=T(.4);return hit(t,0,2500,10000,.004,1.0)+modes(t,0,[(2350,1),(3890,.6),(6150,.35)],.16,.9)+sweep(t,2400-1300*(t/.4)**.6,np.exp(-t/.09)*.3)
def pswing():t=T(.17);e=np.sin(np.pi*np.clip(t/.15,0,1))**2;f=230+330*t/.17;return band(white(t),420,2600)*e*1.5+sweep(t,f,e*.28)
def phit():
    """leather on something solid, with the band slapping back"""
    t=T(.28);return thump(t,0,250,82,.014,.065,1.9)+hit(t,0,350,2300,.016,1.9)+hit(t,.002,2400,7000,.005,.7)+sweep(t,np.where(t<.05,0,380+520*np.clip((t-.05)/.12,0,1)),np.exp(-np.clip(t-.05,0,9)/.045)*(t>.05)*.32)
def stretch():
    t=T(.2);u=t/.2;f=150+620*u**1.7;x=sweep(t,f*(1+.03*np.sin(2*np.pi*46*t)),np.sin(np.pi*np.clip(u*.5+.12,0,1))*.7)+.4*sweep(t,f*2.03,u*.5)
    return x+band(white(t),900,3600)*(.5+.5*np.sign(np.sin(2*np.pi*70*t)))*u*.35
def loaded():
    t=T(.4);x=np.zeros(len(t))
    for i,(f,a) in enumerate(((523,.0),(784,.07),(1046,.14))):u=np.clip(t-a,0,9);x+=(t>=a)*(np.sin(2*np.pi*f*u)+.35*np.sin(2*np.pi*f*2*u)+.2*np.sin(2*np.pi*f*3.01*u))*np.exp(-u/(.05+.045*i))*np.clip(u/.002,0,1)
    return x+hit(t,.14,3000,9000,.03,.25)
def glaunch():
    """whip-crack start, huge rush of air, low rubber growl"""
    t=T(.55);e=np.clip(t/.03,0,1)*np.exp(-np.clip(t-.09,0,9)/.12);f=70+330*np.exp(-t/.13);return hit(t,0,1500,9000,.006,1.7)+thump(t,0,210,52,.035,.13,1.6)+band(white(t),240,2300)*e*1.9+sweep(t,f*(1+.05*np.sin(2*np.pi*38*t)),np.exp(-t/.17)*.9)
def ghit():
    t=T(.6);x=thump(t,0,150,40,.04,.17,2.3)+hit(t,0,220,2000,.045,1.8)+hit(t,0,2200,7000,.010,.9)+thump(t,.03,95,58,.03,.14,.8)
    for _ in range(9):at=rng.uniform(.04,.3);x+=hit(t,at,600,4200,.012,rng.uniform(.15,.45))
    return x
def bsnap():
    t=T(.34);f=880*np.exp(-t/.05)+170;return hit(t,0,1300,8000,.006,1.8)+sweep(t,f*(1+.10*np.sin(2*np.pi*27*t)),np.exp(-t/.085)*1.0)+thump(t,.004,240,110,.01,.05,1.0)
def smash():
    t=T(.44);x=thump(t,0,175,54,.026,.10,1.8)+hit(t,0,320,2600,.040,1.7)+hit(t,0,2600,8000,.012,.8)
    for _ in range(10):at=rng.uniform(.03,.26);x+=hit(t,at,900,5200,.009,rng.uniform(.2,.55))
    return x
for n,f,p in(('76_StaplerChomp',chomp,.5),('77_StapleIn',staple_in,.66),('78_SpringWind',wind,.42),('79_SpringReady',ready,.42),('80_StapleLaunch',launch,.7),('81_CoverBlock',block,.55),('82_CoverBreak',breaks,.6),('83_RulerBend',bend,.42),('84_RulerTwang',twang,.68),('85_RulerSlap',slap,.5),('86_RulerHit',rhit,.64),('87_RulerPing',ping,.5),('88_PunchSwing',pswing,.42),('89_PunchHit',phit,.66),('90_BandStretch',stretch,.45),('91_GloveLoaded',loaded,.42),('92_GiantLaunch',glaunch,.7),('93_GiantHit',ghit,.74),('94_BandSnap',bsnap,.6),('95_Smash',smash,.62)):save(f'S_00{n}.wav',f(),p)
