"""Home screen portraits: the original drawing re-inked in each skin, same pose, same lines."""
from geo import D
from paint import *
from PIL import Image
X0,Y0,WW,HH=355,134,155,186;Q=6;OUT=3   # sheet-space crop, work scale, output scale
P=lambda pts:np.array([[(345+x/8-X0)*Q,(125+y/8-Y0)*Q] for x,y in pts],np.float32)
BODY=P([(560,760),(610,792),(690,783),(765,808),(805,868),(850,925),(884,945),(893,1000),(880,1050),(866,1082),(803,1076),(808,1200),(822,1330),(832,1442),(790,1444),(700,1438),(620,1440),(605,1458),(560,1470),(524,1492),(540,1440),(538,1380),(505,1305),(440,1225),(395,1150),(355,1072),(318,1135),(292,1225),(255,1290),(219,1338),(255,1352),(292,1392),(304,1450),(296,1515),(240,1552),(150,1545),(112,1515),(108,1440),(120,1330),(145,1210),(182,1110),(238,1035),(268,950),(325,893),(398,862),(410,800),(405,760)])
HAND=[P([(1012,935),(1110,900),(1195,858),(1262,843),(1292,940),(1272,1045),(1205,1112),(1100,1165),(1040,1160),(1052,1095),(1100,1060),(1000,1047),(1006,1005),(1060,985),(1020,960)]),P([(846,806),(925,803),(908,898),(872,902),(846,870)]),P([(1118,720),(1160,684),(1235,684),(1252,730),(1240,786),(1205,786),(1200,748),(1130,756)])]
HC=((345+471/8-X0)*Q,(125+446/8-Y0)*Q);HRO=335/8*Q;HRI=306/8*Q
STYLE['crimson_bolt']=('#3a0009',2,[],'#ff2a44',.3);STYLE['jungle_camo']=('#12280a',2,[],'#c9d08a',.15);STYLE['shadow']=('#4a5070',2,[],'#8a93b8',.55)
def load():
    M=np.array(Image.open(D+'assets/Graphics/MMN_MainMenu/MMN_MainMenu_1.png').convert('RGBA')).astype(np.float32)/255
    c=M[Y0:Y0+HH,X0:X0+WW];pm=np.dstack([c[...,:3]*c[...,3:],c[...,3]]);b=cv2.resize(pm,None,fx=Q,fy=Q,interpolation=cv2.INTER_CUBIC);A=np.clip(b[...,3],0,1)
    return np.clip(b[...,:3]/np.maximum(A,.02)[...,None],0,1),A
def poly(ps,sh):
    m=np.zeros(sh,np.uint8)
    for p in ps:cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],1,shift=4)
    return m.astype(bool)
RGB,A=load();SH=A.shape;yy,xx=np.mgrid[0:SH[0],0:SH[1]].astype(np.float32)+.5;hd=np.hypot(xx-HC[0],yy-HC[1])
LUM=RGB@np.array([.21,.72,.07],np.float32)
body=poly([BODY],SH);ext=poly([P([(530,1430),(832,1425),(860,1650),(520,1650)]),P([(850,925),(1020,960),(1020,1100),(850,1082)])],SH);hand=poly(HAND,SH);head=hd<HRO+1.0*Q
def mat2(k,x,y,m,s):
    if k=='crimson_bolt':
        d,h,gx,gy=limb(m,s);lit=np.clip(-gx*.55-gy*.85,-1,1);p=ramp(.45+.5*lit,[(0,C('#5a000d')),(.35,C('#a50018')),(.6,C('#e80a2a')),(1,C('#ff3a50'))])
        return mix(p,C('#ffe6ea'),ss(.42,.75,blur(np.clip(lit,0,1),.4*s))*ss(.4,.6,noise(x,y,6,6))*.85)
    if k=='jungle_camo':
        v=.64*noise(x,y,5,2)+.36*noise(x,y,2.3,5);cs=[('#19390f',.36),('#42692a',.47),('#7b7541',.58),('#c5b372',.68)];p=np.zeros(x.shape+(3,),np.float32)+C('#264319')
        for c,t in reversed(cs):p=np.where((v<t)[...,None],C(c),p)
        return p
    if k=='shadow':return np.zeros(x.shape+(3,),np.float32)+C('#0a0a10')
    return material(k,x,y,m,s,{'obsidian_ember':.62,'frost_runner':.75,'sunset_blaze':.75,'cosmic_drifter':.75,'toxic_lime':.9}.get(k,1.))
def portrait(k):
    ol,_,rims,gc,gs=STYLE[k];s=Q*3.0;ink=C(ol)
    fig=body|hand;inner=cv2.erode(body.astype(np.uint8),disk(3.6*Q)).astype(bool)|hand
    m=mat2(k,xx/s,yy/s,(cv2.dilate(inner.astype(np.uint8),disk(1.5*Q)).astype(bool)&fig)|ext,s)
    t=ss(.17,.40,LUM);deep=ss(.05,.55,LUM)
    shade=.70+.30*ss(.40,.86,LUM)
    hl=ss(.90,.95,LUM)*(0 if k in('shadow','obsidian_ember') else .16)      # original highlight patches
    skin=mix(mix(m,ink,(1-shade)*(.5 if k=='sunset_blaze' else .8)),C('#ffffff'),hl)
    pic=ink*(1-t[...,None])+skin*t[...,None]
    if k=='shadow':
        e=ss(.15,.7,1-blur(t,.35*Q));pic=C('#0a0a10')*(1-.8*e[...,None])+C('#555c7e')*(.8*e[...,None])
    # head: outline ring stays on the original ring, face art goes inside it
    if k=='crimson_bolt':
        u=(xx-HC[0])/HRI;v=(yy-HC[1])/HRI;f=mix(np.zeros(SH+(3,),np.float32)+C('#ffffff'),C('#cfcfe2'),ss(-.2,1.1,-u*.8+v*.55)*.8);f=mix(f,ink,(1-ss(.45,.8,LUM))*.35)
    elif k=='jungle_camo':f=mat2(k,xx/s+40,yy/s+9,head,s)*(.75+.25*ss(.3,.85,LUM))[...,None]
    elif k=='shadow':
        u=(xx-HC[0])/HRI;v=(yy-HC[1])/HRI;f=ramp(ss(1.25,.1,np.hypot(u-.35,v+.4)),[(0,C('#050509')),(1,C('#232637'))])
        f=shadow_eyes(f,None,xx,yy,HC,HRI,(1,.02),s)
    else:f=headpaint(k,xx,yy,HC,HRI*(1.0))
    if k not in('shadow',):f=mix(f,C('#ffffff'),0*hl)
    ring=np.clip(.5+(HRO-hd)/1.5,0,1);inn=np.clip(.5+(HRI-hd)/1.5,0,1)
    hp=ink*(1-inn[...,None])+f*inn[...,None]
    if k=='shadow':hp=C('#3a3f58')*(1-inn[...,None])+f*inn[...,None]
    fa=np.clip(.5+dt(fig)/1.0-1,0,1)
    # sticker edge glow: recolour the white halo only, next to the figure
    whole=fig|(hd<HRO);d=dt(~whole,1)/Q;halo=ss(.62,.85,RGB.min(-1))*A*(d<7.5)*(d>0);halo=halo*(cv2.dilate((body|(hd<HRO)).astype(np.uint8),disk(7.5*Q))>0)
    near=ss(4.2,.6,d) if not rims else ss(6,1.5,d);g=np.zeros(SH+(3,),np.float32)+C(gc)
    if rims:
        g=mix(g,C(rims[-1][1]),ss(3.4,1.2,d))
    out=g;a=halo*near*min(1,gs*1.0)
    out,a=over(out,a,pic,np.where(fig,1.,0.)*np.clip(.5+dt(fig)/1.2,0,1))
    out,a=over(out,a,hp,ring)
    r=down2(out,np.clip(a,0,1));return r
def down2(rgb,a):
    pm=np.dstack([rgb*a[...,None],a]).astype(np.float32);o=cv2.resize(pm,(WW*OUT,HH*OUT),interpolation=cv2.INTER_AREA);al=o[...,3]
    r=np.where(al[...,None]>.004,o[...,:3]/np.maximum(al,.004)[...,None],0);return (np.clip(np.dstack([r,al]),0,1)*255+.5).astype(np.uint8)
IDS=['crimson_bolt','frost_runner','toxic_lime','royal_gold','neon_synthwave','obsidian_ember','deep_ocean','sunset_blaze','jungle_camo','cosmic_drifter','shadow']
if __name__=='__main__':
    import os;os.makedirs('title-out',exist_ok=True)
    base=Image.open(D+'assets/Graphics/MMN_MainMenu/MMN_MainMenu_1.png').convert('RGBA').crop((X0-14,Y0-6,X0+WW+10,Y0+HH+4)).resize(((WW+24)*3,(HH+10)*3),Image.LANCZOS)
    W=Image.new('RGBA',(4*(WW+24)*3,3*(HH+10)*3),(236,232,220,255))
    for i,k in enumerate(['orig']+IDS):
        x,y=(i%4)*(WW+24)*3,(i//4)*(HH+10)*3;W.alpha_composite(base,(x,y))
        if k!='orig':
            im=Image.fromarray(portrait(k));im.save(f'title-out/{k}.png');W.alpha_composite(im,(x+42,y+18))
    W.save('title-contact.png')
