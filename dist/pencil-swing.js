// Giant Pencil rules: short reach, no projectile of its own. Whatever it strikes turns into
// a blue outline that circles the runner, then hunts down the next target and bursts.
// Everything here is a pure function of time, so it is identical at every frame rate.
export const PENCIL=Object.freeze({
 id:11,
 active:[.045,.19],   // seconds of the swing in which it connects
 swing:.30,settle:.20,
 rate:.62,chain:.30,  // wait after a miss, and after a hit
 reach:138,           // ahead of the runner; grows with the run's speed
 behind:62,above:132,below:6,
 limit:8,             // outlines circling at once
 holdStart:.17,charge:.11,hum:.26,stagger:.022,ground:[200,62],buffer:.15, // a long press winds the ring up; letting go sends them one after another
 bossHit:Object.freeze({object:190,barrel:240,boomerang:220,shot:62,burst:38}),
 bulletHit:150,
 barrelFirst:1.4,barrelRest:2,           // seconds before the first, and after each one
 barrelSpot:270,                         // where a barrel is easiest to hit
 lullBefore:.6,lullAfter:.55             // no boss shots in reach this long either side of it
});
const P=PENCIL,D=Math.PI/180,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=u=>{u=clamp(u);return u*u*(3-2*u);},lerp=(a,b,t)=>a+(b-a)*t;
export const swingBox=(x,y,scale=1)=>({left:x-P.behind,right:x+P.reach+46*Math.max(0,scale-1),top:y-64-P.above,bottom:y+P.below});
// The airborne somersault hits in a ring all the way round him. The smear is drawn from this
// same shape, so what you see is exactly what connects. Offsets are from the player's centre.
export const airRing=(scale=1)=>({cx:10+23*Math.max(0,scale-1),cy:-6,rx:128+23*Math.max(0,scale-1),ry:126});
export function ringHits(x,y,ring,l,t,r,b){
 const cx=x+ring.cx,cy=y-64+ring.cy,dx=(Math.max(l,Math.min(cx,r))-cx)/ring.rx,dy=(Math.max(t,Math.min(cy,b))-cy)/ring.ry;return dx*dx+dy*dy<1;
}
export const airTurn=t=>360*(1-(1-clamp((t-.02)/.21))**1.7);
// Slots on a tilted ring round the chest; z>0 is in front of him.
export function orbitAt(t,slot,count,y,charge=0){
 const a=t*2.6+slot/Math.max(1,count)*2*Math.PI,r=(count>5?90:78)*(1-.24*charge);
 return {x:150+Math.cos(a)*r,y:y-74+Math.sin(a)*24-Math.cos(a)*15+Math.sin(t*3.1+slot*2)*4,z:Math.sin(a)};
}
export const flightTime=d=>.12+d/2700;
// From where it left the ring to wherever the target is now.
export function huntAt(u,from,to,bend){u=clamp(u);const k=u*u*(1.6-.6*u);return {x:lerp(from.x,to.x,k)-46*Math.sin(Math.PI*Math.min(1,u*1.7))*(u<.59?1:0),y:lerp(from.y,to.y,k)+bend*Math.sin(Math.PI*u)};}
// ---- Poses: [hand direction, hand distance, pencil angle, body lean], degrees; 0 ahead, 90 down ----
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
export function carry(run){const s=Math.cos(run/(17*.029)*2*Math.PI);return [66-10*s,21+1.5*s,-131+5*s,3];}
const CHOP=[[-112,27,-172,-13],[52,31,66,15]],RISE=[[104,25,-230,9],[-54,31,-438,-9]];
// kind 0 chops down, 1 sweeps up; 2 is the airborne somersault, where the whole body turns.
export function pencilPose({t,kind,run,from=null}){
 const rest=carry(run);if(t==null||t>=P.swing+P.settle)return rest;
 const wind=.05,slash=.21;
 if(kind===2){const turn=airTurn(t),reach=[8,31,14,turn];
  if(t<.05)return mix(rest,[8,31,14,turn],smooth(t/.05));
  return t<.30?reach:mix([8,31,14,0],rest,smooth((t-.30)/.2));}
 const [a,b]=kind?RISE:CHOP,start=from||rest;
 if(t<wind)return mix(start,a,Math.sin(t/wind*Math.PI/2));
 if(t<slash)return mix(a,b,1-(1-(t-wind)/(slash-wind))**2.1);
 const over=mix(a,b,1.06);
 if(t<P.swing)return mix(b,over,Math.sin((t-slash)/(P.swing-slash)*Math.PI/2));
 // home by the short way round
 const home=rest.slice();while(home[2]-over[2]>180)home[2]-=360;while(home[2]-over[2]<-180)home[2]+=360;
 return mix(over,home,smooth((t-P.swing)/P.settle));
}
export const poseHand=(shoulder,p)=>[shoulder[0]+Math.cos(p[0]*D)*p[1],shoulder[1]+Math.sin(p[0]*D)*p[1]];
// Weapon card: run, chop, run, sweep.
export function pencilShowcase(t){const c=((t%2.2)+2.2)%2.2,kind=c<1.1?0:1,u=c%1.1-.45;return {run:t,t:u<0?null:u,kind};}

// ---- Shockwave heat ----
// Short bursts and steady single shots are free; holding the trigger overloads it.
export const HEAT=Object.freeze({max:4,shot:1,cool:.9,recharge:2});
