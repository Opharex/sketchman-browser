"""Boomerang sprite, shop icon and carousel title. Run after boomerang.py."""
import cairocffi as cairo,math,json,sys,glob
from boomerang import *
def canvas(w,h,s):
    sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,int(w*s),int(h*s));c=cairo.Context(sf);c.scale(s,s);c.set_line_join(cairo.LINE_JOIN_ROUND);c.set_line_cap(cairo.LINE_CAP_ROUND);return sf,c
def arr(sf):
    a=np.frombuffer(sf.get_data(),np.uint8).reshape(sf.get_height(),sf.get_stride()//4,4).astype(np.float32)/255;A=a[...,3];rgb=a[...,2::-1]/np.maximum(A,1e-3)[...,None];return np.clip(rgb,0,1),A
def rgb(h):return tuple(float(x) for x in C(h))
INK='#0d1f7a'
# ---------------------------------------------------------------- the boomerang
BWD=60                                        # square cell, spins round its centre
def shape(c,g=0):
    """classic bent throwing stick, drawn pointing right; g insets the edge"""
    c.new_path();t=lambda a:(30+a[0],30+a[1])
    out=[(-15.5,-21.5),(-19.5,-15.5),(-3,-10),(9.5,-6),(13.5,0),(9.5,6),(-3,10),(-19.5,15.5),(-15.5,21.5)]
    c.move_to(*t((-18.2,-23.4)))
    c.curve_to(*t((-8,-21.5)),*t((9,-16.5)),*t((16.5,-9.5)))
    c.curve_to(*t((23,-3.5)),*t((23,3.5)),*t((16.5,9.5)))
    c.curve_to(*t((9,16.5)),*t((-8,21.5)),*t((-18.2,23.4)))
    c.curve_to(*t((-23.5,23.8)),*t((-24.5,16.6)),*t((-19.4,15.2)))
    c.curve_to(*t((-11,12.6)),*t((-1,8.5)),*t((3.2,3.8)))
    c.curve_to(*t((5.4,1.2)),*t((5.4,-1.2)),*t((3.2,-3.8)))
    c.curve_to(*t((-1,-8.5)),*t((-11,-12.6)),*t((-19.4,-15.2)))
    c.curve_to(*t((-24.5,-16.6)),*t((-23.5,-23.8)),*t((-18.2,-23.4)));c.close_path()
def boomerang(s=8,border=True):
    """inked like the guns: navy pen, white pencil gaps, white sticker edge, blue-grey shadow"""
    sf,c=canvas(BWD,BWD,s);rng=np.random.default_rng(4);ink=rgb(INK)
    if border:
        c.save();c.translate(2.6,3.4);shape(c);c.set_source_rgba(*rgb('#8fa8ba'),.85);c.set_line_width(7);c.stroke_preserve();c.fill();c.restore()
        shape(c);c.set_line_width(8.4);c.set_source_rgba(*rgb('#f4fbff'),1);c.stroke_preserve();c.fill()
    shape(c);c.set_source_rgb(*ink);c.set_line_width(2.6);c.stroke_preserve();c.fill()
    shape(c);c.save();c.clip()
    # loose white pencil streaks running down each arm, as on the runner's limbs
    for sg in(-1,1):
        c.save();c.translate(30,30);c.scale(1,sg)
        for pts,w,a in(([(-18,-19.6),(-8,-16.8),(3,-12),(9,-6.6)],2.7,.95),([(-13,-15.8),(-3,-12.6),(5,-7)],1.1,.8),([(-20,-21),(-13,-20)],1.0,.7),([(8,-9.5),(11.5,-5),(11.6,-1)],1.6,.7)):
            for k in range(3):
                j=rng.uniform(-.7,.7,(len(pts),2));q=[(x+j[n][0],y+j[n][1]+(k-1)*w*.42) for n,(x,y) in enumerate(pts)]
                c.move_to(*q[0]);[c.line_to(*v) for v in q[1:]];c.set_source_rgba(.93,.96,1,a*rng.uniform(.45,.9));c.set_line_width(w*rng.uniform(.25,.55));c.stroke()
        c.restore()
    # two inked grip bands near the tips
    for sg in(-1,1):
        c.save();c.translate(30,30);c.scale(1,sg)
        for x0 in(-13.4,-9.8):
            c.move_to(x0+3,-24);c.line_to(x0-2.2,-9);c.set_source_rgb(.95,.97,1);c.set_line_width(2.1);c.stroke()
            c.move_to(x0+4.3,-24);c.line_to(x0-.9,-9);c.set_source_rgb(*ink);c.set_line_width(1.0);c.stroke()
        c.restore()
    c.restore()
    r,a=arr(sf)
    # rough the edge up so it reads as hand drawn
    yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(np.float32);ux,uy=(xx/s).astype(np.float32),(yy/s).astype(np.float32)
    mx=(xx+(noise(ux,uy,2.6,3)-.5)*1.3*s).astype(np.float32);my=(yy+(noise(ux,uy,2.6,5)-.5)*1.3*s).astype(np.float32)
    pm=cv2.remap(np.dstack([r*a[...,None],a]).astype(np.float32),mx,my,cv2.INTER_LINEAR);A=pm[...,3]
    return pm[...,:3]/np.maximum(A,1e-3)[...,None],A
def blurred(steps,span):
    """spin blur: average the clean sprite over a short arc"""
    r,a=boomerang(4);pm=np.dstack([r*a[...,None],a]);H=a.shape[0];o=np.zeros_like(pm)
    for i in range(steps):o+=cv2.warpAffine(pm,cv2.getRotationMatrix2D((H/2-.5,H/2-.5),span*(i/(steps-1)-.5),1),(H,H),flags=cv2.INTER_LINEAR)/steps
    return o[...,:3]/np.maximum(o[...,3],1e-3)[...,None],o[...,3]
def to(r,a,w):
    pm=cv2.resize(np.dstack([r*a[...,None],a]).astype(np.float32),(w,w),interpolation=cv2.INTER_AREA);A=pm[...,3];return Image.fromarray((np.clip(np.dstack([pm[...,:3]/np.maximum(A,1e-3)[...,None],A]),0,1)*255+.5).astype(np.uint8))
def item_sheet():
    w=BWD*3;im=Image.new('RGBA',(w*3,w));im.paste(to(*boomerang(),w),(0,0));im.paste(to(*blurred(16,34),w),(w,0))
    r,a=boomerang(8);im.paste(to(np.zeros_like(r),a,w),(w*2,0));im.save(OUT+'item.png');return im
# ---------------------------------------------------------------- title lettering
# The letter faces are lifted from the game's own titles, so this is the real Sketchman hand.
def atlas_image(n):
    v=S[n]['v'];p=glob.glob(D+'assets/Graphics/*/%s_%d.png'%(S[n]['atlas'],v[0]+1))[0]
    return Image.open(p).convert('RGBA').crop((v[1],v[2],v[1]+v[7],v[2]+v[8]))
def faces(n):
    im=atlas_image(n);a=np.array(im.resize((im.width*8,im.height*8),Image.BICUBIC)).astype(int)
    m=((a[...,:3].min(-1)>185)&(a[...,3]>230)).astype(np.uint8);k,lab,st,_=cv2.connectedComponentsWithStats(m,connectivity=4);return lab,st
# letter -> (title, a point inside its box in the 8x image)
SOURCE={'B':('PLS_GrenadeTitle_01',(1261,89)),'O':('PLS_GrenadeTitle_01',(1409,97)),'E':('PLS_GrenadeTitle_01',(1046,105)),
 'R':('PLS_GrenadeTitle_01',(244,98)),'A':('PLS_GrenadeTitle_01',(737,105)),'N':('PLS_GrenadeTitle_01',(561,98)),
 'G':('PLS_GrenadeTitle_01',(74,98)),'M':('PLS_SemiAutoTitle_01',(433,115)),'S':('PLS_SemiAutoTitle_01',(83,102)),'I':('PLS_SemiAutoTitle_01',(630,104)),
 'P':('PLS_PistolTitle_01',(97,110)),'L':('PLS_PistolTitle_01',(1235,117)),'C':('PLS_CloneTitle_01',(890,71)),
 'H':('PLS_ShotgunTitle_01',(322,98)),'T':('PLS_ShotgunTitle_01',(809,105)),'U':('PLS_ShotgunTitle_01',(1270,107)),'D':('PLS_CloneTitle_01',(417,75)),'K':('PLS_ShockwaveTitle_01',(747,103))}
def glyph(ch):
    n,(x,y)=SOURCE[ch];lab,st=faces(n)
    i=min((i for i in range(1,len(st)) if st[i,4]>2000),key=lambda i:abs(st[i,0]-x)+abs(st[i,1]-y))
    x,y,w,h=st[i,:4];return (lab[y:y+h,x:x+w]==i).astype(np.uint8)
def title(text='BOOMERANG'):
    q=8;W,H=212,48;cap=22*q;gap=int(5.4*q);rng=np.random.default_rng(9)
    g=[np.zeros((cap,int(6*q)),np.uint8) if c==' ' else glyph(c) for c in text]
    g=[cv2.resize(a*255,(max(1,round(a.shape[1]*cap/a.shape[0])),cap),interpolation=cv2.INTER_AREA)>127 if a.any() else a>0 for a in g]
    total=sum(a.shape[1] for a in g)+gap*(len(g)-1);pad=int(8*q);W=int(math.ceil((total+2*pad+2*q)/q))
    F=np.zeros((H*q,W*q),np.uint8);x=pad
    for a in g:
        y=int((8.6+rng.uniform(-.7,.7))*q);F[y:y+a.shape[0],x:x+a.shape[1]]|=a.astype(np.uint8);x+=a.shape[1]+gap
    def move(m,dx,dy):return cv2.warpAffine(m,np.float32([[1,0,dx*q],[0,1,dy*q]]),(W*q,H*q))
    def grow(m,r):return (cv2.GaussianBlur((cv2.distanceTransform((m<=127).astype(np.uint8) if m.max()>1 else 1-m,cv2.DIST_L2,5)<=r*q).astype(np.float32),(0,0),.25*q)>.5).astype(np.uint8)
    face=grow(F,.35);side=face|move(face,-.8,-1.0)
    for t in np.linspace(0,1,14):side|=move(face,2.3*t,3.6*t)
    block=grow(side,.7);ring=grow(block,2.3);edge=grow(ring,1.7)
    shadow=move(edge,2.2,4.6)
    rgbo=np.zeros((H*q,W*q,3),np.float32);al=np.zeros((H*q,W*q),np.float32)
    def put(m,col,alpha=1.):
        nonlocal rgbo,al
        sa=cv2.GaussianBlur(m.astype(np.float32),(0,0),.22*q)*alpha
        rgbo,al=over(rgbo,al,np.zeros_like(rgbo)+col,sa)
    put(shadow,C('#22211c'),.46);put(edge,C('#070b3c'));put(ring,C('#fbfdff'));put(block,C('#050b36'))
    yy=np.mgrid[0:H*q,0:W*q][0].astype(np.float32)/q
    grad=ramp(np.clip((yy-9)/25,0,1),[(0,C('#03040c')),(.3,C('#07163f')),(.62,C('#0b3f8c')),(1,C('#0f72d2'))])
    rgbo,al=over(rgbo,al,grad,cv2.GaussianBlur(side.astype(np.float32),(0,0),.22*q))
    put(face,C('#ffffff'))
    pm=np.dstack([rgbo*al[...,None],al]).astype(np.float32);o=cv2.resize(pm,(W,H),interpolation=cv2.INTER_AREA);A=o[...,3]
    return Image.fromarray((np.clip(np.dstack([o[...,:3]/np.maximum(A,1e-3)[...,None],A]),0,1)*255+.5).astype(np.uint8))
# ---------------------------------------------------------------- shop icon
def compose_pose(k,frame,upper,fore,hold=None,spin=0,layers=LAYERS):
    """same draw order as the game (dist/boomerang.js), for stills"""
    sh=Image.open(OUT+k+'.webp').convert('RGBA');rig=json.load(open(OUT+'rig.json'));q=2;M=40*q
    out=Image.new('RGBA',(FW*q+2*M,FH*q+2*M));sx,sy=rig['shoulders'][frame];e=(sx+L*math.cos(upper),sy+L*math.sin(upper));h=(e[0]+L*math.cos(fore),e[1]+L*math.sin(fore))
    def part(p,j,off=(0,0)):
        cell=sh.crop(((p*4+j)*PW*q,FH*3*q,((p*4+j)+1)*PW*q,(FH*3+PH)*q));o,a=((sx,sy),upper) if p==0 else (e,fore)
        big=Image.new('RGBA',(160,160));big.paste(cell,(80-PX*q,80-PY*q));big=big.rotate(-math.degrees(a),Image.BICUBIC)
        out.alpha_composite(big,(int(round((o[0]+off[0])*q+M-80)),int(round((o[1]+off[1])*q+M-80))))
    for j in(0,1):
        for p in(0,1):part(p,j,SH if j==0 else(0,0))
    out.alpha_composite(sh.crop((frame%COLS*FW*q,frame//COLS*FH*q,(frame%COLS+1)*FW*q,(frame//COLS+1)*FH*q)),(M,M))
    if hold:
        b=Image.open(OUT+'item.png').crop((0,0,180,180)).resize((120,120),Image.LANCZOS).rotate(-math.degrees(spin),Image.BICUBIC)
        out.alpha_composite(b,(int(h[0]*q+hold[0]*q+M-60),int(h[1]*q+hold[1]*q+M-60)))
    for j in(2,3):
        for p in(0,1):part(p,j)
    return out
def icon():
    I=np.stack([np.pad(orig(f'STR_ICO_Weapon{x}_01').astype(np.float32),((0,126-orig(f'STR_ICO_Weapon{x}_01').shape[0]),(0,0),(0,0)),mode='edge') for x in 'ABCDE'])
    # background tile: brightest-orange consensus of the five gun icons, holes patched
    L_=I[...,:3].min(-1);sat=I[...,:3].max(-1)-L_;ok=(sat>150)&(I[...,0]>215)&(I[...,2]<70);cnt=ok.sum(0);bg=np.median(I,0)
    acc=(I*ok[...,None]).sum(0)/np.maximum(cnt,1)[...,None];inside=np.zeros(cnt.shape,bool);inside[10:107,11:107]=True
    tile=np.where((inside&(cnt>0))[...,None],acc,bg);hole=(inside&(cnt==0)).astype(np.uint8)
    t=cv2.inpaint(tile[...,:3].astype(np.uint8),cv2.dilate(hole,disk(2)),3,cv2.INPAINT_TELEA);tile=np.dstack([t,bg[...,3:]]).astype(np.uint8)
    tile=Image.fromarray(tile).resize((128*4,126*4),Image.BICUBIC)
    man=compose_pose('default',0,math.radians(12),math.radians(-24));a=np.array(man).astype(np.float32)/255;lum=a[...,:3]@[.3,.55,.15]
    t=np.clip((lum-.16)/.75,0,1)[...,None];col=C('#3a0d02')*(1-t)+C('#fffaf0')*t;a=np.dstack([col,a[...,3]]);man=Image.fromarray((a*255).astype(np.uint8))
    bb=man.getbbox();man=man.crop(bb);f=4*80/ (man.height/1)*1.0;man=man.resize((int(man.width*f),int(man.height*f)),Image.LANCZOS)
    tile.alpha_composite(man,(int(4*8),int(4*21)))
    st=np.array(Image.open(OUT+'item.png').crop((0,0,180,180))).astype(np.float32)/255;tt=np.clip((st[...,:3]@[.3,.55,.15]-.16)/.75,0,1)[...,None]
    st=Image.fromarray((np.dstack([C('#3a0d02')*(1-tt)+C('#fffaf0')*tt,st[...,3]])*255).astype(np.uint8))
    b=st.resize((4*42,4*42),Image.LANCZOS).rotate(35,Image.BICUBIC,expand=True);tile.alpha_composite(b,(4*92-b.width//2,4*34-b.height//2))
    return tile.resize((128,126),Image.LANCZOS)
if __name__=='__main__':
    os.makedirs(D+'mode-art',exist_ok=True)
    title('CLASSIC').save(D+'mode-art/title-classic.png');title('OOPS ALL BOMBS').save(D+'mode-art/title-bombs.png');title('THE ERASER').save(D+'mode-art/title-eraser.png')
    item_sheet();t=title();ic=icon();print(t.size)
    G=D+'assets/Graphics/BMR_Boomerang/';os.makedirs(G,exist_ok=True)
    A=Image.new('RGBA',(256,192));A.paste(t,(0,0));A.paste(ic,(0,56));A.save(G+'BMR_Boomerang_1.png')
    J=json.load(open(D+'assets/sprites.json'));w,h=t.size
    J['PLS_BoomerangTitle_01']={'atlas':'BMR_Boomerang','v':[0,0,0,w,h,264,72,w,h,0,0,(264-w)//2,14,0,0]}
    J['STR_ICO_WeaponK_01']={'atlas':'BMR_Boomerang','v':[0,0,56,128,182,132,132,128,126,0,0,4,5,0,1]}
    raw=open(D+'assets/sprites.json').read();json.dump(J,open(D+'assets/sprites.json','w'),separators=(',',':') if ', ' not in raw[:300] else None)
    for d in('shop-art','icons'):
        c=Image.new('RGBA',(132,132));c.paste(ic,(4,5));c.save(D+d+'/STR_ICO_WeaponK_01.png')
    P=Image.new('RGB',(1300,620),(232,234,218))
    m=Image.open(OUT+'item.png');m=m.resize((m.width*2,m.height*2),Image.LANCZOS);P.paste(m,(0,0),m);q=t.resize((t.width*3,t.height*3),Image.LANCZOS);P.paste(q,(0,370),q);q=ic.resize((384,378),Image.LANCZOS);P.paste(q,(800,220),q);P.save('/tmp/look/items.png')
