"""Boomerang sprite, shop icon and carousel title. Run after boomerang.py."""
import cairocffi as cairo,math,json,sys
from boomerang import *
def canvas(w,h,s):
    sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,int(w*s),int(h*s));c=cairo.Context(sf);c.scale(s,s);c.set_line_join(cairo.LINE_JOIN_ROUND);c.set_line_cap(cairo.LINE_CAP_ROUND);return sf,c
def arr(sf):
    a=np.frombuffer(sf.get_data(),np.uint8).reshape(sf.get_height(),sf.get_stride()//4,4).astype(np.float32)/255;A=a[...,3];rgb=a[...,2::-1]/np.maximum(A,1e-3)[...,None];return np.clip(rgb,0,1),A
def rgb(h):return tuple(float(x) for x in C(h))
INK='#0b1a6e'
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
    sf,c=canvas(BWD,BWD,s);rng=np.random.default_rng(4)
    if border:
        shape(c);c.set_line_width(10);c.set_source_rgba(1,1,1,1);c.stroke_preserve();c.fill()
    shape(c);c.set_source_rgb(*rgb(INK));c.set_line_width(4.6);c.stroke()
    shape(c);c.save();c.clip()
    g=cairo.LinearGradient(8,0,54,0)
    for p,h in((0,'#c9711c'),(.45,'#e8962c'),(.8,'#ffbe55'),(1,'#ffd98a')):g.add_color_stop_rgb(p,*rgb(h))
    c.set_source(g);c.paint()
    for sg in(-1,1):                          # painted bands near each tip, and a chevron on the bend
        c.save();c.translate(30,30);c.scale(1,sg)
        for x0,w,h in((-13.2,3.4,'#fff6e0'),(-9.6,3.6,'#1f7fd6'),(-6.0,2.2,'#fff6e0')):
            c.set_source_rgb(*rgb(h));c.set_line_width(w);c.move_to(x0+3.6,-28);c.line_to(x0-2.4,-6);c.stroke()
        c.restore()
    c.set_source_rgb(*rgb('#1f7fd6'));c.set_line_width(3);c.move_to(35,18);c.line_to(47,30);c.line_to(35,42);c.stroke()
    # bevel: lit outer edge, darker inner edge, then grain hatching like the rest of the notebook art
    shape(c);c.set_source_rgba(1,.96,.8,.75);c.set_line_width(1.1);c.save();c.translate(-1.9,0);shape(c);c.stroke();c.restore()
    c.set_source_rgba(.42,.16,.03,.42);c.set_line_width(3.2);c.save();c.translate(1.4,0);
    c.move_to(9,14);c.curve_to(22,18,31,23,33.5,30);c.curve_to(31,37,22,42,9,46);c.stroke();c.restore()
    for i in range(34):
        x,y=rng.uniform(6,54),rng.uniform(5,55);l=rng.uniform(3,8);a=(.32 if y<30 else -.32)+(0 if x<34 else (1.0 if y<30 else -1.0))
        c.set_source_rgba(.35,.12,.02,rng.uniform(.18,.42));c.set_line_width(rng.uniform(.35,.7));c.move_to(x,y);c.line_to(x+l*math.cos(a),y+l*math.sin(a));c.stroke()
    c.restore();return arr(sf)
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
GL={ # stroke letters on a 0..1 x 0..1 box: width, strokes
 'B':(.70,[[(.08,.02),(.10,.98)],[(.08,.04),(.42,.02),(.60,.14),(.58,.34),(.40,.46),(.12,.48)],[(.12,.48),(.46,.48),(.67,.62),(.64,.84),(.42,.97),(.10,.97)]]),
 'O':(.86,[[(.43,.02),(.18,.10),(.05,.36),(.07,.68),(.24,.93),(.46,.98),(.70,.90),(.83,.62),(.80,.30),(.65,.08),(.43,.02)]]),
 'M':(.98,[[(.07,.98),(.15,.03)],[(.15,.03),(.48,.66)],[(.48,.66),(.84,.02)],[(.84,.02),(.92,.98)]]),
 'E':(.60,[[(.56,.03),(.08,.04),(.08,.97),(.58,.95)],[(.09,.49),(.50,.47)]]),
 'R':(.72,[[(.08,.98),(.08,.04)],[(.08,.04),(.44,.02),(.63,.16),(.60,.38),(.42,.51),(.10,.53)],[(.36,.53),(.68,.98)]]),
 'A':(.82,[[(.04,.98),(.42,.0)],[(.42,.0),(.80,.97)],[(.18,.65),(.68,.63)]]),
 'N':(.78,[[(.08,.98),(.10,.03)],[(.10,.03),(.70,.96)],[(.70,.96),(.71,.02)]]),
 'G':(.84,[[(.74,.16),(.50,.02),(.22,.10),(.06,.38),(.08,.70),(.26,.94),(.50,.97),(.76,.84),(.77,.55)],[(.77,.55),(.48,.56)]])}
def title(text='BOOMERANG'):
    s=6;W,H=212,48;cap=21;x=9.5;y0=9;rng=np.random.default_rng(9);P=[];gap=6.2
    for i,ch in enumerate(text):
        w,st=GL[ch];dy=rng.uniform(-.9,.9);P.append((x,y0+dy,st));x+=w*cap*.88+gap
    W=int(x+9)
    def strokes(c,lw):
        c.set_line_width(lw)
        for ox,oy,st in P:
            for q in st:
                pts=[(ox+a*cap*.88,oy+b*cap) for a,b in q];c.move_to(*pts[0])
                if len(pts)<4:[c.line_to(*p) for p in pts[1:]]
                elif ch_curvy(q):
                    for j in range(len(pts)-1):
                        p0=pts[j-1] if j else pts[0];p1,p2=pts[j],pts[j+1];p3=pts[j+2] if j+2<len(pts) else p2
                        c.curve_to(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,*p2)
                else:[c.line_to(*p) for p in pts[1:]]
                c.stroke()
    def ch_curvy(q):return q!=GL['E'][1][0]
    sf,c=canvas(W,H,s);ex=[(i*.5,i*.62) for i in range(9)]       # extrusion direction: right-down
    def layer(lw,col,offs,a=1):
        c.set_source_rgba(*(rgb(col) if isinstance(col,str) else (0,0,0)),a) if isinstance(col,str) else c.set_source(col)
        for ox,oy in offs:c.save();c.translate(ox,oy);strokes(c,lw);c.restore()
    c.push_group();layer(14,'#000000',[(p[0]+2.6,p[1]+4.6) for p in ex]);c.pop_group_to_source();c.paint_with_alpha(.48)
    layer(14,'#061046',ex);layer(9.2,'#ffffff',ex)
    g=cairo.LinearGradient(0,y0,0,y0+cap+6);g.add_color_stop_rgb(0,*rgb('#050a1c'));g.add_color_stop_rgb(.35,*rgb('#0a2560'));g.add_color_stop_rgb(1,*rgb('#1070d0'))
    layer(5.6,g,ex[1:]);layer(3.9,'#ffffff',[(0,0)])
    r,a=arr(sf);n=noise(*np.meshgrid(np.arange(a.shape[1])/s,np.arange(a.shape[0])/s),2.0,3)
    pm=np.dstack([r*a[...,None],a]);dx=(n-.5)*.9*s;yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(np.float32);pm=cv2.remap(pm,(xx+dx).astype(np.float32),(yy+dx[::-1]*.6).astype(np.float32),cv2.INTER_LINEAR)
    o=cv2.resize(pm,(W,H),interpolation=cv2.INTER_AREA);A=o[...,3];return Image.fromarray((np.clip(np.dstack([o[...,:3]/np.maximum(A,1e-3)[...,None],A]),0,1)*255+.5).astype(np.uint8))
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
    b=Image.open(OUT+'item.png').crop((0,0,180,180)).resize((4*40,4*40),Image.LANCZOS).rotate(35,Image.BICUBIC,expand=True);tile.alpha_composite(b,(4*92-b.width//2,4*34-b.height//2))
    return tile.resize((128,126),Image.LANCZOS)
if __name__=='__main__':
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
    m=Image.open(OUT+'item.png');m=m.resize((m.width*2,m.height*2),Image.LANCZOS);P.paste(m,(0,0),m);q=t.resize((t.width*3,t.height*3),Image.LANCZOS);P.paste(q,(0,370),q);q=ic.resize((384,378),Image.LANCZOS);P.paste(q,(800,220),q);P.save('/tmp/work/items.png')
