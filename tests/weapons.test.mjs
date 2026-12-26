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
// ---- Shadow Clone ----
const {clonePose,CLONE}=await import('../dist/shadow-clone.js');
const flying=w=>w.bullets.filter(b=>b.kind==='clone');
test('three clones leave together, and on the ground they run without ever running on air',()=>{const w=world(9);w.shoot();assert.equal(flying(w).length,3);for(let i=0;i<30;i++){w.update(1/60);for(const b of flying(w)){assert.ok(b.y<=CLONE.ground);assert.equal(clonePose(b)==='run',b.y>=CLONE.ground-3);}if(i===4)w.jump();}
 assert.ok(w.y<492-60);assert.ok(flying(w).every(b=>b.role||b.y===CLONE.ground),'the leader ignores his jump');});
test('a clone sent from a glide glides on level after he stops',()=>{const w=world(9);w.jump();run(w,.35);w.jump();run(w,.3);w.jump();w.jumpHeld=true;run(w,.05);assert.ok(w.gliding);w.shoot();assert.ok(!w.gliding);const lead=flying(w)[0],y=lead.y;for(let i=0;i<30;i++){w.update(1/60);assert.equal(clonePose(lead),'glide');assert.equal(lead.y,y);}assert.ok(w.y>y+64+40);});
test('a clone sent from a flip flips until it touches down',()=>{const w=world(9);w.jump();run(w,.35);w.jump();run(w,.1);w.shoot();for(let i=0;i<25;i++){w.update(1/60);for(const b of flying(w))assert.equal(clonePose(b),b.y>=CLONE.ground-3?'run':'roll');}});
test('the outer two hunt what the leader would miss, one each',()=>{const w=world(9),a=target(w,500,200,50),b=target(w,700,300,50);w.shoot();run(w,.6);assert.ok(a.hp<=0&&b.hp<=0);});
test('the glide and the flip out of it are announced for sound',()=>{const w=world(0);w.jump();run(w,.3);w.jump();run(w,.3);w.jump();w.jumpHeld=true;run(w,.1);w.releaseJump();assert.equal(w.counts.glide,1);assert.equal(w.counts.glideEnd,1);});
