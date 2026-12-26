// Sixteen pre-rendered, frame-for-frame Sketchman skin atlases.
// Packed by tools/pack-art.py; only the skins in use are held in memory.
// Original game frame metadata is authoritative for positioning and collision.
import {SKIN_FRAMES,SKIN_FILES,PACKED} from './art-packs.js?v=aec27694';
import {loadBitmap,loadImage} from './art-loader.js?v=quick-01';
export const ATLAS_SKINS=Object.freeze([
 'shadow','crimson_bolt','frost_runner','toxic_lime','royal_gold','neon_synthwave',
 'obsidian_ember','deep_ocean','jungle_camo','sunset_blaze','cosmic_drifter',
 'scrap_reaper','chain_ninja','moon_blade','yellow_jacket','bare_bones'
]);
const available=new Set(ATLAS_SKINS);
export const isAtlasSkin=id=>available.has(id);
export const thumbnailUrl=id=>PACKED+SKIN_FILES[id].thumb;
// Each skin is a page of everyday poses plus one small page per kind of weapon.
const FIRST_PAGES=['core','Gun'],WEAPON_PAGES=Object.keys(SKIN_FRAMES).filter(p=>!FIRST_PAGES.includes(p));
const PAGE_OF=new Map(Object.entries(SKIN_FRAMES).flatMap(([page,frames])=>Object.keys(frames).map(n=>[n,page])));
const RECENT=3; // skins kept ready, so flicking back and forth is instant
const pages=new Map(),loads=new Map(),recent=[],thumbnails=new Map();
let active=null;

function loadPage(id,page){
 const key=id+'/'+page;
 if(pages.has(key))return Promise.resolve();
 if(!loads.has(key))loads.set(key,loadBitmap(PACKED+SKIN_FILES[id][page]).then(image=>{pages.set(key,image);}).finally(()=>loads.delete(key)));
 return loads.get(key);
}
export async function preloadSkinThumbnails(){
 await Promise.all(ATLAS_SKINS.map(async id=>{if(!thumbnails.has(id))thumbnails.set(id,await loadImage(thumbnailUrl(id)));}));
 return thumbnails.size;
}
export function skinThumbnail(id){return thumbnails.get(id)||null;}
// Everything the menus, the intro and the Skins page draw.
export async function ensureSkinAtlas(id){
 if(isAtlasSkin(id))await Promise.all(FIRST_PAGES.map(p=>loadPage(id,p)));
}
// The other weapons' poses follow once a skin is settled on, one at a time.
export async function loadWeaponPoses(id){
 if(isAtlasSkin(id))for(const p of WEAPON_PAGES){if(active!==null&&active!==id)return;await loadPage(id,p);}
}
// Fetch a skin the player is likely to tap next into the browser's own cache; nothing is decoded.
const fetched=new Set();
export async function prefetchSkin(id){
 if(!isAtlasSkin(id)||fetched.has(id)||pages.has(id+'/core'))return;fetched.add(id);
 for(const p of FIRST_PAGES)try{await (await fetch(PACKED+SKIN_FILES[id][p])).blob();}catch{fetched.delete(id);}
}
export function releaseInactiveAtlases(activeId){
 active=activeId;const at=recent.indexOf(activeId);if(at>=0)recent.splice(at,1);recent.unshift(activeId);recent.length=Math.min(recent.length,RECENT);
 for(const key of [...pages.keys()]){const [id,page]=key.split('/');if(!recent.includes(id)||(id!==activeId&&!FIRST_PAGES.includes(page))){pages.get(key).close?.();pages.delete(key);}}
}
// Until a weapon's page arrives he runs empty-handed rather than vanishing.
const standIn=frame=>/^CHR_RunN/.test(frame)?'CHR_Run_'+frame.slice(-2):/^CHR_JumpN/.test(frame)?'CHR_JumpNGun_01':'CHR_Run_01';
export function getAtlasFrame(n){
 if(!n.startsWith('SKIN_'))return null;
 const separator=n.indexOf('__CHR_');
 if(separator<0)return null;
 const id=n.slice(5,separator);let frame=n.slice(separator+2),page=PAGE_OF.get(frame);
 if(!page||!available.has(id))return null;
 let image=pages.get(id+'/'+page);
 if(!image){if(id===active)loadPage(id,page).catch(()=>{});frame=standIn(frame);page=PAGE_OF.get(frame);image=pages.get(id+'/'+page);if(!image)return null;}
 const scale=SKIN_FILES[id].scale,box=SKIN_FRAMES[page][frame];
 return {image,frame,box:scale===1?box:box.map(v=>v*scale),id};
}
