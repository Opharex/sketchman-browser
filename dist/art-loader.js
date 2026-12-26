// Loads the packed artwork (tools/pack-art.py) without holding up the page:
// pictures decode off the main thread and are cut up a few sprites at a time.
import {ART,PACKED} from './art-packs.js?v=6072ee0f';

export const loadImage=src=>new Promise((resolve,reject)=>{
 const im=new Image();
 im.onload=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>resolve(im));
 im.onerror=()=>reject(new Error('Unable to load '+src));im.src=src;
});
// A bitmap is already decoded, so its first draw does not freeze the game.
export async function loadBitmap(src){
 if(typeof createImageBitmap==='function')try{
  const r=await fetch(src);if(!r.ok)throw new Error('Unable to load '+src);
  return await createImageBitmap(await r.blob());
 }catch{}
 return loadImage(src);
}
export const breathe=()=>new Promise(resolve=>typeof requestIdleCallback==='function'?requestIdleCallback(resolve,{timeout:120}):setTimeout(resolve,12));

const packs=new Map();
// Fills assets[name] with one small canvas per sprite. Safe to call again; a failed load can be retried.
export function loadPack(group,assets,{gentle=false}={}){
 if(!packs.has(group))packs.set(group,cut(group,assets,gentle).catch(e=>{packs.delete(group);throw e;}));
 return packs.get(group);
}
async function cut(group,assets,gentle){
 const {file,at}=ART[group],sheet=await loadBitmap(PACKED+file);let since=performance.now();
 for(const [name,[x,y,w,h]]of Object.entries(at)){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  if(!g)throw new Error('Graphics memory unavailable');
  g.drawImage(sheet,x,y,w,h,0,0,w,h);assets[name]=c;
  if(gentle&&performance.now()-since>4){await breathe();since=performance.now();}
 }
 sheet.close?.();
}
// Retired menu art stays out of the download unless something really asks for it.
export function missingArt(name,assets){
 if(ART.spare?.at[name])loadPack('spare',assets,{gentle:true}).catch(()=>{});
}
