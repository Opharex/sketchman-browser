import {isAtlasSkin} from './skin-atlas.js?v=bones-01';
// Cosmetic skins share original APK animation frames and do not modify physics.
export const SKINS=Object.freeze([
 {id:'default',name:'Original Sketchman'},
 {id:'shadow',name:'Shadow'},
 {id:'crimson_bolt',name:'Crimson Bolt'},
 {id:'frost_runner',name:'Frost Runner'},
 {id:'toxic_lime',name:'Toxic Lime'},
 {id:'royal_gold',name:'Royal Gold'},
 {id:'neon_synthwave',name:'Neon Synthwave'},
 {id:'obsidian_ember',name:'Obsidian Ember'},
 {id:'deep_ocean',name:'Deep Ocean'},
 {id:'jungle_camo',name:'Jungle Camo'},
 {id:'sunset_blaze',name:'Sunset Blaze'},
 {id:'cosmic_drifter',name:'Cosmic Drifter'},
 {id:'scrap_reaper',name:'Scrap Reaper'},
 {id:'chain_ninja',name:'Chain Ninja'},
 {id:'moon_blade',name:'Moon Blade'},
 {id:'yellow_jacket',name:'Yellow Jacket'},
 {id:'bare_bones',name:'Bare Bones'}
]);
export const DEFAULT_SKIN='default';
export function getSkin(id){return SKINS.find(s=>s.id===id)||SKINS[0];}
export function cosmeticFrame(frame,skinId){return isAtlasSkin(skinId)?'SKIN_'+skinId+'__'+frame:frame;}
