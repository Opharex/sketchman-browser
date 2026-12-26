import test from 'node:test';
import assert from 'node:assert/strict';
import {SCARVES,hasScarf,frameTie,cellTie,figureTie,scarfLine,blow} from '../dist/scarf.js';
import {SKINS} from '../dist/skins.js';
import {SWOOSH} from '../dist/boomerang-art.js';
test('Every scarf belongs to a real skin, and no other skin gets one',()=>{
 for(const id of Object.keys(SCARVES))assert.ok(SKINS.some(s=>s.id===id));
 for(const {id} of SKINS){assert.ok(SWOOSH[id],id);assert.equal(!!frameTie(id,'CHR_Run_01'),hasScarf(id));}
});
test('It is tied to him in every running, jumping, gliding and rolling frame, and with every drawn-arm weapon',()=>{
 for(const id of Object.keys(SCARVES)){
  for(const [n,c] of [['Run',17],['Jump',14],['Glide',2],['Roll',7],['RunNGun',17]])for(let i=1;i<=c;i++){const p=frameTie(id,`CHR_${n}_${String(i).padStart(2,'0')}`);assert.ok(p&&Math.abs(p.x)<66&&Math.abs(p.y)<72,id+n+i);}
  for(let i=0;i<18;i++)assert.ok(cellTie(id,i,132,143));
  assert.equal(frameTie(id,'CHR_SuperSketchman_01'),null);
  assert.ok(figureTie(id,{x:0,y:-100},-Math.PI/2,{x:0,y:-120,a:0}).x<0);
 }
});
test('It streams behind him, hangs when he rises, keeps its length and never sinks through the floor',()=>{
 const end=h=>scarfLine(50,{t:1,heading:h,flutter:0}).at(-1);
 assert.ok(end(0).x<-45);assert.ok(end(.7).y>end(0).y+15);assert.ok(end(-.7).y<end(0).y-15);
 for(let t=0;t<3;t+=.05){const p=scarfLine(50,{t,heading:1.4,floor:12});for(const q of p)assert.ok(q.y<=12.001);for(let i=1;i<p.length;i++)assert.ok(Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y)<50/12+.01);}
 blow(0,0);blow(.1,-900);assert.ok(scarfLine(50,{t:1,flutter:0}).at(-1).y>end(0).y);
});
