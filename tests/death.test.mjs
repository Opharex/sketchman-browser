import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,WEAPONS,HAZARDS,FLOOR,PLAYER_X} from '../dist/engine.js';
import {Death,DEATHS,GEAR,SCALE,causeOf} from '../dist/death.js';import {SKINS} from '../dist/skins.js';
const game=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const play=(o,fps=60)=>{const said=[],d=new Death({seed:3,event:n=>said.push(n),...o});let v=430,frames=[];for(let i=0;i<Math.ceil(d.length*fps);i++){d.step(1/fps,Math.max(0,v));v-=900/fps;frames.push(d.figure());}return {d,said,frames};};
test('every ending with every weapon stays on the page, whole and settled, on the ground or in the air',()=>{
 for(const cause in DEATHS)for(const w of WEAPONS)for(const y of [FLOOR,230]){const {d,frames}=play({cause,weapon:w.id,y,grounded:y===FLOOR,vy:-200}),tag=`${cause} ${w.name} ${y}`;
  for(const f of frames)for(const p of [f.hip,f.neck,f.skull,f.near.end,f.far.end,f.legs[0].end,f.legs[1].end]){assert.ok(Number.isFinite(p.x+p.y),tag);const x=PLAYER_X+p.x*SCALE;assert.ok(x>-25&&x<760,`${tag} x ${x}`);if(cause!=='pit')assert.ok(y+p.y*SCALE<FLOOR+8,`${tag} under the floor ${y+p.y*SCALE}`);}
  assert.ok(d.length>1.3&&d.length<3.1,`${tag} ${d.length}`);assert.ok(d.bits.length<=150&&d.marks.length<=40);
  if(!['erase','pit','zap'].includes(cause)){const a=frames.at(-1).hip,b=frames.at(-4).hip;assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<9,`${tag} still moving at the end`);}}});
test('the same death looks the same at any frame rate',()=>{for(const cause in DEATHS){const a=play({cause,weapon:4},60),b=play({cause,weapon:4},120),f=a.d.figure().hip,g=b.d.figure().hip;assert.ok(Math.hypot(f.x-g.x,f.y-g.y)<45,`${cause} ${f.x-g.x} ${f.y-g.y}`);}});
test('nothing pops from one place to another once it is under way',()=>{for(const cause of ['tumble','blast','slice','slash','shot','spin','erase']){const {frames}=play({cause,weapon:0},120);for(let i=12;i<frames.length;i++){const a=frames[i].hip,b=frames[i-1].hip;assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<15,`${cause} frame ${i} ${Math.hypot(a.x-b.x,a.y-b.y)}`);}}});
test('what kills him decides how he goes',()=>{
 assert.deepEqual(HAZARDS.map(h=>causeOf({type:'hazard',id:h.id})),['tumble','tumble','pop','blast','slice','blast','tumble','zap','pop','pop']);assert.equal(causeOf({type:'enemy',id:0}),'slash');assert.equal(causeOf({type:'enemy',id:1}),'tumble');
 for(const h of HAZARDS){const w=new World({seed:3});w.spawnTimer=w.coinTimer=w.nextBoss=1e9;w.hp=1;w.spawn('hazard',h.id,PLAYER_X,FLOOR-20);w.update(1/60);assert.ok(w.dead,h.sprite);assert.equal(w.death.cause,causeOf({type:'hazard',id:h.id}));}
 const s=new World({seed:3});s.spawnTimer=s.coinTimer=s.nextBoss=1e9;s.hp=1;s.enemyBullets.push({x:160,y:430,vx:-300,vy:0,life:1,w:20,h:12,damage:16});s.update(1/60);assert.equal(s.death.cause,'shot');
 const r=new World({effects:{life:true}});r.hurt(500,'blast');assert.equal(r.death,null);assert.equal(r.dead,false);r.invincible=0;r.hurt(500,'blast');assert.equal(r.death.cause,'blast');});
test('each weapon has its own part, and every sound exists',()=>{
 assert.equal(GEAR.length,WEAPONS.length);const stuck=play({cause:'tumble',weapon:11}).d.gear;assert.ok(stuck.stuck!=null);assert.ok(play({cause:'spin',weapon:10}).said.includes('deathBonk'));assert.ok(play({cause:'tumble',weapon:1}).said.includes('deathGunShot'));assert.ok(play({cause:'slice',weapon:9}).d.ghosts.length>10);assert.ok(play({cause:'shot',weapon:8}).d.gear.down);
 const used=new Set();for(const cause in DEATHS)for(const w of WEAPONS)for(const n of play({cause,weapon:w.id}).said)used.add(n);
 for(const n of used)assert.match(game,new RegExp(`${n}:\\[`),n);for(const [,f]of game.matchAll(/'(S_01\d\d_\w+|S_009\d_\w+)'/g))assert.ok(fs.existsSync(new URL(`../dist/assets/Sounds/Sfx/${f}.wav`,import.meta.url)),f);
 for(const s of SKINS)assert.ok(fs.existsSync(new URL(`../dist/boss/${s.id}.webp`,import.meta.url)),s.id);});
test('the run ends when the scene does, and a tap can move it along',()=>{assert.match(game,/world\.deathTime>\(world\.death\?\.length\?\?1\.25\)\)finishRun\(\)/);assert.match(game,/if\(world\.deathTime>\.7\)finishRun\(\);return true/);});
test('a gap throws him up through the page once, then takes him for good',()=>{for(const y of [FLOOR+120,FLOOR+60]){const {d,said,frames}=play({cause:'pit',y,grounded:false,weapon:2});const top=Math.min(...frames.map(f=>y+f.hip.y*SCALE));assert.ok(top<FLOOR-110&&top>120,`${top}`);assert.equal(d.gone,1);for(const n of ['deathSplit','deathFall','deathGone'])assert.equal(said.filter(s=>s===n).length,1,n);}});
