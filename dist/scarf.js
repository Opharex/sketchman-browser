// The loose end of a scarf, for the skins that wear one. It is drawn live rather than in the frames, so it can
// stream behind him, follow his jumps and settle on the floor when he falls.
import {TIES} from './tail-rig.js?v=crew-01';
const PI=Math.PI,TAU=PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),N=12,INK='#18151d';
export const SCARVES=Object.freeze({
 scrap_reaper:{tie:'neck',length:50,cloth:'#5c584f',light:'#7d776a'},
 chain_ninja:{tie:'head',length:40,cloth:'#3aa52a',light:'#76d95c'},
 moon_blade:{tie:'neck',length:34,cloth:'#8d7bc8',light:'#b9abe6'},
 yellow_jacket:{tie:'neck',length:46,cloth:'#7c2433',light:'#b04a58'}
});
export const hasScarf=skin=>Object.hasOwn(SCARVES,skin);
// The air it hangs in: the clock of whatever is on screen, and how fast he is rising or falling.
const air={t:0,rise:0};
export function blow(t,vy=0){const dt=t-air.t,k=dt<0||dt>.25?1:1-Math.exp(-dt*11);air.rise+=(clamp(-vy/900,-.72,.72)-air.rise)*k;air.t=t;}
// Where it is tied in one of the original frames, from the frame's centre. The cape replaces it on SuperSketchman.
export function frameTie(skin,frame){
 const s=SCARVES[skin],p=TIES[frame.replace(/^CHR_/,'')];if(!s||!p||/^CHR_(Dea|Super)/.test(frame))return null;
 return s.tie==='head'?{x:p[2],y:p[3]}:{x:p[0],y:p[1]};
}
// The armless bodies used with the drawn-arm weapons: the seventeen running frames, then the jump.
export function cellTie(skin,index,w,h){const p=frameTie(skin,index===17?'CHR_JumpNGun_01':'CHR_RunNGun_'+String(index+1).padStart(2,'0'));return p&&{x:p.x+w/2,y:p.y+h/2};}
// The same for the jointed figure (bosses, endings), which is a size bigger.
export function figureTie(skin,neck,torso,skull,k=1.3){
 const s=SCARVES[skin];if(!s)return null;const head=s.tie==='head',a=head?skull.a:torso+PI/2,o=head?skull:neck,bx=head?-13.4:-7.5,by=head?-5.2:-3.2;
 return {x:o.x+(bx*Math.cos(a)-by*Math.sin(a))*k,y:o.y+(bx*Math.sin(a)+by*Math.cos(a))*k};
}
// Walks along the cloth from the knot. heading: the way it streams, 0 being straight back. floor: it lies down there.
export function scarfLine(length,{t=air.t,heading=air.rise,floor=Infinity,flutter=1}={}){
 const step=length/N,pts=[];let x=0,y=0;
 for(let i=0;i<=N;i++){
  const u=i/N,wave=(.20+.62*u)*flutter*Math.sin(TAU*(1.05*u-2.1*t)+.6)+(.10+.16*u)*flutter*Math.sin(TAU*(.6*u-.83*t)),a=PI-(heading*(.35+.65*Math.min(1,u*2))-.14+wave);
  pts.push({x,y,a});let nx=x+Math.cos(a)*step,ny=y+Math.sin(a)*step;
  if(ny>floor){ny=Math.max(Math.min(y,floor),floor);nx=x-Math.sqrt(Math.max(0,step*step-(ny-y)**2))*(Math.cos(a)>.35?-1:1);}
  x=nx;y=ny;
 }
 return pts;
}
function edges(pts){
 const top=[],low=[];
 pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(N,i+1)],l=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/l,ny=(b.x-a.x)/l,h=4.3-1.3*i/N;top.push([p.x+nx*(h+(i%3===1?1.9:0)),p.y+ny*(h+(i%3===1?1.9:0))]);low.push([p.x-nx*(h+(i%3===2?1.9:0)),p.y-ny*(h+(i%3===2?1.9:0))]);});
 const e=pts[N],d=pts[N-1],l=Math.hypot(e.x-d.x,e.y-d.y)||1,ux=(e.x-d.x)/l,uy=(e.y-d.y)/l,at=(f,s)=>[e.x+ux*f-uy*s,e.y+uy*f+ux*s];
 return {top,low,end:[at(5.5,3.6),at(.6,0),at(7,-3.4)]};
}
const trace=(c,q)=>{c.beginPath();for(const p of q)c.lineTo(...p);};
// First call draws it behind him; with front, only the first bit over his collar, so the two read as one cloth.
export function drawScarf(c,skin,at,{scale=1,front=false,shadow=true,...how}={}){
 const s=SCARVES[skin];if(!s||!at)return;const {top,low,end}=edges(scarfLine(s.length,{...how,floor:how.floor==null?Infinity:(how.floor-at.y)/scale-3}));
 c.save();c.translate(at.x,at.y);c.scale(scale,scale);c.lineJoin=c.lineCap='round';
 if(front){const n=3,q=[...top.slice(0,n+1),...low.slice(0,n+1).reverse()];trace(c,q);c.fillStyle=s.cloth;c.fill();c.strokeStyle=INK;c.lineWidth=1.05;trace(c,top.slice(1,n+1));c.stroke();trace(c,low.slice(1,n+1));c.stroke();c.restore();return;}
 const all=[...top,...end,...low.slice().reverse()],shape=()=>{trace(c,all);c.closePath();};
 if(shadow){c.save();c.translate(2.6,3.6);c.globalAlpha*=.28;c.fillStyle=c.strokeStyle='#4a5563';c.lineWidth=3;shape();c.fill();c.stroke();c.restore();}
 c.strokeStyle='#fdfcf4';c.lineWidth=4.4;shape();c.stroke();c.fillStyle=s.cloth;c.fill();
 // pencil shading: light along the upper edge, and dark where a fold turns away
 c.strokeStyle=s.light;c.lineWidth=.8;c.beginPath();for(let i=1;i<N;i++)for(const k of [.12,.5]){const u=(a,b)=>a+(b-a)*k,x=u(top[i][0],top[i+1][0]),y=u(top[i][1],top[i+1][1]),X=u(low[i][0],low[i+1][0]),Y=u(low[i][1],low[i+1][1]),r=i%2?.62:.8;c.moveTo(x+(X-x)*.16,y+(Y-y)*.16);c.lineTo(x+(X-x)*r-1.2,y+(Y-y)*r);}c.stroke();
 c.fillStyle='rgba(24,21,29,.27)';for(let i=2;i<N;i++){const dy=(top[i+1][1]+low[i+1][1]-top[i][1]-low[i][1]);if(dy<-1.1){trace(c,[top[i],top[i+1],low[i+1],low[i]]);c.fill();}}
 c.strokeStyle=INK;c.lineWidth=1.05;shape();c.stroke();c.restore();
}
