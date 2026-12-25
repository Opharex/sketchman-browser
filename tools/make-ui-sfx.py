"""Synthesise the Options and Skins menu sounds (numpy + scipy). Mono 16-bit 44.1 kHz."""
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;OUT=Path(__file__).resolve().parents[1]/'dist/assets/Sounds/Sfx';rng=np.random.default_rng(60)
def T(d):return np.arange(int(SR*d))/SR
def band(x,lo,hi,o=2):return sosfilt(butter(o,(lo,hi),'bandpass',fs=SR,output='sos'),x)
def white(t):return rng.standard_normal(len(t))
def after(t,at):return (t>=at)*1.0,np.clip(t-at,0,9)
def save(n,x,peak):
    x=x-x.mean();f=int(.01*SR);x[-f:]*=np.linspace(1,0,f);x[:32]*=np.linspace(0,1,32)
    x=np.tanh(x/np.abs(x).max()*1.3)/np.tanh(1.3)*peak
    with wave.open(str(OUT/n),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
    print(n,round(len(x)/SR,2),'s')
def click(t,at,f,decay=.012):
    on,u=after(t,at);return on*(np.sin(2*np.pi*f*u)*np.exp(-u/decay)+.5*np.sin(2*np.pi*f*2.7*u)*np.exp(-u/(decay*.4)))
def pop(t,at,f0,f1,decay=.05):
    on,u=after(t,at);f=f1+(f0-f1)*np.exp(-u/.02)
    return on*np.sin(2*np.pi*np.cumsum(f*on)/SR)*np.exp(-u/decay)*np.clip(u/.002,0,1)
def toggle(up):
    """A retractable-pen clack followed by a little rising or falling blip."""
    t=T(.19);snap=band(white(t),1800,7000)*np.exp(-t/.004)
    a,b=(520,880) if up else (660,390)
    return snap*.9+click(t,.0,1900,.006)*.6+pop(t,.018,a*.7,a,.028)+pop(t,.072,b*.8,b,.04)*1.1
def tick():
    t=T(.045);return click(t,0,1250,.008)+band(white(t),2500,8000)*np.exp(-t/.0025)*.6
def stroke(t,at,d,lo,hi):
    """One pencil stroke: grainy noise that swells and fades."""
    on,u=after(t,at);e=on*np.sin(np.pi*np.clip(u/d,0,1))**.7
    grain=1+.8*np.sign(np.sin(2*np.pi*rng.uniform(150,230)*t))*.5
    return band(white(t),lo,hi)*e*grain
def scribble():
    t=T(.2);return stroke(t,0,.085,1900,6800)+stroke(t,.075,.11,1500,5600)*.85+click(t,0,900,.01)*.25
def sticker():
    """Peel, slap onto the page, then a happy two-note ping."""
    t=T(.55);peel=stroke(t,0,.09,2500,9000)*.45
    on,u=after(t,.095);slap=on*(band(white(t),500,3600)*np.exp(-u/.014)*1.5+np.sin(2*np.pi*(120*u+2.4*(1-np.exp(-u/.012))))*np.exp(-u/.035)*1.6)
    ping=sum(click(t,at,f,.11)*a for at,f,a in ((.14,1046.5,.34),(.215,1568,.40)))
    return peel+slap+ping
def erase():
    """Back-and-forth rubbing, then the crumbs brushed away."""
    t=T(.78);x=np.zeros_like(t)
    for i in range(5):x+=stroke(t,i*.105,.1,350 if i%2 else 450,2400 if i%2 else 3200)*(1-.06*i)
    return x+stroke(t,.56,.2,2600,9000)*.45+pop(t,.55,420,150,.07)*.6
save('S_0060_ToggleOn.wav',toggle(True),.5);save('S_0061_ToggleOff.wav',toggle(False),.46)
save('S_0062_Tick.wav',tick(),.4);save('S_0063_Scribble.wav',scribble(),.45)
save('S_0064_StickerSlap.wav',sticker(),.58);save('S_0065_Eraser.wav',erase(),.55)
