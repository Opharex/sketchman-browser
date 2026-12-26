import {BULLET_DAMAGE} from '../dist/engine.js';
import {burstLayout} from '../dist/coin-burst.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {World,FLOOR,PLAYER_X,WEAPONS,normalizeSave,freshSave,buyWeapon} from '../dist/engine.js';
import {COIN_VALUES,COIN_BOOST_DURATION,coinTierFromRoll,coinPayout} from '../dist/coin-system.js';
function tick(w,seconds){for(let i=0;i<Math.ceil(seconds*120);i++)w.update(1/120);}
test('double jump and a held third press glide, then reset on landing',()=>{const w=new World({seed:1});w.spawnTimer=100;w.jump();assert.equal(w.jumps,1);tick(w,.2);w.jump();assert.equal(w.jumps,2);tick(w,.3);w.jump();w.jumpHeld=true;tick(w,.7);assert.equal(w.gliding,true);assert.ok(w.vy<180);w.releaseJump();tick(w,2);assert.equal(w.y,FLOOR);assert.equal(w.jumps,0);});
test('simultaneous jump and held fire produce airborne shots',()=>{const w=new World({seed:1});w.jump();w.fireHeld=true;tick(w,.7);assert.ok(w.shots>=2);assert.ok(w.bullets.length>0);assert.ok(w.y<FLOOR);});
test('pistol bullets destroy a crate and emit combat event',()=>{const events=[];const w=new World({seed:2,onEvent:(...e)=>events.push(e)});w.spawnTimer=100;w.coinTimer=100;w.spawn('hazard',0,700,484);w.fireHeld=true;tick(w,1);assert.ok(events.some(e=>e[0]==='DestroyedStaticHazard'));});
test('every hit lands, as in the APK, and death ends motion',()=>{const w=new World();w.hurt(30);w.hurt(30);assert.equal(w.hp,40);w.hurt(100);assert.equal(w.dead,true);const d=w.distance;tick(w,1);assert.equal(w.distance,d);});
test('damage matches the APK 30-health scale: six bullets, two knives or two jet rams',()=>{
 const shots=new World();for(let i=0;i<5;i++)shots.hurt(BULLET_DAMAGE);assert.equal(shots.dead,false);shots.hurt(BULLET_DAMAGE);assert.equal(shots.dead,true);
 const w=new World();w.spawn('enemy',0,900);w.spawn('enemy',1,900);assert.deepEqual(w.entities.map(e=>[e.hp,Math.round(e.damage*30/100)]),[[50,20],[50,25]]);
});
test('enemy coin drops use the APK counts and ring, centred on the enemy',()=>{
 const w=new World({effects:{blood:true}});w.spawnTimer=w.coinTimer=1e9;w.spawn('enemy',0,700);const e=w.entities[0];w.destroy(e);
 const coins=w.entities.filter(c=>c.type==='coin');assert.equal(coins.length,4);
 for(const c of coins){assert.equal(c.x,700);assert.equal(c.y-c.h/2,e.y-e.h/2);assert.ok(c.burst.speed>=.37&&c.burst.speed<.46);}
 const ring=burstLayout(8,()=>0);assert.equal(ring.length,8);assert.ok(ring[6].speed>ring[0].speed+.17);
});
test('extra life revives only once',()=>{const w=new World({effects:{life:true}});w.hurt(200);assert.equal(w.dead,false);assert.equal(w.hp,100);assert.equal(w.reviveUsed,true);w.invincible=0;w.hurt(200);assert.equal(w.dead,true);});
test('coins collect once and double coins increases wallet',()=>{const w=new World({seed:1,effects:{doubleCoins:true}});w.spawn('coin',0,PLAYER_X+2,FLOOR-35);w.update(1/120);assert.equal(w.coins,2);w.update(1/120);assert.equal(w.coins,2);});
test('boss spawns at 750m and death throws coins',()=>{const w=new World({effects:{headstart:749.99}});w.update(1/120);assert.ok(w.boss);tick(w,12);w.damageBoss(10000);assert.equal(w.boss,null);assert.equal(w.entities.filter(e=>e.burst).length,22);assert.equal(w.bossCount,1);});
test('all weapons have distinct projectiles or firing characteristics',()=>{for(const weapon of WEAPONS.slice(0,11)){const w=new World({weapon:weapon.id});w.shoot();assert.equal(w.bullets.length,[1,3,1,1,1,1,1,1,3,3,1][weapon.id]);assert.equal(w.bullets[0].damage,weapon.damage);assert.ok(w.bullets[0].vx>0);}});
test('weapon unlock is atomic, prevents overspending, persists selection',()=>{const s=freshSave();assert.equal(buyWeapon(s,2),false);assert.equal(s.coins,0);s.coins=10000;assert.equal(buyWeapon(s,2),true);assert.equal(s.coins,0);assert.ok(s.unlocked.includes(2));assert.equal(s.selected,2);assert.equal(buyWeapon(s,2),true);assert.equal(s.coins,0);});
test('malformed save falls back and invalid selections normalize',()=>{assert.equal(normalizeSave(null).coins,0);const s=normalizeSave({version:1,coins:-50,unlocked:[99,1,1],selected:9});assert.equal(s.coins,0);assert.deepEqual(s.unlocked,[0,1]);assert.equal(s.selected,0);});
test('same seed has reproducible obstacle sequences',()=>{const a=new World({seed:17}),b=new World({seed:17});for(const w of [a,b]){w.invincible=100;tick(w,20);}assert.deepEqual(a.entities,b.entities);assert.equal(a.distance,b.distance);});
test('simulation outcomes stay consistent at 30 and 120 FPS',()=>{const a=new World({seed:19}),b=new World({seed:19});a.spawnTimer=b.spawnTimer=100;a.coinTimer=b.coinTimer=100;for(let i=0;i<300;i++)a.update(1/30);for(let i=0;i<1200;i++)b.update(1/120);assert.ok(Math.abs(a.distance-b.distance)<.1);});

test('rarer green/red coin tiers are deterministic and preserve the original hazard RNG',()=>{
 assert.deepEqual(COIN_VALUES,[1,5,10]);
 assert.equal(coinTierFromRoll(0),2);assert.equal(coinTierFromRoll(.0199),2);
 assert.equal(coinTierFromRoll(.02),1);assert.equal(coinTierFromRoll(.0999),1);
 assert.equal(coinTierFromRoll(.1),0);assert.equal(coinTierFromRoll(.99),0);
 const a=new World({seed:1234}),b=new World({seed:1234});
 for(let i=0;i<120;i++)a.spawn('coin',0,900,300);
 assert.equal(a.seed,b.seed,'Special coins cannot shift original pattern/obstacle RNG');
 assert.deepEqual(a.entities.map(e=>e.id),(()=>{for(let i=0;i<120;i++)b.spawn('coin',0,900,300);return b.entities.map(e=>e.id);})());
 const tallies=a.entities.reduce((x,e)=>(x[e.id]++,x),[0,0,0]);
 assert.ok(tallies[0]>tallies[1]*3);assert.ok(tallies[1]>tallies[2]);
});
test('green and red coins pay 5/10 across shop-only, pickup-only and combined x4',()=>{
 for(const [shop,boost,mult] of [[false,false,1],[true,false,2],[false,true,2],[true,true,4]]){
  const w=new World({seed:13,effects:{doubleCoins:shop}});w.spawnTimer=w.coinTimer=1e9;
  if(boost)w.coinBoostTimer=COIN_BOOST_DURATION;
  for(const [tier,value] of [[1,5],[2,10]]){
   w.spawn('coin',tier,PLAYER_X+1,FLOOR-35);
   assert.equal(w.entities.at(-1).value,value);
   w.update(1/120);
  }
  assert.equal(w.coins,15*mult);
  assert.equal(coinPayout(0,shop,boost),mult);
  assert.equal(coinPayout(1,shop,boost),5*mult);
  assert.equal(coinPayout(2,shop,boost),10*mult);
 }
});
test('coin boost applies for 15 active seconds, refreshes rather than stacking itself, and expires cleanly',()=>{
 const w=new World({seed:33,effects:{doubleCoins:true}});w.spawnTimer=w.coinTimer=1e9;
 w.spawn('coinBoost',0,PLAYER_X+1,FLOOR-35);w.update(1/120);
 assert.ok(w.coinBoostTimer>14.9);
 w.spawn('coin',2,PLAYER_X+1,FLOOR-35);w.update(1/120);
 assert.equal(w.coins,40);
 for(let i=0;i<6*120;i++)w.update(1/120);
 w.spawn('coinBoost',0,PLAYER_X+1,FLOOR-35);w.update(1/120);
 assert.ok(w.coinBoostTimer>14.9&&w.coinBoostTimer<=15);
 for(let i=0;i<16*120;i++)w.update(1/120);
 assert.equal(w.coinBoostTimer,0);
 w.spawn('coin',1,PLAYER_X+1,FLOOR-35);w.update(1/120);
 assert.equal(w.coins,50,'After expiry, the permanent shop x2 still works');
});
test('tutorial coin spawns always stay original, with no random rare coins',()=>{
 const w=new World({mode:'oops_all_bombs',tutorial:true,seed:44});
 for(let i=0;i<50;i++)w.spawn('coin',0,800,320);
 assert.ok(w.entities.every(e=>e.type==='coin'&&e.value===1&&e.id===0));
});

test('magnet captures fast coins ahead and behind without a trailing orbit at 30, 60 or 120 FPS',()=>{
 for(const fps of [30,60,120]){
  const events=[];
  const w=new World({seed:303,effects:{magnet:true,doubleCoins:true},onEvent:(...e)=>events.push(e)});
  w.spawnTimer=w.coinTimer=w.nextBoss=1e9;
  w.coinBoostTimer=COIN_BOOST_DURATION;
  w.spawn('coin',1,PLAYER_X+430,180);
  w.spawn('coin',2,PLAYER_X-255,130);
  for(const e of w.entities)e.moveSpeed=1750; // Faster than the old magnet could pull.
  const coins=[...w.entities];
  for(let i=0;i<fps*1.6;i++)w.update(1/fps);
  assert.ok(coins.every(e=>e.magnetized),`Every coin must latch at ${fps} FPS`);
  assert.equal(w.coins,60,`Green x4 + red x4 must be collected at ${fps} FPS`);
  assert.equal(w.entities.filter(e=>e.type==='coin').length,0,`No orbiting coins at ${fps} FPS`);
  assert.equal(events.filter(e=>e[0]==='GotCoin').length,2,'No coin pays twice');
 }
});
test('magnet holds onto a distant coin even after a sudden jump changes the target height',()=>{
 const w=new World({seed:91,effects:{magnet:true}});
 w.spawnTimer=w.coinTimer=w.nextBoss=1e9;
 w.spawn('coin',2,PLAYER_X+395,100);
 const coin=w.entities.at(-1);coin.moveSpeed=1600;
 w.jump();
 w.update(1/60);
 assert.equal(coin.magnetized,true);
 // Let the player keep changing elevation while the coin is on its way.
 for(let i=0;i<9;i++)w.update(1/60);
 w.jump();
 for(let i=0;i<120;i++)w.update(1/60);
 assert.equal(w.coins,10);
 assert.ok(!w.entities.includes(coin),'The magnet cannot leave a follower behind');
});
test('without magnet, distant coins retain the original scroll behavior',()=>{
 const w=new World({seed:93});
 w.spawnTimer=w.coinTimer=w.nextBoss=1e9;
 w.spawn('coin',2,PLAYER_X+400,120);
 const coin=w.entities.at(-1);coin.moveSpeed=1200;
 w.update(1/60);
 assert.equal(coin.magnetized,undefined);
 assert.ok(Math.abs(coin.x-(PLAYER_X+380))<.01);
 assert.equal(w.coins,0);
});
