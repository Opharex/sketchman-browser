// Shadow Clone, as in the 1.0.5 APK (dragon.That, types 13 and 14). One clone is seen; two unseen ones run
// 60 px above and 40 px below it. They pass through everything and hurt it on every frame they touch it.
// Sent off in the air it glides, always easing to his own height, so it comes down the way he does and runs
// once he lands. Sent off from the ground it runs, and tumbles only if he jumps while it is still out.
export const CLONE=Object.freeze({speed:1500,lanes:[0,-60,40],follow:.75,
 trail:{every:.016,life:.3,size:[48,9.6],spread:30},blast:{count:16,stagger:.008,life:.3,size:[80,9.6],spread:30}}); // S_ShadowTrail.par, S_ShadowBlast.par
export const launchClones=w=>CLONE.lanes.map(offset=>({kind:'clone',offset,side:offset!==0,pose:w.grounded?'run':'glide',poseAt:w.t,hit:new Map(),trail:[],due:0}));
export function moveClone(b,dt,w){
 b.y+=(w.y-64+b.offset-b.y)*(1-Math.pow(CLONE.follow,dt*60));
 const pose=w.grounded?'run':b.pose==='run'?'roll':b.pose;if(pose!==b.pose){b.pose=pose;b.poseAt=w.t;}
 if(b.side)return;
 for(const q of b.trail)q.t+=dt;while(b.trail.length&&b.trail[0].t>CLONE.trail.life)b.trail.shift();
 b.due-=dt;while(b.due<=0){b.due+=CLONE.trail.every;b.trail.push({x:b.x,y:b.y,t:0,seed:++b.puffs||(b.puffs=1)});}
}
