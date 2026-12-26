// Draws the Stapler, Steel Ruler and Rubber Band Glove, what they carry and what they throw.
import {frameOf} from './animation.js?v=desk-01';
import {STAPLER,RULER,GLOVE,COVER_Y,pieceSize,stackLayout,staplerPose,rulerPose,glovePose,rulerTurn,twangRing,rulerReach,giantAt,clamp,smooth,lerp} from './desk-tools.js?v=launch-01';
import {armSheet,ensureBoomerangArt,SWOOSH} from './boomerang-art.js?v=desk-01';
import {reachArm,ringSmear,part,star,HANDS} from './pencil-art.js?v=launch-01';
const D=Math.PI/180,V='?v=desk-01',sheets=new Map(),loading=new Map();
// Mirrors PARTS in tools/skin-art/make_desk.py: width, height, pivot x, pivot y, scale. Shadows sit in the right half.
export const PARTS=(()=>{let y=0;return Object.freeze(Object.fromEntries([['top',128,48,22,32,3],['base',128,34,22,12,3],['ruler',136,34,24,17,3],['glove',58,50,14,25,6],['giant',196,172,40,90,3]].map(([n,w,h,px,py,q])=>{const r={w,h,px,py,q,y};y+=h*q;return [n,Object.freeze(r)];})));})();
export const SHEET=Object.freeze({half:588,height:1164});
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};
export async function ensureDeskArt(skin){
 if(!sheets.has(skin)&&!loading.has(skin))loading.set(skin,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>{for(const id of sheets.keys())if(id!==skin)sheets.delete(id);sheets.set(skin,im);resolve();});im.onerror=()=>reject(new Error('Desk tools art missing'));im.src='desk/'+skin+'.webp'+V;}).finally(()=>loading.delete(skin)));
 await Promise.all([ensureBoomerangArt(skin),loading.get(skin)]);
}
export const deskReady=skin=>sheets.has(skin)&&!!armSheet(skin);
export const deskPiece=(...a)=>piece(...a);
export function drawRuler(c,skin,x,y,a,curve,scale){c.save();c.translate(x,y);c.scale(scale,scale);ruler(c,skin,0,0,a,curve);c.restore();}
function piece(c,skin,n,x,y,a,{shadow=false,scale=1}={}){const im=sheets.get(skin),p=PARTS[n];if(!im)return;c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);c.drawImage(im,shadow?SHEET.half:0,p.y,p.w*p.q,p.h*p.q,-p.px,-p.py,p.w,p.h);c.restore();}
// The ruler is cut into thin slices laid along a curve, so it can flex.
const RULER_LENGTH=104,from=6;
export function rulerPath(x,y,a,curve,n=26){const out=[{x:x+Math.cos(a)*from,y:y+Math.sin(a)*from,a}],ds=(RULER_LENGTH-from+3)/n;let px=out[0].x,py=out[0].y;for(let i=0;i<n;i++){const t=a+curve*D*((i+.5)/n)**1.25;px+=Math.cos(t)*ds;py+=Math.sin(t)*ds;out.push({x:px,y:py,a:t});}return out;}
function ruler(c,skin,x,y,a,curve,shadow=false,alpha=1){
 const im=sheets.get(skin),p=PARTS.ruler,q=p.q;if(!im)return;const ox=shadow?SHEET.half:0;c.save();c.globalAlpha*=alpha;
 if(Math.abs(curve)<1.2){c.translate(x,y);c.rotate(a);c.drawImage(im,ox,p.y,p.w*q,p.h*q,-p.px,-p.py,p.w,p.h);c.restore();return;}
 const n=26,path=rulerPath(x,y,a,curve,n),ds=(RULER_LENGTH-from+3)/n;
 c.save();c.translate(x,y);c.rotate(a);c.drawImage(im,ox,p.y,(p.px+from+.5)*q,p.h*q,-p.px,-p.py,p.px+from+.5,p.h);c.restore();
 for(let i=0;i<n;i++){const s=path[i],e=path[i+1],end=i===n-1?p.w-p.px-from-ds*n:0,w=ds+1+Math.max(0,end);c.save();c.translate(s.x,s.y);c.rotate(e.a);c.drawImage(im,ox+(p.px+from+i*ds-.5)*q,p.y,Math.min(w*q,p.w*q-(p.px+from+i*ds-.5)*q),p.h*q,-.5,-p.py,Math.min(w,p.w-(p.px+from+i*ds-.5)),p.h);c.restore();}
 c.restore();
}
const colours=skin=>SWOOSH[skin]||SWOOSH.default;
// Rubber band: two strands that thin out as they stretch and hum when they stop.
export function band(c,skin,ax,ay,bx,by,{width=7,wobble=0,phase=0}={}){
 const [dark,bright]=colours(skin),dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);if(d<3)return;const nx=-dy/d,ny=dx/d,w=width*(1/(1+d/420)),gap=w*.72,n=Math.max(2,Math.ceil(d/16));
 c.save();c.lineCap=c.lineJoin='round';
 const strand=(side)=>{c.beginPath();for(let i=0;i<=n;i++){const u=i/n,o=side*gap+Math.sin(u*Math.PI)*wobble*Math.sin(phase+side*.9)+Math.sin(u*Math.PI*3)*wobble*.3*Math.cos(phase*1.7);const x=ax+dx*u+nx*o,y=ay+dy*u+ny*o;i?c.lineTo(x,y):c.moveTo(x,y);}};
 for(const side of [1,-1]){strand(side);c.strokeStyle='#ffffff';c.lineWidth=w+4.4;c.globalAlpha=.95;c.stroke();}
 for(const side of [1,-1]){strand(side);c.strokeStyle=dark;c.lineWidth=w+1.4;c.globalAlpha=1;c.stroke();strand(side);c.strokeStyle=bright;c.lineWidth=Math.max(1,w-1.6);c.stroke();c.save();c.translate(-nx*side*w*.18,-ny*side*w*.18-.6);strand(side);c.strokeStyle='#ffffff';c.globalAlpha=.55;c.lineWidth=Math.max(.7,w*.2);c.stroke();c.restore();}
 c.restore();
}
// Ink streaks following a point back along its real path. at(t) gives [inner, outer] points.
function swoosh(c,skin,t,begin,end,fadeEnd,at,span=.075){
 if(t<begin||t>fadeEnd)return;const [dark,bright]=colours(skin),head=Math.min(t,end),tail=Math.max(begin,head-span),fade=1-smooth((t-end)/(fadeEnd-end)),n=12;if(head-tail<.004)return;const pts=Array.from({length:n+1},(_,i)=>at(tail+(head-tail)*i/n)),mid=(p,k)=>[lerp(p[0][0],p[1][0],k),lerp(p[0][1],p[1][1],k)];
 c.save();c.lineCap=c.lineJoin='round';
 const fill=(k0,k1,color,a)=>{c.globalAlpha=a*fade;c.fillStyle=color;c.beginPath();pts.forEach((p,i)=>{const q=mid(p,k1);i?c.lineTo(...q):c.moveTo(...q);});for(let i=n;i>=0;i--)c.lineTo(...mid(pts[i],k1-(k1-k0)*(i/n)));c.closePath();c.fill();};
 fill(.25,1,'#ffffff',.55);fill(.5,.99,bright,.42);fill(.8,.99,dark,.62);
 for(let k=0;k<5;k++){c.globalAlpha=(.75-.09*k)*fade;c.strokeStyle=k%2?'#ffffff':dark;c.lineWidth=k%2?2.6:1.5;c.beginPath();const skip=Math.floor(n*.5*hash(k+3));for(let i=skip;i<=n;i++){const q=mid(pts[i],.35+k*.13);i>skip?c.lineTo(...q):c.moveTo(...q);}c.stroke();}
 c.restore();
}
const handOf=(shoulder,arm)=>[shoulder[0]+Math.cos(arm[0]*D)*arm[1],shoulder[1]+Math.sin(arm[0]*D)*arm[1]];
const HINGE=36; // the fist closes round the stapler this far from its hinge
// x,y is the frame centre, as for every Sketchman sprite. s is {act,t,...} from DeskTools or the weapon card.
export function drawDeskRunner(c,skin,id,x,y,s,{run,air=false,scale=1,reach=1,tools=null,picture=null}={}){
 const kit=armSheet(skin);if(!kit||!sheets.has(skin))return false;
 const {sheet,rig}=kit,index=air?17:frameOf('run',run)-1,[w,h]=rig.frame,q=rig.scale,shoulder=rig.shoulders[index],args={...s,run};
 const pose=id===STAPLER.id?staplerPose(args):id===RULER.id?rulerPose(args):glovePose(args),hand=handOf(shoulder,pose.arm),a=pose.tool*D;
 const arm=reachArm(shoulder,hand,rig.bone,1),grip=arm.hand;
 c.save();c.translate(x,y);c.scale(scale,scale);c.translate(pose.dx,0);
 if(id===RULER.id&&s.act==='twang'&&s.kind===2){ringSmear(c,skin,s.t,twangRing(s.power,reach),rulerTurn(s.t)*D);const cx=66-w/2,cy=72-h/2;c.translate(cx,cy);c.rotate(pose.turn*D);c.translate(-cx,-cy);c.translate(-w/2,-h/2);}
 else{c.translate(0,52);c.rotate(pose.lean*D);c.translate(-w/2,-h/2-52);}
 const limb=(layer,dx=0,dy=0)=>{part(c,kit,0,layer,shoulder[0]+dx,shoulder[1]+dy,arm.a);part(c,kit,1,layer,arm.elbow[0]+dx,arm.elbow[1]+dy,arm.b);};
 const body=()=>c.drawImage(sheet,index%rig.columns*w*q,Math.floor(index/rig.columns)*h*q,w*q,h*q,0,0,w,h);
 if(id===STAPLER.id){
  const hx=grip[0]-Math.cos(a)*HINGE,hy=grip[1]-Math.sin(a)*HINGE,up=a-pose.open*.62*D,dn=a+pose.open*.38*D;
  if(s.act==='chomp')swoosh(c,skin,s.t,.03,.1,.2,t=>{const p=staplerPose({...args,t}),g=handOf(shoulder,p.arm),k=p.tool*D,ox=p.dx-pose.dx;return [[g[0]+Math.cos(k-p.open*.62*D)*58+ox,g[1]-20+Math.sin(k-p.open*.62*D)*58],[g[0]+Math.cos(k+p.open*.38*D)*58+ox,g[1]+18+Math.sin(k+p.open*.38*D)*58]];},.06);
  limb(0,3.4,4.6);piece(c,skin,'base',hx+3.4,hy+5,dn,{shadow:true});piece(c,skin,'top',hx+3.4,hy+5,up,{shadow:true});limb(1);
  body();piece(c,skin,'base',hx,hy,dn);
  // the staple waiting under the head
  if(pose.open>14){c.save();c.translate(hx,hy);c.rotate(up);c.strokeStyle='#ffffff';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(84,2);c.lineTo(84,8);c.stroke();c.strokeStyle='#4a5a78';c.lineWidth=2.4;c.stroke();c.restore();}
  // What it holds sits in the jaws, between base and head, and goes exactly where the stapler goes.
  if(tools?.cover.length){c.save();c.translate(hx,hy);c.rotate(a+tools.nod);c.translate(HINGE+26-STAPLER.front,-COVER_Y+4);drawCover(c,tools,picture);c.restore();}
  piece(c,skin,'top',hx,hy,up);limb(2);limb(3);
 }else if(id===RULER.id){
  if(s.act==='twang'&&s.kind!==2)swoosh(c,skin,s.t,.012,.125,.25,t=>{const p=rulerPose({...args,t}),g=handOf(shoulder,p.arm),path=rulerPath(g[0],g[1],p.tool*D,p.curve,8),m=path[3],e=path.at(-1);return [[m.x,m.y],[e.x,e.y]];},.08);
  const behind=!s.act&&!(s.bend>.25),shiver=s.act==='twang'&&s.t>.12&&s.t<.5?clamp(Math.abs(pose.curve)/22):0;
  limb(0,3.4,4.6);ruler(c,skin,grip[0]+3.6,grip[1]+5,a,pose.curve,true);limb(1);
  if(behind)ruler(c,skin,...grip,a,pose.curve);
  body();
  if(!behind){if(shiver>.05)for(const [k,al]of [[-.9,.20],[-.4,.26],[.45,.30]])ruler(c,skin,...grip,a,pose.curve*k,false,al*shiver);ruler(c,skin,...grip,a,pose.curve);}
  limb(2);limb(3);
 }else{
  const G=GLOVE,dir=[Math.cos((s.aim||0)*D),Math.sin((s.aim||0)*D)],big=s.act==='giant',flying=big&&s.t>=G.wind&&s.t<G.wind+G.out+G.hang+G.back;
  let gx=grip[0],gy=grip[1],ga=a,k=1;
  if(flying){const f=giantAt(s.t,s.aim||0,s.length??G.length),ux=w/2+f.x-pose.dx-dir[0]*82,uy=h/2+f.y-dir[1]*82;
   // The lean turns the whole drawing about his feet; undo it so the fist lands exactly where it connects.
   const L=-pose.lean*D,ox=ux-w/2,oy=uy-(h/2+52);gx=w/2+ox*Math.cos(L)-oy*Math.sin(L);gy=h/2+52+ox*Math.sin(L)+oy*Math.cos(L);ga=(s.aim||0)*D+L;}
  else{gx+=dir[0]*pose.stretch-dir[1]*pose.side;gy+=dir[1]*pose.stretch+dir[0]*pose.side;}
  const stretch=Math.hypot(gx-grip[0],gy-grip[1]);
  if(s.act==='jab')swoosh(c,skin,s.t,.03,.09,.17,t=>{const p=glovePose({...args,t}),g=handOf(shoulder,p.arm),px=g[0]+dir[0]*(p.stretch+22)-dir[1]*p.side,py=g[1]+dir[1]*(p.stretch+22)+dir[0]*p.side;return [[px+dir[1]*15,py-dir[0]*15],[px-dir[1]*15,py+dir[0]*15]];},.05);
  if(flying&&s.t<G.wind+G.out+G.hang){const u=clamp((s.t-G.wind)/G.out),f=u<1?1:1-(s.t-G.wind-G.out)/G.hang,[dark,bright]=colours(skin);c.save();c.lineCap='round';const cg=[Math.cos(ga),Math.sin(ga)];
   for(let i=0;i<12;i++){const o=(i-5.5)*10+4*hash(i),len=(90+170*hash(i+7))*Math.min(1,stretch/220),b=18+30*hash(i+2),sx=gx-cg[0]*b-cg[1]*o,sy=gy-cg[1]*b+cg[0]*o;for(const [lw,col,al]of [[6,'#ffffff',.55],[2.4,i%3?dark:bright,.8]]){c.globalAlpha=al*f;c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx-cg[0]*len,sy-cg[1]*len);c.stroke();}}c.restore();}
  const size=big?lerp(.30,1,pose.giant):pose.size,name=big&&pose.giant>.02?'giant':'glove';
  if(name==='glove'&&!big)k=size;else k=name==='giant'?size:1;
  const squash=flying?1+.10*Math.sin(clamp((s.t-G.wind)/G.out)*Math.PI):1,wob=big?(s.t>G.wind+G.out?13*Math.exp(-(s.t-G.wind-G.out)/.08):5):4*clamp(stretch/60);
  limb(0,3.4,4.6);piece(c,skin,name,gx+3.6,gy+5,ga,{shadow:true,scale:k});limb(1);body();
  if(stretch>5){limb(2);limb(3);band(c,skin,grip[0],grip[1],gx+Math.cos(ga)*3,gy+Math.sin(ga)*3,{width:big?10:6.5,wobble:wob,phase:s.t*95});}
  c.save();c.translate(gx,gy);c.rotate(ga);c.scale(squash,1/squash);c.translate(-0,0);piece(c,skin,name,0,0,0,{scale:k});c.restore();
  if(stretch<=5){limb(2);if(!big||s.t>G.wind+.3)part(c,kit,0,3,shoulder[0],shoulder[1],arm.a);else limb(3);if(name==='glove'){part(c,kit,1,3,arm.elbow[0],arm.elbow[1],arm.b);piece(c,skin,name,gx,gy,ga,{scale:k});}}
 }
 c.restore();return true;
}
// In the air with nothing going on he keeps his own jump, roll and glide drawings.
export function drawDeskTucked(c,skin,id,frame,x,y,t,loaded=0){
 const n=Number(frame.slice(-2)),put=(px,py,a)=>{
  if(id===RULER.id){ruler(c,skin,px,py,a-.35,8*Math.sin(t*14));return;}
  if(id===GLOVE.id){piece(c,skin,'glove',px,py,a*.2-.3,{scale:1+.1*Math.min(1,loaded)+.22*(loaded>1)});return;}
  const b=a*.25,hx=px-Math.cos(b)*HINGE,hy=py-Math.sin(b)*HINGE;piece(c,skin,'base',hx,hy,b+.05);piece(c,skin,'top',hx,hy,b-.1);};
 if(frame.startsWith('CHR_Roll_')){const a=t*20;if(id===GLOVE.id)piece(c,skin,'glove',x+Math.cos(a)*16,y+Math.sin(a)*16,a,{scale:1+.22*(loaded>1)});else if(id===RULER.id)ruler(c,skin,x-Math.cos(a)*40,y-Math.sin(a)*40,a,0);else{const hx=x-Math.cos(a)*46,hy=y-Math.sin(a)*46;piece(c,skin,'base',hx,hy,a+.05);piece(c,skin,'top',hx,hy,a-.05);}return;}
 if(frame.startsWith('CHR_Glide_')){put(x+40,y+12,id===RULER.id?.3:-.1);return;}
 const [hx,hy]=HANDS[n-1]||HANDS[0];put(x+hx-66,y+hy-71.5,id===RULER.id?-1.5+clamp(n/14)*.4:-.6);
}
// ---- What is carried and thrown. picture(p) supplies {w,h,paint}. ----
function thing(c,p,picture){
 const art=picture(p);if(p.shot){const n=Math.min(4,p.wads||1),k=p.source.kind==='boomerang'?1:1.5;for(let i=n-1;i>=0;i--){c.save();c.translate((hash(i+p.seed)-.5)*(n>1?20:0),(i-(n-1)/2)*11);c.rotate((hash(i*3+p.seed)-.5)*.9);c.scale(k,k);art.paint(c);c.restore();}return;}
 const k=pieceSize(p).k;c.save();c.scale(k,k);art.paint(c);c.restore();
}
// One flat steel staple across a seam.
function staple(c,x,y,k){c.save();c.translate(x,y);c.scale(k,k);c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(-7,3.6);c.lineTo(-7,0);c.lineTo(7,0);c.lineTo(7,3.6);c.strokeStyle='#ffffff';c.lineWidth=5;c.stroke();c.strokeStyle='#2c3a58';c.lineWidth=2.6;c.stroke();c.strokeStyle='#e3ebf6';c.lineWidth=1;c.stroke();c.restore();}
// Drawn from the runner's centre line, nearest piece first, all square to the stapler.
function drawCover(c,tools,picture){
 const {at,seams}=stackLayout(tools.cover),n=at.length;
 tools.cover.forEach((p,i)=>{const {w}=pieceSize(p),pop=p.t<.18?.10*Math.sin(clamp((p.t-.06)/.12)*Math.PI):0,worn=1-p.hp/STAPLER.toughness;
  c.save();c.translate(at[i]+(p.offX||0)-(p.flash>0?2.5*Math.sin(p.flash*52):0),COVER_Y+(p.offY||0));c.scale(1-pop,1+pop);thing(c,p,picture);
  // bullets he has stopped, stuck in the front face
  for(let k=0;k<Math.min(6,p.pins);k++){const py=(k%3-1)*13+(hash(k*5+p.seed)-.5)*5,px=w/2-5-(k>2?9:0);c.beginPath();c.ellipse(px,py,5.5,2.9,0,0,7);c.strokeStyle='#fff';c.lineWidth=2.8;c.stroke();c.fillStyle='#8a2a20';c.fill();c.strokeStyle='#3b0f10';c.lineWidth=1.1;c.stroke();}
  if(worn>.3&&!p.shot){c.strokeStyle='#1b2436';c.lineWidth=1.7;c.lineCap=c.lineJoin='round';c.globalAlpha=.75;for(let k=0;k<(worn>.65?2:1);k++){let a=-1.2+k*2.1;c.beginPath();c.moveTo(w*.18,0);for(let j=1;j<4;j++){a+=(hash(j+k*4+p.seed)-.5)*.8;c.lineTo(w*.18-Math.cos(a)*j*6,Math.sin(a)*j*7);}c.stroke();}}
  c.restore();});
 for(let i=1;i<n;i++){const p=tools.cover[i],k=clamp((p.t-.07)/.05);if(k<=0)continue;const x=seams[i];staple(c,x,COVER_Y-11,k);staple(c,x,COVER_Y+11,k);}
}
export function drawFlung(c,p,skin,picture){
 const d=Math.hypot(p.vx,p.vy)||1,ux=p.vx/d,uy=p.vy/d,[dark,bright]=colours(skin),len=Math.min(130,d*p.t*.8,130);
 c.save();c.lineCap='round';for(let i=0;i<7;i++){const o=(i-3)*(p.shot?4:9),l=len*(.55+.45*hash(i+p.seed)),b=6+12*hash(i*2+p.seed),sx=p.x-ux*b-uy*o,sy=p.y-uy*b+ux*o;for(const [w,col,al]of [[5,'#ffffff',.6],[2.1,i%2?dark:bright,.85]]){c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx-ux*l,sy-uy*l);c.stroke();}}c.restore();
 for(const [back,al]of [[.030,.16],[.015,.30],[0,1]]){c.save();c.globalAlpha=al;c.translate(p.x-p.vx*back,p.y-p.vy*back);c.rotate(p.a-p.spin*back);thing(c,p,picture);c.restore();}
}
// ---- Impacts: the warm paper bursts used elsewhere in the notebook ----
export function drawToolMark(c,f){
 const life={smash:.32,slap:.22,punch:.30,ping:.18,staple:.24,blast:.34}[f.kind],u=f.t/life;if(!(u<1))return;const e=1-(1-u)**2.6,k=(f.big?(f.kind==='slap'?1.12:1.45):1)*(f.small?.62:1),s=f.seed;c.save();c.lineCap=c.lineJoin='round';c.globalAlpha=u<.5?1:1-(u-.5)/.5;
 const rays=(n,r0,r1,lw,a0=0,spread=6.283)=>{for(let i=0;i<n;i++){const a=a0+(i+.6*hash(i+s))/n*spread,q0=r0+(r1-r0)*e*.75,q1=r0+(r1-r0)*(.25+.75*e)*(.75+.5*hash(i*3+s));if(q1<=q0)continue;c.beginPath();c.moveTo(f.x+Math.cos(a)*q0,f.y+Math.sin(a)*q0);c.lineTo(f.x+Math.cos(a)*q1,f.y+Math.sin(a)*q1);c.strokeStyle='#ffffff';c.lineWidth=(lw+3.4)*(1-u*.6);c.stroke();c.strokeStyle=i%2?'#14214f':'#e8641b';c.lineWidth=lw*(1-u*.6);c.stroke();}};
 if(f.kind==='ping'){star(c,f.x,f.y,9+10*e,6,s,'#ffc928','#14214f',1.8);rays(5,8,26,2);}
 else if(f.kind==='staple'){star(c,f.x,f.y,11+14*e,8,s,'#dfe8f5','#33415f',2.4);rays(8,16,52,2.6);}
 else if(f.kind==='blast'){for(let i=0;i<9;i++){const a=(i-4)*.16,r0=18+60*e,r1=r0+(70+60*hash(i+s))*(1-u);c.beginPath();c.moveTo(f.x+Math.cos(a)*r0,f.y+Math.sin(a)*r0);c.lineTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1);c.strokeStyle='#ffffff';c.lineWidth=8*(1-u)+2;c.stroke();c.strokeStyle=i%2?'#14214f':'#e8641b';c.lineWidth=4*(1-u)+1;c.stroke();}star(c,f.x-8,f.y,24+34*e,9,s,'#ffc928','#14214f',3);star(c,f.x-8,f.y,12+16*e,8,s+1,'#fffbe6',null);}
 else{const r=(f.kind==='slap'?20:24)*k;star(c,f.x,f.y,r+r*1.15*e,f.kind==='punch'?9:10,s,'#e8641b','#14214f',2.8);star(c,f.x,f.y,r*.72+r*.8*e,8,s+1,'#ffc928',null);star(c,f.x,f.y,r*.36+r*.42*e,7,s+2,'#fffbe6',null);rays(f.big?13:9,r*1.2,r*3.1,3);
  if(f.kind==='punch'||f.big){c.beginPath();c.arc(f.x,f.y,r*(1.1+2.1*e),0,7);c.globalAlpha*=.8*(1-u);c.strokeStyle='#ffffff';c.lineWidth=6;c.stroke();c.strokeStyle='#14214f';c.lineWidth=2.2;c.stroke();}}
 c.restore();
}
// ---- Little dials over his head: spring tension, and punches banked ----
export function drawTension(c,x,y,k,t){
 if(k<=.06)return;const ready=k>=1,pop=ready?1+.10*Math.sin(t*22):1;c.save();c.translate(x,y);c.scale(pop,pop);c.globalAlpha=clamp((k-.06)*7);c.lineCap='round';
 const arc=(to,lw,col)=>{c.beginPath();c.arc(0,0,13,-Math.PI/2,-Math.PI/2+to*2*Math.PI);c.strokeStyle=col;c.lineWidth=lw;c.stroke();};arc(1,12,'#fffdf3');arc(1,8.4,'#10355f');arc(1,4.6,'#d8e3ea');arc(clamp(k),4.6,ready?'#ffb52e':'#1c8fe6');
 if(ready)star(c,0,0,8.5,5,t*2.2,'#ffd23f','#10355f',1.8);c.restore();
}
export function drawPunches(c,x,y,n,t){
 if(!n)return;c.save();c.translate(x-17,y);for(let i=0;i<3;i++){const on=i<n,last=i===2,p=n>=2&&last?1+.16*Math.sin(t*18):1;c.save();c.translate(i*17,last?-2:0);c.scale(p,p);if(last&&n>=2)star(c,0,0,12,6,t*1.8,'#ffd23f','#10355f',2.2);else{c.beginPath();c.arc(0,0,5.6,0,7);c.strokeStyle='#fffdf3';c.lineWidth=7;c.stroke();c.fillStyle=on?'#e5533f':'#d8e3ea';c.fill();c.strokeStyle='#10355f';c.lineWidth=2.2;c.stroke();}c.restore();}c.restore();
}
