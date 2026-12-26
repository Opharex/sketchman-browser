"""Pack the artwork the game really draws into a few small WebP sheets.

dist/packed/*.webp + dist/art-packs.js are generated from dist/assets/Graphics, dist/assets/sprites.json and
dist/skins/generated. Run it after changing any of those (tests/art-packs.test.mjs notices if you forget):
    python3 tools/pack-art.py && node tools/build-preload.mjs
Groups: menu = needed before the first tap, play = a run and the pickers, scenes1/scenes2 = locations in
the order they appear, spare = retired menu art, fetched only if something ever asks for it."""
import json,re,glob,hashlib,os,io
from pathlib import Path
from PIL import Image
D=Path(__file__).resolve().parents[1]/'dist';OUT=D/'packed';S=json.load(open(D/'assets/sprites.json'));PAD=2
def family(n):
    m=re.match(r'CHR_(?:Run|Jump)N([A-Za-z]+)_',n)
    return m[1] if m else 'Super' if n.startswith(('CHR_Super','CHR_Rocket')) else 'core'
FIRST=['SCN_Hills_Rare_01','SCN_Hills_Desert_01','SCN_Desert_Tile_01','SCN_Desert_Rare_01','SCN_Desert_West_01','SCN_West_Tile_01','SCN_West_Rare_01']
RETIRED={'IMM_Options_01','IMM_Options_MusicON_01','IMM_Options_SoundON_01'}
MENU=set('''CON_Coin_01 CON_Coin_02 CON_Coin_03 CON_Coin_04 CON_Coin_05 CON_Coin_06 HAZ_Crate_01 HAZ_FlatSpikes_01 IMM_MainMenu_01 IMM_MenuBack_01
PWR_Invincible_01 SCN_Floor_01 SCN_FrontFloor_01 SCN_Hills_Tile_01 SCN_NoteBookBottom_01 SCN_NoteBookLeft_01 SCN_NoteBookRight_01 SCN_NoteBookTop_01 SCN_Shadow_01'''.split())
src=''.join(open(f).read() for f in glob.glob(str(D/'*.js')) if not f.endswith(('ui-assets.js','boss-rig.js','art-packs.js','art-loader.js')))
named=set(re.findall(r"['\"`]([A-Za-z]{3,5}_[A-Za-z0-9_]*)",src))
def used(n):return n in named or any(t.endswith('_') and n.startswith(t) for t in named) or any(n.startswith(t) for t in named if t.startswith('PLS_WeaponStat')) or re.sub(r'[A-Za-z]+_Tile_01$|[A-Za-z]+_[A-Za-z]+_01$','',n)=='SCN_'
def group(n):
    if n in MENU or n.startswith(('ENM_EnemyJet_','CHR_')) and family(n) in('core','Gun'):return 'menu'
    if n.startswith('SCN_') and not n.startswith(('SCN_Floor','SCN_Front','SCN_Note','SCN_Shadow')):return 'scenes1' if n in FIRST else 'scenes2'
    return 'play' if (used(n) or n.startswith(('CHR_','STR_ICO_'))) and n not in RETIRED else 'spare'
def shelf(items,width):
    """items: name->(w,h). Returns positions and the sheet height."""
    x=y=h=0;pos={}
    for n,(w,t) in sorted(items.items(),key=lambda k:(-k[1][1],-k[1][0],k[0])):
        if x+w>width:x=0;y+=h+PAD;h=0
        pos[n]=(x,y);x+=w+PAD;h=max(h,t)
    return pos,y+h
def best(items):
    area=sum((w+PAD)*(h+PAD) for w,h in items.values());wide=max(w for w,_ in items.values());o=None
    for W in range(max(wide,256),4097,64):
        pos,H=shelf(items,W)
        if H<=4096 and (o is None or W*H*(1+.08*abs(W-H)/max(W,H))<o[0]):o=(W*H*(1+.08*abs(W-H)/max(W,H)),W,pos,H)
    return o[1:]
def save(im,stem,**kw):
    b=io.BytesIO();im.save(b,'WEBP',method=6,**kw);b=b.getvalue();f=f"{stem}-{hashlib.sha1(b).hexdigest()[:8]}.webp";(OUT/f).write_bytes(b);keep.add(f);print(f'{len(b)//1024:5} KB  {im.size}  {f}');return f
keep=set();OUT.mkdir(exist_ok=True);cache={}
def sheet(v,atlas):
    p=D/f'assets/Graphics/{atlas}/{atlas}_{v[0]+1}.png';return cache.setdefault(p,Image.open(p).convert('RGBA'))
groups={}
for n in S:groups.setdefault(group(n),[]).append(n)
art={}
for g,names in groups.items():
    W,pos,H=best({n:(S[n]['v'][7],S[n]['v'][8]) for n in names});im=Image.new('RGBA',(W,H))
    for n in names:v=S[n]['v'];im.paste(sheet(v,S[n]['atlas']).crop((v[1],v[2],v[1]+v[7],v[2]+v[8])),pos[n])
    art[g]={'file':save(im,g,quality=86 if g.startswith('scenes') else 92,alpha_quality=100),'at':{n:[*pos[n],S[n]['v'][7],S[n]['v'][8]] for n in names}}
# ---- skins: a page of everyday poses plus one page for each kind of weapon
M=json.load(open(D/'skins/generated/manifest.json'));F=M['frames'];pages={}
for n in F:pages.setdefault(family(n),{})[n]=(F[n][2],F[n][3])
layout={p:best(items) for p,items in pages.items()};skins={}
for k in M['skins']:
    f=D/f'skins/generated/{k}.webp';f=f if f.exists() else f.with_suffix('.png')
    if not f.exists():continue
    A=Image.open(f).convert('RGBA');q=A.width//M['width'];skins[k]={'scale':q}
    for p,(W,pos,H) in layout.items():
        im=Image.new('RGBA',(W*q,H*q))
        for n,(x,y) in pos.items():a,b,w,h=[t*q for t in F[n][:4]];im.paste(A.crop((a,b,a+w,b+h)),(x*q,y*q))
        skins[k][p]=save(im,f'{k}-{p}',**(dict(lossless=True,exact=True) if f.suffix=='.png' else dict(quality=90,alpha_quality=95)))
    skins[k]['thumb']=save(Image.open(D/f'skins/generated/{k}-thumb.png').convert('RGBA'),f'{k}-thumb',quality=90,alpha_quality=95)
portraits={p.stem:save(Image.open(p).convert('RGBA'),f'{p.stem}-portrait',quality=92,alpha_quality=100) for p in sorted((D/'menu-portraits/prebuilt').glob('*.png'))}
Image.open(D/'shop-art/IMM_MenuBack_01.png').save(D/'shop-art/IMM_MenuBack_01.webp',quality=90,method=6)
for f in OUT.iterdir():
    if f.name not in keep:f.unlink()
def digest():
    files=sorted({str(p.relative_to(D)) for p in cache}|{'assets/sprites.json','skins/generated/manifest.json'}|{f'skins/generated/{p.name}' for p in (D/'skins/generated').iterdir() if p.stem.removesuffix('-thumb') in skins}|{f'menu-portraits/prebuilt/{k}.png' for k in portraits});h=hashlib.sha256()
    for f in files:h.update(f.encode());h.update((D/f).read_bytes())
    return h.hexdigest()[:16],files
sha,sources=digest();j=lambda o:json.dumps(o,separators=(',',':'))
body='// Generated by tools/pack-art.py. Do not edit.\nexport const PACKED="packed/";\nexport const ART='+j(art)+';\nexport const SKIN_FRAMES='+j({p:{n:[*pos[n],*pages[p][n]] for n in pos} for p,(W,pos,H) in layout.items()})+';\nexport const SKIN_FILES='+j(skins)+';\nexport const PORTRAIT_FILES='+j(portraits)+';\nexport const SOURCE_SHA="'+sha+'";\nexport const SOURCES='+j(sources)+';\n'
(D/'art-packs.js').write_text(body);v=hashlib.sha1(body.encode()).hexdigest()[:8]
for n in('art-loader.js','skin-atlas.js','menu-portraits.js'):
    p=D/n;t=p.read_text();p.write_text(re.sub(r"art-packs\.js(\?v=\w+)?","art-packs.js?v="+v,t))
print('spare:',len(groups.get('spare',[])),groups.get('spare'));print('total',sum((OUT/f).stat().st_size for f in keep)//1024,'KB')
