"""Stapler, Steel Ruler and Rubber Band Glove in every skin, plus carousel titles and shop icons.
Run after boomerang_items.py. Writes dist/desk/<skin>.webp: one row per part, finished art on the left and its
flat shadow on the right (cells mirrored in dist/desk-art.js), and assets/Graphics/BMR_Boomerang/BMR_Boomerang_2.png."""
import sys,os
import boss_parts as bp
from boss_parts import *
from boomerang_items import title,compose_pose
from make_pencil import tinted
OUTD=D+'desk/';s=Z
# name: width, height, pivot x, pivot y, output scale
PARTS=dict(top=(128,48,22,32,3),base=(128,34,22,12,3),ruler=(136,34,24,17,3),glove=(58,50,14,25,6),giant=(196,172,40,90,3))
for n,(w,h,px,py,q) in PARTS.items():bp.CELLS[n]=(w,h,px,py)
TX=dict(top=(20,30),base=(60,95),ruler=(15,60),glove=(140,40),giant=(30,120))
def oval(cx,cy,rx,ry,a0=0,a1=360,n=30):return [(cx+rx*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+ry*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def curve(p,n=10):
    """smooth closed outline through the points"""
    p=np.array(p,float);N=len(p);o=[]
    for i in range(N):
        a,b,c,d=p[i-1],p[i],p[(i+1)%N],p[(i+2)%N]
        for t in np.arange(n)/n:o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return o
def smooth_line(p,n=8):
    p=np.array([p[0]]+list(p)+[p[-1]],float);o=[]
    for i in range(1,len(p)-2):
        a,b,c,d=p[i-1:i+3]
        for t in np.arange(n)/n:o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return o+[tuple(p[-2])]
def fist(k):
    """boxing glove pointing along +x, wrist at the pivot"""
    q=lambda l:[(x*k,y*k) for x,y in l]
    body=curve(q([(7,-8.5),(13,-12.5),(22,-13),(30,-10.5),(33.5,-3),(33,5),(28.5,10.5),(20,12),(11,10.5),(6,7.5)]))
    thumb=curve(q([(9,-9),(14,-15),(21,-17.5),(27,-15),(26.5,-10),(20,-8.5),(14,-6)]))
    cuff=q([(-7,-8.2),(6.5,-7.6),(6.5,7.6),(-7,8.2)])
    return body,thumb,cuff
def shape_of(n):
    if n=='top':return [([(-9,-12),(8,-15),(40,-16.5),(74,-17.5),(88,-15.5),(93,-9),(92,-3),(-8,-3),(-12,-7)],1.6),([(4,-4),(91,-4),(91,1.6),(4,1.6)],.8)]
    if n=='base':return [([(-12,1),(90,3.2),(96,3.6),(96,8),(88,9.4),(-8,9.4),(-13,6)],1.2),([(-10,8),(6,8),(5,12.5),(-9,12.5)],1),([(74,8),(92,8),(91,12.5),(75,12.5)],1)]
    if n=='ruler':return [([(-16,-7.6),(104,-7.6),(104,7.6),(-16,7.6)],.9)]
    b,t,c=fist(1 if n=='glove' else 4.1);r=.8 if n=='glove' else 2;return [(b,r),(t,r),(c,r)]
def detail(n):
    if n=='top':return [([(6,-3.4),(90,-3.4)],1.3),([(22,-9.4),(72,-10.2)],1.2),([(84,-14),(84,-4)],1.2),(oval(0,-7.4,2.6,2.6),1.2),([(12,-.6),(86,-.6)],.7)],[([(12,-13.2),(70,-15.2)],1.5),([(87,-12.5),(88.6,-7)],1.2)]
    if n=='base':return [([(4,6.4),(74,6.9)],1.0),([(80,3.2),(80,7.4)],1.1),([(83.5,5),(91,5.2)],1.6)],[([(8,3.8),(66,4.8)],1.0)]
    if n=='ruler':
        o=[([(-3,-7.6),(-3,-7.6+(8.2 if i%10==0 else 6 if i%5==0 else 3.8))],1.05 if i%5==0 else .8) for i in [0]];o=[]
        for i in range(0,31):x=2+i*3.3;o.append(([(x,-8),(x,-8+(8.8 if i%10==0 else 6.4 if i%5==0 else 4.0))],1.15 if i%5==0 else .8))
        return o+[(oval(-10,0,2.7,2.7),1.5),([(-4,5),(100,5)],.7)],[([(4,3),(60,3)],1.2),([(68,3),(80,3)],1.2)]
    k=1 if n=='glove' else 4.1;q=lambda l:smooth_line([(x*k,y*k) for x,y in l]);w=1. if n=='glove' else 2.6
    b,t,c=fist(k)
    det=[(q([(9.2,-8.6),(13,-7.0),(20.2,-8.2),(26.8,-10.2)]),1.3*w),(q([(27.5,-6.4),(30.8,-6),(33,-4.6)]),.9*w),(q([(27.8,.2),(31,.4),(33.6,.6)]),.9*w),(q([(26.4,6),(29,6.6),(31,7.4)]),.9*w),(q([(6.6,-7.8),(6.6,7.8)]),1.4*w),(q([(2.6,-7.8),(2.6,7.8)]),.9*w)]
    if n=='giant':
        for i in range(4):y=-5.4+i*3.6;det.append((q([(-5,y-1.4),(1,y+1.4)]),1.7*w*.6));det.append((q([(-5,y+1.4),(1,y-1.4)]),1.7*w*.6))
        det+=[(q([(12,8.4),(18,9.7),(24,9.2)]),1.6)]
    return det,[(q([(15,-14),(19,-15.4),(23,-14.6)]),1.5*w),(q([(25.5,-9.4),(28.6,-8.4)]),1.4*w)]+([(q([(12,-9.6),(16,-10.8)]),1.2*w)] if n=='giant' else [])
LIGHT=dict(bare_bones='#f7efd9',scrap_reaper='#e4e8ec',chain_ninja='#eef0f3',moon_blade='#e9f3f5',yellow_jacket='#eceef0',shadow='#8d93ad',jungle_camo='#e6dcb4',royal_gold='#fff3c8',obsidian_ember='#b9aaa4',frost_runner='#f0fbff',deep_ocean='#c9f2f0',cosmic_drifter='#e6d8ff',neon_synthwave='#ffe0fa',toxic_lime='#eeffd0',sunset_blaze='#ffe9c4',default='#f4f9ff',crimson_bolt='#ffeef0')
def paint(k,n):
    w,h,px,py,Q=PARTS[n];cols=sketch_cols(k) if k in SKETCH else None;x,y=grid(n);d=sdf(poly(n,shape_of(n))).astype(np.float32)
    det,gl=detail(n);det=lines(n,det);gl=lines(n,gl);o=layers_from(k,d,x,y,TX[n],det,gl,cols);rgb,a=o['fill']
    dark=C('#07070b') if k=='shadow' else cols[0] if k in SKETCH else C(STYLE[k][0]);light=C(LIGHT[k])
    edge=np.clip((-d-(1.1 if k in SKETCH else .25)*s)/(.5*s),0,1)
    def steel(where,lo=.62,hatch=.10):
        """brushed metal in the skin's own light colour"""
        nonlocal rgb
        g=noise(x*.12,y*2.6,1.2,11);u=np.clip((y-y[where].min())/max(1,np.ptp(y[where])),0,1) if where.any() else y*0
        sh=1-(1-lo)*ss(.35,1,u)-hatch*ss(.55,.8,g);m=light*sh[...,None]+dark*((1-sh)[...,None])*.75
        m=m+gl[...,None]*(1-m)*.8;q=(where*edge*(1-det*.95))[...,None];base=dark if k!='shadow' else C('#1b1d29')
        rgb=rgb*(1-(where*edge)[...,None])+(m*(1-det[...,None]*.95)+base*det[...,None]*.95)*(where*edge)[...,None]
    if n=='top':steel(y>-3.0)
    if n=='base':steel((y<8.7)|(x>94),.55)
    if n=='ruler':steel(np.ones_like(d,bool),.70,.12)
    if n in('glove','giant'):
        kf=1 if n=='glove' else 4.1;steel(x<6.2*kf,.72,.05)
        # one soft round shade under the knuckles keeps the fist from looking flat
        sh=ss(4*kf,13*kf,y+.18*x)*(x>6.6*kf)*edge*.30;rgb=rgb*(1-sh[...,None])+dark*sh[...,None]
        hi=np.exp(-(((x-20*kf)/(8*kf))**2+((y+7.6*kf)/(3.4*kf))**2))*(x>7*kf)*edge*(.34 if k!='shadow' else .16);rgb=rgb*(1-hi[...,None])+hi[...,None]
    o['fill']=(rgb.astype(np.float32),a);H,W=d.shape;R=np.zeros((H,W,3),np.float32);A=np.zeros((H,W),np.float32)
    for l in('rim','outline','fill'):R,A=over(R,A,*o[l])
    im=lambda q:Image.fromarray(down(np.asarray(q[0],np.float32),np.asarray(q[1],np.float32),Q))
    return im((R,A)),im(o['shadow'])
def make(k):
    W=max(p[0]*p[4] for p in PARTS.values());H=sum(p[1]*p[4] for p in PARTS.values());sheet=Image.new('RGBA',(W*2,H));y=0
    for n,p in PARTS.items():
        a,b=paint(k,n);sheet.paste(a,(0,y));sheet.paste(b,(W,y));y+=p[1]*p[4]
    sheet.save(OUTD+k+'.webp',quality=91,alpha_quality=96,method=6);return k
def cut(k,n):
    y=0;im=Image.open(OUTD+k+'.webp').convert('RGBA')
    for m,p in PARTS.items():
        if m==n:return im.crop((0,y,p[0]*p[4],y+p[1]*p[4]))
        y+=p[1]*p[4]
def icon(which):
    I=np.stack([np.pad(orig(f'STR_ICO_Weapon{x}_01').astype(np.float32),((0,126-orig(f'STR_ICO_Weapon{x}_01').shape[0]),(0,0),(0,0)),mode='edge') for x in 'ABCDE'])
    L_=I[...,:3].min(-1);sat=I[...,:3].max(-1)-L_;ok=(sat>150)&(I[...,0]>215)&(I[...,2]<70);cnt=ok.sum(0);bg=np.median(I,0)
    acc=(I*ok[...,None]).sum(0)/np.maximum(cnt,1)[...,None];ins=np.zeros(cnt.shape,bool);ins[10:107,11:107]=True
    tile=np.where((ins&(cnt>0))[...,None],acc,bg);t=cv2.inpaint(tile[...,:3].astype(np.uint8),cv2.dilate((ins&(cnt==0)).astype(np.uint8),disk(2)),3,cv2.INPAINT_TELEA)
    tile=Image.fromarray(np.dstack([t,bg[...,3:]]).astype(np.uint8)).resize((512,504),Image.BICUBIC)
    def put(im,width,cx,cy,rot):im=tinted(im);im=im.crop(im.getbbox());im=im.resize((int(4*width),int(4*width*im.height/im.width)),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True);tile.alpha_composite(im,(int(4*cx-im.width/2),int(4*cy-im.height/2)))
    # like the gun icons: the runner holding it
    man=compose_pose('default',0,math.radians(20),math.radians(-18));man=tinted(man);man=man.crop(man.getbbox());f=4*70/man.height;man=man.resize((int(man.width*f),int(man.height*f)),Image.LANCZOS)
    tile.alpha_composite(man,(4*10,4*30))
    if which=='stapler':put(cut('default','base'),52,82,60,2);put(cut('default','top'),52,80,46,24)
    elif which=='ruler':put(cut('default','ruler'),66,80,44,52)
    else:put(cut('default','giant'),46,84,44,14)
    return tile.resize((128,126),Image.LANCZOS)
if __name__=='__main__':
    os.makedirs(OUTD,exist_ok=True);ks=[a for a in sys.argv[1:] if a!='--cards']
    if not (sys.argv[1:]==['--cards']):
        with Pool(2) as p:
            for k in p.imap_unordered(make,ks or list(SKETCH)+PAINTED):print(k,os.path.getsize(OUTD+k+'.webp')//1024,'KB',flush=True)
    if ks:sys.exit()
    f=D+'assets/sprites.json';raw=open(f).read();J=json.loads(raw);A=Image.new('RGBA',(400,3*182));y=0
    for name,text,which,L in(('Stapler','STAPLER','stapler','M'),('Ruler','STEEL RULER','ruler','N'),('Glove','RUBBER BAND','glove','O')):
        t=title(text);ic=icon(which);w,h=t.size;A.paste(t,(0,y));A.paste(ic,(0,y+52));print(text,t.size)
        J[f'PLS_{name}Title_01']={'atlas':'BMR_Boomerang','v':[1,0,y,w,y+h,max(264,w),72,w,h,0,0,(max(264,w)-w)//2,14,0,0]}
        J[f'STR_ICO_Weapon{L}_01']={'atlas':'BMR_Boomerang','v':[1,0,y+52,128,y+178,132,132,128,126,0,0,4,5,0,1]}
        for d in('shop-art','icons'):c=Image.new('RGBA',(132,132));c.paste(ic,(4,5));c.save(D+d+f'/STR_ICO_Weapon{L}_01.png')
        y+=182
    A.save(D+'assets/Graphics/BMR_Boomerang/BMR_Boomerang_2.png');open(f,'w').write(json.dumps(J,separators=(',',':')) if ', ' not in raw[:300] else json.dumps(J))
