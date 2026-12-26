"""The crew: skins with silhouettes of their own, drawn as inked vector parts on the original skeleton.
Every part lies along +x with its joint at (0,0), in sprite pixels. For legs and feet the sole side is +y.
use(id) picks who the parts belong to."""
import math,cairocffi as cairo
from geo import *
import geo,rig
from paint import over,blur,ss,C,noise
SS=8                                                       # work pixels per sprite pixel
INK='#18151d';CLOTH_D='#3d3a43';METAL='#a9afb8';METAL_L='#e4e8ec';METAL_D='#666b75';GLOVE_L='#c3c6cc';BROWN='#6d5842'
W=1.05                                                    # ink line
CREW={
 'scrap_reaper':dict(name='Scrap Reaper',head='orb',cloth=('#56535b','#7d7a83'),patch=('#7450b8','#a386e0'),strap='#46356e',scarf=('#5c584f','#7d776a','#a49d8e'),arm='gauntlet',glove=('#5d5c64','#85858e'),accent=('#f08020','#ffb45e'),accent2=('#dd3548','#ff7f86'),leg='baggy',ankle='cuff',boot=('#a9afb8','#e4e8ec'),tail=dict(at='neck',length=50),cape='#46356e',cape_l='#8f6fd0'),
 'chain_ninja':dict(name='Chain Ninja',head='hood',cloth=('#5a5a5e','#85858a'),patch=('#d23848','#f4808a'),strap='#3a383f',scarf=('#3aa52a','#76d95c','#8fe873'),arm='steel',glove=('#b9bec5','#e9ecef'),accent=('#d23848','#f4808a'),accent2=('#3aa52a','#76d95c'),leg='patched',ankle='straps',boot=('#b4bac2','#eef0f3'),tail=dict(at='head',length=40),cape='#246b1b',cape_l='#76d95c'),
 'moon_blade':dict(name='Moon Blade',head='split',cloth=('#33303c','#5a5668'),patch=('#36b3ab','#8fe6dd'),strap='#2b2735',scarf=('#8d7bc8','#b9abe6','#cfc4f2'),arm='blade',glove=('#37333f','#5f5a6b'),accent=('#36b3ab','#8fe6dd'),accent2=('#e8894a','#ffc391'),leg='line',ankle='disc',boot=('#c3c8d0','#f3f5f7'),tail=dict(at='neck',length=34),cape='#5d4b9c',cape_l='#b9abe6'),
 'yellow_jacket':dict(name='Yellow Jacket',head='visor',cloth=('#606066','#8b8b91'),patch=('#e6c31c','#fbe778'),strap='#3a383f',scarf=('#7c2433','#b04a58','#cf7683'),arm='slim',glove=('#3b3942','#65626e'),accent=('#e2602e','#ff9c70'),accent2=('#7c2433','#b04a58'),leg='panel',ankle='struts',boot=('#aab0b9','#e4e8ec'),tail=dict(at='neck',length=46),cape='#7c2433',cape_l='#cf7683'),
 'bare_bones':dict(name='Bare Bones',head='skull',cloth=('#eadfc2','#fffaf0'),patch=('#eadfc2','#fffaf0'),strap='#3a332a',scarf=('#eadfc2','#fffaf0','#ffffff'),arm='bone',glove=('#eadfc2','#fffaf0'),accent=('#eadfc2','#fffaf0'),accent2=('#cdbb92','#f0e6cc'),leg='bone',ankle='bone',boot=('#eadfc2','#fffaf0'),tail=None,cape='#2f2b35',cape_l='#6d6878'),
}
T=dict(CREW['scrap_reaper'])
def use(k):T.clear();T.update(CREW[k],id=k)
def rgb(h,f=1.):
    v=C(h);return tuple(float(min(1,x*f)) for x in v)
class Pen:
    """dim darkens the limbs on the far side"""
    def __init__(s,c,dim=1.,w=W):s.c=c;s.dim=dim;s.w=w
    def path(s,p,close=True,smooth=False):
        c=s.c;c.new_path()
        if not smooth:
            c.move_to(*p[0]);[c.line_to(*q) for q in p[1:]]
        else:
            n=len(p);c.move_to(*p[0])
            for i in range(n if close else n-1):
                a,b,d,e=(p[(i-1)%n],p[i],p[(i+1)%n],p[(i+2)%n]) if close else (p[max(i-1,0)],p[i],p[i+1],p[min(i+2,n-1)])
                c.curve_to(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,*d)
        if close:c.close_path()
    def fill(s,p,col,ink=True,smooth=False,w=None,hatch=None,step=1.7,slope=.7,a=.5):
        c=s.c;s.path(p,smooth=smooth);c.set_source_rgb(*rgb(col,s.dim))
        if hatch:
            c.save();c.fill_preserve();c.clip();xs=[q[0] for q in p];ys=[q[1] for q in p];h=max(ys)-min(ys);x=min(xs)-h;i=0
            while x<max(xs)+h:
                j=(math.sin(i*12.9898+len(p))*43758.5)%1;c.move_to(x+j*.8,max(ys)+1);c.line_to(x+h*slope+j,min(ys)-1);c.set_source_rgba(*rgb(hatch,s.dim),a*(.45+.55*j));c.set_line_width(.45+.75*j);c.stroke();x+=step*(.7+.6*j);i+=1
            c.restore()
        else:c.fill()
        if ink:s.path(p,smooth=smooth);s.stroke(w)
    def stroke(s,w=None,col=INK):s.c.set_source_rgb(*rgb(col));s.c.set_line_width(w or s.w);s.c.set_line_join(cairo.LINE_JOIN_ROUND);s.c.set_line_cap(cairo.LINE_CAP_ROUND);s.c.stroke()
    def line(s,p,w=None,col=INK,smooth=False):s.path(p,False,smooth);s.stroke(w,col)
# ---------------------------------------------------------------- limbs
# ---------------------------------------------------------------- bones, for the skin that is nothing else
BONE='#eadfc2';BONE_L='#fffaf0';BONE_D='#c6b287';HOLES=[]
def longbone(p,x0,x1,w0,w1,shaft):
    """a shaft with two knuckles at each end"""
    m=(x0+x1)/2;pts=[(x0+w0*.35,-w0*.30),(x0-w0*.10,-w0*.95),(x0+w0*.75,-w0*1.05),(x0+w0*1.6,-shaft),(m,-shaft*.86),(x1-w1*1.6,-shaft),(x1-w1*.75,-w1*1.05),(x1+w1*.10,-w1*.95),(x1-w1*.30,-w1*.05),(x1+w1*.10,w1*.95),(x1-w1*.75,w1*1.05),(x1-w1*1.6,shaft),(m,shaft*.86),(x0+w0*1.6,shaft),(x0+w0*.75,w0*1.05),(x0-w0*.10,w0*.95),(x0+w0*.35,w0*.30)]
    p.fill(pts,BONE,hatch=BONE_L,smooth=True);p.line([(x0+w0*1.7,shaft*.42),(m,shaft*.30),(x1-w1*1.7,shaft*.42)],.7,BONE_D)
def bone_hand(p,x):
    p.fill([(x-1.6,-2.2),(x+1.8,-3.0),(x+5.4,-2.6),(x+6.6,-.4),(x+5.8,2.2),(x+2.2,3.1),(x-1.6,2.1)],BONE,hatch=BONE_L,smooth=True)
    for y in(-.8,.9):p.line([(x+2.6,y),(x+6,y*.8)],.7)
def bone_foot(p,L):
    p.c.save();p.c.scale(max(.8,min(1.25,L/15.)),1);p.fill([(-3.8,-1.2),(-1.2,-3.4),(3.4,-2.6),(9.6,.4),(14.2,2.4),(14.6,4.6),(12,5.2),(-2.6,5.2),(-4.4,3.2)],BONE,hatch=BONE_L,smooth=True)
    for x in(8.2,10.8):p.line([(x,2.2),(x+2.6,4.4)],.75)
    p.line([(-1.4,1.4),(4,1.0)],.7,BONE_D);p.c.restore()
def ribcage(p,L):
    """Sketchman's own torso, front +y, with a window in the chest: a backbone, a breastbone and ribs with nothing between"""
    u=lambda t:t*L;c=p.c;n=3 if L>25 else 2
    outer=[(-2,-3.6),(u(.10),-4.3),(u(.24),-4.0),(u(.42),-6.0),(u(.64),-8.0),(u(.84),-7.2),(u(.96),-4.0),(L+1,-1.8),(L+1,1.8),(u(.96),4.4),(u(.84),7.8),(u(.64),8.6),(u(.42),6.2),(u(.24),4.0),(u(.10),4.3),(-2,3.6)]
    win=[(u(.40),-2.6),(u(.50),-4.0),(u(.64),-5.2),(u(.80),-4.6),(u(.89),-2.2),(u(.90),2.2),(u(.81),5.2),(u(.64),6.2),(u(.48),4.6),(u(.40),2.4)]
    c.save();p.path(win,True);c.rectangle(-200,-200,400,400);c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD);c.clip();c.set_fill_rule(cairo.FILL_RULE_WINDING);p.fill(outer,BONE,hatch=BONE_L,smooth=True)
    for t in(.12,.24,.34):p.line([(u(t),-2.6),(u(t)+.5,0),(u(t),2.8)],.75)                     # the small of his back
    c.restore();HOLES.append([c.user_to_device(*q) for q in win])
    c.save();p.path(win,True);c.clip()
    for i in range(n):
        x=u(.40+.50*(i+1)/(n+1));q=[(x+1.9,-9),(x+1.5,-3),(x+.2,2),(x-2.0,9)];p.line(q,2.75,smooth=True);p.line(q,1.45,BONE_L,smooth=True)
    c.restore();p.path(win,True);p.stroke(.95)
def pelvis(p):
    p.fill([(-3.4,0),(-2.6,-4.6),(1.2,-6.0),(4.4,-4.2),(3.0,0),(4.4,4.2),(1.2,6.0),(-2.6,4.6)],BONE,hatch=BONE_L,smooth=True);p.line([(-1,-2.2),(1.2,0),(-1,2.2)],.75)
def bone_neck(p):
    for y in(-1.2,-4.4):p.fill([(-2.7,y-1.7),(2.7,y-1.7),(3.1,y),(2.7,y+1.6),(-2.7,y+1.6),(-3.1,y)],BONE,hatch=BONE_L,smooth=True,w=.9)
def bone_head(p,R,eyes):
    c=p.c;k=R/13.6;c.save();c.new_path();c.arc(0,0,R,0,7);c.clip();c.scale(k,k);c.set_source_rgb(*rgb(BONE_L,p.dim));c.paint();q=Pen(c)
    c.new_path();c.arc(3.2,-2.6,13.2,0,7);c.rectangle(-20,-20,40,40);c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD);c.set_source_rgb(*rgb(BONE,p.dim));c.fill();c.set_fill_rule(cairo.FILL_RULE_WINDING)
    for i in range(9):y=-7+i*2.1;q.line([(-12.8+.10*(i-3)**2,y),(-9.0+.12*(i-3)**2,y+1.8)],.7,BONE_D)
    q.line([(-4.4,-13),(-3.2,-9.6),(-5.0,-7.8),(-3.4,-5.4)],.75)                               # an old crack
    if eyes:
        for x,rx,ry in((3.2,1.75,3.5),(9.2,1.4,3.2)):c.save();c.translate(x,-.6);c.scale(rx,ry);c.new_path();c.arc(0,0,1,0,7);c.restore();c.set_source_rgb(*rgb('#0c0a0e'));c.fill()
    c.restore();c.new_path();c.arc(0,0,R-.75,0,7);c.set_source_rgb(*rgb(INK));c.set_line_width(1.5*max(1,k**.6));c.stroke()
def upper_arm(p,L):
    if T['arm']=='bone':longbone(p,-.8,L+.6,2.5,2.4,1.45);return
    p.line([(0,0),(L*.5,.5),(L*.94,0)],1.9,smooth=True)
def fist(p,x=12.2):
    g,gl=T['glove'];p.fill([(x+.4,-4.7),(x+3.4,-6.4),(x+8.2,-5.9),(x+11.4,-2.6),(x+11,2.4),(x+7.4,5.6),(x+2.4,5.6),(x,3.4)],g,hatch=gl)
    if T['arm']=='blade':                                    # knuckle studs
        for q in((x+4,-6.2),(x+8.6,-5.2),(x+11.2,-1.6)):p.fill([(q[0]-1.6,q[1]+.6),(q[0]+.6,q[1]-2.2),(q[0]+1.8,q[1]+1.2)],g,w=.8)
        p.fill([(x+3.6,-4.8),(x+7.4,-4.6),(x+8.6,-1.8),(x+4.8,-1.6)],gl,ink=False)
    else:p.fill([(x+3.2,-5.4),(x+7.8,-5),(x+9.4,-1.6),(x+5,-1.2)],GLOVE_L if T['arm']!='steel' else '#ffffff',ink=False)
    p.line([(x+4.4,-1.2),(x+10.6,-1.0)],.8);p.line([(x+4.6,2.0),(x+10,2.2)],.8)
def crescent(p):
    """the blade that rides on his forearm, hooked back over the elbow"""
    p.fill([(11.5,-4.4),(10.8,-8.2),(7.0,-11.6),(1.2,-13.0),(-6.4,-11.2),(-1.0,-9.8),(2.6,-7.4),(4.0,-3.2)],'#8e95a0',hatch='#eef0f3',step=1.2);p.line([(9.6,-7.8),(6.2,-10.4),(1.2,-11.6)],.7,'#ffffff')
def fore_arm(p,L):
    if T['arm']=='bone':longbone(p,-.6,L-.6,2.4,2.1,1.35);bone_hand(p,L-.6);return
    k=L/16.;a,al=T['accent'];r,rl=T['accent2'];st=T['arm'];p.c.save();p.c.scale(max(.75,min(1.3,k)),1)
    if st=='gauntlet':
        p.fill([(-5,-.9),(0,-2.1),(3,-2.7),(3,2.6),(.4,1.5)],CLOTH_D)                      # the spike behind his elbow
        p.fill([(2.4,-2.9),(6.4,-3.1),(6.4,3.1),(2.4,2.9)],METAL_D,hatch=METAL)
        p.fill([(6,-3.8),(10.2,-4.4),(10.2,4.3),(6,3.8)],'#a8794a',hatch='#d6b48c');p.fill([(6,-3.8),(10.2,-4.4),(10.2,.8),(6,.6)],a,hatch=al)
        p.fill([(9.6,-5.0),(13.6,-6.2),(14.4,-1),(13.2,5.4),(9.6,4.8)],r,hatch=rl)
    elif st=='steel':
        p.fill([(-2.4,-2.2),(8,-2.6),(8,2.6),(-2.4,2.2)],CLOTH_D)
        for x in(-.4,2.4,5.2):p.fill([(x,-3.4),(x+2.2,-3.4),(x+2.2,3.4),(x,3.4)],METAL_D,w=.8)
        p.fill([(7.4,-4.2),(10.6,-5),(10.6,5),(7.4,4.2)],r,hatch=rl);p.fill([(10,-5.6),(14.6,-6.4),(14.6,5.8),(10,5.4)],METAL,hatch=METAL_L)
    elif st=='blade':
        crescent(p)
        p.fill([(-3.4,-.8),(1,-2.4),(3,-2.6),(3,2.6),(1,2.2)],CLOTH_D);p.fill([(2.2,-3.6),(10.6,-4.5),(10.6,4.4),(2.2,3.4)],a,hatch=al);p.fill([(3.4,-2.4),(9.4,-3.1),(9.4,-1.2),(3.4,-1)],'#c6f5ef',ink=False)
        p.fill([(10,-4.8),(13.4,-5.2),(13.4,5),(10,4.6)],T['strap'])
    else:
        p.fill([(-3,-1.4),(1.4,-2.4),(6,-2.8),(6,2.8),(1.4,2.2),(-3,1)],CLOTH_D,hatch='#65626e');p.fill([(5.4,-3.6),(9.4,-3.9),(9.4,3.8),(5.4,3.4)],METAL_D,hatch=METAL);p.fill([(8.8,-4.4),(12.6,-5),(12.6,4.8),(8.8,4.2)],r,hatch=rl)
    fist(p);p.c.restore()
def thigh(p,L):
    if T['leg']=='bone':longbone(p,-1.5,L+1.2,3.9,3.7,2.3);return
    u=lambda t:t*L;c,cl=T['cloth'];q,ql=T['patch'];st=T['leg']
    if st=='line':p.line([(0,0),(L*.55,-.7),(L+1,0)],2.1,smooth=True);return
    body=[(-2.5,-3.7),(u(.25),-4.5),(u(1)+1.5,-5.1),(u(1)+2,5.0),(u(.3),4.7),(-2.5,3.8)]
    if st=='baggy':
        p.fill(body,c,hatch=cl);p.fill([(-1,-3.8),(u(.62),-4.7),(u(.62),4.8),(-1,3.9)],q,hatch=ql)
        p.fill([(u(.62),-4.7),(u(.76),-4.9),(u(.76),4.9),(u(.62),4.8)],T['strap']);p.line([(u(.3),-4.4),(u(.3),4.5)],.8)
    elif st=='patched':
        p.fill(body,q,hatch=ql)
        for a,b in((.52,.60),(.70,.78)):p.fill([(u(a),-4.9),(u(b),-5.0),(u(b),4.9),(u(a),4.8)],T['strap'],w=.8)
        p.fill([(u(.84),-5.0),(u(1)+1.5,-5.1),(u(1)+2,5),(u(.88),5)],c,hatch=cl,w=.9)
    else:
        p.fill(body,q,hatch=ql);p.fill([(-2.5,3.8),(-2.5,.8),(u(.4),1.4),(u(1)+1,1.6),(u(1)+2,5.0),(u(.3),4.7)],c,hatch=cl,w=.9)
        p.fill([(u(.42),-5.2),(u(.62),-5.4),(u(.62),5.3),(u(.42),5.1)],T['strap']);p.fill([(u(.46),-1.8),(u(.58),-1.8),(u(.58),1.8),(u(.46),1.8)],METAL,w=.8)
def shin(p,L,foot=True):
    if T['leg']=='bone':longbone(p,-1.2,L+.6,3.6,2.8,2.0);return
    u=lambda t:t*L;c,cl=T['cloth'];q,ql=T['patch'];a,al=T['accent'];st=T['leg'];e=u(1)
    if st=='line':                                       # armoured from the knee down
        p.fill([(-3.6,-1.5),(4,-2.3),(4,2.3),(-3.6,1.5)],CLOTH_D);p.fill([(3,-3.4),(u(.42),-4.9),(u(.46),4.8),(3,3.4)],q,hatch=ql);p.fill([(4.4,-2.2),(u(.40),-3.4),(u(.40),-1.4),(4.4,-1)],'#c6f5ef',ink=False)
        p.fill([(u(.44),-4.0),(u(.54),-4.2),(u(.54),4.2),(u(.44),4.0)],T['strap']);p.fill([(u(.53),-4.6),(u(.80),-5.2),(u(.80),5.2),(u(.53),4.6)],CLOTH_D,hatch='#5f5a6b');p.fill([(u(.55),.4),(u(.77),.6),(u(.77),4.4),(u(.55),4)],q,hatch=ql,w=.85)
        p.fill([(u(.79),-4.2),(e+1,-4.0),(e+1,4.0),(u(.79),4.2)],T['strap']);return
    if foot:
        if T['ankle']=='cuff':p.fill([(u(.93),-4.1),(e+3,-4.5),(e+3,4.5),(u(.93),4.1)],a,hatch=al);p.fill([(u(.93),-1.5),(e+3,-1.6),(e+3,1.6),(u(.93),1.5)],CLOTH_D,w=.8)
        elif T['ankle']=='straps':
            p.fill([(u(.8),-3.7),(e+3,-3.9),(e+3,3.9),(u(.8),3.7)],CLOTH_D);p.fill([(u(.9),-1.2),(e+2.6,-1.3),(e+2.6,2.0),(u(.9),1.8)],'#c9b423',w=.8)
            for x in(u(.88),u(.98)):p.line([(x,-3.8),(x+.8,3.8)],.9,'#a7abb2')
        else:
            p.fill([(u(.84),-3.4),(e+2.6,-3.6),(e+2.6,3.6),(u(.84),3.4)],CLOTH_D)
            for sg in(-1,1):p.fill([(u(.86),sg*2.6),(e+3.4,sg*2.8),(e+3.4,sg*5.4),(u(.86),sg*5.0)],a,hatch=al,w=.9)
    m=.93 if T['ankle']=='cuff' else .84
    p.fill([(-2.6,-4.4),(u(.12),-5.4),(u(.5),-6.3),(u(m-.13),-7.0),(u(m),-4.9),(u(m+.06),-3.8),(u(m+.06),3.8),(u(m),4.9),(u(m-.15),7.2),(u(.45),6.5),(u(.12),5.4),(-2.6,4.4)],c,hatch=cl,slope=.3)
    if st=='baggy':p.fill([(u(.16),-5.3),(u(.56),-6.2),(u(.60),-2.4),(u(.22),-1.2)],q,hatch=ql,w=.85);p.fill([(u(.36),6.2),(u(.72),6.9),(u(.70),3.6),(u(.38),3.0)],q,hatch=ql,w=.85)
    elif st=='patched':p.fill([(u(.42),-6.0),(u(.74),-6.8),(u(.76),-1.6),(u(.60),.2),(u(.44),-1.6)],q,hatch=ql,w=.85);p.fill([(u(.06),1.4),(u(.26),1.6),(u(.28),5.8),(u(.10),5.2)],'#46464b',hatch=cl,w=.85)
    else:p.fill([(-1.6,-4.4),(u(.12),-5.4),(u(.5),-6.3),(u(.64),-6.6),(u(.64),.6),(-1.6,.2)],q,hatch=ql,w=.9);p.fill([(u(.02),.6),(u(.24),.4),(u(.26),6.4),(u(.04),6.0)],CLOTH_D,hatch='#65626e',w=.9)
    p.line([(u(m-.10),-2.6),(u(m-.04),1.4),(u(m-.08),3.6)],.75,smooth=True)
def foot(p,L):
    if T['ankle']=='bone':bone_foot(p,L);return
    b,bl=T['boot'];p.c.save();p.c.scale(max(.8,min(1.25,L/15.)),1)
    if T['ankle']=='disc':
        p.fill([(-5.6,-2.4),(-2.2,-5),(4.4,-4.4),(9,-1.4),(9.4,5.8),(-5.2,5.8)],'#6f5fae',hatch='#a294d8');p.fill([(6.6,-3),(12,-.4),(17.4,3.4),(16,5.8),(6.4,5.8)],b,hatch=bl);p.fill([(-5.4,4.2),(16.6,4.4),(16,5.8),(-5.2,5.8)],METAL_D,w=.8)
        c=p.c;c.new_path();c.arc(0,-.4,2.7,0,7);c.set_source_rgb(*rgb(CLOTH_D,p.dim));c.fill_preserve();p.stroke(.9)
    else:
        p.fill([(-5.2,-1.6),(-1.2,-4.2),(4.6,-4.0),(11,-1.8),(17.2,1.5),(13.6,2.8),(17.4,5.4),(9,5.8),(-4.4,5.8)],b,hatch=bl)
        p.fill([(3.4,-3.6),(9.6,-1.9),(9.0,3.0),(3.0,2.4)],bl,ink=False);p.fill([(-5.0,3.4),(16,3.9),(17.4,5.4),(9,5.8),(-4.4,5.8)],METAL_D,w=.8);p.line([(2.4,-3.6),(1.6,3)],.8)
        if T['ankle']=='straps':p.fill([(-3.6,-4.4),(-.6,-5),(.6,3),(-2.6,3)],CLOTH_D,w=.8);p.fill([(4.6,-4.4),(7.4,-3.6),(6.6,3),(3.8,3)],CLOTH_D,w=.8)
    p.c.restore()
def hips(p,back=1):
    """+x runs up the spine"""
    q,ql=T['patch'];st=T['leg']
    if st=='bone':pelvis(p);return
    if st=='line':p.fill([(-2,-2.2),(3.4,-2.2),(3.4,2.2),(-2,2.2)],CLOTH_D);return
    for sg in(-1,1):p.fill([(-7.5,sg*3.0),(-7.2,sg*7.4),(-2,sg*8.8),(4.0,sg*7.6),(4.6,sg*3.4)],CLOTH_D,hatch='#6d6a74')
    p.fill([(3.4,-2.6),(8.2,-2.3),(8.2,2.3),(3.4,2.6)],BROWN if st=='baggy' else CLOTH_D);p.fill([(-4.5,-4.8),(4.6,-4.4),(4.6,4.4),(-4.5,4.8)],q,hatch=ql)
    if st=='baggy':p.line([(1.6,-4.5),(1.6,4.5)],.8)
    else:p.fill([(1.4,-6.2),(5.4,-6),(5.4,6),(1.4,6.2)],T['strap'],hatch='#65626e');p.fill([(1.6,-1.8),(5.2,-1.8),(5.2,1.8),(1.6,1.8)],METAL if st=='panel' else '#c9b423',w=.8)
    if T['id']=='chain_ninja':                              # a length of his chain, looped at the belt
        for i in range(5):
            t=i/4;x=-1-8.5*math.sin(t*math.pi)*.9;y=-7.5+t*11;c=p.c;c.save();c.translate(x,y);c.rotate(math.pi/2+(t-.5)*-2.1+(0 if i%2 else .25));c.scale(2.3,1.35);c.new_path();c.arc(0,0,1,0,7);c.restore();c.set_source_rgb(*rgb(INK));c.set_line_width(2.1);c.stroke_preserve();c.set_source_rgb(*rgb('#dfe2e6'));c.set_line_width(.9);c.stroke()
def spine(p,L):
    if T['leg']=='bone':ribcage(p,L);return
    p.line([(6.5,0),(L*.55,-1.4),(L,0)],2.1,smooth=True)
def collar(p):
    """x forward, y down, neck at (0,0)"""
    a,b,l=T['scarf'];h=T['head']
    if h=='skull':bone_neck(p);return
    if h=='hood':p.fill([(-8.5,-5.5),(9,-6),(9.4,-1),(12.6,1.6),(7,4.6),(5.6,13),(-.6,7.6),(-9.4,9.2),(-7,3)],a,hatch=b);p.fill([(1,-3),(6.6,-3),(6.6,3),(4.2,9),(.8,4)],l,ink=False,hatch=a,a=.35)
    elif h=='split':p.fill([(-10.5,-7),(9.5,-7.5),(9,-1.4),(6.4,3),(5.6,11.4),(-3.6,11.6),(-5.4,5.4),(-11.6,4.6)],a,hatch=b);p.fill([(-2,-2),(6.4,-2.4),(4,3),(3,9.6),(-1.2,9.4)],l,ink=False,hatch=a,a=.35);p.fill([(-11.8,4),(-5.4,5),(-3.8,11.6),(-9.6,11)],CLOTH_D,w=.9)
    elif h=='visor':p.fill([(-9.4,-5.6),(9.4,-6),(10.4,0),(8,6.6),(-7.6,7.2),(-10.4,.6)],a,hatch=b);p.fill([(-3,-2.4),(6.6,-2.8),(5.6,1.4),(-2.6,2)],l,ink=False,hatch=a,a=.35);p.line([(-9.6,2.2),(0,4.2),(9.4,1.8)],.85,smooth=True)
    else:p.fill([(-9.5,-6),(8.5,-6.5),(8.2,-1.5),(12.2,3.2),(6.4,4.6),(3.4,11.4),(-2.4,7.2),(-10.2,10.0),(-7.6,3.2),(-11.4,-1.2)],a,hatch=b);p.fill([(-1.5,-1.5),(5.4,-1.8),(5.6,2.6),(2.6,7.8),(-2,4.4)],l,ink=False,hatch=a,a=.35)
    if h in('orb','hood'):p.line([(-6.4,-1.2),(-2.2,2.2),(-6.6,4.6)],.8);p.line([(4.8,-2.2),(7.8,1.6)],.8)
def head(p,R=13.6,eyes=True):
    """x is the way he faces"""
    if T['head']=='skull':bone_head(p,R,eyes);return
    c=p.c;k=R/13.6;h=T['head'];a,b,l=T['scarf'];c.save();c.new_path();c.arc(0,0,R,0,7);c.clip();c.scale(k,k)
    dark,g1,g2=('#77787f','#4c4c54','#a0a1a8') if h=='orb' else ('#4b4a53','#2e2d35','#77767f');c.set_source_rgb(*rgb(dark));c.paint()
    for i in range(34):
        j=(math.sin(i*7.7)*9973)%1;x=-14+i*28/33;c.move_to(x,14);c.line_to(x+15+3*j,-15);c.set_source_rgba(*rgb(g1 if i%2 else g2),.30+.3*j);c.set_line_width(.8);c.stroke()
    pen=Pen(c)
    if h=='orb':
        for x,y,r,col in((-6.6,-3.6,10.6,'#d3d6da'),(-7.4,-4.4,9.4,'#f4f6f8')):c.new_path();c.arc(x,y,r,0,7);c.set_source_rgb(*rgb(col));c.fill()
    elif h=='visor':                                      # a pale dome over a dark band
        for x,y,r,col in((-3.4,-12.6,12.2,'#d3d6da'),(-3.9,-13.5,11.4,'#f6f7f8')):c.new_path();c.arc(x,y,r,0,7);c.set_source_rgb(*rgb(col));c.fill()
        c.new_path();c.arc(-3.4,-12.6,12.2,0,7);c.set_source_rgb(*rgb(INK));c.set_line_width(.8);c.stroke()
    elif h=='split':                                      # white behind a hard diagonal, dark in front
        pen.fill([(-16,-16),(5,-16),(1.2,-4),(2.6,1.4),(-9,8.4),(-16,8)],'#f6f7f8',w=1.2);pen.fill([(-16,-2),(-9,8.2),(-2,4),(-12,-6)],'#dfe2e7',ink=False)
        c.move_to(8.6,-11.4);c.curve_to(11.6,-7,12.2,-3,11.6,1);c.set_source_rgb(*rgb('#8b8a95'));c.set_line_width(1.6);c.stroke()
    else:                                                 # hood above, wrap below, a strip of face between
        pen.fill([(-16,-16),(16,-16),(16,-6.4),(10,-6.0),(2,-4.6),(-5,-1.0),(-16,4)],a,hatch=b,step=2.1);pen.fill([(-16,16),(-16,6),(-4,5.4),(4,7.6),(9,6.4),(16,4.4),(16,16)],a,hatch=b,step=2.1)
        c.move_to(-9,-9);c.curve_to(-4,-13,3,-13,8,-9.4);c.set_source_rgb(*rgb(l));c.set_line_width(2.1);c.stroke();pen.line([(-11.5,-2),(-3,-7.4),(6,-9.6)],.8,smooth=True)
    c.restore()
    # level with the middle of the head and towards the front, so he looks where he is going
    E={'orb':((4.2,-.2,2.0,2.9),(9.6,-.7,1.5,2.5)),'visor':((3.6,2.0,1.9,2.7),(9.3,1.5,1.45,2.35)),'split':((5.4,-.1,1.85,2.6),(10.1,-.6,1.4,2.25)),'hood':((3.4,.9,2.6,2.0),(9.6,.3,1.75,1.7))}[h]
    if eyes:
        for x,y,rx,ry in E:
            c.save();c.translate(x*k,y*k);c.rotate(.10 if h=='hood' else 0);c.scale(rx*k,ry*k);c.new_path();c.arc(0,0,1,0,7);c.restore();c.set_source_rgb(1,1,1);c.fill_preserve();c.set_source_rgb(*rgb(INK));c.set_line_width(.95*k**.5);c.stroke()
    c.new_path();c.arc(0,0,R-.75,0,7);c.set_source_rgb(*rgb(INK));c.set_line_width(1.5*max(1,k**.6));c.stroke()
    if h=='hood':                                         # the knot at the back
        c.save();c.scale(k,k);pen.fill([(-15.6,-6.4),(-11.4,-8.4),(-10.4,-3.4),(-14.6,-1.4)],a,hatch=b);c.restore()
# ---------------------------------------------------------------- his guns: scrap steel with orange fittings. (0,0) is the hand
def pistol(p):
    p.fill([(-2.6,-3),(3.2,-3),(1.8,5),(-4,4.4)],CLOTH_D);p.fill([(-4.4,-10),(13.6,-10),(15,-8.6),(15,-4.6),(3.6,-4.4),(-3.6,-3)],METAL,hatch=METAL_L);p.fill([(-4.4,-10),(1.4,-10),(1.2,-4),(-3.8,-3.4)],METAL_D);p.fill([(3.4,-7),(9.8,-7),(9.8,-4.6),(3.4,-4.6)],T['accent'][0],w=.7)
def shotgun(p,L=38,end=99):
    tip=min(L+15,end)
    p.fill([(-1,-5),(-9,-3.6),(-17,1.8),(-15,7),(-6,2.6),(1,1.4)],BROWN,hatch='#9b8264');p.fill([(-3,-6.4),(16,-6.4),(16,.6),(-2,1)],METAL_D,hatch=METAL);p.fill([(15,-6.2),(tip,-6.2),(tip,-3),(15,-3)],METAL,hatch=METAL_L);p.fill([(15,-2.8),(min(L+8,tip-1),-2.8),(min(L+8,tip-1),-.4),(15,-.4)],METAL_D);p.fill([(L-8,-3.8),(L+6,-3.8),(L+5,1.6),(L-7,1.6)],T['accent'][0],hatch=T['accent'][1]);p.fill([(1.6,-5),(8,-5),(8,-2.6),(1.6,-2.6)],T['accent2'][0],w=.7)
def uzi(p):
    p.fill([(-1.6,-2),(3,-2),(2.4,8.4),(-1.8,8.4)],METAL_D);p.fill([(-6.4,-9),(10,-9),(10,-2.4),(-6.4,-2.4)],METAL,hatch=METAL_L);p.fill([(10,-7.2),(16,-7.2),(16,-4.6),(10,-4.6)],CLOTH_D);p.fill([(-4.6,-7.6),(1.8,-7.6),(1.8,-4.6),(-4.6,-4.6)],T['accent'][0],w=.7)
def rpg(p,end=35):
    d=min(0,end-35)
    p.fill([(-35,-9),(-29,-7.4),(-29,-.6),(-35,1)],METAL_D);p.fill([(-30,-7),(20+d,-7),(20+d,-.8),(-30,-.8)],METAL,hatch=METAL_L);p.fill([(-14,-7.6),(-6,-7.6),(-6,-.2),(-14,-.2)],T['accent'][0],hatch=T['accent'][1]);p.fill([(19+d,-8.6),(28+d,-7.6),(35+d,-3.9),(28+d,-.2),(19+d,.8)],T['accent2'][0],hatch=T['accent2'][1]);p.fill([(4,-10.6),(11,-10.6),(11,-7),(4,-7)],CLOTH_D);p.fill([(-1.6,-1),(3,-1),(2,5),(-2.6,5)],CLOTH_D)
def bow(p,pull,arrow=True,end=25):
    t=max(6,min(25,end))
    """origin at the grip hand, +x along the arrow; pull is how far back the string hand is"""
    top,bot=(-13,-32),(-13,32)
    p.line([top,(-pull,0),bot],1.0,'#f3f4f6');p.line([top,(-pull,0),bot],.55)
    for sg in(-1,1):p.fill([(0,sg*3),(2.8,sg*4),(1.6,sg*16),(-6,sg*27),(-13.6,sg*33),(-12,sg*29.6),(-6.6,sg*22),(-2.2,sg*13)],METAL,hatch=METAL_L);p.fill([(1.8,sg*11),(1.2,sg*17),(-3,sg*19.4),(-2.2,sg*13)],T['accent'][0],w=.7)
    if arrow:p.line([(-pull,0),(t-6,0)],2.6);p.line([(-pull,0),(t-6,0)],1.1,METAL_L);p.fill([(t-8,-3.6),(t,0),(t-8,3.6),(t-6,0)],T['accent2'][0],w=.8)
    p.fill([(-2.2,-4.4),(3,-4.4),(3,4.4),(-2.2,4.4)],CLOTH_D)
def cape(p,neck,f):
    """Super Sketchman's cape: the same torn cloth as the scarf, cut long"""
    x,y=neck;w=[0,2.2,-1.6][f]
    top=[(x+3,y-9),(x-12,y-14-w),(x-26,y-12+w),(x-42,y-17-w),(x-57,y-14+w)];tail=[(x-63,y-15-w),(x-57,y-9),(x-65,y-6+w),(x-56,y-2),(x-62,y+4-w)];low=[(x-46,y+1+w),(x-32,y+4-w),(x-16,y+1+w),(x-1,y+3)]
    p.fill(top+tail+low,T['cape'],hatch=T['cape_l'],step=2.6,slope=.4,a=.35)
    for k,o in((.30,0),(.62,2)):p.line([(x-4,y-9+12*k),(x-20,y-12+15*k+w),(x-38,y-14+17*k-w),(x-53,y-11+14*k+w)],.9,smooth=True)
    p.fill([(x-8,y-12),(x-24,y-11+w),(x-24,y-7+w),(x-8,y-8)],T['cape_l'],ink=False)
# ---------------------------------------------------------------- the whole man
def at(c,x,y,a,fn,flip=1):
    c.save();c.translate(x,y);c.rotate(a);c.scale(1,flip);fn();c.restore()
def bone(a,b):return math.hypot(b[0]-a[0],b[1]-a[1]),math.atan2(b[1]-a[1],b[0]-a[0])
def leg(c,pen,hip,k,a,t,part=None):
    (l1,a1),(l2,a2),(l3,a3)=bone(hip,k),bone(k,a),bone(a,t);sole=1 if math.sin(a2-a3)>=0 else -1
    # his knees bend one way: keep the front patches on the front
    at(c,*a,a3,lambda:foot(pen,l3),sole);at(c,*k,a2,lambda:shin(pen,l2),1);at(c,*hip,a1,lambda:thigh(pen,l1),1)
def arm(c,pen,sh,e,h,fist=True):
    (l1,a1),(l2,a2)=bone(sh,e),bone(e,h);at(c,*sh,a1,lambda:upper_arm(pen,l1));at(c,*e,a2,lambda:fore_arm(pen,l2))
def shoulders(neck,hip):return (neck[0]+(hip[0]-neck[0])*.12,neck[1]+(hip[1]-neck[1])*.12)
def man(c,j,hc,face,gun=None,arms='AB',R=13.6,cape=None):
    if cape:cape(Pen(c))
    neck,hip,ae,ah,be,bh=j[:6];A=j[6:9];B=j[9:12];near,dim=Pen(c),Pen(c,.80);sh=shoulders(neck,hip);L,up=bone(hip,neck)
    if 'A' in arms:arm(c,dim,sh,ae,ah)
    leg(c,dim,hip,*A);at(c,*hip,up,lambda:spine(near,L));leg(c,near,hip,*B);at(c,*hip,up,lambda:hips(near))
    lean=up+math.pi/2;at(c,*neck,lean*.8 if abs(lean)<1.9 else lean,lambda:collar(near));at(c,hc[0],hc[1],face,lambda:head(near,R))
    if gun:gun(c,near)
    if 'B' in arms:arm(c,near,sh,be,bh)
# e is the right edge of the original frame: nothing may reach past it
GUNS={'Gun':lambda j,e:lambda c,p:at(c,*j[5],0,lambda:pistol(p)),
 'Shotgun':lambda j,e:lambda c,p:at(c,*j[3],bone(j[3],j[5])[1],lambda:shotgun(p,bone(j[3],j[5])[0],e-j[3][0])),
 'Uzzi':lambda j,e:lambda c,p:(at(c,*j[5],0,lambda:uzi(p)),at(c,*j[3],0,lambda:uzi(p))),
 'RPG':lambda j,e:lambda c,p:at(c,(j[3][0]+j[5][0])/2,(j[3][1]+j[5][1])/2,-.02,lambda:rpg(p,e-(j[3][0]+j[5][0])/2)),
 'Bow':lambda j,e:lambda c,p:at(c,*j[5],bone(j[3],j[5])[1],lambda:bow(p,bone(j[3],j[5])[0],end=(e-j[5][0])/max(.3,math.cos(bone(j[3],j[5])[1]))))}
def inside(j,v):
    """his gauntlets and boots are chunkier than bare hands and feet: keep their tips in the frame"""
    j=[tuple(p) for p in j];lo=(v[11],v[12]);hi=(v[11]+v[7],v[12]+v[8])
    for i,m in((3,8.4),(5,8.4),(8,4.6),(11,4.6)):
        if i in(3,5) and j[i][0]>hi[0]-m-6:m=9.6 if j[i][0]>j[i-1][0] else 7
        j[i]=(min(max(j[i][0],lo[0]+m),hi[0]-m),min(max(j[i][1],lo[1]+m),hi[1]-m))
    return j
# tucked, with the head at +x; turned as a whole through the somersault
TUCK=[(6,-6),(-13,-4),(-3,5),(6,10),(1,8),(11,11),(3,7),(-10,11),(-19,6),(7,11),(-6,17),(-15,16)]
def turned(p,a,o):return (o[0]+p[0]*math.cos(a)-p[1]*math.sin(a),o[1]+p[0]*math.sin(a)+p[1]*math.cos(a))
def surface(w,h,q=SS):
    sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,int(w*q),int(h*q));c=cairo.Context(sf);c.scale(q,q);return sf,c
def pixels(sf):
    a=np.frombuffer(sf.get_data(),np.uint8).reshape(sf.get_height(),-1,4)[:,:sf.get_width()].astype(np.float32)/255;al=a[...,3];return np.where(al[...,None]>1e-3,a[...,2::-1]/np.maximum(al,1e-3)[...,None],0),al
RIM=1.75
def window(shape):
    m=np.zeros(shape,np.float32)
    for h in HOLES:cv2.fillPoly(m,[np.round(np.float32(h)*16).astype(np.int32)],1.,cv2.LINE_AA,4)
    return m
def sticker(col,al,q=SS,rim=RIM,shade=True,hole=None):
    """white cut-out edge and a soft pencil shadow, like the rest of the notebook"""
    d=dt(al<.5,0) if False else cv2.distanceTransform((al<.5).astype(np.uint8),cv2.DIST_L2,5);H,Wd=al.shape;edge=np.clip(.5+(rim*q-d)/1.4,0,1);z=np.zeros((H,Wd,3),np.float32);out=z+C('#4a5563');a=np.zeros((H,Wd),np.float32)
    if hole is not None:edge*=1-hole
    if shade:sh=blur(cv2.warpAffine(edge,np.float32([[1,0,2.0*q],[0,1,2.8*q]]),(Wd,H)),.8*q)*.42;a=sh if hole is None else sh*(1-hole)
    out,a=over(out,a,z+C('#fdfcf4'),edge);return over(out,a,col,al)
def frame(n,body_only=False):
    """one animation frame, painted in the full frame box, then trimmed like the original"""
    v=S[n]['v'];FW,FH=v[5],v[6];HOLES.clear();sf,c=surface(FW,FH);k=n[4:];hc=rig.head_centre(n)
    if k.startswith('Roll'):
        cx,cy=66,76;a=math.atan2(hc[1]-cy,hc[0]-cx);j=[turned(p,a,(cx,cy)) for p in TUCK];man(c,j,hc,a+.25,R=13.4)
    else:
        j=inside(rig.joints(n),v) if not k.startswith(('RunN','JumpN','Rocket')) else list(rig.joints(n));f=geo.figure(n) if not k.startswith(('Run','Jump','Glide','Super')) else None
        fw=geo.forward(n,f) if f else (1,.06 if k.startswith(('Run','Jump')) else 0);face=math.atan2(fw[1],fw[0]);g=None
        w=k.split('_')[0]
        for x in GUNS:
            if w in('RunN'+x,'JumpN'+x):g=GUNS[x](j,v[11]+v[7]-2.2)
        man(c,j,hc,face,None if body_only else g,'A' if body_only else 'AB',cape=(lambda p:cape(p,j[0],int(n[-1]))) if 'Super' in n else None)
    col,al=pixels(sf);return col,al
def fit(col,al,hole,v,zone=30,room=RIM+.35):
    """a hand or bow that would pass the edge of the original frame is squeezed in over its last bit, never cut"""
    ys,xs=np.where(al>.5);out=[]
    for size,lo,hi,a,b in((v[5],v[11],v[11]+v[7],xs.min()/SS,xs.max()/SS),(v[6],v[12],v[12]+v[8],ys.min()/SS,ys.max()/SS)):
        g=(np.arange(size*SS,dtype=np.float32)+.5)/SS;m=g.copy();low=lo+room-a;high=b-(hi-room)
        if low>.05:e=lo+room;w=g<e+zone;m[w]=(e+zone)-((e+zone)-g[w])*(zone+low)/zone
        if high>.05:e=hi-room;w=g>e-zone;m[w]=(e-zone)+(g[w]-(e-zone))*(zone+high)/zone
        out.append(m*SS-.5)
    X,Y=np.meshgrid(*out);pm=cv2.remap(np.dstack([col*al[...,None],al]).astype(np.float32),X,Y,cv2.INTER_LINEAR);A=pm[...,3];return np.where(A[...,None]>.004,pm[...,:3]/np.maximum(A,.004)[...,None],0),A,cv2.remap(hole,X,Y,cv2.INTER_LINEAR)
def finish(n,col,al,q=2,trim=True):
    v=S[n]['v'];hole=window(al.shape)
    if trim and 'Rocket' not in n:col,al,hole=fit(col,al,hole,v)
    r,a=sticker(col,al,hole=hole)
    if 'Rocket' in n:                                       # he rides the original rocket
        o=orig(n).astype(np.float32);b=np.zeros((v[6],v[5],4),np.float32);b[v[12]:v[12]+v[8],v[11]:v[11]+v[7]]=o
        B=cv2.resize(np.dstack([b[...,:3]*b[...,3:]/255,b[...,3]]),(v[5]*SS,v[6]*SS),interpolation=cv2.INTER_CUBIC)/255;ba=np.clip(B[...,3],0,1);r,a=over(np.clip(B[...,:3]/np.maximum(ba,.02)[...,None],0,1),ba,r,a)
    pm=np.dstack([r*a[...,None],a]).astype(np.float32);o=cv2.resize(pm,(v[5]*q,v[6]*q),interpolation=cv2.INTER_AREA);A=o[...,3];r=np.where(A[...,None]>.004,o[...,:3]/np.maximum(A,.004)[...,None],0);im=(np.clip(np.dstack([r,A]),0,1)*255+.5).astype(np.uint8)
    return im[v[12]*q:(v[12]+v[8])*q,v[11]*q:(v[11]+v[7])*q] if trim else im

# ---------------------------------------------------------------- the loose end of the scarf (dist/scarf.js moves it; this is one still)
def tail_shape(L,t):
    top,low,mid=[],[],[];N=12
    for i in range(N+1):
        u=i/N;x=-L*u;y=(1.2+6.2*u)*math.sin(6.2832*(1.05*u-1.5*t))+1.5*u;h=4.3-1.3*u;mid.append((x,y));top.append((x,y-h-(2.0 if i%3==1 else 0)));low.append((x,y+h+(2.0 if i%3==2 else 0)))
    x,y=mid[-1];return top,[(x-5,y-3.6),(x-.5,y+.2),(x-6.5,y+3.4)],low[::-1],mid
def tail(c,x,y,t=.32,L=None):
    p=Pen(c);a,b,l=T['scarf'];top,end,low,mid=tail_shape(L or T['tail']['length'],t);c.save();c.translate(x,y);p.fill(top+end+low,a,hatch=b)
    bot=low[::-1]
    for i in range(12):
        if mid[i+1][1]<mid[i][1]:c.new_path();[c.line_to(*q) for q in(top[i],top[i+1],bot[i+1],bot[i])];c.set_source_rgba(*rgb(INK),.28);c.fill()
    p.path(top+end+low);p.stroke();c.restore()
def knot(neck,hip,hc,face):
    """where the loose end is tied"""
    if T['tail']['at']=='head':return hc[0]-13.4*math.cos(face)+5.2*math.sin(face),hc[1]-13.4*math.sin(face)-5.2*math.cos(face)
    a=math.atan2(neck[1]-hip[1],neck[0]-hip[0])+math.pi/2;return neck[0]-7.5*math.cos(a)+3.2*math.sin(a),neck[1]-7.5*math.sin(a)-3.2*math.cos(a)
def pose_of(n):
    """joints, head centre and facing for a frame"""
    v=S[n]['v'];k=n[4:];hc=rig.head_centre(n)
    if k.startswith('Roll'):a=math.atan2(hc[1]-76,hc[0]-66);return [turned(p,a,(66,76)) for p in TUCK],hc,a+.25
    j=rig.joints(n);f=geo.figure(n) if not k.startswith(('Run','Jump','Glide','Super')) else None;fw=geo.forward(n,f) if f else (1,.06 if k.startswith(('Run','Jump')) else 0);return j,hc,math.atan2(fw[1],fw[0])
