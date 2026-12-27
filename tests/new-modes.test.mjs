import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,FLOOR,PLAYER_X,WEAPONS,entityBox,freshSave,normalizeSave} from '../dist/engine.js';
import {BOSS_RUSH,PAGE_MODE,POTATO_MODE,INK_MODE,DOODLE_MODE,CLASSIC_MODE,GAME_MODES,runScore,scoreText,modeScoreRecord} from '../dist/game-modes.js';
import {PERKS,PAGES,POTATO,INK,TURN} from '../dist/mode-rules.js';
import {MODE_TITLES} from '../dist/mode-select.js';import {coinPayout} from '../dist/coin-system.js';import {bossHealth} from '../dist/boss.js';
const patterns=JSON.parse(fs.readFileSync(new URL('../dist/assets/normal-patterns.json',import.meta.url),'utf8')).patterns,quiet=Array.from({length:120},()=>({duration:3000,events:[]}));
const NEW=[BOSS_RUSH,PAGE_MODE,POTATO_MODE,INK_MODE,DOODLE_MODE];
const world=(mode,o={})=>new World({seed:3,patterns:quiet,mode,...o}),run=(w,s)=>{for(let i=0;i<s*60;i++)w.update(1/60);},until=(w,f,s=60)=>{let i=0;while(!f()&&i++<s*60)w.update(1/60);assert.ok(f(),'never happened');};
const fight=w=>{w.hurt=()=>{};until(w,()=>w.boss,130);Object.assign(w.boss,{x:720,y:412,phase:'fight',vulnerable:true,shoot:99});};

test('every mode has a card, a title and its art; only the new ones have rules',()=>{
 for(const m of GAME_MODES){assert.ok(MODE_TITLES[m.id],m.id);assert.ok(fs.existsSync(new URL('../dist/'+MODE_TITLES[m.id],import.meta.url)));assert.equal(!!m.rule,NEW.includes(m.id));}
 for(const id of [CLASSIC_MODE,'oops_all_bombs','the_eraser'])assert.equal(world(id).rules,null);
 assert.equal(world(PAGE_MODE,{tutorial:true}).rules,null);
});
test('ten messy minutes in each mode with every weapon never break the run',()=>{
 for(const mode of NEW)for(let weapon=0;weapon<15;weapon+=1){const w=new World({weapon,seed:40+weapon,mode,patterns});w.hurt=()=>{};let r=weapon*7919+1;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  for(let i=0;i<60*40;i++){if(rnd()<.03)w.jump();w.jumpHeld=rnd()<.7;if(rnd()<.06)w.fireHeld=!w.fireHeld;if(rnd()<.002)w.cancelHold();w.update(1/60);assert.ok(Number.isFinite(w.y)&&w.y<=FLOOR+.01&&w.entities.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)),mode+weapon);}}
});
test('a boss is worth exactly what its card says',()=>{for(const mode of NEW){const w=world(mode);fight(w);const was=w.entities.filter(e=>e.type==='coin');w.damageBoss(1e9);const coins=w.entities.filter(e=>e.type==='coin'&&!was.includes(e));assert.equal(coins.reduce((n,c)=>n+coinPayout(c.id),0),w.mode.bossCoinTotal,mode);}});

// ---- Boss Rush ----
test('Boss Rush: only bosses, one after another, tougher then capped, with a choice between',()=>{
 const w=world(BOSS_RUSH,{patterns});w.hurt=()=>{};const hp=[];for(let i=0;i<5;i++){until(w,()=>w.boss,12);hp.push(w.boss.maxHp);assert.equal(w.entities.filter(e=>e.type==='hazard'||e.type==='enemy').length,0);w.boss.vulnerable=true;w.damageBoss(1e9);until(w,()=>w.rules.cards);assert.equal(new Set(w.rules.cards.list.map(c=>c.id)).size,3);}
 assert.deepEqual(hp,[0,1,2,3,4].map(bossHealth));assert.equal(runScore(w),5);assert.equal(w.rules.picks,4);
});
test('a jump keeps hold of the card it reached until the cards launch',()=>{
 for(const [jumps,lane]of [[0,0],[1,1],[2,2]]){const w=world(BOSS_RUSH);fight(w);w.damageBoss(1e9);until(w,()=>w.rules.cards);const c=w.rules.cards,list=[...c.list];until(w,()=>c.t>.5+c.read-1.1);
  if(jumps){w.jump();if(jumps>1){run(w,.45);w.jump();}}until(w,()=>c.chosen);assert.equal(list.indexOf(c.chosen),lane,jumps+' jumps');assert.equal(w.rules.owned[c.chosen.id],1);}
});
test('every powerup does what it says',()=>{
 const w=world(BOSS_RUSH),r=w.rules;w.hp=30;r.apply('patch');assert.equal(w.hp,80);r.apply('patch');assert.equal(w.hp,100);
 r.apply('sharp');r.apply('sharp');assert.ok(Math.abs(r.bossHit(100)-160)<1e-6);r.apply('armor');w.invincible=0;w.hurt(50);assert.equal(w.hp,60);
 r.apply('double');assert.equal(w.coinBoostTimer,45);r.apply('life');assert.ok(w.effects.life&&!w.reviveUsed);
 const b={interval:1,hp:1000,maxHp:1000};r.apply('slow');r.apply('dent');r.bossStart(b);assert.equal(b.interval,1.18);assert.equal(b.hp,850);assert.equal(b.maxHp,1000);
 r.apply('bubble');r.phase='fight';r.begun=false;w.boss={phase:'fight'};w.invincible=0;r.update(1/60);assert.ok(w.invincible>4);
});
test('someone badly hurt is always offered a bandage; a healthy one never is',()=>{for(let seed=1;seed<40;seed++){const w=world(BOSS_RUSH,{seed});w.hp=40;assert.ok(w.rules.offers().includes('patch'));w.hp=100;assert.ok(!w.rules.offers().includes('patch'));}for(const p of Object.values(PERKS))assert.ok(p.name&&p.line);});
test('Boss Rush is scored in bosses',()=>{assert.equal(scoreText(BOSS_RUSH,1),'1 boss');assert.equal(scoreText(BOSS_RUSH,4),'4 bosses');assert.equal(scoreText(PAGE_MODE,1234.6),'1,234m');});

// ---- Page Turner ----
const turnTo=(w,page)=>{w.rules.next=page;w.rules.left=.01;w.update(1/60);until(w,()=>!w.rules.turn);assert.equal(w.rules.page,page);};
test('pages last thirty seconds, warn first, never repeat back to back, and every third is a boss',()=>{
 const w=world(PAGE_MODE);w.hurt=()=>{};const seen=[];let last=w.rules.page,at=0,warned=0;for(let i=0;i<60*400;i++){const curl=w.rules.curl;w.update(1/60);if(!curl&&w.rules.curl)warned++;if(w.rules.page!==last){seen.push([w.rules.page,w.t-at]);last=w.rules.page;at=w.t;}if(w.boss){w.boss.vulnerable=true;w.damageBoss(1e9);}}
 const names=seen.map(s=>s[0]);assert.ok(names.length>10);assert.ok(warned>=names.length);names.forEach((n,i)=>{if(i)assert.notEqual(n,names[i-1]);assert.equal(n==='boss',i%3===2);});
 for(const id of Object.keys(PAGES))assert.ok(id==='plain'||names.includes(id),id);seen.slice(1).forEach(([,s],i)=>{const L=PAGES[names[i]].length;if(Number.isFinite(L))assert.ok(Math.abs(s-L-TURN)<.1);});
});
test('turning the page clears the old one and gives a moment to breathe',()=>{const w=world(PAGE_MODE,{patterns});w.hurt=()=>{};run(w,9);w.spawn('hazard',0,600);w.enemyBullets.push({x:500,y:300,vx:0,vy:0,life:3});w.rules.next='floaty';w.rules.left=.001;w.update(1/60);assert.equal(w.entities.length,0);assert.equal(w.enemyBullets.length,0);run(w,TURN*.9);assert.equal(w.entities.length,0);});
test('Floaty: higher and longer jumps that stay on the page',()=>{
 const jump=page=>{const w=world(PAGE_MODE);turnTo(w,page);w.rules.left=99;let top=FLOOR,n=0;w.jump();do{w.update(1/60);n++;if(n===30)w.jump();top=Math.min(top,w.y);}while(!w.grounded&&n<900);return [top,n];};
 const [a,n]=jump('plain'),[b,m]=jump('floaty');assert.ok(b<=a&&b>=122);assert.ok(m>n*1.35,`${n} ${m}`);
});
test('Barrel Roll and Stick Fight swap everything on the road and leave room to land',()=>{
 for(const [page,ok]of [['barrels',e=>e.rolling&&e.id===1],['brawl',e=>e.type==='enemy']])for(let seed=1;seed<5;seed++){const w=world(PAGE_MODE,{patterns,seed});w.hurt=()=>{};turnTo(w,page);w.rules.left=28;for(let i=0;i<60*24;i++){w.update(1/60);for(const e of w.entities)if(e.type==='hazard'||e.type==='enemy')assert.ok(ok(e),page+' '+e.sprite);}}
});
test('Fast Forward doubles the speed and the metres; Golden has nothing that hurts',()=>{
 const w=world(PAGE_MODE);const v=w.director.scale;turnTo(w,'fast');w.rules.left=20;assert.ok(w.director.scale>v*1.9);const d=w.distance;run(w,3);assert.ok(Math.abs(w.distance-d-60)<1);turnTo(w,'plain');assert.ok(w.director.scale<v*1.3);
 const g=world(PAGE_MODE,{patterns});turnTo(g,'golden');for(let i=0;i<60*11;i++){g.update(1/60);assert.ok(!g.entities.some(e=>e.type==='hazard'||e.type==='enemy'));}assert.ok(g.coins>20);
});

// ---- Hot Potato ----
test('Hot Potato: a new weapon every fifteen seconds, all of them before any comes twice',()=>{
 const w=world(POTATO_MODE,{patterns});w.hurt=()=>{};const got=[],at=[];let id=w.weapon.id;for(let i=0;i<60*300;i++){w.update(1/60);if(w.boss){w.boss.vulnerable=true;w.damageBoss(1e9);}if(w.weapon.id!==id){id=w.weapon.id;got.push(id);at.push(w.t);}}
 assert.ok(got.length>=19);assert.equal(new Set(got.slice(0,15)).size,15);at.slice(1).forEach((t,i)=>assert.ok(Math.abs(t-at[i]-POTATO.hold)<.05));assert.equal(w.counts.potatoDrum,w.rules.swaps+(w.rules.next!=null?1:0));
});
test('any weapon can be swapped for any other at any moment, and nothing is lost or left behind',()=>{
 for(const from of WEAPONS)for(const to of WEAPONS){if(from===to)continue;for(const air of [false,true]){const w=world(CLASSIC_MODE,{weapon:from.id});w.hurt=()=>{};
  w.spawn('hazard',1,250);w.entities.at(-1).moveSpeed=0;if(air)w.jump();for(let i=0;i<24;i++){w.fireHeld=i%12<7;w.update(1/60);}w.fireHeld=true;
  assert.ok(w.swapWeapon(to.id));assert.equal(w.weapon,to);assert.equal(w.echoes.length,0);assert.equal(w.throwState,'held');assert.equal(!!w.tools,to.id>=12);assert.ok(!w.boomerang());
  for(let i=0;i<150;i++){if(i===40)w.fireHeld=false;if(i===60)w.fireHeld=true;w.update(1/60);}assert.ok(Number.isFinite(w.y)&&w.y<=FLOOR,from.name+to.name);if(to.id!==8)assert.ok(w.grounded,from.name+to.name);assert.ok(w.shots>0);}}
});
test('outlines still circling when the pencil goes pay out',()=>{const w=world(CLASSIC_MODE,{weapon:11});w.spawn('hazard',0,240);w.entities.at(-1).moveSpeed=0;w.shoot();run(w,.3);assert.equal(w.echoes.length,1);w.swapWeapon(0);assert.equal(w.entities.filter(e=>e.type==='coin').length,3);});

// ---- Ink Shortage ----
test('Ink Shortage: every weapon pays per attack, runs dry when spammed and always recovers',()=>{
 for(const {id,name}of WEAPONS){const w=world(INK_MODE,{weapon:id});w.hurt=()=>{};const full=w.rules.ink;for(let i=0;i<4;i++){w.fireHeld=true;w.update(1/60);w.fireHeld=false;for(let k=0;k<(id===13?20:2);k++)w.update(1/60);}assert.ok(w.rules.ink<full,name);
  run(w,2.5);w.rules.ink=0;w.cooldown=0;const shots=w.shots;w.fireHeld=true;run(w,.05);assert.equal(w.shots,shots,name+' fired on empty');assert.ok(w.counts.inkDry>0);w.fireHeld=false;run(w,INK.cost[id]/INK.trickle+.1);w.fireHeld=true;run(w,.6);w.fireHeld=false;run(w,.3);assert.ok(w.shots>shots,name+' never recovered');}
});
test('smashing splashes ink back and it always reaches him; bosses drip and leak',()=>{
 const w=world(INK_MODE);w.hurt=()=>{};w.rules.ink=20;w.spawn('hazard',1,500);w.destroy(w.entities.at(-1));assert.ok(w.rules.drops.length);run(w,1);assert.equal(w.rules.drops.length,0);assert.ok(w.rules.ink>=20+INK.hazard);
 fight(w);w.rules.ink=5;w.rules.trickle=0;run(w,8);assert.ok(w.counts.inkDrip>=3);assert.ok(w.rules.ink>40);w.rules.spend(0);const n=w.rules.drops.length;w.damageBoss(40);assert.ok(w.rules.drops.length>n);
});

// ---- Doodle Storm ----
test('doodles are finished before they reach him, and pay double when smashed early',()=>{
 for(const weapon of [0,11])for(const scale of [1,2,3.5]){const w=world(DOODLE_MODE,{weapon});w.hurt=()=>{};w.spawn('hazard',0,1160);const e=w.entities.at(-1);e.moveSpeed=430*scale;w.rules.storm=9;w.rules.added(e);until(w,()=>e.sketch>=1,5);assert.ok((entityBox(e).left-PLAYER_X-32)/e.moveSpeed>(weapon?.12:.3),`${weapon} x${scale} at ${e.x}`);}
 for(const [sketch,coins]of [[.4,6],[1,3]]){const w=world(DOODLE_MODE);w.spawn('hazard',0,600);const e=w.entities.at(-1);e.sketch=sketch;w.destroy(e);assert.equal(w.entities.filter(e=>e.type==='coin').length,coins);}
});
// Runs the real course and notes when each obstacle reaches him, and in what weather it appeared.
function course(seed,scale,seconds=100){
 const w=new World({seed,patterns,mode:DOODLE_MODE});w.hurt=()=>{};w.director.scale=scale;w.director.accelerator=-1e9;
 const born=new Map(),seen=new Map();for(let i=0;i<seconds*60;i++){w.bossClock=0;w.update(1/60);for(const e of w.entities)if((e.type==='hazard'||(e.type==='enemy'&&e.id===0))&&!e.prize){if(!born.has(e))born.set(e,!!w.rules.storm);if(e.moveSpeed>0&&!seen.has(e))seen.set(e,i/60+(e.x-150)/e.moveSpeed);}}
 return [...seen].map(([e,t])=>({t,storm:born.get(e),drawn:!!e.doodle,kind:e.doodle?.kind,sketched:e.sketch!=null}));
}
test('calm weather is mostly the ordinary course; a storm draws all of it and more',()=>{
 for(const scale of [1,1.6,2.6]){const all=course(5,scale),calm=all.filter(o=>!o.storm),storm=all.filter(o=>o.storm),share=calm.filter(o=>o.sketched).length/calm.length;
  assert.ok(share>.08&&share<.35,`x${scale}: ${share} sketched when calm`);assert.ok(storm.length>30);assert.ok(storm.every(o=>o.sketched));
  for(const kind of ['drop','shot'])assert.ok(all.some(o=>o.kind===kind),kind);}
});
test('a drawn-in obstacle never arrives on top of another: there is always time between them',()=>{
 for(const scale of [1,1.6,2.6])for(let seed=1;seed<=6;seed++){const all=course(seed,scale);
  for(const a of all.filter(o=>o.drawn))for(const b of all)if(a!==b)assert.ok(Math.abs(a.t-b.t)>.4,`x${scale} seed ${seed}: ${a.kind} ${Math.abs(a.t-b.t).toFixed(2)}s apart`);}
});
test('a shot takes aim while drawing, then flies at where he was',()=>{
 const w=world(DOODLE_MODE);w.hurt=()=>{};w.rules.draw('shot',0,2);const e=w.entities.at(-1),x=e.x;run(w,.4);assert.equal(e.x,x);assert.equal(e.doodle.aim,492);
 until(w,()=>e.x<=240,3);assert.ok(e.y>420&&e.y<=492,String(e.y));
});

test('now and then a star worth a dozen coins is drawn, and it never hurts',()=>{const w=new World({seed:3,patterns,mode:DOODLE_MODE});w.hurt=()=>{};until(w,()=>{w.bossClock=0;return w.entities.some(e=>e.prize);},90);const e=w.entities.find(e=>e.prize),n=w.entities.filter(e=>e.type==='coin').length;assert.equal(e.damage,0);w.destroy(e);assert.equal(w.entities.filter(e=>e.type==='coin').length-n,12);});

test('new mode records are kept apart and survive a reload; old saves are untouched',()=>{const s=freshSave();s.best=400;s.modeRecords[BOSS_RUSH]={best:4,scores:[modeScoreRecord(4,90,4,2)]};const out=normalizeSave(JSON.parse(JSON.stringify(s)));assert.equal(out.best,400);assert.equal(out.modeRecords[BOSS_RUSH].best,4);});
test('every mode sound is on disk',()=>{const game=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8'),names=[...game.matchAll(/S_01(?:1[5-9]|2\d|3\d)_\w+/g)].map(m=>m[0]);assert.ok(new Set(names).size>=25);for(const n of names)assert.ok(fs.existsSync(new URL(`../dist/assets/Sounds/Sfx/${n}.wav`,import.meta.url)),n);});
