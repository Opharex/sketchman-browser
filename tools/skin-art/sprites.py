from geo import *
import geo
from paint import *
import math,rig
TURNING=('frost_runner','obsidian_ember','deep_ocean','sunset_blaze','cosmic_drifter') # heads with a visible pattern
PAD=0
def paint_sprite(k,f,n):
    s=Z;b=f['body'];H,W=b.shape;yy,xx=np.mgrid[0:H,0:W].astype(np.float32)+.5;hc=f['hc'];hd=f['hd'];hr=hc[2]
    v=S[n]['v'];ox=v[11];oy=v[12]
    if k=='shadow':
        # exactly the inked figure: no filled-in sticker border
        a=ss(.30,.70,blur(b,.35*s));rgb=np.zeros((H,W,3),np.float32)+C('#07070b')
        d=dt(~b,1);g=np.exp(-d/(1.0*s))*.38*(d<3.2*s);base=np.zeros((H,W,3),np.float32)+C('#5a5f78')
        rgb=shadow_eyes(rgb,a,xx,yy,hc,hr,forward(n,f),s);rgb,a=over(base,g,rgb,a)
        return finish(f,rgb,a,s)
    ol,ow,rims,gc,gs=STYLE[k]
    # thin weapon parts (bow, string, barrel) stay as clean ink lines
    core=cv2.morphologyEx(b.astype(np.uint8),cv2.MORPH_OPEN,disk(1.25*s));thick=cv2.dilate(core,disk(.8*s)).astype(bool)&b
    bod=thick&(hd>hr-1*s);shr=ow*.42              # inset so limbs stay slim
    inner=dt(thick)>shr*s;paintable=cv2.dilate(thick.astype(np.uint8),disk(2))>0
    parts=rig.coords(n,(xx[paintable]/s).astype(np.float32),(yy[paintable]/s).astype(np.float32))
    mat=body_material(k,parts,paintable,inner|(hd<hr),s)
    dt_out=dt(~thick,1);dthin=dt(~b,1)
    d_o=np.where(inner,0,dt(~inner,1));dd=np.minimum(d_o-ow*s*.0,1e9)
    w_out=ow;rgb=np.zeros((H,W,3),np.float32)+C(gc);sig=dt(~inner,1);sig=np.minimum(sig,np.maximum(0,dthin+w_out*.75*s)*1.)
    a=np.exp(-np.clip(sig-w_out*s,0,1e9)/(1.25*s))*gs;edge=np.clip((sum(r[0] for r in rims)+w_out+3.0)*s-sig,0,2*s)/(2*s);a=a*edge
    # shadow under the sticker
    t=w_out+sum(r[0] for r in rims)
    for rw,rc in reversed(rims):rgb,a=over(rgb,a,np.zeros((H,W,3),np.float32)+C(rc),soft(sig,t,s));t-=rw
    rgb,a=over(rgb,a,np.zeros((H,W,3),np.float32)+C(ol),soft(sig,w_out,s))
    ia=np.clip(.5+(dt(thick)-shr*s)/1.2,0,1)*(hd>hr-1*s)
    rgb,a=over(rgb,a,mat,ia)
    # inner ink where limbs or a weapon overlap: only inside wide merged areas
    d=dt(b&(hd>hr*.8));wide=blur(cv2.dilate(d,disk(3*s)),1.5*s)/s;t=ss(5.4,6.8,wide)*(.55 if k=='obsidian_ember' else .8)*(hd>hr)
    inkn=ss(.35,.8,blur(f['ink'],.45*s))
    fill=blur(f['ink'],2.2*s);line=np.clip(inkn*1.0-ss(.8,.97,fill)*.35,0,1)
    rgb=mix(rgb,C(ol) if k!='obsidian_ember' else C('#0a0608'),t*line*.85*(a>.9))
    # head on top: glow/rims/outline ring then the face
    ri=hr*(.98 if k=='obsidian_ember' else .83);ro=hr+ (.35 if k=='obsidian_ember' else .55)*s
    rgb,a=over(rgb,a,np.zeros((H,W,3),np.float32)+C(ol),np.clip(.5+(ro-hd)/1.2,0,1))
    turn=rig.head_angle(f,n) if k in TURNING else 0.;ct,st=math.cos(turn),math.sin(turn)
    tx=hc[0]+(xx-hc[0])*ct+(yy-hc[1])*st;ty=hc[1]-(xx-hc[0])*st+(yy-hc[1])*ct
    rgb,a=over(rgb,a,headpaint(k,tx.astype(np.float32),ty.astype(np.float32),hc,ri),np.clip(.5+(ri-hd)/1.2,0,1))
    return finish(f,rgb,a,s)
def finish(f,rgb,a,s):
    if f['special']:
        ka=blur(f['keep'],.6)*f['A']/255
        if 'Rocket' in f['name']:
            base=f['rgb']/255.;m=ss(.5,.95,a);full=f['A']/255.;return over(base,full,rgb,m)
        c=cv2.dilate(f['keep'].astype(np.uint8),disk(1.2*s))*f['A']/255;hd=f['hd'];c=c*(hd>f['hc'][2]+.5*s)
        lum=f['rgb'].max(-1);c=c*(~f['body'])
        rgb,a=over(rgb,a,f['rgb']/255.,np.clip(c,0,1))
    return rgb,a
def down(rgb,a,q=2):
    pm=np.dstack([rgb*a[...,None],a]).astype(np.float32);H,W=a.shape;o=cv2.resize(pm,(W*q//Z,H*q//Z),interpolation=cv2.INTER_AREA);A=o[...,3]
    r=np.where(A[...,None]>.004,o[...,:3]/np.maximum(A,.004)[...,None],0);return (np.clip(np.dstack([r,A]),0,1)*255+.5).astype(np.uint8)
