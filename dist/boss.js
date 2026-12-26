import {bossShotTiming} from './boss-shot-animation.js?v=boss-02';
// Recovered from dragon.and / and$re and TWeaponDispenser (Sketchman 1.0.5): the entrance,
// health and shotgun. The SMG and boomerang fights are original additions with equal health.
export const BOSS_KINDS=Object.freeze(['shotgun','smg','boomerang']);
export const SMG=Object.freeze({shots:5,gap:5/60,speed:800,damage:100*3/30,reach:70,offset:11});
export const BOSS_BOOMERANG=Object.freeze({out:1.1,turn:.3,back:.95,low:447,high:334,edge:-45,radius:20,damage:25});
const PLAYER_X=150,WIND=.42;
// Tougher than the APK's 800 + 300 each time: a run's second boss has double, and from the third on, triple.
export const BOSS_HEALTH=1200;
export const bossHealth=index=>BOSS_HEALTH*Math.min(3,Math.max(0,index)+1);
export function createBoss(index=0,kind='shotgun'){
 const hp=bossHealth(index);let interval=Math.max(.25,1.75-index*.25);
 if(kind==='smg')interval=Math.max(1,1.95-index*.2);
 const pace=Math.max(.78,1-index*.05);
 if(kind==='boomerang')interval=boomerangFlight(pace)+Math.max(.55,1.25-index*.18);
 return {kind,pace,x:-200,y:382,hp,maxHp:hp,t:0,phase:'pass',vulnerable:false,remainder:0,interval,shoot:kind==='shotgun'?0:.9,flash:0,healthShown:false,fightTime:0,pressure:0,shotAge:Infinity,pumpPlayed:false,aim:.28,burst:0,burstShot:0,lost:false,hurtAge:9};
}
export const bossSlot=kind=>Math.max(0,BOSS_KINDS.indexOf(kind));
export function bossVolley(b,playerY){
 const slopes=playerY<202?[-.4,-.3,-.2]:playerY>358?[.4,.3,.2]:[-.15,0,.15];
 return slopes.map((vy,i)=>({x:b.x-160,y:b.y-100,vx:-2000*(i===1?.4:.35),vy:2000*vy*(i===1?.4:.35),life:4,w:32,h:32,damage:100*5/30,sprite:'BUL_HeliBullet_01',source:'boss'}));
}
// ---- SMG: a burst along one line, aimed where the player was when it began ----
export const smgPivot=b=>({x:b.x-96,y:b.y-119});
export function smgAim(b,playerY){const p=smgPivot(b);return Math.atan2(playerY-p.y,p.x-PLAYER_X);}
export function smgMuzzle(b,gun){
 const p=smgPivot(b),c=Math.cos(b.aim),s=Math.sin(b.aim),o=gun?-SMG.offset:SMG.offset;
 return {x:p.x-c*SMG.reach+s*o,y:p.y+s*SMG.reach+c*o};
}
function smgShot(b,gun){return {...smgMuzzle(b,gun),vx:-Math.cos(b.aim)*SMG.speed,vy:Math.sin(b.aim)*SMG.speed,life:3,w:20,h:12,damage:SMG.damage,sprite:'BUL_HeliBullet_01',source:'boss'};}
// ---- Boomerang: out along one lane, home along the other ----
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
export const boomerangFlight=pace=>(BOSS_BOOMERANG.out+BOSS_BOOMERANG.turn+BOSS_BOOMERANG.back)*pace;
export const bossHand=b=>({x:b.x-140,y:b.y-128});
export function bossBoomerangAt(age,{from,out,back,pace}){
 const B=BOSS_BOOMERANG,t=age/pace,span=from.x-B.edge;
 if(t<=B.out){const u=t/B.out,k=1-(1-u)**1.6;return {x:from.x-span*k,y:from.y+(out-from.y)*smooth(k/.5),pass:0};}
 if(t<=B.out+B.turn){const u=(t-B.out)/B.turn;return {x:B.edge-46*Math.sin(Math.PI*u),y:out+(back-out)*smooth(u),pass:1};}
 const u=Math.min(1,(t-B.out-B.turn)/B.back),k=.3*u+.7*u*u;
 return {x:B.edge+span*k,y:back+(from.y-back)*smooth((k-.5)/.5),pass:1};
}
function throwBoomerang(b,playerY){
 const B=BOSS_BOOMERANG,low=playerY>380,from=bossHand(b),path={from,out:low?B.low:B.high,back:low?B.high:B.low,pace:b.pace};
 return {kind:'boomerang',...from,vx:0,vy:0,age:0,path,life:boomerangFlight(b.pace),w:B.radius*2,h:B.radius*2,damage:B.damage,source:'boss',beat:0,struck:-1};
}
export function advanceBoss(b,dt,playerY,fire,cue=()=>{}){
 b.t+=dt;b.flash=Math.max(0,b.flash-dt);b.hurtAge+=dt;b.remainder+=dt;
 while(b.remainder>=1/60-1e-9){b.remainder-=1/60;
  if(b.phase!=='fight'){
   const tx=b.phase==='pass'?1200:720,ty=b.phase==='pass'?382:412;
   // S = 20 / 10000; e(ms) clamps each axis to 10px per update.
   const clamp=n=>Math.max(-10,Math.min(10,n));
   b.x+=clamp((tx-b.x)*.002*(1000/60));b.y+=clamp((ty-b.y)*.002*(1000/60));
   if(Math.abs(b.x-tx)<=1&&Math.abs(b.y-ty)<=1){b.x=tx;b.y=ty;if(b.phase==='pass')b.phase='catch';else{b.phase='fight';b.vulnerable=true;}}
  }else{
   b.fightTime+=1/60;b.shoot-=1/60;
   b.shotAge+=1/60;
   if(b.kind==='smg')advanceSmg(b,playerY,fire);
   else if(b.kind==='boomerang'){
    if(b.shoot<=1e-9){b.shotAge=0;b.lost=false;fire([throwBoomerang(b,playerY)]);b.shoot=b.interval;}
   }else{
   const timing=bossShotTiming(b.interval);
   if(Number.isFinite(b.shotAge)&&!b.pumpPlayed&&b.shotAge+1e-9>=timing.pumpAt){b.pumpPlayed=true;cue('bossCock',timing.soundRate);}
   // Keep the recovered per-encounter volley interval stable throughout the fight.
   // The previous extra 90-second acceleration was not supported by APK findings.
   if(b.shoot<=1e-9){b.shotAge=0;b.pumpPlayed=false;fire(bossVolley(b,playerY));b.shoot=b.interval;}
   }
  }
 }
}
function advanceSmg(b,playerY,fire){
 if(b.burst>0){
  b.burstShot-=1/60;
  if(b.burstShot<=1e-9){const n=SMG.shots-b.burst;b.burst--;b.burstShot=SMG.gap;b.shotAge=0;b.gun=n%2;fire([smgShot(b,b.gun)],n%3===0);}
  return;
 }
 const aim=smgAim(b,playerY);
 // Both guns follow you until the trigger is pulled, then the line is fixed.
 if(b.shoot<=1e-9){b.aim=aim;b.burst=SMG.shots;b.burstShot=0;b.shoot=b.interval;}
 else if(b.shotAge>.18)b.aim+=(aim-b.aim)*(1-Math.exp(-9/60));
}
// When, after he attacks, his shots are within the pencil's reach (first and last moment).
export function bossThreat(b){return b.kind==='boomerang'?[.35*b.pace,2.1*b.pace]:b.kind==='smg'?[.32,.92]:[.3,.66];}
// His next attack can only be put off before he visibly starts it.
export const canHold=b=>b.kind==='shotgun'||(b.shoot>(b.kind==='smg'?.5:WIND)&&!b.burst);
export const BOSS_WINDUP=WIND;
// Only the gunner is vulnerable. Grounded shots pass underneath; jump to aim at him.
export function bossTarget(b){return {x:b.x-100,y:b.y-100,w:70,h:141};}
export function enemyBulletRotation(b){return Math.atan2(b.vy,b.vx);}
export function healthBar(e){if(e.dead||e.dying||!e.healthShown||e.hp<=0)return null;return {x:e.x,y:e.y-e.h-18,fraction:Math.max(0,Math.min(1,e.hp/e.maxHp))};}
