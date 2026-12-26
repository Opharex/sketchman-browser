import test from 'node:test';import assert from 'node:assert/strict';
import {World,WEAPONS} from '../dist/engine.js';
// Values recovered from dragon.the / dragon.That in the 1.0.5 APK.
function world(weapon,effects={}){const w=new World({weapon,seed:5,effects});w.spawnTimer=w.coinTimer=w.nextBoss=1e9;w.invincible=1e9;return w;}
function run(w,seconds){for(let i=0;i<Math.round(seconds*60);i++)w.update(1/60);}
function target(w,x,y,hp=1000){w.spawn('hazard',2,x,y);const e=w.entities.at(-1);Object.assign(e,{hp,maxHp:hp,moveSpeed:0});return e;}
test('held fire runs the shot timer at double rate',()=>{for(const weapon of WEAPONS.slice(0,10)){if(weapon.id===7)continue;const w=world(weapon.id);w.fireHeld=true;run(w,6);const expected=6/(weapon.rate/2);assert.ok(Math.abs(w.shots-expected)<=(weapon.id===2?4:2),`${weapon.name} ${w.shots} vs ${expected}`);}});
test('projectile speeds and shotgun spread',()=>{assert.deepEqual(WEAPONS.map(w=>w.speed),[1200,1200,1800,1400,1400,1200,1000,1500,1500,1500,1800,0,0,0,0]);const w=world(1);w.shoot();assert.deepEqual(w.bullets.map(b=>Math.round(b.vy)),[-120,0,120]);});
test('rockets deal 400 at the impact point with no splash radius',()=>{for(const id of [3,6]){const w=world(id,{power:3}),hit=target(w,500,460),near=target(w,600,460);w.shoot();run(w,.6);assert.equal(hit.hp,600,WEAPONS[id].name);assert.equal(near.hp,1000);}});
test('arrow arcs, explodes after 350 ms and throws five 50-damage shards',()=>{const w=world(4);w.shoot();assert.equal(w.bullets[0].vy,-420);run(w,.37);assert.equal(w.bullets.filter(b=>b.kind==='shard').length,5);assert.equal(w.bullets.filter(b=>b.kind==='arrow').length,0);assert.ok(w.bullets.every(b=>b.damage===50));});
test('shockwave waits 150 ms then hits every foe on screen for 200',()=>{const w=world(7),low=target(w,300,460),high=target(w,700,200),far=target(w,900,460);w.shoot();run(w,.1);assert.equal(low.hp,1000);run(w,.1);assert.equal(low.hp,800);assert.equal(high.hp,800);assert.equal(far.hp,1000);run(w,.5);assert.equal(low.hp,800);});
test('Super fires three beams that stop on impact',()=>{const w=world(8),e=target(w,500,460);w.shoot();run(w,.5);assert.equal(e.hp,600);assert.equal(w.bullets.filter(b=>b.x<600).length,0);});
test('shadow clones pierce and damage every frame of contact',()=>{const w=world(9),a=target(w,400,500,5000),b=target(w,600,500,5000);w.shoot();run(w,.6);assert.ok(a.hp<=4800);assert.ok(b.hp<=4800);});
test('mission shot counts per trigger pull',()=>{assert.deepEqual(WEAPONS.map(weapon=>{const w=world(weapon.id);w.shoot();if(weapon.id>10)w.update(1/60);return w.counts.FireWeapon||0;}),[1,3,1,1,1,1,1,1,0,0,1,1,1,1,1]);});
// ---- Shadow Clone, as in the APK ----
const clones=w=>w.bullets.filter(b=>b.kind==='clone'),seen=w=>clones(w).filter(b=>!b.side);
test('one clone is seen; the unseen two settle 60 above and 40 below it',()=>{const w=world(9);w.shoot();assert.equal(seen(w).length,1);run(w,.35);const [a,b,c]=clones(w);assert.ok(Math.abs(b.y-a.y+60)<1&&Math.abs(c.y-a.y-40)<1);});
test('sent off in the air it glides down with him, then runs when he lands; it never tumbles',()=>{
 for(const flips of [0,1])for(const glide of [false,true]){const w=world(9);w.jump();run(w,.3);if(flips||glide)w.jump();run(w,.2);if(glide){w.jump();w.jumpHeld=true;run(w,.05);}w.shoot();const [c]=seen(w);for(let i=0;i<30;i++){w.update(1/60);assert.equal(c.pose,w.grounded?'run':'glide');if(i>18)assert.ok(Math.abs(c.y-(w.y-64))<30,'it keeps to his height');}}});
test('sent off from the ground it runs, and tumbles only when he jumps',()=>{const w=world(9);w.shoot();const [c]=seen(w);run(w,.1);assert.equal(c.pose,'run');w.jump();run(w,.05);assert.equal(c.pose,'roll');});
test('sending a clone never interrupts him: same jump, same flip, same glide',()=>{
 for(const plan of [[],[18],[18,40]]){const path=shoot=>{const w=world(9),out=[];w.jump();w.jumpHeld=true;for(let i=1;i<100;i++){if(plan.includes(i)){w.jump();w.jumpHeld=true;}if(shoot&&(i===10||i===30||i===55))w.shoot();w.update(1/60);out.push([w.y,w.jumps,w.gliding,w.poseTimer,w.rollAfterShot,+w.actionTime.toFixed(4)]);}return out;};assert.deepEqual(path(true),path(false));}
 const w=world(9);w.jump();run(w,.1);w.shoot();w.jump();assert.equal(w.jumps,2,'he can still jump again');});
test('the glide and the flip out of it are announced for sound',()=>{const w=world(0);w.jump();run(w,.3);w.jump();run(w,.3);w.jump();w.jumpHeld=true;run(w,.1);w.releaseJump();assert.equal(w.counts.glide,1);assert.equal(w.counts.glideEnd,1);});
