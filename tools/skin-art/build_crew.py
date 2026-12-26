"""Builds everything the game needs for the crew: python build_crew.py [ids]. Then ../pack-art.py and ../build-preload.mjs.
Frames, thumbnails, boomerang bodies and arms, boss parts, gear in their colours, home screen portraits and dist/tail-rig.js."""
import sys,os,json,subprocess
from multiprocessing import Pool
from crew import *
import crew,boomerang as bm,boss_parts as bp,title as tt
from boomerang_body import BODIES
G=D+'skins/generated/'
def art(w,h,q,paint,dx=0,dy=0):
    HOLES.clear();sf,c=surface(w,h,q);c.translate(dx,dy);paint(c);return pixels(sf)
def small(rgbf,a,q0,q):
    H,W_=a.shape;pm=np.dstack([rgbf*a[...,None],a]).astype(np.float32);o=cv2.resize(pm,(W_*q//q0,H*q//q0),interpolation=cv2.INTER_AREA);A=o[...,3];r=np.where(A[...,None]>.004,o[...,:3]/np.maximum(A,.004)[...,None],0);return Image.fromarray((np.clip(np.dstack([r,A]),0,1)*255+.5).astype(np.uint8))
def four(col,al,rim,q=SS,out=2):
    """the game's layers: shadow (moved into place by the game), white edge, outline (already in the ink), figure"""
    d=cv2.distanceTransform((al<.5).astype(np.uint8),cv2.DIST_L2,5);edge=np.clip(.5+(rim*q-d)/1.4,0,1)*(1-window(al.shape));z=np.zeros(col.shape,np.float32)
    return [small(z+C('#4a5563'),blur(edge,.6*q)*.42,q,out),small(z+C('#fdfcf4'),edge,q,out),small(z,z[...,0],q,out),small(col,al,q,out)]
def one(a):
    k,n=a;use(k);return k,n,finish(n,*frame(n))
def bodies(k):
    use(k);sheet=Image.new('RGBA',(bm.FW*bm.COLS*2,(bm.FH*3+bm.PH)*2))
    for i,n in enumerate(BODIES):sheet.paste(Image.fromarray(finish(n,*frame(n,True),trim=False)),(i%bm.COLS*bm.FW*2,i//bm.COLS*bm.FH*2))
    for part,fn in enumerate((upper_arm,fore_arm)):
        for j,im in enumerate(four(*art(bm.PW,bm.PH,SS,lambda c:fn(Pen(c),bm.L),bm.PX,bm.PY),RIM)):sheet.paste(im,((part*4+j)*bm.PW*2,bm.FH*3*2))
    sheet.save(bm.OUT+k+'.webp',quality=91,alpha_quality=100,method=6)
B=1.3                                                      # the boss is a size bigger
def torso(c):
    p=Pen(c);L=50/B;spine(p,L);hips(p);c.save();c.translate(L,0);c.rotate(math.pi/2);collar(p);c.restore()
PART={'upperArm':lambda c:upper_arm(Pen(c),25/B),'foreArm':lambda c:fore_arm(Pen(c),23/B),'thigh':lambda c:thigh(Pen(c),33/B),'shin':lambda c:shin(Pen(c),31/B),'foot':lambda c:foot(Pen(c),15),'torso':torso,'head':lambda c:head(Pen(c),17.6/B)}
def boss(k):
    use(k);r,W_,H=bp.layout();A=Image.new('RGBA',(W_*2,H*2))
    for n,q in r.items():
        if n in PART:
            def paint(c,n=n):c.scale(B,B);PART[n](c)
            o=four(*art(q['w'],q['h'],SS,paint,q['px'],q['py']),2.1)
        else:
            x,y=bp.grid(n);l=bp.layers_from(k,bp.part_sdf(n).astype(np.float32),x,y,bp.TEX[n],bp.lines(n,bp.DETAIL[n]) if n in bp.DETAIL else None,bp.lines(n,bp.GLINT[n]) if n in bp.GLINT else None);o=[Image.fromarray(down_(*[np.asarray(v,np.float32) for v in l[m]])) for m in bp.LAYERS]
        for j,im in enumerate(o):A.paste(im,(j*q['w']*2,q['y']*2))
    A.save(bp.OUTB+k+'.webp',quality=91,alpha_quality=100,method=6);bp.stick(k,None)
from sprites import down as down_
def thumb(k):
    """the running pose with its scarf, framed like the other stickers"""
    use(k);n='CHR_Run_01';j,hc,face=pose_of(n);HOLES.clear();sf,c=surface(132,143)
    if T['tail']:tail(c,*knot(j[0],j[1],hc,face),L=min(44,T['tail']['length']))
    v=S[n]['v'];man(c,inside(j,v),hc,face);r,a=sticker(*pixels(sf),hole=window((143*SS,132*SS)));small(r,a,SS,2).crop((0,2,236,238)).resize((224,224),Image.LANCZOS).save(G+k+'-thumb.png')
def portrait(k):
    """the home screen pose. The original figure is part of that picture, so what a thin body uncovers is painted red again."""
    use(k);Q=tt.Q;H,Wd=tt.SH;yy,xx=np.mgrid[0:H,0:Wd].astype(np.float32);x=xx/Q;y=yy/Q
    old=cv2.dilate((tt.body|tt.ext).astype(np.uint8),disk(5.4*Q))>0;paper=y>np.interp(x,[0,34,42,55,68,80,100,112,130,140,155],[999,186,183,177.5,171.5,169.5,170,168.5,172,181,186]);guns=(x>101.5)&(y>40)
    old&=~paper&~guns&(tt.hd>tt.HRO-2*Q)
    red=ramp(np.clip((y-70)/110+.22*(noise(x*.3+y*.12,y*.5,2.2,4)-.5),0,1),[(0,C('#e0161e')),(.45,C('#c5141b')),(1,C('#8d0d15'))]);red=mix(red,C('#4a060c'),ss(26,10,x)*.55)
    out=red;al=blur(old,.5*Q)*np.where(old,1,0)
    # light fingers on the grip become his glove
    g=C(T['glove'][0]);gl=C(T['glove'][1]);lum=tt.LUM;h=tt.hand&(lum>.32);out,al=over(out,al,g+(gl-g)*ss(.4,.95,lum)[...,None],blur(h,.35*Q))
    s=3.08;HOLES.clear();sf,c=surface(Wd/Q,H/Q,Q);neck,hip=(53,92),(80,190);hd=(tt.HC[0]/Q,tt.HC[1]/Q)
    P=lambda q:(q[0]/s,q[1]/s);c.scale(s,s);p=Pen(c);dim=Pen(c,.9);sh=P((56,100));n_,h_=P(neck),P(hip);L,up=bone(h_,n_)
    if T['tail'] and T['tail']['at']=='head':tail(c,*P((10,30)),L=16)
    at(c,*h_,up,lambda:spine(p,L));at(c,*P((80,184)),up,lambda:hips(p));arm(c,dim,sh,P((22,118)),P((15,160)))
    at(c,n_[0]+.6,n_[1]+1.6,.05,lambda:collar(p));at(c,*P(hd),.06,lambda:head(p,tt.HRO/Q/s+.35));arm(c,p,P((62,104)),P((86,117)),P((126,101)))
    fr,fa=pixels(sf);fa=fa*np.where(paper&(y>100),0,1);d=cv2.distanceTransform((fa<.5).astype(np.uint8),cv2.DIST_L2,5);edge=np.clip(.5+(3.4*Q-d)/1.6,0,1)*(1-window(fa.shape))*np.where(paper&(y>100),0,1)
    out,al=over(out,al,np.zeros_like(out)+C('#fdfcf4'),edge);out,al=over(out,al,fr,fa);Image.fromarray(tt.down2(out,np.clip(al,0,1))).save(D+'menu-portraits/prebuilt/'+k+'.png')
from paint import ramp,mix,disk
def rest(k):bodies(k);boss(k);thumb(k);portrait(k);return k
def tails():
    o={}
    for n in NAMES:
        if 'Rocket' in n:continue
        j,hc,face=pose_of(n);v=S[n]['v'];q=[]
        for w in('scrap_reaper','chain_ninja'):use(w);x,y=knot(j[0],j[1],hc,face);q+=[round(x-v[5]/2,1),round(y-v[6]/2,1)]
        o[n[4:]]=q
    open(D+'tail-rig.js','w').write('// Generated by tools/skin-art/build_crew.py: where a scarf is tied in each frame, from its centre: [neck x, y, back of the head x, y].\nexport const TIES='+json.dumps(o,separators=(',',':'))+';\n')
if __name__=='__main__':
    ids=sys.argv[1:] or list(CREW);m=json.load(open(G+'manifest.json'));sheets={k:Image.new('RGBA',(m['width']*2,m['height']*2)) for k in ids};tails()
    with Pool(2) as p:
        for k,n,im in p.imap_unordered(one,[(k,n) for k in ids for n in NAMES],8):
            x,y,w,h=m['frames'][n];assert im.shape[:2]==(h*2,w*2),(n,im.shape,w,h);sheets[k].paste(Image.fromarray(im),(x*2,y*2))
        for k,s_ in sheets.items():s_.save(G+k+'.webp',quality=91,alpha_quality=100,method=6)
        for k in p.imap_unordered(rest,ids):print(k,flush=True)
    m['skins']=sorted(set(m['skins'])|set(ids));json.dump(m,open(G+'manifest.json','w'),separators=(',',':'))
    for t in('make_pencil.py','make_desk.py'):subprocess.run([sys.executable,'-B',t,*ids],check=True)
