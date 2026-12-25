from sprites import *
import pickle,shutil,os
R=pickle.load(open('skin-frames.pkl','rb'));O='legacy-out/';G=D+'skins/generated/'
if not os.path.exists(O):O=G                  # repaint only: legacy skins and portraits stay as they are
m=json.load(open(O+'manifest.json'));NEW=[k for k in R['CHR_Run_01']]
for k in NEW:
    A=Image.new('RGBA',(m['width']*2,m['height']*2))
    for n,(x,y,w,h) in m['frames'].items():
        im=Image.fromarray(R[n][k]);assert im.size==(w*2,h*2),(n,im.size,w,h);A.paste(im,(x*2,y*2))
    A.save(G+k+'.webp',quality=90,alpha_quality=100,method=6)
    v=S['CHR_Run_01']['v'];im=Image.fromarray(R['CHR_Run_01'][k]);T=Image.new('RGBA',(264,286));T.paste(im,(v[11]*2,v[12]*2));T=T.crop((0,2,236,238)).resize((224,224),Image.LANCZOS);T.save(G+k+'-thumb.png')
for k in(()if O==G else('crimson_bolt','jungle_camo')):
    for e in('.png','-thumb.png'):shutil.copy(O+k+e,G+k+e)
m['skins']=sorted(NEW+['crimson_bolt','jungle_camo']);m['version']=2
json.dump(m,open(G+'manifest.json','w'),separators=(',',':'))
P=D+'menu-portraits/prebuilt/'
if not os.path.isdir('title-out'):raise SystemExit
for f in os.listdir(P):os.remove(P+f)
for f in os.listdir('title-out'):shutil.copy('title-out/'+f,P+f)
