// Draws the endings from death.js with the jointed parts of whichever skin he is wearing.
import {drawScarf,figureTie} from './scarf.js?v=crew-01';
import {SCALE} from './death.js?v=bones-01';
import {bossSheet,ensureBossArt,bossArtReady} from './boss-figure.js?v=bones-01';
import {drawStick,SWOOSH,stickReady} from './boomerang-art.js?v=bones-01';
import {star,pencilReady,drawPencilItem} from './pencil-art.js?v=bones-01';
import {deskReady,deskPiece,drawRuler,band} from './desk-art.js?v=bones-01';
const PI=Math.PI,TAU=PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=u=>{u=clamp(u);return u*u*(3-2*u);},lerp=(a,b,t)=>a+(b-a)*t,hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};
export const ensureDeathArt=(skin,keep)=>ensureBossArt(skin,keep);
export const deathReady=skin=>bossArtReady(skin);
const FLOOR_LINE=496;
let scratch=null;
const HALF=170,Q=2;
// He is drawn on a small spare page when he has to be scorched, X-rayed or rubbed away.
function spare(cx,cy){if(!scratch){scratch=document.createElement('canvas');scratch.width=scratch.height=HALF*2*Q;}const g=scratch.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,scratch.width,scratch.height);g.setTransform(Q,0,0,Q,(HALF-cx)*Q,(HALF-cy)*Q);return g;}
const paste=(c,cx,cy)=>c.drawImage(scratch,cx-HALF,cy-HALF,HALF*2,HALF*2);
// His scarf goes the other way from him, then hangs, and lies down where the floor is.
const cloth={d:null,t:0,heading:0,flutter:1,floor:0};
function settle(d){
 const n=d.doll?.neck,vx=n?n.vx:0,vy=n?n.vy:0,calm=clamp(d.t/.9),dx=300*(1-calm)+30+vx,dy=190*calm-vy,want=clamp(Math.atan2(dy,Math.max(20,dx)),-1.45,1.45),dt=d.t-cloth.t;
 if(cloth.d!==d||dt<0){cloth.d=d;cloth.heading=0;}else cloth.heading+=(want-cloth.heading)*(1-Math.exp(-dt*9));
 cloth.t=d.t;cloth.flutter=.22+.78*Math.min(1,Math.hypot(vx,vy)/420+(1-calm));cloth.floor=d.cause==='pit'?1e6:d.floor+3;
}
// ---- The doll ----
function pieces(f,cut){
 const arm=r=>[['upperArm',r.from.x,r.from.y,r.a],['foreArm',r.mid.x,r.mid.y,r.b]],leg=r=>[['thigh',r.from.x,r.from.y,r.a],['shin',r.mid.x,r.mid.y,r.b],['foot',r.end.x,r.end.y,r.foot]],head=[['head',f.skull.x,f.skull.y,f.skull.a]];
 if(!cut)return [[leg(f.legs[1]),arm(f.far),leg(f.legs[0]),[['torso',f.hip.x,f.hip.y,f.torso]],head,arm(f.near)]];
 return [[leg(f.legs[1]),leg(f.legs[0]),[['torso',f.hip.x,f.hip.y,f.low,-1]]],[arm(f.far),[['torso',f.upHip.x,f.upHip.y,f.torso,1]],head,arm(f.near)]];
}
function drawFigure(c,skin,f,cut=null,{shadow=true}={}){
 const {rig,sheet}=bossSheet(skin),q=rig.scale;
 const part=(p,layer,dx=0,dy=0)=>{const r=rig.parts[p[0]];c.save();c.translate(p[1]+dx,p[2]+dy);c.rotate(p[3]);
  if(p[4]){const at=50*cut.k,t=Math.tan(cut.a)*24;c.beginPath();if(p[4]<0){c.moveTo(-30,-30);c.lineTo(at-t,-30);c.lineTo(at+t,30);c.lineTo(-30,30);}else{c.moveTo(90,-30);c.lineTo(at-t,-30);c.lineTo(at+t,30);c.lineTo(90,30);}c.closePath();c.clip();}
  c.drawImage(sheet,layer*r.w*q,r.y*q,r.w*q,r.h*q,-r.px,-r.py,r.w,r.h);
  if(p[4]&&layer===3){const at=50*cut.k,t=Math.tan(cut.a)*12;c.lineCap='round';c.beginPath();c.moveTo(at-t*.8,-9);c.lineTo(at+t*.8,9);c.strokeStyle='#fffdf3';c.lineWidth=5;c.stroke();}c.restore();};
 const tie=figureTie(skin,f.neck,f.torso,f.skull),hang={scale:1.3,t:cloth.t,heading:cloth.heading,flutter:cloth.flutter,floor:cloth.floor,shadow};drawScarf(c,skin,tie,hang);
 for(const half of pieces(f,cut)){
  if(shadow)for(const g of half)for(const p of g)part(p,0,3.8,5.2);
  for(const g of half)for(const p of g)part(p,1);
  for(const g of half){for(const p of g)part(p,2);for(const p of g)part(p,3);}
 }
 drawScarf(c,skin,tie,{...hang,front:true});
}
function bones(c,f){
 const line=(pts,w)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.lineWidth=w;c.stroke();},knob=(p,r=3)=>{c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();};
 c.save();c.lineCap=c.lineJoin='round';c.strokeStyle=c.fillStyle='#fffef0';
 for(const l of [...f.legs,f.near,f.far]){line([l.from,l.mid],3.2);line([l.mid,l.end],3);knob(l.from);knob(l.mid,3.4);knob(l.end,3.6);}
 line([f.hip,f.neck],2.6);for(let i=0;i<4;i++){const u=.42+i*.13,x=lerp(f.hip.x,f.neck.x,u),y=lerp(f.hip.y,f.neck.y,u),w=8-Math.abs(i-2)*1.5;line([{x:x-w,y:y+2},{x,y:y-1},{x:x+w,y:y+2}],2.2);}
 const {x,y,a}=f.skull;c.translate(x,y);c.rotate(a);c.beginPath();c.arc(0,-2,12.5,0,7);c.fill();c.fillRect(-7,6,14,7);c.fillStyle='#10143a';for(const s of [-1,1]){c.beginPath();c.ellipse(s*5+1.5,-1,3.7,4.6,0,0,7);c.fill();}c.fillRect(-4,9,1.4,4);c.fillRect(-.6,9,1.4,4);c.fillRect(2.8,9,1.4,4);c.restore();
}
function bolt(c,x0,y0,x1,y1,seed,w=3){const n=6,pts=[];for(let i=0;i<=n;i++){const u=i/n,j=i&&i<n?(hash(seed+i)-.5)*26:0;pts.push([lerp(x0,x1,u)+j,lerp(y0,y1,u)+(i&&i<n?(hash(seed+i*3)-.5)*26:0)]);}c.lineCap=c.lineJoin='round';for(const [lw,col]of [[w+5,'#ffffff'],[w+1.6,'#1670d6'],[w*.55,'#fff7a8']]){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=lw;c.stroke();}}
// A ragged edge travelling through the figure. up: from his feet to his head.
function wipe(g,x,y0,y1,k,up,seed){
 g.save();g.globalCompositeOperation='destination-out';const n=16,edge=up?lerp(y1+14,y0-26,k):lerp(y0-26,y1+14,k);g.beginPath();g.moveTo(x-HALF,edge);for(let i=0;i<=n;i++){const u=i/n;g.lineTo(x-90+180*u,edge+(hash(i+seed)-.5)*(up?26:16)+(i%2?7:-7));}g.lineTo(x+HALF,edge);g.lineTo(x+HALF,up?y1+HALF:y0-HALF);g.lineTo(x-HALF,up?y1+HALF:y0-HALF);g.closePath();g.fill();
 if(up){g.lineCap='round';g.lineWidth=15;for(let i=0;i<5;i++){g.globalAlpha=.75;g.beginPath();const y=edge-6-i*9;g.moveTo(x-60+18*hash(i+seed),y+10);g.lineTo(x+60-18*hash(i+seed+4),y-6);if(hash(i+seed*2)<.62-.09*i)g.stroke();}}
 g.restore();
}
// ---- Marks and scraps ----
function drawMark(c,m){
 const L={star:.34,boom:.62,slash:.30,smoke:.85,puff:.5,spark:.2,punch:.24}[m.kind],u=m.t/L;if(!(u<1))return;const e=1-(1-u)**2.6,s=m.seed;c.save();c.lineCap=c.lineJoin='round';
 if(m.kind==='star'){const k=m.small?.55:m.big?1.25:1;c.globalAlpha=u<.5?1:2-2*u;star(c,m.x,m.y,26*k*(.8+e),10,s,'#e8641b','#14214f',3);star(c,m.x,m.y,18*k*(.8+e),8,s+1,'#ffc928',null);star(c,m.x,m.y,9*k*(.8+e),7,s+2,'#fffbe6',null);for(let i=0;i<8;i++){const a=i/8*TAU+s,r=36*k*(1+e);c.beginPath();c.moveTo(m.x+Math.cos(a)*r,m.y+Math.sin(a)*r);c.lineTo(m.x+Math.cos(a)*(r+20*k*(1-u)),m.y+Math.sin(a)*(r+20*k*(1-u)));c.strokeStyle=i%2?'#14214f':'#e8641b';c.lineWidth=3*(1-u)+.6;c.stroke();}}
 else if(m.kind==='boom'){c.globalAlpha=u<.4?1:(1-u)/.6;const r=44+74*e;star(c,m.x,m.y,r,13,s,'#c9371a','#14214f',4);star(c,m.x,m.y,r*.78,11,s+1,'#f58a1f',null);star(c,m.x,m.y,r*.54,10,s+2,'#ffd23f',null);star(c,m.x,m.y,r*.3*(1-u*.5),8,s+3,'#fffef0',null);c.globalAlpha=(1-u)*.8;for(const [w,col]of [[9,'#ffffff'],[3.4,'#14214f']]){c.beginPath();c.arc(m.x,m.y,60+150*e,0,7);c.strokeStyle=col;c.lineWidth=w*(1-u)+.5;c.stroke();}}
 else if(m.kind==='slash'){c.translate(m.x,m.y);c.rotate(m.a);const w=210*Math.min(1,u*5),h=11*(1-u)**1.4;for(const [k,col]of [[2.1,'#14214f'],[1.35,'#ffffff'],[.5,'#bfe6ff']]){c.fillStyle=col;c.beginPath();c.moveTo(-w*.5,0);c.quadraticCurveTo(0,-h*k,w*.5,0);c.quadraticCurveTo(0,h*k,-w*.5,0);c.fill();}}
 else if(m.kind==='smoke'){const r=m.r*(.7+1.1*e),y=m.y-(m.rise?46*u:14*u);c.globalAlpha=(1-u)*.85;c.fillStyle='#4b4f5e';c.beginPath();for(let i=0;i<5;i++){const a=i*1.26+s;c.moveTo(m.x+Math.cos(a)*r*.5+r*.62,y+Math.sin(a)*r*.42);c.arc(m.x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.42,r*.62,0,7);}c.fill();c.strokeStyle='#23263a';c.lineWidth=1.6;c.beginPath();for(let a=0;a<8;a+=.5)c.lineTo(m.x+Math.cos(a+s)*r*(.95-a*.09),y+Math.sin(a+s)*r*(.8-a*.08));c.stroke();}
 else if(m.kind==='puff'){const r=m.r*(.5+.9*e),y=m.y-(m.rise?52:14)*e;c.globalAlpha=(1-u)*.9;c.fillStyle='#f4f3e6';c.strokeStyle='#6f8aa3';c.lineWidth=1.7;c.beginPath();c.arc(m.x,y,r,0,7);c.fill();c.beginPath();for(let a=0;a<8.5;a+=.5)c.lineTo(m.x+Math.cos(a)*r*(1-a*.07),y+Math.sin(a)*r*(1-a*.07));c.stroke();}
 else if(m.kind==='spark'){star(c,m.x,m.y,8*(1-u)+4,4,s,'#fff7a8','#1670d6',2);}
 else{c.globalAlpha=1-u;star(c,m.x,m.y,10+13*e,7,s,'#ffffff','#14214f',2.2);}
 c.restore();
}
function drawBit(c,b){
 const fade=b.t>b.life*.7&&!['ash','paper','crumb'].includes(b.kind)?clamp((b.life-b.t)/(b.life*.3)):clamp((3-b.t)*2);if(fade<=0)return;c.save();c.globalAlpha=fade;c.translate(b.x,b.y);c.rotate(b.a);const s=b.s;
 if(b.kind==='paper'){c.scale(1,.35+.65*Math.abs(Math.cos(b.t*8+b.s*7)));c.beginPath();c.moveTo(-6*s,-4*s);c.lineTo(5*s,-5*s);c.lineTo(7*s,3*s);c.lineTo(-4*s,5*s);c.closePath();c.fillStyle='#fffdf0';c.fill();c.strokeStyle='#5b7ea6';c.lineWidth=1.3;c.stroke();}
 else if(b.kind==='crumb'){c.beginPath();c.ellipse(0,0,5.5*s,2.5*s,0,0,7);c.fillStyle='#f08a9b';c.fill();c.strokeStyle='#a6475a';c.lineWidth=1;c.stroke();}
 else if(b.kind==='ash'){c.fillStyle=b.s>1?'#3b3f4d':'#7c8291';c.fillRect(-2.6*s,-1.6*s,5.2*s,3.2*s);}
 else{c.beginPath();c.arc(0,0,3.6*s,0,7);c.fillStyle='#23263a';c.fill();}
 c.restore();
}
// ---- His weapon ----
function drawGear(c,d,skin){
 const g=d.gear;if(!g)return;const boss=bossSheet(skin),gun=(name,k)=>{const r=boss.rig.parts[name],q=boss.rig.scale;c.save();c.scale(k,k);for(const [layer,dx,dy]of [[0,3.8,5.2],[1,0,0],[2,0,0],[3,0,0]])c.drawImage(boss.sheet,layer*r.w*q,r.y*q,r.w*q,r.h*q,-r.w/2+dx,-r.h/2+dy,r.w,r.h);c.restore();};
 if(g.kind==='glove'&&!g.loose&&g.hand&&deskReady(skin))band(c,skin,g.hand.x,g.hand.y,g.x,g.y,{width:7,wobble:9*Math.exp(-g.t*2),phase:g.t*60});
 c.save();c.translate(g.x,g.y);
 if(g.kind==='cape'){const w=Math.sin(g.t*9),flat=g.down?smooth((g.t-g.down)*7):0;c.rotate(g.a*(1-flat));const L=lerp(66,17,flat),W=lerp(30,56,flat),y=-L*.55;c.lineJoin='round';c.beginPath();c.moveTo(-W*.62,y);c.quadraticCurveTo(0,y-7,W*.62,y);c.quadraticCurveTo(W*(.95+.12*w),y+L*.5,W*(1+.1*w),y+L);for(let i=0;i<4;i++)c.quadraticCurveTo(W*(.75-.5*i),y+L+(i%2?-5:7)*(1-flat*.4)+4*w,W*(.5-.5*i),y+L+2*w*(i%2?1:-1));c.quadraticCurveTo(-W*(.95-.12*w),y+L*.5,-W*.62,y);c.closePath();c.strokeStyle='#fffdf3';c.lineWidth=9;c.stroke();c.fillStyle='#d32f2a';c.fill();c.strokeStyle='#5d0d16';c.lineWidth=2.8;c.stroke();c.lineWidth=1.8;c.beginPath();for(const k of [-.4,0,.38]){c.moveTo(W*k*.7,y+4);c.quadraticCurveTo(W*k+3*w,y+L*.5,W*k*1.3,y+L-5);}c.stroke();c.restore();return;}
 c.rotate(g.a);const kind=g.kind;
 if(kind==='boomerang')drawStick(c,skin,0,0,0,62,g.loose?0:1);
 else if(kind==='pencil'&&pencilReady(skin))drawPencilItem(c,skin,0,0,0,1.25);
 else if(kind==='ruler'&&deskReady(skin))drawRuler(c,skin,0,0,0,g.curve,1.22);
 else if(kind==='stapler'&&deskReady(skin)){const o=.10+.8*g.open;c.scale(1.2,1.2);c.translate(-42,2);deskPiece(c,skin,'base',0,0,o*.4);deskPiece(c,skin,'top',0,0,-o*.6);}
 else if(kind==='glove'&&deskReady(skin))deskPiece(c,skin,'glove',0,0,0,{scale:1.55});
 else if(kind==='bow'){c.lineCap='round';for(const [w,col]of [[10,'#fffdf3'],[5.4,SWOOSH[skin][0]],[2,SWOOSH[skin][1]]]){c.beginPath();c.moveTo(-8,-40);c.quadraticCurveTo(26,-22,17,0);c.quadraticCurveTo(26,22,-8,40);c.strokeStyle=col;c.lineWidth=w;c.stroke();}c.beginPath();c.moveTo(-8,-40);c.lineTo(-8+7*Math.sin(g.t*70)*Math.exp(-g.t*2.4),0);c.lineTo(-8,40);c.strokeStyle='#14214f';c.lineWidth=1.8;c.stroke();}
 else gun(kind==='shotgun'||kind==='launcher'?'shotgun':'smg',kind==='launcher'?1.28:kind==='pistol'?.78:1);
 if(g.flash>0){const x=kind==='shotgun'?58:34;star(c,x,-6,30,9,g.shots*3.1,'#ff8a1c','#7c1d0b',2.6);star(c,x,-6,17,8,g.shots*2+1,'#ffe14a',null);star(c,x-2,-6,8,7,g.shots,'#ffffff',null);}
 c.restore();
}
function drawStars(c,d){
 const s=d.stars;if(!s)return;const p=d.crown(),show=smooth(s.t*4);c.save();c.globalAlpha=show;for(const back of [true,false])for(let i=0;i<4;i++){const a=s.t*4.6+i*TAU/4,z=Math.sin(a);if((z<0)!==back)continue;star(c,p.x+Math.cos(a)*31,p.y-13+z*9,9.4+2*z,5,a*.7,'#ffd23f','#10355f',1.5);}c.restore();
}
function shadow(c,d,x,y){if(d.over(d.x+x*SCALE))return;const h=clamp((d.floor-y)/300);c.save();c.globalAlpha=.30*(1-h*.75);c.fillStyle='#27455a';c.beginPath();c.ellipse(x,d.floor+3,44*(1-h*.5),6.5*(1-h*.4),0,0,7);c.fill();c.restore();}
export function drawDeath(c,d,skin){
 settle(d);
 c.save();if(d.cause==='pit'){c.beginPath();c.rect(0,-40,960,FLOOR_LINE+40);c.clip();}
 c.translate(d.x,d.y);c.scale(SCALE,SCALE);
 const f=d.figure(),mid={x:(f.hip.x+f.neck.x)/2,y:(f.hip.y+f.neck.y)/2},cause=d.cause,cut=d.cut&&(d.cut.split||d.cut.shut)?d.cut.split?d.cut:null:null;
 if(!(d.gone>=1))shadow(c,d,mid.x,mid.y+20);
 if(d.torn!=null){ // the ragged hole he came through
  const k=smooth((d.t-d.torn)/.08),y=d.floor+3;c.save();for(const [r,col]of [[1.16,'#fffdf3'],[1.04,'#14214f'],[.94,'#c9d3d6']]){c.fillStyle=col;c.beginPath();for(let i=0;i<=20;i++){const a=i/20*TAU,q=(i%2?1.14:.9)+.2*(hash(i%20+5)-.5);c.lineTo(Math.cos(a)*50*q*r*k,y+Math.sin(a)*13*q*r*k);}c.closePath();c.fill();}c.restore();}
 for(const m of d.marks)if(m.kind==='smoke'||m.kind==='boom')drawMark(c,m);
 const under=d.gear&&['pencil','ruler'].includes(d.gear.kind);if(under)drawGear(c,d,skin);
 if(d.weapon===9&&d.doll)for(const [back,al]of [[36,.20],[18,.36]]){const p=d.ghosts[d.ghosts.length-1-back]||d.ghosts[0];if(p){c.save();c.globalAlpha=al;c.translate(-9-back*.6,0);drawFigure(c,skin,d.figure(p),d.cut?.split?d.cut:null,{shadow:false});c.restore();}}
 if(cause==='pop'){
  if(d.trail.length>2){c.save();c.lineCap=c.lineJoin='round';for(const [w,col]of [[7,'#ffffff'],[2.6,'#1f5fb8']]){c.strokeStyle=col;c.lineWidth=w;for(let i=2;i<d.trail.length;i+=1){if(i%5===0)continue;c.globalAlpha=.85*i/d.trail.length;c.beginPath();c.moveTo(...d.trail[i-1]);c.lineTo(...d.trail[i]);c.stroke();}}c.restore();}
  const r=d.root,flat=d.flat??1;c.save();c.translate(r.x,r.y-62);c.rotate(r.a);c.scale(flat,1+(1-flat)*.10);c.rotate(-r.a);c.translate(-r.x,-(r.y-62));
  // squashed across his body, whichever way he is pointing
  drawFigure(c,skin,f,null,{shadow:!d.husk});c.restore();
 }else if(cause==='zap'){
  const u=d.t/.85;if(u<1){const n=Math.floor(d.t/.045),xray=n%3!==0;
   if(xray){const g=spare(mid.x,mid.y);drawFigure(g,skin,f,null,{shadow:false});g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#10143a';g.fillRect(0,0,scratch.width,scratch.height);g.globalCompositeOperation='source-over';c.save();c.shadowColor='#6fc3ff';c.shadowBlur=26;paste(c,mid.x,mid.y);c.restore();bones(c,f);}
   else drawFigure(c,skin,f);
   for(let i=0;i<4;i++){const a=hash(n*7+i)*TAU,b=a+1.6+hash(n+i)*2;bolt(c,mid.x+Math.cos(a)*62,mid.y+Math.sin(a)*80,mid.x+Math.cos(b)*66,mid.y+Math.sin(b)*84,n*11+i,2.6);}}
  else if(d.gone<1){const g=spare(mid.x,mid.y);drawFigure(g,skin,f,null,{shadow:false});g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=.80;g.fillStyle='#23252f';g.fillRect(0,0,scratch.width,scratch.height);g.restore();wipe(g,mid.x,f.skull.y-14,f.legs[0].end.y+8,d.gone,false,Math.floor(d.t*30));paste(c,mid.x,mid.y);}
  if(d.ash!=null){const k=smooth((d.t-d.ash-.15)/.6);if(k>0){c.save();c.translate(-d.coastShift||0,d.floor+2);c.beginPath();c.moveTo(-46*k,2);c.quadraticCurveTo(-24*k,-7*k,-12*k,-15*k);c.quadraticCurveTo(2,-25*k,15*k,-14*k);c.quadraticCurveTo(26*k,-6*k,48*k,2);c.closePath();c.strokeStyle='#fffdf3';c.lineWidth=7;c.stroke();c.fillStyle='#4a4e5c';c.fill();c.strokeStyle='#1d2030';c.lineWidth=2.2;c.stroke();c.fillStyle='#8b91a1';for(let i=0;i<9;i++)c.fillRect((hash(i)-.5)*58*k,-3-11*k*hash(i+3)*(1-Math.abs(hash(i)-.5)),3.4,2);c.restore();}}
 }else if(cause==='erase'){
  if(d.gone<1){const g=spare(mid.x,mid.y);drawFigure(g,skin,f,null,{shadow:false});wipe(g,mid.x,f.skull.y-14,Math.max(f.legs[0].end.y,f.legs[1].end.y)+8,d.gone,true,Math.floor(d.t*24));paste(c,mid.x,mid.y);}
  // what a rubber leaves behind
  c.save();c.lineCap='round';c.strokeStyle='#7f9bbd';for(let i=0;i<9;i++){const y=d.root.y-10-i*15;if(i/9>d.gone)break;c.globalAlpha=.10+.07*hash(i);c.lineWidth=12;c.beginPath();c.moveTo(-30+14*hash(i+2),y+6);c.lineTo(32-14*hash(i+5),y-5);c.stroke();}c.restore();
 }else if(cause==='spin'&&!d.doll){
  const k=Math.cos(d.turn||0),w=(k<0?-1:1)*Math.max(.16,Math.abs(k)),u=clamp(d.t/1.05),[dark,bright]=SWOOSH[skin];c.save();c.translate(d.root.x,0);c.scale(w,1);c.translate(-d.root.x,0);drawFigure(c,skin,f);c.restore();
  c.save();c.lineCap='round';for(let i=0;i<7;i++){const y=d.root.y-14-i*20,r=34+18*Math.sin(i*1.1),a=(d.turn||0)*.8+i*1.7;for(const [lw,col]of [[5.5,'#ffffff'],[2.2,i%2?dark:bright]]){c.globalAlpha=(1-u**3)*.85;c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.ellipse(d.root.x,y,r,r*.24,d.root.a,a,a+2.1);c.stroke();}}c.restore();
 }else if(!(cause==='pit'&&d.gone)){
  if(d.scorch){const g=spare(mid.x,mid.y);drawFigure(g,skin,f);g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=.70;g.fillStyle='#1c1d26';g.fillRect(0,0,scratch.width,scratch.height);g.restore();paste(c,mid.x,mid.y);
   if(d.t>.35){const h=f.skull;c.save();c.translate(h.x,h.y);c.rotate(h.a);c.fillStyle='#fffef0';for(const s of [-1,1]){c.beginPath();c.ellipse(s*5.5+2,-1,4.2,d.t%1.3<.12?.8:4.8,0,0,7);c.fill();}c.fillStyle='#14161f';if(d.t%1.3>=.12)for(const s of [-1,1]){c.beginPath();c.arc(s*5.5+2.6,-.4,1.7,0,7);c.fill();}c.restore();}}
  else{c.save();if(d.face<0&&d.doll){}drawFigure(c,skin,f,cut);c.restore();}
  const at={torso:[f.hip,f.torso],thigh:[f.legs[0].from,f.legs[0].a],upperArm:[f.near.from,f.near.a]},len={torso:50,thigh:33,upperArm:25};
  for(const h of d.holes){if(h.t==null)continue;const [p,a]=at[h.part],q=1+.7*Math.exp(-(d.t-h.t)/.05);c.save();c.translate(p.x,p.y);c.rotate(a);c.translate(len[h.part]*h.k,h.o);c.beginPath();for(let i=0;i<11;i++){const b=i/11*TAU,r=h.r*q*(.86+.28*hash(i+h.k*9));c.lineTo(Math.cos(b)*r,Math.sin(b)*r);}c.closePath();c.fillStyle='#ecead9';c.fill();c.strokeStyle='#14214f';c.lineWidth=1.8;c.stroke();c.restore();}
 }
 if(!under)drawGear(c,d,skin);
 for(const b of d.bits)drawBit(c,b);
 for(const m of d.marks)if(m.kind!=='smoke'&&m.kind!=='boom')drawMark(c,m);
 drawStars(c,d);c.restore();
}
