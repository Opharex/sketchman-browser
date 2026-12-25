"""Paints the notebook intro art: desk, sketchbook cover and spiral rings.

Run from the repo root: python3 -B tools/skin-art/make_intro_art.py
Doodles are inked from the game's own sprites; colours follow the menu's
SCN_NoteBook* strips so the desk matches the edge of every menu page."""
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter,map_coordinates
sys.path.insert(0,str(Path(__file__).parent))
from boomerang_items import atlas_image
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'dist/intro'
rng=np.random.default_rng(7)
def noise(h,w,sy,sx):
    n=gaussian_filter(rng.standard_normal((h,w)),(sy,sx),mode='wrap');return (n-n.mean())/n.std()
def lerp(a,b,t):return np.asarray(a,float)*(1-t[...,None])+np.asarray(b,float)*t[...,None]
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)

def desk(w=1640,h=1120):
    y,x=np.mgrid[0:h,0:w].astype(float)
    warp=noise(h,w,60,260)*16+noise(h,w,16,120)*3
    rows=gaussian_filter(rng.standard_normal(h+400),1.3);rows/=rows.std()
    broad=gaussian_filter(rng.standard_normal(h+400),14);broad/=broad.std()
    at=y+warp+200
    fine=np.interp(at.ravel(),np.arange(h+400),rows).reshape(h,w)
    wide=np.interp(at.ravel(),np.arange(h+400),broad).reshape(h,w)
    fibre=noise(h,w,.6,26)
    t=.5+.13*fine+.16*wide+.10*fibre
    # lit from the upper left, as on the menu strips
    light=1.08-.42*np.clip((x/w)*.8+(y/h)*.35,0,1)
    c=lerp((150,62,22),(214,112,46),np.clip(t,0,1))*light[...,None]
    pores=smooth((noise(h,w,.55,11)-1.75)*1.6)*smooth(noise(h,w,40,90)*.6+.5)
    c*=1-.42*pores[...,None]
    for py in (252,664):                                   # plank joints
        d=np.abs(y-(py+warp*.12));c*=(1-.62*np.exp(-(d/1.6)**2))[...,None];c+=(16*np.exp(-((y-py-4)/2)**2))[...,None]
    im=Image.fromarray(np.clip(c,0,255).astype('uint8'))
    props(im);im.save(OUT/'desk.jpg',quality=84,optimize=True,progressive=True)

def rough(points,amount,step=7):
    out=[]
    for (x0,y0),(x1,y1) in zip(points,points[1:]+points[:1]):
        n=max(1,int(np.hypot(x1-x0,y1-y0)/step))
        for i in range(n):out.append((x0+(x1-x0)*i/n+rng.normal(0,amount),y0+(y1-y0)*i/n+rng.normal(0,amount)))
    return out
def shape(size,points,fill,outline=(12,22,56),width=5,amount=.7,s=3):
    """Antialiased wobbly polygon with a double-struck pen outline."""
    im=Image.new('RGBA',(size[0]*s,size[1]*s));d=ImageDraw.Draw(im)
    p=[(x*s,y*s) for x,y in rough(points,amount)];d.polygon(p,fill=fill)
    if width:
        for _ in range(2):
            q=[(x*s,y*s) for x,y in rough(points,amount*1.5)];d.line(q+q[:2],fill=outline,width=int(width*s*.6),joint='curve')
    return im.resize(size,Image.LANCZOS)
def hatch(im,mask,color,gap,angle,alpha,width=1):
    w,h=im.size;s=2;l=Image.new('L',(w*s,h*s));d=ImageDraw.Draw(l);r=w+h;c,sn=np.cos(angle),np.sin(angle)
    for k in np.arange(-r,r,gap):
        k+=rng.normal(0,gap*.25);a=rng.uniform(-.1,.1)*r
        d.line([((w/2-sn*k-c*r+a)*s,(h/2+c*k-sn*r)*s),((w/2-sn*k+c*r)*s,(h/2+c*k+sn*r)*s)],fill=int(alpha*rng.uniform(.5,1)),width=width*s)
    l=l.resize((w,h),Image.LANCZOS);l=Image.fromarray((np.asarray(l)/255.*np.asarray(mask)/255.*255).astype('uint8'));im.paste(Image.new('RGBA',(w,h),color+(255,)),(0,0),l)
def props(im):
    # pencil, sketched in the game's thick navy line with a white sticker edge
    P=Image.new('RGBA',(430,64))
    for pts,fill in ([[(4,14),(40,14),(40,50),(4,50)],(222,70,66,255)],[[(40,14),(66,14),(66,50),(40,50)],(186,198,214,255)],[[(66,14),(344,14),(344,50),(66,50)],(246,186,40,255)],[[(344,14),(400,32),(344,50)],(243,214,166,255)],[[(383,26),(403,32),(383,38)],(28,40,92,255)]):
        P.alpha_composite(shape(P.size,pts,fill,width=4))
    d=ImageDraw.Draw(P);d.line([(70,26),(342,26)],fill=(255,226,120,255),width=5);d.line([(70,41),(342,41)],fill=(206,136,20,255),width=5);d.line([(50,16),(50,48)],fill=(110,124,150,255),width=2);d.line([(58,16),(58,48)],fill=(110,124,150,255),width=2)
    E=Image.new('RGBA',(150,96));E.alpha_composite(shape(E.size,[(10,22),(128,10),(140,66),(22,82)],(244,244,238,255),width=4));E.alpha_composite(shape(E.size,[(10,22),(74,15.5),(86,73),(22,82)],(36,116,214,255),width=4))
    for art,ang,at in ((P,-63,(1290,470)),(E,-14,(136,756))):
        art=art.rotate(ang,Image.BICUBIC,expand=True);a=art.getchannel('A')
        edge=a.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(.8))
        sh=Image.new('L',im.size);sh.paste(edge,(at[0]+10,at[1]+13));sh=sh.filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.62));im.paste((38,10,2),(0,0),sh)
        im.paste((250,248,238),at,edge);im.paste(art,at,art)

def ink(name,scale,angle=0,flip=False):
    """Reads a sprite's dark line work as an ink alpha mask."""
    a=np.asarray(atlas_image(name).convert('RGBA')).astype(float)
    lum=a[...,:3]@(.3,.59,.11);m=np.clip((178-lum)/120,0,1)*a[...,3]/255
    im=Image.fromarray((m*255).astype('uint8'));
    if flip:im=im.transpose(Image.FLIP_LEFT_RIGHT)
    im=im.resize((round(im.width*scale),round(im.height*scale)),Image.LANCZOS);return im.rotate(angle,Image.BICUBIC,expand=True)

def lettering(text):
    """The menu's glyph atlas with the same navy, cream and red outlines."""
    src=(ROOT/'dist/menu-font-data.js').read_text();G=json.loads(src[src.index('{',src.index('MENU_GLYPHS')):src.rindex('}')+1])
    font=Image.open(ROOT/'dist/assets/Graphics/Fonts/S1_Dialogs22_1.png').convert('RGBA')
    w=sum(G.get(c,{}).get('advance',12) for c in text)+24;m=Image.new('RGBA',(w,62));x=12
    for c in text:
        g=G.get(c)
        if g:m.alpha_composite(font.crop((g['x'],g['y'],g['x']+g['w'],g['y']+g['h'])),(x-4,8));x+=g['advance']
        else:x+=12
    S=4;m=m.resize((w*S,62*S),Image.LANCZOS);a=np.asarray(m.getchannel('A')).astype(float);out=Image.new('RGBA',m.size)
    from scipy.ndimage import distance_transform_edt
    dist=distance_transform_edt(a<128)/S
    for r,col in ((6,(16,43,82)),(4,(255,253,233)),(2,(138,21,28))):
        al=(np.clip((r+.4-dist)*S*.5+.5,0,1)*255).astype('uint8');out.paste(col+(255,),(0,0),Image.fromarray(al))
    out.alpha_composite(m);return out

def cover(W=946,H=621):
    y,x=np.mgrid[0:H,0:W].astype(float)
    t=.52+.10*noise(H,W,40,120)+.09*noise(H,W,1.2,34)+.05*noise(H,W,.8,.8)-.25*(x/W-.4)-.18*(y/H-.4)
    c=lerp((8,62,150),(30,132,232),np.clip(t,0,1))
    im=Image.fromarray(np.clip(c,0,255).astype('uint8')).convert('RGBA');full=Image.new('L',(W,H),255)
    hatch(im,full,(120,196,255),17,-1.02,52);hatch(im,full,(6,38,104),29,-.98,60)
    # darker spine under the rings
    sp=np.clip((74-y)/6+rng.standard_normal((H,W))*.25+gaussian_filter(rng.standard_normal((H,W)),(2,5))*4,0,1)*.62
    im.paste((8,28,78,255),(0,0),Image.fromarray((sp*255).astype('uint8')))
    # white-pen doodles of the game's cast
    for n,s,a,p in (('CHR_RunNGun_05',1.75,5,(34,372)),('HAZ_Crate_01',1.2,-9,(312,452)),('HAZ_Saw_01',1.25,0,(752,88)),('HAZ_AirMine_01',1.2,12,(58,88)),('CHR_JumpNBow_01',1.6,-6,(716,374)),('ENM_EnemyKnife_Attack_03',1.45,0,(512,428)),('CHR_Jump_05',1.2,8,(330,76)),('BUL_GrenadeArrow_01',1.3,-24,(520,112))):
        m=ink(n,s,a);im.paste((236,247,255,255),p,m.point(lambda v:int(v*.92)))
    # taped paper label
    L=Image.new('RGBA',(560,214));L.alpha_composite(shape(L.size,[(14,18),(546,10),(550,196),(10,204)],(247,244,228,255),width=5,amount=.6))
    d=ImageDraw.Draw(L)
    for k in range(52,190,26):d.line([(24,k),(538,k-6)],fill=(150,196,214,255),width=2)
    T=lettering('SKETCHBOOK');k=470/T.width;T=T.resize((470,round(T.height*k)),Image.LANCZOS);L.alpha_composite(T,(45,50))
    # a pen underline struck twice
    s=3;U=Image.new('RGBA',(560*s,214*s));u=ImageDraw.Draw(U)
    for j in range(3):u.line([((92+i*4.6)*s,(162+j*4+3*np.sin(i/9+j)+rng.normal(0,.5))*s) for i in range(82)],fill=(20,44,110,255),width=3*s,joint='curve')
    L.alpha_composite(U.resize(L.size,Image.LANCZOS))
    L=L.rotate(2.6,Image.BICUBIC,expand=True);at=(188,206)
    sh=Image.new('L',(W,H));sh.paste(L.getchannel('A'),(at[0]+5,at[1]+8));im.paste((3,20,60,255),(0,0),sh.filter(ImageFilter.GaussianBlur(6)).point(lambda v:int(v*.55)));im.alpha_composite(L,at)
    for p,a in (((170,188),38),((668,190),-36)):
        tp=shape((124,44),[(4,6),(120,4),(121,38),(3,40)],(252,226,130,205),width=0,amount=1.2).rotate(a,Image.BICUBIC,expand=True);im.alpha_composite(tp,p)
    # worn edge: pale scuffs, navy rim, rounded lower corners
    ex=np.minimum.reduce([x,W-1-x,H-1-y]);scuff=smooth((3.2-ex+noise(H,W,2.4,2.4)*1.6+noise(H,W,16,16)*1.4)/5)*.6
    im.paste((188,214,240,255),(0,0),Image.fromarray((scuff*255).astype('uint8')))
    r=22;dx=np.maximum(0,np.maximum(r-x,x-(W-1-r)));dy=np.maximum(0,y-(H-1-r));corner=np.where(dy>0,np.hypot(dx,dy),0);im.putalpha(Image.fromarray((np.clip(r-corner+.5,0,1)*255).astype('uint8')))
    im.save(OUT/'cover.webp',quality=88,method=6)
    # inside of the board
    t=.5+.07*noise(H,W,30,60)+.06*noise(H,W,.8,.8);c=lerp((150,116,74),(196,160,110),np.clip(t,0,1))
    k=Image.fromarray(np.clip(c,0,255).astype('uint8')).convert('RGBA');k.putalpha(im.getchannel('A'));k.resize((473,311),Image.LANCZOS).save(OUT/'cover-back.webp',quality=80,method=6)

RINGS=[50+37.1*i for i in range(24)]
def rings(W=960,H=64,s=4):
    """Twin black wire loops, spaced like SCN_NoteBookTop_01. y=22 is the paper's edge."""
    im=Image.new('RGBA',(W*s,H*s));d=ImageDraw.Draw(im)
    for x in RINGS:
        d.ellipse([(x-7)*s,41*s,(x+7)*s,55*s],fill=(24,14,14,255))
        for o in (-5,5):
            lean=(480-x)/480*2.5
            pts=[((x+o+lean*np.sin(a)+2.6*np.cos(a)*np.sign(o))*s,(26-21*np.sin(a) if a<np.pi*.5 else 5+ (a-np.pi*.5)/(np.pi*.5)*44)*s) for a in np.linspace(0,np.pi,40)]
            d.line(pts,fill=(16,15,20,255),width=int(4.6*s),joint='curve')
            d.line([(px-1.0*s,py) for px,py in pts[10:36]],fill=(176,182,196,255),width=int(1.3*s),joint='curve')
    im.resize((W,H),Image.LANCZOS).save(OUT/'rings.png')
if __name__=='__main__':
    OUT.mkdir(exist_ok=True);desk();cover();rings()
