import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,WEAPONS,PLAYER_X,FLOOR,buyWeapon,freshSave,normalizeSave} from '../dist/engine.js';
import {BOOMERANG,boomerangAt,armPose,armPoints,showcase} from '../dist/boomerang-flight.js';
import {SELECTION_ORDER} from '../dist/player-select.js';import {SKINS} from '../dist/skins.js';
const flight=BOOMERANG.wind+BOOMERANG.out+BOOMERANG.back;
function world(options={}){const w=new World({weapon:10,seed:5,...options});w.spawnTimer=w.coinTimer=w.nextBoss=1e9;return w;}
function run(w,seconds,fps=60){for(let i=0;i<Math.round(seconds*fps);i++)w.update(1/fps);}
function target(w,x,hp=1000){w.spawn('hazard',2,x,FLOOR);const e=w.entities.at(-1);Object.assign(e,{h:100,hp,maxHp:hp,moveSpeed:0});return e;}
test('one target is hit once going out and once coming back, and several are pierced',()=>{for(const fps of [30,60,120]){const w=world(),a=target(w,350),b=target(w,600);w.shoot();run(w,BOOMERANG.wind+BOOMERANG.out,fps);assert.equal(a.hp,800,`${fps}`);assert.equal(b.hp,800);run(w,BOOMERANG.back+.05,fps);assert.equal(a.hp,600);assert.equal(b.hp,600);}});
test('only one is ever in the air, and it is always caught, even after jumps',()=>{const events=[],w=world({onEvent:t=>events.push(t)});w.fireHeld=true;for(let i=0;i<600;i++){if(i%47===0)w.jump();w.update(1/60);assert.ok(w.bullets.length<=1);}
 const count=t=>events.filter(e=>e===t).length;assert.ok(count('shoot')-count('boomerangCatch')<=1);assert.ok(count('shoot')>=10);assert.ok(count('shoot')<=Math.ceil(10/flight));});
test('it lands exactly in the raised hand at the current height',()=>{const w=world();w.shoot();run(w,.4);w.jump();let last;for(let i=0;i<60&&w.throwState!=='held';i++){last=w.boomerang();w.update(1/60);}const hand=w.handAt(BOOMERANG.grab);assert.ok(Math.hypot(last.x-hand.x,last.y-hand.y)<12);});
test('a tap just before the catch is remembered, an early one is not',()=>{const w=world();w.shoot();run(w,.2);w.shoot();assert.equal(w.throwQueued,false);run(w,flight-.3);assert.equal(w.throwState,'out');w.shoot();assert.equal(w.throwQueued,true);run(w,.15);assert.equal(w.shots,2);});
test('path is continuous, sweeps low going out and high coming back',()=>{const from={x:200,y:398},home={x:190,y:385},dt=1/240;let p=boomerangAt(0,from,home);let low=0,high=999;for(let t=dt;t<=BOOMERANG.out+BOOMERANG.back;t+=dt){const q=boomerangAt(t,from,home);assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<20);if(q.back)high=Math.min(high,q.y);else low=Math.max(low,q.y);p=q;}assert.ok(low>430&&low<FLOOR);assert.ok(high<390);});
test('arm poses never jump between throw, flight, catch and run',()=>{const poses=[];let run=0;const dt=1/240,total=BOOMERANG.out+BOOMERANG.back;
 for(let t=0;t<BOOMERANG.wind;t+=dt)poses.push(armPose({state:'throw',t,run:run+=dt}));
 for(let t=0;t<total;t+=dt)poses.push(armPose({state:'out',t,left:total-t,run:run+=dt,aim:-30}));
 for(let t=0;t<.5;t+=dt)poses.push(armPose({state:'held',t,fresh:true,run:run+=dt}));
 for(let i=1;i<poses.length;i++){const a=armPoints([0,0],poses[i-1]).hand,b=armPoints([0,0],poses[i]).hand;assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<26,`${i} ${Math.hypot(a[0]-b[0],a[1]-b[1])}`);}});
test('priced and placed between the Shotgun and the Bow, and survives a save',()=>{const cost=id=>WEAPONS[id].cost,at=SELECTION_ORDER.indexOf(10);assert.ok(cost(SELECTION_ORDER[at-1])<cost(10)&&cost(10)<cost(SELECTION_ORDER[at+1]));const s=freshSave();s.coins=20000;assert.ok(buyWeapon(s,10));assert.equal(s.coins,0);const n=normalizeSave(JSON.parse(JSON.stringify(s)));assert.equal(n.selected,10);assert.ok(n.unlocked.includes(10));});
test('every skin has throwing art, and the card preview loops through all states',()=>{const root=new URL('../dist/boomerang/',import.meta.url);for(const s of SKINS)assert.ok(fs.existsSync(new URL(s.id+'.webp',root)),s.id);assert.equal(JSON.parse(fs.readFileSync(new URL('rig.json',root))).shoulders.length,18);const seen=new Set();for(let t=0;t<4;t+=.02)seen.add(showcase(t).state);assert.deepEqual([...seen].sort(),['held','out','throw']);});
