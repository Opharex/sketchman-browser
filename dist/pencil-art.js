// Draws the Giant Pencil: the two-handed swing, its smear, and the blue ink outlines.
import {drawScarf,cellTie} from './scarf.js?v=crew-01';
import {frameOf} from './animation.js?v=desk-01';
import {PENCIL,pencilPose,poseHand,airRing,airTurn} from './pencil-swing.js?v=launch-01';
import {armSheet,ensureBoomerangArt,SWOOSH} from './boomerang-art.js?v=bones-01';
const V='?v=pencil-01',D=Math.PI/180,CELL=[152,42],PIVOT=[44,21],sprites=new Map(),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=u=>{u=clamp(u);return u*u*(3-2*u);};
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};
export async function ensurePencilArt(skin){
 await Promise.all([ensureBoomerangArt(skin),sprites.has(skin)?null:new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{for(const id of sprites.keys())if(id!==skin)sprites.delete(id);sprites.set(skin,im);resolve();};im.onerror=()=>reject(new Error('Pencil art missing'));im.src='pencil/'+skin+'.webp'+V;})]);
}
export const pencilReady=skin=>sprites.has(skin)&&!!armSheet(skin);
export const drawPencilItem=(c,skin,x,y,a,scale)=>pencil(c,skin,x,y,a,{scale});
function pencil(c,skin,x,y,a,{layer=0,scale=1,alpha=1}={}){const im=sprites.get(skin);if(!im)return;c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);c.globalAlpha*=alpha;c.drawImage(im,0,layer*im.height/2,im.width,im.height/2,-PIVOT[0],-PIVOT[1],...CELL);c.restore();}
export function part(c,{sheet,rig},bone,layer,x,y,a){const q=rig.scale,[w,h]=rig.part;c.save();c.translate(x,y);c.rotate(a);c.drawImage(sheet,(bone*4+layer)*w*q,rig.partY*q,w*q,h*q,-rig.pivot[0],-rig.pivot[1],w,h);c.restore();}
// Elbow for a hand position; the hand is pulled in if it is out of reach.
export function reachArm(from,to,bone,side){
 const dx=to[0]-from[0],dy=to[1]-from[1],d=clamp(Math.hypot(dx,dy),.5,bone*2-.05),base=Math.atan2(dy,dx),a=base+side*Math.acos(d/2/bone),e=[from[0]+Math.cos(a)*bone,from[1]+Math.sin(a)*bone],h=[from[0]+Math.cos(base)*d,from[1]+Math.sin(base)*d];
 return {elbow:e,hand:h,a,b:Math.atan2(h[1]-e[1],h[0]-e[0])};
}
// Speed smear behind the point: tapering ink lines along the real path.
function smear(c,skin,swing,shoulder,run){
 if(swing.t==null||swing.t<.05||swing.t>.31)return;const [dark,bright]=SWOOSH[skin]||SWOOSH.default,fade=1-smooth((swing.t-.21)/.10),n=11,span=.10;
 const at=(t,r)=>{const p=pencilPose({...swing,t:Math.max(.045,t),run}),h=poseHand(shoulder,p),a=p[2]*D;return [h[0]+Math.cos(a)*r,h[1]+Math.sin(a)*r];};
 const end=Math.min(swing.t,.22);
 c.save();c.lineJoin=c.lineCap='round';
 const band=(r0,r1,color,alpha)=>{c.globalAlpha=alpha*fade;c.fillStyle=color;c.beginPath();for(let i=0;i<=n;i++){const u=i/n,p=at(end-span*(1-u),r1);i?c.lineTo(...p):c.moveTo(...p);}for(let i=n;i>=0;i--){const u=i/n;c.lineTo(...at(end-span*(1-u),r1-(r1-r0)*u));}c.closePath();c.fill();};
 band(34,97,'#ffffff',.55);band(56,95,bright,.42);band(80,95,dark,.62);
 for(let k=0;k<5;k++){const r=44+k*11;c.globalAlpha=(.75-.09*k)*fade;c.strokeStyle=k%2?'#ffffff':dark;c.lineWidth=k%2?2.6:1.5;c.beginPath();const back=span*(.55+.45*hash(k+swing.kind*7));for(let i=0;i<=n;i++){const p=at(end-back*(1-i/n),r);i?c.lineTo(...p):c.moveTo(...p);}c.stroke();}
 c.restore();
}
// The somersault: a pencilled ring marks everything he can reach, and the bold smear chases the point round it.
const airSmear=(c,skin,t,reach)=>ringSmear(c,skin,t,airRing(reach),airTurn(t)*D);
export function ringSmear(c,skin,t,{cx,cy,rx,ry},turn){
 if(t<.02||t>.36)return;const [dark,bright]=SWOOSH[skin]||SWOOSH.default,fade=1-smooth((t-.21)/.15),show=smooth((t-.02)/.035),n=72,start=.02;
 const at=(a,k)=>[cx*k+Math.cos(a)*rx*k,cy*k+Math.sin(a)*ry*k],band=(from,to,k0,k1,color,alpha,taper=false)=>{c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();for(let i=0;i<=n;i++){const p=at(from+(to-from)*i/n,k1);i?c.lineTo(...p):c.moveTo(...p);}for(let i=n;i>=0;i--)c.lineTo(...at(from+(to-from)*i/n,k1-(k1-k0)*(taper?i/n:1)));c.closePath();c.fill();};
 c.save();c.lineCap=c.lineJoin='round';
 // the whole edge, front and back, for as long as it can hit
 band(0,2*Math.PI,.80,1,'#ffffff',.42*fade*show);band(0,2*Math.PI,.88,1,bright,.26*fade*show);
 for(const [k,lw,color,alpha,seed]of [[1,5.4,'#ffffff',.9,0],[1,2.5,dark,.95,0],[.965,1.3,dark,.6,3],[.86,1.2,bright,.7,6]]){
  c.globalAlpha=alpha*fade*show;c.strokeStyle=color;c.lineWidth=lw;c.beginPath();for(let i=0;i<=n;i++){const a=i/n*2*Math.PI,p=at(a,k*(1+(hash(i%n+seed)-.5)*.014));i?c.lineTo(...p):c.moveTo(...p);}c.stroke();}
 // the strike itself, growing until it closes the circle
 band(start,start+turn,.56,.99,'#ffffff',.50*fade,true);band(start,start+turn,.72,.98,bright,.46*fade,true);band(start,start+turn,.89,1,dark,.70*fade,true);
 for(let i=0;i<5;i++){const k=.60+i*.075,from=start+turn*(.25+.4*hash(i+4));c.globalAlpha=(.8-.1*i)*fade;c.strokeStyle=i%2?'#ffffff':dark;c.lineWidth=i%2?2.8:1.5;c.beginPath();for(let j=0;j<=18;j++){const p=at(from+(start+turn-from)*j/18,k);j?c.lineTo(...p):c.moveTo(...p);}c.stroke();}
 c.restore();
}
// x,y is the frame centre, as for every Sketchman sprite.
export function drawPencilRunner(c,skin,x,y,{swing=null,run,air=false,scale=1,reach=1}){
 const kit=armSheet(skin);if(!kit||!sprites.has(skin))return false;const {sheet,rig}=kit,s=swing||{t:null,kind:0},index=air?17:frameOf('run',run)-1,[w,h]=rig.frame,q=rig.scale;
 const pose=pencilPose({...s,run}),shoulder=rig.shoulders[index],hand=poseHand(shoulder,pose),a=pose[2]*D,grip=[Math.cos(a)*13,Math.sin(a)*13];
 const near=reachArm(shoulder,[hand[0]-grip[0]*.4,hand[1]-grip[1]*.4],rig.bone,1),far=reachArm([shoulder[0]+3,shoulder[1]-.5],[hand[0]+grip[0],hand[1]+grip[1]],rig.bone,1);
 c.save();c.translate(x,y);c.scale(scale,scale);
 if(s.kind===2){airSmear(c,skin,s.t,reach);const cx=66-w/2,cy=72-h/2;c.translate(cx,cy);c.rotate(pose[3]*D);c.translate(-cx,-cy);c.translate(-w/2,-h/2);}
 else{c.translate(0,52);c.rotate(pose[3]*D);c.translate(-w/2,-h/2-52);smear(c,skin,s,shoulder,run);}
 const arm=(r,from,layer,dx=0,dy=0)=>{part(c,kit,0,layer,from[0]+dx,from[1]+dy,r.a);part(c,kit,1,layer,r.elbow[0]+dx,r.elbow[1]+dy,r.b);},sh=shoulder,sf=[shoulder[0]+3,shoulder[1]-.5];
 const behind=s.t==null||s.t>=PENCIL.swing+PENCIL.settle*.55||Math.cos(a)<-.2;     // over the shoulder it sits behind him
 arm(far,sf,0,3.4,4.6);arm(near,sh,0,3.4,4.6);pencil(c,skin,hand[0]+3.6,hand[1]+5,a,{layer:1});arm(far,sf,1);arm(near,sh,1);
 if(behind){pencil(c,skin,...hand,a);arm(far,sf,2);arm(far,sf,3);}
 const tie=cellTie(skin,index,w,h);drawScarf(c,skin,tie);
 c.drawImage(sheet,index%rig.columns*w*q,Math.floor(index/rig.columns)*h*q,w*q,h*q,0,0,w,h);drawScarf(c,skin,tie,{front:true});
 if(!behind){arm(far,sf,2);arm(far,sf,3);pencil(c,skin,...hand,a);}
 arm(near,sh,2);arm(near,sh,3);c.restore();return true;
}
// In the air between swings he keeps his own jump, roll and glide drawings.
export const HANDS=[[104,90],[100,92],[95,89],[89,81],[81,71],[74,22],[82,22],[92,24],[92,29],[94,34],[93,43],[94,49],[92,55],[90,65]];
export function drawPencilTucked(c,skin,frame,x,y,t){
 const n=Number(frame.slice(-2));if(frame.startsWith('CHR_Roll_')){pencil(c,skin,x-Math.cos(t*20)*24,y-Math.sin(t*20)*24,t*20);return;}
 if(frame.startsWith('CHR_Glide_')){pencil(c,skin,x+22,y+12,-.06+Math.sin(t*9)*.03);return;}
 const [hx,hy]=HANDS[n-1]||HANDS[0];pencil(c,skin,x+hx-66,y+hy-71.5,-2.2+clamp(n/14)*.5);
}
// ---- Blue ink outlines ----
const cache=new Map(),INK=[20,44,160];
// Trace a picture: its border and inner lines become blue ink on pale paper.
export function outlineOf(key,width,height,paint){
 if(cache.has(key))return cache.get(key);if(cache.size>40)cache.delete(cache.keys().next().value);
 const S=2,M=8,W=Math.ceil((width+M*2)*S),H=Math.ceil((height+M*2)*S),k=document.createElement('canvas');k.width=W;k.height=H;const g=k.getContext('2d',{willReadFrequently:true});g.scale(S,S);g.translate(M+width/2,M+height/2);paint(g);
 const img=g.getImageData(0,0,W,H),px=img.data,N=W*H,A=new Float32Array(N),L=new Float32Array(N);
 // the sprites carry a white sticker rim and a grey shadow; find the coloured body inside
 for(let i=0;i<N;i++){const r=px[i*4],gg=px[i*4+1],b=px[i*4+2],a=px[i*4+3]/255,hi=Math.max(r,gg,b),lo=Math.min(r,gg,b);L[i]=(r*.35+gg*.5+b*.15)/255;A[i]=a>.6&&(hi-lo>55||hi<120)?1:0;}
 const solid=new Uint8Array(N),R=3;for(let y=R;y<H-R;y++)for(let x=R;x<W-R;x++){let n=0;for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++)n+=A[(y+v)*W+x+u];solid[y*W+x]=n>15?1:0;}
 // Two-pass distance to the edge, from inside and from outside.
 const field=want=>{const f=new Float32Array(N);for(let i=0;i<N;i++)f[i]=solid[i]===want?0:99;const q=1.414;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;f[i]=Math.min(f[i],f[i-1]+1,f[i-W]+1,f[i-W-1]+q,f[i-W+1]+q);}
  for(let y=H-2;y>0;y--)for(let x=W-2;x>0;x--){const i=y*W+x;f[i]=Math.min(f[i],f[i+1]+1,f[i+W]+1,f[i+W+1]+q,f[i+W-1]+q);}return f;},toOut=field(0),toIn=field(1);
 const out=g.createImageData(W,H),o=out.data;
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,j=i*4;
  if(solid[i]){const wob=(hash(Math.floor(x/7)+Math.floor(y/7)*31)-.5)*1.3,edge=clamp(7.4+wob-toOut[i],0,1),gx=L[i+1]-L[i-1]+(L[i+W+1]-L[i+W-1]+L[i-W+1]-L[i-W-1])*.5,gy=L[i+W]-L[i-W]+(L[i+W+1]-L[i-W+1]+L[i+W-1]-L[i-W-1])*.5,line=clamp((Math.hypot(gx,gy)-.34)*3),ink=Math.max(edge,line*.85);
   o[j]=226+(INK[0]-226)*ink;o[j+1]=240+(INK[1]-240)*ink;o[j+2]=255+(INK[2]-255)*ink;o[j+3]=205+50*ink;}
  else{const d=toIn[i],a=clamp(5.4-d);if(a>0){o[j]=o[j+1]=o[j+2]=255;o[j+3]=235*a;}}
 }
 g.setTransform(1,0,0,1,0,0);g.putImageData(out,0,0);const r={canvas:k,w:W/S,h:H/S};cache.set(key,r);return r;
}
// picture(o) supplies {key,w,h,paint} for the captured thing.
export function drawEcho(c,o,t,picture){
 const art=picture(o),p=outlineOf(art.key,art.w,art.h,art.paint),big=Math.max(p.w,p.h),rest=Math.min(1,64/big),grow=o.state==='hunt'?smooth(o.t/(o.length||.4)):0,k=o.state==='orbit'?smooth(o.t/.34):1,pop=o.state==='orbit'&&o.t<.16?1+.25*Math.sin(o.t/.16*Math.PI):1;
 const size=((1+(rest-1)*k)+(Math.min(1,82/big)-rest)*grow)*pop*(1+.10*(o.z||0)*(o.state==='orbit'?1:0)),x=o.x,y=o.y;
 if(o.state==='hunt'){ // dashed pencil trail along the way it came
  c.save();c.lineCap='round';o.trail??=[];const last=o.trail.at(-1);if(!last||Math.hypot(last[0]-x,last[1]-y)>7)o.trail.push([x,y]);if(o.trail.length>14)o.trail.shift();
  for(let i=1;i<o.trail.length;i++){const u=i/o.trail.length;c.globalAlpha=u*.85;for(const [lw,col]of [[7*u+2,'#ffffff'],[3.6*u+.6,i%3?'#1b34aa':'#4fb0ff']]){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(...o.trail[i-1]);c.lineTo(...o.trail[i]);c.stroke();}}
  c.restore();}
 else o.trail=null;
 c.save();c.translate(x,y);const spin=o.shot?(o.state==='hunt'?(o.angle||0)+(o.source.kind==='boomerang'?t*22:0):t*3+o.seed):o.state==='hunt'?o.t*13:Math.sin(t*2.7+o.seed*2)*.16;c.rotate(spin);c.scale(size,size);c.drawImage(p.canvas,-p.w/2,-p.h/2,p.w,p.h);c.restore();
}
export function star(c,x,y,r,n,seed,fill,ink,lw){c.beginPath();for(let i=0;i<n*2;i++){const a=i/n*Math.PI+seed,l=r*(i%2?.52:1)*(1+.3*(hash(seed*9+i)-.5));c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);}c.closePath();c.lineJoin='round';if(ink){c.strokeStyle='#ffffff';c.lineWidth=lw+5;c.stroke();}c.fillStyle=fill;c.fill();if(ink){c.strokeStyle=ink;c.lineWidth=lw;c.stroke();}}
export function drawInkBurst(c,b){
 if(b.kind==='slap'){const u=b.t/.5;if(u>=1)return;const e=1-(1-u)**3;c.save();c.globalAlpha=u<.5?1:2-2*u;c.translate(b.x,b.y);c.scale(1,.26);
  for(const [k,col]of [[1.18,'#ffffff'],[1,'#1b34aa'],[.72,'#4f8df0']]){c.fillStyle=col;c.beginPath();for(let i=0;i<=22;i++){const a=i/22*6.2832,r=(30+30*e)*k*(1+.28*(hash(b.seed+i%22)-.5)+(i%3?0:.16));c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();}
  c.restore();c.save();c.lineCap='round';c.globalAlpha=1-u;for(let i=0;i<7;i++){const a=-Math.PI*(.08+.84*i/6),r0=22+26*e,r1=r0+20*(1-u);for(const [w,col]of [[5,'#ffffff'],[2.2,'#13246f']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(b.x+Math.cos(a)*r0,b.y+Math.sin(a)*r0*.8);c.lineTo(b.x+Math.cos(a)*r1,b.y+Math.sin(a)*r1*.8);c.stroke();}}c.restore();return;}
 const pop=b.kind==='pop',life=pop?.42:.24,u=b.t/life;if(u>=1)return;const e=1-(1-u)**2.4;c.save();c.lineCap='round';
 if(!pop){c.globalAlpha=1-u*u;star(c,b.x,b.y,20+26*e,8,b.x*.01,'#ffffff','#1b34aa',2.6);for(let i=0;i<8;i++){const a=i/8*6.283+.3;c.strokeStyle=i%2?'#1b34aa':'#4fb0ff';c.lineWidth=3*(1-u)+.6;c.beginPath();c.moveTo(b.x+Math.cos(a)*(26+34*e),b.y+Math.sin(a)*(26+34*e));c.lineTo(b.x+Math.cos(a)*(36+50*e),b.y+Math.sin(a)*(36+50*e));c.stroke();}c.restore();return;}
 c.globalAlpha=u<.45?1:1-(u-.45)/.55;const s=b.seed||1;
 if(u<.5){star(c,b.x,b.y,34+42*e,11,s,'#2f7fe6','#13246f',3);star(c,b.x,b.y,20+27*e,9,s+1,'#9fdcff',null);star(c,b.x,b.y,9+15*e,8,s+2,'#ffffff',null);}
 else for(let i=0;i<7;i++){const a=i*.9+s,d=26+30*e;c.fillStyle='#eaf5ff';c.strokeStyle='#2a49b8';c.lineWidth=2;c.beginPath();c.arc(b.x+Math.cos(a)*d,b.y+Math.sin(a)*d*.8,13*(1-u)+5,0,7);c.fill();c.stroke();}
 for(let i=0;i<15;i++){const a=hash(i+s)*6.283,v=62+94*hash(i+s+20),x=b.x+Math.cos(a)*v*e,y=b.y+Math.sin(a)*v*e+60*u*u,r=(2.4+4.6*hash(i+s+40))*(1-u*.6);c.fillStyle='#ffffff';c.beginPath();c.arc(x,y,r+1.8,0,7);c.fill();c.fillStyle=i%3?'#1b34aa':'#3f9df0';c.beginPath();c.ellipse(x,y,r*1.35,r*.85,a,0,7);c.fill();}
 c.restore();
}
// ---- Shockwave recharge bar, over his head ----
export function drawRecharge(c,x,y,k,t){
 const w=74,h=17,shake=k<.15?Math.sin(t*70)*2.5:0;c.save();c.translate(x-w/2+shake,y);c.lineJoin='round';
 const box=(d)=>{c.beginPath();c.moveTo(-d,1-d);c.lineTo(w+d,-1-d);c.lineTo(w+1+d,h+d);c.lineTo(1-d,h+1+d);c.closePath();};
 c.globalAlpha=.25;c.translate(3,4);box(3);c.fillStyle='#1b2a3a';c.fill();c.translate(-3,-4);c.globalAlpha=1;
 box(0);c.strokeStyle='#fffdf3';c.lineWidth=9;c.stroke();c.fillStyle='#d8e3ea';c.fill();
 c.save();box(-1);c.clip();const col=k<.4?['#e5533f','#ff9b80']:k<.8?['#f2a51d','#ffdc7a']:['#1c8fe6','#7bd6ff'];c.fillStyle=col[0];c.fillRect(0,-2,w*k,h+5);c.strokeStyle=col[1];c.lineWidth=3;c.globalAlpha=.8;c.beginPath();for(let i=-20;i<w*k;i+=9){c.moveTo(i,h+3);c.lineTo(Math.min(i+13,w*k),-2);}c.stroke();c.restore();
 box(0);c.strokeStyle='#10355f';c.lineWidth=2.8;c.stroke();
 // little bolt at the end
 c.beginPath();for(const [px,py]of [[-9,-7],[-19,10],[-11,9],[-15,24],[-1,5],[-9,6],[-3,-7]])c.lineTo(px,py);c.closePath();c.strokeStyle='#fffdf3';c.lineWidth=7;c.stroke();c.fillStyle='#ffd23f';c.fill();c.strokeStyle='#10355f';c.lineWidth=2.4;c.stroke();c.restore();
}
