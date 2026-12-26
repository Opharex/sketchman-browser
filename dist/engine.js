import {normalizeControls,DEFAULT_CONTROLS} from './controls.js';
import {PowerupDirector} from './powerups.js';
import {burstLayout,advanceBurst} from './coin-burst.js?v=apk-01';
import {coinTierFromRoll,coinPayout,COIN_VALUES,COIN_BOOST_DURATION} from './coin-system.js';
import {createBoss,advanceBoss,bossTarget,bossSlot,bossBoomerangAt,bossThreat,canHold,SMG,BOSS_KINDS} from './boss.js?v=health-01';
import {EraserCourse,GROUND_SPEED,SWIPE_DAMAGE,PIT_DAMAGE,PIT_DEPTH,LEDGE,MERCY} from './eraser-course.js?v=boss-02';
import {emitDestruction,advanceDestruction,destructionGroup} from './destruction.js';
import {configureJet,advanceJet,jetCanFire} from './jet-motion.js';
import {BOOMERANG,boomerangAt} from './boomerang-flight.js';
import {PENCIL,HEAT,swingBox,orbitAt,flightTime,huntAt,airRing,ringHits} from './pencil-swing.js?v=launch-01';
import {Death,causeOf} from './death.js?v=modes-01';
import {inReach,catchCoin,pullCoin} from './coin-magnet.js?v=death-01';
import {DeskTools,isDeskTool} from './desk-tools.js?v=modes-01';
import {launchClones,moveClone,cloneTouches} from './shadow-clone.js?v=clone-01';
import {NormalRunDirector} from './normal-run.js?v=modes-01';
import {CLASSIC_MODE,getGameMode,substituteHazard} from './game-modes.js?v=modes-01';
import {createRules} from './mode-rules.js?v=modes-01';
// Pure, frame-rate independent simulation shared by the browser and Node tests.
export const WIDTH=960, HEIGHT=640, FLOOR=492, PLAYER_X=150;
// Segment versus expanded AABB, so fast projectiles cannot tunnel through the player.
// The player bounds are anchored to the same feet position used by entity collisions.
export function segmentHitsBox(x0,y0,x1,y1,left,top,right,bottom){
 let enter=0,exit=1;
 for(const [origin,delta,min,max] of [[x0,x1-x0,left,right],[y0,y1-y0,top,bottom]]){
  if(Math.abs(delta)<1e-9){if(origin<min||origin>max)return false;continue;}
  let a=(min-origin)/delta,b=(max-origin)/delta;
  if(a>b)[a,b]=[b,a];
  enter=Math.max(enter,a);exit=Math.min(exit,b);
  if(enter>exit)return false;
 }
 return true;
}

export const WEAPONS=[
 {id:0,name:'Pistol',cost:0,rate:.60,damage:40,speed:1200,skin:'Gun',icon:'STR_ICO_WeaponA_01',title:'PLS_PistolTitle_01',desc:'A standard 9mm. Can take out weaker foes.'},
 {id:1,name:'Shotgun',cost:15000,rate:.80,damage:55,speed:1200,skin:'Shotgun',icon:'STR_ICO_WeaponB_01',title:'PLS_ShotgunTitle_01',desc:'Three pellets. Take out more than one enemy at a time.'},
 {id:2,name:'SMG',cost:10000,rate:.25,damage:35,speed:1800,skin:'Uzzi',icon:'STR_ICO_WeaponC_01',title:'PLS_SMGTitle_01',desc:'Super fast fire rate. Keep the pressure on.'},
 {id:3,name:'RPG',cost:50000,rate:.8,damage:400,speed:1400,skin:'RPG',icon:'STR_ICO_WeaponD_01',title:'PLS_RpgTitle_01',desc:'Heavy rockets with explosive splash damage.'},
 {id:4,name:'Bow',cost:25000,rate:1,damage:250,speed:1400,skin:'Bow',icon:'STR_ICO_WeaponE_01',title:'PLS_GrenadeTitle_01',desc:'Explosive arrows. Robin Hood style!'},
 {id:5,name:'Semi-Auto',cost:5000,rate:.4,damage:40,speed:1200,skin:'Gun',icon:'STR_ICO_WeaponA_01',title:'PLS_SemiAutoTitle_01',desc:'The trusty pistol with a superior fire rate.'},
 {id:6,name:'Homing Missiles',cost:75000,rate:1,damage:400,speed:1000,skin:'RPG',icon:'STR_ICO_WeaponD_01',title:'PLS_HomingTitle_01',desc:'Guided missiles hunt down the nearest threat.'},
 {id:7,name:'Shockwaves',cost:35000,rate:.9,damage:200,speed:1500,skin:'Shotgun',icon:'STR_ICO_WeaponB_01',title:'PLS_ShockwaveTitle_01',desc:'A sonic blast that hits every foe on screen.'},
 {id:8,name:'Super Sketchman',cost:60000,rate:1.2,damage:200,speed:1500,skin:'Super',icon:'STR_ICO_WeaponI_01',title:'PLS_SuperTitle_01',desc:'Drag to fly. Fire powerful energy beams.'},
 {id:9,name:'Shadow Clone',cost:70000,rate:.9,damage:50,speed:1500,skin:'Clone',icon:'STR_ICO_WeaponJ_01',title:'PLS_CloneTitle_01',desc:'Three clones rush ahead. Two of them hunt down your foes.'},
 // Not from the APK: an original addition, priced between the Shotgun and the Bow.
 {id:10,name:'Boomerang',cost:20000,rate:.8,damage:100,speed:1800,skin:'Boomerang',icon:'STR_ICO_WeaponK_01',title:'PLS_BoomerangTitle_01',desc:'Hits on the way out and again on the way back.'},
 {id:11,name:'Giant Pencil',cost:45000,rate:PENCIL.rate,damage:200,speed:0,skin:'Pencil',icon:'STR_ICO_WeaponL_01',title:'PLS_PencilTitle_01',desc:'Whack things into outlines that hunt down the next target.'},
 {id:12,name:'Stapler',cost:30000,rate:.56,damage:150,speed:0,skin:'Desk',icon:'STR_ICO_WeaponM_01',title:'PLS_StaplerTitle_01',desc:'Tap to staple on cover. Hold, then let go to launch it.'},
 {id:13,name:'Steel Ruler',cost:55000,rate:.36,damage:200,speed:0,skin:'Desk',icon:'STR_ICO_WeaponN_01',title:'PLS_RulerTitle_01',desc:'Hold to bend it. Let go to twang things across the page.'},
 {id:14,name:'Rubber Band Glove',cost:40000,rate:.36,damage:120,speed:0,skin:'Desk',icon:'STR_ICO_WeaponO_01',title:'PLS_GloveTitle_01',desc:'Land two punches and the third is a giant fist.'}
];
// Muzzle offsets from the APK player centre, indexed by weapon ID.
export const MUZZLE=[[35,-29],[35,-10],[35,-15],[40,-30],[20,-34],[35,-29],[40,-30],[35,-10],[35,-10],[35,-10],BOOMERANG.release,[35,-29],[35,-29],[35,-29],[35,-29]];
// Mission shot counts per trigger pull, as in the APK (Super and clones count none).
const SHOT_COUNT=[1,3,1,1,1,1,1,1,0,0,1,1,1,1,1];
export const SCENES=['Field','City','Sea','Tropical','Desert','West','Wall','Canyon','Ice','Hills'];
export const HAZARDS=[
 {id:0,sprite:'HAZ_Crate_01',w:82,h:88,ox:-5,hp:50,damage:100/3},
 {id:1,sprite:'HAZ_Barrel_01',w:70,h:96,ox:-3,hp:130,damage:200/3},
 {id:2,sprite:'HAZ_FlatSpikes_01',w:78,h:56,hp:400,damage:1000},
 {id:3,sprite:'HAZ_Mine_01',w:56,h:48,hp:10,damage:1000},
 {id:4,sprite:'HAZ_Saw_01',w:78,h:78,hp:200,damage:1000,air:true},
 {id:5,sprite:'HAZ_AirMine_01',w:76,h:76,ox:3,hp:100,damage:1000,air:true},
 {id:6,sprite:'HAZ_Junk_01',w:102,h:82,ox:-5,hp:100,damage:250/3},
 {id:7,sprite:'HAZ_Ray_01',w:38,h:110,ox:-3,hp:60,damage:1000},
 {id:8,sprite:'HAZ_FloatingSpikes_01',w:34,h:84,ox:-10,hp:400,damage:1000,air:true},
 {id:9,sprite:'HAZ_FlatSpikesReverse_01',w:76,h:48,hp:400,damage:1000,air:true}
];
// The APK's player has 30 health; this port counts 100, so its damage values are scaled.
export const BULLET_DAMAGE=100*5/30,KNIFE_DAMAGE=100*20/30,JET_DAMAGE=100*25/30;
// Player boxes from dragon.the, centred 64 px above the feet.
export function playerBox(w){
 const [width,height]=w.weapon.id===8?[96,48]:w.grounded?[64,110]:w.poseTimer>0?[64,96]:w.gliding?[96,48]:w.jumps>=2||w.rollAfterShot?[60,54]:[64,96];
 return {left:PLAYER_X-width/2,right:PLAYER_X+width/2,top:w.y-64-height/2,bottom:w.y-64+height/2};
}
// An entity's collision box. Obstacles carry the APK's sideways offset.
export function entityBox(e){const x=e.x+(e.ox||0);return {left:x-e.w/2,right:x+e.w/2,top:e.y-e.h,bottom:e.y};}
export function freshSave(){return {version:1,coins:0,best:0,selected:0,unlocked:[0],scores:[],modeRecords:{},stock:{},permanent:{},equipped:[],missionIndex:[0,40,80],missionProgress:{},completed:[],totals:{},settings:{music:true,sound:true,volume:.45,shake:true,controls:{...DEFAULT_CONTROLS}},runs:0};}
export function normalizeSave(input){const d=freshSave(); if(!input||input.version!==1)return d; const s={...d,...input};s.coins=Math.max(0,Number(s.coins)||0);s.unlocked=[...new Set([0,...(Array.isArray(s.unlocked)?s.unlocked:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<WEAPONS.length)])];if(!s.unlocked.includes(s.selected))s.selected=0;s.settings={...d.settings,...s.settings};s.settings.controls=normalizeControls(s.settings.controls);s.settings.volume=Math.max(0,Math.min(1,Number(s.settings.volume)||0));s.best=Math.max(0,Number(s.best)||0);s.runs=Math.max(0,Number(s.runs)||0);for(const key of ['stock','permanent','totals','missionProgress'])if(!s[key]||typeof s[key]!=='object')s[key]={};s.scores=Array.isArray(s.scores)?s.scores.slice(0,10):[];if(!s.modeRecords||typeof s.modeRecords!=='object'||Array.isArray(s.modeRecords))s.modeRecords={};s.equipped=Array.isArray(s.equipped)?s.equipped:[];s.completed=Array.isArray(s.completed)?s.completed:[];s.missionIndex=Array.isArray(s.missionIndex)&&s.missionIndex.length===3?s.missionIndex:d.missionIndex;return s;}
export function buyWeapon(save,id){const w=WEAPONS[id];if(!w)return false;if(save.unlocked.includes(id)){save.selected=id;return true;}if(save.coins<w.cost)return false;save.coins-=w.cost;save.unlocked.push(id);save.selected=id;return true;}
export class World{
 constructor({weapon=0,seed=Date.now(),onEvent=()=>{},effects={},patterns=null,tutorial=false,mode=CLASSIC_MODE}={}){this.mode=tutorial?getGameMode(CLASSIC_MODE):getGameMode(mode);this.seed=seed>>>0;this.coinSeed=(this.seed^0x9e3779b9)>>>0;this.bonusSeed=(this.seed^0x85ebca6b)>>>0;this.bonusPowerupReadyAt=35;this.coinBoostTimer=0;this.floor=FLOOR;this.actionTime=0;this.poseTimer=0;this.rollAfterShot=false;this.impulse=0;this.fallAccel=0;this.physicsRemainder=0;this.deathSlide=0;this.deathVelocity=900;this.backgroundScroll=0;this.foregroundScroll=0;this.bossDeath=null;this.director=patterns&&!tutorial?new NormalRunDirector(patterns,()=>this.rand()):null;this.tutorial=tutorial;this.bossClock=0;this.onEvent=onEvent;this.weapon=WEAPONS[weapon]||WEAPONS[0];this.effects=effects;this.t=0;this.distance=effects.headstart||0;this.scroll=0;this.speed=290;this.hp=100;this.coins=0;this.kills=0;this.shots=0;this.y=FLOOR;this.vy=0;this.jumps=0;this.gliding=false;this.grounded=true;this.jumpHeld=false;this.airShot=false;this.triggerOff=false;this.trigger=false;this.cooldown=0;this.invincible=0;this.flash=0;this.dead=false;this.deathTime=0;this.entities=[];this.bullets=[];this.enemyBullets=[];this.particles=[];this.tutorialStep=0;this.spawnTimer=2.3;this.coinTimer=.8;this.powerups=new PowerupDirector();this.nextBoss=Math.floor(this.distance/750)*750+750;this.boss=null;this.bossCount=0;this.counts={};this.near={};this.gap=null;this.shake=0;this.reviveUsed=false;this.glideDistance=0;this.lastMeter=Math.floor(this.distance);this.throwState='held';this.throwTime=0;this.caught=false;this.throwQueued=false;this.throwFrom=null;this.bossSeed=(this.seed^0x51ed270b)>>>0;this.lastBossKind=null;this.fallen=false;this.popped=false;
  this.swing=null;this.swings=0;this.echoes=[];this.bursts=[];this.barrelTimer=PENCIL.barrelFirst;this.heat=0;this.recharge=0;this.pickups=[];this.death=null;this.echoCharge=0;this.fireTime=0;this.swingQueued=0;this.fireWas=false;this.tools=isDeskTool(this.weapon.id)?new DeskTools(this,this.weapon.id):null;
  this.course=this.mode.eraser&&this.director?new EraserCourse(()=>this.courseRandom()):null;this.courseSeed=(this.seed^0x2545f491)>>>0;
  this.rules=this.mode.rule&&this.director?createRules(this.mode.rule,this,HAZARDS,WEAPONS):null;}
 rand(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296;}
 coinRandom(){this.coinSeed=(Math.imul(1664525,this.coinSeed)+1013904223)>>>0;return this.coinSeed/4294967296;}
 bonusRandom(){this.bonusSeed=(Math.imul(1664525,this.bonusSeed)+1013904223)>>>0;return this.bonusSeed/4294967296;}
 bossRandom(){this.bossSeed=(Math.imul(1664525,this.bossSeed)+1013904223)>>>0;return this.bossSeed/4294967296;}
 courseRandom(){this.courseSeed=(Math.imul(1664525,this.courseSeed)+1013904223)>>>0;return this.courseSeed/4294967296;}
 // A different weapon from last time; its own random stream keeps the recovered runs intact.
 nextBossKind(){const kinds=BOSS_KINDS.filter(k=>k!==this.lastBossKind);return this.lastBossKind=kinds[Math.floor(this.bossRandom()*kinds.length)];}
 event(type,amount=1,sub=0){this.counts[type]=(this.counts[type]||0)+amount;this.onEvent(type,amount,sub);}
 // The APK's rules for the air (dragon.the), kept by its own guns: one shot off the ground and there is no
 // more jumping or gliding until he lands, and touching jump lets go of a held trigger until he lands or
 // fire is pressed again. Super Sketchman flies. The boomerang and the melee weapons are not from the APK
 // and are built around swinging, holding and catching in mid-air, so they keep their freedom.
 get apkGun(){return this.weapon.id<BOOMERANG.id&&this.weapon.id!==8;}
 get fireHeld(){return this.trigger;}
 set fireHeld(held){if(held&&!this.trigger)this.triggerOff=false;this.trigger=held;}
 get firing(){return this.trigger&&!(this.triggerOff&&this.apkGun);}
 steer(y){if(this.weapon.id===8&&!this.dead)this.steerY=Math.max(110,Math.min(428,y));}
 stopSteer(){if(this.steerY!=null)this.steerY=this.y-64;}
 jump(){if(this.dead||(this.fallen&&!this.popped))return;if(this.weapon.id===8){this.steerY=null;this.vy=-400;this.jumpHeld=true;return;}if(this.trigger)this.triggerOff=true;if(this.airShot&&this.apkGun&&!this.grounded)return;this.actionTime=0;this.rollAfterShot=false;if(this.jumps<2){this.impulse=18.5;this.vy=-780;this.grounded=false;this.jumps++;this.gliding=false;this.event('jump',1,this.jumps);}else{this.gliding=true;this.jumpHeld=true;this.event('glide');}}
 releaseJump(){if(this.gliding){this.rollAfterShot=true;this.actionTime=0;if(!this.dead&&!this.grounded)this.event('glideEnd');}if(this.jumpHeld&&this.trigger)this.triggerOff=!this.grounded;this.jumpHeld=false;this.gliding=false;}
 particle(x,y,color='#a23a37',n=12){for(let i=0;i<n;i++)this.particles.push({x,y,vx:(this.rand()-.5)*300,vy:-this.rand()*260,life:.4+this.rand()*.4,max:.8,color,angle:this.rand()*6.28,spin:(this.rand()-.5)*12,texture:color==='#eb7a24'?'ParExpStar_01':color==='#124f81'?'ParSmokeParticule':color==='#a61d19'?'ParBlood_01':null,size:2+this.rand()*4});}
 hurt(damage,cause='tumble'){if(this.dead||this.invincible>0)return;this.hp=Math.max(0,this.hp-damage/(this.effects.armor||1));if(this.hp<1e-6)this.hp=0;this.flash=.15;this.shake=9;this.event('hit');if(this.hp<=0){if(this.effects.life&&!this.reviveUsed){this.hp=100;this.invincible=4;this.reviveUsed=true;this.event('revive');}else{this.dead=true;this.tools?.drop();this.echoCharge=0;for(const e of this.entities)if(e.pull&&!e.dead){e.dead=true;this.coins+=coinPayout(e.id,!!this.effects.doubleCoins,this.coinBoostTimer>0);this.event('GotCoin',1,e.id);}this.deathTime=0;this.deathVelocity=this.speed;this.death=new Death({cause,weapon:this.weapon.id,x:PLAYER_X,y:this.y,floor:FLOOR,run:this.t,speed:this.speed,vy:this.vy,grounded:this.grounded,seed:Math.floor(this.t*977)+this.weapon.id*31+7,blood:!!this.effects.blood,over:x=>!!this.course?.over(x),event:(n,k)=>this.onEvent(n,1,k)});this.event('Died',1,Math.floor(this.distance));if(this.effects.blood&&['slice','slash','shot'].includes(cause))emitDestruction(this.particles,'G_EnBlood',PLAYER_X,this.y-74,()=>this.rand());}}}
 spawn(kind,id,x=1020,y){if(kind==='hazard'){const h=HAZARDS[id];const entity={...h,type:kind,x,y:y??(h.air?FLOOR-100-this.rand()*140:FLOOR),maxHp:h.hp,age:0};this.entities.push(substituteHazard(entity,this.mode.id,HAZARDS,{explicitY:y!==undefined,floor:FLOOR}));}else if(kind==='enemy'){const jet=id===1;this.entities.push({type:kind,id,sprite:jet?'ENM_EnemyJet_Idle_01':'ENM_EnemyKnife_Idle_01',w:jet?88:70,h:jet?104:106,hp:50,maxHp:50,damage:jet?JET_DAMAGE:KNIFE_DAMAGE,x,y:y??(jet?FLOOR-90-this.rand()*170:FLOOR),baseY:y,age:0,shotTime:0,attacking:false,dying:false,deathTime:0,shoot:1+this.rand()});}else if(kind==='coin'){const tier=this.tutorial?0:(id===1||id===2?id:coinTierFromRoll(this.coinRandom()));this.entities.push({type:kind,id:tier,value:COIN_VALUES[tier],x,y:y??FLOOR-45,w:26,h:26,age:0});}else this.entities.push({type:kind,id,x,y:y??FLOOR-85,w:44,h:44,age:0});}
 spawnPattern(event,scale){const a=event.args;let e;const before=this.entities.length;
 if(event.type===0){const map=[0,8,2,4,5,1,6,3,7],id=map[a[6]]??0;let cy=a[1]||100+Math.floor(this.rand()*224);this.spawn('hazard',id,a[0]<0?-200:1160,cy+HAZARDS[id].h/2);e=this.entities.at(-1);if(!e.modeBomb&&a[6]===2&&cy<240){e.sprite='HAZ_FlatSpikesReverse_01';const {w,h}=HAZARDS[9];e.y+=(h-e.h)/2;e.w=w;e.h=h;}e.moveSpeed=(a[3]||430)*scale*(a[0]<0?-1:1);e.verticalSpeed=a[2]||0;}
 else if(event.type===13){const cy=a[1]||100+Math.floor(this.rand()*340);this.spawn('coin',0,a[0]||1160,cy+13);e=this.entities.at(-1);e.moveSpeed=(a[3]||430)*scale;}
 else if(event.type===8){this.spawn('enemy',0,a[0]<0?-200:1160,a[1]?a[1]+53:FLOOR);e=this.entities.at(-1);e.moveSpeed=(a[3]||430)*scale;}
 else if(event.type===7||event.type===10){this.spawn('enemy',1,1160,200);e=this.entities.at(-1);configureJet(e,event.type,a,scale,()=>this.rand());}

 if(this.entities.length>before&&e){e.sourcePattern=this.director?.id;this.rules?.added(e);}
 }
 // Weapon behaviour follows dragon.the.a / dragon.That in the 1.0.5 APK.
 // Fell off the page: it costs health, then he springs back with one jump in hand.
 bounceFromPit(){this.event('pit');this.hurt(PIT_DAMAGE,'pit');this.popped=true;this.airShot=false;if(this.dead)return;this.impulse=22;this.fallAccel=0;this.jumps=1;this.gliding=false;this.rollAfterShot=false;this.actionTime=0;this.invincible=Math.max(this.invincible,MERCY);}
 advanceCourse(dt){
  const c=this.course,scale=this.director.scale;if(this.boss){c.lift();return;}
  c.update(dt,scale,{event:n=>this.event(n),
   blocked:()=>this.entities.some(e=>!e.dead&&(e.type==='hazard'||e.type==='enemy')&&e.x>60&&e.x<1250),
   coins:(g,v)=>{const n=g.wide?9:5,rise=g.wide?215:118;for(let i=0;i<n;i++){const u=(i+.5)/n;this.spawn('coin',0,g.x+g.w*(-.06+1.12*u),FLOOR-42-rise*Math.sin(Math.PI*u));this.entities.at(-1).moveSpeed=v;}}});
  const box=c.swipeBox();
  for(const e of this.entities){if(e.dead||e.dying||e.burst)continue;const o=entityBox(e);
   const grounded=e.y>=FLOOR-14&&(e.type==='hazard'||(e.type==='enemy'&&e.id===0));
   const swept=box&&o.right>box.left&&o.left<box.right&&o.bottom>box.top&&o.top<box.bottom;
   if(swept||(grounded&&e.x<840&&e.x>PLAYER_X+20&&c.over(e.x,0))){e.dead=true;this.particle(e.x,e.y-e.h/2,'#f08a9b',e.type==='coin'?3:10);this.event('erased');}}
  if(box&&!this.dead&&this.invincible<=0){const p=playerBox(this);
   if(box.right>p.left&&box.left<p.right&&box.bottom>p.top&&box.top<p.bottom){this.hurt(SWIPE_DAMAGE,'erase');if(!this.dead)this.invincible=Math.max(this.invincible,MERCY);}}
 }
 shoot(){const w=this.weapon;if(this.tools){this.tools.press();return;}if(w.id===PENCIL.id){this.swingQueued=PENCIL.buffer;return;}if(w.id===BOOMERANG.id&&this.throwState!=='held'){const b=this.boomerang();this.throwQueued=!!b&&b.phase==='fly'&&BOOMERANG.out+BOOMERANG.back-b.age<BOOMERANG.buffer;return;}if(this.recharge>0)return;if(this.rules&&!this.rules.spend(w.id)){this.cooldown=.12;return;}const soaring=this.gliding&&!this.grounded;if(!this.grounded)this.airShot=true;if(!this.grounded&&w.id!==8)this.gliding=false;this.poseTimer=[.4,.5,.4,.5,.52,.4,.6,.5,.5,.008,.3,.32][w.id];this.cooldown=w.rate;this.shots++;if(SHOT_COUNT[w.id])this.event('FireWeapon',SHOT_COUNT[w.id],w.id);
 const x=PLAYER_X+MUZZLE[w.id][0],y=this.y-64+MUZZLE[w.id][1],power=this.effects.power||1;
 const add=(extra={})=>{const b={id:w.id,x,y,vx:w.speed,vy:0,life:1.6,damage:w.damage*power,hit:new Set(),...extra};this.bullets.push(b);return b;};
 switch(w.id){
  case 1:for(const slope of [-.1,0,.1])add({vy:slope*w.speed});break;
  case 2:add({y:y+(this.altShot?-10:0)});this.altShot=!this.altShot;break;
  case 3:add({kind:'rpg',phase:0,damage:w.damage});break;
  case 4:add({kind:'arrow',speed:w.speed,vy:-.3*w.speed,life:.35});break;
  case 5:add({y:y+(this.altShot?3:-3)});this.altShot=!this.altShot;break;
  case 6:{const target=this.homingTarget();add({kind:'homing',damage:w.damage,speed:w.speed,target,point:target?null:{x:900,y:300+Math.floor(this.rand()*192)}});break;}
  // The wave itself never collides; it bursts after 150 ms and hits the whole screen.
  case 7:add({kind:'shock',age:0,damage:w.damage,vy:(this.y-64<=320?.2:-.3)*w.speed,life:.4});this.heat+=HEAT.shot;if(this.heat>=HEAT.max){this.heat=0;this.recharge=HEAT.recharge;this.event('overheat');}break;
  case 8:for(const offset of [0,-30,30])add({kind:'beam',y:y+offset,side:offset!==0});break;
  case 9:for(const c of launchClones(this,soaring))add(c);this.cloneBlast={t:0,x:PLAYER_X,y:this.y-64};break;
  case 10:this.throwFrom={t:this.throwTime,fresh:this.caught};this.throwState='throw';this.throwTime=0;this.throwQueued=false;add({kind:'boomerang',phase:'wind',age:0,life:9,sweep:0});break;
  default:add();
 }
 // The APK plays the SMG burst sound on every third bullet.
 if(w.id!==2||this.shots%3===0)this.event('shoot',1,w.id);}
 // ---- Giant Pencil ----
 get runScale(){return this.director?this.director.scale:1;}
 // A tap swings. Holding winds the outlines up, and letting go sends them all hunting.
 pencilTrigger(dt){
  const held=this.fireHeld,P=PENCIL;
  if(held&&!this.fireWas&&!this.fireBlocked){this.swingQueued=Math.max(this.swingQueued,P.buffer);this.fireTime=0;}
  if(!held)this.fireBlocked=false;
  if(this.swingQueued>0&&this.cooldown<=0){this.swingQueued=0;this.swingPencil();}this.swingQueued=Math.max(0,this.swingQueued-dt);
  const ready=this.echoes.some(o=>o.state==='orbit');
  if(held&&!this.fireBlocked){this.fireTime+=dt;if(this.fireTime>P.holdStart&&ready){const was=this.echoCharge;if(!this.humming&&this.fireTime>=P.hum){this.humming=true;this.event('echoWind');}this.echoCharge=Math.min(1,was+dt/P.charge);if(was<1&&this.echoCharge>=1)this.event('echoArmed');}else if(!ready)this.echoCharge=0;}
  else{if(this.fireWas&&this.echoCharge>=1)this.echoes.filter(o=>o.state==='orbit').forEach((o,i)=>{o.go=i*P.stagger;});this.echoCharge=Math.max(0,this.echoCharge-dt/.12);}
  if(this.humming&&!(held&&this.echoCharge>0)){this.humming=false;this.event('chargeEnd');}
  this.fireWas=held;
 }
 // Pausing lets go without launching anything.
 cancelHold(){this.echoCharge=0;this.fireWas=false;this.fireBlocked=true;this.swingQueued=0;this.tools?.cancel();}
 swingPencil(){
  if(this.rules&&!this.rules.spend(PENCIL.id))return;
  if(!this.grounded)this.gliding=false;this.poseTimer=.32;this.cooldown=PENCIL.rate;this.shots++;this.event('FireWeapon',1,PENCIL.id);this.swing={t:0,kind:this.grounded?this.swings++%2:2};this.event('shoot',1,PENCIL.id);
 }
 advancePencil(dt){
  const s=this.swing;if(!s)return;const before=s.t;s.t+=dt;
  if(s.t>PENCIL.active[0]&&before<PENCIL.active[1]){
   const box=swingBox(PLAYER_X,this.y,this.runScale),ring=airRing(this.runScale),meets=(l,t,r,b)=>s.kind===2?ringHits(PLAYER_X,this.y,ring,l,t,r,b):r>box.left&&l<box.right&&b>box.top&&t<box.bottom;
   for(const e of this.targets()){const o=entityBox(e);if(meets(o.left,o.top,o.right,o.bottom))this.sketchOut(e);}
   for(const eb of this.enemyBullets)if(eb.life>0&&meets(eb.x-eb.w/2,eb.y-eb.h/2,eb.x+eb.w/2,eb.y+eb.h/2)){eb.life=0;this.event('DuarteCompanhia');this.sketchOut(eb,true);}
  }
  if(s.t>PENCIL.swing+PENCIL.settle)this.swing=null;
 }
 // Struck: it leaves the page as an outline. Its coins wait until that outline bursts.
 sketchOut(e,shot=false){
  const cy=shot?e.y:e.y-e.h/2;this.cooldown=Math.min(this.cooldown,PENCIL.chain);this.shake=Math.max(this.shake,4);this.event('pencilHit');
  this.bursts.push({kind:'smack',x:e.x,y:cy,t:0});
  if(this.echoes.length>=PENCIL.limit){if(!shot)this.destroy(e);return;}
  if(!shot)e.dead=true;
  this.echoes.push({source:e,shot,x:e.x,y:cy,from:{x:e.x,y:cy},t:0,state:'orbit',seed:this.swings+this.echoes.length});
 }
 echoTarget(){
  // During a boss fight everything goes to the boss; barrels are left for the next swing.
  if(this.boss)return this.boss.vulnerable?this.boss:null;
  const taken=new Set(this.echoes.map(o=>o.target));
  return this.targets().filter(e=>!taken.has(e)&&e.x>PLAYER_X+150&&e.x<930).sort((a,b)=>a.x-b.x)[0]||null;
 }
 advanceEchoes(dt){
  this.ringTime=(this.ringTime||0)+dt*(1+2.6*this.echoCharge*this.echoCharge);for(const b of this.bursts)b.t+=dt;this.bursts=this.bursts.filter(b=>b.t<.5);
  const ring=this.echoes.filter(o=>o.state==='orbit');
  for(const o of this.echoes){o.t+=dt;
   if(o.state==='orbit'){
    const at=orbitAt(this.ringTime,ring.indexOf(o),ring.length,this.y,this.echoCharge),k=Math.min(1,o.t/.34),e=k*k*(3-2*k);
    // Slots shift as others leave, so glide toward the ring instead of snapping.
    const pull=1-Math.exp(-16*dt);o.ring=o.ring?{x:o.ring.x+(at.x-o.ring.x)*pull,y:o.ring.y+(at.y-o.ring.y)*pull}:{x:at.x,y:at.y};
    o.x=o.from.x+(o.ring.x-o.from.x)*e;o.y=o.from.y+(o.ring.y-o.from.y)*e-34*Math.sin(Math.PI*k);o.z=at.z;
    if(o.go!=null&&(o.go-=dt)<=0&&o.t>=.04){const target=this.echoTarget();o.go=null;o.target=target;o.state='hunt';o.t=0;o.length=null;o.from={x:o.x,y:o.y};
     // Nothing left to chase: it slaps down on the page ahead and pays out there.
     if(target)o.ground=null;else{const n=this.echoes.filter(e=>e.ground).length;o.ground={x:PLAYER_X+PENCIL.ground[0]+PENCIL.ground[1]*n,y:FLOOR-16};}
     o.bend=target?(o.seed%2?-1:1)*(34+o.seed%3*16)-20:-120;this.event('echoLaunch');}
    continue;}
   const boss=!!o.target&&o.target===this.boss,alive=o.ground?true:boss?!!this.boss:!o.target.dead&&!o.target.dying&&o.target.hp>0&&o.target.x>PLAYER_X-40;
   if(!alive){o.state='orbit';o.go=0;o.target=null;o.t=0;o.from={x:o.x,y:o.y};o.ring=null;continue;}
   const to=o.ground||(boss?bossTarget(o.target):{x:o.target.x+(o.target.ox||0),y:o.target.y-o.target.h/2});o.length??=flightTime(Math.hypot(to.x-o.from.x,to.y-o.from.y));
   const x0=o.x,y0=o.y;Object.assign(o,huntAt(o.t/o.length,o.from,to,o.bend));o.angle=Math.atan2(o.y-y0,o.x-x0);
   if(o.t>=o.length)this.burstEcho(o,boss);
  }
  this.echoes=this.echoes.filter(o=>!o.done);
 }
 burstEcho(o,boss){
  o.done=true;this.bursts.push({kind:'pop',x:o.x,y:o.y,t:0,seed:o.seed});this.shake=Math.max(this.shake,6);if(o.ground){this.bursts.push({kind:'slap',x:o.x,y:FLOOR-6,t:0,seed:o.seed});this.event('echoSlap');}else this.event('echoBurst');const e=o.source,hit=PENCIL.bossHit;
  if(!o.shot){e.dead=false;e.dying=false;e.x=o.x;e.y=Math.min(FLOOR,o.y+e.h/2);this.destroy(e,true,true);}
  if(boss)this.damageBoss((o.shot?e.kind==='boomerang'?hit.boomerang:e.w<=20?hit.burst:hit.shot:e.id===1&&e.type==='hazard'?hit.barrel:hit.object)*(this.effects.power||1));
  else if(o.ground);else if(o.shot)this.strike(o.target,PENCIL.bulletHit*(this.effects.power||1),o);else this.destroy(o.target);
 }
 // Something to hit him with: ordinary floor barrels, timed to reach the pencil in the lull
 // between his attacks. If he fires too fast to leave a lull, he holds his next shot for it.
 dropBarrels(dt){
  const b=this.boss,P=PENCIL;if(b?.phase!=='fight'){this.barrelTimer=P.barrelFirst;return;}
  const at=e=>(e.x-P.barrelSpot)/e.moveSpeed,barrel=this.entities.find(e=>e.bossBarrel&&!e.dead&&at(e)>-P.lullAfter);
  if(barrel){this.keepLull(at(barrel));this.barrelTimer=Math.max(this.barrelTimer,P.barrelRest);return;}
  this.barrelTimer-=dt;if(this.barrelTimer>0)return;
  const x=Math.max(1160,P.barrelSpot+1.6*this.speed),eta=(x-P.barrelSpot)/this.speed,[from,to]=bossThreat(b),start=eta-P.lullBefore,end=eta+P.lullAfter;
  const flying=this.enemyBullets.length?(b.kind==='smg'?.59+b.burst*SMG.gap:to)-(Number.isFinite(b.shotAge)?b.shotAge:9):0;if(flying>start)return;
  let clean=true;for(let shot=b.shoot;shot<end;shot+=b.interval)if(shot+to>start&&shot+from<end)clean=false;
  // Wait for a natural gap; settle for a held shot only when none is coming.
  if(!clean&&(this.barrelTimer>-Math.min(5,b.interval*2)||!canHold(b)))return;
  const h=HAZARDS[1];this.entities.push({...h,type:'hazard',x,y:FLOOR,maxHp:h.hp,age:0,bossBarrel:true,moveSpeed:this.speed});this.barrelTimer=P.barrelRest;this.keepLull(eta);this.event('barrelDrop');
 }
 keepLull(eta){
  const b=this.boss,[from,to]=bossThreat(b);
  if(canHold(b)&&b.shoot+to>eta-PENCIL.lullBefore&&b.shoot+from<eta+PENCIL.lullAfter)b.shoot=eta+PENCIL.lullAfter-from;
 }
 // A different weapon in the middle of a run. Whatever the old one was holding or had out is settled first.
 swapWeapon(id){
  const next=WEAPONS[id],was=this.weapon.id;if(!next||this.dead||next===this.weapon)return false;
  for(const o of this.echoes)if(!o.done){o.ground={x:o.x,y:o.y};this.burstEcho(o,false);}
  if(this.tools){for(const p of this.tools.flung)if(!p.done)this.tools.finish(p);this.tools.drop();}
  if(this.humming||this.tools?.humming){this.humming=false;this.event('chargeEnd');}
  const loose=this.boomerang();if(loose){this.bullets=this.bullets.filter(b=>b!==loose);this.particle(loose.x,loose.y,'#d38b31',7);}
  Object.assign(this,{weapon:next,tools:isDeskTool(id)?new DeskTools(this,id):null,echoes:[],echoCharge:0,swing:null,swingQueued:0,fireTime:0,fireWas:false,fireBlocked:false,throwState:'held',throwTime:0,caught:false,throwQueued:false,throwFrom:null,airShot:false,triggerOff:false,heat:0,recharge:0,poseTimer:0,cooldown:.25,steerY:null,barrelTimer:PENCIL.barrelFirst});
  if(was===8||id===8){this.vy=0;this.impulse=0;this.fallAccel=0;this.jumps=1;this.gliding=false;this.rollAfterShot=true;this.actionTime=0;this.grounded=false;if(id===8)this.jumpHeld=false;}
  this.event('weaponSwap',1,id);return true;
 }
 boomerang(){return this.bullets.find(b=>b.kind==='boomerang');}
 handAt([x,y]){return {x:PLAYER_X+x,y:this.y-64+y};}
 // One pass out, one pass back. Each target is struck once per pass and never stops it.
 updateBoomerang(b,dt){
  this.throwTime+=dt;
  if(b.phase==='wind'){Object.assign(b,this.handAt(BOOMERANG.release));if(this.throwTime<BOOMERANG.wind-1e-9)return;
   b.phase='fly';b.age=this.throwTime-BOOMERANG.wind;b.from=this.handAt(BOOMERANG.release);this.throwState='out';this.throwTime=b.age;dt=b.age;}
  else b.age+=dt;
  const home=this.handAt(BOOMERANG.grab),total=BOOMERANG.out+BOOMERANG.back,start=Math.max(0,b.age-dt);
  // Short sub-steps keep the curved path accurate at low frame rates.
  const steps=Math.max(1,Math.ceil(dt/(1/120)));
  for(let i=1;i<=steps;i++){const x0=b.x,y0=b.y,at=boomerangAt(Math.min(total,start+(b.age-start)*i/steps),b.from,home,FLOOR);
   if(at.back&&!b.back){b.back=true;b.hit.clear();}
   b.x=at.x;b.y=at.y;b.vx=at.x-x0;b.vy=at.y-y0;const pad=BOOMERANG.radius;
   const meets=(l,t,r,m)=>segmentHitsBox(x0,y0,b.x,b.y,l-pad,t-pad,r+pad,m+pad);
   for(const e of this.targets())if(e.x<1000&&!b.hit.has(e)&&meets(...(o=>[o.left,o.top,o.right,o.bottom])(entityBox(e)))){b.hit.add(e);this.event('boomerangHit');this.strike(e,b.damage,b);}
   if(this.boss?.vulnerable&&!b.hit.has(this.boss)){const t=bossTarget(this.boss);if(meets(t.x-t.w/2,t.y-t.h/2,t.x+t.w/2,t.y+t.h/2)){b.hit.add(this.boss);this.event('boomerangHit');this.strike(this.boss,b.damage,b);}}
   for(const eb of this.enemyBullets)if(eb.life>0&&meets(eb.x-10,eb.y-8,eb.x+10,eb.y+8)){eb.life=0;this.particle(eb.x,eb.y,'#d38b31',5);this.event('DuarteCompanhia');}
  }
  // One audible blade pass per turn, quieter with distance.
  const beat=Math.floor(b.age/.105);if(beat>b.sweep&&b.age<total-.05){b.sweep=beat;this.event('boomerangSpin',1,(b.x-PLAYER_X)/BOOMERANG.reach);}
  // Airborne catches use the same armed pose as shooting.
  if(total-b.age<.12&&!this.grounded&&!this.gliding)this.poseTimer=Math.max(this.poseTimer,.2);
  if(b.age>=total-1e-9){b.life=0;this.throwState='held';this.throwTime=0;this.caught=true;this.cooldown=BOOMERANG.recover;this.event('boomerangCatch');
   if(this.throwQueued)this.shoot();}
 }
 targets(){return this.entities.filter(e=>!e.dead&&!e.dying&&e.hp>0&&(e.type==='hazard'||e.type==='enemy'));}
 // Strikes at most once on each pass and never stops for the player.
 flyBossBoomerang(b,dt){
  if(b.life<=0)return;b.age+=dt;b.life-=dt;const steps=Math.max(1,Math.ceil(dt*120)),p=playerBox(this);
  for(let i=1;i<=steps;i++){const x0=b.x,y0=b.y,at=bossBoomerangAt(b.age-dt+dt*i/steps,b.path);b.x=at.x;b.y=at.y;b.vx=at.x-x0;b.vy=at.y-y0;
   if(b.struck!==at.pass&&segmentHitsBox(x0,y0,b.x,b.y,p.left-b.w/2+4,p.top-b.h/2+4,p.right+b.w/2-4,p.bottom+b.h/2-4)){b.struck=at.pass;this.hurt(b.damage,'spin');}}
  const beat=Math.floor(b.age/.12);if(beat>b.beat&&b.life>.05){b.beat=beat;this.event('boomerangSpin',1,Math.min(1,Math.abs(b.x-PLAYER_X)/560));}
  if(b.life<=0&&this.boss)this.event('bossCatch');
 }
 homingTarget(){return this.targets().find(e=>e.x>150)||(this.boss?.vulnerable?this.boss:null);}
 strike(e,damage,b){if(e===this.boss){this.damageBoss(damage);return;}e.hp-=damage*(e.sketch<1?2:1);e.healthShown=true;this.particle(b.x,b.y,'#4d7693',4);if(e.hp<=0)this.destroy(e);else if(e.type==='hazard')this.event('hazardHit',1,e.id);}
 shockBurst(damage){for(const e of this.targets())if(e.x>=150&&e.x<=750)this.strike(e,damage,{x:e.x,y:e.y-e.h/2});this.damageBoss(damage);}
 explodeArrow(b,shards){b.done=true;b.life=0;emitDestruction(this.particles,'G_BowExplode',b.x,b.y,()=>this.rand());this.event('arrowExplode');
 for(const degrees of [330,346,362,378,394]){const speed=400+Math.floor(this.rand()*200),angle=degrees*Math.PI/180;shards.push({id:4,kind:'shard',x:b.x,y:b.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,speed,life:1.6,damage:50,hit:new Set()});}}
 // Apply one projectile contact. Clones pierce and re-hit once per 60 Hz frame.
 impact(b,e,shards){
  if(b.kind==='clone'){if(!((b.hit.get(e)??0)>this.t)){b.hit.set(e,this.t+1/60-1e-6);this.strike(e,b.damage,b);}return;}
  if(b.kind==='rpg'||b.kind==='homing'){emitDestruction(this.particles,'G_RPG',b.x,b.y,()=>this.rand());this.shake=7;
   for(const other of this.targets())if(other!==e&&Math.abs(other.x+(other.ox||0)-b.x)<=other.w/2&&b.y>=other.y-other.h&&b.y<=other.y)this.strike(other,b.damage,b);}
  this.strike(e,b.damage,b);b.life=0;if(b.kind==='arrow')this.explodeArrow(b,shards);
 }
 steerShot(b,dt){
  if(b.kind==='rpg'){b.phase+=20*dt;b.vy=.1*Math.sin(b.phase)*b.vx;}
  else if(b.kind==='homing'){const t=b.target;let goal=b.point;
   if(t){if(t===this.boss)goal=bossTarget(t);else if(!t.dead&&!t.dying&&t.hp>0)goal={x:t.x,y:t.y-t.h/2};else b.target=null;}
   if(goal){const dx=goal.x-b.x,dy=goal.y-b.y,length=Math.hypot(dx,dy)||1;
    // Nothing to chase: once the aim point is reached, keep going off the page.
    if(goal===b.point&&(dx<=0||length<=b.speed*dt*2)){b.point=null;b.vy*=.5;b.vx=Math.sqrt(b.speed*b.speed-b.vy*b.vy);return;}
    b.vx=dx/length*b.speed;b.vy=dy/length*b.speed;}}
  else if(b.kind==='arrow'||b.kind==='shard')b.vy+=.002*b.speed*b.speed*dt;
  else if(b.kind==='clone')moveClone(b,dt,this);
 }
 updateBullets(dt){const shards=[];
 for(const b of this.bullets){
  if(b.kind==='boomerang'){if(b.life>0)this.updateBoomerang(b,dt);continue;}
  if(b.life<=0)continue;b.life-=dt;this.steerShot(b,dt);const x0=b.x,y0=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.kind==='shock'){b.age+=dt;if(!b.burst&&b.age>=.15-1e-9){b.burst=true;this.shockBurst(b.damage);}continue;}
  const hits=(left,top,right,bottom,pad=6)=>b.kind==='clone'?cloneTouches(b,x0,y0,left,top,right,bottom,segmentHitsBox):segmentHitsBox(x0,y0,b.x,b.y,left-pad,top-pad,right+pad,bottom+pad);
  // Contact point for explosions: where the path first reaches the target.
  const contact=(left,right)=>{if(b.kind==='clone'||b.x<=left)return;const x=Math.max(left,Math.min(x0,right));if(b.x!==x0)b.y=y0+(b.y-y0)*Math.max(0,Math.min(1,(x-x0)/(b.x-x0)));b.x=x;};
  const touched=this.targets().filter(e=>{const o=entityBox(e);return hits(o.left,o.top,o.right,o.bottom,e.type==='hazard'?0:6);}).sort((p,q)=>entityBox(p).left-entityBox(q).left);
  if(b.kind==='clone')for(const e of touched)this.impact(b,e,shards);
  else if(touched.length){const e=touched[0],o=entityBox(e);contact(o.left,o.right);this.impact(b,e,shards);}
  if(b.life>0&&this.boss?.vulnerable){const t=bossTarget(this.boss),left=t.x-t.w/2,right=t.x+t.w/2;if(hits(left,t.y-t.h/2,right,t.y+t.h/2)){contact(left,right);this.impact(b,this.boss,shards);}}
  for(const eb of this.enemyBullets){if(eb.life>0&&b.life>0&&(b.kind==='clone'?hits(eb.x-12,eb.y-8,eb.x+12,eb.y+8):segmentHitsBox(x0,y0,b.x,b.y,eb.x-18,eb.y-16,eb.x+18,eb.y+16))){eb.life=0;this.particle(eb.x,eb.y,'#d38b31',5);this.event('DuarteCompanhia');if(b.kind!=='clone'){b.life=0;if(b.kind==='arrow')this.explodeArrow(b,shards);}}}
  if(b.kind==='arrow'&&!b.done&&(b.life<=0||b.y>525)){this.explodeArrow(b,shards);}
 }
 this.bullets.push(...shards);}
 // Enemy coin counts are the APK's (doubled with Blood). Obstacles dropped nothing
 // there; they keep their three coins here, thrown in the same ring.
 dropBossCoins(boss){const {bossCoins,bossCoinTotal}=this.mode,at=bossTarget(boss);
  const count=bossCoins*(!bossCoinTotal&&this.effects.blood?2:1);
  // fixed-total drops: 2 red (10), 15 green (5), 5 yellow (1) = 100
  burstLayout(count,()=>this.coinRandom()).forEach((burst,i)=>{this.spawn('coin',0,at.x,at.y-at.h/2+13);const coin=this.entities.at(-1);coin.burst=burst;coin.order=i;
   if(bossCoinTotal)coin.id=bossCoinTotal!==100?0:i%11===0?2:i%4===2?0:1;});}
 // Every smashed thing passes through here once, whichever weapon did it.
 dropCoins(e){this.rules?.broken(e);let order=0;const enemy=e.type==='enemy';const base=Math.round((!enemy?3:e.id===0?2:e.jetMotion?.kind==='hover'?4:3)*(this.rules?.coinsFor(e)??1));
  for(const burst of burstLayout(base*(enemy&&this.effects.blood?2:1),()=>this.coinRandom())){this.spawn('coin',0,e.x,e.y-e.h/2+13);this.entities.at(-1).burst=burst;this.entities.at(-1).order=order++;}}
 destroy(e,shot=true,inked=false){if(e.dead||e.dying)return;
 if(e.type==='enemy'){e.dying=true;e.dead=e.id===1;e.deathTime=0;if(!inked)emitDestruction(this.particles,'G_EnFireExplode',e.x,e.y-e.h/2,()=>this.rand());if(this.effects.blood&&!inked)emitDestruction(this.particles,'G_EnBlood',e.x,e.y-e.h/2,()=>this.rand());this.event('enemyDestroy');}
 else{e.dead=true;if(!inked)emitDestruction(this.particles,destructionGroup(e.id,!shot),e.x,e.y-e.h/2,()=>this.rand());this.event(shot?'hazardDestroy':'hazardCrash',1,e.id);}
 if(shot){this.event(e.type==='enemy'?'KilledMovingEnemy':'DestroyedStaticHazard',1,e.id);if(e.type==='enemy')this.kills++;this.dropCoins(e);}
 }
 bossAim(){return bossTarget(this.boss);}
 // A carried or thrown thing falling apart; it was counted and paid for when it was taken.
 breakUp(e,x,y,shot=false){
  if(shot){this.particle(x,y,'#d38b31',7);return;}
  if(e.type==='enemy'){emitDestruction(this.particles,'G_EnFireExplode',x,y,()=>this.rand());if(this.effects.blood)emitDestruction(this.particles,'G_EnBlood',x,y,()=>this.rand());this.event('enemyDestroy');}
  else{emitDestruction(this.particles,destructionGroup(e.id,false),x,y,()=>this.rand());this.event('hazardDestroy',1,e.id);}
 }
 damageBoss(d){if(!this.boss?.vulnerable)return;if(this.rules)d=this.rules.bossHit(d);this.boss.healthShown=true;this.boss.hp-=d;this.boss.flash=.1;this.boss.hurtAge=0;if(this.boss.hp<=0){this.particle(this.boss.x,this.boss.y-60,'#9c2c25',45);this.bossDeath={...this.boss,deathTime:0,deathX:this.boss.x};this.boss=null;for(const eb of this.enemyBullets)if(eb.kind==='boomerang'){eb.life=0;this.particle(eb.x,eb.y,'#d38b31',8);}this.bossCount++;this.kills++;this.dropBossCoins(this.bossDeath);this.rules?.bossEnd(this.bossDeath);this.event('BossKill');this.event('bossEnd',1,this.mode.bossCoinTotal??0);}}
 update(dt){dt=Math.min(dt,.05);this.actionTime+=dt;const previousPose=this.poseTimer;this.poseTimer=Math.max(0,this.poseTimer-dt);if(previousPose>0&&this.poseTimer===0&&!this.grounded){this.rollAfterShot=true;this.actionTime=0;}if(this.dead){this.deathTime+=dt;this.flash=Math.max(0,this.flash-dt*.6);this.shake=Math.max(0,this.shake-dt*32);this.tools?.coast(dt);this.rules?.coast(dt);const coast=Math.max(0,this.deathVelocity)*dt;this.death?.step(dt,Math.max(0,this.deathVelocity));this.deathSlide+=coast;this.deathVelocity=Math.max(0,this.deathVelocity-900*dt);this.scroll+=coast*(408/430);this.foregroundScroll+=coast*(414/430);this.backgroundScroll+=coast*(240/430);for(const e of this.entities)e.x-=coast;this.course?.coast(coast);const loose=this.boomerang();if(loose?.phase==='fly'&&loose.y<FLOOR-16){loose.loose=true;loose.age+=dt;loose.x-=420*dt;loose.y=Math.min(FLOOR-16,loose.y+(120+500*this.deathTime)*dt);}if(this.boss)this.boss.x-=coast;if(this.bossDeath)this.bossDeath.x-=coast;this.vy+=900*dt;this.y=Math.min(this.fallen||this.course?.over(PLAYER_X)?FLOOR+280:FLOOR,this.y+Math.max(0,this.vy)*dt);this.updateParticles(dt);return;}this.t+=dt;if(this.throwState==='held')this.throwTime+=dt;this.speed=this.director?430*this.director.scale:Math.min(460,290+this.distance*.045);const move=this.speed*dt;this.scroll+=move*(408/430);this.foregroundScroll+=move*(414/430);this.backgroundScroll+=move*(240/430);this.distance+=this.director?dt*10*(this.rules?.pace||1):move/20;const meter=Math.floor(this.distance);if(meter>this.lastMeter){this.event('Ran1Meter',meter-this.lastMeter);this.lastMeter=meter;}this.invincible=Math.max(0,this.invincible-dt);this.coinBoostTimer=Math.max(0,this.coinBoostTimer-dt);this.flash=Math.max(0,this.flash-dt);this.shake=Math.max(0,this.shake-dt*32);this.heat=Math.max(0,this.heat-HEAT.cool*dt);if(this.recharge>0){this.recharge=Math.max(0,this.recharge-dt);if(!this.recharge)this.event('recharged');}this.cooldown-=dt*(this.firing&&this.weapon.id!==PENCIL.id?2:1);if(this.firing&&this.cooldown<=0&&!this.tools&&this.weapon.id!==PENCIL.id)this.shoot();
 if(this.weapon.id===8&&this.steerY!=null){const at=this.y-64,next=at+(this.steerY-at)*(1-Math.exp(-4*dt));this.vy=(next-at)/dt;this.y=Math.min(FLOOR,next+64);this.grounded=false;}else if(this.weapon.id===8){this.vy+=(this.jumpHeld?-1600:900)*dt;this.vy=Math.max(-400,Math.min(400,this.vy));this.y+=this.vy*dt;if(this.y<145){this.y=145;this.vy=0;}if(this.y>=FLOOR){this.y=FLOOR;this.vy=0;if(this.course?.over(PLAYER_X)){this.event('pit');this.hurt(PIT_DAMAGE,'pit');this.vy=-400;if(!this.dead)this.invincible=Math.max(this.invincible,MERCY);}}this.grounded=false;}else{const g=this.rules?.gravity??1;this.physicsRemainder+=dt;while(this.physicsRemainder>=1/60-1e-9){this.physicsRemainder-=1/60;const oldY=this.y;if(this.impulse>0){this.impulse=Math.max(0,this.impulse-.5*g);this.y-=this.impulse*(g<1?1.1*g:1);}if(this.y<FLOOR||this.fallen||(this.course&&(this.y>FLOOR||this.course.over(PLAYER_X)))){if(this.impulse===0)this.fallAccel+=.2*g;let descent=5.5+this.fallAccel;if(this.gliding&&this.jumpHeld)descent/=4*(this.effects.glide?2:1);this.y+=descent*g;}if(g<1&&this.y<122){this.y=122;this.impulse=0;}this.vy=(this.y-oldY)*60;const pit=this.course?.over(PLAYER_X);
 if(this.course&&this.y>FLOOR+LEDGE)this.fallen=true;
 if(this.fallen){this.grounded=false;if(!this.popped&&this.y>FLOOR+PIT_DEPTH)this.bounceFromPit();else if(this.popped&&this.y<=FLOOR){this.fallen=false;this.popped=false;}}
 else if(pit&&this.y>=FLOOR){if(this.grounded){this.jumps=1;this.fallAccel=0;}this.grounded=false;}
 else if(this.y>=FLOOR){const landed=!this.grounded;this.y=FLOOR;this.vy=0;this.impulse=0;this.fallAccel=0;this.jumps=0;this.gliding=false;this.rollAfterShot=false;this.grounded=true;this.airShot=false;this.triggerOff=false;if(landed)this.event('land');}else this.grounded=false;}if(this.gliding&&this.jumpHeld){const before=Math.floor(this.glideDistance);this.glideDistance+=dt*10;if(Math.floor(this.glideDistance)>before)this.event('Glide1Meter',Math.floor(this.glideDistance)-before);}}
 if(this.tutorial){
  // Predictable practice sequence instead of unrestricted random hazards.
  // Keep the scripted practice separate from the APK normal-run director.
  const steps=[
   {at:4,kind:'hazard',id:0,y:440+44},
   {at:10,kind:'coin',id:0,y:FLOOR-125},
   {at:11,kind:'coin',id:0,y:FLOOR-170},
   {at:12,kind:'coin',id:0,y:FLOOR-205},
   {at:18,kind:'hazard',id:1,y:440+48},
   {at:25,kind:'enemy',id:0,y:FLOOR},
   {at:32,kind:'coin',id:0,y:FLOOR-80}
  ];
  while(this.tutorialStep<steps.length&&this.t>=steps[this.tutorialStep].at){
   const step=steps[this.tutorialStep++];
   this.spawn(step.kind,step.id,1160,step.y);
  }
 }else if(this.director){if(this.course)this.advanceCourse(dt);if(!this.boss&&!this.course?.busy&&!this.rules?.quiet)this.director.update(dt,(e,scale)=>this.spawnPattern(e,scale),(time,scale)=>{const original=this.powerups.boundary(time,()=>this.rand());let result=original;
   // A rare bonus pickup is added at an otherwise unoccupied pattern boundary.
   // Its independent RNG leaves the recovered classic spawn RNG untouched.
   if(!original?.kind&&time>=this.bonusPowerupReadyAt&&this.bonusRandom()<.26){
    result={kind:'coinBoost',sourceType:'coinBoost',x:1160,cy:140+Math.floor(this.bonusRandom()*310),pause:1.5};
    this.bonusPowerupReadyAt=time+25;
   }
   if(this.course&&!result?.kind&&!result?.sequential&&this.bossClock<68&&this.course.begin())result={pause:.05};
   if(!result?.kind&&!result?.sequential)result=this.rules?.boundary(time,scale)||result;
   if(result?.kind){this.spawn(result.kind,0,result.x,result.cy+48);const item=this.entities.at(-1);Object.assign(item,{w:96,h:96,sourcePowerup:true,moveSpeed:430*scale,sourceType:result.sourceType});}return result;});}else{
 if(!this.boss){this.spawnTimer-=dt;if(this.spawnTimer<=0){const difficulty=Math.min(6,Math.floor(this.distance/150));const r=this.rand();if(r<.28&&this.distance>70)this.spawn('enemy',this.rand()<.4?1:0);else this.spawn('hazard',Math.floor(this.rand()*Math.min(10,3+difficulty)));this.spawnTimer=1.35+this.rand()*1.25-Math.min(.4,this.distance/3000);}}
 if(!this.boss)this.coinTimer-=dt;if(!this.boss&&this.coinTimer<=0){const high=this.rand()<.45;const base=FLOOR-(high?130:30);for(let i=0;i<6;i++)this.spawn('coin',0,1000+i*38,base-Math.sin(i/5*Math.PI)*55);this.coinTimer=3+this.rand()*2;}
 }

 if(this.director&&!this.boss)this.bossClock+=dt;
 if(this.rules)this.rules.update(dt);
 if(!this.tutorial&&!this.boss&&(this.rules?.ownsBosses?this.rules.wantsBoss:this.director?this.bossClock>=75&&(!this.course||this.course.clear):this.distance>=this.nextBoss)){this.boss=createBoss(this.bossCount,this.nextBossKind());this.nextBoss+=750;this.bossClock=0;this.rules?.bossStart(this.boss);this.event('bossStart');}
 if(this.boss)advanceBoss(this.boss,dt,this.y-64,(shots,audible=true)=>{this.enemyBullets.push(...shots);if(audible)this.event('bossShoot',1,bossSlot(this.boss.kind));},(name,rate)=>this.event(name,1,rate));
 if(this.bossDeath){this.bossDeath.deathTime+=dt;this.bossDeath.x-=dt*180;if(this.bossDeath.deathTime>1.6)this.bossDeath=null;}
 if(this.weapon.id===PENCIL.id){this.pencilTrigger(dt);this.advancePencil(dt);this.advanceEchoes(dt);if(!this.tutorial)this.dropBarrels(dt);}
 if(this.tools){this.tools.update(dt);if(!this.tutorial)this.dropBarrels(dt);}
 for(const e of this.entities){if(e.dead)continue;e.age+=dt;if(e.dying){e.x-=(e.moveSpeed??this.speed)*dt;e.deathTime+=dt;e.y=Math.min(FLOOR,e.y+120*dt);if(e.deathTime>.5)e.dead=true;continue;}if(e.jetMotion)advanceJet(e,dt);else{if(e.verticalSpeed)e.y+=e.verticalSpeed*dt;e.x-=(e.moveSpeed??this.speed)*dt;}

 if(e.bounce)e.y=FLOOR-e.bounce.h*Math.abs(Math.sin(Math.PI*(e.age*e.bounce.rate+e.bounce.phase)));
 if(e.burst)advanceBurst(e,dt);
 if(e.type==='enemy'){if(e.id===0){if(!this.director)e.x-=dt*65;if(e.x<PLAYER_X+175&&!e.attacking){e.attacking=true;e.attackStart=e.age;}}else{if(!e.jetMotion)e.y+=Math.sin(e.age*3)*dt*28;e.shotTime=Math.max(0,e.shotTime-dt);if(jetCanFire(e))e.shoot-=dt;if(jetCanFire(e)&&e.shoot<=0){e.shotTime=.4;e.facingRight=PLAYER_X>e.x;e.shoot=e.shotInterval||2.5;e.windup=.2;}if(e.windup!=null){if(!jetCanFire(e)){delete e.windup;}else{e.windup-=dt;if(e.windup<=0){const right=e.facingRight??PLAYER_X>e.x;const angle=Math.atan2(this.y-93-(e.y-50),PLAYER_X-e.x);this.enemyBullets.push({x:e.x+(right?25:-25),y:e.y-50,vx:Math.cos(angle)*340,vy:Math.sin(angle)*340,life:4,w:18,h:12,damage:BULLET_DAMAGE,sprite:'BUL_HeliBullet_01'});delete e.windup;}}}}}if(e.type==='coin'&&this.effects.magnet){
  const beforeScrollX=e.x+(e.moveSpeed??this.speed)*dt;
  // Test the original position, not the position after scrolling. Otherwise
  // high-speed frames can skip the rear edge of the capture zone.
  if(!e.magnetized&&inReach(beforeScrollX,PLAYER_X))catchCoin(e,e.moveSpeed??this.speed);
  // Caught coins belong to the player's frame, not to the scrolling road.
  if(e.magnetized){e.x=beforeScrollX;if(pullCoin(e,dt,PLAYER_X,this.y-55)){e.x=PLAYER_X;e.y=this.y-55;}}
 }
 const pad=e.type==='coin'?20:8;let overlap=Math.abs(e.x-PLAYER_X)<e.w/2+22+pad&&e.y>this.y-121+pad&&e.y-e.h<this.y-7;
 if(e.type==='hazard'){const p=playerBox(this),o=entityBox(e);overlap=o.right>p.left&&o.left<p.right&&o.bottom>p.top&&o.top<p.bottom;}
 if(overlap&&!e.dead){if(e.type==='coin'){e.dead=true;this.pickups.push({x:e.x,y:e.y-e.h/2,t:0,a:e.age*3});this.coins+=coinPayout(e.id,!!this.effects.doubleCoins,this.coinBoostTimer>0);this.event('GotCoin',1,e.id);this.event('coin');}else if(e.type==='health'){e.dead=true;this.hp=Math.min(100,this.hp+(this.effects.fullHealth?100:35));this.event('GotHP');this.event('health');}else if(e.type==='shield'){e.dead=true;this.invincible=Math.max(this.invincible,this.effects.longShield?15:8);this.event('shield');}else if(e.type==='coinBoost'){e.dead=true;this.coinBoostTimer=COIN_BOOST_DURATION;this.event('coinBoost');}else{this.hurt(e.damage,causeOf(e));if(e.type==='enemy'){this.destroy(e,false);continue;}if(e.type==='hazard'){this.event('SmashIntoStaticHazard',1,e.id);this.destroy(e,false);}}}
 if(e.x<PLAYER_X-50&&!e.passed&&!e.dead&&e.type==='hazard'){e.passed=true;if(Math.abs(this.y-(e.y-e.h))<125)this.event('NearMissStaticHazard',1,e.id);}}
 this.updateBullets(dt);
 for(const b of this.enemyBullets){
  const x0=b.x,y0=b.y;
  if(b.kind==='boomerang'){this.flyBossBoomerang(b,dt);continue;}
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  // Use the projectile dimensions when available, with a small fallback for
  // legacy boss shots. Continuous collision prevents frame-rate-dependent misses.
  const halfW=Math.max(2,(b.w??12)/2),halfH=Math.max(2,(b.h??12)/2);
  if(b.life>-dt&&segmentHitsBox(x0,y0,b.x,b.y,
    PLAYER_X-22-halfW,this.y-100-halfH,
    PLAYER_X+22+halfW,this.y-7+halfH)){
   b.life=0;this.hurt(b.damage??BULLET_DAMAGE,'shot');
  }
 }
 this.entities=this.entities.filter(e=>!e.dead&&e.x>-260&&(e.x<1320||e.bossBarrel));this.bullets=this.bullets.filter(b=>b.life>0&&b.x>-970&&b.x<970&&b.y>-200&&b.y<525);if(this.boss?.kind==='boomerang'&&this.enemyBullets.some(b=>b.kind==='boomerang'&&b.life<=0&&b.age<b.path.pace*2.3)){this.boss.lost=true;this.boss.shoot=Math.min(this.boss.shoot,1.4);}this.enemyBullets=this.enemyBullets.filter(b=>b.life>0&&(b.kind==='boomerang'||b.x>-100));this.updateParticles(dt);}
 updateParticles(dt){if(this.cloneBlast&&(this.cloneBlast.t+=dt)>.5)this.cloneBlast=null;for(const p of this.pickups)p.t+=dt;this.pickups=this.pickups.filter(p=>p.t<.32);for(const p of this.particles){if(p.sourceEffect){advanceDestruction(p,dt);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=550*dt;p.angle+=p.spin*dt;p.life-=dt;}this.particles=this.particles.filter(p=>p.life>0);}
}

