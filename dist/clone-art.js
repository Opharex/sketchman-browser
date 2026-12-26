// Draws the Shadow Clone the way the APK does: added to the page as light, so it is a pale ghost of him,
// with the glow it trails and the burst it leaves from.
import {CLONE} from './shadow-clone.js?v=clone-02';
import {frameOf,frameName} from './animation.js?v=desk-01';
const hash=n=>{const s=Math.sin(n*127.1+3.3)*43758.5453;return s-Math.floor(s);},lerp=(a,b,t)=>a+(b-a)*t;
const FRAMES={run:t=>frameName('CHR_Run_',frameOf('run',t)),roll:t=>frameName('CHR_Roll_',frameOf('roll',t)),glide:t=>frameName('CHR_Glide_',frameOf('glide',t))};
// The recovered particle: its colour goes from deep blue to white as it shrinks away.
let glows=null;
function glow(u){
 glows??=Array.from({length:6},(_,i)=>{const v=i/5,c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),rgb=[0,69,102].map(n=>Math.round(lerp(n,255,v))).join(','),G=g.createRadialGradient(32,32,1,32,32,32);G.addColorStop(0,`rgba(${rgb},1)`);G.addColorStop(.35,`rgba(${rgb},.62)`);G.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=G;g.fillRect(0,0,64,64);return c;});
 return glows[Math.min(5,Math.round(u*5))];
}
function puff(c,x,y,u,size){if(u<0||u>1)return;const s=lerp(size[0],size[1],u);c.globalAlpha=u<.5?lerp(.784,.392,u*2):lerp(.392,0,u*2-1);c.drawImage(glow(u),x-s/2,y-s/2,s,s);}
export function drawCloneBlast(c,b){const B=CLONE.blast;c.save();c.globalCompositeOperation='lighter';for(let i=0;i<B.count;i++)puff(c,b.x+(hash(i+b.x)*2-1)*B.spread,b.y+(hash(i+40)*2-1)*B.spread,(b.t-i*B.stagger)/B.life,B.size);c.restore();}
// paint(frame,x,y) draws him in the skin he is wearing.
export function drawClone(c,b,t,paint){
 if(b.side)return;const T=CLONE.trail;c.save();c.globalCompositeOperation='lighter';
 for(const q of b.trail)puff(c,q.x,q.y+(hash(q.seed)*2-1)*T.spread,q.t/T.life,T.size);
 c.globalAlpha=1;paint(FRAMES[b.pose](t-b.poseAt),b.x,b.y);c.restore();
}
