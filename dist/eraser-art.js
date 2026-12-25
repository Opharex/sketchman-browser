// Draws The Eraser mode: rubbed-out ground, the giant eraser, its warnings and crumbs.
import {ERASE_X,SWIPES} from './eraser-course.js?v=boss-02';
let sprite=null,loading=null;const PI=Math.PI,clamp=v=>Math.max(0,Math.min(1,v)),smooth=u=>{u=clamp(u);return u*u*(3-2*u);};
export function ensureEraserArt(){
 if(sprite)return Promise.resolve();
 return loading??=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{sprite=im;resolve();};im.onerror=()=>{loading=null;reject(new Error('Eraser art missing'));};im.src='eraser/eraser.webp?v=boss-02';});
}
const hash=n=>{const s=Math.sin(n*91.7)*43758.5453;return s-Math.floor(s);};
// (x,y) is the middle of the rubbing end; angle 0 stands upright.
export function drawEraser(c,x,y,angle=0,scale=1,alpha=1){if(!sprite)return;c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.globalAlpha*=alpha;c.drawImage(sprite,-62,-197,130,220);c.restore();}
const TOP=386,BOTTOM=523;
function rubbed(w){return w.course.gaps.filter(g=>g.x<ERASE_X&&g.x+g.w>-20).map(g=>({...g,left:g.x,right:Math.min(g.x+g.w,ERASE_X)}));}
// Ragged rubbed-out outline: long strokes in and out, fixed to the page.
function patch(c,g){
 const edge=(x,s,dir)=>{const p=[];for(let i=0;i<=15;i++){const y=TOP+(BOTTOM-TOP)*i/15;p.push([x+dir*((i%2?1:-1)*(2+7*hash(s+i))+5*Math.sin(i*.7+s)-(i<2?16-9*i:0)),y+(hash(s+i+40)-.5)*5]);}return p;};
 const live=g.x+g.w>ERASE_X;                      // still being rubbed: the edge is a soft moving front
 const l=edge(g.left,g.seed,-1),r=edge(g.right,live?g.seed+Math.floor(performance.now()/70):g.seed+17,1).reverse();
 [...l,...r].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
}
function trailingEdge(c,t){ // the page behind him is going too
 const s=Math.floor(t*7);c.moveTo(-20,-20);for(let i=0;i<=22;i++)c.lineTo(34+(i%2?13:-9)+hash(i*3+s)*12+Math.sin(i*.9+t)*7,i*30);c.lineTo(-20,660);c.closePath();
}
// Runs paint() with everything already rubbed out left untouched.
export function withoutRubbed(c,w,paint,{ground=true}={}){
 if(!w.course){paint();return;}
 c.save();c.beginPath();c.rect(-40,-40,1040,720);trailingEdge(c,w.t);if(ground)for(const g of rubbed(w))patch(c,g);c.clip('evenodd');paint();c.restore();
}
// What rubbing leaves: a ghost of the old line, pale smears and crumbs at the lip.
export function drawRubbed(c,w,ghost){
 if(!w.course)return;const gaps=rubbed(w);if(!gaps.length)return;
 c.save();c.beginPath();for(const g of gaps)patch(c,g);c.clip();
 ghost();c.fillStyle='#f4f2e2';c.globalAlpha=.84;c.fillRect(0,TOP,960,BOTTOM-TOP);
 c.lineCap='round';
 for(const g of gaps)for(let i=0;i<g.w/15;i++){const x=g.x+i*15+hash(g.seed+i)*9,y=TOP+22+hash(g.seed+i+9)*96;c.globalAlpha=.30+.3*hash(i+g.seed);c.strokeStyle=i%3?'#fffef8':'#b9c3cc';c.lineWidth=2+5*hash(i*2+g.seed);c.beginPath();c.moveTo(x,y+15);c.quadraticCurveTo(x+13,y,x+31,y-13);c.stroke();}
 c.restore();
 c.save();for(const g of gaps)for(const [x,n]of [[g.left,0],...(g.x+g.w<=ERASE_X?[[g.right,50]]:[])])for(let i=0;i<7;i++)crumb(c,x+(hash(g.seed+n+i)-.5)*42,478+hash(g.seed+n+i+7)*24,g.seed+n+i);c.restore();
}
function crumb(c,x,y,n,a=1){c.save();c.translate(x,y);c.rotate(hash(n)*6);c.globalAlpha=a;c.lineCap='round';c.strokeStyle='#9d3d52';c.lineWidth=5.5;c.beginPath();c.moveTo(-4,0);c.quadraticCurveTo(0,-3*hash(n+1),4,1);c.stroke();c.strokeStyle='#f79aaa';c.lineWidth=3;c.stroke();c.restore();}
function spray(c,x,y,t,n=9){for(let i=0;i<n;i++){const k=(t*2.4+i/n)%1,s=Math.floor(t*2.4+i/n)*n+i;crumb(c,x-k*(70+90*hash(s))+20*hash(s+2),y-Math.sin(k*PI)*(26+52*hash(s+1))+k*16,s,1-k*k);}}
// The eraser over the ground line. Drawn after the front ground.
export function drawRubbingEraser(c,w){
 const q=w.course;if(!q||q.press<=0)return;
 const p=smooth(q.press),on=q.rubbing?1:0,x=ERASE_X+20+Math.sin(w.t*27)*25*on,y=lerp(-70,496,p)+Math.abs(Math.cos(w.t*27))*-5*on;
 c.save();c.globalAlpha=.20*p;c.fillStyle='#1b2a3a';c.beginPath();c.ellipse(x+26+90*(1-p),505,62+40*(1-p),11,0,0,7);c.fill();c.restore();
 drawEraser(c,x,y,.30+Math.sin(w.t*27+.6)*.09*on,1.32);if(on)spray(c,x-20,494,w.t);
}
const lerp=(a,b,t)=>a+(b-a)*t;
// A shaded lane with arrows first, then the whole eraser comes through it.
export function drawSwipe(c,w,{under}){
 const s=w.course?.swipe;if(!s)return;const l=SWIPES[s.lane],mid=(l.top+l.bottom)/2,h=l.bottom-l.top,moving=s.t>=s.warn;
 if(under){
  const k=moving?1:smooth(s.t/.22),beat=.5+.5*Math.sin(s.t*17),right=moving?s.x:960;
  c.save();c.beginPath();c.rect(0,0,960,640);c.clip();
  // pencil shading across the lane
  if(right>0){c.save();c.beginPath();const n=16;for(let i=0;i<=n;i++)c.lineTo(right*i/n,l.top+(i%2?5:-4));for(let i=n;i>=0;i--)c.lineTo(right*i/n,l.bottom-4+(i%2?4:-5));c.closePath();c.clip();c.fillStyle='#3b4a63';c.globalAlpha=k*(.13+.05*beat);c.fillRect(0,l.top-10,right,h+20);c.strokeStyle='#3b4a63';c.lineWidth=5;c.globalAlpha=k*.13;c.beginPath();for(let x=-h;x<right;x+=17){c.moveTo(x,l.bottom+5);c.lineTo(x+h*.7,l.top-5);}c.stroke();c.restore();}
  if(!moving){c.lineCap=c.lineJoin='round';for(let i=0;i<5;i++){const f=(s.t*1.9-i*.16)%1,a=k*clamp(1.2-Math.abs(f-.4)*2.2),x=790-i*150,r=Math.min(38,h*.28);for(const [lw,col]of [[17,'#fffdf3'],[9,'#d5362f']]){c.globalAlpha=Math.max(.18*k,a);c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(x+r*.55,mid-r);c.lineTo(x-r*.35,mid);c.lineTo(x+r*.55,mid+r);c.stroke();}}}
  else{ // everything it passed is smeared pale for a moment
   c.globalAlpha=.75;const g=c.createLinearGradient(s.x,0,s.x+620,0);g.addColorStop(0,'#f7f5e8');g.addColorStop(1,'#f7f5e800');c.fillStyle=g;c.fillRect(s.x,l.top+4,620,h-8);
   c.lineCap='round';for(let i=0;i<9;i++){c.globalAlpha=.4;c.strokeStyle=i%2?'#ffffff':'#aeb9c6';c.lineWidth=2+4*hash(i);const y=l.top+h*(i+.5)/9;c.beginPath();c.moveTo(s.x+60,y);c.lineTo(s.x+260+260*hash(i+3),y+4*Math.sin(i));c.stroke();}
  }
  c.restore();return;
 }
 const peek=moving?0:smooth(s.t/.25)*34+Math.sin(s.t*40)*4*smooth((s.t-s.warn+.35)/.3)+18*smooth((s.t-s.warn+.18)/.18),x=moving?s.x:1040-peek*1.7,wob=moving?Math.sin(w.t*46)*.05:0;
 c.save();if(s.lane==='low')drawEraser(c,x-92,mid+6,PI/2+wob,.95);else drawEraser(c,x+2,l.bottom-12,.14+wob,1.34);
 if(moving)spray(c,x-30,s.lane==='low'?l.bottom-8:l.bottom-20,w.t,14);c.restore();
}
// Mode card picture: rubbing out the line he is about to leap.
export function drawEraserCard(c,x,y,scale,t){
 c.save();c.translate(x,y);c.scale(scale,scale);c.lineCap='round';const j=Math.sin(t*22);
 for(const [a,b]of [[-178,-52],[176,186]]){c.strokeStyle='#101d62';c.lineWidth=7;c.beginPath();c.moveTo(a,84);c.quadraticCurveTo((a+b)/2,81,b,85);c.stroke();}
 for(let i=0;i<9;i++){c.globalAlpha=.55;c.strokeStyle=i%2?'#ffffff':'#c3ccd6';c.lineWidth=4;c.beginPath();c.moveTo(-40+i*22,92);c.lineTo(-24+i*22,74);c.stroke();}
 c.globalAlpha=1;for(let i=0;i<6;i++)crumb(c,-34+i*26,86+4*hash(i),i+3);
 drawEraser(c,112+j*12,86,.34+j*.05,.72);c.restore();
}
