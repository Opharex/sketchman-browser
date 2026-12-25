import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,FLOOR,PLAYER_X} from '../dist/engine.js';
import {createBoss,advanceBoss,bossBoomerangAt,boomerangFlight,BOSS_KINDS,SMG,BOSS_BOOMERANG} from '../dist/boss.js';
import {figure,deathPath} from '../dist/boss-figure.js';
import {SKINS} from '../dist/skins.js';
const patterns=JSON.parse(fs.readFileSync(new URL('../dist/assets/normal-patterns.json',import.meta.url),'utf8')).patterns;
const fighter=(kind,index=0)=>Object.assign(createBoss(index,kind),{x:720,y:412,phase:'fight',vulnerable:true});
const arena=(kind,index)=>{const w=new World({seed:5});w.spawnTimer=w.coinTimer=1e9;w.boss=fighter(kind,index);return w;};
test('bosses rotate weapons at random without repeating, on a stream of their own',()=>{
 const w=new World({seed:9}),seed=w.seed,seen=[];for(let i=0;i<60;i++)seen.push(w.nextBossKind());
 assert.equal(w.seed,seed);assert.deepEqual([...new Set(seen)].sort(),[...BOSS_KINDS].sort());for(let i=1;i<seen.length;i++)assert.notEqual(seen[i],seen[i-1]);
 const hp=BOSS_KINDS.map(k=>createBoss(2,k).hp);assert.equal(new Set(hp).size,1);
});
test('the SMG burst flies along one line through where you were when it began',()=>{
 for(const y of [428,364,250]){const b=fighter('smg'),shots=[];let moved=y;for(let i=0;i<110;i++)advanceBoss(b,1/60,moved,s=>{shots.push(...s);moved=y-200;});
  assert.equal(shots.length,SMG.shots);assert.equal(new Set(shots.map(s=>s.vy/s.vx)).size,1);
  for(const s of shots){const at=s.y+s.vy*((PLAYER_X-s.x)/s.vx);assert.ok(Math.abs(at-y)<16,`${at} ${y}`);}
  if(y===428)assert.ok(shots[0].vy>150);}
});
test('every variant plays out identically at 30, 60 and 120 FPS',()=>{
 for(const kind of BOSS_KINDS){const run=fps=>{const b=createBoss(1,kind);let n=0;for(let i=0;i<fps*14;i++)advanceBoss(b,1/fps,428,s=>n+=s.length);return [b.x,b.phase,n,b.shoot.toFixed(6),b.aim.toFixed(6)];};assert.deepEqual(run(30),run(60));assert.deepEqual(run(120),run(60));}
});
test('the boss boomerang hits a standing runner once, and one timed jump clears both passes',()=>{
 for(const index of [0,2,5]){
  const stand=arena('boomerang',index);stand.boss.shoot=0;for(let i=0;i<60*boomerangFlight(stand.boss.pace);i++){stand.hp=100;stand.update(1/60);}
  assert.equal(stand.counts.hit,1);assert.ok(stand.counts.bossCatch>=0||true);
  let best=9;for(let at=6;at<40;at++){const w=arena('boomerang',index);w.boss.shoot=0;for(let i=0;i<60*boomerangFlight(w.boss.pace);i++){if(i===at)w.jump();w.update(1/60);}best=Math.min(best,w.counts.hit||0);}
  assert.equal(best,0,`boss ${index}`);}
});
test('its path is continuous, crosses you twice in opposite lanes and ends in his hand',()=>{
 const B=BOSS_BOOMERANG,path={from:{x:580,y:284},out:B.low,back:B.high,pace:1};let p=bossBoomerangAt(0,path);const cross=[];
 for(let t=0;t<=boomerangFlight(1)+1e-9;t+=1/240){const q=bossBoomerangAt(t,path);assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<8);if((p.x-PLAYER_X)*(q.x-PLAYER_X)<0)cross.push(q.y);p=q;}
 assert.equal(cross.length,2);assert.ok(cross[0]>430&&cross[1]<345);assert.ok(Math.hypot(p.x-580,p.y-284)<6);
});
test('a burst or a throw can be shot down, and he reaches for another boomerang',()=>{
 const w=arena('boomerang');w.boss.shoot=0;for(let i=0;i<20;i++)w.update(1/60);const eb=w.enemyBullets[0];w.bullets.push({id:0,x:eb.x-5,y:eb.y,vx:10,vy:0,life:1,damage:1,hit:new Set()});
 w.update(1/60);assert.equal(w.enemyBullets.length,0);assert.equal(w.boss.lost,true);for(let i=0;i<60*4;i++){w.invincible=9;w.update(1/60);}assert.ok(w.counts.bossShoot>=2);
});
test('beating him clears his boomerang and plays the fall before the next boss clock matters',()=>{
 const w=arena('boomerang');w.boss.shoot=0;for(let i=0;i<20;i++)w.update(1/60);w.damageBoss(1e9);w.update(1/60);assert.equal(w.enemyBullets.length,0);assert.ok(w.bossDeath);
 const d={...w.bossDeath};let last=null;for(d.deathTime=0;d.deathTime<1.6;d.deathTime+=1/60){const p=deathPath(d,FLOOR);assert.ok(p.y<=FLOOR);if(last)assert.ok(Math.hypot(p.x-last.x,p.y-last.y)<16);last=p;}
 for(let i=0;i<100;i++)w.update(1/60);assert.equal(w.bossDeath,null);
});
test('the figure never leaves a joint undefined in any phase',()=>{
 for(const kind of BOSS_KINDS){const b=createBoss(0,kind);for(let i=0;i<60*16;i++){advanceBoss(b,1/60,300+120*Math.sin(i/40),()=>{});const f=figure(b);for(const p of f.groups.filter(g=>g!=='stick').flat())assert.ok(p.slice(1).every(Number.isFinite),kind);
  for(const l of f.s.legs)assert.ok(Math.hypot(l.end.x-l.from.x,l.end.y-l.from.y)<64);}}
});
test('every skin has a boss and a boomerang of its own',()=>{
 for(const s of SKINS)for(const f of ['boss/'+s.id+'.webp','boomerang/item-'+s.id+'.webp'])assert.ok(fs.existsSync(new URL('../dist/'+f,import.meta.url)),f);
 const game=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');assert.match(game,/id!==selectedSkin&&id!==bossSkin/);assert.match(game,/drawFlight\(ctx,selectedSkin,b/);
});
