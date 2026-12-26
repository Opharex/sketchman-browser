import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,WEAPONS,FLOOR} from '../dist/engine.js';
// Compared with dragon.the.a(float) and dragon.the.b(int) in the 1.0.5 APK.
const world=(weapon=0)=>{const w=new World({weapon,seed:1});w.spawnTimer=w.coinTimer=w.nextBoss=1e9;return w;},step=(w,n)=>{for(let i=0;i<n;i++)w.update(1/60);};
const GUNS=[0,1,2,3,4,5,6,7];
// The original's arithmetic, one update at a time, from his chest height of 428.
function apk(taps,release=0){let y=428,rise=0,fall=0,count=0,gliding=false;const path=[],tap=()=>{if(++count>=3)gliding=true;else rise=18.5;};tap();for(let n=1;n<900;n++){if(rise>0){rise-=.5;y-=rise;}if(y<428){if(rise===0)fall+=.2;y+=(5.5+fall)/(gliding?4:1);}path.push(Math.min(y,428));if(y>=428)break;if(taps.includes(n))tap();if(n===release)gliding=false;}return path;}
test('every jump, double jump and glide follows the original path to the pixel',()=>{
 for(const [taps,release]of [[[]],[[12]],[[24]],[[36]],[[48]],[[52]],[[24,60]],[[24,80]],[[24,60],90],[[40,50],70]]){const w=world(),want=apk(taps,release);w.jumpHeld=true;w.jump();want.forEach((y,i)=>{w.update(1/60);assert.ok(Math.abs(w.y-64-y)<1e-6,`${taps} frame ${i}: ${w.y-64} ${y}`);if(taps.includes(i+1)){w.jump();w.jumpHeld=true;}if(release===i+1)w.releaseJump();});assert.ok(w.grounded);}
});
test('holding fire keeps firing through a jump, a flip and a glide, and costs none of them',()=>{
 for(const {id,name}of WEAPONS.filter(w=>w.id<10)){const w=world(id);w.fireHeld=true;step(w,5);w.jump();w.jumpHeld=true;const n=w.shots;step(w,id===8?45:30);assert.ok(w.shots>n,name+' stopped in the air');if(id===8)continue;
  w.jump();assert.equal(w.jumps,2,name+' lost his double jump');step(w,20);w.jump();assert.ok(w.gliding,name);const m=w.shots;step(w,34);assert.ok(w.shots>m,name+' stopped in the glide');assert.ok(w.gliding,name+' fell out of his glide');}
});
test('no weapon takes away a jump or a glide, however the shot is fired',()=>{
 for(const {id,name}of WEAPONS.filter(w=>w.id!==8)){const w=world(id);w.hurt=()=>{};w.jump();step(w,10);w.shoot();step(w,8);w.jump();assert.equal(w.jumps,2,name);step(w,8);w.shoot();step(w,8);w.jump();assert.ok(w.gliding,name);}
 for(const id of GUNS){const w=world(id);w.jump();step(w,18);w.jump();step(w,18);w.jump();w.jumpHeld=true;step(w,30);w.shoot();step(w,3);assert.ok(w.gliding,WEAPONS[id].name+' keeps gliding');}
});
test('letting go of jump really ends the glide in the game, not just in the rules',()=>{const game=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');assert.match(game,/else if\(world\.jumpHeld\|\|world\.gliding\)world\.releaseJump\(\)/);});
