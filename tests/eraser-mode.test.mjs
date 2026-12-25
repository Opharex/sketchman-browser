import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,FLOOR,PLAYER_X} from '../dist/engine.js';
import {ERASER_MODE,CLASSIC_MODE} from '../dist/game-modes.js';
import {coinPayout} from '../dist/coin-system.js';
import {SWIPE_SPEED,GROUND_SPEED,PIT_DAMAGE,SWIPE_DAMAGE} from '../dist/eraser-course.js';
const patterns=JSON.parse(fs.readFileSync(new URL('../dist/assets/normal-patterns.json',import.meta.url),'utf8')).patterns;
const quiet=Array.from({length:120},()=>({duration:3000,events:[]}));
const world=(o={})=>{const w=new World({seed:3,patterns:quiet,mode:ERASER_MODE,...o});return w;};
// A plain reflex player: jumps at the lip, again if still over a gap, and over low swipes.
function reflex(w){const c=w.course,v=GROUND_SPEED*w.director.scale,s=c.swipe;
 if(w.grounded){if(c.gaps.some(g=>g.x>PLAYER_X&&g.x-PLAYER_X<v*.06))w.jump();else if(s?.lane==='low'&&s.t>=s.warn&&s.x>150&&s.x-280<SWIPE_SPEED*.2)w.jump();}
 else if(w.vy>=0&&w.y<=FLOOR+20&&w.jumps<2&&w.y>FLOOR-60&&c.over(PLAYER_X+v*(FLOOR-w.y)/600,-10))w.jump();}
test('every gap and swipe can be cleared by reflexes alone, however fast it gets',()=>{
 for(const scale of [1,1.5,2.2])for(let seed=1;seed<=4;seed++){const w=world({seed});w.director.scale=scale;w.director.accelerator=-1e9;
  for(let i=0;i<60*150;i++){w.bossClock=0;reflex(w);w.update(1/60);}
  assert.ok(w.course.sets>12);assert.equal(w.counts.pit||0,0,`x${scale} seed ${seed}`);assert.equal(w.counts.hit||0,0,`x${scale} seed ${seed}`);}
});
test('falling costs health once, then springs him back with a jump to spare',()=>{
 const w=world();w.bossClock=-1e9;let i=0;while(!w.counts.pit&&i++<1200)w.update(1/60);assert.equal(w.hp,100-PIT_DAMAGE);assert.equal(w.jumps,1);
 let peak=w.y;for(let k=0;k<50;k++){w.update(1/60);peak=Math.min(peak,w.y);}assert.ok(peak<FLOOR-90);for(let k=0;k<90;k++)w.update(1/60);assert.equal(w.counts.pit,1);
});
test('a last life lost in a gap keeps falling and ends the run',()=>{
 const w=world();w.hp=10;for(let i=0;i<1200&&!w.dead;i++)w.update(1/60);assert.ok(w.dead);for(let i=0;i<60;i++)w.update(1/60);assert.ok(w.y>FLOOR+60);
});
test('low swipes catch a runner who stays down, high ones only a runner who jumps',()=>{
 for(const [lane,jump,hits]of [['low',false,1],['high',false,0],['high',true,1]]){const w=world();w.course.steps=[];w.course.swipe={lane,warn:.5,t:0,x:1180};for(let i=0;i<120;i++){if(jump&&i===66)w.jump();w.update(1/60);}
  assert.equal(w.counts.hit||0,hits,lane+jump);if(hits)assert.equal(w.hp,100-SWIPE_DAMAGE);}
});
test('bosses wait for whole ground, and no gap opens while one is here',()=>{
 for(let seed=1;seed<5;seed++){const w=world({seed,patterns});w.hurt=()=>{};let met=0;for(let i=0;i<60*120;i++){w.update(1/60);if(w.boss){met++;assert.equal(w.course.gaps.length,0);assert.equal(w.course.swipe,null);}}assert.ok(met>600);}
});
test('Classic never sees the eraser',()=>{const w=world({mode:CLASSIC_MODE,patterns});assert.equal(w.course,null);});
test('an Eraser boss drops fifty coins worth exactly fifty, even with Blood',()=>{
 for(const effects of [{},{blood:true}]){const w=world({effects});w.boss={x:720,y:412,hp:1,maxHp:1,vulnerable:true};w.damageBoss(9);
  const coins=w.entities.filter(e=>e.type==='coin');assert.equal(coins.length,50);assert.equal(coins.reduce((n,c)=>n+coinPayout(c.id),0),50);}
});
