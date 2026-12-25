import {drawGameOver,drawMissionRecap,GAME_OVER_HITS} from './game-over.js?v=apk-01';
import {drawModeSelection,MODE_CARD,MODE_TITLES,MODE_TITLE_PREFIX} from './mode-select.js?v=apk-02';
import {drawFrostParticles} from './frost-particles.js?v=frost-inked-02';
import {EmberTrail,drawEmberPreview} from './ember-trail.js?v=obsidian-ember-inked-02';
import {createBossRig} from './boss-rig.js?v=apk-01';
import {bossShotPose,bossRigPlacement,bossRigMuzzle,BOSS_SHOT_SOUND,BOSS_COCK_SOUND,bossShotTiming} from './boss-shot-animation.js?v=apk-01';
import {UI_IMAGE_URLS} from './ui-assets.js?v=boomerang-02';
import {preloadUiImages} from './ui-preload.js';
import {createNotebookIntro,loadIntroArt,INTRO_SOUNDS} from './notebook-intro.js?v=notebook-01';
import {fitViewport,bindTouchControls,localPoint,localRect,allowTurn} from './mobile.js?v=apk-07';
import {createSoundPlayer} from './sound-player.js?v=apk-01';
import {DEFAULT_CONTROLS,bindControl,keyLabel} from './controls.js';
import {setMenuFont,menuLettering} from './menu-lettering.js?v=preloaded-menus';
import {CarouselMotion} from './carousel-motion.js';
import {SELECTION_ORDER,drawPlayerSelection} from './player-select.js?v=apk-04';
import {renderMobileShop} from './mobile-shop.js?v=boomerang-02';
import {createBoss,bossTarget,enemyBulletRotation,healthBar} from './boss.js?v=apk-01';
import {effectSound,EFFECT_TEXTURES} from './destruction.js';
import {drawParticle} from './particle-renderer.js';
import {frameOf,frameName,playerFrame,framePlacement,enemyFrame} from './animation.js?v=boomerang-02';
import {BOOMERANG,showcase} from './boomerang-flight.js';
import {ensureBoomerangArt,boomerangReady,drawThrower,drawTucked,drawFlight,worldFlightPath} from './boomerang-art.js?v=boomerang-02';
import {sceneryTile} from './normal-run.js';
import {SKINS,DEFAULT_SKIN,getSkin,cosmeticFrame} from './skins.js?v=bound-skins-02';
import {MENU_PORTRAIT_FRAME,choosePortrait,preloadMenuPortraits} from './menu-portraits.js?v=bound-skins-02';

import {isAtlasSkin,thumbnailUrl,skinThumbnail,preloadSkinThumbnails,ensureSkinAtlas,releaseInactiveAtlases,getAtlasFrame,validateSkinMetadata} from './skin-atlas.js?v=bound-skins-02';
import {World,WEAPONS,SCENES,HAZARDS,WIDTH,HEIGHT,FLOOR,PLAYER_X,freshSave,normalizeSave,buyWeapon} from './engine.js?v=apk-04';
import {COIN_BOOST_DURATION} from './coin-system.js';
import {CLASSIC_MODE,BOMB_MODE,GAME_MODES,getGameMode,modeScoreRecord} from './game-modes.js?v=apk-02';
import {missionDisplayRows,scoreboardForMode} from './progress-ui.js';
import {runPowerupBadges,runPowerupStockLabel} from './run-powerup-hud.js';
const $=s=>document.querySelector(s), canvas=$('#game'),ctx=canvas.getContext('2d'),ui=$('#ui');
// Draw at twice the 960x640 layout on sharp screens; all game code keeps layout units.
const RENDER_SCALE=Math.max(screen.width,screen.height)*(window.devicePixelRatio||1)>1200?2:1;
if(RENDER_SCALE!==1){canvas.width=960*RENDER_SCALE;canvas.height=640*RENDER_SCALE;ctx.scale(RENDER_SCALE,RENDER_SCALE);}
const BOSS_TEST=new URLSearchParams(location.search).get('bossTest')==='1';
let bossRig=null;
const SKIN_KEY='sketchman-browser-skin-v1';
let selectedSkin=DEFAULT_SKIN;
try{const storedSkin=localStorage.getItem(SKIN_KEY);selectedSkin=getSkin(storedSkin).id;
 if(storedSkin==='clay')localStorage.setItem(SKIN_KEY,DEFAULT_SKIN);
}catch{}
// A test link can select a skin without overwriting the player's saved preference.
const previewSkin=new URLSearchParams(location.search).get('skin');
if(previewSkin&&SKINS.some(s=>s.id===previewSkin))selectedSkin=previewSkin;
function equipSkin(id){selectedSkin=getSkin(id).id;try{localStorage.setItem(SKIN_KEY,selectedSkin);}catch{}}
const KEY='sketchman-browser-v1';let save=freshSave(),storageOK=true;try{save=normalizeSave(JSON.parse(localStorage.getItem(KEY)));}catch{};
try{const legacy=JSON.parse(localStorage.getItem('sketchman-keybinds'));if(legacy&&!JSON.parse(localStorage.getItem(KEY))?.settings?.controls){for(const action of ['jump','fire','pause']){const next=bindControl(save.settings.controls,action,legacy[action]);if(next)save.settings.controls=next;}persist();}}catch{}
let state='loading',world=null,assets={},sprites={},missions=[],normalData={patterns:[]},last=0,anim=0,ended=false,returnState='menu',tipTime=0,tutorial=false,toastTimer,music=null,musicName='',pendingMission=[],muteForPause=false,gameOverView={page:'result',hover:null,best:0,newBest:false};
let captureControl=null,controlsReturn=menu,uiImages=new Map();
const emberTrail=new EmberTrail();
let selectionIndex=0,selectionMotion=new CarouselMotion(0,SELECTION_ORDER.length);
const modeCarousel={index:0,motion:null,prev:null,next:null,confirm:null,status:null};
// A mode selection belongs to the run (and survives retry, shop, pause).
let activeGameMode=CLASSIC_MODE;
let activeRunPowerups=[];
let pointerJump=new Set(),pointerFire=new Set(),keys=new Set();
let disposeTouchControls=()=>{};
const resizeViewport=()=>fitViewport(document.documentElement);
resizeViewport();window.addEventListener('resize',resizeViewport);
window.visualViewport?.addEventListener('resize',resizeViewport);
const ICON=n=>`icons/${n}.png`;
const fmt=n=>Math.floor(n).toLocaleString();
// One-time mission reset; leaves wallet, purchases, records and upgrades untouched.
if(!save.missionReset20261102){save.missionIndex=[0,40,80];save.missionProgress={};save.completed=[];save.missionClaimed=[];save.missionReset20261102=true;try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}}
// The secret home-screen code keeps the wallet topped up after every purchase.
const MONEY_CODE='1225',UNLIMITED_COINS=999999999;
function persist(){if(save.unlimited)save.coins=UNLIMITED_COINS;try{localStorage.setItem(KEY,JSON.stringify(save));}catch{storageOK=false;}}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);}
const soundPlayer=createSoundPlayer();
const soundNames={shoot:['S_0002_GunFire.wav','S_0003_ShotgunFire.wav','S_0004_SMGFire.wav','S_0005_Rpg2.wav','S_0038_ShootArrow.wav','S_0002_GunFire.wav','S_0005_Rpg2.wav','S_0048_ShockwaveGun.wav','S_0049_Shockwave2.wav','S_0049_Shockwave2.wav','S_0050_BoomerangThrow.wav'],coin:'S_0016_Coin2.wav',jump:'S_0011_Jump.wav',hit:'S_0009_DryThump.wav',explosion:'S_0015_Explosion2.wav',health:'S_0037_PowerupHP.wav',shield:'S_0047_Invincible.wav',coinBoost:'S_0037_PowerupHP.wav',revive:'S_0046_Resurect.wav',complete:'S_0040_MissionDone.wav',click:'S_0001_Click.wav',arrowExplode:'S_0039_ArrowExplode.wav',boomerangHit:'S_0052_BoomerangHit.wav',boomerangCatch:'S_0053_BoomerangCatch.wav'};
const BOOMERANG_SPIN_SOUND='assets/Sounds/Sfx/S_0051_BoomerangSpin.wav';
const BOOMERANG_SOUNDS=['S_0050_BoomerangThrow.wav','S_0052_BoomerangHit.wav','S_0053_BoomerangCatch.wav'].map(n=>'assets/Sounds/Sfx/'+n).concat(BOOMERANG_SPIN_SOUND);
function sfx(event,id=0){if(!save.settings.sound)return;let file=effectSound(event,id)||soundNames[event];if(Array.isArray(file))file=file[id]||file[0];if(file)soundPlayer.play(`assets/Sounds/Sfx/${file}`,save.settings.volume*.55);}
// Preload menu music during the intro instead of fetching it after the menu appears.
// Browsers can block audible autoplay until a user gesture; resume it on the first
// interaction rather than silently leaving the menu without music.
let streamingMusic=null,streamingName='';
function musicTrack(name){
 if(!streamingMusic){streamingMusic=new Audio();streamingMusic.preload='auto';streamingMusic.loop=true;}
 if(streamingName!==name){streamingName=name;streamingMusic.src=`assets/Sounds/Music/${name}`;streamingMusic.load();}
 return streamingMusic;
}
function warmMenuMusic(){musicTrack('M_0001_Menu.mp3');}
function playMusic(){
 if(!music||!save.settings.music||muteForPause)return;
 music.volume=save.settings.volume*.36;
 if(!music.paused)return;
 const pending=music.play();
 if(pending?.catch)pending.catch(()=>{}); // Autoplay permission may require a gesture.
}
function setMusic(name){
 if(musicName===name&&music){playMusic();return;}
 if(music)music.pause();
 musicName=name;music=musicTrack(name);
 if(name==='M_0001_Menu.mp3')try{music.currentTime=0;}catch{}
 playMusic();
}
function updateMusic(){
 if(!music)return;
 music.volume=save.settings.volume*.36;
 if(save.settings.music&&!muteForPause)playMusic();else music.pause();
}
// Capture the first genuine interaction, including taps and keyboard input,
// to unlock music on browsers that restrict autoplay.
function unlockMenuAudio(){soundPlayer.unlock();if(state!=='paused')playMusic();}
// Mobile browsers can suspend audio when the tab is backgrounded or the screen locks.
document.addEventListener('visibilitychange',()=>{if(!document.hidden){soundPlayer.unlock();if(state!=='paused')updateMusic();}});
window.addEventListener('pageshow',()=>{soundPlayer.unlock();if(state!=='paused')updateMusic();});
window.addEventListener('pointerdown',unlockMenuAudio,{capture:true});
window.addEventListener('keydown',unlockMenuAudio,{capture:true});
window.addEventListener('touchend',unlockMenuAudio,{capture:true,passive:true});

function img(n,x,y,w,h,alpha=1){const im=assets[n];if(!im)return;ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(im,x,y,w??im.width,h??im.height);ctx.restore();}
function sprite(n,x,y,scale=1,flip=false,alpha=1){const im=assets[n];if(!im)return;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(im,-im.width*scale/2,-im.height*scale,im.width*scale,im.height*scale);ctx.restore();}
function original(n,x,y,w,h){const s=sprites[n];if(!s)return;const v=s.v;img(n,x+v[11]*(w/v[5]),y+v[12]*(h/v[6]),v[7]*(w/v[5]),v[8]*(h/v[6]));}
function text(s,x,y,size=24,color='#1b4d79',align='left'){ctx.fillStyle=color;ctx.font=`italic bold ${size}px 'Trebuchet MS',sans-serif`;ctx.textAlign=align;ctx.fillText(s,x,y);}
function paper(){ctx.fillStyle='#efefdd';ctx.fillRect(0,0,960,640);if(assets.IMM_MenuBack_01)img('IMM_MenuBack_01',0,0,960,640);else{ctx.strokeStyle='#8ab5bb28';ctx.lineWidth=.6;ctx.beginPath();for(let x=0;x<960;x+=18){ctx.moveTo(x,0);ctx.lineTo(x,640);}for(let y=0;y<640;y+=18){ctx.moveTo(0,y);ctx.lineTo(960,y);}ctx.stroke();}}
// Fit the visible numeral bounds, including italic overhang, inside the artwork.
function coinNumber(value,x,y,width,height,size=24,color='#173f68'){
 const label=String(value);ctx.save();ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='alphabetic';
 ctx.font=`italic bold ${size}px 'Trebuchet MS',sans-serif`;
 let m=ctx.measureText(label),inkWidth=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,inkHeight=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
 const fit=Math.min(1,(width-8)/Math.max(m.width,inkWidth),(height-6)/Math.max(1,inkHeight));
 ctx.font=`italic bold ${size*fit}px 'Trebuchet MS',sans-serif`;m=ctx.measureText(label);
 ctx.fillText(label,x+(width-m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2+m.actualBoundingBoxLeft,y+(height+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);ctx.restore();
}
function notebook(){img('SCN_NoteBookTop_01',0,0,960,20);img('SCN_NoteBookBottom_01',0,620,960,20);img('SCN_NoteBookLeft_01',0,0,18,640);img('SCN_NoteBookRight_01',944,0,16,640);}
// Change this unique splash phrase on every published gameplay update.
const VERSION_SPLASH=BOSS_TEST?'BOSS RIG QUICK TEST':'FLIP OUT!';
let versionSplashImage=null;
function drawVersionSplash(pop=1){
 if(!versionSplashImage)versionSplashImage=menuLettering(VERSION_SPLASH);
 if(!versionSplashImage?.width)return;
 // Pulse at a relaxed pace without ever covering the main-menu buttons.
 const pulse=1+.11*Math.sin(anim*3.3);
 const width=Math.min(280,versionSplashImage.width*.56)*pulse*pop;
 const height=width*versionSplashImage.height/versionSplashImage.width;
 ctx.save();ctx.translate(295,178);ctx.rotate(-.13);ctx.drawImage(versionSplashImage,-width/2,-height/2,width,height);ctx.restore();
}
// Source pixel rectangles measured from IMM_MainMenu_01 in the original APK.
// The image is an 860 x 589 trimmed sprite, displayed at its native saved offset.
const MENU_SPRITE_SCALE_X=890/968,MENU_SPRITE_SCALE_Y=596/648;
const MENU_SPRITE_X=35+55*MENU_SPRITE_SCALE_X,MENU_SPRITE_Y=13+18*MENU_SPRITE_SCALE_Y;
const MAIN_MENU_ART_RECTS={
 Play:[271,309,317,111], Shop:[296,416,266,94], Scores:[576,435,272,73],
 Tutorial:[302,511,256,69], Options:[582,508,272,73], Controls:[6,508,272,73], Skins:[6,435,272,73]
};
let hoveredMainMenuButton=null,mainMenuPaint=null,controlsArt=null;
let previousMenuPortrait=null,menuPortraitImages=new Map();
function getControlsArt(){
 if(controlsArt)return controlsArt;const src=assets.IMM_MainMenu_01;if(!src)return null;
 // Reuse the right-hand button at its native proportions, rather than flattening Shop.
 const [x,y,w,h]=MAIN_MENU_ART_RECTS.Options;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(src,x,y,w,h,0,0,w,h);
 const base=c.getImageData(0,0,w,h),d=base.data;
 for(let row=10;row<59;row++){const q=(row*w+38)*4;for(let col=52;col<224;col++){const p=(row*w+col)*4;for(let ch=0;ch<4;ch++)d[p+ch]=d[q+ch];}}
 const dark=tintMainMenuBlue(base,false),light=tintMainMenuBlue(base,true);
 const label=menuLettering('Controls');controlsArt={cv,c,dark,light,label};return controlsArt;
}

function tintMainMenuBlue(pixels,light){
 const result=new ImageData(new Uint8ClampedArray(pixels.data),pixels.width,pixels.height);
 const values=result.data;
 for(let i=0;i<values.length;i+=4){
  const r=values[i],g=values[i+1],b=values[i+2],a=values[i+3];
  if(!a)continue;
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),delta=hi-lo;
  if(hi<1||delta/hi<.145||b<=r+18||b<=g+8)continue;
  // Hue for blue-dominant pixels, in degrees. Red and white lettering remain untouched.
  const hue=60*(4+(r-g)/delta);
  if(hue<175||hue>260)continue;
  const strength=Math.max(0,Math.min(1,(hi-42)/70));
  const rr=light?Math.min(255,r+115):r*.15;
  const gg=light?Math.min(255,g+92):g*.61;
  const bb=light?Math.min(255,b+39):b*.87;
  values[i]=r+(rr-r)*strength;
  values[i+1]=g+(gg-g)*strength;
  values[i+2]=b+(bb-b)*strength;
 }
 return result;
}
function getMainMenuPaint(){
 if(mainMenuPaint)return mainMenuPaint;
 const source=assets.IMM_MainMenu_01;
 if(!source)return null;
 const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
 const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(source,0,0);
 const src=source.getContext('2d',{willReadFrequently:true}),tiles={};
 for(const [name,rect]of Object.entries(MAIN_MENU_ART_RECTS)){
  if(name==='Controls'||name==='Skins')continue;
  const [x,y,w,h]=rect,pixels=src.getImageData(x,y,w,h);
  const dark=name==='Play'?pixels:tintMainMenuBlue(pixels,false);
  const light=name==='Play'?tintMainMenuBlue(pixels,true):pixels;
  tiles[name]={rect,dark,light};
  c.putImageData(dark,x,y);
 }
 // Remove the retired More Games artwork before adding the final Controls tile.
 c.clearRect(0,501,288,88);
 const art=getControlsArt(),[x,y,w,h]=MAIN_MENU_ART_RECTS.Controls;
 const scale=Math.min(w*.82/art.label.width,h*.88/art.label.height);
 const tw=art.label.width*scale,th=art.label.height*scale;
 const controlTile={rect:[x,y,w,h]};
 for(const state of ['dark','light']){art.c.putImageData(art[state],0,0);art.c.drawImage(art.label,(w-tw)/2,(h-th)/2,tw,th);controlTile[state]=art.c.getImageData(0,0,w,h);}
 tiles.Controls=controlTile;c.putImageData(controlTile.dark,x,y);
 // The new Skins button uses the same blue button art and hover treatment.
 const [sx,sy,sw,sh]=MAIN_MENU_ART_RECTS.Skins;
 const skinsLabel=menuLettering('Skins');const skinsScale=Math.min(sw*.82/skinsLabel.width,sh*.88/skinsLabel.height);
 const skinsTile={rect:[sx,sy,sw,sh]};
 for(const mode of ['dark','light']){art.c.putImageData(art[mode],0,0);art.c.drawImage(skinsLabel,(sw-skinsLabel.width*skinsScale)/2,(sh-skinsLabel.height*skinsScale)/2,skinsLabel.width*skinsScale,skinsLabel.height*skinsScale);skinsTile[mode]=art.c.getImageData(0,0,sw,sh);}
 tiles.Skins=skinsTile;c.putImageData(skinsTile.dark,sx,sy);
 mainMenuPaint={canvas,context:c,tiles,active:null};
 return mainMenuPaint;
}
// The title figure is a finished picture per skin, drawn over the original one
// at full resolution. It shares the original line work, so it lines up exactly.
let menuPortrait=null;
function chooseNextMenuPortrait(){
 if(!menuPortraitImages.size)return;
 previousMenuPortrait=choosePortrait(previousMenuPortrait);
 menuPortrait=menuPortraitImages.get(previousMenuPortrait)||null;
}
// The finished menu art without paper, for the intro to assemble piece by piece.
function introMenuArt(){
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=640;const c=canvas.getContext('2d'),paint=getMainMenuPaint(),sx=MENU_SPRITE_SCALE_X,sy=MENU_SPRITE_SCALE_Y;
 c.drawImage(paint.canvas,MENU_SPRITE_X,MENU_SPRITE_Y,paint.canvas.width*sx,paint.canvas.height*sy);
 if(menuPortrait){const f=MENU_PORTRAIT_FRAME;c.drawImage(menuPortrait,MENU_SPRITE_X+f.x*sx,MENU_SPRITE_Y+f.y*sy,f.width*sx,f.height*sy);}
 return {canvas,muzzle:{ox:MENU_SPRITE_X,oy:MENU_SPRITE_Y,sx,sy},buttons:Object.entries(MAIN_MENU_ART_RECTS).map(([name,rect])=>({name,rect}))};
}
// What the intro borrows from the game: art, the equipped skin and the mixer.
const introKit={
 paper:()=>assets.IMM_MenuBack_01,
 sprite:(target,name,x,y,scale=1,alpha=1)=>drawSprite(target,name,x,y,scale,false,alpha),
 skin:name=>cosmeticFrame(name,selectedSkin),
 frameEdges:()=>notebook(),
 splash:pop=>drawVersionSplash(pop),
 menuArt:introMenuArt,
 sound:(url,volume,rate)=>{if(save.settings.sound)soundPlayer.play(url,save.settings.volume*volume*.75,{rate});}
};
// Waits for the tap that browsers require before sound, then plays. A second tap skips.
async function openNotebook(intro){
 menuPortrait=menuPortraitImages.get(selectedSkin)||null;previousMenuPortrait=menuPortrait?selectedSkin:null;
 const cover=$('#openNotebook');intro.ready(menuLettering('Tap to open'));cover.setAttribute('aria-label','Open the sketchbook');cover.disabled=false;
 await soundPlayer.preload(INTRO_SOUNDS);
 await new Promise(resolve=>{
  let opened=false;
  const act=()=>{
   if(opened){intro.skip();return;}
   opened=true;soundPlayer.unlock();primeMenuMusic();cover.setAttribute('aria-label','Skip the intro');
   if(window.matchMedia('(prefers-reduced-motion:reduce)').matches){finish();return;}
   intro.play().then(finish);
  };
  const key=e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab'||e.key==='Shift')return;e.preventDefault();e.stopPropagation();soundPlayer.unlock();act();};
  const finish=()=>{document.removeEventListener('keydown',key,true);cover.onclick=null;resolve();};
  cover.onclick=act;document.addEventListener('keydown',key,true);
 });
 intro.stop();keepMenuPortrait=true;
}
// iPhones only let music start inside a tap, so claim it silently for later.
function primeMenuMusic(){
 if(!save.settings.music)return;const track=musicTrack('M_0001_Menu.mp3');track.muted=true;
 track.play()?.then(()=>{if(music!==track)track.pause();track.muted=false;}).catch(()=>{track.muted=false;});
}
let keepMenuPortrait=false;
function renderMenu(){
 paper();
 ctx.save();
 const paint=mainMenuPaint;
 if(paint){
  const next=paint.tiles[hoveredMainMenuButton]?hoveredMainMenuButton:null;
  if(next!==paint.active){
   if(paint.active){const t=paint.tiles[paint.active];paint.context.putImageData(t.dark,t.rect[0],t.rect[1]);}
   if(next){const t=paint.tiles[next];paint.context.putImageData(t.light,t.rect[0],t.rect[1]);}
   paint.active=next;
  }
  ctx.drawImage(paint.canvas,MENU_SPRITE_X,MENU_SPRITE_Y,paint.canvas.width*MENU_SPRITE_SCALE_X,paint.canvas.height*MENU_SPRITE_SCALE_Y);
  if(menuPortrait){const f=MENU_PORTRAIT_FRAME;ctx.drawImage(menuPortrait,MENU_SPRITE_X+f.x*MENU_SPRITE_SCALE_X,MENU_SPRITE_Y+f.y*MENU_SPRITE_SCALE_Y,f.width*MENU_SPRITE_SCALE_X,f.height*MENU_SPRITE_SCALE_Y);}
 }
 ctx.restore();drawVersionSplash();notebook();
}
let optionsHover=null,optionsPanels=[],optionsPainted=-1;
function prepareOptionsPanels(){
 const make=()=>{const c=document.createElement('canvas');c.width=520;c.height=344;return c;};
 const panel=make(),p=panel.getContext('2d'),base=assets.IMM_Options_01;
 p.drawImage(base,2,2,516,340);
 const rects=[[66,230,154,63,'IMM_Options_MusicON_01'],[280,230,175,66,'IMM_Options_SoundON_01']];
 // Separate the two labels from the panel, so ON never draws over a baked OFF label.
 const off=rects.map(([x,y,w,h])=>p.getImageData(x,y,w,h));
 const clean=p.getImageData(0,0,520,344),data=clean.data;
 for(const [x,y,w,h]of rects)for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++){
  const dest=(row*520+col)*4,source=(row*520+244)*4;
  for(let ch=0;ch<4;ch++)data[dest+ch]=data[source+ch];
 }
 p.putImageData(clean,0,0);
 for(let state=0;state<4;state++){
  const frame=make(),c=frame.getContext('2d');c.drawImage(panel,0,0);
  rects.forEach(([x,y,w,h,name],i)=>{if(state&(1<<i))c.drawImage(assets[name],x+2,y+2,w-4,h-4);else c.putImageData(off[i],x,y);});
  optionsPanels.push(frame);
 }
 panel.width=panel.height=0;
}
function renderOriginalOptions(force=false){
 const state=(save.settings.music||optionsHover==='music'?1:0)|(save.settings.sound||optionsHover==='sound'?2:0);
 if(!force&&optionsPainted===state)return;optionsPainted=state;paper();
 ctx.drawImage(optionsPanels[state],220,64);notebook();
}
function prepareMenus(){
 prepareOptionsPanels();getMainMenuPaint();versionSplashImage=menuLettering(VERSION_SPLASH);
 for(const label of ['CLASSIC','OOPS ALL BOMBS','Choose a Mode','Select Mode','More Settings','Controls','About','Codes','Reset all','Export save','Import save','Back','Reset','Resume','Restart','Menu','Weapons','Missions','Retry','Share score','Jump','Fire','Pause','Choose a key to change it','Press a key','Skins','Original Sketchman','Shadow',...SKINS.map(s=>s.name)])menuLettering(label);
 for(const code of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c=>'Key'+c).concat([...'0123456789'].flatMap(c=>['Digit'+c,'Numpad'+c]),['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Backspace',...Object.values(save.settings.controls)]))menuLettering(keyLabel(code));
 // These source layers are now retired; the renderer only keeps finished artwork.
 for(const name of ['IMM_MainMenu_01','IMM_Options_01','IMM_Options_MusicON_01','IMM_Options_SoundON_01']){const source=assets[name];source.width=source.height=0;delete assets[name];}
}
// Atlas frames retain the original APK frame's trim, size, origin and timing.
// No recoloring, Canvas allocations or shader work occurs during gameplay.
function drawSprite(target,n,x,y,scale=1,flip=false,alpha=1,rotation=0){
 const atlas=getAtlasFrame(n),meta=sprites[atlas?.frame||n],im=atlas?.image||assets[n];
 if(!im||!meta){if(n.startsWith('SKIN_'))console.error('Missing equipped skin frame:',n);return false;}
 const p=framePlacement(meta,0,0,scale);
 target.save();target.translate(x,y);target.rotate(rotation);
 if(flip)target.scale(-1,1);
 target.globalAlpha=alpha;
 // Obsidian's lava and warm glow are baked into its PNG atlas.
 // Only its moving fire trail is a separate cosmetic effect.
 if(atlas)target.drawImage(im,...atlas.box,p.x,p.y,p.w,p.h);
 else target.drawImage(im,p.x,p.y,p.w,p.h);
 target.restore();return true;
}
function drawFrame(n,x,y,scale=1,flip=false,alpha=1,rotation=0){
 return drawSprite(ctx,n,x,y,scale,flip,alpha,rotation);
}
function drawHealthBar(x,y,fraction){
 drawFrame('GPROP_DamageBarBase_01',x,y,1);
 ctx.save();ctx.beginPath();ctx.rect(x-32,y-3,64*fraction,6);ctx.clip();drawFrame('GPROP_DamageBar_01',x,y,1);ctx.restore();
}
// Reuse the original APK coin frames and invincibility pickup, then cache all
// recolors and the new double-coins artwork once during the loading screen.
function prepareCoinArtwork(){
 const greenFilter='hue-rotate(88deg) saturate(1.7)';
 for(let frame=1;frame<=6;frame++){
  const suffix=String(frame).padStart(2,'0'),originalName='CON_Coin_'+suffix,source=assets[originalName];
  if(!source)throw new Error('Missing coin frame '+originalName);
  for(const tier of ['green','red']){
   const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
   const paint=canvas.getContext('2d');
   if(tier==='red'){
    // Fire Red (#FF1E00): map the original coin's shading and linework onto
    // a fixed red hue. Preserve animation frames, outlines and transparency.
    paint.drawImage(source,0,0);
    const pixels=paint.getImageData(0,0,canvas.width,canvas.height),rgba=pixels.data;
    for(let i=0;i<rgba.length;i+=4){
     if(!rgba[i+3])continue;
     const brightness=Math.max(rgba[i],rgba[i+1],rgba[i+2])/255;
     const shade=brightness<.2?brightness*.7:.08+brightness*.92;
     const glint=Math.max(0,(brightness-.85)/.15)*.16;
     rgba[i]=Math.min(255,Math.round(255*shade+20*glint));
     rgba[i+1]=Math.round(30*shade+160*glint);
     rgba[i+2]=Math.round(28*glint);
    }
    paint.putImageData(pixels,0,0);
   }else{
    paint.filter=greenFilter;paint.drawImage(source,0,0);paint.filter='none';
   }
   const name='COIN_'+tier+'_'+suffix;assets[name]=canvas;sprites[name]=sprites[originalName];
  }
 }
 const source=assets.PWR_Invincible_01,coin=assets.CON_Coin_03;
 if(!source||!coin)throw new Error('Missing original powerup artwork for Coin Frenzy');
 const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
 const paint=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 paint.filter='hue-rotate(-60deg) saturate(1.35)';paint.drawImage(source,0,0);paint.filter='none';
 const size=Math.min(w,h)*.58;
 paint.fillStyle='#ffe18b9c';paint.beginPath();paint.arc(w/2,h/2-5,size*.54,0,Math.PI*2);paint.fill();
 paint.drawImage(coin,(w-size)/2,(h-size)/2-5,size,size);
 paint.textAlign='center';paint.textBaseline='middle';paint.lineJoin='round';
 paint.font='900 '+Math.max(13,Math.round(h*.25))+'px Trebuchet MS, sans-serif';
 paint.lineWidth=Math.max(3,h*.055);paint.strokeStyle='#54260c';paint.strokeText('x2',w*.51,h*.78);
 paint.fillStyle='#fff2a0';paint.fillText('x2',w*.51,h*.78);
 assets.PWR_CoinBoost_01=canvas;sprites.PWR_CoinBoost_01=sprites.PWR_Invincible_01;
}
function renderBoss(w){const b=w.boss||w.bossDeath;if(!b)return;const dying=!!w.bossDeath&&!w.boss,alpha=dying?Math.min(1,(.7-b.deathTime)*4):1;
 drawFrame('ENM_Jeep_01',b.x,b.y,1,false,alpha);
 if(!dying&&bossRig){
  const pose=bossShotPose(b),place=bossRigPlacement(b);ctx.save();ctx.translate(place.x,place.y);bossRig.draw(ctx,pose);ctx.restore();
  if(b.shotAge<Math.min(.055,bossShotTiming(b.interval).scale*.08)){const muzzle=bossRigMuzzle(b,pose);ctx.save();ctx.translate(muzzle.x,muzzle.y);ctx.rotate(pose.angle+pose.lean);ctx.fillStyle='#fff4bb';ctx.strokeStyle='#b93a20';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-2,-2);ctx.lineTo(-14,-9);ctx.lineTo(-11,-2);ctx.lineTo(-23,0);ctx.lineTo(-11,3);ctx.lineTo(-15,10);ctx.lineTo(-2,3);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
 }else drawFrame(frameName(dying?'ENM_EnemyBOSS_Death_':'ENM_EnemyBOSS_Idle_',frameOf(dying?'bossDeath':'bossIdle',dying?b.deathTime:b.t)),b.x-100,b.y-100,1,false,alpha);
 for(const dx of [-85,110])drawFrame('ENM_JeepWheel_01',b.x+dx,b.y+48,1,false,alpha,b.t*2*1000*Math.PI/180);
 if(!dying&&b.healthShown)drawHealthBar(b.x-90,b.y-200,Math.max(0,b.hp/b.maxHp));
}
function renderWorld(){
 const w=world;
 if(assets.gamePaper)ctx.drawImage(assets.gamePaper,0,0,960,640,0,0,960,640);else paper();
 // Exact original scenery sequence, parallax, cropped tile offsets, and rear/front ground layers.
 const start=Math.floor((w.backgroundScroll-768)/1024),end=Math.ceil((w.backgroundScroll+1220)/1024);
 for(let i=start;i<=end;i++){if(i<0)continue;drawFrame(sceneryTile(i),i*1024-w.backgroundScroll+256,218,2);}
 let off=w.scroll%1024;for(let x=-off;x<960;x+=1024)original('SCN_Floor_01',x,400,1024,64);
 ctx.save();if(save.settings.shake&&w.shake>0)ctx.translate(Math.sin(anim*71)*w.shake,Math.cos(anim*91)*w.shake*.4);
 if(w.boss?.phase==='pass')renderBoss(w);
 // Draw all shadows first; animation trim never moves their world anchors.
 for(const e of w.entities){if(e.x>1160||e.type==='coin'||e.type==='health'||e.type==='shield')continue;const nearFloor=e.y-e.h/2>350;if(nearFloor)img('SCN_Shadow_01',e.x-45,473,90,14,.22);}
 // Keep the death frames visible at the original player anchor. The prior
 // deathSlide moved the character beyond the right edge before the clip ended.
 const actorX=PLAYER_X,actorY=w.y-64;
 // World-space trail is drawn before actors and obstacles, so lingering
 // flames cannot cover enemy tells or obstruct gameplay visibility.
 if(selectedSkin==='obsidian_ember')emberTrail.draw(ctx,w);
 const shadowScale=Math.max(.3,1-(FLOOR-w.y)/400);img('SCN_Shadow_01',actorX-50*shadowScale,476,100*shadowScale,14,.32);
 for(const e of w.entities){if(e.x>1200)continue;const cy=e.y-e.h/2;
  if(e.type==='coin'){const prefix=e.id===1?'COIN_green_':e.id===2?'COIN_red_':'CON_Coin_';drawFrame(frameName(prefix,frameOf('coin',e.age)),e.x,cy,1);}
  else if(e.type==='health'||e.type==='shield'||e.type==='coinBoost')drawFrame(e.type==='health'?'PWR_Health_01':e.type==='shield'?'PWR_Invincible_01':'PWR_CoinBoost_01',e.x,cy+(e.sourcePowerup?0:Math.sin(e.age*4)*3),e.sourcePowerup?1:.55);
  else if(e.type==='enemy'){
   const fade=e.dying?Math.max(0,1-(e.deathTime-.3)/.2):1;
   drawFrame(enemyFrame(e),e.x,e.y-64,1,e.facingRight??e.moveSpeed<0,fade);

  }else{
   let n=e.sprite;
   if(e.id===4)n=frameName('HAZ_Saw_',frameOf('saw',e.age));
   if(e.id===3)n=frameName('HAZ_Mine_',frameOf('mine',e.age));
   if(e.id===7)n=frameName('HAZ_Ray_',frameOf('ray',e.age));
   drawFrame(n,e.x,cy,1,e.moveSpeed<0);
  }
  const bar=healthBar(e);if(bar)drawHealthBar(bar.x,bar.y,bar.fraction);
 }
 if((w.boss||w.bossDeath)?.phase!=='pass')renderBoss(w);
 for(const b of w.bullets){const angle=Math.atan2(b.vy,b.vx);
  if(b.kind==='arrow'||b.kind==='shard')drawFrame(b.kind==='shard'?'BUL_SantaBullet_01':'BUL_GrenadeArrow_01',b.x,b.y,1,false,1,angle);
  else if(b.kind==='boomerang'){if(b.phase==='fly')drawFlight(ctx,b,{path:b.loose?null:worldFlightPath(b,w.handAt(BOOMERANG.grab),FLOOR),floor:FLOOR});}
  else if(b.kind==='shock'){const alpha=b.age<.15?.78:Math.max(0,.78-(b.age-.15)*3.5);drawFrame(frameName('PROP_Shield_',1+Math.floor(b.age/.064)%3),b.x,b.y,1+b.age*6,false,alpha,angle);}
  else if(b.kind==='beam')drawFrame('PROP_RedBeam_01',b.x,b.y,b.side?.25:.5,false,b.side?.6:1,angle);
  // The two outer clone hitboxes are invisible in the APK.
  else if(b.kind==='clone'){if(!b.side)drawFrame(b.y<w.y-70?frameName('CHR_Roll_',frameOf('roll',w.t%.245)):frameName('CHR_Run_',frameOf('run',w.t)),b.x,b.y,1,false,.6);}
  else drawFrame('BUL_SantaBullet_01',b.x,b.y,b.kind==='homing'?1.4:1,false,1,angle);
 }
 for(const b of w.enemyBullets)drawFrame(b.sprite||'BUL_HeliBullet_01',b.x,b.y,1,false,1,enemyBulletRotation(b));
 const n=playerFrame(w),blink=!w.dead&&w.invincible>0&&w.invincible<1.5&&Math.floor(w.t*10)%2;
 const frostX=n==='CHR_DeadFloor_01'?actorX+20:actorX,frostY=n==='CHR_DeadFloor_01'?FLOOR-22:actorY;
 if(!blink&&selectedSkin==='frost_runner')drawFrostParticles(ctx,frostX,frostY,w.t,1,'back');
 if(!blink){if(n==='CHR_DeadFloor_01')drawFrame(cosmeticFrame(n,selectedSkin),actorX+20,FLOOR-22,1);else if(!drawBoomerangPlayer(w,n,actorX,actorY))drawFrame(cosmeticFrame(n,selectedSkin),actorX,actorY,1);}
 // Frost snow and glints share the player anchor, only while the Frost Runner
 // sprite is visible (including death states).
 if(!blink&&selectedSkin==='frost_runner')drawFrostParticles(ctx,frostX,frostY,w.t,1,'front');
 if(w.invincible>1.5)drawFrame(frameName('PROP_Shield_',frameOf('shield',w.t)),actorX+30,actorY-4,w.gliding?.8:1,false,.85);
 if(w.weapon.id!==BOOMERANG.id&&w.poseTimer>0&&w.cooldown>w.weapon.rate-.13){const mx=PLAYER_X+[35,35,35,40,20,35,40,35,35,35][w.weapon.id],my=w.y-64+[-29,-10,-15,-30,-34,-29,-30,-10,-10,-10][w.weapon.id];
  if(assets.ParExpStar_01){ctx.save();ctx.translate(mx+10,my);ctx.rotate(w.t*17);ctx.drawImage(assets.ParExpStar_01,-15,-15,30,30);ctx.restore();}
  else{ctx.strokeStyle='#fdb72e';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(mx,my-12);ctx.lineTo(mx+14,my+1);ctx.lineTo(mx+28,my-6);ctx.stroke();}
 }
 for(const p of w.particles)drawParticle(ctx,p,assets);
 ctx.restore();
 // Foreground ink is in front of feet, matching the APK's layer order.
 off=w.foregroundScroll%1024;for(let x=-off;x<960;x+=1024)original('SCN_FrontFloor_01',x,482,1024,55);
 if(w.flash>0){ctx.fillStyle=`rgba(187,46,35,${w.flash*1.4})`;ctx.fillRect(0,0,960,640);}
 coinNumber(fmt(w.coins),100,52,88,34,25,'#fff');
 if(w.coinBoostTimer>0){const multiplier=w.effects.doubleCoins?4:2;ctx.save();ctx.fillStyle='#fff5d8e8';ctx.strokeStyle='#3c6d4b';ctx.lineWidth=2;ctx.fillRect(205,36,170,37);ctx.strokeRect(205,36,170,37);text('COINS x'+multiplier+'  '+Math.ceil(w.coinBoostTimer)+'s',215,61,18,'#266341');ctx.restore();}
 ctx.save();ctx.beginPath();ctx.rect(350,536,264*w.hp/100,29);ctx.clip();img('HUD_HealthBar_01',350,536,264,29);ctx.restore();
 text(`${fmt(w.distance)}m`,480,600,25,'#fff','center');
 if(!tutorial && w.t<2.4){
  const fade=Math.max(0,Math.min(1,(2.4-w.t)/.7));
  ctx.save();ctx.globalAlpha=fade;ctx.fillStyle='#f8f3dcdf';
  ctx.strokeStyle='#44627d';ctx.lineWidth=1.4;
  ctx.fillRect(354,83,252,34);ctx.strokeRect(354,83,252,34);
  text(w.mode.name,480,106,16,'#20466b','center');ctx.restore();
 }
 if(tutorial){const t=w.t,tip=t<5?`Tap JUMP or ${keyLabel(save.settings.controls.jump)} to leap over obstacles.`:t<11?'Press again to DOUBLE JUMP and ROLL.':t<17?'Third press + HOLD to GLIDE.':t<24?`Hold FIRE or ${keyLabel(save.settings.controls.fire)}. You can shoot while airborne!`:'Collect coins. Avoid or destroy the red obstacles.';ctx.fillStyle='#fffdeacc';ctx.fillRect(150,125,660,42);text(tip,480,153,21,'#24537a','center');}
 notebook();
}

function button(label,fn,cls='ink'){const b=document.createElement('button');b.className=cls;b.textContent=label;b.onclick=()=>{sfx('click');fn();};return b;}
function screen(title,{close=menu,balance=false}={}){if(state==='over'&&world)renderWorld();else{paper();notebook();}ui.innerHTML='';const s=document.createElement('section');s.className='screen';const h=document.createElement('header');const t=document.createElement('h1');t.textContent=title;h.append(t);if(balance){const bal=document.createElement('span');bal.className='balance';bal.textContent=`◉ ${fmt(save.coins)}`;h.append(bal);}const b=button('',close,'screen-back-arrow');b.setAttribute('aria-label','Back');b.innerHTML='<img src="shop-art/IMM_BackButton_01.png" alt="">';h.append(b);s.append(h);const c=document.createElement('div');c.className='content';s.append(c);ui.append(s);return {s,c,h};}
const MAIN_MENU_BUTTONS=[
 ['Play',gameModesScreen],['Shop',()=>shop('menu')],['Scores',scores],
 ['Tutorial',()=>startRun(true)],['Options',settings],['Skins',skinsScreen],['Controls',()=>controlsScreen(menu)]
];

function updateModeCarousel(){
 if(state!=='game-modes'||!modeCarousel.motion)return;
 const m=modeCarousel,mode=GAME_MODES[m.index];
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){m.motion.position=m.motion.target;m.motion.dragging=false;}
 m.status.textContent=mode.name+' selected. '+mode.description+' Boss drops '+mode.bossRewardLabel+'. '+(m.index+1)+' of '+GAME_MODES.length;
 m.prev.disabled=m.index===0;
 m.next.disabled=m.index===GAME_MODES.length-1;
 m.confirm.setAttribute('aria-label','Select Mode: '+mode.name);
}
function renderModeSelection(){
 paper();notebook();
 drawModeSelection({index:modeCarousel.index,position:modeCarousel.motion.position,save,t:anim,draw:drawFrame,text,number:coinNumber,
  card:(x,y,scale)=>{const im=assets[MODE_TITLE_PREFIX+'card'];if(im)ctx.drawImage(im,x-im.width*scale/2,y-im.height*scale/2,im.width*scale,im.height*scale);},
  title:(mode,x,y,scale)=>{const im=assets[MODE_TITLE_PREFIX+mode.id];if(!im)return;const k=Math.min(1.12,240/im.width)*scale;ctx.drawImage(im,x-im.width*k/2,y-im.height*k/2,im.width*k,im.height*k);}});
}
function modeCarouselSlideSound(){
 if(save.settings.sound)soundPlayer.play('assets/Sounds/Sfx/S_0001_Click.wav',save.settings.volume*.24,{rate:.86});
}
function browseMode(delta){
 if(state!=='game-modes')return;
 const next=Math.max(0,Math.min(GAME_MODES.length-1,modeCarousel.index+delta));
 if(next===modeCarousel.index)return;
 modeCarousel.index=next;modeCarousel.motion.go(next);modeCarouselSlideSound();
 updateModeCarousel();
}
function confirmGameMode(){
 if(state!=='game-modes'||!modeCarousel.motion?.settled)return;
 const mode=GAME_MODES[modeCarousel.index];
 if(!mode)return;
 activeGameMode=mode.id;
 playSelect();
}
function gameModesScreen(){
 state='game-modes';resetInput();ui.innerHTML='';
 const m=modeCarousel;
 const selected=GAME_MODES.findIndex(mode=>mode.id===activeGameMode);
 m.index=Math.max(0,selected);m.motion=new CarouselMotion(m.index,GAME_MODES.length);
 // Same controls, hit areas and swipe feel as Weapon Selection; the art is on the canvas.
 const panel=document.createElement('section');panel.className='weapon-selection game-mode-carousel';panel.tabIndex=0;
 panel.setAttribute('aria-label','Choose a game mode');
 const make=(label,fn,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);b.onclick=fn;panel.append(b);return b;};
 m.status=document.createElement('span');m.status.className='selection-status';
 m.status.setAttribute('role','status');m.status.setAttribute('aria-live','polite');panel.append(m.status);
 m.prev=make('Previous mode',()=>browseMode(-1),'selection-prev game-mode-carousel-prev');
 m.prev.innerHTML='<span aria-hidden="true">‹</span>';
 m.next=make('Next mode',()=>browseMode(1),'selection-next game-mode-carousel-next');
 m.next.innerHTML='<span aria-hidden="true">›</span>';
 m.confirm=make('Select Mode',()=>{sfx('click');confirmGameMode();},'selection-action game-mode-carousel-confirm');
 make('Back to main menu',()=>{sfx('click');menu();},'selection-back game-mode-carousel-back');
 ui.append(panel);
 let drag=null;
 panel.addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||(e.pointerType==='mouse'&&e.button!==0))return;
  drag={id:e.pointerId,x:localPoint(e.clientX,e.clientY).x,position:m.motion.position,width:Math.max(1,localRect(panel).width),lastX:localPoint(e.clientX,e.clientY).x,lastAt:e.timeStamp,velocity:0};
  m.motion.drag(m.motion.position);panel.setPointerCapture(e.pointerId);
 });
 panel.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const scale=960/drag.width,elapsed=Math.max(1,e.timeStamp-drag.lastAt);
  drag.velocity=-(localPoint(e.clientX,e.clientY).x-drag.lastX)*scale/(elapsed*.06);
  drag.lastX=localPoint(e.clientX,e.clientY).x;drag.lastAt=e.timeStamp;
  m.motion.drag(drag.position-(localPoint(e.clientX,e.clientY).x-drag.x)*scale/450);
 });
 panel.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const previous=m.index;
  m.index=m.motion.release(e.timeStamp-drag.lastAt>100?0:drag.velocity);drag=null;
  if(m.index!==previous)modeCarouselSlideSound();
  updateModeCarousel();
 });
 panel.addEventListener('pointercancel',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  drag=null;m.index=m.motion.release(0);updateModeCarousel();
 });
 updateModeCarousel();panel.focus({preventScroll:true});
}

let skinPreviewCanvas=null,skinPreviewStatus=null;
const iconCanvasFor=n=>{
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
 const ic=canvas.getContext('2d');
 drawSprite(ic,n,64,67,.87);
 return canvas.toDataURL('image/png');
};
const STATIC_SKIN_ICONS=new Map();
function skinIcon(id){
 if(isAtlasSkin(id))return thumbnailUrl(id);
 if(!STATIC_SKIN_ICONS.has(id)){
  const frame=cosmeticFrame('CHR_Run_01',id);
  STATIC_SKIN_ICONS.set(id,iconCanvasFor(frame));
 }
 return STATIC_SKIN_ICONS.get(id);
}
function updateSkinPreview(){
 if(state!=='skins'||!skinPreviewCanvas)return;
 const pc=skinPreviewCanvas.getContext('2d');
 pc.setTransform(2,0,0,2,0,0);pc.clearRect(0,0,132,143);
 const frameName='CHR_Run_'+String(frameOf('run',anim)).padStart(2,'0');
 drawSprite(pc,cosmeticFrame(frameName,selectedSkin),66,71,1);
 if(selectedSkin==='frost_runner')drawFrostParticles(pc,66,71,anim,.72);
 if(selectedSkin==='obsidian_ember')drawEmberPreview(pc,66,71,anim);
}
function skinsScreen(){
 state='skins';resetInput();
 const {s,c}=screen('Skins',{close:menu});s.classList.add('skins-screen');
 const intro=document.createElement('p');intro.className='skin-intro';
 intro.textContent='Original Sketchman plus '+(SKINS.length-1)+' skins. Skins change appearance only.';
 c.append(intro);
 const layout=document.createElement('div');layout.className='skin-layout';c.append(layout);
 const feature=document.createElement('div');feature.className='skin-feature';layout.append(feature);
 skinPreviewCanvas=document.createElement('canvas');
 skinPreviewCanvas.className='skin-preview-canvas';skinPreviewCanvas.width=264;skinPreviewCanvas.height=286;
 const featureInfo=document.createElement('div');
 feature.append(skinPreviewCanvas,featureInfo);
 const featureName=document.createElement('div');featureName.className='skin-feature-name';
 const featureState=document.createElement('div');featureState.className='skin-feature-state';
 featureInfo.append(featureName,featureState);
 const collection=document.createElement('div');collection.className='skin-collection';layout.append(collection);
 const heading=document.createElement('div');heading.className='skin-collection-heading';
 heading.textContent='Choose your look';
 const counter=document.createElement('span');counter.textContent=SKINS.length+' skins';heading.append(counter);
 collection.append(heading);
 const scroller=document.createElement('div');scroller.className='skin-scroll';
 scroller.tabIndex=0;scroller.setAttribute('role','region');scroller.setAttribute('aria-label','Scrollable skin collection');collection.append(scroller);
 const grid=document.createElement('div');grid.className='skin-grid';scroller.append(grid);
 const info=document.createElement('p');info.className='skin-menu-status';info.setAttribute('role','status');c.append(info);
 skinPreviewStatus=info;
 const cards=new Map();
 const update=()=>{
  for(const [id,b]of cards){const equipped=id===selectedSkin;
   b.setAttribute('aria-pressed',String(equipped));
   b.querySelector('.skin-card-status').textContent=equipped?'Equipped':'';
  }
  featureName.textContent=getSkin(selectedSkin).name;featureState.textContent='Equipped · visual only';
  updateSkinPreview();
 };
 let pending=false,scrollStartY=0,dragScroll=false;
 scroller.addEventListener('pointerdown',e=>{scrollStartY=localPoint(e.clientX,e.clientY).y;dragScroll=false;},{passive:true});
 scroller.addEventListener('pointermove',e=>{if(Math.abs(localPoint(e.clientX,e.clientY).y-scrollStartY)>8)dragScroll=true;},{passive:true});
 scroller.addEventListener('pointerup',()=>{requestAnimationFrame(()=>dragScroll=false)},{passive:true});
 const select=async id=>{
  if(pending||dragScroll||id===selectedSkin)return;
  pending=true;info.textContent='Preparing '+getSkin(id).name+'…';
  for(const b of cards.values())b.disabled=true;
  try{
   if(isAtlasSkin(id)){await ensureSkinAtlas(id);validateSkinMetadata(sprites);}
   equipSkin(id);releaseInactiveAtlases(id);if(save.selected===BOOMERANG.id)loadBoomerangArt();
   update();info.textContent=getSkin(id).name+' equipped';
  }catch(error){
   console.error('Unable to equip skin',id,error);
   info.textContent='Skin could not load: '+error.message;
  }finally{pending=false;for(const b of cards.values())b.disabled=false;}
 };
 for(const skin of SKINS){
  const b=document.createElement('button');b.type='button';b.className='skin-card';
  b.setAttribute('aria-label','Equip '+skin.name);
  b.setAttribute('aria-pressed',String(skin.id===selectedSkin));
  const image=document.createElement('img');image.className='skin-thumb';
  image.src=skinIcon(skin.id);image.alt='';image.draggable=false;
  const label=document.createElement('span');label.className='skin-card-name';label.textContent=skin.name;
  const badge=document.createElement('span');badge.className='skin-card-status';
  b.append(image,label,badge);
  b.addEventListener('click',()=>select(skin.id));
  cards.set(skin.id,b);grid.append(b);
 }
 update();
 if(!skinThumbnail('crimson_bolt'))info.textContent='Skin assets unavailable. Select Original, or reload after deployment.';
 else info.textContent='Swipe or scroll the grid to browse all '+SKINS.length+' skins.';
}

function menu(){
 if(world&&!ended)finishRun(true);
 state='menu';world=null;muteForPause=false;hoveredMainMenuButton=null;resetInput();if(keepMenuPortrait)keepMenuPortrait=false;else chooseNextMenuPortrait();renderMenu();
 ui.innerHTML='';setMusic('M_0001_Menu.mp3');
 for(const [label,fn]of MAIN_MENU_BUTTONS){
  const b=button(label,fn,'hit');b.setAttribute('aria-label',label);
  const rect=MAIN_MENU_ART_RECTS[label];
  if(rect){
   const [x,y,w,h]=rect;
   // Hitbox and the painted button derive from the SAME source rectangle.
   const left=MENU_SPRITE_X+x*MENU_SPRITE_SCALE_X;
   const top=MENU_SPRITE_Y+y*MENU_SPRITE_SCALE_Y;
   b.style.cssText=`left:${left/9.6}%;top:${top/6.4}%;width:${w*MENU_SPRITE_SCALE_X/9.6}%;height:${h*MENU_SPRITE_SCALE_Y/6.4}%`;
   b.onpointerenter=()=>hoveredMainMenuButton=label;
   b.onpointerleave=()=>{if(hoveredMainMenuButton===label)hoveredMainMenuButton=null;};
   b.onfocus=()=>hoveredMainMenuButton=label;
   b.onblur=()=>{if(hoveredMainMenuButton===label)hoveredMainMenuButton=null;};
  }
  ui.append(b);
 }
 const codes=artButton('Codes',codesScreen,'hit');codes.setAttribute('aria-label','Enter a code');
 codes.style.cssText='left:82%;top:5.5%;width:14%;height:10%';ui.append(codes);
 if(!storageOK)toast('Browser storage is unavailable. Progress will last for this session.');
}
function codesScreen(){
 const {s,c}=screen('Enter Code',{close:menu});state='codes';s.classList.add('center','codes-screen');s.tabIndex=0;
 let entry='';
 const display=document.createElement('div');display.className='code-display';display.setAttribute('role','status');display.setAttribute('aria-live','polite');
 const show=()=>{display.textContent=[0,1,2,3].map(i=>entry[i]??'_').join(' ');};
 const press=key=>{
  sfx('click');
  if(key==='Clear'){entry='';show();return;}
  if(key==='Delete'){entry=entry.slice(0,-1);show();return;}
  if(entry.length>=4)return;entry+=key;show();
  if(entry.length<4)return;
  if(entry===MONEY_CODE){save.unlimited=true;persist();sfx('complete');menu();toast('Code accepted: unlimited coins!');}
  else{entry='';toast('That code does nothing.');show();}
 };
 const pad=document.createElement('div');pad.className='code-pad';
 for(const key of ['1','2','3','4','5','6','7','8','9','Clear','0','Delete'])pad.append(button(key,()=>press(key),'ink'));
 s.addEventListener('keydown',e=>{if(/^[0-9]$/.test(e.key)){e.preventDefault();press(e.key);}else if(e.key==='Backspace'){e.preventDefault();press('Delete');}else if(e.key==='Escape'){e.preventDefault();menu();}});
 c.append(display,pad);show();s.focus({preventScroll:true});
}
function resetProgressScreen(){
 const {s,c}=screen('Start Fresh?',{close:settings});state='reset';s.classList.add('center','reset-screen');
 const note=document.createElement('p');note.textContent='This erases your coins, weapons, powerups, missions, scores, codes and chosen skin. Your sound and control settings stay. It cannot be undone.';
 const actions=document.createElement('div');actions.className='actions';
 actions.append(button('Cancel',settings,'ink'),button('Yes, reset everything',resetProgress,'ink primary'));
 c.append(note,actions);
}
function resetProgress(){
 const settingsKept=save.settings;
 save=freshSave();save.settings=settingsKept;save.missionReset20261102=true;
 activeRunPowerups=[];activeGameMode=CLASSIC_MODE;
 equipSkin(DEFAULT_SKIN);releaseInactiveAtlases(DEFAULT_SKIN);
 persist();menu();toast('Progress reset. Fresh start!');
}
function playSelect(initial=save.selected){
 state='select';resetInput();selectionIndex=Math.max(0,SELECTION_ORDER.indexOf(initial));selectionMotion=new CarouselMotion(selectionIndex,SELECTION_ORDER.length);loadBoomerangArt();ui.innerHTML='';
 const panel=document.createElement('section');panel.className='weapon-selection';panel.setAttribute('aria-label','Choose your weapon');panel.tabIndex=0;ui.append(panel);
 const make=(label,fn,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);b.onclick=fn;panel.append(b);return b;};
 const status=document.createElement('span');status.className='selection-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.append(status);panel.focus();
 const update=()=>{const id=SELECTION_ORDER[selectionIndex],w=WEAPONS[id],owned=save.unlocked.includes(id);status.textContent=w.name+(owned?' — Select to start':' — '+fmt(w.cost)+' coins to unlock');action.setAttribute('aria-label',(owned?'Select ':'Unlock ')+w.name);prev.disabled=selectionIndex===0;next.disabled=selectionIndex===SELECTION_ORDER.length-1;};
 const browse=delta=>{selectionIndex=Math.max(0,Math.min(SELECTION_ORDER.length-1,selectionIndex+delta));selectionMotion.go(selectionIndex);update();};
 const prev=make('Previous weapon',()=>browse(-1),'selection-prev');prev.innerHTML='<span aria-hidden="true">‹</span>';
 const next=make('Next weapon',()=>browse(1),'selection-next');next.innerHTML='<span aria-hidden="true">›</span>';
 const action=make('Select Pistol',()=>{if(!selectionMotion.settled)return;const id=SELECTION_ORDER[selectionIndex],owned=save.unlocked.includes(id);if(owned){save.selected=id;persist();sfx('shoot',id);startRun();}else{sfx('click');if(buyWeapon(save,id)){persist();update();}else toast(`You need ${fmt(WEAPONS[id].cost-save.coins)} more coins.`);}},'selection-action');
 make('Back',()=>{sfx('click');gameModesScreen();},'selection-back');
 make('Shop',()=>{sfx('click');shop('select');},'selection-shop');
 // Reuse the game's painted buttons without interfering with weapon browsing.
 const missionsButton=artButton('Missions',missionScreen,'selection-missions');
 panel.append(missionsButton);
 panel.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','a','A','d','D'].includes(e.key)){e.preventDefault();if(e.repeat)return;browse(['ArrowLeft','a','A'].includes(e.key)?-1:1);}});
 let drag=null;panel.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const width=localRect(panel).width;drag={x:localPoint(e.clientX,e.clientY).x,y:localPoint(e.clientX,e.clientY).y,position:selectionMotion.position,lastX:localPoint(e.clientX,e.clientY).x,lastAt:e.timeStamp,velocity:0,width};selectionMotion.drag(selectionMotion.position);panel.setPointerCapture(e.pointerId);});
 panel.addEventListener('pointermove',e=>{if(!drag)return;const scale=960/drag.width,elapsed=Math.max(1,e.timeStamp-drag.lastAt);drag.velocity=-(localPoint(e.clientX,e.clientY).x-drag.lastX)*scale/(elapsed*.06);drag.lastX=localPoint(e.clientX,e.clientY).x;drag.lastAt=e.timeStamp;selectionMotion.drag(drag.position-(localPoint(e.clientX,e.clientY).x-drag.x)*scale/450);});
 panel.addEventListener('pointerup',e=>{if(!drag)return;const velocity=e.timeStamp-drag.lastAt>100?0:drag.velocity;selectionIndex=selectionMotion.release(velocity);drag=null;update();});panel.addEventListener('pointercancel',()=>{if(drag){selectionIndex=selectionMotion.release();drag=null;update();}});

 update();panel.focus({preventScroll:true});
}
function renderWeaponSelection(){paper();notebook();drawPlayerSelection({index:selectionIndex,position:selectionMotion.position,weapons:WEAPONS,save,t:anim,draw:drawFrame,text,number:coinNumber,thrower:drawThrowerCard,frame:name=>cosmeticFrame(name,selectedSkin)});}
// Art and sounds load once the weapon can be seen; a missing file falls back to the plain run.
function loadBoomerangArt(){soundPlayer.preload(BOOMERANG_SOUNDS);return ensureBoomerangArt(selectedSkin).catch(e=>console.error('Boomerang art unavailable:',e));}
function drawThrowerCard(x,y,scale,t){
 if(!boomerangReady(selectedSkin))return false;
 const demo=showcase(t);drawThrower(ctx,selectedSkin,x,y,{...demo,scale,holding:demo.state!=='out'});
 if(demo.flight){const f=demo.flight,hx=x+BOOMERANG.release[0]*scale,hy=y+(BOOMERANG.release[1]-6)*scale;drawFlight(ctx,{x:hx+f.x*scale,y:hy+f.y*scale,age:f.age,back:f.back},{size:44*scale});}
 return true;
}
// Returns false when the ordinary sprite should be drawn instead.
function drawBoomerangPlayer(w,frame,x,y){
 if(w.weapon.id!==BOOMERANG.id||w.dead||!boomerangReady(selectedSkin))return false;
 const b=w.boomerang(),holding=w.throwState!=='out';
 if(!w.grounded&&!(w.poseTimer>0)){if(holding)drawTucked(ctx,frame,x,y,w.actionTime);return false;}
 const aim=b?Math.atan2(b.y-(y-28),Math.max(8,b.x-(x+10)))*180/Math.PI:null;
 drawThrower(ctx,selectedSkin,x,y,{state:w.throwState,t:w.throwTime,left:b?BOOMERANG.out+BOOMERANG.back-b.age:9,run:w.t,aim,fresh:w.caught,from:w.throwFrom,air:!w.grounded,holding});return true;
}

// Visual inventory, built only when a new run starts. Nothing in this display
// modifies stock or power-up activation: the game engine stays authoritative.
function mountRunPowerupHud(){
 if(tutorial||!activeRunPowerups.length)return;
 const panel=document.createElement('section');panel.className='run-powerups';
 panel.setAttribute('aria-label','Equipped power-ups and remaining stock');
 for(const badge of activeRunPowerups){
  const chip=document.createElement('div');chip.className='run-powerup';
  const img=document.createElement('img');img.src='shop-art/'+badge.icon+'.png';img.alt='';
  const count=document.createElement('strong');count.className='run-powerup-left';
  count.textContent=badge.permanent?'∞':String(badge.remaining);
  chip.title=badge.name+' · '+runPowerupStockLabel(badge);
  chip.setAttribute('aria-label',badge.name+', '+runPowerupStockLabel(badge));
  chip.append(img,count);panel.append(chip);
 }
 ui.append(panel);
 panel.addEventListener('animationend',()=>panel.remove(),{once:true});
}
function attachHud(){
 disposeTouchControls();
 ui.innerHTML='';
 const make=(label,n,cls)=>{const el=document.createElement('button');el.className=`hud-button ${cls}`;el.setAttribute('aria-label',label);el.innerHTML=`<img src="${ICON(n)}" alt="">`;ui.append(el);return el;};
 const j=make('Jump indicator','HUD_JumpButton_01','jump'),f=make('Fire indicator','HUD_FireButton_01','fire'),p=make('Pause','HUD_PauseBtn_01','pause');
 p.onclick=()=>{sfx('click');pause();};j.tabIndex=-1;f.tabIndex=-1;
  mountRunPowerupHud();
 const surface=$('#frame'),indicators=()=>{j.classList.toggle('lit',pointerJump.size>0);f.classList.toggle('lit',pointerFire.size>0);};
 const gameY=clientY=>{const r=localRect(surface);return (clientY-r.top)/r.height*640;};
 const move=(id,clientY)=>{if(state==='playing'&&world&&pointerJump.has(id))world.steer(gameY(clientY));};
 const press=(id,left,clientY)=>{if(left){pointerJump.add(id);if(world.weapon.id===8)move(id,clientY);else{world.jump();world.jumpHeld=true;}}else{pointerFire.add(id);if(world.cooldown<=0)world.shoot();}syncInput();indicators();};
 const releaseId=id=>{if(pointerJump.delete(id)&&!pointerJump.size)world?.stopSteer();pointerFire.delete(id);syncInput();indicators();};
 disposeTouchControls=bindTouchControls(surface,{active:e=>state==='playing'&&world&&!e.target.closest('.pause,#mobileFullscreen'),press,move,release:releaseId});
 surface.onpointerdown=e=>{
  if(e.pointerType==='touch')return; // Touch Events above own the multi-finger path.
  if(state!=='playing'||!world||e.target.closest('.pause,#mobileFullscreen'))return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  e.preventDefault();
  const r=localRect(surface),at=localPoint(e.clientX,e.clientY),left=at.x<r.left+r.width/2;
  try{surface.setPointerCapture(e.pointerId);}catch{}
  press(e.pointerId,left,at.y);
 };
 const release=e=>releaseId(e.pointerId);
 surface.onpointermove=e=>{if(e.pointerType!=='touch')move(e.pointerId,localPoint(e.clientX,e.clientY).y);};
 surface.onpointerup=release;surface.onpointercancel=release;surface.onlostpointercapture=release;
}

function resetInput(){pointerJump.clear();pointerFire.clear();keys.clear();if(world){world.fireHeld=false;world.releaseJump();}}
function syncInput(){if(!world)return;const c=save.settings.controls;world.fireHeld=pointerFire.size>0||keys.has(c.fire);world.jumpHeld=(pointerJump.size>0&&world.weapon.id!==8)||keys.has(c.jump);if(!world.jumpHeld)world.gliding=false;}
function activeMissions(){return save.missionIndex.map(id=>missions[id]).filter(Boolean);}
function missionEligible(m,type,sub){if(m.event!==type)return false;const t=m.text.toLowerCase();if(t.includes('without shooting')&&world.shots>0)return false;if(t.includes('without collecting')&&world.coins>0)return false;if(t.includes('magnet')&&!world.effects.magnet)return false;if(type==='Died'){const between=t.match(/between (\d+)m and (\d+)m/);if(between)return world.distance>=+between[1]&&world.distance<=+between[2];if(t.includes('bloody'))return !!world.effects.blood;}
 if(type==='FireWeapon'){const names={pistol:0,shotgun:1,smg:2,rpg:3,'explosive arrows':4};for(const [word,id]of Object.entries(names))if(t.includes(word)&&sub!==id)return false;}
 if(type==='DestroyedStaticHazard'||type==='SmashIntoStaticHazard'||type==='NearMissStaticHazard'){const names={crate:0,barrel:1,'spike board':2,'land mine':3,saw:4,'air mine':5,'junk pile':6,'death ray':7};for(const [word,id]of Object.entries(names))if(t.includes(word)&&sub!==id)return false;}
 if(type==='KilledMovingEnemy'){if(t.includes('jet')&&sub!==1)return false;if((t.includes('sword')||t.includes('knife'))&&sub!==0)return false;}return true;}
function event(type,amount=1,sub=0){if(type==='bossShoot')sfx('shoot',1);if(type==='bossCock'&&save.settings.sound)soundPlayer.play(BOSS_COCK_SOUND,save.settings.volume*.55,{rate:sub});if(['shoot','jump','coin','hit','hazardDestroy','hazardCrash','hazardHit','enemyDestroy','explosion','arrowExplode','health','shield','coinBoost','revive','boomerangHit','boomerangCatch'].includes(type))sfx(type,sub);if(type==='boomerangSpin'&&save.settings.sound)soundPlayer.play(BOOMERANG_SPIN_SOUND,save.settings.volume*(.5-.3*sub),{rate:1.12-.22*sub});if(type==='bossStart'){setMusic('M_0003_Boss.wav');toast('BOSS INCOMING!');}if(type==='bossEnd'){setMusic('M_0002_InGame.wav');toast(world?.mode.id===BOMB_MODE?`CHALLENGE CLEARED! Grab ${fmt(sub)} coins!`:'Boss defeated! Grab the coins!');}if(type==='coinBoost')toast('COIN FRENZY! x2 for '+COIN_BOOST_DURATION+' seconds'+(world?.effects.doubleCoins?' (x4 with shop bonus!)':''));if(type==='revive')toast('Extra life! Back in action.');if(type==='Died'){resetInput();setMusic('M_0004_GameOverLoop.wav');}
 if(BOSS_TEST||!missions.length||!world)return;if(['GotCoin','GotHP','Ran1Meter','Glide1Meter','BossKill','FireWeapon','KilledMovingEnemy','DestroyedStaticHazard','PlayGame'].includes(type))save.totals[type]=(save.totals[type]||0)+amount;
 for(const m of activeMissions()){if(save.completed.includes(m.id)||pendingMission.includes(m.id)||!missionEligible(m,type,sub))continue;const key=String(m.id);let inc=amount;if(type==='Died')inc=m.target;save.missionProgress[key]=(save.missionProgress[key]||0)+inc;if(save.missionProgress[key]>=m.target){pendingMission.push(m.id);save.completed.push(m.id);sfx('complete');toast(`Mission complete!\n${m.text}\nClaim +${fmt(m.reward)} coins in Missions`);persist();}}
}
function advanceMissions(){for(let i=0;i<3;i++){while(save.missionClaimed?.includes(save.missionIndex[i])&&save.missionIndex[i]<(i+1)*40)save.missionIndex[i]++;if(save.missionIndex[i]>=(i+1)*40)save.missionIndex[i]=-1;}}
function startBossTest(){resetInput();tutorial=false;pendingMission=[];activeRunPowerups=[];world=new World({weapon:save.selected,onEvent:event,patterns:normalData.patterns});world.boss=createBoss();Object.assign(world.boss,{x:720,y:412,phase:'fight',vulnerable:true,shoot:.5});state='playing';ended=false;attachHud();muteForPause=false;setMusic('M_0003_Boss.wav');tipTime=0;toast('Boss rig test — jump to hit the driver.');}
function startRun(isTutorial=false){
 if(BOSS_TEST&&!isTutorial)return startBossTest();
 resetInput();tutorial=isTutorial;pendingMission=[];advanceMissions();
 for(const m of activeMissions())if(!m.cumulative)save.missionProgress[m.id]=0;
 const effects={};
 const map={double:{doubleCoins:true},magnet:{magnet:true},blood:{blood:true},
  armor:{armor:2},megaArmor:{armor:3},power:{power:2},megaPower:{power:3},
  glide:{glide:true},life:{life:true},head500:{headstart:500},head750:{headstart:750},
  head1000:{headstart:1000},head1250:{headstart:1250},head1500:{headstart:1500}};
 const consumed=[];
 if(!isTutorial)for(const id of save.equipped){
  if((save.stock[id]||0)>0&&map[id]){
   Object.assign(effects,map[id]);save.stock[id]--;consumed.push(id);
  }
 }
 effects.longShield=!!save.permanent.longShield;
 effects.fullHealth=!!save.permanent.fullHealth;
 // Inventory is displayed AFTER consumption so a last charge reads "0 left".
 activeRunPowerups=isTutorial?[]:runPowerupBadges(consumed,ITEMS,save.stock,save.permanent);
 if(save.selected===BOOMERANG.id)loadBoomerangArt();
 world=new World({weapon:save.selected,onEvent:event,effects,patterns:normalData.patterns,
  tutorial:isTutorial,mode:isTutorial?CLASSIC_MODE:activeGameMode});
 emberTrail.reset(world);state='playing';ended=false;
 if(!isTutorial){save.runs++;world.event('PlayGame');}
 persist();attachHud();muteForPause=false;setMusic('M_0002_InGame.wav');tipTime=0;
}
function finishRun(abandon=false){if(!world||ended)return;ended=true;if(BOSS_TEST){if(!abandon)gameOver();return;}if(tutorial){if(!abandon)gameOver();return;}save.coins+=world.coins;
 const record=modeScoreRecord(world.distance,world.coins,world.kills,world.weapon.id);
 if(world.mode.id===CLASSIC_MODE){
  // Keep the original Classic records and save schema behavior intact.
  save.best=Math.max(save.best,record.distance);save.scores.push(record);
  save.scores.sort((a,b)=>b.distance-a.distance);save.scores=save.scores.slice(0,10);
 }else{
  // Alternate mode scores never inflate the existing Classic leaderboard.
  save.modeRecords??={};
  const board=save.modeRecords[world.mode.id]||{best:0,scores:[]};
  board.best=Math.max(board.best,record.distance);
  board.scores.push(record);board.scores.sort((a,b)=>b.distance-a.distance);
  board.scores=board.scores.slice(0,10);save.modeRecords[world.mode.id]=board;
 }
 persist();if(!abandon)gameOver();}
 function gameOver(){
  state='over';resetInput();gameOverView={page:'result',hover:null,newBest:false};
  const best=world.mode.id===CLASSIC_MODE?save.best:save.modeRecords?.[world.mode.id]?.best??0;
  gameOverView.best=Math.floor(best);gameOverView.newBest=!tutorial&&world.distance>=1&&Math.floor(world.distance)>=Math.floor(best);
  gameOverControls();
 }
function gameOverControls(){
 ui.innerHTML='';
 const panel=document.createElement('section');panel.className='screen-game-over';panel.setAttribute('aria-label','Game Over');
 const note=document.createElement('p');note.className='selection-status';note.setAttribute('role','status');
 note.textContent=`Game over. ${fmt(world.distance)} metres, ${fmt(world.coins)} coins, ${world.kills} enemies. Personal best (${world.mode.name}): ${fmt(gameOverView.best)} metres.`;
 panel.append(note);ui.append(panel);
 const hit=(label,key,fn)=>{const b=document.createElement('button');b.type='button';b.className='game-over-hit';b.setAttribute('aria-label',label);
  const [x,y,w,h]=GAME_OVER_HITS[key];b.style.cssText=`left:${x/9.6}%;top:${y/6.4}%;width:${w/9.6}%;height:${h/6.4}%`;
  b.onpointerenter=b.onfocus=b.onpointerdown=()=>{gameOverView.hover=key;};b.onpointerleave=b.onblur=()=>{if(gameOverView.hover===key)gameOverView.hover=null;};
  b.onclick=()=>{sfx('click');fn();};panel.append(b);};
 const page=name=>{gameOverView.page=name;gameOverView.hover=null;gameOverControls();};
 if(gameOverView.page==='missions'){hit('Next','next',()=>page('result'));return;}
 hit('Menu','menu',menu);hit('Retry','retry',()=>startRun());hit('Shop','shop',()=>shop('over'));
 const row=(label,fn,left)=>{const b=artButton(label,fn,'hit');b.style.cssText=`left:${left}%;top:88.5%;width:21%;height:9.5%`;panel.append(b);};
 row('Weapons',()=>playSelect(),15);
 row('Missions',()=>page('missions'),39.5);
 row('Share score',async()=>{
  const message=`I ran ${fmt(world.distance)}m in Sketchman!`;
  try{if(navigator.share)await navigator.share({title:'Sketchman',text:message,url:location.href});
   else{await navigator.clipboard.writeText(`${message} ${location.href}`);toast('Score and link copied.');}}
  catch{toast(message);}
 },64);
}
function renderGameOver(){
 renderWorld();ctx.fillStyle='#10233a66';ctx.fillRect(0,0,WIDTH,HEIGHT);
 if(gameOverView.page==='missions'){
  drawMissionRecap({ctx,draw:drawFrame,rows:missionDisplayRows(missions,save),
   tally:pendingMission.length?`${pendingMission.length} completed this run · ${save.completed.length}/${missions.length} overall`:`${save.completed.length}/${missions.length} missions completed`});
 }else drawGameOver({ctx,draw:drawFrame,hover:gameOverView.hover,
  stats:{total:Math.floor(save.coins),coins:Math.floor(world.coins),distance:Math.floor(world.distance),kills:world.kills,best:gameOverView.best,newBest:gameOverView.newBest}});
}
function pause(){if(state!=='playing')return;state='paused';resetInput();muteForPause=true;updateMusic();const overlay=document.createElement('div');overlay.className='paused';ui.append(overlay);const panel=document.createElement('section');panel.className='screen center sketch-pause';panel.innerHTML='<h1>PAUSED</h1>';const a=document.createElement('div');a.className='actions';a.append(artButton('Resume',resume),artButton('Shop',()=>shop('paused')),artButton('Controls',()=>controlsScreen(()=>{state='playing';attachHud();pause();})),artButton('Restart',()=>{finishRun(true);startRun();}),artButton('Menu',()=>{finishRun(true);menu();}));panel.append(a);overlay.append(panel);}
function resume(){if(!world||world.dead)return;state='playing';resetInput();attachHud();muteForPause=false;updateMusic();last=performance.now();}
const ITEMS=[
 {id:'double',name:'Double Coins',category:'Profit',cost:500,qty:10,icon:'STR_ICO_CoinsX2_01',desc:'Each collected coin is worth double.'},
 {id:'magnet',name:'Coin Magnet',category:'Profit',cost:250,qty:10,icon:'STR_ICO_Magnet_01',desc:'Nearby coins come flying to you.'},
 {id:'blood',name:'Blood',category:'Profit',cost:1000,qty:10,icon:'STR_ICO_Blood_01',desc:'Add red ink to your takedowns.'},
 {id:'armor',name:'Armor ×2',category:'Powerups',cost:2000,qty:10,icon:'STR_ICO_ArmorX2_01',desc:'Take half the usual damage.'},
 {id:'megaArmor',name:'Armor ×3',category:'Powerups',cost:3000,qty:10,icon:'STR_ICO_ArmorX3_01',desc:'Triple defense against red hazards.'},
 {id:'power',name:'Power Shot ×2',category:'Powerups',cost:2000,qty:10,icon:'STR_ICO_Damage_01',desc:'Every shot deals twice the damage.'},
 {id:'megaPower',name:'Mega Shot ×3',category:'Powerups',cost:3000,qty:10,icon:'STR_ICO_DamageX3_01',desc:'Triple the damage of every shot.'},
 {id:'glide',name:'Power Glide',category:'Powerups',cost:2000,qty:10,icon:'STR_ICO_Glide_01',desc:'Glide further with a slower descent.'},
 {id:'life',name:'Extra Life',category:'Powerups',cost:5000,qty:5,icon:'STR_ICO_ExtraLife_01',desc:'Restore health once when you would die.'},
 ...[500,750,1000,1250,1500].map((n,i)=>({id:`head${n}`,name:`Head Start ${n}m`,category:'Record Breakers',cost:[1000,1500,2000,3500,5000][i],qty:5,icon:i?`STR_ICO_HeadStartLv${i+1}_01`:'STR_ICO_HeadStart_01',desc:`Begin your next run at ${n}m.`})),
 {id:'longShield',name:'Longer Invincibility',category:'Extra Power',cost:15000,qty:1,permanent:true,icon:'STR_ICO_InvincibleLonger_01',desc:'Permanent: invincibility pickups last 15 seconds.'},
 {id:'fullHealth',name:'Full Health Restore',category:'Extra Power',cost:10000,qty:1,permanent:true,icon:'STR_ICO_FullHealth_01',desc:'Permanent: every health pack restores all HP.'}
];
function shop(from=returnState){
 returnState=from;state='shop';resetInput();
 const back=()=>{if(from==='over'&&world){gameOver();}else if(from==='paused'){state='playing';attachHud();pause();}else if(from==='select')playSelect(SELECTION_ORDER[selectionIndex]);else menu();};
 renderMobileShop({root:ui,save,weapons:WEAPONS,items:ITEMS,onBack:back,onSound:()=>sfx('click'),
  onWeapon:id=>{if(id===BOOMERANG.id)loadBoomerangArt();if(!buyWeapon(save,id)){toast(`You need ${fmt(WEAPONS[id].cost-save.coins)} more coins.`);return false;}persist();return true;},
  onBuy:item=>{if(save.coins<item.cost){toast(`You need ${fmt(item.cost-save.coins)} more coins.`);return false;}save.coins-=item.cost;if(item.permanent)save.permanent[item.id]=true;else{save.stock[item.id]=(save.stock[item.id]||0)+item.qty;if(!save.equipped.includes(item.id))equip(item.id);}persist();return true;},
  onEquip:item=>{if(!save.stock[item.id]){toast('Buy a pack to use this powerup.');return false;}if(save.equipped.includes(item.id))save.equipped=save.equipped.filter(x=>x!==item.id);else equip(item.id);persist();return true;}
 });
}
function equip(id){const group=id.startsWith('head')?'head':id.toLowerCase().includes('armor')?'armor':id.toLowerCase().includes('power')?'power':null;if(group)save.equipped=save.equipped.filter(x=>!(group==='head'?x.startsWith('head'):group==='armor'?x.toLowerCase().includes('armor'):x.toLowerCase().includes('power')));save.equipped.push(id);}
 // Shared objective display for Missions and post-run results.
 function missionEntry(row,compact=false){
  const item=document.createElement('div');
  item.className='mission'+(compact?' mission-compact':'')+(row.completed?' mission-completed':'');
  const icon=document.createElement('img');
  icon.src=ICON(row.group===0?'CON_Coin_01':row.group===1?'CHR_Run_01':'STR_ICO_WeaponA_01');icon.alt='';
  const detail=document.createElement('div'),title=document.createElement('b'),count=document.createElement('small');
  title.textContent=row.text;
  count.textContent=row.completed?'Complete!':`${fmt(row.progress)} / ${fmt(row.target)}${compact?'':row.cumulative?' · Across runs':' · In one run'}`;
  const progress=document.createElement('progress');progress.value=row.progress;progress.max=row.target;
  progress.setAttribute('aria-label',row.text+' progress');
  detail.append(title,count,progress);
  const reward=document.createElement('span');reward.className='reward';
  reward.textContent=row.completed?'READY +'+fmt(row.reward):'+'+fmt(row.reward)+' ◉';
  item.append(icon,detail,reward);if(row.completed&&!compact){const claim=button('Collect',()=>claimMission(row.id,claim),'ink primary mission-claim');item.append(claim);}return item;
 }
 function claimMission(id,source){
  const mission=missions[id];
  if(!mission||!save.completed.includes(id)||save.missionClaimed?.includes(id))return;
  save.missionClaimed??=[];save.missionClaimed.push(id);
  save.coins+=mission.reward;persist();sfx('coin');
  const target=ui.querySelector('.screen .balance');
  if(source&&target){
   const from=localRect(source),to=localRect(target);
   for(let i=0;i<9;i++){
    const coin=document.createElement('span');coin.className='mission-flying-coin';
    coin.textContent='◉';coin.style.left=(from.left+from.width/2)+'px';
    coin.style.top=(from.top+from.height/2)+'px';
    coin.style.setProperty('--fly-x',(to.left+to.width/2-from.left-from.width/2)+'px');
    coin.style.setProperty('--fly-y',(to.top+to.height/2-from.top-from.height/2)+'px');
    coin.style.animationDelay=(i*55)+'ms';document.body.append(coin);
    coin.addEventListener('animationend',()=>coin.remove(),{once:true});
   }
  }
  setTimeout(()=>{if(state==='missions')missionScreen();},1050);
  source.disabled=true;source.textContent='Collected!';
  if(target)target.textContent='◉ '+fmt(save.coins);
 }
 function missionScreen(){
  state='missions';advanceMissions();persist();
  const backToWeapons=()=>playSelect(SELECTION_ORDER[selectionIndex]);
  const {s,c}=screen('Your missions',{close:backToWeapons,balance:true});
  const rows=missionDisplayRows(missions,save);
  if(rows.length)for(const row of rows)c.append(missionEntry(row));
  else{const end=document.createElement('div');end.className='empty';end.textContent='All missions completed!';c.append(end);}
  const note=document.createElement('p');note.className='note';
  note.textContent=`${save.missionClaimed?.length||0} / ${missions.length} missions claimed. Collect completed rewards to unlock the next objective.`;
  c.append(note);const actions=document.createElement('div');actions.className='actions';
  actions.append(button('Back to weapons',backToWeapons,'ink primary'));s.append(actions);
 }
 function scores(initialMode=CLASSIC_MODE){
  state='scores';const {c}=screen('Personal bests');
  const tabs=document.createElement('div');tabs.className='score-mode-tabs';
  tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Game mode records');
  const tabButtons=new Map(),panel=document.createElement('div');
  panel.className='score-mode-panel';panel.id='score-mode-panel';panel.setAttribute('role','tabpanel');
  for(const mode of GAME_MODES){
   const tab=button(mode.name,()=>showBoard(mode.id),'score-mode-tab');
   tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);
   tab.dataset.mode=mode.id;tabs.append(tab);tabButtons.set(mode.id,tab);
  }c.append(tabs,panel);
  function showBoard(modeId){
   const board=scoreboardForMode(save,modeId),records=board.scores;
   for(const [id,tab]of tabButtons){const active=id===board.mode.id;
    tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;}
   panel.setAttribute('aria-label',board.mode.name+' records');
   panel.replaceChildren();
   const stats=document.createElement('div');stats.className='stats';
   stats.innerHTML=`<div><strong>${fmt(board.best)}m</strong><span>BEST DISTANCE</span></div>
    <div><strong>${records.length}</strong><span>TOP RECORDS</span></div>
    <div><strong>${save.completed.length}</strong><span>MISSIONS COMPLETED</span></div>`;
   panel.append(stats);
   if(!records.length){
    const empty=document.createElement('div');empty.className='empty';
    empty.textContent=`No ${board.mode.name} runs recorded yet.`;
    panel.append(empty,button('Choose a mode →',gameModesScreen,'ink primary'));
   }else{
    const table=document.createElement('table');table.className='scores';
    table.innerHTML=`<thead><tr><th>#</th><th>Distance</th><th>Coins</th><th>Weapon</th><th>Date</th></tr></thead>
    <tbody>${records.map((s,i)=>`<tr><td>${i+1}</td><td><b>${fmt(s.distance)}m</b></td>
     <td>${fmt(s.coins)}</td><td>${WEAPONS[s.weapon]?.name||'Pistol'}</td>
     <td>${new Date(s.date).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</td></tr>`).join('')}</tbody>`;
    panel.append(table);
   }
   const note=document.createElement('p');note.className='note';
   note.textContent='Each mode has its own leaderboard. Records are saved on this device.';
   panel.append(note);
  }
  tabs.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();const index=GAME_MODES.findIndex(m=>tabButtons.get(m.id)===document.activeElement);
   const next=e.key==='Home'?0:e.key==='End'?GAME_MODES.length-1:
    (index+(e.key==='ArrowRight'?1:-1)+GAME_MODES.length)%GAME_MODES.length;
   const target=GAME_MODES[next];showBoard(target.id);tabButtons.get(target.id).focus();
  });
  showBoard(initialMode);
 }
function letterImage(label){const source=menuLettering(label),c=document.createElement('canvas');c.className='menu-lettering';c.width=source.width;c.height=source.height;c.getContext('2d').drawImage(source,0,0);c.setAttribute('aria-hidden','true');return c;}
function artButton(label,fn,cls=''){const b=button('',fn,'menu-art-button '+cls);b.setAttribute('aria-label',label);b.append(letterImage(label));return b;}
function updateControlHint(){const c=save.settings.controls;$('#hint').textContent=`${keyLabel(c.jump)} jump · ${keyLabel(c.fire)} fire · ${keyLabel(c.pause)} / Esc pause`;canvas.setAttribute('aria-label',`Sketchman game, use ${keyLabel(c.jump)} to jump and ${keyLabel(c.fire)} to fire`);}
function controlsScreen(back=controlsReturn){
 controlsReturn=back;state='controls';captureControl=null;resetInput();paper();notebook();ui.innerHTML='';const panel=document.createElement('section');panel.className='controls-screen';panel.setAttribute('aria-label','Controls');ui.append(panel);
 const heading=document.createElement('h1');heading.append(letterImage('Controls'));panel.append(heading);
 const instructions=document.createElement('p');instructions.className='controls-help';instructions.append(letterImage('Choose a key to change it'));panel.append(instructions);
 const rows=document.createElement('div');rows.className='control-rows';panel.append(rows);
 for(const [action,title]of [['jump','Jump'],['fire','Fire'],['pause','Pause']]){const row=document.createElement('div');row.className='control-row';const name=document.createElement('span');name.className='control-action';name.append(letterImage(title));row.append(name);const key=artButton(keyLabel(save.settings.controls[action]),()=>{captureControl=action;for(const b of rows.querySelectorAll('button'))b.classList.remove('binding-listening');key.classList.add('binding-listening');key.replaceChildren(letterImage('Press a key'));message.textContent=`Press a key for ${title}. Escape cancels.`;},'control-key');key.setAttribute('aria-label',`Change ${title} key: ${keyLabel(save.settings.controls[action])}`);row.append(key);rows.append(row);}
 const message=document.createElement('p');message.className='control-message';message.setAttribute('role','status');message.textContent='Escape always pauses. Touch controls stay the same.';panel.append(message);
 const footer=document.createElement('div');footer.className='controls-actions';footer.append(artButton('Back',()=>{captureControl=null;back();}),artButton('Reset',()=>{save.settings.controls={...DEFAULT_CONTROLS};persist();updateControlHint();controlsScreen(back);}));panel.append(footer);
}
function settings(){
 state='settings';resetInput();optionsHover=null;renderOriginalOptions(true);ui.innerHTML='';
 const pane=document.createElement('section');pane.className='original-options';pane.setAttribute('aria-label','Options');ui.append(pane);
 // Original game's red curved back arrow, in the upper-right corner.
 const back=button('',menu,'original-options-back');back.setAttribute('aria-label','Back to main menu');back.innerHTML='<img src="shop-art/IMM_BackButton_01.png" alt="">';pane.append(back);
 // Transparent hitboxes follow the two large icons in the recovered APK panel.
 for(const [id,label,cls]of [['music','Music','options-music'],['sound','Sound','options-sound']]){
  const b=button('',()=>{const was=save.settings[id];save.settings[id]=!was;persist();updateMusic();b.setAttribute('aria-pressed',String(save.settings[id]));b.setAttribute('aria-label',label+' '+(save.settings[id]?'on':'off'));if(id==='sound'&&!was)sfx('click');},'original-option-hit '+cls);
  b.setAttribute('aria-label',label+' '+(save.settings[id]?'on':'off'));b.setAttribute('aria-pressed',String(save.settings[id]));b.title=label;
  b.onpointerenter=()=>{optionsHover=id;};b.onpointerleave=()=>{optionsHover=null;};
  pane.append(b);
 }
 // Browser-specific extras live below the original panel instead of replacing it.
 const extra=document.createElement('div');extra.className='original-options-extra';
 const title=document.createElement('div');title.className='original-options-extra-title';title.append(letterImage('More Settings'));extra.append(title);
 const controls=document.createElement('div');controls.className='original-options-extras-controls';
 const shake=document.createElement('label');const shakeInput=document.createElement('input');shakeInput.type='checkbox';shakeInput.checked=save.settings.shake;shakeInput.onchange=()=>{save.settings.shake=shakeInput.checked;persist();sfx('click');};shake.append(shakeInput,document.createTextNode('Screen shake'));controls.append(shake);
 const volume=document.createElement('label');const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=1;slider.step=.05;slider.value=save.settings.volume;slider.oninput=()=>{save.settings.volume=+slider.value;persist();updateMusic();};volume.append(document.createTextNode('Volume'),slider);controls.append(volume);extra.append(controls);
 const actions=document.createElement('div');actions.className='original-options-extras-actions';
 actions.append(artButton('Controls',()=>controlsScreen(settings)),artButton('About',about),artButton('Export save',exportSave),artButton('Import save',importSave),artButton('Reset all',resetProgressScreen));
 extra.append(actions);pane.append(extra);
}
function exportSave(){const blob=new Blob([JSON.stringify(save,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='sketchman-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function importSave(){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const raw=JSON.parse(await input.files[0].text());if(raw.version!==1||!Array.isArray(raw.unlocked))throw Error();save=normalizeSave(raw);persist();updateControlHint();settings();toast('Progress imported.');}catch{toast('That is not a valid Sketchman save file.');}};input.click();}
function about(){state='about';const {c}=screen('A notebook full of trouble',{close:settings});c.innerHTML=`<div class="how"><div><img src="${ICON('CHR_Jump_05')}" alt=""><b>Jump & double jump</b><br>Tap JUMP or press ${keyLabel(save.settings.controls.jump)}. Press again while airborne.</div><div><img src="${ICON('CHR_Glide_01')}" alt=""><b>Glide</b><br>After two jumps, press a third time and hold to slow your fall.</div><div><img src="${ICON('CHR_RunNGun_01')}" alt=""><b>Fire</b><br>Hold FIRE or ${keyLabel(save.settings.controls.fire)}. Shoot red obstacles, enemies, and their bullets.</div><div><img src="${ICON('CON_Coin_01')}" alt=""><b>Upgrade</b><br>Collect coins. Complete missions. Unlock ten weapons and stock up on powerups.</div></div><p class="note">Super Sketchman: hold Jump to fly up, release to descend. P or Esc pauses. Touch controls support jumping and shooting together.</p><p class="note">Browser recreation of Sketchman 1.0.5, based on the supplied Android APK. Original artwork, animation and audio belong to their original creators, Miniclip / BlitPop. Gameplay is reimplemented for modern browsers; normal obstacle patterns and animation timings are recovered from the APK; remaining behavior is reimplemented. Purchases use earned game coins.</p>`;c.append(button('Try the tutorial →',()=>startRun(true),'ink primary'));}
window.addEventListener('keydown',e=>{const k=e.code;
 if(state==='controls'&&captureControl){e.preventDefault();if(e.repeat)return;if(k==='Escape'){captureControl=null;controlsScreen(controlsReturn);return;}const next=bindControl(save.settings.controls,captureControl,k);if(next){save.settings.controls=next;captureControl=null;persist();updateControlHint();sfx('click');controlsScreen(controlsReturn);}return;}
 if(e.repeat){if(state==='playing'&&Object.values(save.settings.controls).includes(k))e.preventDefault();return;}if(k==='Escape'||k===save.settings.controls.pause){if(state==='game-modes'&&k==='Escape'){e.preventDefault();menu();}else if(state==='playing'){e.preventDefault();pause();}else if(state==='paused'){e.preventDefault();resume();}return;}
 if(state==='game-modes'){
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){e.preventDefault();browseMode(k==='ArrowLeft'||k==='KeyA'?-1:1);return;}
  if(k==='Enter'&&!e.target.closest?.('button')){e.preventDefault();confirmGameMode();return;}
  if(k==='Escape'){e.preventDefault();menu();return;}
  return;
 }if(state==='select'&&(k==='KeyA'||k==='KeyD')){e.preventDefault();if(!e.target.closest?.('.weapon-selection'))document.querySelector('.weapon-selection')?.dispatchEvent(new KeyboardEvent('keydown',{key:k==='KeyA'?'a':'d',bubbles:false}));return;}if(state!=='playing')return;const c=save.settings.controls;if(k!==c.jump&&k!==c.fire)return;e.preventDefault();keys.add(k);if(k===c.jump)world.jump();if(k===c.fire&&world.cooldown<=0)world.shoot();syncInput();});window.addEventListener('keyup',e=>{keys.delete(e.code);syncInput();});window.addEventListener('blur',()=>{if(state==='playing')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause();});window.addEventListener('contextmenu',e=>{if(e.target.closest('#frame'))e.preventDefault();});if(matchMedia('(pointer: coarse)').matches)$('#hint').textContent='Touch controls · landscape recommended';// The Fullscreen API usually requires a user gesture. Try on launch and
// retry once on the first tap/key if the browser blocks automatic fullscreen.
let fullscreenRetryArmed=true;
// Five checks during loading; true fullscreen still requires browser permission.
let loadingFullscreenChecks=0;
function fullscreenCheckDuringLoading(){
 if(state!=='loading'||loadingFullscreenChecks>=5)return;
 loadingFullscreenChecks++;
 if(document.fullscreenElement){resizeViewport();return;}
 // Always maximize the viewport, even when the Fullscreen API is blocked.
 $('#app').classList.add('app-expanded');resizeViewport();
 void enterGameFullscreen();
}
function scheduleLoadingFullscreenChecks(){
 // Spread the checks through the loading sequence rather than firing together.
 for(const delay of [0,350,900,1600,2600])
  setTimeout(fullscreenCheckDuringLoading,delay);
}
// The whole page goes full screen so the turned game keeps its rotation.
async function enterGameFullscreen(){
 const app=$('#app'),page=document.documentElement;
 app.classList.add('app-expanded');
 if(document.fullscreenElement)return true;
 try{
  if(!page.requestFullscreen)throw Error('Fullscreen unavailable');
  await page.requestFullscreen({navigationUI:'hide'});
  if(window.screen.orientation?.lock)await window.screen.orientation.lock('landscape').catch(()=>{});
  resizeViewport();return true;
 }catch{resizeViewport();return false;}
}
// Phones re-enter on the next tap (after a call or app switch, say) unless the
// player left full screen with the button. Desktops are asked once.
let leftFullscreen=false,askedFullscreen=false;
function fullscreenOnGesture(e){
 if(e.target.closest?.('#fullscreen,#mobileFullscreen'))return;
 const touch=window.matchMedia('(pointer:coarse)').matches;
 if(document.fullscreenElement||leftFullscreen||(!touch&&askedFullscreen))return;
 askedFullscreen=true;void enterGameFullscreen();
}
// Turn after the tap's own click has landed, so the button under the finger still works.
document.addEventListener('pointerup',()=>setTimeout(()=>{allowTurn();resizeViewport();},80),{capture:true,once:true});
for(const type of ['pointerup','touchend','keydown'])document.addEventListener(type,fullscreenOnGesture,{capture:true});
const toggleFullscreen=async()=>{
 sfx('click');if(document.fullscreenElement){leftFullscreen=true;await document.exitFullscreen();resizeViewport();}
 else{leftFullscreen=false;await enterGameFullscreen();}
};
$('#fullscreen').onclick=toggleFullscreen;$('#mobileFullscreen').onclick=toggleFullscreen;
scheduleLoadingFullscreenChecks();
let simulationRemainder=0;
function frame(now){const dt=Math.max(0,Math.min((now-last)/1000||0,.1));last=now;anim+=dt;
 if(state==='playing'&&world){simulationRemainder+=dt;while(simulationRemainder>=1/60-1e-9&&state==='playing'){world.update(1/60);emberTrail.step(world,selectedSkin==='obsidian_ember',1/60,PLAYER_X);tipTime+=1/60;simulationRemainder-=1/60;if(world.dead&&world.deathTime>1.25)finishRun();}}else simulationRemainder=0;
 if(world&&state==='over')renderGameOver();else if(world&&['playing','paused'].includes(state))renderWorld();else if(state==='menu')renderMenu();else if(state==='settings')renderOriginalOptions();else if(state==='select'){selectionMotion.advance(dt);renderWeaponSelection();}else if(state==='game-modes'){modeCarousel.motion.advance(dt);updateModeCarousel();renderModeSelection();}else if(state==='skins')updateSkinPreview();requestAnimationFrame(frame);
}
async function boot(){try{fullscreenCheckDuringLoading();const menuPortraitsReady=preloadMenuPortraits();const skinThumbsReady=preloadSkinThumbnails().catch(e=>{console.error('Skin thumbnails failed:',e);return 0;});const bossAudioReady=soundPlayer.preload([BOSS_SHOT_SOUND,BOSS_COCK_SOUND]);let atlasProgress=0,uiProgress=0;let intro=null;const introReady=loadIntroArt().then(images=>{intro=createNotebookIntro({canvas:$('#game'),images,kit:introKit});intro.wait();$('#loading').classList.add('on-desk');progress();}).catch(e=>console.error('Intro art unavailable:',e));const progress=()=>{const v=atlasProgress*.7+uiProgress*.3;$('#progress').value=v;intro?.setProgress(v/100);};$('#loadStatus').textContent='Loading artwork and menu textures';const uiReady=preloadUiImages(UI_IMAGE_URLS,{onProgress:(done,total)=>{uiProgress=done/total*100;progress();}});uiReady.catch(()=>{});warmMenuMusic();[sprites,missions,normalData]=await Promise.all([fetch('assets/sprites.json?v=boomerang-02').then(r=>r.json()),fetch('assets/missions.json').then(r=>r.json()),fetch('assets/normal-patterns.json').then(r=>r.json())]);const sheets=new Map();for(const [n,s]of Object.entries(sprites)){const key=s.atlas+'_'+s.v[0];if(!sheets.has(key))sheets.set(key,{atlas:s.atlas,index:s.v[0],names:[]});sheets.get(key).names.push(n);}let loaded=0;const queue=[...sheets.values()];
 await Promise.all(Array.from({length:2},async()=>{while(queue.length){const sheet=queue.shift();await new Promise((resolve,reject)=>{
  const im=new Image();im.onload=()=>{try{for(const n of sheet.names){const v=sprites[n].v,c=document.createElement('canvas');c.width=v[7];c.height=v[8];const context=c.getContext('2d');if(!context)throw new Error('Graphics memory unavailable');context.drawImage(im,v[1],v[2],v[7],v[8],0,0,v[7],v[8]);assets[n]=c;}loaded++;atlasProgress=loaded/sheets.size*100;progress();resolve();}catch(error){reject(error);}finally{im.onload=null;im.onerror=null;im.removeAttribute('src');}};
  im.onerror=()=>reject(new Error('Missing atlas: '+sheet.atlas));im.src=`assets/Graphics/${sheet.atlas}/${sheet.atlas}_${sheet.index+1}.png`;
 });}}));bossRig=createBossRig(assets.ENM_EnemyBOSS_Idle_01,{trimmed:true});prepareCoinArtwork();
 await Promise.all([...new Set([...EFFECT_TEXTURES,'ParExpStar_01','ParCoin01','gamePaper'])].map(n=>new Promise(resolve=>{const im=new Image();im.onload=()=>{assets[n]=im;resolve();};im.onerror=resolve;im.src=n==='gamePaper'?'assets/Graphics/LOC_Locations/SCN_Background.jpg':`assets/Graphics/Particles/${n}.png`;})));// Every UI image (including hover textures and HUD icons) is decoded before handoff.
 await Promise.all(Object.entries({...MODE_TITLES,card:MODE_CARD}).map(([id,url])=>new Promise(resolve=>{const im=new Image();im.onload=()=>{assets[MODE_TITLE_PREFIX+id]=im;resolve();};im.onerror=resolve;im.src=url+'?v=boomerang-02';})));
 uiImages=await uiReady;await bossAudioReady;await skinThumbsReady;menuPortraitImages=await menuPortraitsReady;
 if(isAtlasSkin(selectedSkin))try{await ensureSkinAtlas(selectedSkin);validateSkinMetadata(sprites);}catch(error){console.error('Saved skin atlas unavailable:',error);selectedSkin=DEFAULT_SKIN;}

 const menuFont=uiImages.get('assets/Graphics/Fonts/S1_Dialogs22_1.png');setMenuFont(menuFont);prepareMenus();updateControlHint();$('#progress').value=100;$('#loadStatus').textContent='Ready';await introReady;fullscreenCheckDuringLoading();if(intro)await openNotebook(intro);$('#loading').remove();menu();last=performance.now();requestAnimationFrame(frame);}catch(e){$('#loading').classList.remove('on-desk');$('#loadStatus').textContent='Could not load the game. Reload to try again.';console.error(e);}}
// Read-only diagnostic surface for verifying the running game.
window.sketchman={get state(){return state;},get world(){return world;},get save(){return JSON.parse(JSON.stringify(save));}};
boot();

