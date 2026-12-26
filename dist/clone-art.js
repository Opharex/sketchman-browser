// Draws the Shadow Clones: shadow puffs and fading copies behind them, and the burst they leave from.
import {CLONE,clonePose} from './shadow-clone.js?v=clone-01';
import {frameOf,frameName} from './animation.js?v=desk-01';
const hash=n=>{const s=Math.sin(n*127.1+3.3)*43758.5453;return s-Math.floor(s);},lerp=(a,b,t)=>a+(b-a)*t;
const FRAMES={run:t=>frameName('CHR_Run_',frameOf('run',t)),roll:t=>frameName('CHR_Roll_',frameOf('roll',t)),glide:t=>frameName('CHR_Glide_',frameOf('glide',t))};
let puffs=null;
// Three soft ink blots, painted once: deep blue-black, mid blue, and the pale glow at the heart.
function puff(k){
 puffs??=[['8,24,58',.62],['0,69,102',.55],['150,214,255',.75]].map(([rgb,a])=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),G=g.createRadialGradient(32,32,2,32,32,32);G.addColorStop(0,`rgba(${rgb},${a})`);G.addColorStop(.45,`rgba(${rgb},${a*.6})`);G.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=G;g.fillRect(0,0,64,64);return c;});
 return puffs[k];
}
const blot=(c,k,x,y,r,a)=>{if(a<=0||r<=0)return;c.globalAlpha=a;c.drawImage(puff(k),x-r,y-r,r*2,r*2);};
export function drawCloneBlast(c,b){
 const B=CLONE.blast;c.save();
 for(let i=0;i<B.count;i++){const u=(b.t-i*B.stagger)/B.life;if(u<0||u>1)continue;const a=u<.5?lerp(.85,.5,u*2):lerp(.5,0,u*2-1),r=lerp(B.size[0],B.size[1],u),x=b.x+(hash(i+b.x)*2-1)*B.spread+u*18,y=b.y+(hash(i+40)*2-1)*(B.spread+8);blot(c,i%3?0:1,x,y,r*1.25,a);if(i%4===0)blot(c,2,x,y,r*.55,a*.8);}
 // torn ink streaks thrown out behind him as they go
 const u=b.t/.26;if(u<1){const e=1-(1-u)**2.2;c.lineCap='round';for(let i=0;i<11;i++){const a=Math.PI*(.55+.9*i/10),r0=26+54*e*(.6+.6*hash(i+3)),l=(26+22*hash(i+8))*(1-u);c.globalAlpha=(1-u)*.9;for(const [w,col]of [[6,'#ffffff'],[3,i%2?'#0b1c44':'#1d5f94']]){c.strokeStyle=col;c.lineWidth=w*(1-u*.6);c.beginPath();c.moveTo(b.x+Math.cos(a)*r0,b.y+Math.sin(a)*r0*.9);c.lineTo(b.x+Math.cos(a)*(r0+l),b.y+Math.sin(a)*(r0+l)*.9);c.stroke();}}}
 c.restore();
}
// paint(frame,x,y,alpha,rotation) draws him in the skin he is wearing.
export function drawClone(c,b,t,paint){
 const T=CLONE.trail;c.save();
 for(const q of b.trail){const u=q.t/T.life;if(u>=1)continue;const a=u<.5?lerp(.6,.36,u*2):lerp(.36,0,u*2-1),r=lerp(T.size[0],T.size[1],u)*1.15,x=q.x-10,y=q.y+(hash(q.seed)*2-1)*T.spread;blot(c,hash(q.seed+5)>.35?0:1,x,y,r,a);if(hash(q.seed+9)>.75)blot(c,2,x,y,r*.5,a);}
 c.restore();
 const lean=b.glide&&clonePose(b)==='glide'?Math.atan2(b.vy,b.vx)*.8:0;
 for(const [back,a]of [[6,.13],[4,.22],[2,.34]]){const q=b.trail[b.trail.length-1-back];if(q)paint(FRAMES[q.pose](q.run+b.role*.09),q.x,q.y,a,lean);}
 paint(FRAMES[clonePose(b)](t+b.role*.09),b.x,b.y,.86,lean);
}
