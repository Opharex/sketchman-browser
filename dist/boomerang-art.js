// Draws the boomerang and the live-animated throwing arm for every skin.
import {drawScarf,cellTie} from './scarf.js?v=crew-01';
import {frameOf} from './animation.js?v=desk-01';
import {BOOMERANG,armPose,armPoints,boomerangAt,boomerangSpin} from './boomerang-flight.js';
const ROOT='boomerang/',VERSION='eyes-01',D=Math.PI/180;
let rig=null;const items=new Map();const sheets=new Map(),loading=new Map();
const image=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>resolve(im));im.onerror=()=>reject(new Error('Unable to load '+src));im.src=src;});
// The stick alone, in any skin's colours (the boss carries one too).
export async function ensureStick(skin){
 if(!items.has(skin))items.set(skin,await image(ROOT+'item-'+skin+'.webp?v='+VERSION));
}
export const stickReady=skin=>items.has(skin);
export async function ensureBoomerangArt(skin){
 if(sheets.has(skin)&&items.has(skin))return;
 if(!loading.has(skin))loading.set(skin,(async()=>{
  const [data,,sheet]=await Promise.all([rig||fetch(ROOT+'rig.json?v='+VERSION).then(r=>{if(!r.ok)throw new Error('Boomerang rig missing');return r.json();}),ensureStick(skin),image(ROOT+skin+'.webp?v='+VERSION)]);
  rig=data;for(const id of [...sheets.keys()])if(id!==skin)sheets.delete(id);sheets.set(skin,sheet);
 })().finally(()=>loading.delete(skin)));
 await loading.get(skin);
}
export const armSheet=skin=>rig&&sheets.has(skin)?{rig,sheet:sheets.get(skin)}:null;
export const boomerangReady=skin=>!!(rig&&items.has(skin)&&sheets.has(skin));
// cell 0: crisp, 1: spin blur
export function drawStick(ctx,skin,x,y,angle,size=48,cell=0,alpha=1){
 const item=items.get(skin);if(!item)return;const c=item.height;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=alpha;ctx.drawImage(item,cell*c,0,c,c,-size/2,-size/2,size,size);ctx.restore();
}
function part(ctx,sheet,bone,layer,x,y,angle){
 const q=rig.scale,[w,h]=rig.part;ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.drawImage(sheet,(bone*4+layer)*w*q,rig.partY*q,w*q,h*q,-rig.pivot[0],-rig.pivot[1],w,h);ctx.restore();
}
// x,y is the frame centre, as for every other Sketchman sprite.
export function drawThrower(ctx,skin,x,y,{scale=1,air=false,holding=true,...anim}){
 const sheet=sheets.get(skin);if(!sheet||!rig)return null;
 const index=air?17:frameOf('run',anim.run)-1,[w,h]=rig.frame,q=rig.scale,pose=armPose(anim),shoulder=rig.shoulders[index];
 const {elbow,hand,a,b}=armPoints(shoulder,pose,rig.bone);
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(0,52);ctx.rotate(pose[2]*D);ctx.translate(-w/2,-h/2-52);
 // Border and shadow sit behind the body; ink sits in front so the joints read as one drawing.
 const arm=(layer,dx=0,dy=0)=>{part(ctx,sheet,0,layer,shoulder[0]+dx,shoulder[1]+dy,a);part(ctx,sheet,1,layer,elbow[0]+dx,elbow[1]+dy,b);};
 arm(0,3.4,4.6);arm(1);
 const tie=cellTie(skin,index,w,h);drawScarf(ctx,skin,tie);
 ctx.drawImage(sheet,index%rig.columns*w*q,Math.floor(index/rig.columns)*h*q,w*q,h*q,0,0,w,h);drawScarf(ctx,skin,tie,{front:true});
 if(holding){const wrist=b+(pose[3]-62)*D;
  // Gripped by one tip: offset the centre so the stick pivots in the fist.
  const grip=16;drawStick(ctx,skin,hand[0]+Math.cos(wrist)*grip,hand[1]+Math.sin(wrist)*grip,wrist+D*40);}
 arm(2);arm(3);ctx.restore();return hand;
}
// Hand positions in the original jump and glide frames (sprite pixels).
const JUMP_HANDS=[[104,90],[100,92],[95,89],[89,81],[81,71],[74,22],[82,22],[92,24],[92,29],[94,34],[93,43],[94,49],[92,55],[90,65]];
export function drawTucked(ctx,skin,frame,x,y,t){
 const n=Number(frame.slice(-2));
 if(frame.startsWith('CHR_Jump_')){const [hx,hy]=JUMP_HANDS[n-1]||JUMP_HANDS[0];drawStick(ctx,skin,x+hx-66+12,y+hy-71.5-8,-.5);}
 else if(frame.startsWith('CHR_Glide_'))drawStick(ctx,skin,x+113-66+12,y+86-71.5-6,-.3);
 else if(frame.startsWith('CHR_Roll_'))drawStick(ctx,skin,x-2,y-1,t*20,52);
}
// Flying boomerang: spin blur, two ink swooshes and fading after-images along the real path.
// Motion lines pick up the skin: [ink, bright].
export const SWOOSH={bare_bones:['#5a4a2c','#cdb98a'],scrap_reaper:['#2f2154','#8a63d2'],chain_ninja:['#16520e','#46c233'],moon_blade:['#145e5a','#36b3ab'],yellow_jacket:['#5e1a25','#e6c31c'],default:['#0b1a6e','#1f7fd6'],shadow:['#15151d','#6a7090'],crimson_bolt:['#6b0410','#ff2038'],frost_runner:['#04246e','#4fb4ff'],toxic_lime:['#0b5a0c','#8be800'],royal_gold:['#642c04','#f0a512'],neon_synthwave:['#2a0a90','#ff2fd0'],obsidian_ember:['#7c1404','#ff7a12'],deep_ocean:['#020d42','#25c5c6'],jungle_camo:['#25350f','#8a8a4c'],sunset_blaze:['#8c1a02','#ff9a16'],cosmic_drifter:['#2a0f66','#b45cf0']};
export function drawFlight(ctx,skin,{x,y,age,back=false},{size=48,path=null,floor=null}={}){
 const spin=boomerangSpin(age),[dark,bright]=SWOOSH[skin]||SWOOSH.default;
 if(floor!=null&&y>floor-190){ctx.save();ctx.globalAlpha=.26*Math.min(1,1-(floor-y-20)/190);ctx.fillStyle='#27455a';ctx.beginPath();ctx.ellipse(x,floor-7,size*.5,5,0,0,7);ctx.fill();ctx.restore();}
 if(path)for(let i=4;i>0;i--){const past=age-i*.016;if(past<0)continue;const p=path(past);drawStick(ctx,skin,p.x,p.y,boomerangSpin(past),size*(1-.05*i),1,.30-.055*i);}
 ctx.save();ctx.translate(x,y);ctx.rotate(spin);ctx.lineCap='round';
 for(const [turn,r,color,width]of [[0,.60,'#ffffff',4.2],[0,.60,dark,1.7],[Math.PI,.52,'#ffffff',3.6],[Math.PI,.52,bright,1.5]]){
  ctx.strokeStyle=color;ctx.lineWidth=width*size/48;ctx.globalAlpha=.75;ctx.beginPath();ctx.arc(0,0,size*r,turn-1.75,turn-.75);ctx.stroke();}
 ctx.restore();
 drawStick(ctx,skin,x,y,spin,size,1,.95);drawStick(ctx,skin,x,y,spin,size,0,.72);
}
export function worldFlightPath(b,home,floor){return age=>boomerangAt(age,b.from,home,floor);}
