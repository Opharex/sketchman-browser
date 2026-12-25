"""Shared geometry: clean figure masks, heads, facing (work scale Z=4)."""
import json,glob,math
import numpy as np,cv2
from PIL import Image
from pathlib import Path
D=str(Path(__file__).resolve().parents[2]/'dist')+'/'
S=json.load(open(D+'assets/sprites.json'));Z=4
_c={}
def orig(n):
    s=S[n];v=s['v'];p=glob.glob(D+'assets/Graphics/*/%s_%d.png'%(s['atlas'],v[0]+1))[0]
    if p not in _c:_c[p]=Image.open(p).convert('RGBA')
    return np.array(_c[p].crop((v[1],v[2],v[1]+v[7],v[2]+v[8])))
NAMES=sorted(k for k in S if k.startswith('CHR_'))
def disk(r):
    r=int(round(r));y,x=np.ogrid[-r:r+1,-r:r+1];return (x*x+y*y<=r*r+.5).astype(np.uint8)
def up(a):
    p=a.astype(np.float32);al=p[...,3:]/255;pm=np.dstack([p[...,:3]*al,p[...,3]])
    q=cv2.resize(pm,None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC);A=np.clip(q[...,3],0,255)
    return np.clip(q[...,:3]/np.maximum(A[...,None]/255,.02),0,255),A
def dt(m,e=0):return cv2.distanceTransform(np.pad(m.astype(np.uint8),2,constant_values=e),cv2.DIST_L2,5)[2:-2,2:-2]
def head(a):
    """ring-template match on the 1x frame, then refine at sub-pixel radius."""
    al=a[...,3]/255.;L=(a[...,:3]@[.21,.72,.07])*al+128*(1-al)
    ink=((a[...,2].astype(int)-a[...,0]>50)&(L<130)&(al>.6)).astype(np.float32);wh=((L>195)&(al>.8)).astype(np.float32)
    ink=np.pad(ink,8);wh=np.pad(wh,8);best=None
    for ro in (12.5,13,13.5,14,14.5):
        R=17;y,x=np.mgrid[-R:R+1,-R:R+1];r=np.hypot(x,y)
        ki=(r<ro-3.6).astype(np.float32);kr=((r<ro)&(r>ro-2.6)).astype(np.float32)
        s=cv2.filter2D(wh,-1,ki/ki.sum(),borderType=0)+1.3*cv2.filter2D(ink,-1,kr/kr.sum(),borderType=0)-.8*cv2.filter2D(ink,-1,ki/ki.sum(),borderType=0)
        yy,xx=np.unravel_index(s.argmax(),s.shape)
        if best is None or s[yy,xx]>best[0]:best=(float(s[yy,xx]),xx-8+.5,yy-8+.5,ro)
    return best
def figure(n):
    a=orig(n);rgb,A=up(a);L=rgb@np.array([.21,.72,.07]);h=head(a);r,g,b=[rgb[...,i] for i in range(3)]
    ink=(b-r>45)&(L<150)&(A>150)
    special=n.startswith(('CHR_Super','CHR_Rocket'))
    keep=None
    if special:
        red=(r>b+25)&(A>90)
        if 'Rocket' in n:
            ink=(b-r>62)&(L<125)&(A>150)
    H,W=A.shape;yy,xx=np.mgrid[0:H,0:W]+.5;hc=(h[1]*Z,h[2]*Z,h[3]*Z);hd=np.hypot(xx-hc[0],yy-hc[1])
    closed=cv2.morphologyEx(np.pad(ink.astype(np.uint8),20),cv2.MORPH_CLOSE,disk(1.0*Z))[20:-20,20:-20]>0
    soft=ink|((b-r>32)&(L<205)&(A>248))
    barrier=cv2.morphologyEx(np.pad(soft.astype(np.uint8),20),cv2.MORPH_CLOSE,disk(1.6*Z))[20:-20,20:-20]>0
    if special and 'Rocket' in n:
        body=cv2.morphologyEx(np.pad(ink.astype(np.uint8),30),cv2.MORPH_CLOSE,disk(3.2*Z))[30:-30,30:-30]
        body=cv2.morphologyEx(body,cv2.MORPH_OPEN,disk(1.2*Z))
        k,lab,st,_=cv2.connectedComponentsWithStats(body);body=np.zeros_like(body)
        for i in range(1,k):
            if st[i,4]>60*Z*Z:body[lab==i]=1
        cs,_=cv2.findContours(body,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);full=np.zeros_like(body);cv2.drawContours(full,cs,-1,1,-1)
        hole=full&~body&1;k,lab,st,_=cv2.connectedComponentsWithStats(hole)
        for i in range(1,k):
            if st[i,4]<45*Z*Z:body[lab==i]=1
        body=cv2.morphologyEx(np.pad(body,30),cv2.MORPH_CLOSE,disk(3*Z))[30:-30,30:-30]>0
    else:
        # flood the sticker border inward from transparency; whatever ink encloses is body
        light=~barrier&(hd>hc[2]-2*Z)
        pad=np.pad(light,2,constant_values=True).astype(np.uint8);k,lab=cv2.connectedComponents(pad,connectivity=4)
        seeds=np.unique(lab[np.pad((A<60),2,constant_values=True)]);out=np.isin(lab,seeds[seeds>0])[2:-2,2:-2]
        out=~closed&(hd>hc[2]-2*Z)&(cv2.dilate(out.astype(np.uint8),disk(2.0*Z))>0)
        body=~out&(A>110)
        if special:body&=~cv2.dilate(red.astype(np.uint8),disk(1)).astype(bool)
    body|=hd<hc[2]-.2*Z
    # smooth the scratchy sketch edge
    f=cv2.GaussianBlur(body.astype(np.float32),(0,0),.75*Z);body=f>.5
    k,lab,st,_=cv2.connectedComponentsWithStats(body.astype(np.uint8))
    for i in range(1,k):
        if st[i,4]<5*Z*Z:body[lab==i]=False
    keep=(red|((np.abs(r-b)<40)&(A>90)&~cv2.dilate(body.astype(np.uint8),disk(2*Z)).astype(bool))) if special else None
    return dict(name=n,rgb=rgb,A=A,L=L,ink=ink,body=body,hc=hc,hd=hd,score=h[0],keep=keep,special=special)
def forward(n,f):
    """Unit vector pointing out of the face (screen space, y down)."""
    k=n[4:]
    if k.startswith(('Run','Jump')):v=(1,.06)
    elif k.startswith('Rocket'):v=(1,.1)
    elif k.startswith(('Glide','Super')):v=(1,.0)
    elif k in('Death_01','Death_02','Death_03'):v=(1,.15)
    elif k=='Death_04':v=(.97,-.2)
    else:
        # rolling / falling: face is a quarter turn from the head->body direction
        ys,xs=np.nonzero(f['body']&(f['hd']>f['hc'][2]*1.05));w=np.exp(-((f['hd'][ys,xs]-f['hc'][2])/(9*Z)))
        dx=(xs*w).sum()/w.sum()-f['hc'][0];dy=(ys*w).sum()/w.sum()-f['hc'][1];v=(dy,-dx)
    m=math.hypot(*v);return (v[0]/m,v[1]/m)
