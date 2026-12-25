// Obsidian Ember's FIRE TRAIL. A cosmetic, camera-independent effect.
// Flames are drawn like the rest of the notebook art: one inked outline round the
// whole blaze, then flat red, orange and yellow layers inside it.
// All flame particles are pooled (max 72), with a small constant draw budget.
// World-space positions guarantee that the wake stays BEHIND the running player
// instead of moving alongside their screen-locked position. No game state,
// enemy colliders, damage, movement or original sprite frames are changed.
export const EMBER_TRAIL_VERSION='obsidian-ember-inked-02';
export const MAX_EMBER_PARTICLES=72;
const SPACING=6;
const EPS=.00001;
const random01=(n,seed=0)=>{
 const v=Math.sin(n*127.1+seed*311.7)*43758.5453;
 return v-Math.floor(v);
};
export class EmberTrail{
 constructor(){
  this.pool=Array.from({length:MAX_EMBER_PARTICLES},()=>({
   alive:false,life:0,maxLife:0,worldX:0,y:0,vx:0,vy:0,size:0,
   phase:0,kind:0
  }));
  this.cursor=0;
  this.counter=0;
  this.world=null;
  this.lastScroll=null;
  this.traveled=0;
  this.lastY=null;
 }
 reset(world=null){
  this.world=world;this.lastScroll=world?.scroll??null;
  this.lastY=world?.y??null;this.traveled=0;
  for(const p of this.pool)p.alive=false;
 }
 spawn(scroll,y,playerX){
  const i=this.counter++,p=this.pool[this.cursor++%this.pool.length];
  const rand=k=>random01(i,k);
  // Screen-facing character travels right while the world scrolls left.
  // Store absolute scroll coordinates so the flame remains at its birthplace.
  // Flames peel off the heels, hips and shoulders; sparks drift free.
  p.kind=rand(4)>.62?1:0; // flame tongue or drifting spark
  const source=p.kind?rand(12):(i%3+.5)/3;
  const height=source<.34?18+rand(2)*6:source<.67?42+rand(2)*8:66+rand(2)*8;
  p.worldX=scroll+playerX-(height<30?22:6)-rand(1)*6;
  p.y=y-height;
  p.life=p.maxLife=(p.kind ? .34+rand(5)*.42 : .26+rand(6)*.20);
  p.vx=p.kind?-20-rand(7)*60:-10-rand(7)*20;
  p.vy=-(p.kind?20:12)-rand(8)*(p.kind?70:18);
  p.size=p.kind?1.3+rand(9)*1.7:(height<30?9:8)+rand(9)*3;
  p.phase=rand(10)*6.283185307;
  p.alive=true;
 }
 step(world,active,dt,playerX){
  if(!active||!world){
   if(this.world||this.lastScroll!==null)this.reset();
   return;
  }
  if(world!==this.world){this.reset(world);return;}
  const dtSafe=Math.max(0,Math.min(dt,.07));
  for(const p of this.pool)if(p.alive){
   p.life-=dtSafe;
   if(p.life<=0){p.alive=false;continue;}
  }
  if(this.lastScroll===null){this.lastScroll=world.scroll;this.lastY=world.y;return;}
  const dx=world.scroll-this.lastScroll;
  const last=this.lastScroll;
  const y0=this.lastY??world.y;
  this.lastScroll=world.scroll;this.lastY=world.y;
  // No fire spawning after death or when stationary; old flames still decay.
  if(world.dead||dx<=EPS){this.traveled=0;return;}
  // Cap to prevent a sudden jump/resume from producing a huge smoke wall.
  if(dx>80){this.traveled=0;this.spawn(world.scroll,world.y,playerX);return;}
  let position=SPACING-this.traveled,emitted=0;
  while(position<=dx&&emitted<10){
   const t=Math.min(1,position/dx);
   this.spawn(last+position,y0+(world.y-y0)*t,playerX);
   position+=SPACING;emitted++;
  }
  this.traveled=(this.traveled+dx)%SPACING;
 }
 draw(ctx,world){
  if(this.world!==world)return;
  const flames=[],sparks=[];
  for(const p of this.pool){
   if(!p.alive)continue;
   const age=p.maxLife-p.life,life=Math.max(0,Math.min(1,p.life/p.maxLife));
   const x=p.worldX-world.scroll+p.vx*age+Math.sin(age*11+p.phase)*age*9,y=p.y+p.vy*age;
   if(x<-100||x>1100)continue;
   if(p.kind)sparks.push({x,y,life,size:p.size,vx:-290-p.vx*-1,vy:p.vy});
   // grow quickly, then burn down
   else flames.push({x,y,r:p.size*Math.min(1,age/.05+.45)*(.25+.75*life),wave:Math.sin(age*26+p.phase),life});
  }
  ctx.save();
  drawBlaze(ctx,flames);
  drawSparks(ctx,sparks);
  ctx.restore();
 }
 count(){return this.pool.reduce((n,p)=>n+(p.alive?1:0),0);}
}
// A tongue of flame streaming back (left) and up from (x,y); r is the root radius.
function tongue(ctx,x,y,r,wave,k){
 const s=r*k,len=r*(3.4+.45*wave)*(.45+.55*k),tipX=x-len,tipY=y-r*(.95+.45*wave)*k;
 ctx.moveTo(x+s,y);
 ctx.quadraticCurveTo(x+s*.9,y+s*1.05,x-s*.2,y+s*.95);
 ctx.quadraticCurveTo(x-len*.55,y+s*.8+wave*r*.25,tipX,tipY);
 ctx.quadraticCurveTo(x-len*.45,y-s*.25-wave*r*.3,x-s*.35,y-s*.95);
 ctx.quadraticCurveTo(x+s*.85,y-s*1.05,x+s,y);
}
function drawBlaze(ctx,flames){
 if(!flames.length)return;
 const layer=(k,color,offset=0)=>{ctx.fillStyle=color;ctx.beginPath();for(const f of flames)if(f.life>offset)tongue(ctx,f.x+f.r*offset*.6,f.y+f.r*offset*.3,f.r,f.wave,k);ctx.fill('nonzero');};
 ctx.lineJoin='round';
 // soft heat, then one shared outline so neighbouring tongues read as a single fire
 ctx.globalAlpha=.28;layer(1.55,'#ff8a1f');ctx.globalAlpha=1;
 ctx.strokeStyle='#4a0b05';ctx.lineWidth=3.6;ctx.beginPath();for(const f of flames)tongue(ctx,f.x,f.y,f.r,f.wave,1);ctx.stroke();
 layer(1,'#e32b08');layer(.72,'#ff7a08',.1);layer(.47,'#ffc61e',.3);layer(.24,'#fff6a8',.55);
}
function drawSparks(ctx,sparks){
 ctx.lineCap='round';
 for(const s of sparks){
  const len=s.size*(2.6+2*s.life),n=Math.hypot(s.vx,s.vy)||1,tx=s.x-s.vx/n*len,ty=s.y-s.vy/n*len;
  ctx.globalAlpha=Math.min(1,s.life*1.8);
  for(const [color,width] of [['#5a1004',s.size+1.9],['#ff8410',s.size]]){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(tx,ty);ctx.stroke();}
  ctx.fillStyle='#fff3a1';ctx.beginPath();ctx.arc(s.x,s.y,s.size*.45,0,6.283185307);ctx.fill();
 }
 ctx.globalAlpha=1;
}
// Decorative Skins-menu preview only: the same flames, looped, with no stored particles.
export function drawEmberPreview(ctx,x,y,t){
 const flames=[],sparks=[];
 for(let i=0;i<15;i++){
  const root=i%3,age=(t*2.4+random01(i,1))%1,life=1-age;
  flames.push({x:x-(root===0?30:16)-age*30,y:y+[48,14,-10][root]-age*16+random01(i,2)*6,r:(root?5.5:7)*(.25+.75*life),wave:Math.sin(t*12+i*2),life});
  if(i%2)sparks.push({x:x-24-((t*.9+random01(i,3))%1)*40,y:y+40-random01(i,4)*60-((t*.9+random01(i,3))%1)*14,life:1-(t*.9+random01(i,3))%1,size:1.3+random01(i,5),vx:-200,vy:-50});
 }
 ctx.save();drawBlaze(ctx,flames);drawSparks(ctx,sparks);ctx.restore();
}
