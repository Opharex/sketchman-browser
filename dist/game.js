import {gameOverScreen,missionRecap} from './game-over.js?v=cheer-01';
import {payMission,payOwed,takeCheers} from './mission-pay.js?v=cheer-01';
import {missionCheer} from './mission-cheer.js?v=cheer-01';
import {selectionBadges,pauseScreen,scoresScreen,missionsScreen,controlsPage,codesPage} from './menu-pages.js?v=shot-01';
import {drawModeSelection,MODE_CARD,MODE_TITLES,MODE_TITLE_PREFIX} from './mode-select.js?v=shot-01';
import {drawScarf,hasScarf,frameTie,blow} from './scarf.js?v=crew-01';
import {drawFrostParticles} from './frost-particles.js?v=frost-inked-02';
import {EmberTrail,drawEmberPreview} from './ember-trail.js?v=obsidian-ember-inked-02';
import {BOSS_SHOT_SOUND,BOSS_COCK_SOUND} from './boss-shot-animation.js?v=boss-02';
import {ensureBossArt,bossArtReady,drawBoss,drawBossDeath,drawBossBoomerang} from './boss-figure.js?v=bones-01';
import {ensureEraserArt,withoutRubbed,drawRubbed,drawRubbingEraser,drawSwipe,drawEraserCard} from './eraser-art.js?v=boss-02';
import {drawModeUnder,drawModeOver,drawModeHud,drawTurn,drawSketch,drawInked,inkedPop,warmModeArt,loadModeArt,MODE_PICTURES} from './mode-art.js?v=shot-01';
import {drawClone,drawCloneBlast} from './clone-art.js?v=clone-02';
import {UI_IMAGE_URLS} from './ui-assets.js?v=desk-01';
import {preloadUiImages} from './ui-preload.js';
import {createNotebookIntro,loadIntroArt,INTRO_SOUNDS} from './notebook-intro.js?v=quick-01';
import {fitViewport,bindTouchControls,localPoint,localRect,allowTurn} from './mobile.js?v=apk-07';
import {createSoundPlayer} from './sound-player.js?v=death-01';
import {DEFAULT_CONTROLS,bindControl,keyLabel} from './controls.js';
import {setMenuFont,menuLettering} from './menu-lettering.js?v=preloaded-menus';
import {CarouselMotion} from './carousel-motion.js';
import {SELECTION_ORDER,drawPlayerSelection} from './player-select.js?v=cheer-01';
import {renderMobileShop} from './mobile-shop.js?v=desk-01';
import {createBoss,BOSS_KINDS,enemyBulletRotation,healthBar} from './boss.js?v=health-01';
import {effectSound,EFFECT_TEXTURES} from './destruction.js';
import {drawParticle} from './particle-renderer.js';
import {frameOf,frameName,playerFrame,framePlacement,enemyFrame} from './animation.js?v=desk-01';
import {BOOMERANG,showcase} from './boomerang-flight.js';
import {ensureBoomerangArt,boomerangReady,drawThrower,drawTucked,drawFlight,drawStick,worldFlightPath} from './boomerang-art.js?v=bones-01';
import {PENCIL,HEAT,pencilShowcase} from './pencil-swing.js?v=launch-01';
import {ensureDeathArt,deathReady,drawDeath} from './death-art.js?v=bones-01';
import {coinTrail,drawPickup} from './coin-magnet.js?v=death-01';
import {STAPLER,RULER,GLOVE,isDeskTool,deskShowcase} from './desk-tools.js?v=modes-01';
import {ensureDeskArt,deskReady,drawDeskRunner,drawDeskTucked,drawFlung,drawToolMark,drawTension,drawPunches} from './desk-art.js?v=bones-01';
import {ensurePencilArt,pencilReady,drawPencilRunner,drawPencilTucked,outlineOf,drawEcho,drawInkBurst,drawRecharge} from './pencil-art.js?v=bones-01';
import {sceneryTile} from './normal-run.js?v=modes-01';
import {optionsScreen,resetScreen,aboutScreen} from './options-screen.js?v=sketch-02';
import {skinsScreen as skinsPage} from './skins-screen.js?v=desk-01';
import {SKINS,DEFAULT_SKIN,getSkin,cosmeticFrame} from './skins.js?v=bones-01';
import {MENU_PORTRAIT_FRAME,MENU_PORTRAIT_IDS,choosePortrait,loadMenuPortrait} from './menu-portraits.js?v=bones-01';
import {loadPack,loadImage,missingArt,breathe} from './art-loader.js?v=quick-01';

import {isAtlasSkin,thumbnailUrl,skinThumbnail,preloadSkinThumbnails,ensureSkinAtlas,loadWeaponPoses,prefetchSkin,releaseInactiveAtlases,getAtlasFrame} from './skin-atlas.js?v=bones-01';
import {World,WEAPONS,SCENES,HAZARDS,WIDTH,HEIGHT,FLOOR,PLAYER_X,freshSave,normalizeSave,buyWeapon} from './engine.js?v=shot-01';
import {COIN_BOOST_DURATION} from './coin-system.js';
import {CLASSIC_MODE,BOMB_MODE,GAME_MODES,getGameMode,modeScoreRecord,runScore,scoreText} from './game-modes.js?v=shot-01';
import {missionDisplayRows,scoreboardForMode} from './progress-ui.js?v=shot-01';
import {runPowerupBadges,runPowerupStockLabel} from './run-powerup-hud.js';
const $=s=>document.querySelector(s), canvas=$('#game'),ctx=canvas.getContext('2d'),ui=$('#ui');
// Draw at twice the 960x640 layout on sharp screens; all game code keeps layout units.
const RENDER_SCALE=Math.max(screen.width,screen.height)*(window.devicePixelRatio||1)>1200?2:1;
if(RENDER_SCALE!==1){canvas.width=960*RENDER_SCALE;canvas.height=640*RENDER_SCALE;ctx.scale(RENDER_SCALE,RENDER_SCALE);}
const BOSS_TEST=new URLSearchParams(location.search).get('bossTest')==='1';
// Each boss arrives in a random skin: never yours, never the last one's.
let bossSkin=null,nextBossSkin=null;
function chooseBossSkin(){
 const wanted=new URLSearchParams(location.search).get('bossSkin'),pool=SKINS.map(s=>s.id).filter(id=>id!==selectedSkin&&id!==bossSkin);
 nextBossSkin=BOSS_TEST&&SKINS.some(s=>s.id===wanted)?wanted:pool[Math.floor(Math.random()*pool.length)];
 return ensureBossArt(nextBossSkin,[bossSkin,selectedSkin]).catch(e=>console.error('Boss art unavailable:',e));
}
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
if(!save.missionReset20261102){save.missionCheer=[];save.missionIndex=[0,40,80];save.missionProgress={};save.completed=[];save.missionClaimed=[];save.missionReset20261102=true;try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}}
// The secret home-screen code keeps the wallet topped up after every purchase.
const MONEY_CODE='1225',COINS_CODE='1010',CODE_COINS=10000,RESET_CODE='0000',UNLIMITED_COINS=999999999;
function persist(){if(save.unlimited)save.coins=UNLIMITED_COINS;try{localStorage.setItem(KEY,JSON.stringify(save));}catch{storageOK=false;}}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);}
const soundPlayer=createSoundPlayer();
const soundNames={shoot:['S_0002_GunFire.wav','S_0003_ShotgunFire.wav','S_0004_SMGFire.wav','S_0005_Rpg2.wav','S_0038_ShootArrow.wav','S_0002_GunFire.wav','S_0005_Rpg2.wav','S_0048_ShockwaveGun.wav','S_0049_Shockwave2.wav','S_0049_Shockwave2.wav','S_0050_BoomerangThrow.wav','S_0070_PencilSwing.wav','S_0076_StaplerChomp.wav','S_0084_RulerTwang.wav','S_0089_PunchHit.wav'],pencilHit:'S_0071_PencilHit.wav',echoLaunch:'S_0072_InkLaunch.wav',echoBurst:'S_0073_InkBurst.wav',overheat:'S_0074_Overheat.wav',recharged:'S_0075_Recharged.wav',coin:'S_0016_Coin2.wav',jump:'S_0011_Jump.wav',hit:'S_0009_DryThump.wav',explosion:'S_0015_Explosion2.wav',health:'S_0037_PowerupHP.wav',shield:'S_0047_Invincible.wav',coinBoost:'S_0037_PowerupHP.wav',revive:'S_0046_Resurect.wav',complete:'S_0040_MissionDone.wav',click:'S_0001_Click.wav',arrowExplode:'S_0039_ArrowExplode.wav',boomerangHit:'S_0052_BoomerangHit.wav',boomerangCatch:'S_0053_BoomerangCatch.wav'};
const BOOMERANG_SPIN_SOUND='assets/Sounds/Sfx/S_0051_BoomerangSpin.wav';
const PENCIL_SOUNDS=['S_0070_PencilSwing.wav','S_0071_PencilHit.wav','S_0072_InkLaunch.wav','S_0073_InkBurst.wav','S_0090_BandStretch.wav','S_0079_SpringReady.wav','S_0059_InkStamp.wav'].map(n=>'assets/Sounds/Sfx/'+n),HEAT_SOUNDS=['S_0074_Overheat.wav','S_0075_Recharged.wav'].map(n=>'assets/Sounds/Sfx/'+n);
// Stapler, ruler and glove: [file, volume, playback rate], where each may depend on the event's extra number.
const TOOL_CUES={
 echoWind:['S_0090_BandStretch',.35,()=>.7],echoSlap:['S_0059_InkStamp',.6],echoArmed:['S_0079_SpringReady',.4,()=>1.15],
 stapleSnap:['S_0076_StaplerChomp',.55],stapled:['S_0077_StapleIn',.75,n=>.94+.09*n],staplerWind:['S_0078_SpringWind',.5],staplerArmed:['S_0079_SpringReady',.6],stapleLaunch:['S_0080_StapleLaunch',.85,n=>1.12-.07*n],coverBreak:['S_0082_CoverBreak',.65],
 rulerBend:['S_0083_RulerBend',.42,()=>1.5],rulerReady:['S_0079_SpringReady',.42,()=>1.3],rulerTwang:[p=>p<.42?'S_0085_RulerSlap':'S_0084_RulerTwang',p=>.45+.4*p,p=>p<.42?1:1.14-.14*p],rulerHit:[n=>n===2?'S_0087_RulerPing':'S_0086_RulerHit',n=>n?.75:.6,n=>n===1?.92:1.1],
 punchSwing:['S_0088_PunchSwing',.4],punchHit:['S_0089_PunchHit',.7,n=>.94+.12*n],gloveLoaded:['S_0091_GloveLoaded',.5],comboLost:['S_0062_Tick',.35,()=>.7],giantWind:['S_0090_BandStretch',.6],giantLaunch:['S_0092_GiantLaunch',.85],giantHit:['S_0093_GiantHit',n=>n?.95:.8],bandSnap:['S_0094_BandSnap',.6],toolSmash:['S_0095_Smash',n=>n?.9:.6]
};
Object.assign(TOOL_CUES,{
 deathHit:['S_0093_GiantHit',.6,()=>1.2],deathBlast:['S_0096_DeathBlast',.9],deathSlice:['S_0097_DeathSlice',.75],deathZap:['S_0098_DeathZap',.7],deathPop:['S_0099_DeathPop',.8],deathShot:['S_0100_PaperHoles',.8],deathSpin:['S_0101_SpinOut',.7],deathErase:['S_0102_RubOut',.75],deathFall:['S_0103_FallAway',.6],
 deathThud:['S_0104_BodyThud',k=>.25+.6*k,k=>1.15-.25*k],deathBonk:['S_0105_Bonk',.7],deathStars:['S_0106_DizzyStars',.42],deathWobble:['S_0107_Wobble',.55],deathSplit:['S_0108_PaperSplit',.7],deathAsh:['S_0109_AshFall',.6],deathDeflate:['S_0110_Deflate',.7],deathFlutter:['S_0111_Flutter',.5],deathFlop:['S_0107_Wobble',.4,()=>.8],deathGone:['S_0112_Gone',.6],
 deathGunSmg:['S_0004_SMGFire',.5],deathGunShot:['S_0003_ShotgunFire',.6],deathStick:[k=>k?'S_0084_RulerTwang':'S_0113_StickQuiver',.6],deathClack:['S_0076_StaplerChomp',.6],deathClatter:['S_0114_Clatter',k=>.25+.4*k]
});
Object.assign(TOOL_CUES,{
 roundStamp:['S_0115_RoundStamp',.8],cardsIn:['S_0116_CardsDealt',.6],cardHover:['S_0062_Tick',.6,()=>1.2],cardDash:['S_0117_CardDash',.5],cardPick:['S_0118_CardPick',.7],
 pageCurl:['S_0119_PageCurl',.6],pageTurn:['S_0120_PageTurn',.85],pageSting:[k=>PAGE_STINGS[k],.6],
 potatoDrum:['S_0127_DrumRoll',.55],weaponSwap:['S_0128_PotatoSwap',.7],
 inkDry:['S_0129_InkDry',.6],inkGot:['S_0130_InkGulp',k=>k?.5:.2,k=>k?.8:.95+Math.random()*.3],inkSplash:['S_0131_InkSplash',.4],inkLow:['S_0132_InkLow',.6],inkDrip:['S_0133_InkDrip',.4],
 doodleDraw:['S_0134_DoodleDraw',.45,k=>k?1.25:1],doodleInked:['S_0135_DoodleInked',.3],doodleEarly:[k=>k?'S_0137_DoodleJackpot':'S_0136_DoodleEarly',.6],stormStart:['S_0138_StormStart',.75],doodleLand:['S_0139_DoodleLand',.55],doodleShot:['S_0117_CardDash',.6,()=>1.25]
});
const PAGE_STINGS={floaty:'S_0121_PageFloaty',barrels:'S_0122_PageBarrels',fast:'S_0123_PageFast',dark:'S_0124_PageDark',brawl:'S_0125_PageBrawl',golden:'S_0126_PageGolden'};
const MODE_SOUNDS=Object.fromEntries(Object.entries({bossRush:['115_RoundStamp','116_CardsDealt','117_CardDash','118_CardPick'],pages:['119_PageCurl','120_PageTurn','121_PageFloaty','122_PageBarrels','123_PageFast','124_PageDark','125_PageBrawl','126_PageGolden'],potato:['127_DrumRoll','128_PotatoSwap'],ink:['129_InkDry','130_InkGulp','131_InkSplash','132_InkLow','133_InkDrip'],doodle:['134_DoodleDraw','135_DoodleInked','136_DoodleEarly','137_DoodleJackpot','138_StormStart','139_DoodleLand','117_CardDash']}).map(([k,v])=>[k,v.map(n=>`assets/Sounds/Sfx/S_0${n}.wav`)]));
const MODE_TIPS={pages:'Watch the corner: it curls before the page turns!',potato:'A new weapon every 15 seconds!',ink:'Attacks use ink. Smash things to get it back!'};
const modeTips=new Set();
// The page as it was, for turning over: no runner and no dials on it.
let turnedPage=null,sceneOnly=false;
function keepPage(){
 turnedPage??=document.createElement('canvas');if(turnedPage.width!==canvas.width){turnedPage.width=canvas.width;turnedPage.height=canvas.height;}
 sceneOnly=true;try{renderWorld();}finally{sceneOnly=false;}turnedPage.getContext('2d').drawImage(canvas,0,0);
}
function modeEvent(type,sub){
 const run=world;
 if(type==='pageTurn'){keepPage();if(PAGE_STINGS[sub])setTimeout(()=>{if(world===run&&!run.dead&&state==='playing')toolSound('pageSting',sub);},700);}
 else if(type==='weaponSwap'){const tip=TOOL_TIPS.first[sub];if(tip&&!toolTips.has(sub)){toolTips.add(sub);setTimeout(()=>{if(world===run&&!run.dead&&run.weapon.id===sub)toast(tip);},1300);}}
}
function loadModeKit(mode){
 if(!mode.rule)return;soundPlayer.preload(MODE_SOUNDS[mode.rule]);warmModeArt(mode.rule,WEAPONS);
 if(mode.rule==='doodle')traceOutlines();
 if(mode.rule==='potato'){loadBoomerangArt();loadPencilArt();for(const id of [12,13,14])loadDeskArt(id);soundPlayer.preload(HEAT_SOUNDS);loadWeaponPoses(selectedSkin).catch(e=>console.error('Weapon poses unavailable:',e));}
}
const DEATH_SOUNDS=[96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114].map(n=>Object.values(TOOL_CUES).map(c=>c[0]).find(f=>typeof f==='string'&&f.startsWith('S_'+String(n).padStart(4,'0')))||'S_0113_StickQuiver').map(n=>`assets/Sounds/Sfx/${n}.wav`);
const TOOL_SOUNDS={12:['S_0076_StaplerChomp','S_0077_StapleIn','S_0078_SpringWind','S_0079_SpringReady','S_0080_StapleLaunch','S_0082_CoverBreak','S_0095_Smash'],13:['S_0083_RulerBend','S_0079_SpringReady','S_0084_RulerTwang','S_0085_RulerSlap','S_0086_RulerHit','S_0087_RulerPing','S_0095_Smash'],14:['S_0088_PunchSwing','S_0089_PunchHit','S_0090_BandStretch','S_0091_GloveLoaded','S_0062_Tick','S_0092_GiantLaunch','S_0093_GiantHit','S_0094_BandSnap','S_0095_Smash']};
let coinRun=0,coinAt=0;
function coinSound(){
 const at=performance.now();if(at-coinAt<28)return;coinRun=at-coinAt<260?Math.min(14,coinRun+1):0;coinAt=at;
 if(save.settings.sound)soundPlayer.play('assets/Sounds/Sfx/S_0016_Coin2.wav',save.settings.volume*(.55-.012*coinRun),{rate:1+.035*coinRun});
}
const lastCue=new Map();
function toolSound(type,n){
 const at=performance.now();if(at-(lastCue.get(type)||0)<45||!save.settings.sound)return;lastCue.set(type,at); // a whole row going down at once is one crash
 const [file,volume,rate=1]=TOOL_CUES[type].map(v=>typeof v==='function'?v(n):v);soundPlayer.play(`assets/Sounds/Sfx/${file}.wav`,save.settings.volume*volume,{rate,key:CHARGING.has(type)?'charge':type==='potatoDrum'?'drum':null});
}
const CHARGING=new Set(['rulerBend','staplerWind','echoWind']);
const TOOL_TIPS={barrel:{12:'Staple the barrels, then jump and launch them!',13:'Bend, then twang the barrels at him!',14:'Punch the barrels at him!'},first:{11:'Tap to whack. Hold, then let go to send them!',12:'Tap to staple. Hold, then let go to launch!',13:'Hold to bend. Let go to twang!',14:'Land 2 punches, then throw the BIG one!'}};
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

function img(n,x,y,w,h,alpha=1){const im=assets[n];if(!im){missingArt(n,assets);return;}ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(im,x,y,w??im.width,h??im.height);ctx.restore();}
function sprite(n,x,y,scale=1,flip=false,alpha=1){const im=assets[n];if(!im){missingArt(n,assets);return;}ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(im,-im.width*scale/2,-im.height*scale,im.width*scale,im.height*scale);ctx.restore();}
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
const VERSION_SPLASH=BOSS_TEST?'BOSS RIG QUICK TEST':'INCOMING!';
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
 previousMenuPortrait=choosePortrait(previousMenuPortrait,Math.random,[...menuPortraitImages.keys()]);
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
let keepMenuPortrait=false,playDrawn=false,playArt=null;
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
function prepareMenus(){
 getMainMenuPaint();versionSplashImage=menuLettering(VERSION_SPLASH);
 const source=assets.IMM_MainMenu_01;source.width=source.height=0;delete assets.IMM_MainMenu_01;
}
// Lettering for the later screens is inked between frames, one label at a time.
async function prepareLettering(){
 const labels=['CLASSIC','OOPS ALL BOMBS',...GAME_MODES.slice(3).map(m=>m.name),'THE ERASER','Choose a Mode','Select Mode','More Settings','Controls','About','Codes','Reset all','Export save','Import save','Back','Reset','Resume','Restart','Menu','Weapons','Missions','Retry','Share score','Jump','Fire','Pause','Choose a key to change it','Press a key','Skins','Original Sketchman','Shadow',...SKINS.map(s=>s.name)];
 for(const code of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c=>'Key'+c).concat([...'0123456789'].flatMap(c=>['Digit'+c,'Numpad'+c]),['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Backspace',...Object.values(save.settings.controls)]))labels.push(keyLabel(code));
 for(const label of labels){await breathe();menuLettering(label);}
}
// Atlas frames retain the original APK frame's trim, size, origin and timing.
// No recoloring, Canvas allocations or shader work occurs during gameplay.
function drawSprite(target,n,x,y,scale=1,flip=false,alpha=1,rotation=0){
 const atlas=getAtlasFrame(n),meta=sprites[atlas?.frame||n],im=atlas?.image||assets[n];
 if(!im||!meta){if(n.startsWith('SKIN_'))console.error('Missing equipped skin frame:',n);else missingArt(n,assets);return false;}
 const p=framePlacement(meta,0,0,scale);
 target.save();target.translate(x,y);target.rotate(rotation);
 if(flip)target.scale(-1,1);
 target.globalAlpha=alpha;
 // Obsidian's lava and warm glow are baked into its PNG atlas.
 // Only its moving fire trail is a separate cosmetic effect.
 if(atlas){
  const tie=hasScarf(atlas.id)?frameTie(atlas.id,atlas.frame):null,ghost=target.globalCompositeOperation==='lighter';if(tie){tie.x*=scale;tie.y*=scale;drawScarf(target,atlas.id,tie,{scale,shadow:!ghost});}
  target.drawImage(im,...atlas.box,p.x,p.y,p.w,p.h);if(tie&&!ghost)drawScarf(target,atlas.id,tie,{scale,front:true});
 }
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
function renderBoss(w){
 const b=w.boss||w.bossDeath;if(!b)return;const dying=!w.boss,sprite=(name,x,y,rotation=0)=>drawFrame(name,x,y,1,false,1,rotation);
 if(!bossArtReady(bossSkin)){ // the original gunner, should his new art be missing
  const alpha=dying?Math.max(0,Math.min(1,(.7-b.deathTime)*4)):1;if(alpha<=0)return;drawFrame('ENM_Jeep_01',b.x,b.y,1,false,alpha);
  drawFrame(frameName(dying?'ENM_EnemyBOSS_Death_':'ENM_EnemyBOSS_Idle_',frameOf(dying?'bossDeath':'bossIdle',dying?b.deathTime:b.t)),b.x-100,b.y-100,1,false,alpha);
  for(const dx of [-85,110])drawFrame('ENM_JeepWheel_01',b.x+dx,b.y+48,1,false,alpha,b.t*2*1000*Math.PI/180);
 }else if(dying)drawBossDeath(ctx,b,bossSkin,sprite,FLOOR);else drawBoss(ctx,b,bossSkin,sprite);
 if(!dying&&b.healthShown)drawHealthBar(b.x-90,b.y-200,Math.max(0,b.hp/b.maxHp));
}
function renderWorld(){
 const w=world;blow(w.t,w.grounded?0:w.vy);
 if(assets.gamePaper)ctx.drawImage(assets.gamePaper,0,0,960,640,0,0,960,640);else paper();
 // Exact original scenery sequence, parallax, cropped tile offsets, and rear/front ground layers.
 const start=Math.floor((w.backgroundScroll-768)/1024),end=Math.ceil((w.backgroundScroll+1220)/1024);
 withoutRubbed(ctx,w,()=>{for(let i=start;i<=end;i++){if(i<0)continue;drawFrame(sceneryTile(i),i*1024-w.backgroundScroll+256,218,2);}},{ground:false});
 const floorBack=()=>{for(let x=-(w.scroll%1024);x<960;x+=1024)original('SCN_Floor_01',x,400,1024,64);},floorFront=()=>{for(let x=-(w.foregroundScroll%1024);x<960;x+=1024)original('SCN_FrontFloor_01',x,482,1024,55);};
 withoutRubbed(ctx,w,floorBack);drawRubbed(ctx,w,()=>{floorBack();floorFront();});drawModeUnder(ctx,w);
 ctx.save();if(save.settings.shake&&w.shake>0)ctx.translate(Math.sin(anim*71)*w.shake,Math.cos(anim*91)*w.shake*.4);
 if(w.boss?.phase==='pass')renderBoss(w);
 drawSwipe(ctx,w,{under:true});
 // Draw all shadows first; animation trim never moves their world anchors.
 for(const e of w.entities){if(e.x>1160||e.type==='coin'||e.type==='health'||e.type==='shield')continue;const nearFloor=e.y-e.h/2>350;if(nearFloor)img('SCN_Shadow_01',e.x-45,473,90,14,.22);}
 // Keep the death frames visible at the original player anchor. The prior
 // deathSlide moved the character beyond the right edge before the clip ended.
 const actorX=PLAYER_X,actorY=w.y-64;
 // World-space trail is drawn before actors and obstacles, so lingering
 // flames cannot cover enemy tells or obstruct gameplay visibility.
 if(selectedSkin==='obsidian_ember')emberTrail.draw(ctx,w);
 const shadowScale=Math.max(.3,1-(FLOOR-w.y)/400);if(!w.course?.over(PLAYER_X)&&!(w.death&&deathReady(selectedSkin)))img('SCN_Shadow_01',actorX-50*shadowScale,476,100*shadowScale,14,.32);
 for(const e of w.entities){if(e.x>1200)continue;const cy=e.y-e.h/2;
  if(e.sketch!=null&&(e.sketch<1||e.prize)&&!e.dying){drawSketch(ctx,e,echoPicture,w.t);if(!e.prize)continue;const bar=e.sketch<1?null:healthBar(e);if(bar)drawHealthBar(bar.x,bar.y,bar.fraction);continue;}
  if(e.inked!=null)drawInked(ctx,e,w.rules);
  if(e.type==='coin'){const prefix=e.id===1?'COIN_green_':e.id===2?'COIN_red_':'CON_Coin_';const n=frameName(prefix,frameOf('coin',e.age));if(e.pull)coinTrail(e,(x,y,k,a)=>drawFrame(n,x,y,k,false,a));drawFrame(n,e.x,cy,1);}
  else if(e.type==='health'||e.type==='shield'||e.type==='coinBoost')drawFrame(e.type==='health'?'PWR_Health_01':e.type==='shield'?'PWR_Invincible_01':'PWR_CoinBoost_01',e.x,cy+(e.sourcePowerup?0:Math.sin(e.age*4)*3),e.sourcePowerup?1:.55);
  else if(e.type==='enemy'){
   const fade=e.dying?Math.max(0,1-(e.deathTime-.3)/.2):1;
   drawFrame(enemyFrame(e),e.x,e.y-64,1,e.facingRight??e.moveSpeed<0,fade);

  }else if(e.rolling)drawFrame(e.sprite,e.x,cy,.92,false,1,-e.age*6.5);
  else{
   let n=e.sprite;
   if(e.id===4)n=frameName('HAZ_Saw_',frameOf('saw',e.age));
   if(e.id===3)n=frameName('HAZ_Mine_',frameOf('mine',e.age));
   if(e.id===7)n=frameName('HAZ_Ray_',frameOf('ray',e.age));
   drawFrame(n,e.x,cy,e.inked!=null?inkedPop(e,w.rules):1,e.moveSpeed<0);
  }
  const bar=healthBar(e);if(bar)drawHealthBar(bar.x,bar.y,bar.fraction);
 }
 if((w.boss||w.bossDeath)?.phase!=='pass')renderBoss(w);
 if(w.cloneBlast)drawCloneBlast(ctx,w.cloneBlast);
 for(const b of w.bullets){const angle=Math.atan2(b.vy,b.vx);
  if(b.kind==='arrow'||b.kind==='shard')drawFrame(b.kind==='shard'?'BUL_SantaBullet_01':'BUL_GrenadeArrow_01',b.x,b.y,1,false,1,angle);
  else if(b.kind==='boomerang'){if(b.phase==='fly')drawFlight(ctx,selectedSkin,b,{path:b.loose?null:worldFlightPath(b,w.handAt(BOOMERANG.grab),FLOOR),floor:FLOOR});}
  else if(b.kind==='shock'){const alpha=b.age<.15?.78:Math.max(0,.78-(b.age-.15)*3.5);drawFrame(frameName('PROP_Shield_',1+Math.floor(b.age/.064)%3),b.x,b.y,1+b.age*6,false,alpha,angle);}
  else if(b.kind==='beam')drawFrame('PROP_RedBeam_01',b.x,b.y,b.side?.25:.5,false,b.side?.6:1,angle);
  else if(b.kind==='clone')drawClone(ctx,b,w.t,(n,x,y)=>drawFrame(selectedSkin==='shadow'?n:cosmeticFrame(n,selectedSkin),x,y));
  else drawFrame('BUL_SantaBullet_01',b.x,b.y,b.kind==='homing'?1.4:1,false,1,angle);
 }
 for(const b of w.enemyBullets)if(b.kind==='boomerang'){if(bossArtReady(bossSkin))drawBossBoomerang(ctx,b,bossSkin,FLOOR);else drawFrame('HAZ_Saw_01',b.x,b.y,.6,false,1,b.age*20);}else drawFrame(b.sprite||'BUL_HeliBullet_01',b.x,b.y,1,false,1,enemyBulletRotation(b));
 for(const o of w.echoes)if(o.state==='orbit'&&!(o.z>0))drawEcho(ctx,o,w.t,echoPicture);
 const drawRunner=()=>{const falling=w.course&&w.y>FLOOR+4;if(falling){ctx.save();ctx.beginPath();ctx.rect(0,-20,960,548);ctx.clip();}
 const n=w.dead&&falling?'CHR_Death_05':playerFrame(w),blink=!w.dead&&w.invincible>0&&w.invincible<1.5&&Math.floor(w.t*10)%2;
 const frostX=n==='CHR_DeadFloor_01'?actorX+20:actorX,frostY=n==='CHR_DeadFloor_01'?FLOOR-22:actorY;
 if(!blink&&!w.death&&selectedSkin==='frost_runner')drawFrostParticles(ctx,frostX,frostY,w.t,1,'back');
 if(w.dead&&w.death&&deathReady(selectedSkin))drawDeath(ctx,w.death,selectedSkin);
 else if(!blink){if(n==='CHR_DeadFloor_01')drawFrame(cosmeticFrame(n,selectedSkin),actorX+20,FLOOR-22,1);else if(!drawBoomerangPlayer(w,n,actorX,actorY)&&!drawPencilPlayer(w,n,actorX,actorY)&&!drawDeskPlayer(w,n,actorX,actorY))drawFrame(cosmeticFrame(n,selectedSkin),actorX,actorY,1);}
 // Frost snow and glints share the player anchor, only while the Frost Runner
 // sprite is visible (including death states).
 if(!blink&&!w.death&&selectedSkin==='frost_runner')drawFrostParticles(ctx,frostX,frostY,w.t,1,'front');
 if(falling)ctx.restore();
 if(w.invincible>1.5)drawFrame(frameName('PROP_Shield_',frameOf('shield',w.t)),actorX+30,actorY-4,w.gliding?.8:1,false,.85);};if(!sceneOnly)drawRunner();
 for(const o of w.echoes)if(o.state!=='orbit'||o.z>0)drawEcho(ctx,o,w.t,echoPicture);
 for(const s of w.pickups)drawPickup(ctx,s);
 for(const b of w.bursts)drawInkBurst(ctx,b);
 if(w.weapon.id===PENCIL.id&&!w.dead)drawTension(ctx,actorX+6,actorY-(w.grounded?96:88),w.echoCharge,w.t);
 if(w.tools){for(const p of w.tools.flung)drawFlung(ctx,p,selectedSkin,echoPicture);for(const f of w.tools.fx)drawToolMark(ctx,f);const top=actorY-(w.grounded?88:80);if(!w.dead){if(w.weapon.id===GLOVE.id)drawPunches(ctx,actorX+6,top,w.tools.combo,w.t);else drawTension(ctx,actorX+6,top,w.weapon.id===RULER.id?(w.tools.humming?w.tools.bend:0):w.tools.charge,w.t);}}
 if(w.recharge>0&&!w.dead)drawRecharge(ctx,actorX+4,actorY-(w.grounded?98:84),1-w.recharge/HEAT.recharge,w.t);
 if(w.weapon.id!==BOOMERANG.id&&w.weapon.id!==PENCIL.id&&!w.tools&&w.poseTimer>0&&w.cooldown>w.weapon.rate-.13){const mx=PLAYER_X+[35,35,35,40,20,35,40,35,35,35][w.weapon.id],my=w.y-64+[-29,-10,-15,-30,-34,-29,-30,-10,-10,-10][w.weapon.id];
  if(assets.ParExpStar_01){ctx.save();ctx.translate(mx+10,my);ctx.rotate(w.t*17);ctx.drawImage(assets.ParExpStar_01,-15,-15,30,30);ctx.restore();}
  else{ctx.strokeStyle='#fdb72e';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(mx,my-12);ctx.lineTo(mx+14,my+1);ctx.lineTo(mx+28,my-6);ctx.stroke();}
 }
 for(const p of w.particles)drawParticle(ctx,p,assets);
 ctx.restore();
 // Foreground ink is in front of feet, matching the APK's layer order.
 withoutRubbed(ctx,w,floorFront);drawRubbingEraser(ctx,w);drawSwipe(ctx,w,{under:false});
 drawModeOver(ctx,w,WEAPONS);if(sceneOnly)return;
 if(w.rules?.turn>0&&turnedPage){drawTurn(ctx,turnedPage,w.rules.turn);drawRunner();}
 if(w.flash>0){ctx.fillStyle=`rgba(187,46,35,${w.flash*1.4})`;ctx.fillRect(0,0,960,640);}
 coinNumber(fmt(w.coins),100,52,88,34,25,'#fff');
 if(w.coinBoostTimer>0){const multiplier=w.effects.doubleCoins?4:2;ctx.save();ctx.fillStyle='#fff5d8e8';ctx.strokeStyle='#3c6d4b';ctx.lineWidth=2;ctx.fillRect(205,36,170,37);ctx.strokeRect(205,36,170,37);text('COINS x'+multiplier+'  '+Math.ceil(w.coinBoostTimer)+'s',215,61,18,'#266341');ctx.restore();}
 ctx.save();ctx.beginPath();ctx.rect(350,536,264*w.hp/100,29);ctx.clip();img('HUD_HealthBar_01',350,536,264,29);ctx.restore();
 text(scoreText(w.mode.id,runScore(w)),w.mode.metric==='bosses'?502:480,600,25,'#fff','center');
 drawModeHud(ctx,w,WEAPONS);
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
const MAIN_MENU_BUTTONS=[
 ['Play',whenDrawn(gameModesScreen)],['Shop',whenDrawn(()=>shop('menu'))],['Scores',scores],
 ['Tutorial',whenDrawn(()=>startRun(true))],['Options',settings],['Skins',skinsScreen],['Controls',()=>controlsScreen(menu)]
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
 drawModeSelection({eraser:(x,y,scale)=>drawEraserCard(ctx,x,y,scale,anim),scene:drawModePicture,index:modeCarousel.index,position:modeCarousel.motion.position,save,t:anim,draw:drawFrame,text,number:coinNumber,
  card:(x,y,scale)=>{const im=assets[MODE_TITLE_PREFIX+'card'];if(im)ctx.drawImage(im,x-im.width*scale/2,y-im.height*scale/2,im.width*scale,im.height*scale);},
  title:(mode,x,y,scale)=>{const im=assets[MODE_TITLE_PREFIX+mode.id];if(!im)return;const k=Math.min(1.12,240/im.width)*scale;ctx.drawImage(im,x-im.width*k/2,y-im.height*k/2,im.width*k,im.height*k);}});
}
// The later modes draw their own little scenes on the card.
function drawModePicture(id,x,y,scale){
 const paint=MODE_PICTURES[id];if(!paint)return;ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 paint(ctx,anim,(name,dx,dy,s=1,a=1)=>drawFrame(name,dx,dy,s,false,a),WEAPONS,(c,dx,dy,p,t)=>drawSketch(c,{...HAZARDS[0],type:'hazard',x:dx,y:dy+44,sketch:p,seed:3,moveSpeed:1},echoPicture,t));ctx.restore();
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
 ensureEraserArt().catch(e=>console.error(e));loadModeArt(WEAPONS);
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

let skinsView=null;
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
// Sounds shared by the Options and Skins pages.
const UI_SOUNDS={page:['S_0055_PageFlipA.wav',.5],toggleOn:['S_0060_ToggleOn.wav',.6],toggleOff:['S_0061_ToggleOff.wav',.6],tick:['S_0062_Tick.wav',.5],scribble:['S_0063_Scribble.wav',.6],sticker:['S_0064_StickerSlap.wav',.7],erase:['S_0065_Eraser.wav',.7],coin:['S_0016_Coin2.wav',.45],jump:['S_0011_Jump.wav',.4],glide:['S_0013_Glide.wav',.4],shot:['S_0002_GunFire.wav',.28],step:['S_0001_Click.wav',.4]};
const UI_SOUND_URLS=Object.values(UI_SOUNDS).map(([file])=>'assets/Sounds/Sfx/'+file);
// `force` lets the Sound switch be heard as it goes off.
function uiSound(name,force=false,rate=1){const [file,volume]=UI_SOUNDS[name];if(save.settings.sound||force)soundPlayer.play('assets/Sounds/Sfx/'+file,save.settings.volume*volume,{rate});}
function pageBackdrop(){paper();notebook();ui.innerHTML='';soundPlayer.preload(UI_SOUND_URLS);}
function skinsScreen(){
 state='skins';resetInput();pageBackdrop();uiSound('page');
 skinsView=skinsPage({ui,skins:SKINS,current:()=>getSkin(selectedSkin),icon:skinIcon,thumbnail:skinThumbnail,prefetch:prefetchSkin,play:uiSound,back:menu,
  draw:(target,frame,x,y,scale)=>drawSprite(target,cosmeticFrame(frame,selectedSkin),x,y,scale),
  effects:(target,x,y,t,scale)=>{
   if(selectedSkin==='frost_runner')drawFrostParticles(target,x,y,t,.72*scale);
   if(selectedSkin==='obsidian_ember'){target.save();target.translate(x,y);target.scale(scale,scale);drawEmberPreview(target,0,0,t);target.restore();}
  },
  equip:async (id,still)=>{
   await ensureSkinAtlas(id);if(!still())return false;
   equipSkin(id);releaseInactiveAtlases(id);if(save.selected===BOOMERANG.id)loadBoomerangArt();if(save.selected===PENCIL.id)loadPencilArt();if(isDeskTool(save.selected))loadDeskArt(save.selected);
   return true;
  }
 });
 skinsView.tick(anim);
}

function menu(){
 if(world&&!ended)finishRun(true);
 if(playDrawn)loadWeaponPoses(selectedSkin).catch(()=>{});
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
 state='codes';resetInput();pageBackdrop();uiSound('page');
 codesPage({ui,play:uiSound,back:menu,submit:entry=>{
  if(entry===RESET_CODE){resetProgressScreen(codesScreen);return true;} // Still asks before erasing.
  if(entry===COINS_CODE){if(!save.unlimited)save.coins+=CODE_COINS;persist();sfx('complete');menu();toast(save.unlimited?'You already have unlimited coins!':'Code accepted: 10,000 coins!');return true;}
  if(entry!==MONEY_CODE){toast('That code does nothing.');return false;}
  save.unlimited=true;persist();sfx('complete');menu();toast('Code accepted: unlimited coins!');return true;
 }});
}
function resetProgressScreen(cancel=settings){
 state='reset';resetInput();pageBackdrop();
 resetScreen({ui,play:uiSound,cancel,confirm:resetProgress});
}
function resetProgress(){
 const settingsKept=save.settings;
 save=freshSave();save.settings=settingsKept;save.missionReset20261102=true;
 activeRunPowerups=[];activeGameMode=CLASSIC_MODE;
 equipSkin(DEFAULT_SKIN);releaseInactiveAtlases(DEFAULT_SKIN);
 persist();menu();toast('Progress reset. Fresh start!');
}
function playSelect(initial=save.selected){
 state='select';resetInput();selectionIndex=Math.max(0,SELECTION_ORDER.indexOf(initial));selectionMotion=new CarouselMotion(selectionIndex,SELECTION_ORDER.length);loadBoomerangArt();loadPencilArt();loadDeskArt(save.selected);ui.innerHTML='';
 const panel=document.createElement('section');panel.className='weapon-selection';panel.setAttribute('aria-label','Choose your weapon');panel.tabIndex=0;ui.append(panel);
 const make=(label,fn,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);b.onclick=fn;panel.append(b);return b;};
 const status=document.createElement('span');status.className='selection-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.append(status);panel.focus();
 const update=()=>{const id=SELECTION_ORDER[selectionIndex],w=WEAPONS[id],owned=save.unlocked.includes(id);status.textContent=w.name+(owned?' — Select to start':' — '+fmt(w.cost)+' coins to unlock');action.setAttribute('aria-label',(owned?'Select ':'Unlock ')+w.name);prev.disabled=selectionIndex===0;next.disabled=selectionIndex===SELECTION_ORDER.length-1;};
 const browse=delta=>{selectionIndex=Math.max(0,Math.min(SELECTION_ORDER.length-1,selectionIndex+delta));selectionMotion.go(selectionIndex);update();};
 const prev=make('Previous weapon',()=>browse(-1),'selection-prev');prev.innerHTML='<span aria-hidden="true">‹</span>';
 const next=make('Next weapon',()=>browse(1),'selection-next');next.innerHTML='<span aria-hidden="true">›</span>';
 const action=make('Select Pistol',()=>{if(!selectionMotion.settled)return;const id=SELECTION_ORDER[selectionIndex],owned=save.unlocked.includes(id);if(owned){save.selected=id;persist();sfx('shoot',id);startRun();}else{sfx('click');if(buyWeapon(save,id)){persist();update();}else toast(`You need ${fmt(WEAPONS[id].cost-save.coins)} more coins.`);}},'selection-action');
 make('Back',()=>{sfx('click');gameModesScreen();},'selection-back');
 advanceMissions();
 selectionBadges({panel,rows:missionDisplayRows(missions,save),missions:()=>{uiSound('sticker');missionScreen();},shop:()=>{sfx('click');shop('select');}});
 panel.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','a','A','d','D'].includes(e.key)){e.preventDefault();if(e.repeat)return;browse(['ArrowLeft','a','A'].includes(e.key)?-1:1);}});
 let drag=null;panel.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const width=localRect(panel).width;drag={x:localPoint(e.clientX,e.clientY).x,y:localPoint(e.clientX,e.clientY).y,position:selectionMotion.position,lastX:localPoint(e.clientX,e.clientY).x,lastAt:e.timeStamp,velocity:0,width};selectionMotion.drag(selectionMotion.position);panel.setPointerCapture(e.pointerId);});
 panel.addEventListener('pointermove',e=>{if(!drag)return;const scale=960/drag.width,elapsed=Math.max(1,e.timeStamp-drag.lastAt);drag.velocity=-(localPoint(e.clientX,e.clientY).x-drag.lastX)*scale/(elapsed*.06);drag.lastX=localPoint(e.clientX,e.clientY).x;drag.lastAt=e.timeStamp;selectionMotion.drag(drag.position-(localPoint(e.clientX,e.clientY).x-drag.x)*scale/450);});
 panel.addEventListener('pointerup',e=>{if(!drag)return;const velocity=e.timeStamp-drag.lastAt>100?0:drag.velocity;selectionIndex=selectionMotion.release(velocity);drag=null;update();});panel.addEventListener('pointercancel',()=>{if(drag){selectionIndex=selectionMotion.release();drag=null;update();}});

 update();panel.focus({preventScroll:true});
}
function renderWeaponSelection(){paper();notebook();drawPlayerSelection({index:selectionIndex,position:selectionMotion.position,weapons:WEAPONS,save,t:anim,draw:drawFrame,text,number:coinNumber,thrower:drawThrowerCard,frame:name=>cosmeticFrame(name,selectedSkin)});}
// Art and sounds load once the weapon can be seen; a missing file falls back to the plain run.
// Trace the usual targets one at a time in quiet moments, so the first hit never stutters.
let tracing=false;
function traceOutlines(){
 if(tracing)return;tracing=true;const todo=[...HAZARDS.map(h=>({source:{type:'hazard',sprite:h.sprite}})),...[0,1].map(id=>({source:{type:'enemy',id}})),{shot:true,source:{sprite:'BUL_HeliBullet_01'}}];
 const next=()=>{const o=todo.shift();if(!o)return;const p=echoPicture(o);outlineOf(p.key,p.w,p.h,p.paint);setTimeout(next,70);};setTimeout(next,300);
}
function loadPencilArt(){traceOutlines();soundPlayer.preload(PENCIL_SOUNDS);return ensurePencilArt(selectedSkin).catch(e=>console.error('Pencil art unavailable:',e));}
function loadDeskArt(id){soundPlayer.preload((TOOL_SOUNDS[id]||[]).map(n=>`assets/Sounds/Sfx/${n}.wav`));return ensureDeskArt(selectedSkin).catch(e=>console.error('Desk tools art unavailable:',e));}
const toolState=(t,w)=>({act:t.act?.name,t:t.act?.t??0,aim:t.act?.aim??0,hook:t.act?.hook??0,power:t.act?.power??0,kind:t.act?.kind??0,length:t.act?.length,charge:t.charge,bend:t.bend,loaded:t.combo,stack:t.cover.length});
function drawDeskPlayer(w,frame,x,y){
 const t=w.tools;if(!t||w.dead||!deskReady(selectedSkin))return false;
 if(!w.grounded&&!t.act&&!t.bend&&!t.cover.length){drawDeskTucked(ctx,selectedSkin,w.weapon.id,frame,x,y,w.actionTime,t.combo);return false;}
 drawDeskRunner(ctx,selectedSkin,w.weapon.id,x,y,toolState(t,w),{run:w.t,air:!w.grounded,reach:w.runScale,tools:t,picture:echoPicture});return true;
}
function drawDeskCard(x,y,scale,t,id){
 if(!deskReady(selectedSkin))return false;
 const s=deskShowcase(id,t),k=scale*.8,crate={source:HAZARDS[0],shot:false,seed:3,flip:false};drawDeskRunner(ctx,selectedSkin,id,x,y,{...s,stack:s.crate?.held!=null?1:0},{run:s.run,scale:k});
 if(!s.crate)return true;const c=s.crate;let cx=0,cy=8,a=0,alpha=1;
 if(c.held!=null){cx=88-13*(s.charge||0);cy=2;}else if(c.come!=null){const u=Math.min(1,-c.come/.5);cx=112+70*Math.max(0,u);alpha=1-Math.max(0,u);}else{cx=112+c.fly*420;cy=8-c.fly*70;a=c.fly*11;alpha=Math.max(0,1-c.fly/.24);}
 if(alpha>0){ctx.save();ctx.globalAlpha=alpha;ctx.translate(x+cx*k,y+cy*k);ctx.rotate(a);ctx.scale(k*.62,k*.62);echoPicture(crate).paint(ctx);ctx.restore();}
 return true;
}
function drawPencilPlayer(w,frame,x,y){
 if(w.weapon.id!==PENCIL.id||w.dead||!pencilReady(selectedSkin))return false;
 if(!w.grounded&&!w.swing){drawPencilTucked(ctx,selectedSkin,frame,x,y,w.actionTime);return false;}
 return drawPencilRunner(ctx,selectedSkin,x,y,{swing:w.swing,run:w.t,air:!w.grounded,reach:w.runScale});
}
// What an outline was before he hit it.
function echoPicture(o){
 const e=o.source,name=o.shot?e.sprite:e.type==='enemy'?(e.id?'ENM_EnemyJet_Idle_01':'ENM_EnemyKnife_Idle_01'):e.sprite;
 if(e.kind==='boomerang')return {key:'stick',w:64,h:64,paint:g=>drawStick(g,bossArtReady(bossSkin)?bossSkin:selectedSkin,0,0,0,60)};
 const v=sprites[name]?.v;return {key:name+!!(e.facingRight??e.moveSpeed<0),w:v?v[5]:60,h:v?v[6]:60,paint:g=>drawSprite(g,name,0,0,1,!!(e.facingRight??e.moveSpeed<0))};
}
function loadBoomerangArt(){soundPlayer.preload(BOOMERANG_SOUNDS);return ensureBoomerangArt(selectedSkin).catch(e=>console.error('Boomerang art unavailable:',e));}
function drawThrowerCard(x,y,scale,t,id){
 if(isDeskTool(id))return drawDeskCard(x,y,scale,t,id);
 if(id===PENCIL.id){if(!pencilReady(selectedSkin))return false;const demo=pencilShowcase(t);return drawPencilRunner(ctx,selectedSkin,x,y,{run:demo.run,swing:demo.t==null?null:{t:demo.t,kind:demo.kind},scale:scale*.86});}
 if(!boomerangReady(selectedSkin))return false;
 const demo=showcase(t);drawThrower(ctx,selectedSkin,x,y,{...demo,scale,holding:demo.state!=='out'});
 if(demo.flight){const f=demo.flight,hx=x+BOOMERANG.release[0]*scale,hy=y+(BOOMERANG.release[1]-6)*scale;drawFlight(ctx,selectedSkin,{x:hx+f.x*scale,y:hy+f.y*scale,age:f.age,back:f.back},{size:44*scale});}
 return true;
}
// Returns false when the ordinary sprite should be drawn instead.
function drawBoomerangPlayer(w,frame,x,y){
 if(w.weapon.id!==BOOMERANG.id||w.dead||!boomerangReady(selectedSkin))return false;
 const b=w.boomerang(),holding=w.throwState!=='out';
 if(!w.grounded&&!(w.poseTimer>0)){if(holding)drawTucked(ctx,selectedSkin,frame,x,y,w.actionTime);return false;}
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
 const press=(id,left,clientY)=>{if(skipDeath())return;if(left){pointerJump.add(id);if(world.weapon.id===8)move(id,clientY);else{world.jump();world.jumpHeld=true;}}else{pointerFire.add(id);if(world.cooldown<=0)world.shoot();}syncInput();indicators();};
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

function skipDeath(){if(!world?.dead)return false;if(world.deathTime>.7)finishRun();return true;}
function resetInput(){soundPlayer.stop('charge');soundPlayer.stop('glide');soundPlayer.stop('drum');pointerJump.clear();pointerFire.clear();keys.clear();if(world){world.fireHeld=false;world.releaseJump();world.cancelHold();}}
function syncInput(){if(!world)return;const c=save.settings.controls;world.fireHeld=pointerFire.size>0||keys.has(c.fire);const jump=(pointerJump.size>0&&world.weapon.id!==8)||keys.has(c.jump);if(jump)world.jumpHeld=true;else if(world.jumpHeld||world.gliding)world.releaseJump();}
function activeMissions(){return save.missionIndex.map(id=>missions[id]).filter(Boolean);}
function missionEligible(m,type,sub){if(m.event!==type)return false;const t=m.text.toLowerCase();if(t.includes('without shooting')&&world.shots>0)return false;if(t.includes('without collecting')&&world.coins>0)return false;if(t.includes('magnet')&&!world.effects.magnet)return false;if(type==='Died'){const between=t.match(/between (\d+)m and (\d+)m/);if(between)return world.distance>=+between[1]&&world.distance<=+between[2];if(t.includes('bloody'))return !!world.effects.blood;}
 if(type==='FireWeapon'){const names={pistol:0,shotgun:1,smg:2,rpg:3,'explosive arrows':4};for(const [word,id]of Object.entries(names))if(t.includes(word)&&sub!==id)return false;}
 if(type==='DestroyedStaticHazard'||type==='SmashIntoStaticHazard'||type==='NearMissStaticHazard'){const names={crate:0,barrel:1,'spike board':2,'land mine':3,saw:4,'air mine':5,'junk pile':6,'death ray':7};for(const [word,id]of Object.entries(names))if(t.includes(word)&&sub!==id)return false;}
 if(type==='KilledMovingEnemy'){if(t.includes('jet')&&sub!==1)return false;if((t.includes('sword')||t.includes('knife'))&&sub!==0)return false;}return true;}
// The APK's own air sounds: a second whoosh for the flip, the glide, the flip out of it, and a soft landing.
const AIR_SOUNDS={flip:['S_0012_Jump2.wav',.55],glide:['S_0013_Glide.wav',.5],glideEnd:['S_0012_Jump2.wav',.4],land:['S_0009_DryThump.wav',.22]},AIR_SOUND_URLS=Object.values(AIR_SOUNDS).map(([f])=>'assets/Sounds/Sfx/'+f);
function airSound(type){
 if(type!=='flip')soundPlayer.stop('glide');if(!save.settings.sound)return;const [file,volume]=AIR_SOUNDS[type];
 soundPlayer.play('assets/Sounds/Sfx/'+file,save.settings.volume*volume,{key:type==='glide'?'glide':null});
}
function event(type,amount=1,sub=0){if(type==='jump'&&sub===2){airSound('flip');type='jump2';}else if(AIR_SOUNDS[type])airSound(type);if(type==='shoot'||type==='Died')soundPlayer.stop('glide');if(world?.rules)modeEvent(type,sub);if(type==='Died')soundPlayer.stop('drum');if(TOOL_CUES[type])toolSound(type,sub);if(type==='chargeEnd')soundPlayer.stop('charge');if(type==='bossShoot')sfx('shoot',[1,2,10][sub]??1);if(type==='barrelDrop'&&!barrelTipShown){barrelTipShown=true;toast(TOOL_TIPS.barrel[world?.weapon.id]||'Whack the barrels, then hold and let go!');}if(type==='bossCatch'){if(world?.boss)sfx('boomerangCatch');}if(ERASER_SOUNDS[type])eraserSound(type);if(type==='eraserWarn')eraserTip(world.course.swipe.lane);if(type==='eraserRub')eraserTip('gap');if(type==='bossCock'&&save.settings.sound)soundPlayer.play(BOSS_COCK_SOUND,save.settings.volume*.55,{rate:sub});if(type==='coin')coinSound();if(['shoot','jump','hit','hazardDestroy','hazardCrash','hazardHit','enemyDestroy','explosion','arrowExplode','health','shield','coinBoost','revive','boomerangHit','boomerangCatch','pencilHit','echoLaunch','echoBurst','overheat','recharged'].includes(type))sfx(type,sub);if(type==='boomerangSpin'&&save.settings.sound)soundPlayer.play(BOOMERANG_SPIN_SOUND,save.settings.volume*(.5-.3*sub),{rate:1.12-.22*sub});if(type==='bossStart'){if(bossArtReady(nextBossSkin))bossSkin=nextBossSkin;else if(!bossArtReady(bossSkin))bossSkin=nextBossSkin;soundPlayer.preload(BOOMERANG_SOUNDS);setMusic('M_0003_Boss.wav');if(world?.mode.rule!=='bossRush')toast('BOSS INCOMING!');}if(type==='bossEnd'){setTimeout(chooseBossSkin,2500);setMusic('M_0002_InGame.wav');toast(world?.mode.id===BOMB_MODE?`CHALLENGE CLEARED! Grab ${fmt(sub)} coins!`:'Boss defeated! Grab the coins!');}if(type==='coinBoost')toast('COIN FRENZY! x2 for '+COIN_BOOST_DURATION+' seconds'+(world?.effects.doubleCoins?' (x4 with shop bonus!)':''));if(type==='revive')toast('Extra life! Back in action.');if(type==='Died'){resetInput();setMusic('M_0004_GameOverLoop.wav');}
 if(BOSS_TEST||!missions.length||!world)return;if(['GotCoin','GotHP','Ran1Meter','Glide1Meter','BossKill','FireWeapon','KilledMovingEnemy','DestroyedStaticHazard','PlayGame'].includes(type))save.totals[type]=(save.totals[type]||0)+amount;
 for(const m of activeMissions()){if(save.completed.includes(m.id)||pendingMission.includes(m.id)||!missionEligible(m,type,sub))continue;const key=String(m.id);let inc=amount;if(type==='Died')inc=m.target;save.missionProgress[key]=(save.missionProgress[key]||0)+inc;if(save.missionProgress[key]>=m.target){pendingMission.push(m.id);save.completed.push(m.id);const paid=payMission(save,m);sfx('complete');toast(`Mission complete!\n${m.text}\n+${fmt(paid)} coins`);persist();}}
}
const ERASER_SOUNDS={eraserRub:['S_0066_EraserRub.wav',.42],eraserSwipe:['S_0067_EraserSwipe.wav',.75],eraserWarn:['S_0068_EraserWarn.wav',.7],pit:['S_0069_PitBounce.wav',.7]};
const ERASER_SOUND_URLS=Object.values(ERASER_SOUNDS).map(([f])=>'assets/Sounds/Sfx/'+f);
function eraserSound(type){if(save.settings.sound){const [f,v]=ERASER_SOUNDS[type];soundPlayer.play('assets/Sounds/Sfx/'+f,save.settings.volume*v,{rate:.95+Math.random()*.1});}}
// Each trick is explained the first time it appears, then never again this visit.
const eraserTips={gap:'Jump the gaps!',low:'Low swipe: JUMP!',high:'High swipe: stay DOWN!'};
function eraserTip(kind){const tip=eraserTips[kind];if(tip){delete eraserTips[kind];toast(tip);}}
let barrelTipShown=false;
function advanceMissions(){for(let i=0;i<3;i++){while(save.missionClaimed?.includes(save.missionIndex[i])&&save.missionIndex[i]<(i+1)*40)save.missionIndex[i]++;if(save.missionIndex[i]>=(i+1)*40)save.missionIndex[i]=-1;}}
function loadDeathArt(){ensureDeathArt(selectedSkin,[bossSkin,nextBossSkin]).catch(e=>console.error('Death art unavailable:',e));soundPlayer.preload(DEATH_SOUNDS);}
function startBossTest(){loadDeathArt();resetInput();tutorial=false;pendingMission=[];activeRunPowerups=[];world=new World({weapon:save.selected,onEvent:event,patterns:normalData.patterns});const kind=new URLSearchParams(location.search).get('bossKind');world.boss=createBoss(0,BOSS_KINDS.includes(kind)?kind:world.nextBossKind());chooseBossSkin().then(()=>{bossSkin=nextBossSkin;});soundPlayer.preload(BOOMERANG_SOUNDS);Object.assign(world.boss,{x:720,y:412,phase:'fight',vulnerable:true,shoot:.5});state='playing';ended=false;attachHud();muteForPause=false;setMusic('M_0003_Boss.wav');tipTime=0;toast('Boss test: jump to hit him.');}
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
  if(id.startsWith('head')&&getGameMode(activeGameMode).metric==='bosses')continue; // metres mean nothing there, so none are spent
  if((save.stock[id]||0)>0&&map[id]){
   Object.assign(effects,map[id]);save.stock[id]--;consumed.push(id);
  }
 }
 effects.longShield=!!save.permanent.longShield;
 effects.fullHealth=!!save.permanent.fullHealth;
 // Inventory is displayed AFTER consumption so a last charge reads "0 left".
 activeRunPowerups=isTutorial?[]:runPowerupBadges(consumed,ITEMS,save.stock,save.permanent);
 if(save.selected===BOOMERANG.id)loadBoomerangArt();if(save.selected===PENCIL.id)loadPencilArt();if(isDeskTool(save.selected))loadDeskArt(save.selected);if(save.selected===7)soundPlayer.preload(HEAT_SOUNDS);
 world=new World({weapon:save.selected,onEvent:event,effects,patterns:normalData.patterns,
  tutorial:isTutorial,mode:isTutorial?CLASSIC_MODE:activeGameMode});
 emberTrail.reset(world);state='playing';ended=false;
 loadDeathArt();soundPlayer.preload(AIR_SOUND_URLS);
 if(!isTutorial){chooseBossSkin();if(world.course){ensureEraserArt().catch(e=>console.error(e));soundPlayer.preload(ERASER_SOUND_URLS);}}
 if(!isTutorial)loadModeKit(world.mode);
 if(!isTutorial){save.runs++;world.event('PlayGame');}
 persist();attachHud();muteForPause=false;setMusic('M_0002_InGame.wav');tipTime=0;
 const run=world,modeTip=MODE_TIPS[world.mode.rule],tips=[];
 if(modeTip&&!modeTips.has(world.mode.rule)){modeTips.add(world.mode.rule);tips.push(modeTip);}
 if(TOOL_TIPS.first[world.weapon.id]&&!toolTips.has(world.weapon.id)){toolTips.add(world.weapon.id);tips.push(TOOL_TIPS.first[world.weapon.id]);}
 tips.forEach((tip,i)=>i?setTimeout(()=>{if(world===run&&!run.dead)toast(tip);},2900*i):toast(tip));
}
const toolTips=new Set();
function finishRun(abandon=false){if(!world||ended)return;ended=true;if(BOSS_TEST){if(!abandon)gameOver();return;}if(tutorial){if(!abandon)gameOver();return;}save.coins+=world.coins;
 const record=modeScoreRecord(runScore(world),world.coins,world.kills,world.weapon.id);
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
  state='over';resetInput();gameOverView={page:'result',newBest:false,fresh:true};
  const best=world.mode.id===CLASSIC_MODE?save.best:save.modeRecords?.[world.mode.id]?.best??0;
  if(!tutorial){advanceMissions();gameOverView.cheers=takeCheers(save,missions);if(gameOverView.cheers.length)gameOverView.page='cheer';persist();}
  gameOverView.best=Math.floor(best);gameOverView.newBest=!tutorial&&runScore(world)>=1&&Math.floor(runScore(world))>=Math.floor(best);
  gameOverControls();
 }
function gameOverControls(){
 ui.innerHTML='';soundPlayer.preload(UI_SOUND_URLS);
 const page=name=>{gameOverView.page=name;uiSound('page');gameOverControls();};
 const go=fn=>()=>{uiSound('scribble');fn();};
 if(gameOverView.page==='cheer'){
  const [now,later]=[gameOverView.cheers.slice(0,3),gameOverView.cheers.slice(3)];
  cheer(now,()=>{gameOverView.cheers=later;if(!later.length)gameOverView.page='result';gameOverControls();},gameOverView.cheers);
  return;
 }
 if(gameOverView.page==='missions'){
  missionRecap({ui,rows:missionDisplayRows(missions,save),next:()=>page('result'),
   tally:pendingMission.length?`${pendingMission.length} completed this run · ${save.completed.length}/${missions.length} overall`:`${save.completed.length}/${missions.length} missions completed`});
  return;
 }
 const fresh=gameOverView.fresh;gameOverView.fresh=false;
 if(fresh)uiSound('page');
 gameOverScreen({ui,fresh,play:uiSound,
  stats:{total:Math.floor(save.coins),coins:Math.floor(world.coins),distance:Math.floor(runScore(world)),label:world.mode.metric==='bosses'?'BOSSES':'DISTANCE',unit:world.mode.metric==='bosses'?'':'m',kills:world.kills,best:gameOverView.best,newBest:gameOverView.newBest,mode:world.mode.name},
  actions:{menu:go(menu),retry:go(()=>startRun()),shop:go(()=>shop('over')),weapons:go(()=>playSelect()),missions:()=>page('missions'),share:go(async()=>{
   const message=world.mode.metric==='bosses'?`I beat ${scoreText(world.mode.id,runScore(world))} in a row in Sketchman!`:`I ran ${fmt(world.distance)}m in Sketchman!`;
   try{if(navigator.share)await navigator.share({title:'Sketchman',text:message,url:location.href});
    else{await navigator.clipboard.writeText(`${message} ${location.href}`);toast('Score and link copied.');}}
   catch{toast(message);}
  })}
 });
}
function renderGameOver(){renderWorld();ctx.fillStyle='#10233a80';ctx.fillRect(0,0,WIDTH,HEIGHT);}
function pause(){
 if(state!=='playing')return;state='paused';resetInput();muteForPause=true;updateMusic();soundPlayer.preload(UI_SOUND_URLS);uiSound('page');
 pauseScreen({ui,distance:scoreText(world.mode.id,runScore(world)),coins:world.coins,play:uiSound,actions:{resume,shop:()=>shop('paused'),
  controls:()=>controlsScreen(()=>{state='playing';attachHud();pause();}),
  restart:()=>{finishRun(true);startRun();},menu:()=>{finishRun(true);menu();}}});
}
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
  onWeapon:id=>{if(id===BOOMERANG.id)loadBoomerangArt();if(id===PENCIL.id)loadPencilArt();if(isDeskTool(id))loadDeskArt(id);if(!buyWeapon(save,id)){toast(`You need ${fmt(WEAPONS[id].cost-save.coins)} more coins.`);return false;}persist();return true;},
  onBuy:item=>{if(save.coins<item.cost){toast(`You need ${fmt(item.cost-save.coins)} more coins.`);return false;}save.coins-=item.cost;if(item.permanent)save.permanent[item.id]=true;else{save.stock[item.id]=(save.stock[item.id]||0)+item.qty;if(!save.equipped.includes(item.id))equip(item.id);}persist();return true;},
  onEquip:item=>{if(!save.stock[item.id]){toast('Buy a pack to use this powerup.');return false;}if(save.equipped.includes(item.id))save.equipped=save.equipped.filter(x=>x!==item.id);else equip(item.id);persist();return true;}
 });
}
function equip(id){const group=id.startsWith('head')?'head':id.toLowerCase().includes('armor')?'armor':id.toLowerCase().includes('power')?'power':null;if(group)save.equipped=save.equipped.filter(x=>!(group==='head'?x.startsWith('head'):group==='armor'?x.toLowerCase().includes('armor'):x.toLowerCase().includes('power')));save.equipped.push(id);}
 // The purse starts short by whatever is still waiting to fly into it.
 function cheer(list,done,waiting){
  missionCheer({ui,missions:list,play:uiSound,done,balance:Math.floor(save.coins)-waiting.slice(list.length).reduce((sum,m)=>sum+m.reward,0),
   nextFor:m=>missions[save.missionIndex[m.group]]||null});
 }
 function missionScreen(waiting){
  state='missions';resetInput();advanceMissions();pageBackdrop();
  const list=Array.isArray(waiting)?waiting:takeCheers(save,missions);persist();
  if(list.length){cheer(list.slice(0,3),()=>missionScreen(list.slice(3)),list);return;}
  uiSound('page');
  const backToWeapons=()=>playSelect(SELECTION_ORDER[selectionIndex]);
  missionsScreen({ui,rows:missionDisplayRows(missions,save),balance:Math.floor(save.coins),done:save.missionClaimed?.length||0,total:missions.length,
   play:uiSound,back:backToWeapons});
 }
 function scores(initialMode=CLASSIC_MODE){
  state='scores';resetInput();pageBackdrop();uiSound('page');
  scoresScreen({ui,modes:GAME_MODES,initialMode,boardFor:id=>scoreboardForMode(save,id),missionsDone:save.completed.length,
   weaponName:id=>WEAPONS[id]?.name||'Pistol',play:uiSound,back:menu,chooseMode:gameModesScreen});
 }
function letterImage(label){const source=menuLettering(label),c=document.createElement('canvas');c.className='menu-lettering';c.width=source.width;c.height=source.height;c.getContext('2d').drawImage(source,0,0);c.setAttribute('aria-hidden','true');return c;}
function artButton(label,fn,cls=''){const b=button('',fn,'menu-art-button '+cls);b.setAttribute('aria-label',label);b.append(letterImage(label));return b;}
function updateControlHint(){const c=save.settings.controls;$('#hint').textContent=`${keyLabel(c.jump)} jump · ${keyLabel(c.fire)} fire · ${keyLabel(c.pause)} / Esc pause`;canvas.setAttribute('aria-label',`Sketchman game, use ${keyLabel(c.jump)} to jump and ${keyLabel(c.fire)} to fire`);}
function controlsScreen(back=controlsReturn){
 controlsReturn=back;state='controls';captureControl=null;resetInput();pageBackdrop();
 const c=save.settings.controls;
 controlsPage({ui,keys:{jump:keyLabel(c.jump),fire:keyLabel(c.fire),pause:keyLabel(c.pause)},play:uiSound,
  back:()=>{captureControl=null;back();},rebind:action=>{captureControl=action;},
  reset:()=>{save.settings.controls={...DEFAULT_CONTROLS};persist();updateControlHint();controlsScreen(back);}});
}
function settings(){
 state='settings';resetInput();pageBackdrop();
 optionsScreen({ui,settings:save.settings,play:uiSound,back:menu,controls:()=>controlsScreen(settings),about,exportSave,importSave,reset:()=>resetProgressScreen(),
  change:(id,value)=>{save.settings[id]=value;persist();if(id==='music'||id==='volume')updateMusic();}});
}
function exportSave(){const blob=new Blob([JSON.stringify(save,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='sketchman-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function importSave(){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const raw=JSON.parse(await input.files[0].text());if(raw.version!==1||!Array.isArray(raw.unlocked))throw Error();save=normalizeSave(raw);persist();updateControlHint();settings();toast('Progress imported.');}catch{toast('That is not a valid Sketchman save file.');}};input.click();}
function about(){
 state='about';resetInput();pageBackdrop();
 aboutScreen({ui,play:uiSound,back:settings,icons:frame=>ICON(frame),jumpKey:keyLabel(save.settings.controls.jump),fireKey:keyLabel(save.settings.controls.fire)});
}
window.addEventListener('keydown',e=>{const k=e.code;
 if(state==='controls'&&captureControl){e.preventDefault();if(e.repeat)return;if(k==='Escape'){captureControl=null;controlsScreen(controlsReturn);return;}const next=bindControl(save.settings.controls,captureControl,k);if(next){save.settings.controls=next;captureControl=null;persist();updateControlHint();sfx('click');controlsScreen(controlsReturn);}return;}
 if(e.repeat){if(state==='playing'&&Object.values(save.settings.controls).includes(k))e.preventDefault();return;}if(k==='Escape'||k===save.settings.controls.pause){if(k==='Escape'&&['game-modes','settings','skins','scores'].includes(state)){e.preventDefault();menu();}else if(k==='Escape'&&state==='missions'){e.preventDefault();playSelect(SELECTION_ORDER[selectionIndex]);}else if(k==='Escape'&&['about','reset'].includes(state)){e.preventDefault();settings();}else if(state==='playing'){e.preventDefault();pause();}else if(state==='paused'){e.preventDefault();resume();}return;}
 if(state==='game-modes'){
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){e.preventDefault();browseMode(k==='ArrowLeft'||k==='KeyA'?-1:1);return;}
  if(k==='Enter'&&!e.target.closest?.('button')){e.preventDefault();confirmGameMode();return;}
  if(k==='Escape'){e.preventDefault();menu();return;}
  return;
 }if(state==='select'&&(k==='KeyA'||k==='KeyD')){e.preventDefault();if(!e.target.closest?.('.weapon-selection'))document.querySelector('.weapon-selection')?.dispatchEvent(new KeyboardEvent('keydown',{key:k==='KeyA'?'a':'d',bubbles:false}));return;}if(state!=='playing')return;const c=save.settings.controls;if(k!==c.jump&&k!==c.fire)return;e.preventDefault();if(skipDeath())return;keys.add(k);if(k===c.jump)world.jump();if(k===c.fire&&world.cooldown<=0)world.shoot();syncInput();});window.addEventListener('keyup',e=>{keys.delete(e.code);syncInput();});window.addEventListener('blur',()=>{if(state==='playing')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause();});window.addEventListener('contextmenu',e=>{if(e.target.closest('#frame'))e.preventDefault();});if(matchMedia('(pointer: coarse)').matches)$('#hint').textContent='Touch controls · landscape recommended';// The Fullscreen API usually requires a user gesture. Try on launch and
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
 if(state==='playing'&&world){simulationRemainder+=dt;while(simulationRemainder>=1/60-1e-9&&state==='playing'){world.update(1/60);emberTrail.step(world,selectedSkin==='obsidian_ember',1/60,PLAYER_X);tipTime+=1/60;simulationRemainder-=1/60;if(world.dead&&world.deathTime>(world.death?.length??1.25))finishRun();}}else simulationRemainder=0;
 if(!world||!['playing','paused','over'].includes(state))blow(anim);
 if(world&&state==='over')renderGameOver();else if(world&&['playing','paused'].includes(state))renderWorld();else if(state==='menu')renderMenu();else if(state==='select'){selectionMotion.advance(dt);renderWeaponSelection();}else if(state==='game-modes'){modeCarousel.motion.advance(dt);updateModeCarousel();renderModeSelection();}else if(state==='skins')skinsView?.tick(anim);requestAnimationFrame(frame);
}
const json=url=>fetch(url).then(r=>{if(!r.ok)throw new Error('Unable to load '+url);return r.json();});
// What a run and its pickers draw. It arrives while the notebook opens.
function loadPlayArt(){
 const extra=(name,url)=>loadImage(url).then(im=>{assets[name]=im;}).catch(()=>{});
 return playArt??=Promise.all([
  loadPack('play',assets,{gentle:true}),loadPack('scenes1',assets,{gentle:true}),
  extra('gamePaper','assets/Graphics/LOC_Locations/SCN_Background.jpg'),
  ...[...new Set([...EFFECT_TEXTURES,'ParExpStar_01','ParCoin01'])].map(n=>extra(n,`assets/Graphics/Particles/${n}.png`)),
  ...Object.entries({...MODE_TITLES,card:MODE_CARD}).map(([id,url])=>extra(MODE_TITLE_PREFIX+id,url+'?v=modes-01'))
 ]).then(()=>{playDrawn=true;}).catch(e=>{playArt=null;throw e;});
}
// Only someone quicker than the download ever waits here.
function whenDrawn(open){
 return async()=>{
  if(playDrawn)return open();
  const note=()=>{if(state==='menu')toast('Sharpening the pencils…');};note();const waiting=setInterval(note,2000);
  try{await loadPlayArt();if(state==='menu')open();}catch(e){console.error(e);toast('Could not load. Check your connection and tap again.');}
  finally{clearInterval(waiting);}
 };
}
async function loadTheRest(){
 const quietly=p=>p.catch(e=>console.error('Background art:',e));
 warmMenuMusic();await quietly(loadPlayArt());
 await quietly(preloadUiImages(UI_IMAGE_URLS).then(images=>{uiImages=images;}));
 await quietly(loadWeaponPoses(selectedSkin));
 await quietly(loadPack('scenes2',assets,{gentle:true}));
 await quietly(preloadSkinThumbnails());
 for(const id of MENU_PORTRAIT_IDS)if(!menuPortraitImages.has(id))await quietly(loadMenuPortrait(id).then(im=>{menuPortraitImages.set(id,im);}));
 soundPlayer.preload([BOSS_SHOT_SOUND,BOSS_COCK_SOUND]);await prepareLettering();
}
async function boot(){try{
 fullscreenCheckDuringLoading();
 let intro=null,done=0,total=0;
 const progress=()=>{$('#progress').value=done/total*100;intro?.setProgress(done/total);};
 const need=(weight,task)=>{total+=weight;return task.then(value=>{done+=weight;progress();return value;});};
 $('#loadStatus').textContent='Loading artwork and menu textures';
 const introReady=need(3,loadIntroArt()).then(images=>{intro=createNotebookIntro({canvas:$('#game'),images,kit:introKit});intro.wait();$('#loading').classList.add('on-desk');progress();}).catch(e=>console.error('Intro art unavailable:',e));
 // Everything the notebook and the main menu need, all at once.
 const skinReady=need(4,ensureSkinAtlas(selectedSkin).catch(error=>{console.error('Saved skin art unavailable:',error);selectedSkin=DEFAULT_SKIN;}));
 const portraitReady=need(1,loadMenuPortrait(selectedSkin).then(im=>{if(im)menuPortraitImages.set(selectedSkin,im);}).catch(e=>console.error('Menu portrait unavailable:',e)));
 const [spriteData,missionData,patternData,menuFont]=await Promise.all([need(1,json('assets/sprites.json?v=desk-01')),need(1,json('assets/missions.json')),need(1,json('assets/normal-patterns.json')),need(1,loadImage('assets/Graphics/Fonts/S1_Dialogs22_1.png')),need(6,loadPack('menu',assets)),skinReady,portraitReady]);
 sprites=spriteData;missions=missionData;if(payOwed(save,missions))persist();normalData=patternData;
 soundPlayer.preload(INTRO_SOUNDS);
 releaseInactiveAtlases(selectedSkin);prepareCoinArtwork();setMenuFont(menuFont);prepareMenus();updateControlHint();
 $('#progress').value=100;$('#loadStatus').textContent='Ready';await introReady;fullscreenCheckDuringLoading();
 loadTheRest();
 if(intro)await openNotebook(intro);$('#loading').remove();menu();last=performance.now();requestAnimationFrame(frame);
}catch(e){$('#loading').classList.remove('on-desk');$('#loadStatus').textContent='Could not load the game. Reload to try again.';console.error(e);}}
// Read-only diagnostic surface for verifying the running game.
window.sketchman={get state(){return state;},get world(){return world;},get save(){return JSON.parse(JSON.stringify(save));}};
boot();

