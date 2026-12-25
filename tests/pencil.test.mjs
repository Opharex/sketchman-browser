import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,WEAPONS,HAZARDS,PLAYER_X,FLOOR} from '../dist/engine.js';
import {PENCIL,HEAT,pencilPose,orbitAt,swingBox} from '../dist/pencil-swing.js';
import {createBoss,boomerangFlight} from '../dist/boss.js';
import {figure} from '../dist/boss-figure.js';
import {SELECTION_ORDER} from '../dist/player-select.js';import {SKINS} from '../dist/skins.js';
const world=(weapon=11,o={})=>{const w=new World({weapon,seed:5,...o});w.spawnTimer=w.coinTimer=w.nextBoss=1e9;return w;};
const run=(w,s,fps=60)=>{for(let i=0;i<Math.round(s*fps);i++)w.update(1/fps);};
const put=(w,id,x,extra={})=>{w.spawn('hazard',id,x,FLOOR);const e=w.entities.at(-1);Object.assign(e,{moveSpeed:0},extra);return e;};
const coins=w=>w.entities.filter(e=>e.type==='coin').length;
const fight=(kind)=>{const w=world();w.boss=Object.assign(createBoss(0,kind),{x:720,y:412,phase:'fight',vulnerable:true,shoot:99});w.barrelTimer=1e9;return w;};
test('a swing reaches only what is close, and fires nothing',()=>{for(const fps of [20,30,60,120]){const w=world(),near=put(w,2,265),far=put(w,2,430);w.shoot();run(w,.3,fps);assert.equal(near.dead,true,`${fps}`);assert.ok(!far.dead);assert.equal(w.bullets.length,0);assert.equal(w.echoes.length,1);}});
test('what it hits holds its coins, circles, then hunts the next target and both drop',()=>{
 for(const fps of [30,60,120]){const w=world();put(w,0,250);w.shoot();run(w,.3,fps);assert.equal(coins(w),0);assert.equal(w.kills+(w.counts.DestroyedStaticHazard||0),0);
  run(w,3,fps);assert.equal(w.echoes[0].state,'orbit');assert.ok(Math.hypot(w.echoes[0].x-PLAYER_X,w.echoes[0].y-(w.y-74))<130);
  const next=put(w,2,700,{hp:400});run(w,1,fps);assert.equal(next.dead,true);assert.equal(w.echoes.length,0);assert.equal(coins(w),6);assert.equal(w.counts.DestroyedStaticHazard,2);}
});
test('outlines split up over several targets and go back to circling if one vanishes',()=>{
 const w=world();put(w,0,240);put(w,6,270);w.shoot();run(w,.4);assert.equal(w.echoes.length,2);const a=put(w,2,600),b=put(w,2,800);run(w,.35);assert.equal(new Set(w.echoes.map(o=>o.target)).size,2);
 a.dead=true;run(w,.1);assert.ok(w.echoes.some(o=>o.state==='orbit'));run(w,2);assert.ok(b.dead);
});
test('never more than the limit circle, and the extra one still pays out',()=>{const w=world();for(let i=0;i<PENCIL.limit+1;i++){put(w,0,250);w.swing=null;w.cooldown=0;w.shoot();run(w,.25);}assert.equal(w.echoes.length,PENCIL.limit);assert.equal(coins(w)+(w.counts.GotCoin||0),3);});
test('boss bullets can be batted back at him',()=>{const w=fight('shotgun'),hp=w.boss.hp;for(const vy of [-10,0,10])w.enemyBullets.push({x:300,y:420,vx:-300,vy,life:4,w:32,h:32,damage:16,sprite:'BUL_HeliBullet_01',source:'boss'});w.shoot();run(w,.35);assert.equal(w.hp,100);assert.equal(w.echoes.length,3);run(w,1.6);assert.equal(w.boss.hp,hp-3*PENCIL.bossHit.shot);});
test('batting his boomerang makes him draw another and fight on, every time',()=>{
 for(const fps of [30,60])for(const py of [FLOOR]){const w=fight('boomerang');w.boss.hp=w.boss.maxHp=1e6;w.boss.shoot=.1;let batted=0,held=0,lostFrames=0;
  for(let i=0;i<fps*20;i++){w.hp=100;const b=w.enemyBullets.find(b=>b.kind==='boomerang');if(b&&b.x<330&&b.x>200&&w.cooldown<=0&&b.path.out>400)w.shoot();const before=w.counts.pencilHit||0;w.update(1/fps);if((w.counts.pencilHit||0)>before)batted++;
   if(w.boss.lost){lostFrames++;if(figure(w.boss).stick)held++;}assert.ok(w.enemyBullets.filter(b=>b.kind==='boomerang').length<=1);}
  assert.ok(batted>=6,`${batted}`);assert.equal(w.boss.maxHp-w.boss.hp>=PENCIL.bossHit.boomerang*(batted-1),true);assert.ok(w.counts.bossShoot>=batted);assert.ok(held>10&&held<lostFrames,'he visibly pulls out a new one');}
});
test('barrels tumble in during pencil boss fights only, land short of the jeep and hurt him most',()=>{
 const w=fight('smg');w.barrelTimer=.1;run(w,.2);const barrel=w.entities.find(e=>e.tossed);assert.ok(barrel);let land=null;for(let i=0;i<120&&!land;i++){w.update(1/60);if(barrel.y>=FLOOR-.01)land=barrel.x;}assert.ok(land>300&&land<540,`${land}`);
 const hp=w.boss.hp;for(let i=0;i<300&&!barrel.dead;i++){if(barrel.x<285&&w.cooldown<=0)w.shoot();w.update(1/60);}assert.equal(w.hp,100);run(w,1.6);assert.equal(w.boss.hp,hp-PENCIL.bossHit.barrel);
 const other=world(0);other.boss=fight('smg').boss;run(other,6);assert.ok(!other.entities.some(e=>e.tossed));
});
test('poses flow from carry through each swing and home again',()=>{for(const kind of [0,1,2]){let p=null;for(let t=0;t<.6;t+=1/240){const q=pencilPose({t,kind,run:0});if(p){const d=Math.abs(((q[2]-p[2]+540)%360+360)%360-180);assert.ok(d<18,`${kind} ${t} ${d}`);assert.ok(Math.abs(q[1]-p[1])<4);}p=q;}}});
test('priced between Shockwaves and the RPG, with art in every skin',()=>{const at=SELECTION_ORDER.indexOf(11),cost=i=>WEAPONS[SELECTION_ORDER[i]].cost;assert.ok(cost(at-1)<45000&&45000<cost(at+1));for(const s of SKINS)assert.ok(fs.existsSync(new URL(`../dist/pencil/${s.id}.webp`,import.meta.url)),s.id);});
test('Shockwaves overheat when held, recharge for two seconds, and never from steady single shots',()=>{
 for(const fps of [30,60,120]){const w=world(7);w.fireHeld=true;let t=0;while(!w.counts.overheat&&t<9){w.update(1/fps);t+=1/fps;}assert.ok(t>1.8&&t<3.6,`${t}`);const shots=w.shots;run(w,HEAT.recharge-.1,fps);assert.equal(w.shots,shots);assert.equal(w.counts.recharged,undefined);run(w,.3,fps);assert.equal(w.counts.recharged,1);assert.ok(w.shots>shots);}
 const w=world(7);for(let i=0;i<60*30;i++){if(i%72===0)w.shoot();w.update(1/60);}assert.equal(w.counts.overheat,undefined);
 const other=world(0);other.fireHeld=true;run(other,10);assert.equal(other.recharge,0);
});
test('a homing missile with nothing to chase leaves the page smoothly',()=>{for(const fps of [30,60,120])for(let seed=1;seed<12;seed++){const w=world(6,{seed});w.shoot();const b=w.bullets[0];let px=b.x,ang=null;for(let i=0;i<fps*1.5&&w.bullets.length;i++){w.update(1/fps);if(!w.bullets.length)break;assert.ok(b.x>px,`${fps} went backwards at ${b.x}`);px=b.x;assert.ok(Math.abs(Math.hypot(b.vx,b.vy)-1000)<1);}assert.equal(w.bullets.length,0);assert.ok(px>880);}});
