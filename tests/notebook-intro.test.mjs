import {createNotebookIntro} from '../dist/notebook-intro.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {INTRO_ART,INTRO_SOUNDS,INTRO_CUES,INTRO_SECONDS,FLIP_TIMES,STORY_PAGES,LANDED,heroPose,sheetProfile} from '../dist/notebook-intro.js';
const dist=new URL('../dist/',import.meta.url),game=fs.readFileSync(new URL('game.js',dist),'utf8');
const sprites=JSON.parse(fs.readFileSync(new URL('assets/sprites.json',dist)));
test('Notebook intro art, sounds and flipbook sprites all exist',()=>{
 for(const url of [...Object.values(INTRO_ART),...INTRO_SOUNDS])assert.ok(fs.existsSync(new URL(url,dist)),url);
 for(let k=0;k<STORY_PAGES;k++)assert.ok(sprites[heroPose(k).name],heroPose(k).name);
});
test('Pages flip in order, faster as it goes, and the intro stays short',()=>{
 for(let i=1;i<FLIP_TIMES.length;i++)assert.ok(FLIP_TIMES[i]>FLIP_TIMES[i-1]);
 assert.ok(FLIP_TIMES[1]-FLIP_TIMES[0]>FLIP_TIMES[12]-FLIP_TIMES[11]);
 assert.ok(LANDED>FLIP_TIMES.at(-1)&&INTRO_SECONDS<6.5);
 for(const [at]of INTRO_CUES)assert.ok(at>=0&&at<INTRO_SECONDS);
});
test('A page starts flat on the pad and ends flat beyond the binding',()=>{
 const start=sheetProfile(0).at(-1),end=sheetProfile(1).at(-1);
 assert.ok(Math.abs(start.y-1)<1e-6&&Math.abs(start.z)<1e-6);assert.ok(Math.abs(end.y+1)<1e-6&&Math.abs(end.z)<1e-6);
 assert.ok(sheetProfile(.5).at(-1).z>.6);
});
test('The notebook opens on a tap or key, can be skipped, and hands over to the menu',()=>{
 assert.match(game,/if\(opened\)\{intro\.skip\(\);return;\}/);
 assert.match(game,/prefers-reduced-motion:reduce/);
 assert.match(game,/if\(intro\)await openNotebook\(intro\);\$\('#loading'\)\.remove\(\);menu\(\)/);
});
test('the intro fills the canvas on ordinary and double-resolution screens',()=>{
 for(const width of [960,1920]){const calls=[];const ctx=new Proxy({},{get:(_,k)=>k==='setTransform'?(...a)=>calls.push(a):k==='getTransform'?()=>({a:1}):()=>({addColorStop(){}}),set:()=>true});
  const im={width:10,height:10};
  try{createNotebookIntro({canvas:{width,height:width*2/3,getContext:()=>ctx},images:{desk:im,cover:im,coverBack:im,rings:im},kit:{}}).renderAt(-1);}catch{}
  assert.deepEqual(calls[0],[width/960,0,0,width/960,0,0]);}
});
