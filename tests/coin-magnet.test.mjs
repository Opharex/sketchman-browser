import test from 'node:test';import assert from 'node:assert/strict';
import {World,PLAYER_X,FLOOR} from '../dist/engine.js';import {MAGNET} from '../dist/coin-magnet.js';
const world=()=>{const w=new World({seed:4,effects:{magnet:true}});w.spawnTimer=w.coinTimer=w.nextBoss=1e9;return w;};
test('a big drop hangs in view, then every coin arrives one after another without a jerk',()=>{for(const fps of [30,60,120]){
 const w=world();w.dropBossCoins({x:560,y:412});const coins=w.entities.filter(e=>e.type==='coin'),n=coins.length,at=[];assert.equal(n,22);let worst=0,prev=new Map();
 for(let i=0;i<fps*4;i++){const before=w.counts.GotCoin||0;w.update(1/fps);for(const e of coins)if(!e.dead){const p=prev.get(e);if(p&&!e.burst&&p.settled)worst=Math.max(worst,Math.hypot(e.x-p.x-p.dx,e.y-p.y-p.dy)*fps);prev.set(e,{x:e.x,y:e.y,dx:p?e.x-p.x:0,dy:p?e.y-p.y:0,settled:!!p&&!e.burst});}for(let k=before;k<(w.counts.GotCoin||0);k++)at.push(i/fps);}
 assert.equal(at.length,n);assert.ok(at[0]>.4&&at[0]<1,`first after ${at[0]}`);assert.ok(at.at(-1)-at[0]>.2,'a stream, not a lump');assert.ok(at.at(-1)<1.7,`last after ${at.at(-1)}`);assert.ok(worst<900,`speed changes smoothly: ${worst}`);}});
test('caught coins still arrive while he jumps about, and count if he falls',()=>{const w=world();w.dropBossCoins({x:560,y:412});for(let i=0;i<240;i++){if(i%25===0)w.jump();w.update(1/60);}assert.equal(w.counts.GotCoin,22);
 const v=world();v.dropBossCoins({x:560,y:412});for(let i=0;i<30;i++)v.update(1/60);const caught=v.entities.filter(e=>e.pull).length;assert.ok(caught>5);v.hurt(1e6);assert.equal(v.counts.GotCoin,caught);});
