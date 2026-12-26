// Shadow Clone. Three copies of him leave at full speed and each keeps to its own business:
// a glide stays a level glide, a flip keeps flipping until it lands, and feet on the ground run.
// The first goes straight ahead; the other two peel off after whatever it would miss.
export const CLONE=Object.freeze({speed:1500,ground:428,ceiling:46,half:[12,38],gravity:900,turn:20,sight:955,
 trail:{every:.016,life:.3,size:[24,5],spread:30},blast:{count:16,stagger:.008,life:.3,size:[40,5],spread:30}}); // from the APK's S_ShadowTrail / S_ShadowBlast
export function launchClones(w,gliding){
 const y=w.y-64,air=!w.grounded,pack={taken:new Set()};
 return [0,1,2].map(role=>({kind:'clone',role,side:role>0,pack,glide:air&&gliding,age:0,trail:[],hit:new Map(),
  x:150+28-role*24,y:Math.max(CLONE.ceiling,Math.min(CLONE.ground,y+(air?[0,-58,58][role]:0))),vx:CLONE.speed,
  // Off the ground one of the pair leaps, so the three are never in one line.
  vy:air?(gliding?0:-60):role===1?-400:0,prey:null}));
}
// What he looks like right now. It never depends on what the player does next.
export const clonePose=b=>b.y>=CLONE.ground-3?'run':b.glide?'glide':'roll';
const middle=(e,w)=>e===w.boss?w.bossAim():{x:e.x+(e.ox||0),y:e.y-e.h/2};
function choosePrey(b,w){
 const lead=w.bullets.find(o=>o.pack===b.pack&&o.role===0),lane=lead?lead.y:b.y,seen=w.targets().filter(e=>!b.pack.taken.has(e)&&e.x>b.x+30&&e.x<CLONE.sight);
 const missed=e=>{const y=middle(e,w).y;return Math.abs(y-lane)>e.h/2+CLONE.half[1];};
 // First the nearest thing the leader is going to miss, then anything nobody has claimed.
 const pick=seen.sort((p,q)=>(missed(q)-missed(p))||p.x-q.x)[0];
 if(w.boss?.vulnerable&&w.bossAim().x>b.x+30&&!(pick&&missed(pick)))return w.boss;
 if(pick)b.pack.taken.add(pick);return pick||null;
}
export function moveClone(b,dt,w){
 b.age+=dt;const C=CLONE;
 if(b.role){
  const p=b.prey;if(p&&(p===w.boss?!w.boss?.vulnerable:p.dead||p.dying||p.hp<=0)||p&&middle(p,w).x<b.x-6)b.prey=null;
  if(!b.prey&&b.age>.03)b.prey=choosePrey(b,w);
 }
 if(b.prey){
  const at=middle(b.prey,w),dx=Math.max(8,at.x-b.x),dy=Math.max(C.ceiling,Math.min(C.ground,at.y))-b.y,l=Math.hypot(dx,dy),k=1-Math.exp(-C.turn*dt);
  b.vx+=(dx/l*C.speed-b.vx)*k;b.vy+=(dy/l*C.speed-b.vy)*k;
 }else{const k=1-Math.exp(-C.turn*dt);b.vx+=(C.speed-b.vx)*k;if(b.glide)b.vy-=b.vy*k;else{if(b.vy<-420)b.vy+=(-420-b.vy)*k;b.vy+=C.gravity*dt;}}
 const next=b.y+b.vy*dt;
 if(next>=C.ground){b.y=C.ground;b.vy=0;}else if(next<C.ceiling){b.y=C.ceiling;b.vy=0;}
 for(const q of b.trail)q.t+=dt;b.trail.push({x:b.x,y:b.y,t:0,pose:clonePose(b),run:w.t,seed:w.t*60+b.role*7});while(b.trail.length&&b.trail[0].t>C.trail.life)b.trail.shift();
}
// He is as big as he looks, not a point.
export function cloneTouches(b,x0,y0,left,top,right,bottom,segment){const [w,h]=CLONE.half;return segment(x0,y0,b.x,b.y,left-w,top-h,right+w,bottom+h);}
