// Boomerang rules: one in the air at a time, a hit on the way out and one on the way back.
// Pure functions of elapsed time, so the flight is identical at every frame rate.
export const BOOMERANG=Object.freeze({
 id:10,
 wind:.08,          // arm swing before it leaves the hand
 out:.33,back:.35,  // seconds to the far end and home again
 reach:620,         // furthest point ahead of the hand
 dip:50,lift:20,    // sweeps low going out and a little higher coming back
 radius:22,
 release:[46,-30],  // hand offsets from the player centre
 grab:[41,-43],
 recover:.06,       // beat between a catch and the next throw
 buffer:.2         // a tap this close to the catch is remembered
});
const B=BOOMERANG;
// Position after `age` seconds of flight. `home` is the hand's current position.
export function boomerangAt(age,from,home,floor=492){
 if(age<=B.out){const u=age/B.out;
  return {x:from.x+B.reach*(1-(1-u)*(1-u)),y:Math.min(floor-20,from.y+B.dip*Math.sin(Math.PI*u)),back:false,u};}
 const u=Math.min(1,(age-B.out)/B.back);
 // Accelerates home and tracks the hand, so jumping bends the return path.
 return {x:from.x+B.reach+(home.x-from.x-B.reach)*u*u,y:Math.min(floor-20,from.y+(home.y-from.y)*u*u*(3-2*u)-B.lift*Math.sin(Math.PI*u)*(1-.35*u)),back:true,u};
}
export const boomerangSpin=age=>age*31;

const D=Math.PI/180,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t,mixPose=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
// A pose is [upper arm, forearm, body lean, wrist] in degrees; 0 points ahead, 90 down.
const RUN_CYCLE=17*.029;
export function pumpPose(run){const s=Math.cos((run%RUN_CYCLE)/RUN_CYCLE*2*Math.PI);return [100-44*s,18-40*s,0,0];}
const COCKED=[214,268,-7,40],RELEASE=[354,366,8,0],FOLLOW=[398,424,10,0];
// state: 'held' | 'throw' | 'out'; t: seconds in that state; left: seconds until the catch.
export function armPose({state,t,left=9,run,aim=null,fresh=false,from=null}){
 const pump=pumpPose(run);
 if(state==='throw'){const u=t/B.wind;
  // A quick rethrow swings straight on from wherever the catch left the arm.
  const start=from?armPose({state:'held',t:from.t+t,fresh:from.fresh,run}):pump;
  return u<.45?mixPose(start,COCKED,smooth(u/.45)):mixPose(COCKED,RELEASE,((u-.45)/.55)**1.5);}
 if(state==='out'){
  const start=t<.07?mixPose(RELEASE,FOLLOW,Math.sin(clamp(t/.07)*Math.PI/2)):mixPose(FOLLOW,[pump[0]+360,pump[1]+360,0,0],smooth((t-.07)/.2));
  const a=aim??-30,reach=[clamp(a,-60,25)+6,clamp(a,-60,25)-8,3,0].map((v,i)=>i<2?v+360:v);
  const pose=mixPose(start,reach,smooth(1-left/.17));return [pose[0]-360,pose[1]-360,pose[2],0];}
 // Just caught: the arm gives with the impact, then settles back into the run.
 if(fresh&&t<.3){const hit=[-24,-40,0,92],give=[96,-34,-6,70];
  return t<.08?mixPose(hit,give,Math.sin(clamp(t/.08)*Math.PI/2)):mixPose(give,pump,smooth((t-.08)/.22));}
 return pump;
}
export function armPoints(shoulder,pose,bone=17){
 const [a,b]=[pose[0]*D,pose[1]*D],elbow=[shoulder[0]+Math.cos(a)*bone,shoulder[1]+Math.sin(a)*bone];
 return {elbow,hand:[elbow[0]+Math.cos(b)*bone,elbow[1]+Math.sin(b)*bone],a,b};
}
// Endless run / throw / catch loop used by the weapon card.
export function showcase(t,reach=95){
 const rest=.75,total=rest+B.wind+B.out+B.back,p=((t%total)+total)%total;
 if(p<rest)return {state:'held',t:p,fresh:t>=total,run:t};
 if(p<rest+B.wind)return {state:'throw',t:p-rest,run:t};
 const age=p-rest-B.wind,scale=reach/B.reach;
 const at=boomerangAt(age,{x:0,y:0},{x:0,y:0},1e9);
 return {state:'out',t:age,left:B.out+B.back-age,run:t,flight:{x:at.x*scale,y:at.y*.55,age,back:at.back}};
}
