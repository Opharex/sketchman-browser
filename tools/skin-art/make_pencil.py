"""The Giant Pencil in every skin, plus its carousel title and shop icon. Run after boomerang_items.py.
Writes dist/pencil/<skin>.webp (3x, grip at PIVOT, point along +x) and extends the BMR_Boomerang atlas."""
import sys,os
import boss_parts as bp
from boss_parts import *
from boomerang_items import title,compose_pose,shape
OUTP=D+'pencil/';CW,CH,PX_,PY_=152,42,44,21;QP=3;s=Z
bp.CELLS['pencil']=(CW,CH,PX_,PY_);bp.TEX['pencil']=(20,30)
BODY=[(-20,-8.2),(70,-8.2),(94,0),(70,8.2),(-20,8.2)]
def mask(shapes):return poly('pencil',shapes)
def make(k):
    cols=sketch_cols(k) if k in SKETCH else None;x,y=grid('pencil')
    sil=mask([(BODY,.8),([(-34,-7),(-20,-7.6),(-20,7.6),(-34,7)],1.6)]);d=sdf(sil).astype(np.float32)
    scal=[(68.5,-8.6),(72.5,-5.6),(68,-2.8),(73,0),(68,2.8),(72.5,5.6),(68.5,8.6)]
    det=lines('pencil',[([(-13,-2.9),(66,-2.9)],1.15),([(-13,3.1),(66,3.1)],1.15),(scal,1.35),([(-13,-8),(-13,8)],1.3),([(-21,-8),(-21,8)],1.3),([(-18.4,-7),(-18.4,7)],.8),([(-15.6,-7),(-15.6,7)],.8)])
    gl=lines('pencil',[([(-8,-5.7),(60,-5.7)],1.0),([(-31,-4.2),(-25,-4.4)],1.1)])
    o=layers_from(k,d,x,y,TEX['pencil'],det,gl,cols)
    cone=ss(-.6,.6,x-np.interp(y,[p[1] for p in scal],[p[0] for p in scal]))*(x<85.5+.7*np.sin(y*2.1));lead=x>=85.5+.7*np.sin(y*2.1);rub=(x<-21)
    rgb,a=o['fill'];grain=ss(.62,.8,noise(x*.35,y*1.7,1.4,9))[...,None]
    dark=C('#07070b') if k=='shadow' else cols[0] if k in SKETCH else C(STYLE[k][0])
    wood=dict(shadow=C('#8d93ad'),default=np.array([.965,.98,1.]),crimson_bolt=np.array([1.,.965,.95]),jungle_camo=C('#e6dcb4')).get(k,C('#f6dfb0'))
    rubber=dict(shadow=C('#4a4f66'),default=np.array([.80,.89,.99]),crimson_bolt=C('#ff9aa6'),jungle_camo=C('#b9a878')).get(k,C('#ff9fb0'))
    edge=np.clip((-d-1.1*s)/(.5*s),0,1)                       # keep the ink line round the wood
    if k not in SKETCH and k!='shadow':edge=np.clip((-d-.2*s)/(.5*s),0,1)
    w=wood*(1-grain*.20)+dark*grain*.20;w=w*(1-.18*ss(1,7,y)[...,None])
    m=(cone*edge*(1-det*.95))[...,None];rgb=rgb*(1-m)+w*m
    m=((lead*np.clip(-d/(.6*s),0,1)))[...,None];tipc=dark*(1-.35*ss(.3,-1.6,y)[...,None])+.35*ss(.3,-1.6,y)[...,None]*wood;rgb=rgb*(1-m)+tipc*m
    m=(rub*edge)[...,None];rr=rubber*(1-.22*ss(0,6,y)[...,None])*(1-gl[...,None]*.0)+gl[...,None]*.4;rgb=rgb*(1-m)+np.clip(rr,0,1)*m
    o['fill']=(rgb.astype(np.float32),a);H,W=d.shape;R=np.zeros((H,W,3),np.float32);A=np.zeros((H,W),np.float32)
    # shadow kept apart so the game can cast it straight down at any angle
    sheet=Image.new('RGBA',(CW*QP,CH*QP*2));sheet.paste(Image.fromarray(down(*[np.asarray(q,np.float32) for q in o['shadow']],QP)),(0,CH*QP))
    for l in('rim','outline','fill'):R,A=over(R,A,*o[l])
    sheet.paste(Image.fromarray(down(R.astype(np.float32),A.astype(np.float32),QP)),(0,0));sheet.save(OUTP+k+'.webp',quality=92,alpha_quality=100,method=6);return k
def tinted(im):
    a=np.array(im).astype(np.float32)/255;t=np.clip((a[...,:3]@[.3,.55,.15]-.16)/.75,0,1)[...,None]
    return Image.fromarray((np.dstack([C('#3a0d02')*(1-t)+C('#fffaf0')*t,a[...,3]])*255).astype(np.uint8))
def icon():
    I=np.stack([np.pad(orig(f'STR_ICO_Weapon{x}_01').astype(np.float32),((0,126-orig(f'STR_ICO_Weapon{x}_01').shape[0]),(0,0),(0,0)),mode='edge') for x in 'ABCDE'])
    L_=I[...,:3].min(-1);sat=I[...,:3].max(-1)-L_;ok=(sat>150)&(I[...,0]>215)&(I[...,2]<70);cnt=ok.sum(0);bg=np.median(I,0)
    acc=(I*ok[...,None]).sum(0)/np.maximum(cnt,1)[...,None];ins=np.zeros(cnt.shape,bool);ins[10:107,11:107]=True
    tile=np.where((ins&(cnt>0))[...,None],acc,bg);t=cv2.inpaint(tile[...,:3].astype(np.uint8),cv2.dilate((ins&(cnt==0)).astype(np.uint8),disk(2)),3,cv2.INPAINT_TELEA)
    tile=Image.fromarray(np.dstack([t,bg[...,3:]]).astype(np.uint8)).resize((512,504),Image.BICUBIC)
    man=compose_pose('default',0,math.radians(20),math.radians(-30));man=tinted(man);man=man.crop(man.getbbox());f=4*76/man.height;man=man.resize((int(man.width*f),int(man.height*f)),Image.LANCZOS)
    p=tinted(Image.open(OUTP+'default.webp').convert('RGBA').crop((0,0,CW*QP,CH*QP)));p=p.resize((int(4*100),int(4*100*CH/CW)),Image.LANCZOS).rotate(48,Image.BICUBIC,expand=True)
    tile.alpha_composite(p,(4*37,4*15));tile.alpha_composite(man,(4*9,4*25));return tile.resize((128,126),Image.LANCZOS)
if __name__=='__main__':
    os.makedirs(OUTP,exist_ok=True)
    with Pool(2) as p:
        for k in p.imap_unordered(make,sys.argv[1:] or list(SKETCH)+PAINTED):print(k,os.path.getsize(OUTP+k+'.webp')//1024,'KB')
    if sys.argv[1:]:sys.exit()
    t=title('GIANT PENCIL');ic=icon();w,h=t.size;print(t.size);G=D+'assets/Graphics/BMR_Boomerang/BMR_Boomerang_1.png'
    old=Image.open(G).convert('RGBA').crop((0,0,256,192));A=Image.new('RGBA',(max(256,w),384));A.paste(old,(0,0));A.paste(t,(0,192));A.paste(ic,(0,248));A.save(G)
    f=D+'assets/sprites.json';J=json.load(open(f))
    J['PLS_PencilTitle_01']={'atlas':'BMR_Boomerang','v':[0,0,192,w,192+h,264,72,w,h,0,0,(264-w)//2,14,0,0]};J['STR_ICO_WeaponL_01']={'atlas':'BMR_Boomerang','v':[0,0,248,128,374,132,132,128,126,0,0,4,5,0,1]}
    raw=open(f).read();json.dump(J,open(f,'w'),separators=(',',':') if ', ' not in raw[:300] else None)
    for d in('shop-art','icons'):c=Image.new('RGBA',(132,132));c.paste(ic,(4,5));c.save(D+d+'/STR_ICO_WeaponL_01.png')
