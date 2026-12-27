// Boss Rush, Page Turner, Hot Potato, Ink Shortage and Doodle Storm: what each one changes about a run.
// Pure simulation; mode-art.js draws it. The world calls these hooks and knows nothing else about them.
import {configureJet} from './jet-motion.js';
const FLOOR=492,PX=150;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const blocks=e=>!e.dead&&!e.dying&&(e.type==='hazard'||e.type==='enemy');
class Rules{
 constructor(w,hazards){this.w=w;this.hazards=hazards;this.t=0;this.seed=(w.seed^0x7f4a7c15)>>>0;this.gravity=1;this.pace=1;this.quiet=false;this.ownsBosses=false;this.wantsBoss=false;}
 random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296;}
 pick(list){return list[Math.floor(this.random()*list.length)];}
 shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 update(dt){this.t+=dt;}
 coast(dt){this.t+=dt;}       // he is down: pictures finish, rules stop
 boundary(){return null;}     // between two obstacle patterns
 added(){}                    // a pattern just put this on the page
 ready(){return true;}        // may the weapon be used
 spend(){return true;}        // it is being used
 broken(){}                   // smashed by the player
 coinsFor(){return 1;}        // how many times over a smashed thing pays
 bossStart(){} bossEnd(){} bossHit(d){return d;}
}

// ---- Boss Rush: a fight, the spoils, a choice of three, the next fight ----
export const PERKS=Object.freeze({
 patch:{name:'Bandage',line:'+50 health'},
 sharp:{name:'Sharp Ink',line:'30% more damage'},
 armor:{name:'Cardboard',line:'Take less damage',max:4},
 bubble:{name:'Bubble',line:'Start fights shielded',max:3},
 slow:{name:'Slow Ink',line:'Bosses attack slower',max:3},
 dent:{name:'Dog-Eared',line:'Bosses start hurt',max:3},
 double:{name:'Double Coins',line:'Coins x2 for 45s'},
 life:{name:'Spare Sketch',line:'One extra life'}
});
export const RUSH=Object.freeze({first:2.4,ready:1.7,spoils:2.5,enter:.5,read:[3.4,2.5],dash:.42,after:.7,hoverX:600,lanes:[428,276,126],settle:.35});
export class BossRush extends Rules{
 constructor(...a){super(...a);this.ownsBosses=true;this.quiet=true;this.phase='ready';this.clock=RUSH.first;this.owned={};this.cards=null;this.picks=0;this.round=1;this.stamped=false;this.stampAt=-9;}
 update(dt){
  super.update(dt);const w=this.w;
  if(this.phase==='fight'){
   const b=w.boss;if(b&&b.phase==='fight'&&!this.begun){this.begun=true;const n=this.owned.bubble||0;if(n){w.invincible=Math.max(w.invincible,1.5+3*n);w.event('shield');}}
   return;
  }
  this.clock-=dt;
  if(this.phase==='ready'){
   if(!this.stamped&&this.clock<RUSH.ready){this.stamped=true;this.stampAt=this.t;w.event('roundStamp',1,this.round);}
   if(this.clock<=0){this.phase='fight';this.begun=false;this.wantsBoss=true;}
  }else if(this.phase==='spoils'){if(this.clock<=0)this.deal();}
  else if(this.phase==='cards'){
   const c=this.cards;c.t+=dt;const hover=RUSH.enter+c.read,u=clamp((c.t-hover)/RUSH.dash);
   c.x=c.t<RUSH.enter?lerp(1130,RUSH.hoverX,1-(1-c.t/RUSH.enter)**3):lerp(RUSH.hoverX,PX,u*u);
   if(!c.chosen){
    // A jump reaches up to a card and keeps hold of it until he has been back on the ground a moment.
    // Whatever is lit when the cards launch is the one he gets.
    if(!c.off){
     const at=w.y-64;let near=c.list.reduce((a,b)=>Math.abs(b.y-at)<Math.abs(a.y-at)?b:a);c.down=w.grounded?(c.down||0)+dt:0;
     if(c.near&&w.weapon.id!==8&&near.y>c.near.y&&c.down<RUSH.settle)near=c.near;
     if(near!==c.near){if(c.near)w.event('cardHover');c.near=near;}
     if(c.t>=hover){c.off=true;w.event('cardDash');}
    }
    if(u>=1){c.chosen=c.near;c.at=c.t;this.apply(c.near.id);}
   }else if(c.t-c.at>RUSH.after){this.cards=null;this.phase='ready';this.clock=RUSH.ready+.35;this.stamped=false;}
  }
 }
 offers(){
  const w=this.w,open=Object.keys(PERKS).filter(id=>(this.owned[id]||0)<(PERKS[id].max??99)&&!(id==='life'&&(this.round<3||(w.effects.life&&!w.reviveUsed)||this.random()>.45))&&!(id==='patch'&&w.hp>=100));
  const list=this.shuffle(open).slice(0,3);
  // Never leave someone badly hurt without a bandage on the table.
  if(w.hp<=60&&!list.includes('patch'))list[Math.floor(this.random()*3)]='patch';
  return this.shuffle(list);
 }
 deal(){this.phase='cards';const ids=this.offers();this.cards={t:0,x:1130,read:RUSH.read[Math.min(this.picks,1)],near:null,chosen:null,list:ids.map((id,i)=>({id,y:RUSH.lanes[i]}))};this.w.event('cardsIn');}
 apply(id){
  const w=this.w,e=w.effects;this.owned[id]=(this.owned[id]||0)+1;this.picks++;
  if(id==='patch')w.hp=Math.min(100,w.hp+(e.fullHealth?100:50));
  else if(id==='armor')e.armor=(e.armor||1)*1.25;
  else if(id==='double')w.coinBoostTimer=Math.max(w.coinBoostTimer,45);
  else if(id==='life'){e.life=true;w.reviveUsed=false;}
  w.event('cardPick',1,id);
 }
 bossHit(d){return d*(1+.3*(this.owned.sharp||0));}
 bossStart(b){this.wantsBoss=false;b.interval*=1.18**(this.owned.slow||0);const n=this.owned.dent||0;if(n){b.hp*=1-.15*n;b.healthShown=true;}}
 bossEnd(){this.phase='spoils';this.clock=RUSH.spoils;this.round++;this.w.director.scale=Math.min(1.5,1+.05*(this.round-1));}
}

// ---- Page Turner: every page has its own rule, and a corner curls before it turns ----
export const PAGES=Object.freeze({
 plain:{name:'PLAIN PAGE',line:'Just a normal page… for now.',length:14},
 floaty:{name:'FLOATY PAGE',line:'Low gravity! Big, slow jumps.',length:30},
 barrels:{name:'BARREL ROLL',line:'Nothing but barrels!',length:30},
 fast:{name:'FAST FORWARD',line:'Double speed, double metres!',length:30},
 dark:{name:'LIGHTS OUT',line:'Follow your flashlight.',length:30},
 brawl:{name:'STICK FIGHT',line:'Everything is a baddie!',length:30},
 golden:{name:'GOLDEN PAGE',line:'Grab everything!',length:15},
 boss:{name:'BOSS PAGE',line:'Beat the boss to turn the page.',length:Infinity}
});
export const TURN=1.05,CURL_WARN=3.6;
export class PageTurner extends Rules{
 constructor(...a){super(...a);this.ownsBosses=true;this.page='plain';this.left=PAGES.plain.length;this.turn=0;this.number=1;this.bag=[];this.sinceBoss=0;this.curl=0;this.stream=0;this.wave=0;this.shown=0;this.next=this.choose();}
 choose(){
  if(this.sinceBoss>=2){this.sinceBoss=0;return 'boss';}
  this.sinceBoss++;
  if(!this.bag.length){this.bag=this.shuffle(['floaty','barrels','fast','dark','brawl','golden']);if(this.bag[0]===this.page||(this.number<2&&this.bag[0]==='golden'))this.bag.push(this.bag.shift());}
  return this.bag.shift();
 }
 update(dt){
  super.update(dt);const w=this.w;
  if(this.turn>0){this.turn=Math.max(0,this.turn-dt);if(!this.turn){this.quiet=false;if(this.page==='boss')this.wantsBoss=true;}return;}
  if(this.page==='boss'){if(this.beaten!=null){this.beaten-=dt;if(this.beaten<CURL_WARN)this.warn(this.beaten);if(this.beaten<=0){this.beaten=null;this.flip();}}return;}
  this.left-=dt;if(this.left<CURL_WARN)this.warn(this.left);
  if(this.page==='golden'&&this.left>1.9){
   this.stream-=dt;while(this.stream<=0){this.stream+=.19;this.wave++;const y=FLOOR-46-(this.wave%46<30?82+72*Math.sin(this.wave*.21):0);w.spawn('coin',0,1160,y);w.entities.at(-1).moveSpeed=430*w.director.scale;}
  }
  if(this.left<=0)this.flip();
 }
 warn(left){if(!this.curl)this.w.event('pageCurl');this.curl=clamp(1-left/CURL_WARN,.001,1);}
 flip(){
  const w=this.w;w.event('pageTurn',1,this.next);
  // The old page goes, with everything drawn on it. What he already caught or threw is his.
  w.entities=w.entities.filter(e=>e.pull||(e.type==='coin'&&e.magnetized));w.enemyBullets=[];w.bullets=w.bullets.filter(b=>b.kind==='boomerang');
  this.page=this.next;this.left=PAGES[this.page].length;this.turn=TURN;this.curl=0;this.quiet=true;this.number++;this.shown=this.t;this.next=this.choose();
  this.gravity=this.page==='floaty'?.6:1;this.pace=this.page==='fast'?2:1;w.director.boost=this.page==='fast'?2:1;w.director.select();
 }
 coast(dt){super.coast(dt);this.turn=Math.max(0,this.turn-dt);}
 // Seconds until something on the road reaches him.
 arrival(e){return (e.x-PX)/(e.moveSpeed||430);}
 crowded(e,gap){const at=this.arrival(e);return this.w.entities.some(o=>o!==e&&blocks(o)&&Math.abs(this.arrival(o)-at)<gap);}
 toCoin(e){const w=this.w,i=w.entities.indexOf(e),speed=e.moveSpeed,y=clamp(e.y-e.h/2,190,450);w.entities.splice(i,1);w.spawn('coin',0,e.x,y+13);w.entities.at(-1).moveSpeed=speed;}
 added(e){
  if(!e||!blocks(e))return;const w=this.w,H=this.hazards;
  if(this.page==='golden'){this.toCoin(e);return;}
  if(this.page==='floaty'){if(this.crowded(e,.5))this.toCoin(e);return;} // slow jumps need open sky
  if(this.page==='barrels'){
   if(this.crowded(e,.78)){this.toCoin(e);return;}
   const high=FLOOR-(e.y-e.h/2)>150,speed=e.moveSpeed;
   for(const k of ['jetMotion','verticalSpeed','air','shoot','shotTime','baseY'])delete e[k];
   Object.assign(e,H[1],{type:'hazard',id:1,w:80,h:80,ox:0,hp:80,maxHp:80,y:FLOOR,moveSpeed:speed||430,rolling:true,bounce:high?{h:150+70*this.random(),rate:.62,phase:this.random()}:null});
  }else if(this.page==='brawl'&&e.type==='hazard'){
   if(this.crowded(e,.6)){this.toCoin(e);return;}
   const {x,moveSpeed}=e;w.entities.splice(w.entities.indexOf(e),1);
   if(this.random()<.24&&moveSpeed>0){w.spawn('enemy',1,1160,200);const jet=w.entities.at(-1);configureJet(jet,7,[1,Math.floor(150+150*this.random()),0,430,0,0,0],w.director.scale,()=>this.random());}
   else{w.spawn('enemy',0,x,FLOOR);w.entities.at(-1).moveSpeed=moveSpeed;}
  }
 }
 bossStart(){this.wantsBoss=false;}
 bossEnd(){this.beaten=5.2;}
}

// ---- Hot Potato: a new weapon every fifteen seconds, wanted or not ----
export const POTATO=Object.freeze({hold:15,drum:2.25,grace:.9});
export class HotPotato extends Rules{
 constructor(w,h,weapons){super(w,h);this.weapons=weapons;this.left=POTATO.hold;this.bag=[];this.next=null;this.swaps=0;this.swapped=-9;}
 update(dt){
  super.update(dt);const was=this.left;this.left-=dt;
  if(was>POTATO.drum&&this.left<=POTATO.drum){
   if(!this.bag.length)this.bag=this.shuffle(this.weapons);
   if(this.bag[0]===this.w.weapon.id)this.bag.push(this.bag.shift());
   this.next=this.bag.shift();this.w.event('potatoDrum',1,this.next);
  }
  if(this.left<=0){this.left+=POTATO.hold;this.swaps++;this.swapped=this.t;this.was=this.w.weapon.id;this.w.swapWeapon(this.next);this.w.invincible=Math.max(this.w.invincible,POTATO.grace);this.next=null;}
 }
 get heat(){return clamp(1-(this.left-POTATO.drum)/(POTATO.hold-POTATO.drum));}
}

// ---- Ink Shortage: every attack drinks from the bottle, everything smashed splashes some back ----
export const INK=Object.freeze({max:100,trickle:5,low:26,cost:[5,8,2.2,11,11,3.6,12,12,11,11,8,6,7,6,5],hazard:15,enemy:18,leak:.35,drip:2.6,puddle:14});
export class InkShortage extends Rules{
 constructor(...a){super(...a);this.ink=INK.max;this.drops=[];this.owed=0;this.dry=-9;this.gulp=-9;this.drip=.8;this.warned=false;this.n=0;}
 update(dt){
  super.update(dt);const w=this.w;this.ink=Math.min(INK.max,this.ink+INK.trickle*dt);
  if(this.ink<INK.low&&!this.warned){this.warned=true;w.event('inkLow');}else if(this.ink>INK.low+14)this.warned=false;
  if(w.boss?.vulnerable){this.drip-=dt;if(this.drip<=0){this.drip=INK.drip;const b=w.boss;this.drops.push({puddle:true,x:b.x-60,y:b.y-40,vx:-(150+160*this.random()),vy:-230-120*this.random(),t:0,amount:INK.puddle,seed:++this.n});w.event('inkDrip');}}
  for(const d of this.drops){d.t+=dt;
   if(d.puddle){
    if(!d.down){d.vy+=1100*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;if(d.y>=FLOOR-9){d.y=FLOOR-9;d.down=d.t;}}else d.x-=w.speed*dt;
    if(Math.abs(d.x-PX)<46&&w.y-d.y>-60&&w.y-d.y<130)this.drink(d);else if(d.x<-60)d.done=true;
   }else{
    // Flung out, then drawn in to him; it always arrives.
    const hang=.22+d.wait;if(d.t<hang){d.vx*=Math.exp(-4*dt);d.vy=d.vy*Math.exp(-4*dt)+300*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.from=[d.x,d.y];}
    else{const u=Math.min(1,(d.t-hang)/.34),e=u*u*(1.6*u-.6+.0)+0;const k=clamp(e,-.06,1);d.x=lerp(d.from[0],PX+4,k);d.y=lerp(d.from[1],w.y-70,k);if(u>=1)this.drink(d);}
   }}
  this.drops=this.drops.filter(d=>!d.done);
 }
 coast(dt){super.coast(dt);this.drops=[];}
 drink(d){d.done=true;this.ink=Math.min(INK.max,this.ink+d.amount);this.gulp=this.t;this.w.event('inkGot',1,d.puddle?1:0);}
 cost(id){return INK.cost[id]??5;}
 ready(id){if(this.ink>=this.cost(id))return true;if(this.t-this.dry>.38){this.dry=this.t;this.w.event('inkDry');}return false;}
 spend(id){if(!this.ready(id))return false;const c=this.cost(id);this.ink-=c;this.owed=Math.min(30,this.owed+c*INK.leak);return true;}
 splash(x,y,amount,n){for(let i=0;i<n;i++){const a=-Math.PI*(.12+.76*this.random()),v=270+330*this.random();this.drops.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,wait:i*.045,amount:amount/n,seed:++this.n});}}
 broken(e){this.splash(e.x,e.y-e.h/2,e.type==='enemy'?INK.enemy:INK.hazard,4);this.w.event('inkSplash');}
 bossHit(d){if(this.owed>.5&&this.w.boss){const b=this.w.boss;this.splash(b.x-110,b.y-100,this.owed,2);this.owed=0;}return d;}
}

// ---- Doodle Storm: mostly the ordinary course with the odd sketch; now and then a storm where all of it is drawn ----
// calm/again: seconds before the first storm and between storms. rare: one in this many of the course's own obstacles
// is a sketch in calm weather, with an extra one every 'now' to 'now'+3 seconds. gap: the least time between an extra
// and anything else reaching him; space: between extras in a storm.
export const DOODLE=Object.freeze({start:985,finish:430,close:260,react:.55,calm:6,again:9,storm:8,rare:7,now:4,gap:.55,space:.7,prize:12,
 shot:Object.freeze({x:890,y:300,draw:.6,lock:.45,flight:.6,pace:1.35})});
const MELEE=new Set([11,12,13,14]);
export class DoodleStorm extends Rules{
 constructor(...a){super(...a);this.storm=0;this.storms=0;this.rest=DOODLE.calm;this.course=0;this.extras=0;this.last=-9;this.later=DOODLE.now;this.starred=false;this.pen={x:1090,y:-60,down:0};this.marks=[];this.early=0;this.seedling=0;}
 finishAt(v){return Math.max(MELEE.has(this.w.weapon.id)?DOODLE.close:DOODLE.finish,PX+DOODLE.react*v);}
 added(e){if(!e||!blocks(e)||!(e.moveSpeed>0)||(!this.storm&&++this.course%DOODLE.rare))return;e.sketch=0;e.seed=++this.seedling;}
 coinsFor(e){return e.prize?DOODLE.prize/3:e.sketch<1?2:1;}
 broken(e){if(e.sketch<1||e.prize){this.early++;this.marks.push({x:e.x,y:e.y-e.h/2,t:0,prize:!!e.prize});this.w.event('doodleEarly',1,e.prize?1:0);}}
 weather(dt){
  if(this.w.boss){this.storm=0;return;}
  if(this.storm){this.storm=Math.max(0,this.storm-dt);if(!this.storm){this.rest=DOODLE.again;this.later=this.t+DOODLE.now;}return;}
  this.rest-=dt;
  if(this.rest<=0&&this.w.bossClock<=66){this.storm=DOODLE.storm;this.storms++;this.starred=false;this.w.event('stormStart');}
 }
 // Seconds until everything already known reaches him, and how far ahead that knowledge goes:
 // what is on the page, what the current pattern still has to send, and nothing sooner than the one after it.
 known(){
  const w=this.w,d=w.director,v=430*d.scale,next=(1160-PX)/v,times=[];
  for(const e of w.entities){
   if(!blocks(e)||(e.type==='enemy'&&e.id===1)||e.x<=PX-60)continue;
   const s=e.doodle;
   if(s?.kind==='shot'&&!s.gone)times.push(s.draw-s.t+(e.x-PX)/s.speed);
   else if(e.moveSpeed>0)times.push((e.x-PX)/e.moveSpeed);
  }
  for(const {type,at,args:a} of d.current.events.slice(d.cursor))if(type===0||type===8)times.push((at-d.clock)/1000+(a[0]<0?PX+200:1160-PX)/((a[3]||430)*d.scale));
  return {times,until:(d.pauseRemaining||d.current.duration-d.clock)/1000+next};
 }
 // How a shot is timed: drawn where it hangs, then flung.
 aim(){const v=430*this.w.director.scale,S=DOODLE.shot,flight=Math.max(S.flight,(S.x-PX)/(v*S.pace));return {draw:S.draw,speed:(S.x-PX)/flight,arrive:S.draw+flight};}
 // Draws one more obstacle whenever one is wanted and there is an opening for it. The course itself never waits.
 extra(){
  const w=this.w;if(w.boss||w.bossClock>66||!w.director||w.director.history.length<2)return;
  if(this.storm?this.t-this.last<DOODLE.space:this.t<this.later)return;
  const roll=(this.seed>>>24)/256,star=this.storm&&!this.starred&&this.storm<2.5;
  const kind=star?'prize':roll<(this.storm?.38:.5)?'shot':this.storm&&roll>.82?'hang':'drop';
  const v=430*w.director.scale,at=kind==='shot'?this.aim().arrive:Math.max(Math.min(1.3,(DOODLE.start-PX)/v),DOODLE.react);
  const {times,until}=this.known();if(at>until-DOODLE.gap||times.some(t=>Math.abs(t-at)<DOODLE.gap))return;
  this.random();this.last=this.t;this.later=this.t+DOODLE.now+3*this.random();
  if(star){this.starred=true;this.draw('prize',0,at);return;}
  this.extras++;this.draw(kind,kind==='hang'?5:this.pick([0,0,1,6]),at);
 }
 // Drawn hanging in the sky and dropped, or drawn and shot at him, 'arrive' seconds from now.
 // A drop due later than the page is wide waits off the right edge and is drawn as it comes on.
 draw(kind,id,arrive){
  const w=this.w,v=430*w.director.scale,h=this.hazards[id],shot=kind==='shot'?this.aim():null;
  const x=shot?DOODLE.shot.x:PX+v*arrive,shown=Math.min(x,1010),time=(shown-PX)/v;
  const e={...h,type:'hazard',x,y:150+h.h/2,maxHp:h.hp,age:0,moveSpeed:v,sketch:0,seed:++this.seedling,doodle:{kind,t:-(x-shown)/v,draw:time*(kind==='drop'?.45:.55),fall:time*.23,from:150+h.h/2,told:false}};
  if(shot){e.y=DOODLE.shot.y;e.moveSpeed=0;Object.assign(e.doodle,{t:0,draw:shot.draw,speed:shot.speed,from:DOODLE.shot.y,x0:x,aim:null,gone:false});}
  if(kind==='hang'){e.y=e.doodle.from=236;e.damage=40;e.hp=e.maxHp=60;}
  if(kind==='prize')Object.assign(e,{y:300,w:84,h:84,ox:0,hp:30,maxHp:30,damage:0,prize:true});
  w.entities.push(e);
 }
 // A shot takes aim at where he is while it is still being drawn, so there is time to get out of the way.
 fly(e,d){
  if(d.aim===null&&d.t>=d.draw*DOODLE.shot.lock)d.aim=clamp(this.w.y,d.from-40,FLOOR);
  if(!d.gone&&d.t>=d.draw){d.gone=true;e.moveSpeed=d.speed;this.w.event('doodleShot');}
  if(d.gone)e.y=Math.min(FLOOR,lerp(d.from,d.aim,Math.max(0,(d.x0-e.x)/(d.x0-PX))));
 }
 coast(dt){super.coast(dt);for(const m of this.marks)m.t+=dt;this.marks=this.marks.filter(m=>m.t<.9);this.pen.y-=520*dt;}
 update(dt){
  super.update(dt);const w=this.w;for(const m of this.marks)m.t+=dt;this.marks=this.marks.filter(m=>m.t<.9);
  this.weather(dt);this.extra();
  let at=null;
  for(const e of w.entities){if(e.sketch==null||e.dead||e.dying)continue;const was=e.sketch,d=e.doodle;
   if(d){d.t+=dt;if(!d.told&&d.t>=0){d.told=true;w.event('doodleDraw',1,d.kind==='prize'?1:0);}if(was<1)e.sketch=clamp(d.t/d.draw);if(d.kind==='shot')this.fly(e,d);if(d.kind==='drop'&&d.t>d.draw){const u=(d.t-d.draw)/d.fall;e.y=u<1?lerp(d.from,FLOOR,u*u):FLOOR;if(u>=1&&!d.down){d.down=true;w.shake=Math.max(w.shake,4);w.event('doodleLand',1,e.id);}}}
   else if(was<1){const to=this.finishAt(e.moveSpeed);e.sketch=Math.max(was,clamp((DOODLE.start-e.x)/(DOODLE.start-to)));}
   if(was<1&&e.sketch>=1){e.inked=this.t;w.event('doodleInked');}
   if(e.sketch<1&&e.sketch>.01&&(!at||e.x>at.x))at=e;}
  // The pencil hurries between whatever is still unfinished, and hangs over the page while it storms.
  const p=this.pen,k=1-Math.exp(-(at?20:5)*dt),a=at?at.sketch*21+at.seed:0,gx=at?at.x+(at.ox||0)+Math.cos(a)*at.w*.42:1090,gy=at?at.y-at.h*(1-at.sketch)+Math.sin(a*2.3)*9:-40+(this.storm?120:0);
  p.x+=(gx-p.x)*k;p.y+=(gy-p.y)*k;p.down+=((at?1:0)-p.down)*(1-Math.exp(-12*dt));
 }
}
const RULES={bossRush:BossRush,pages:PageTurner,potato:HotPotato,ink:InkShortage,doodle:DoodleStorm};
export function createRules(name,world,hazards,weapons){return new RULES[name](world,hazards,weapons.map(w=>w.id));}
