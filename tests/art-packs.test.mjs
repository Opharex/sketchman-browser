import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {ART,PACKED,SKIN_FRAMES,SKIN_FILES,PORTRAIT_FILES,SOURCE_SHA,SOURCES} from '../dist/art-packs.js';
import {preloadTags} from '../tools/build-preload.mjs';
import {ATLAS_SKINS} from '../dist/skin-atlas.js';
import {MENU_PORTRAIT_IDS} from '../dist/menu-portraits.js';
import {SCENERY,sceneryTile} from '../dist/normal-run.js';
const dist=new URL('../dist/',import.meta.url),read=f=>fs.readFileSync(new URL(f,dist)),sprites=JSON.parse(read('assets/sprites.json')),game=read('game.js').toString();
test('packed sheets hold every sprite at its original size and exist on disk',()=>{
 const all={};for(const [group,{file,at}]of Object.entries(ART)){assert.ok(fs.existsSync(new URL(PACKED+file,dist)),file);for(const n in at){assert.ok(!all[n],n);all[n]=group;assert.deepEqual(at[n].slice(2),sprites[n].v.slice(7,9),n);}}
 assert.deepEqual(Object.keys(all).sort(),Object.keys(sprites).sort());
 for(const n in all)if(n.startsWith('CHR_'))assert.notEqual(all[n],'spare',n);
 for(let i=0;i<SCENERY.length*5;i++)assert.match(all[sceneryTile(i)],i<14?/menu|scenes1/:/menu|scenes/,sceneryTile(i));
});
test('packed skins cover every original frame and picture',()=>{
 const frames=Object.assign({},...Object.values(SKIN_FRAMES));
 assert.deepEqual(Object.keys(frames).sort(),Object.keys(sprites).filter(n=>n.startsWith('CHR_')).sort());
 for(const n in frames)assert.deepEqual(frames[n].slice(2),sprites[n].v.slice(7,9),n);
 for(const id of ATLAS_SKINS)for(const f of [...Object.keys(SKIN_FRAMES),'thumb'])assert.ok(fs.existsSync(new URL(PACKED+SKIN_FILES[id][f],dist)),id+' '+f);
 for(const id of MENU_PORTRAIT_IDS)assert.ok(fs.existsSync(new URL(PACKED+PORTRAIT_FILES[id],dist)),id);
});
test('packs match their source artwork (run tools/pack-art.py)',()=>{
 const h=createHash('sha256');for(const f of SOURCES)h.update(f).update(read(f));assert.equal(h.digest('hex').slice(0,16),SOURCE_SHA);
});
test('index.html preloads exactly the scripts in use (run tools/build-preload.mjs)',async()=>{
 const tags=await preloadTags(),names=[...tags.matchAll(/modulepreload" href="([^"?]+)/g)].map(m=>m[1]);
 assert.ok(read('index.html').toString().includes(tags));
 assert.equal(new Set(names).size,names.length,'a script is imported under two versions');
});
test('the menu waits only for what it draws; everything else follows',()=>{
 const boot=game.slice(game.indexOf('async function boot()'),game.indexOf('if(intro)await openNotebook'));
 for(const later of ['preloadUiImages','preloadSkinThumbnails',"'play'",'warmMenuMusic'])assert.ok(!boot.includes(later),later);
 assert.match(game,/\['Play',whenDrawn\(/);assert.match(game,/\['Shop',whenDrawn\(/);assert.match(game,/\['Tutorial',whenDrawn\(/);
});
