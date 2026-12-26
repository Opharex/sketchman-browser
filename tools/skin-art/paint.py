"""Materials. Everything is float RGB 0..1 at work scale Z; s = pixels per sprite pixel."""
from pathlib import Path
import numpy as np,cv2,math
HEADS=Path(__file__).resolve().parent/'heads'
REF={'frost_runner': 110, 'royal_gold': 114, 'neon_synthwave': 124, 'obsidian_ember': 138, 'deep_ocean': 130, 'sunset_blaze': 126, 'toxic_lime': 107} # skin -> face radius in heads/<skin>.png
_r={}
def refhead(k):
    if k not in _r:
        r=REF[k];im=cv2.imread(str(HEADS/(k+'.png')))[...,::-1].astype(np.float32)/255
        _r[k]=(im,r)
    return _r[k]
def C(h):h=h.lstrip('#');return np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255
def mix(a,b,t):t=np.clip(t,0,1)[...,None];return a*(1-t)+b*t
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def disk(r):
    r=max(1,int(round(r)));y,x=np.ogrid[-r:r+1,-r:r+1];return (x*x+y*y<=r*r+.5).astype(np.uint8)
def dt(m,e=0):return cv2.distanceTransform(np.pad(m.astype(np.uint8),2,constant_values=e),cv2.DIST_L2,5)[2:-2,2:-2]
def blur(a,s):return cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
_N=[np.random.default_rng(i).random((64,64)).astype(np.float32) for i in range(12)]
def noise(x,y,c,i):
    X=(x/c)%64;Y=(y/c)%64;x0=X.astype(int);y0=Y.astype(int);fx=X-x0;fy=Y-y0;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);n=_N[i];x1=(x0+1)%64;y1=(y0+1)%64
    return (n[y0%64,x0%64]*(1-fx)+n[y0%64,x1]*fx)*(1-fy)+(n[y1,x0%64]*(1-fx)+n[y1,x1]*fx)*fy
def voro(x,y,c,i):
    gx=np.floor(x/c).astype(int);gy=np.floor(y/c).astype(int);d1=np.full(x.shape,1e9,np.float32);d2=d1.copy();idv=np.zeros(x.shape,np.float32)
    for oy in(-1,0,1):
        for ox in(-1,0,1):
            a=(gx+ox)%64;b=(gy+oy)%64;px=(gx+ox+.12+.76*_N[i][b,a])*c;py=(gy+oy+.12+.76*_N[i+1][b,a])*c
            d=np.hypot(x-px,y-py);n=d<d1;d2=np.where(n,d1,np.minimum(d2,d));idv=np.where(n,_N[i+2][b,a],idv);d1=np.where(n,d,d1)
    return d2-d1,idv
def dots(x,y,c,i,r0,r1,keep):
    gx=np.floor(x/c);gy=np.floor(y/c);a=gy.astype(int)%64;b=gx.astype(int)%64
    r=np.hypot(x-(gx+.25+.5*_N[i][a,b])*c,y-(gy+.25+.5*_N[(i+1)%12][a,b])*c);z=.6+.7*_N[(i+2)%12][a,b]
    return (1-ss(r0,r1,r/z))*(_N[(i+3)%12][a,b]>keep)
def ramp(t,stops):
    out=np.zeros(t.shape+(3,),np.float32)+stops[0][1]
    for (a,ca),(b,cb) in zip(stops,stops[1:]):out=np.where((t>=a)[...,None],mix(ca,cb,(t-a)/(b-a)),out)
    return out
STYLE={ # outline, outline width, rim [(width,colour)], glow colour, glow strength
 'frost_runner':('#04246e',2.0,[(.9,'#f4fdff')],'#4fb4ff',.95),
 'royal_gold':('#642c04',2.1,[],'#ffcf52',.28),
 'neon_synthwave':('#0b0058',2.0,[],'#ff2fd0',.42),
 'obsidian_ember':('#3a0a04',.9,[(.8,'#ff3b06'),(.7,'#ffd84a')],'#ff7a12',.9),
 'deep_ocean':('#020d42',2.1,[],'#35d6ee',.30),
 'sunset_blaze':('#8c1a02',1.9,[(1.1,'#ff9a16')],'#ffb347',.35),
 'toxic_lime':('#033007',2.0,[(.7,'#ddff4a')],'#c8ff2e',.8),
 'cosmic_drifter':('#150634',2.0,[(.7,'#b99cff')],'#7d5cff',.75),
}
# The crew (crew.py) are drawn as parts; these colour the things they carry.
GEAR={'scrap_reaper':('#3a2a63','#7450b8','#b79cf0'),'chain_ninja':('#7d1522','#d23848','#ff9aa2'),'moon_blade':('#145e5a','#36b3ab','#a8f2ea'),'yellow_jacket':('#8a6d06','#e6c31c','#fff0a0'),'bare_bones':('#9c8757','#e2d3ab','#fffaf0')}
for _k in GEAR:STYLE[_k]=('#18151d',1.7,[(1.5,'#fdfcf4')],'#4a5563',.28)
def limb(m,s):
    """normalised cross-section h (0 edge..1 centre line) and unit gradient"""
    d=dt(m);k=disk(3.4*s);mx=blur(cv2.dilate(d,k),1.2*s);h=np.clip(d/np.maximum(mx,.6*s),0,1)
    g=blur(np.sqrt(np.clip(h,0,1)),.55*s);gx=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3);gy=cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3)
    return d,h,gx*s*.55,gy*s*.55
def lighting(m,s):
    """shading that belongs to the light, not the body: (h, lit, soft lit)"""
    d,h,gx,gy=limb(m,s);lit=np.clip(-gx*.55-gy*.85,-1,1);return h,lit,blur(np.clip(lit,0,1),.35*s)
def material(k,x,y,m,s,big=1.,light=None):
    """x,y in sprite pixels (body coordinates). big scales pattern size (title art is larger)."""
    h,lit,soft_lit=light if light is not None else lighting(m,s);c=big
    if k in GEAR:
        a,b,d=GEAR[k];st=ss(.50,.78,noise((x+y*.6)*.32,(y-x*.25)*1.5,1.6*c,5));p=ramp(.48+.46*lit,[(0,C(a)),(.45,C(b)),(1,C(d))]);return mix(p,C(d),st*.38)
    if k=='frost_runner':
        w=(noise(x,y,9*c,0)-.5)*3*c;e,i=voro(x*.95+y*.3+w,y*.9-x*.35,4.3*c,1);e2,i2=voro(x*.6-y*.6+3,y*.8+x*.5,6.5*c,4)
        t=.62*i+.38*i2;p=ramp(t,[(0,C('#1d5fd0')),(.24,C('#3f97ee')),(.42,C('#86c8fb')),(.6,C('#c5e8ff')),(.78,C('#eefaff')),(1,C('#ffffff'))])
        p=mix(p,C('#ffffff'),(1-ss(0,.45*c,e))*.75);p=mix(p,C('#2f86e6'),(1-ss(0,.4*c,e2))*.35);return mix(p,C('#ffffff'),np.clip(lit,0,1)*.45)
    if k=='royal_gold':
        e,i=voro(x*.55+y*.5,y*.6-x*.4,5.2*c,2);t=.50+.50*lit+.42*(i-.5)+.16*ss(.55,1,h)
        p=ramp(t,[(0,C('#7a3c02')),(.2,C('#b86c04')),(.42,C('#f0a512')),(.6,C('#ffd04a')),(.78,C('#fff0b4')),(1,C('#fffdf0'))])
        return mix(p,C('#fff6cf'),(1-ss(0,.35*c,e))*.4)
    if k=='neon_synthwave':
        p=ramp(.45+.5*lit+.35*(noise(x,y,7*c,3)-.5),[(0,C('#1d0580')),(.4,C('#3407a0')),(.7,C('#6d0cc0')),(1,C('#c41ae0'))])
        seg=ss(.40,.52,noise(x+20,y,7.5*c,5));q=ss(.45,.78,h)*seg;p=mix(p,C('#ff10b0'),q);return mix(p,C('#ffc2ea'),ss(.80,.93,h)*seg)
    if k=='obsidian_ember':
        wx=x+(noise(x,y,5*c,1)-.5)*3*c;wy=y+(noise(x,y,5*c,2)-.5)*3*c;e,i=voro(wx,wy,8.2*c,6);n=noise(x,y,1.6*c,4)
        p=ramp(.15+.35*i+.35*n+.28*lit,[(0,C('#0b080c')),(.5,C('#2c262c')),(1,C('#645a62'))])
        hot=np.clip(1-e/(2.6*c),0,1)**(1.9-1.2*noise(x+31,y+7,9*c,9))*ss(.24,.72,noise(x+9,y+4,6.5*c,7)*1.1+.06)
        q=ramp(hot,[(0,C('#3a0803')),(.25,C('#a81802')),(.45,C('#ee3a04')),(.68,C('#ff8a10')),(.86,C('#ffc42a')),(1,C('#fff27a'))]);return mix(p,q,ss(.04,.26,hot))
    if k=='deep_ocean':
        a=noise(x,y,8*c,2)*6.2;v=np.sin((x*.38+y*.52)/c+a);t=.5+.5*v
        p=ramp(t,[(0,C('#0a4a94')),(.30,C('#0d74b0')),(.36,C('#13a0b8')),(.62,C('#25c5c6')),(.70,C('#7df0d6')),(.9,C('#a8ffe4')),(1,C('#8ff5dc'))])
        p=mix(p,C('#06346e'),np.clip(-lit,0,1)*.55);p=mix(p,C('#e8fffb'),ss(.55,.95,lit)*.55)
        e,i=voro(x,y,7*c,8);gx0=np.floor(x/(7*c)).astype(int)
        # bubbles sit at cell centres
        return mix(p,C('#d2fff6'),dots(x,y,5.5*c,3,.55*c,.95*c,.5))
    if k=='sunset_blaze':
        a=noise(x,y,7*c,1)*4;v=noise((x*.8-y*.6)+a,(x*.6+y*.8)*2.6,8*c,3)*.65+noise(x*.8-y*.6,(x*.6+y*.8)*2.2,3.4*c,5)*.35
        t=ss(.22,.78,v)*.85+.18*lit+.05
        return ramp(t,[(0,C('#e02a26')),(.2,C('#f8503a')),(.4,C('#fd7a10')),(.58,C('#ffa80c')),(.76,C('#ffe01c')),(1,C('#fffa8e'))])
    if k=='toxic_lime':
        p=ramp(.42+.55*lit+.2*(h-.5),[(0,C('#0a7a10')),(.22,C('#22b80c')),(.45,C('#7be800')),(.68,C('#c6fb00')),(1,C('#f0ff5c'))])
        hx=soft_lit;return mix(p,C('#ffffff'),ss(.40,.62,hx*(h>.38))*ss(.42,.6,noise(x,y,6.5*c,6)))
    if k=='cosmic_drifter':
        n=noise(x,y,9*c,3)*.6+noise(x,y,4*c,7)*.4;p=ramp(ss(.2,.8,n)+.15*lit,[(0,C('#1a0a52')),(.3,C('#3a1a9a')),(.52,C('#7a2fd0')),(.72,C('#e055c8')),(.9,C('#ffb0d0')),(1,C('#ffe9d8'))])
        p=mix(p,C('#38c6f0'),ss(.6,.85,noise(x+30,y,7*c,8))*.55);return mix(p,C('#ffffff'),dots(x,y,3.8*c,1,.3*c,.75*c,.45))
def headpaint(k,xx,yy,hc,ri):
    """fills the disc of radius ri around hc"""
    u=(xx-hc[0])/ri;v=(yy-hc[1])/ri
    if k in REF:
        im,r=refhead(k);R=im.shape[0]//2;sc=ri/r
        src=blur(im,max(.01,.42/sc)) if sc<.9 else im
        return cv2.remap(src,(u*r+R).astype(np.float32),(v*r+R).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    r=np.hypot(u,v);X=u*11;Y=v*11
    n=noise(X+40+3*v,Y+12,7,3)*.42+noise(X+5+2*u,Y,3.2,7)*.28+noise(X+9,Y+3,1.5,4)*.18+noise(X,Y+8,.7,6)*.12;a=np.arctan2(v,u)+r*3.0;sw=.5+.5*np.cos(2*a)
    p=ramp(np.clip(.55*ss(.2,.8,n)+.45*sw*(1-r*.5),0,1),[(0,C('#140744')),(.3,C('#34178f')),(.5,C('#7a2fd0')),(.7,C('#e055c8')),(.88,C('#ffb8d6')),(1,C('#fff2e2'))])
    p=mix(p,C('#fff8ec'),np.exp(-(r/.2)**2));st=np.zeros_like(r)
    for i in range(34):
        q=_N[11][i,:3];th=q[0]*6.283;rr=.25+.65*q[1];st=np.maximum(st,1-ss(.008,.018+.05*q[2]**3,np.hypot(u-rr*math.cos(th),v-rr*math.sin(th))))
    p=mix(p,C('#ffffff'),st);p=mix(p,C('#0d0430'),ss(.6,1.05,r)*.45);return mix(p,C('#ffffff'),(1-ss(.10,.2,np.hypot((u-.38)*1.0+(v+.48)*.55,(v+.48)*1.5)))*.8)
def shadow_eyes(rgb,al,xx,yy,hc,hr,fwd,s):
    """two white slits on the front of the face; the far one is foreshortened at the rim"""
    fx,fy=fwd;ux,uy=fy,-fx  # 'up' of the head
    if uy>0 and abs(fx)>.9:ux,uy=-ux,-uy
    dx=(xx-hc[0])/hr;dy=(yy-hc[1])/hr;f=dx*fx+dy*fy;u=dx*ux+dy*uy
    glow=np.zeros_like(f);core=np.zeros_like(f)
    for c,w,hh in((.22,.115,.34),(.69,.085,.29)):
        q=np.hypot((f-c-.05*0)/1.0,np.maximum(np.abs(u-.06)-(hh-w),0))-w;core=np.maximum(core,1-ss(-.035,.035,q));glow=np.maximum(glow,np.exp(-np.clip(q,0,9)/.13))
    ins=ss(1.0,.93,np.hypot(dx,dy));rgb=mix(rgb,C('#bfd4ff'),glow*.55*ins);return mix(rgb,C('#ffffff'),core*ins)
def over(dst,da,src,sa):
    a=sa+da*(1-sa);return np.where(a[...,None]>1e-4,(src*sa[...,None]+dst*(da*(1-sa))[...,None])/np.maximum(a,1e-4)[...,None],dst),a
def soft(d,w,s):return np.clip(.5+(w*s-d)/1.2,0,1)
def body_material(k,parts,mask,m,s):
    """paints the pixels in mask using body coordinates from rig.coords"""
    h,lit,sl=lighting(m,s);L=(h[mask][None],lit[mask][None],sl[mask][None]);n=int(mask.sum())
    total=np.zeros((1,n,3),np.float32)
    for w,u,v in parts:
        on=w>.004
        if not on.any():continue
        total[0,on]+=material(k,u[on][None],v[on][None],None,s,light=tuple(q[:,on] for q in L))[0]*w[on][:,None]
    out=np.zeros(mask.shape+(3,),np.float32);out[mask]=total[0];return out
