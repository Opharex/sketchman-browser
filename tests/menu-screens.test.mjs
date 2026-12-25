import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {POSES,poseAt} from '../dist/skins-screen.js';
import {CLIPS} from '../dist/animation.js';

test('every try-on pose uses real frames and hands back to running',()=>{
 for(const [id]of POSES)for(let t=0;t<2.5;t+=1/60){const p=poseAt(id,t);assert.match(p.frame,/^CHR_(Run|Jump|Glide|RunNGun)_\d\d$/);assert.ok(p.lift>=-1e-6&&p.lift<=56);}
 for(const id of ['jump','glide','fire']){assert.equal(poseAt(id,3).done,true);assert.match(poseAt(id,3).frame,/^CHR_Run_/);}
 assert.ok(CLIPS.run&&CLIPS.jump&&CLIPS.glide);
});
test('menu sounds all ship with the game',()=>{
 const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 const table=game.match(/const UI_SOUNDS=\{(.*?)\};/)[1],files=[...table.matchAll(/'(S_[^']+\.wav)'/g)].map(m=>m[1]);
 assert.equal(files.length,11);
 for(const f of files)assert.ok(existsSync(new URL('../dist/assets/Sounds/Sfx/'+f,import.meta.url)),f);
});
