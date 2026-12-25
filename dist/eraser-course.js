// The Eraser mode: between stretches of the normal run, a giant eraser rubs gaps in the
// ground and sweeps across the page. Pure simulation; eraser-art.js draws it.
export const ERASE_X=850;            // the ground is rubbed out as it passes this point
export const GROUND_SPEED=414;       // the inked ground line's speed at scale 1
export const SWIPES=Object.freeze({  // lanes in page pixels
 low:Object.freeze({top:398,bottom:500,half:98}),   // jump over it
 high:Object.freeze({top:70,bottom:348,half:74})    // stay on the ground
});
export const SWIPE_SPEED=1150,SWIPE_DAMAGE=45,PIT_DAMAGE=30,PIT_DEPTH=115,LEDGE=26,MERCY=1.4;
const lerp=(a,b,t)=>a+(b-a)*t;
export class EraserCourse{
 constructor(random){this.random=random;this.gaps=[];this.swipe=null;this.steps=[];this.wait=0;this.sets=0;this.press=0;this.rubbing=false;this.rubTimer=0;this.rest=2.5;this.waited=0;this.scroll=0;}
 get busy(){return this.steps.length>0||this.wait>0||!!this.swipe;}
 get clear(){return !this.busy&&!this.gaps.length;}
 // Called at a pattern boundary; true when a set has begun.
 begin(){
  if(this.rest>0||this.busy)return false;
  const n=this.sets++,d=Math.min(1,Math.max(0,(n-5)/12)),r=this.random,span=(a,b)=>lerp(a,b,r());
  const gap=s=>({gap:s}),rest=s=>({wait:s}),swipe=(lane,warn=lerp(.95,.68,d))=>({swipe:lane,warn}),hop=()=>span(.42,lerp(.52,.64,d)),land=()=>span(lerp(1.05,.8,d),lerp(1.2,1,d));
  const lane=()=>r()<.5?'low':'high';
  const hops=k=>Array.from({length:k},(_,i)=>i?[rest(land()),gap(hop())]:[gap(hop())]).flat();
  const intro=[[gap(.42)],[gap(.45),rest(1.1),gap(.5)],[{clear:true},swipe('low',1.15)],[gap(1)],[{clear:true},swipe('high',1.15)],[{clear:true},swipe('low'),swipe('high')]];
  const pool=[()=>hops(2+Math.floor(r()*(d>.4?3:2))),()=>[gap(span(.95,lerp(1.05,1.2,d)))],()=>[gap(hop()),rest(land()+.2),gap(span(.95,1.1))],
   ()=>[{clear:true},swipe(lane()),swipe(lane())],()=>[{clear:true},swipe(lane()),swipe(lane()),swipe(lane())],()=>[...hops(2),{clear:true},swipe(lane())]];
  this.steps=[rest(.8),...(intro[n]||pool[Math.floor(r()*pool.length)]()),rest(.85)];this.waited=0;return true;
 }
 // world hooks: blocked() is true while anything is still in the runner's way.
 update(dt,scale,{blocked=()=>false,coins=()=>{},event=()=>{}}={}){
  const v=GROUND_SPEED*scale;
  for(const g of this.gaps)g.x-=v*dt;
  this.gaps=this.gaps.filter(g=>g.x+g.w>-60);
  if(!this.busy)this.rest=Math.max(0,this.rest-dt);
  if(this.wait>0)this.wait=Math.max(0,this.wait-dt);
  while(!this.wait&&!this.swipe&&this.steps.length){
   const step=this.steps[0];
   if(step.clear){this.waited+=dt;if((this.gaps.length||blocked())&&this.waited<5)break;this.steps.shift();continue;}
   this.steps.shift();
   if(step.wait)this.wait=step.wait;
   else if(step.gap){const w=step.gap*v,g={x:1160,w,wide:step.gap>.8,seed:1+Math.floor(this.random()*9999)};this.gaps.push(g);coins(g,v);this.wait=step.gap;}
   else if(step.swipe){this.swipe={lane:step.swipe,warn:step.warn,t:0,x:1180};event('eraserWarn');}
   if(!this.busy)this.rest=lerp(5,3.2,Math.min(1,this.sets/12));
  }
  if(this.swipe){const s=this.swipe,before=s.t;s.t+=dt;
   if(s.t>=s.warn){if(before<s.warn)event('eraserSwipe');s.x=1180-(s.t-s.warn)*SWIPE_SPEED;}
   if(s.x<-220){this.swipe=null;if(!this.steps.length)this.rest=4;}
  }
  // The eraser comes down just before a gap reaches it and lifts away after.
  const near=this.gaps.some(g=>g.x<ERASE_X+v*.4&&g.x+g.w>ERASE_X-10);this.rubbing=this.gaps.some(g=>g.x<ERASE_X&&g.x+g.w>ERASE_X);
  this.press=Math.max(0,Math.min(1,this.press+(near?dt/.3:-dt/.4)));
  if(this.rubbing){this.rubTimer-=dt;if(this.rubTimer<=0){this.rubTimer=.38;event('eraserRub');}}else this.rubTimer=0;
 }
 coast(px){for(const g of this.gaps)g.x-=px*GROUND_SPEED/430;}
 // Boss time: nothing left on the page.
 lift(){this.steps=[];this.wait=0;this.swipe=null;this.press=Math.max(0,this.press-.05);}
 over(x,inset=12){return this.gaps.some(g=>x>g.x+inset&&x<g.x+g.w-inset);}
 swipeBox(){const s=this.swipe;if(!s||s.t<s.warn)return null;const l=SWIPES[s.lane];return {left:s.x-l.half,right:s.x+l.half,top:l.top,bottom:l.bottom};}
}
