// Eleven baked original-title-pose assets, independent of equipped gameplay skin.
// These transparent images are drawn directly at the exact original coordinates.
export const MENU_PORTRAIT_IDS=Object.freeze([
 'crimson_bolt','frost_runner','toxic_lime','royal_gold','neon_synthwave',
 'obsidian_ember','deep_ocean','sunset_blaze','jungle_camo','cosmic_drifter','shadow'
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
export async function preloadMenuPortraits(factory=()=>new Image()){
 const entries=await Promise.all(MENU_PORTRAIT_IDS.map(async id=>{
  const img=factory();
  const loaded=new Promise((resolve,reject)=>{
   img.onload=()=>resolve();img.onerror=()=>reject(new Error('Missing menu portrait '+id));
  });
  img.src=portraitUrl(id);
  if(img.decode)await img.decode().catch(()=>loaded);
  else await loaded;
  if((img.naturalWidth||img.width)!==MENU_PORTRAIT_FRAME.width*MENU_PORTRAIT_FRAME.scale||
     (img.naturalHeight||img.height)!==MENU_PORTRAIT_FRAME.height*MENU_PORTRAIT_FRAME.scale)
   throw new Error('Unexpected dimensions for '+id);
  img.onload=null;img.onerror=null;return [id,img];
 }));
 return new Map(entries);
}
