import {PORTRAIT_FILES,PACKED} from './art-packs.js?v=aec27694';
import {loadImage} from './art-loader.js?v=quick-01';
// Sixteen baked original-title-pose assets, independent of equipped gameplay skin.
// These transparent images are drawn directly at the exact original coordinates.
export const MENU_PORTRAIT_IDS=Object.freeze([
 'crimson_bolt','frost_runner','toxic_lime','royal_gold','neon_synthwave',
 'obsidian_ember','deep_ocean','sunset_blaze','jungle_camo','cosmic_drifter','shadow',
 'scrap_reaper','chain_ninja','moon_blade','yellow_jacket','bare_bones'
]);
// Placement on the trimmed (860 x 589) menu sprite. Images are 3x for sharpness.
export const MENU_PORTRAIT_FRAME=Object.freeze({x:355,y:85,width:155,height:186,scale:3});
export const portraitUrl=id=>'menu-portraits/prebuilt/'+id+'.png?v=redrawn-skins-01';
export function choosePortrait(previous=null,random=Math.random,ids=MENU_PORTRAIT_IDS){
 if(!ids.length)return null;
 const candidates=ids.length===1?ids:ids.filter(id=>id!==previous);
 const n=Math.min(candidates.length-1,Math.max(0,Math.floor(random()*candidates.length)));
 return candidates[n];
}
// The game loads the packed copy of each picture; the equipped skin's comes first.
export async function loadMenuPortrait(id,load=loadImage){
 if(!PORTRAIT_FILES[id])return null;
 const img=await load(PACKED+PORTRAIT_FILES[id]),{width,height,scale}=MENU_PORTRAIT_FRAME;
 if((img.naturalWidth||img.width)!==width*scale||(img.naturalHeight||img.height)!==height*scale)throw new Error('Unexpected dimensions for '+id);
 return img;
}
