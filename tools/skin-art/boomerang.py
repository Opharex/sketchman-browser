"""Boomerang art: arm-free bodies plus separate arm parts for every skin.
Writes dist/boomerang/<skin>.webp and rig.json. Sheet cells are whole 132x143 frames at 2x."""
from sprites import *
from boomerang_body import armless,BODIES,SHOULDER
from multiprocessing import Pool
import os
OUT=D+'boomerang/';FW,FH=132,143;Q=2;COLS=6
PW,PH=48,28;PX,PY=12,14;L=17.              # arm part cell, pivot, bone length
LAYERS=('shadow','rim','outline','fill')
SKETCH={'default':None,'crimson_bolt':'crimson_bolt.png','jungle_camo':'jungle_camo.png'}
PAINTED=['shadow','frost_runner','toxic_lime','royal_gold','neon_synthwave','obsidian_ember','deep_ocean','sunset_blaze','cosmic_drifter']
CREW_IDS=['scrap_reaper','chain_ninja','moon_blade','yellow_jacket','bare_bones'] # drawn by crew.py; only their gear is painted here
def armmask(part,r0,r1,fist,s=Z):
    yy,xx=np.mgrid[0:PH*s,0:PW*s].astype(np.float32);x=(xx+.5)/s-PX;y=(yy+.5)/s-PY
    t=np.clip(x/L,0,1);wob=.25*np.sin(x*.9)*(part==0)
    d=np.hypot(x-t*L,y+wob)-(r0+(r1-r0)*t)
    if part==1:
        d=np.minimum(d,np.hypot(x-L-.6,(y-.1)*.95)-fist)
        d=np.minimum(d,np.hypot(x-L-1.0,y+2.7)-fist*.42)   # thumb
    return d*s                                             # signed distance, px at work scale
def painted_arm(k,part):
    s=Z;d=armmask(part,3.1,2.7,3.9);b=d<0;H,W=b.shape;yy,xx=np.mgrid[0:H,0:W].astype(np.float32)+.5
    zero=np.zeros((H,W,3),np.float32),np.zeros((H,W),np.float32);o={}
    if k=='shadow':
        g=np.exp(-np.clip(d,0,99)/(1.0*s))*.38*(d<3.2*s)
        o['shadow']=zero;o['rim']=(zero[0]+C('#5a5f78'),g);o['outline']=zero;o['fill']=(zero[0]+C('#07070b'),np.clip(.5-(d+.35*s)/1.2,0,1));return o
    ol,ow,rims,gc,gs=STYLE[k];shr=ow*.42;inner=d<-shr*s;sig=d+shr*s
    ou,ov=rig.CHAINS['armB'][1]                              # same texture space as the drawn gun arm
    mat=material(k,(xx/s-PX+ou+part*L).astype(np.float32),(yy/s-PY+ov).astype(np.float32),inner,s)
    rgb=zero[0]+C(gc);tot=ow+sum(r[0] for r in rims)
    a=np.exp(-np.clip(sig-ow*s,0,1e9)/(1.25*s))*gs*np.clip((tot+3)*s-sig,0,2*s)/(2*s);t=tot
    for rw,rc in reversed(rims):rgb,a=over(rgb,a,zero[0]+C(rc),soft(sig,t,s));t-=rw
    o['shadow']=zero;o['rim']=(rgb,a);o['outline']=(zero[0]+C(ol),soft(sig,ow,s));o['fill']=(mat,np.clip(.5-sig/1.2,0,1));return o
def med(rgb,A,m):
    m=m&(A>235);return np.median(rgb[m],0)/255 if m.sum()>20 else np.array([1,1,1.])
def sketch_source(k,n):
    if k=='default':a=orig(n)
    else:
        im=sketch_source.c.setdefault(k,Image.open(D+'skins/generated/'+SKETCH[k]).convert('RGBA'));x,y,w,h=sketch_source.m['frames'][n];a=np.array(im.crop((x,y,x+w,y+h)))
    return up(a)
sketch_source.c={};sketch_source.m=json.load(open(D+'skins/generated/manifest.json'))
BWS={'default':2.7,'crimson_bolt':3.5,'jungle_camo':3.5};SH=(3.4,4.6)
def shift(m,s):return cv2.warpAffine(m.astype(np.float32),np.float32([[1,0,SH[0]*s],[0,1,SH[1]*s]]),(m.shape[1],m.shape[0]))
def sketch_body(k,n,g,cols):
    s=Z;BW=BWS[k];rgb,A=sketch_source(k,n);rgb=rgb/255.;A=A/255.;b=g['body'];rem=g['removed']
    z=cv2.dilate(rem.astype(np.uint8),disk(4.6*s)).astype(np.float32);z=np.maximum(z,shift(z,s))
    H,W=b.shape;hx,hy=g['hc'][0],g['hc'][1]
    # everything around the old gun goes; ink that stays keeps its pixels
    yy,xx=np.mgrid[0:H,0:W];z=np.maximum(z,((xx>hx+18*s)&(yy>hy-6*s)&(yy<hy+23*s)).astype(np.float32))
    keep=cv2.dilate(b.astype(np.uint8),disk(.6*s))>0;z=(z>.5)&~keep
    d=dt(~b,1);edge=soft(d,BW,s);sh=shift(edge,s)
    base=np.zeros((H,W,3),np.float32);nr,na=over(base+cols[2],sh*cols[3],base+cols[1],edge)
    zf=blur(z.astype(np.float32),.35*s)
    pr=rgb*A[...,None]*(1-zf[...,None])+nr*na[...,None]*zf[...,None];a=A*(1-zf)+na*zf
    return pr/np.maximum(a,1e-4)[...,None],a
def sketch_cols(k):
    BW=BWS[k]
    n='CHR_RunNGun_01';f=figure(n);rgb,A=sketch_source(k,n);d=dt(~f['body'],1);b=f['body']&(f['hd']>f['hc'][2]*1.15)&f['ink']
    border=(d>1.1*Z)&(d<2.1*Z);sh=(shift((d<BW*Z),Z)>.9)&(d>(BW+1.6)*Z)&(A>50)
    return [med(rgb,A,b),med(rgb,A,border),np.median(rgb[sh],0)/255,float(np.median(A[sh])/255)]
def sketch_arm(k,part,cols):
    s=Z;BW=BWS[k];d=armmask(part,2.75,2.45,3.6);H,W=d.shape;yy,xx=np.mgrid[0:H,0:W].astype(np.float32);zero=np.zeros((H,W,3),np.float32)
    d=d+(noise(xx/s+part*30,yy/s,2.2,2)-.5)*.9*s         # hand-drawn edge
    hatch=ss(.58,.8,noise((xx/s+yy/s*.6)*.35+part*9,(yy/s-xx/s*.25)*1.6,1.5,5))*ss(.4*s,1.6*s,-d)*.42
    ink=mix(zero+cols[0],cols[1],hatch)
    return {'shadow':(zero+cols[2],soft(d,BW,s)*cols[3]),'rim':(zero+cols[1],soft(d,BW,s)),'outline':(zero,np.zeros((H,W),np.float32)),'fill':(ink,np.clip(.5-d/1.2,0,1))}
def sheet(k):
    rows=3;A=Image.new('RGBA',(FW*COLS*Q,(FH*rows+PH)*Q));cols=sketch_cols(k) if k in SKETCH else None
    for i,n in enumerate(BODIES):
        g=armless(n);v=S[n]['v'];rgb,a=sketch_body(k,n,g,cols) if k in SKETCH else paint_sprite(k,g,n)
        A.paste(Image.fromarray(down(rgb.astype(np.float32),a.astype(np.float32),Q)),((i%COLS*FW+v[11])*Q,(i//COLS*FH+v[12])*Q))
    for part in(0,1):
        o=sketch_arm(k,part,cols) if k in SKETCH else painted_arm(k,part)
        for j,l in enumerate(LAYERS):A.paste(Image.fromarray(down(*[np.asarray(q,np.float32) for q in o[l]],Q)),((part*4+j)*PW*Q,FH*rows*Q))
    A.save(OUT+k+'.webp',quality=90,alpha_quality=100,method=6);return k
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    sh=[]
    for n in BODIES:
        f=figure(n);v=S[n]['v'];sh.append([round(float(f['hc'][0]/Z+v[11]+SHOULDER[0]),1),round(float(f['hc'][1]/Z+v[12]+SHOULDER[1]),1)])
    json.dump(dict(scale=Q,frame=[FW,FH],columns=COLS,shoulders=sh,partY=FH*3,part=[PW,PH],pivot=[PX,PY],bone=L),open(OUT+'rig.json','w'),separators=(',',':'))
    with Pool(2) as p:
        import sys
        for k in p.imap_unordered(sheet,sys.argv[1:] or list(SKETCH)+PAINTED):print(k,os.path.getsize(OUT+k+'.webp')//1024,'KB',flush=True)
