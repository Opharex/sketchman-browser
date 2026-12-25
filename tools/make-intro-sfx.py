"""Synthesise the notebook intro sounds (numpy + scipy). Mono 16-bit 44.1 kHz."""
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;OUT=Path(__file__).resolve().parents[1]/'dist/assets/Sounds/Sfx';rng=np.random.default_rng(54)
def T(d):return np.arange(int(SR*d))/SR
def band(x,lo,hi,o=2):return sosfilt(butter(o,(lo,hi),'bandpass',fs=SR,output='sos'),x)
def low(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def bump(t,c,a,b):return np.where(t<c,np.exp(-((t-c)/a)**2),np.exp(-np.clip(t-c,0,9)/b))
def white(t):return rng.standard_normal(len(t))
def crackle(t,rate,envelope,lo=1800,hi=9000,ring=.0016):
    """Paper fibre: many tiny irregular snaps, denser while it bends fastest."""
    hits=(rng.random(len(t))<rate*envelope/SR)*rng.lognormal(0,.7,len(t))*rng.choice([-1,1],len(t))
    k=T(.012);grain=rng.standard_normal(len(k))*np.exp(-k/ring)
    return band(np.convolve(hits,grain)[:len(t)],lo,hi)
def save(n,x,peak):
    x=x-x.mean();f=int(.012*SR);x[-f:]*=np.linspace(1,0,f);x[:48]*=np.linspace(0,1,48)
    x=np.tanh(x/np.abs(x).max()*1.3)/np.tanh(1.3)*peak
    with wave.open(str(OUT/n),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
    print(n,round(len(x)/SR,2),'s')
def rattle(t,at,n=7,spread=.09,amp=1.):
    """Wire rings chinking against each other."""
    o=np.zeros_like(t)
    for _ in range(n):
        c=at+abs(rng.normal(0,spread));u=np.clip(t-c,0,9)*(t>=c);f=rng.uniform(3100,5200)
        o+=(t>=c)*rng.uniform(.3,1)*sum(a*np.sin(2*np.pi*f*r*u)*np.exp(-u/d) for r,a,d in ((1,1,.022),(1.52,.6,.014),(2.31,.35,.008)))
    return o*amp
def cover():
    t=T(.92);n=white(t);swing=bump(t,.33,.17,.10)
    creak=np.zeros_like(t)
    for c in np.cumsum(rng.uniform(.012,.03,14))+.02:creak+=(t>=c)*np.exp(-np.clip(t-c,0,9)/.006)*np.sin(2*np.pi*rng.uniform(420,680)*(t-c))
    air=low(band(n,160,1500),1400)*swing
    paper=band(n,1700,6500)*bump(t,.24,.10,.08)*.25
    u=np.clip(t-.60,0,9);on=t>=.60                                       # board lands on the desk
    thud=on*(np.sin(2*np.pi*(74*u+2.4*(1-np.exp(-u/.02))))*np.exp(-u/.075)*2.3+band(n,180,1300)*np.exp(-u/.018)*1.6+band(n,1500,5000)*np.exp(-u/.007)*.8)
    return creak*.22+air*1.5+paper+thud+rattle(t,.10,8,.16,.10)+rattle(t,.61,6,.05,.13)
def page(d,bright,weight):
    t=T(d);n=white(t);c=d*.36;e=bump(t,c,d*.17,d*.13)
    lift=band(n,900*bright,5200*bright)*e
    body=band(n,220,900)*bump(t,c*1.05,d*.16,d*.12)*weight
    slap=band(n,600,3800)*bump(t,d*.72,.004,.016)*.75                     # the sheet lands on the pile
    return lift+body+crackle(t,1500,e)*1.0+slap+rattle(t,c,2,.03,.05)
def tear():
    t=T(.46);n=white(t);e=np.clip(t/.03,0,1)*np.exp(-np.clip(t-.16,0,9)/.07)
    jag=.55+.45*np.abs(low(white(t),70)*9).clip(0,1.6)                    # fibres give way in bursts
    rip=band(n,1100,7800)*e*jag+crackle(t,3600,e,1200,9500,.0022)*1.3
    u=np.clip(t-.018,0,9);punch=(t>=.018)*(np.sin(2*np.pi*(92*u+3.2*(1-np.exp(-u/.022))))*np.exp(-u/.07)*2.2+band(n,250,1500)*np.exp(-u/.014)*1.3)
    return rip+punch
def stamp():
    t=T(.15);n=white(t)
    return np.sin(2*np.pi*(150*t+2.6*(1-np.exp(-t/.012))))*np.exp(-t/.030)*1.5+band(n,900,4200)*np.exp(-t/.006)*1.2+band(n,300,1100)*np.exp(-t/.016)
save('S_0054_NotebookOpen.wav',cover(),.62)
save('S_0055_PageFlipA.wav',page(.30,1.0,.8),.50);save('S_0056_PageFlipB.wav',page(.26,1.18,.6),.50);save('S_0057_PageFlipC.wav',page(.34,.88,1.0),.52)
save('S_0058_PaperTear.wav',tear(),.62);save('S_0059_InkStamp.wav',stamp(),.48)
