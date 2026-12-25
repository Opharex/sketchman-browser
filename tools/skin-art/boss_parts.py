"""Boss figure parts and skin-coloured boomerangs.
Writes dist/boss/<skin>.webp + dist/boss/rig.json and dist/boomerang/item-<skin>.webp.
Every part is painted flat along +x with its joint at the pivot, in four layers, so the
game can bend the figure freely while patterns stay fixed to each limb."""
import cairocffi as cairo,json,os,sys
from multiprocessing import Pool
from boomerang import *
from boomerang_items import shape,canvas,to,BWD
OUTB=D+'boss/';Q=2;s=Z;LAYERS=('shadow','rim','outline','fill')
BONES=dict(upperArm=25,foreArm=23,thigh=33,shin=31,foot=0,torso=50)
# name: cell width, height, pivot x, pivot y (boss pixels)
CELLS=dict(torso=(82,46,16,23),head=(64,64,32,32),upperArm=(56,32,14,16),foreArm=(58,34,13,17),thigh=(64,34,15,17),shin=(62,32,14,16),foot=(48,32,16,16),shotgun=(126,46,44,22),pump=(50,28,25,14),smg=(62,52,20,20))
TEX=dict(torso=(11,7),head=(0,0),upperArm=(83,19),foreArm=(108,19),thigh=(97,103),shin=(130,103),foot=(163,103),shotgun=(20,150),pump=(60,180),smg=(20,200),stick=(70,60))
def grid(n):
    w,h,px,py=CELLS[n];yy,xx=np.mgrid[0:h*s,0:w*s].astype(np.float32);return (xx+.5)/s-px,(yy+.5)/s-py
def sdf(m):return dt(~m,1)-dt(m)                          # signed, work px
def poly(n,shapes):
    """filled union of (points, corner radius) in part coordinates"""
    w,h,px,py=CELLS[n];sf=cairo.ImageSurface(cairo.FORMAT_A8,w*s,h*s);c=cairo.Context(sf);c.scale(s,s);c.translate(px,py);c.set_line_join(cairo.LINE_JOIN_ROUND)
    for pts,r in shapes:
        c.move_to(*pts[0]);[c.line_to(*p) for p in pts[1:]];c.close_path();c.set_line_width(2*r);c.stroke_preserve();c.fill()
    return np.frombuffer(sf.get_data(),np.uint8).reshape(h*s,-1)[:,:w*s]>127
def lines(n,items):
    w,h,px,py=CELLS[n];sf=cairo.ImageSurface(cairo.FORMAT_A8,w*s,h*s);c=cairo.Context(sf);c.scale(s,s);c.translate(px,py);c.set_line_cap(cairo.LINE_CAP_ROUND)
    for pts,wd in items:
        c.move_to(*pts[0]);[c.line_to(*p) for p in pts[1:]];c.set_line_width(wd);c.stroke()
    return np.frombuffer(sf.get_data(),np.uint8).reshape(h*s,-1)[:,:w*s].astype(np.float32)/255
def taper(x,y,L,rs):
    """capsule along +x whose radius follows rs=[(t,r)...]"""
    t=np.clip(x/L,0,1);r=np.interp(t,[a for a,_ in rs],[b for _,b in rs]);return np.hypot(x-t*L,y)-r
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def part_sdf(n):
    x,y=grid(n)
    if n=='upperArm':d=taper(x,y,25,[(0,4.7),(.5,4.3),(1,3.7)])
    elif n=='foreArm':
        d=taper(x,y,23,[(0,3.8),(.4,3.9),(1,3.1)]);d=smin(d,np.hypot((x-24)*.92,y*1.0)-5.0,2.0);d=smin(d,np.hypot(x-25,y+4.0)-2.1,1.0)
    elif n=='thigh':d=taper(x,y,33,[(0,5.6),(.45,5.4),(1,4.3)])
    elif n=='shin':d=taper(x,y,31,[(0,4.4),(.35,4.7),(1,3.5)])
    elif n=='foot':
        # ankle at the pivot, toes along +x, sole flat underneath
        d=np.hypot(x,y)-3.8;d=smin(d,np.hypot(x+1.5,y-4.4)-4.2,3);t=np.clip((x+1)/15,0,1);d=smin(d,np.hypot(x+1-t*15,(y-(4.6+t*.8)))-(4.2-.7*t),2.4)
        d=np.maximum(d,y-8.6)
    elif n=='torso':d=taper(x,y,50,[(0,6.6),(.14,6.4),(.36,5.3),(.62,7.4),(.8,8.6),(.9,7.2),(1,3.6)])
    elif n=='shotgun':
        # grip at the pivot, barrel ahead, stock behind
        return sdf(poly(n,[([(-2,-7.5),(26,-7.5),(26,-.5),(-1,-.5)],1.2),([(24,-7),(69,-7),(69,-4),(24,-4)],1),([(24,-1.6),(62,-1.6),(62,.2),(24,.2)],1.2),([(0,-6),(-6,-5),(-32,-1),(-31,9.5),(-12,3),(-3,2.5)],1.3),([(-3,-2),(3,-2),(1,7),(-5,7)],1.2)]))
    elif n=='pump':return sdf(poly(n,[([(-10,-3),(10,-3),(9,3.4),(-9,3.4)],1.7)]))
    elif n=='smg':
        return sdf(poly(n,[([(-9,-10),(22,-10),(22,-2),(-9,-2)],1.3),([(22,-7.4),(30,-7.4),(30,-4.6),(22,-4.6)],.9),([(-4,-3),(4,-3),(3,8),(-3.6,8)],1.3),([(-3.4,6),(3,6),(2.6,17),(-3.2,17)],.8),([(8,-3),(12,-3),(11,2.6),(5,2.6),(5,1.4),(9,1.4)],.3),([(-9,-9),(-13,-9),(-13,-7),(-9,-7)],.5)]))
    return d*s
DETAIL={'shotgun':[([(26,-3.1),(66,-3.1)],1.1),([(5,-7),(5,-1.5)],1.0),([(11,-5.6),(21,-5.6)],1.0),([(-7,-3.8),(-29,.8)],.9),([(-27,1),(-26,7)],.9),([(24,-7),(24,-.5)],1.0)],
 'pump':[([(x,-3.4),(x-1.2,3.6)],1.1) for x in(-6.5,-2.2,2.1,6.4)],
 'smg':[([(-7,-5.8),(20,-5.8)],1.0),([(2,-9.4),(2,-6.4)],1.0),([(8,-8.2),(17,-8.2)],1.0),([(-2.6,8.5),(2.2,8.5)],1.0),([(-2.4,12.5),(2,12.5)],.8)]}
GLINT={'shotgun':[([(28,-5.7),(64,-5.7)],.9),([(-9,-1.6),(-24,2.2)],1.1)],'pump':[([(-8,-2.2),(8,-2.2)],.8)],'smg':[([(-6,-8.6),(0,-8.6)],.9),([(23,-6.2),(28,-6.2)],.7)]}
K=1.15                                                     # the boss is drawn bigger, so are his lines
def layers_from(k,d,x,y,tex,detail,glint,cols=None):
    H,W=d.shape;zero=np.zeros((H,W,3),np.float32);none=(zero,np.zeros((H,W),np.float32));o={}
    det=detail if detail is not None else np.zeros((H,W),np.float32);gl=glint if glint is not None else np.zeros((H,W),np.float32)
    if k in SKETCH:
        BW=BWS[k]*K;d=d+(noise(x+tex[0],y+tex[1],2.4,2)-.5)*1.0*s
        hatch=ss(.55,.78,noise((x+y*.6)*.32+tex[0],(y-x*.25)*1.5+tex[1],1.6,5))*ss(.5*s,1.9*s,-d)*.5
        ink=mix(zero+cols[0],cols[1],np.maximum(hatch*(gl<.1),np.maximum(det*.92,gl*.8)))
        o['shadow']=(zero+cols[2],soft(d,BW,s)*cols[3]);o['rim']=(zero+cols[1],soft(d,BW,s));o['outline']=none;o['fill']=(ink,np.clip(.5-d/1.2,0,1));return o
    if k=='shadow':
        g=np.exp(-np.clip(d,0,99)/(1.2*s))*.42*(d<4*s);b=mix(zero+C('#07070b'),C('#565b76'),np.maximum(det*.75,gl*.9))
        o['shadow']=none;o['rim']=(zero+C('#5a5f78'),g);o['outline']=none;o['fill']=(b,np.clip(.5-(d+.3*s)/1.2,0,1));return o
    ol,ow,rims,gc,gs=STYLE[k];ow*=K;shr=ow*.42;inner=d<-shr*s;sig=d+shr*s
    mat=material(k,(x/K+tex[0]).astype(np.float32),(y/K+tex[1]).astype(np.float32),inner,s*K)
    mat=mix(mix(mat,C(ol),det*.95),C('#ffffff'),gl*.6)
    rgb=zero+C(gc);tot=ow+sum(r[0]*K for r in rims);a=np.exp(-np.clip(sig-ow*s,0,1e9)/(1.4*s))*gs*np.clip((tot+3.4)*s-sig,0,2*s)/(2*s);t=tot
    for rw,rc in reversed(rims):rgb,a=over(rgb,a,zero+C(rc),soft(sig,t,s));t-=rw*K
    o['shadow']=none;o['rim']=(rgb,a);o['outline']=(zero+C(ol),soft(sig,ow,s));o['fill']=(mat,np.clip(.5-sig/1.2,0,1));return o
HR=17.4
def head_layers(k,cols):
    x,y=grid('head');H,W=x.shape;r=np.hypot(x,y);zero=np.zeros((H,W,3),np.float32);none=(zero,np.zeros((H,W),np.float32));o={};d=(r-HR)*s
    if k in SKETCH:
        BW=BWS[k]*K;w=(noise(x+9,y+5,3,2)-.5);dd=d+w*.9*s;ring=np.clip(.5-dd/1.2,0,1);ri=(r-(HR-4.5)+w*1.0)*s
        streak=ss(.6,.8,noise((x+y)*.4,(y-x)*1.6,1.6,5))*ss(HR-12,HR-5,r)*(x<0)*.30+ss(.55,.75,noise(x*.5,y*1.4,1.5,7))*ss(HR-9,HR-5,r)*(x>4)*.18
        n='CHR_RunNGun_01';g=figure(n);src,_=sketch_source(k,n);skin=np.median(src[g['hd']<g['hc'][2]*.5],0)/255   # the face colour of the real sprite
        face=mix(zero+skin,cols[0],streak);ink=mix(zero+cols[0],cols[1],ss(.62,.82,noise(np.arctan2(y,x)*9,r*1.5,1.5,4))*.30)
        o['shadow']=(zero+cols[2],soft(d,BW,s)*cols[3]);o['rim']=(zero+cols[1],soft(d,BW,s));o['outline']=none
        f=np.clip(.5-ri/1.2,0,1);o['fill']=(ink*(1-f[...,None])+face*f[...,None],ring);return o
    if k=='shadow':
        g=np.exp(-np.clip(d,0,99)/(1.2*s))*.42*(d<4*s);rgb=shadow_eyes(zero+C('#07070b'),None,x,y,(0,0),HR,(1,.06),s)
        o['shadow']=none;o['rim']=(zero+C('#5a5f78'),g);o['outline']=none;o['fill']=(rgb,np.clip(.5-d/1.2,0,1));return o
    ol,ow,rims,gc,gs=STYLE[k];ow*=K;lava=k=='obsidian_ember';ri=HR*(.98 if lava else .83);ro=HR+(.35 if lava else .55);sig=(r-ro)*s+ow*s*.35
    rgb=zero+C(gc);tot=ow+sum(q[0]*K for q in rims);a=np.exp(-np.clip(sig-ow*s,0,1e9)/(1.4*s))*gs*np.clip((tot+3.4)*s-sig,0,2*s)/(2*s);t=tot
    for rw,rc in reversed(rims):rgb,a=over(rgb,a,zero+C(rc),soft(sig,t,s));t-=rw*K
    o['shadow']=none;o['rim']=(rgb,a);o['outline']=(zero+C(ol),np.clip(.5+(ro*s-r*s)/1.2,0,1))
    o['fill']=(headpaint(k,x.astype(np.float32),y.astype(np.float32),(0,0),ri),np.clip(.5+(ri-r)*s/1.2,0,1));return o
def layout():
    y=0;r={}
    for n,(w,h,px,py) in CELLS.items():r[n]=dict(y=y,w=w,h=h,px=px,py=py);y+=h
    return r,max(c[0] for c in CELLS.values())*4,y
def sheet(k):
    rig,W,H=layout();A=Image.new('RGBA',(W*Q,H*Q));cols=sketch_cols(k) if k in SKETCH else None
    for n,c in rig.items():
        if n=='head':o=head_layers(k,cols)
        else:
            x,y=grid(n);o=layers_from(k,part_sdf(n).astype(np.float32),x,y,TEX[n],lines(n,DETAIL[n]) if n in DETAIL else None,lines(n,GLINT[n]) if n in GLINT else None,cols)
        for j,l in enumerate(LAYERS):A.paste(Image.fromarray(down(*[np.asarray(q,np.float32) for q in o[l]],Q)),(j*c['w']*Q,c['y']*Q))
    A.save(OUTB+k+'.webp',quality=90,alpha_quality=100,method=6)
    stick(k,cols);return k
# ------------------------------------------------------------ boomerang in every skin
def stick(k,cols):
    q=8;S0=BWD*q;sf,c=canvas(BWD,BWD,q);shape(c);c.set_source_rgba(1,1,1,1);c.set_line_width(2.2);c.stroke_preserve();c.fill()
    m=np.frombuffer(sf.get_data(),np.uint8).reshape(S0,S0,4)[...,3]>127
    yy,xx=np.mgrid[0:S0,0:S0].astype(np.float32);x=(xx+.5)/q;y=(yy+.5)/q;d=dt(~m,1)-dt(m);d=(d/q+(noise(x,y,2.6,3)-.5)*.7)*s
    def strokes(items):
        sf,c=canvas(BWD,BWD,q);c.set_source_rgba(1,1,1,1);c.set_line_cap(cairo.LINE_CAP_BUTT)
        for sg in(-1,1):
            c.save();c.translate(30,30);c.scale(1,sg)
            for p,w in items:c.move_to(*p[0]);[c.line_to(*v) for v in p[1:]];c.set_line_width(w);c.stroke()
            c.restore()
        return np.frombuffer(sf.get_data(),np.uint8).reshape(S0,S0,4)[...,3].astype(np.float32)/255
    bands=strokes([([(x0+3,-25),(x0-2.2,-8)],1.7) for x0 in(-13.4,-9.0)]);glint=strokes([([(-17,-19.4),(-8,-17.2),(3,-12.4),(9,-7.4)],1.2)])
    inside=np.clip(-d/(1.2*s),0,1)
    # paint at the parts' own pixel density so outlines weigh the same as on the figure
    f=s/q;sz=(BWD*s,BWD*s);R=lambda a:cv2.resize(a.astype(np.float32),sz,interpolation=cv2.INTER_AREA)
    o=layers_from(k,R(d),R(x),R(y),TEX['stick'],R(bands*inside),R(glint*inside),cols)
    H=BWD*s;rgb=np.zeros((H,H,3),np.float32);a=np.zeros((H,H),np.float32)
    for l in LAYERS:
        r,al=o[l]
        if l=='shadow':
            M=np.float32([[1,0,2.6*s],[0,1,3.4*s]]);al=cv2.warpAffine(al,M,(H,H))
        rgb,a=over(rgb,a,r,al)
    pm=np.dstack([rgb*a[...,None],a]).astype(np.float32);bl=np.zeros_like(pm);N=16;span=34
    for i in range(N):bl+=cv2.warpAffine(pm,cv2.getRotationMatrix2D((H/2-.5,H/2-.5),span*(i/(N-1)-.5),1),(H,H))/N
    un=lambda p:(p[...,:3]/np.maximum(p[...,3],1e-3)[...,None],p[...,3])
    w=BWD*3
    if k=='default':                                        # the hand-inked original
        Image.open(OUT+'item.png').crop((0,0,w*2,w)).save(OUT+'item-default.webp',quality=94,alpha_quality=100,method=6);return
    im=Image.new('RGBA',(w*2,w));im.paste(to(*un(pm),w),(0,0));im.paste(to(*un(bl),w),(w,0));im.save(OUT+'item-'+k+'.webp',quality=92,alpha_quality=100,method=6)
if __name__=='__main__':
    os.makedirs(OUTB,exist_ok=True);rig,W,H=layout();json.dump(dict(scale=Q,parts=rig),open(OUTB+'rig.json','w'),separators=(',',':'))
    with Pool(2) as p:
        for k in p.imap_unordered(sheet,sys.argv[1:] or list(SKETCH)+PAINTED):print(k,os.path.getsize(OUTB+k+'.webp')//1024,os.path.getsize(OUT+'item-'+k+'.webp')//1024,'KB',flush=True)
