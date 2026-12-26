import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,WEAPONS,FLOOR} from '../dist/engine.js';
// Compared with dragon.the.a(float) and dragon.the.b(int) in the 1.0.5 APK.
const world=(weapon=0)=>{const w=new World({weapon,seed:1});w.spawnTimer=w.coinTimer=w.nextBoss=1e9;return w;},step=(w,n)=>{for(let i=0;i<n;i++)w.update(1/60);};
const GUNS=[0,1,2,3,4,5,6,7],NEW=[10,11,12,13,14];
// The original's arithmetic, one update at a time, from his chest height of 428.
function apk(taps,release=0){let y=428,rise=0,fall=0,count=0,gliding=false;const path=[],tap=()=>{if(++count>=3)gliding=true;else rise=18.5;};tap();for(let n=1;n<900;n++){if(rise>0){rise-=.5;y-=rise;}if(y<428){if(rise===0)fall+=.2;y+=(5.5+fall)/(gliding?4:1);}path.push(Math.min(y,428));if(y>=428)break;if(taps.includes(n))tap();if(n===release)gliding=false;}return path;}
test('every jump, double jump and glide follows the original path to the pixel',()=>{
 for(const [taps,release]of [[[]],[[12]],[[24]],[[36]],[[48]],[[52]],[[24,60]],[[24,80]],[[24,60],90],[[40,50],70]]){const w=world(),want=apk(taps,release);w.jumpHeld=true;w.jump();want.forEach((y,i)=>{w.update(1/60);assert.ok(Math.abs(w.y-64-y)<1e-6,`${taps} frame ${i}: ${w.y-64} ${y}`);if(taps.includes(i+1)){w.jump();w.jumpHeld=true;}if(release===i+1)w.releaseJump();});assert.ok(w.grounded);}
});
test('after a shot in the air there is no jump or glide until he lands',()=>{
 for(const id of GUNS){const w=world(id);w.jump();step(w,12);w.shoot();assert.ok(w.shots);const n=w.jumps;w.jump();w.jump();assert.equal(w.jumps,n,WEAPONS[id].name);assert.ok(!w.gliding);step(w,120);assert.ok(w.grounded);w.jump();assert.equal(w.jumps,1);}
 const g=world();g.jump();step(g,20);g.jump();step(g,20);g.jump();g.jumpHeld=true;assert.ok(g.gliding);g.shoot();g.jump();assert.ok(!g.gliding);
 const floor=world();floor.shoot();floor.jump();step(floor,10);floor.jump();assert.equal(floor.jumps,2,'a shot from the ground costs nothing');
});
test('jumping lets go of the trigger until he lands or fire is pressed again',()=>{
 for(const id of GUNS){const w=world(id);w.fireHeld=true;step(w,5);w.jump();const n=w.shots;while(!w.grounded||w.y<FLOOR)w.update(1/60);assert.equal(w.shots,n,WEAPONS[id].name);step(w,80);assert.ok(w.shots>n,'it starts again on the ground');
  const a=world(id);a.fireHeld=true;step(a,5);a.jump();const m=a.shots;step(a,6);a.fireHeld=false;a.fireHeld=true;step(a,45);assert.ok(a.shots>m,'a new press fires in the air');}
 const c=world(9);c.fireHeld=true;step(c,5);c.jump();const n=c.shots;step(c,40);assert.equal(c.shots,n,'clones too');
});
test('Super Sketchman and the newer weapons are not held to it',()=>{
 for(const id of NEW){const w=world(id);w.hurt=()=>{};w.jump();step(w,12);w.fireHeld=true;step(w,3);w.fireHeld=false;step(w,3);w.jump();assert.equal(w.jumps,2,WEAPONS[id].name);assert.ok(w.firing===false);w.fireHeld=true;w.jump();assert.ok(w.firing);}
 const s=world(8);s.jump();s.fireHeld=true;s.jump();step(s,5);assert.ok(s.shots);
});
test('letting go of jump really ends the glide in the game, not just in the rules',()=>{const game=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');assert.match(game,/else if\(world\.jumpHeld\|\|world\.gliding\)world\.releaseJump\(\)/);});
