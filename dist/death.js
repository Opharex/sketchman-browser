// How a run ends. One scene per kind of killer, with his weapon playing its own part.
// The figure is a little jointed doll: posed while something is happening to him, then let go to
// real weight and momentum. All of it runs on a fixed clock, so it looks the same on every phone.
import {skeleton,reach,BONE} from './boss-figure.js?v=health-01';
export const SCALE=.8;                 // the jointed parts are drawn at this size next to the running sprite
const G=1900,STEP=1/240,PI=Math.PI,TAU=PI*2;
export const DEATHS=Object.freeze({tumble:1.75,blast:2.35,slice:1.95,slash:2.0,zap:2.05,pop:2.55,shot:1.75,spin:2.15,erase:1.6,pit:1.85});
const BY_HAZARD=['tumble','tumble','pop','blast','slice','blast','tumble','zap','pop','pop'];
export const causeOf=e=>e?.type==='hazard'?BY_HAZARD[e.id]??'tumble':e?.type==='enemy'&&e.id===0?'slash':'tumble';
export const GEAR=Object.freeze(['pistol','shotgun','smg','launcher','bow','pistol','launcher','shotgun','cape','clones','boomerang','pencil','stapler','ruler','glove']);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=u=>{u=clamp(u);return u*u*(3-2*u);},lerp=(a,b,t)=>a+(b-a)*t;
const mixPose=(a,b,t)=>{const o={};for(const k in a)o[k]=typeof a[k]==='number'?lerp(a[k],b[k],t):Array.isArray(a[k])?a[k].map((v,i)=>v.map((n,j)=>lerp(n,b[k][i][j],t))):{x:lerp(a[k].x,b[k].x,t),y:lerp(a[k].y,b[k].y,t)};return o;};
const P=(lean,crouch,head,nx,ny,fx,fy,a,b,c,d)=>({lean,crouch,head,near:{x:nx,y:ny},far:{x:fx,y:fy},feet:[[a,b],[c,d]]});
// Poses in figure units: he faces +x, y is down, (0,0) is between his feet.
const RECOIL=P(-.42,6,-.35,34,-120,16,-128,30,-6,-6,0),STAR=P(0,0,0,46,-118,-46,-118,27,0,-27,0),LIMP=P(.12,4,.35,8,-48,-6,-50,8,0,-8,0),STIFF=P(-.05,0,-.05,9,-46,-7,-46,7,0,-7,0),CLUTCH=P(.30,14,.42,10,-78,6,-70,14,0,-14,0),DIZZY=P(.06,8,.1,30,-70,-26,-74,17,0,-15,0),SPIN=P(0,0,0,50,-96,-50,-96,6,0,-6,0);
export function runPose(t){const a=t/(17*.029)*TAU,s=Math.sin(a),c=Math.cos(a);return P(.30,8+3*Math.abs(c),-.05,20-22*s,-72-10*Math.max(0,-s),20+22*s,-72-10*Math.max(0,s),6+36*s,-Math.max(0,c)*26,6-36*s,-Math.max(0,-c)*26);}
const LINKS=[['hip','neck',BONE.torso,1],['neck','head',19.5,1],['hip','head',69,.55],['neck','ne',BONE.upper,1],['ne','nh',BONE.fore,1],['neck','fe',BONE.upper,1],['fe','fh',BONE.fore,1],['hip','nk',BONE.thigh,1],['nk','nf',BONE.shin,1],['hip','fk',BONE.thigh,1],['fk','ff',BONE.shin,1]];
// Held straight, he goes over like a board.
// How fast anything may leave the ground once he has gone down.
const LIFT={slash:70,shot:110,spin:130,slice:260,tumble:330,blast:380};
const PLANK=[['hip','nf',63,.7],['hip','ff',63,.7],['neck','nf',112,.6],['neck','ff',112,.6],['neck','nh',47,.4],['neck','fh',47,.4]];
const RADIUS={head:16.5,hip:7,neck:7,ne:4,nh:5,fe:4,fh:5,nk:5,nf:7,fk:5,ff:7,cutU:6,cutL:6},MASS={head:1.3,hip:2.2,neck:1.8};
const UPPER=['neck','head','ne','nh','fe','fh','cutU'],LOWER=['hip','nk','nf','fk','ff','cutL'];

export class Death{
 // x,y are his feet on the page; over(x) says whether there is a gap in the floor there.
 constructor({cause='tumble',weapon=0,x=150,y=492,floor=492,run=0,speed=430,vy=0,grounded=true,seed=1,blood=false,over=()=>false,event=()=>{}}){
  Object.assign(this,{cause:DEATHS[cause]?cause:'tumble',weapon,x,y,run,speed,blood,over,event,t:0,clock:0,rest:0,seed:seed%997+1,marks:[],bits:[],stars:null,cut:null,holes:[],trail:[],lift:1700,scorch:0,ghosts:[]});
  this.floor=(floor-3-y)/SCALE;this.root={x:0,y:Math.min(0,this.floor),vy:grounded?0:vy*.4/SCALE,vx:0,a:0};this.pose=runPose(run);this.doll=null;this.from=this.pose;
  // Falling a long way takes a moment more.
  const drop=Math.max(0,this.floor)*SCALE;this.length=DEATHS[this.cause]+(['zap','pop','erase','pit'].includes(this.cause)?0:Math.sqrt(2*drop/(G*SCALE))*.7);
  this.gear=this.tossGear();this.begin();
 }
 rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647;}
 say(name,k=1){this.event(name,k);}
 mark(kind,x,y,o={}){this.marks.push({kind,x,y,t:0,seed:this.rand()*99,...o});if(this.marks.length>40)this.marks.shift();}
 // Loose scraps: paper, ash, rubber crumbs, soot.
 scatter(kind,n,x,y,power,up=0,spread=8){for(let i=0;i<n;i++){const a=this.rand()*TAU,v=power*(.35+.65*this.rand());this.bits.push({kind,x:x+(this.rand()-.5)*spread*2,y:y+(this.rand()-.5)*spread*2,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8-up,a:this.rand()*TAU,va:(this.rand()-.5)*16,s:.6+this.rand()*.9,t:0,life:.9+this.rand()*.9});}if(this.bits.length>150)this.bits.splice(0,this.bits.length-150);}
 begin(){
  const c=this.cause;
  if(c==='tumble'){this.mark('star',24,-60,{big:true});this.let(p=>[lerp(-330,690,clamp(-p.y/140)),-640-.6*Math.max(0,-p.y)]);this.flail=.4;this.say('deathHit');}
  else if(c==='blast'){this.mark('boom',14,-20);this.scorch=1;this.pose=RECOIL;this.let(p=>[70+p.y*1.5,-1040-p.x*7]);this.flail=1.2;this.say('deathBlast');this.scatter('soot',18,0,-40,420,160);}
  else if(c==='slice'){this.mark('slash',4,-88,{a:.02});this.say('deathSlice');this.scatter('paper',10,0,-88,260,120);this.cut={k:.5,a:0};}
  else if(c==='slash'){this.mark('slash',4,-88,{a:-.62});this.say('deathSlice',.8);this.cut={k:.5,a:.62,shut:true};}
  else if(c==='zap')this.say('deathZap');
  else if(c==='pop'){this.mark('star',14,-50);this.say('deathPop');this.scatter('paper',8,14,-50,240,60);}
  else if(c==='shot'){this.say('deathShot');for(let i=0;i<5;i++)this.holes.push({at:.02+i*.075,part:['torso','torso','thigh','torso','upperArm'][i],k:[.7,.35,.5,.52,.5][i],o:[-2,3,0,1,0][i],r:[5.4,4.6,3.4,5,3][i]});}
  else if(c==='spin')this.say('deathSpin');
  else if(c==='erase')this.say('deathErase');
 }
 // ---- Doll ----
 joints(pose=this.pose){const s=skeleton(pose),r=this.root,ca=Math.cos(r.a),sa=Math.sin(r.a),T=p=>{const y=p.y+62;return {x:r.x+p.x*ca-y*sa,y:r.y-62+p.x*sa+y*ca};};
  return {hip:T(s.hip),neck:T(s.neck),head:T(s.skull),ne:T(s.near.mid),nh:T(s.near.end),fe:T(s.far.mid),fh:T(s.far.end),nk:T(s.legs[0].mid),nf:T(s.legs[0].end),fk:T(s.legs[1].mid),ff:T(s.legs[1].end)};}
 let(velocity){const j=this.joints(),d=this.doll={};for(const k in j){const [vx,vy]=velocity(j[k],k);d[k]={x:j[k].x,y:j[k].y,vx,vy,m:1/(MASS[k]||1)};}
  if(this.cut&&!this.cut.split){const u=this.cut.k,mk=()=>({x:lerp(d.hip.x,d.neck.x,u),y:lerp(d.hip.y,d.neck.y,u),m:1});const [ux,uy]=velocity(d.neck,'cutU'),[lx,ly]=velocity(d.hip,'cutL');d.cutU={...mk(),vx:ux,vy:uy};d.cutL={...mk(),vx:lx,vy:ly};this.cut.split=true;}}
 push(k,vx,vy){const p=this.doll?.[k];if(p){p.vx+=vx;p.vy+=vy;}}
 physics(h){
  const d=this.doll,links=this.cut?.split?[...LINKS.filter(l=>l[0]!=='hip'||!['neck','head'].includes(l[1])),['neck','cutU',BONE.torso*(1-this.cut.k),1],['head','cutU',19.5+BONE.torso*(1-this.cut.k),.5],['hip','cutL',BONE.torso*this.cut.k,1]]:this.stiff&&this.t<1.24?[...LINKS,...PLANK]:LINKS;
  // Thrashing limbs push back on his body, so waving never carries him along.
  if(this.flail&&d.hip.y<this.floor-30){const w=this.t*24,f=this.flail*2600*h,jolt=(k,x,y)=>{d[k].vx+=x*f;d[k].vy+=y*f;const o=k[1]==='h'?d.neck:d.hip;o.vx-=x*f/MASS.neck*.9;o.vy-=y*f/MASS.neck*.9;};jolt('nh',Math.cos(w),Math.sin(w));jolt('fh',-Math.cos(w+1),-Math.sin(w+1));jolt('nf',Math.sin(w*.8)*.7,0);jolt('ff',-Math.sin(w*.8)*.7,0);}
  // Keep him on the page: a gentle nudge on the whole body as he nears an edge.
  const wide=d.hip.x*SCALE+this.x,nudge=(wide<125?125-wide:wide>520?520-wide:0)*26*h;if(nudge)for(const k in d)d[k].vx+=nudge-(nudge*d.hip.vx<0?d[k].vx*3.2*h:0);
  const drift=this.slide!=null&&this.t-this.slide<.42;for(const k in d){const p=d[k];p.vy+=G*h*(drift&&UPPER.includes(k)?.30:1);p.ox=p.x;p.oy=p.y;p.x+=p.vx*h;p.y+=p.vy*h;}
  for(let n=0;n<8;n++){
   for(const [a,b,len,stiff]of links){const p=d[a],q=d[b];if(!p||!q)continue;const dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||.01,e=(l-len)/l*stiff/(p.m+q.m);p.x+=dx*e*p.m;p.y+=dy*e*p.m;q.x-=dx*e*q.m;q.y-=dy*e*q.m;}
   for(const k in d){const p=d[k],lim=this.ground(p.x)-RADIUS[k];if(p.y>lim){p.y=lim;p.hit=true;}}
  }
  let down=0;for(const k in d)if(d[k].hit)down++;const settle=down?h*(1.6+1.1*down):0;
  for(const k in d){const p=d[k];let vx=(p.x-p.ox)/h,vy=(p.y-p.oy)/h;
   if(p.hit){p.hit=false;const into=p.vy;if(into>210)this.thud(p.x,into,k);vy=into>120?-into*(this.scorch?.30:.26):Math.min(0,vy);const road=-this.coast/SCALE;vx+=(road-vx)*Math.min(1,h*(k==='head'?9:14));}
   const drag=1-h*.35;if(settle){vx+=(-this.coast/SCALE-vx)*Math.min(.5,settle);vy*=1-Math.min(.5,settle*.6);}p.vx=clamp(vx*drag,-1500,1500);p.vy=clamp(vy*drag,-this.lift,1900);}
  if(this.landed||down&&this.t>.3)this.lift=Math.min(this.lift,LIFT[this.cause]??420);
 }
 ground(x){return this.cause==='pit'?this.floor+900:this.over(this.x+x*SCALE)?this.floor+520:this.floor;}
 thud(x,v,k){
  if(this.t-(this.lastThud??-1)<.10)return;this.lastThud=this.t;const f=clamp(v/900,.25,1);this.say(k==='head'&&v>420?'deathBonk':'deathThud',f);
  for(let i=0;i<3+Math.round(4*f);i++)this.mark('puff',x+(this.rand()-.5)*46,this.floor-4,{vx:(this.rand()-.5)*150*f,r:6+8*f*this.rand()});
  if(this.scorch)this.scatter('soot',5,x,this.floor-8,150,70);
 }
 dizzy(at){if(!this.stars&&this.t>at){this.stars={t:0};this.say('deathStars');}}
 // ---- Clock ----
 step(dt,coast=0){
  this.coast=coast;this.clock+=dt;
  // A blink of slow motion on the hit, so the eye catches what happened.
  let slow=this.clock<.085&&this.cause!=='pit'?.22:1;this.rest+=dt*slow;while(this.rest>=STEP-1e-9){this.rest-=STEP;this.tick(STEP);}
 }
 fall(h){const r=this.root;r.vy+=G*h;r.y+=r.vy*h;const lim=this.ground(0);if(r.y>=lim){if(r.vy>260)this.thud(0,r.vy,'hip');r.y=lim;r.vy=0;return true;}return false;}
 tick(h){
  const t=this.t+=h,c=this.cause,r=this.root;
  if(this.stars)this.stars.t+=h;for(const m of this.marks){m.t+=h;if(m.vx)m.x+=m.vx*h;m.x-=this.coast*h/SCALE*(m.kind==='puff'?1:.3);}if(this.marks.length&&this.marks[0].t>1)this.marks.shift();
  for(const b of this.bits){b.t+=h;const air=b.kind==='soot'?1.6:b.kind==='crumb'?.7:3.6;b.vx*=1-air*h;b.vy=b.vy*(1-air*h)+(b.kind==='paper'||b.kind==='ash'?520:1300)*h;b.x+=(b.vx+(b.kind==='paper'||b.kind==='ash'?Math.sin(b.t*7+b.s*9)*34:0))*h;b.y+=b.vy*h;b.a+=b.va*h;const lim=this.floor-3;if(b.y>lim&&!this.over(this.x+b.x*SCALE)){b.y=lim;b.vy=0;b.va=0;b.vx=-this.coast/SCALE;}}
  if(this.bits.length)this.bits=this.bits.filter(b=>b.t<b.life||['ash','paper','crumb'].includes(b.kind)&&b.t<3);
  if(c==='tumble')this.dizzy(1.05);
  else if(c==='blast'){if(t%.024<h&&t<1.25)this.mark('smoke',this.doll.hip.x,this.doll.hip.y,{r:11+7*this.rand()});if(t>1.5&&t%.11<h)this.mark('smoke',this.doll.head.x,this.doll.head.y-10,{r:6,vx:-12,rise:1});this.dizzy(1.5);}
  else if(c==='slice'){
   if(!this.doll){this.pose=mixPose(this.from,RECOIL,.0);if(t>.05){this.legs=t;this.let((p,k)=>UPPER.includes(k)?[185+(p.y+100)*2.2,-690]:[0,0]);this.flail=.8;}}
   else if(this.legs!=null){const run=t-this.legs,d=this.doll;
    // The legs have not noticed yet.
    if(run<.62){const q=skeleton(runPose(this.run+run*1.25)),bx=26*Math.sin(run*4),wob=run>.4?(run-.4)*46*Math.sin(run*30):0,base=Math.min(this.ground(0),(r.vy+=G*h*(r.y<this.ground(0)?1:0),r.y=Math.min(this.ground(0),r.y+r.vy*h)));
     const at=(k,p)=>{const o=d[k],nx=p.x+bx+wob*(-p.y/62),ny=p.y+base;o.vx=(nx-o.x)/h*.2;o.vy=(ny-o.y)/h*.2;o.x=nx;o.y=ny;};this.held=()=>{at('hip',q.hip);at('nk',q.legs[0].mid);at('nf',q.legs[0].end);at('fk',q.legs[1].mid);at('ff',q.legs[1].end);at('cutL',{x:lerp(q.hip.x,q.neck.x,.5),y:lerp(q.hip.y,q.neck.y,.5)});};}
    else if(this.held){this.held=null;for(const k of LOWER){d[k].vx=k==='hip'||k==='cutL'?210:40;d[k].vy=k==='cutL'?-60:0;}this.say('deathWobble');}}
   }
  else if(c==='slash'){
   if(!this.doll){const hold=this.floor>4?.22:.46;this.fall(h);const u=t/hold;this.pose=mixPose(this.from,STIFF,smooth(u*2.4));r.x=0;if(t>hold){this.cut.shut=false;this.lift=120;this.let((p,k)=>UPPER.includes(k)?[235,-70]:[(p.y-r.y)*2.6,0]);this.say('deathSplit');this.scatter('paper',12,4,r.y-88,170,60);this.slide=t;const stand=Object.fromEntries(LOWER.map(k=>[k,{x:this.doll[k].x,y:this.doll[k].y}])),grounded=this.floor<4;if(grounded)this.held=()=>{const lean=3*smooth((this.t-this.slide)/.3);for(const k of LOWER){const p=this.doll[k],o=stand[k];p.x=o.x-lean*(-o.y/40);p.y=o.y;p.vx=p.vy=0;}};}}
   else if(this.held&&t-this.slide>.34){this.held=null;for(const k of LOWER){this.doll[k].vx=this.doll[k].y*2.4;this.doll[k].vy=0;}}
  }
  else if(c==='zap'){
   const u=t/.85;if(u<1){r.y=lerp(r.y,Math.min(r.y,this.floor-12),h*10);const j=q=>(this.rand()-.5)*q,s=mixPose(this.from,STAR,smooth(t*14));s.near.x+=j(13);s.near.y+=j(13);s.far.x+=j(13);s.far.y+=j(13);s.head+=j(.22);s.feet=s.feet.map(([a,b])=>[a+j(9),b+j(5)]);if(Math.floor(t/.034)!==this.jolt){this.jolt=Math.floor(t/.034);this.pose=s;r.x=j(5);}if(t%.11<h)this.mark('spark',(this.rand()-.5)*110,r.y-70+(this.rand()-.5)*110);}
   else{if(!this.ash){this.ash=t;this.pose=STAR;r.x=0;this.say('deathAsh');}const k=clamp((t-this.ash)/.75);this.gone=k;if(k<1&&t%.012<h)this.scatter('ash',2,(this.rand()-.5)*60*(1-Math.abs(k-.5)),r.y-150+150*k,46,-10,10);}
  }
  else if(c==='pop'){
   const start=.12,end=1.45;if(t<start)this.pose=mixPose(this.from,RECOIL,smooth(t/start));
   else if(t<end){
    // The air rushes out and takes him with it: loops that tighten as it runs dry.
    if(!this.fly){this.fly=true;this.say('deathDeflate');}const u=(t-start)/(end-start),w=u*u*.35+u*.65,top=Math.max((95-this.y)/SCALE+150+62,Math.min(-40,this.floor-70)),R=1-.55*u,a=w*TAU*2.6;
    const px=(150*Math.sin(a)+120*w)*R+26*w,py=Math.min(this.floor-40,lerp(0,top-150,smooth(u*2.2))-86*Math.cos(a)*R+86*R*clamp(1-u*6));const dx=px-r.x,dy=py-r.y;r.x=px;r.y=py;if(Math.hypot(dx,dy)>.05)this.heading=Math.atan2(dy,dx);
    let aim=(this.heading||0)+PI/2,turn=((aim-r.a+PI)%TAU+TAU)%TAU-PI;r.a+=turn*Math.min(1,h*16);this.pose=mixPose(RECOIL,LIMP,smooth(u*1.3));this.pose.near.x+=9*Math.sin(t*60);this.pose.far.x-=9*Math.sin(t*57);this.flat=lerp(1,.42,smooth(u))+.05*Math.sin(t*70)*(1-u);
    if(t%.016<h){this.trail.push([r.x-Math.sin(-r.a)*-0,r.y-62]);if(this.trail.length>70)this.trail.shift();}
   }else{
    if(!this.husk){this.husk={t:0,x:r.x,y:r.y,v:Math.max(150,(this.ground(r.x)+54-r.y)/.95),a:((r.a+PI)%TAU+TAU)%TAU-PI};this.say('deathFlutter');}const q=this.husk;q.t+=h;const lim=this.ground(r.x)+54;if(r.y<lim-1){const sway=Math.sin(q.t*7.4);r.x=q.x+34*(1-Math.cos(q.t*3.7))*Math.sin(q.t*3.7);r.y=Math.min(lim,r.y+q.v*(.8+.45*Math.abs(sway))*h);r.a=q.a*Math.exp(-q.t*3)+PI/2*(1-Math.exp(-q.t*3))+sway*.32;this.sway=sway;}else if(!this.landed){this.landed=true;r.a=PI/2;this.say('deathThud',.25);this.mark('puff',r.x+30,this.floor-3,{r:6});this.mark('puff',r.x-30,this.floor-3,{r:6});}
    this.flat=this.landed?lerp(this.flat,.20,Math.min(1,h*16)):.42;this.pose=LIMP;for(let i=0;i<2;i++)if(this.trail.length&&t%.012<h)this.trail.shift();}
  }
  else if(c==='shot'){
   if(!this.doll){this.fall(h);const n=this.holes.filter(o=>o.at<=t).length;if(n!==this.struck){this.struck=n;const o=this.holes[n-1];if(o){o.t=t;this.kick=t;this.mark('punch',10,r.y-90+20*(this.rand()-.5));this.scatter('paper',3,-8,r.y-86,210,30);}}
    const k=Math.exp(-(t-(this.kick??0))/.05),base=mixPose(this.from,t<.45?RECOIL:CLUTCH,smooth(t*7)*(t<.45?.55:1));this.pose=base;base.lean-=.24*k;base.head-=.3*k;r.x=-10*smooth(t/.4)-5*k;
    if(t>.60)this.pose=mixPose(base,STIFF,smooth((t-.60)/.13));if(t>.73){this.lift=110;this.pose=STIFF;this.let(p=>[(p.y-r.y)*1.9,0]);this.stiff=true;this.say('deathFlop');}}
   else if(this.t<1.16){const d=this.doll;for(const k of ['nk','fk','ne','fe'])d[k].vx+=(d.hip.vx-d[k].vx)*h*8;}}
  else if(c==='spin'){
   if(!this.doll){this.fall(h);const u=clamp(t/1.0),speed=lerp(34,5,u*u);this.turn=(this.turn||0)+speed*h;this.pose=mixPose(mixPose(this.from,SPIN,smooth(t*9)),DIZZY,smooth((u-.62)/.38));r.x=34*Math.sin(t*3.6)*smooth(t*2);r.a=.10*Math.sin(t*9)*(1+u);if(t>1.08){const s=Math.cos(this.turn)<0?-1:1;this.face=s;this.let(p=>[-90*s+(p.y-r.y)*-.7*s,-30]);this.say('deathWobble');this.dizzy(0);}}}
  else if(c==='erase'){this.fall(h);const u=clamp((t-.10)/1.0);this.gone=u;this.pose=mixPose(this.from,RECOIL,smooth(t*8));this.rub=Math.sin(t*30);r.x=this.rub*3*(u<1?1:0);if(u<1&&t%.010<h)this.scatter('crumb',2,this.rub*42,r.y-6-140*u,150,40,10);if(u>=1&&!this.done){this.done=true;this.say('deathGone');}}
  else if(c==='pit'){
   if(!this.doll){this.pose=RECOIL;const climb=Math.max(0,-this.floor)+190;this.lift=2200;this.let(p=>[p.y*.35,-Math.sqrt(2*G*climb)]);this.flail=1.3;}
   const y=this.doll.hip.y;if(!this.torn&&y<this.floor+20){this.torn=t;this.say('deathSplit');this.scatter('paper',14,0,this.floor-8,330,300,22);}
   if(this.torn&&!this.falling&&this.doll.hip.vy>120){this.falling=true;this.say('deathFall');}
   if(this.falling&&!this.done&&this.doll.head.y>this.floor+34){this.done=true;this.gone=1;this.say('deathGone');for(let i=0;i<9;i++)this.mark('puff',(i-4)*13,this.floor+2,{r:10+7*this.rand(),vx:(i-4)*16,rise:2});this.scatter('crumb',16,0,this.floor-8,300,340,24);}}
  if(this.doll&&!(c==='pit'&&this.done)){this.physics(h);this.held?.();}
  if(this.gear)this.moveGear(h);
  if(this.weapon===9&&this.doll){const d=this.doll;this.ghosts.push(Object.fromEntries(Object.entries(d).map(([k,p])=>[k,{x:p.x,y:p.y}])));if(this.ghosts.length>48)this.ghosts.shift();}
 }
 // ---- What becomes of his weapon ----
 tossGear(){const kind=GEAR[this.weapon]??'pistol';if(kind==='clones')return null;const j=this.joints();return {kind,x:j.nh.x,y:j.nh.y,a:kind==='pencil'||kind==='ruler'?-1.2:-.2,vx:kind==='boomerang'?620:210+90*this.rand(),vy:-560-90*this.rand(),va:kind==='bow'?-9:11+3*this.rand(),t:0,shots:0,curve:0,open:0,flash:0,start:{x:j.nh.x,y:j.nh.y}};}
 crown(){const d=this.doll;if(d)return {x:d.head.x,y:d.head.y-14};const j=this.joints();return {x:j.head.x,y:j.head.y-14};}
 bonk(g){const p=this.crown();if(!g.hit){g.hit=true;if(!this.gone){this.say('deathBonk',1);this.mark('star',p.x,p.y,{small:true});this.push('head',-60,240);}g.vx=-120;g.vy=-330;g.va=-13;g.loose=true;}}
 moveGear(h){
  const g=this.gear,t=g.t+=h,lim=this.ground(g.x)-6,road=-this.coast/SCALE;g.flash=Math.max(0,g.flash-h);
  if(g.kind==='cape'){ // flutters down after him and settles over whatever is left
   const goal=(this.doll?this.doll.hip.x:this.root.x)+8;if(!g.down){g.x+=((goal+46*Math.sin(t*4.2)-g.x)*3.2)*h;g.y+=(t<.3?-260:170+60*Math.sin(t*8))*h;g.a=.35*Math.sin(t*4.2+1);if(g.y>=lim-14){g.down=t;this.say('deathFlutter');}}else{g.y+=(lim-9-g.y)*Math.min(1,h*12);g.a*=1-Math.min(1,h*9);g.x+=road*h;}return;}
  if(g.kind==='boomerang'&&!g.loose){const T=1.22,u=t/T,p=this.crown();if(u>=1){this.bonk(g);return;}const k=Math.sin(PI*Math.min(1,u))**.8;g.x=lerp(g.start.x,p.x,smooth((u-.35)/.65))+430*k;g.y=lerp(g.start.y,p.y,smooth(u))-150*Math.sin(PI*u);g.a+=24*h;return;}
  if(g.kind==='glove'&&!g.loose){const T=.95,u=t/T,p=this.crown(),hand=this.doll?this.doll.nh:this.joints().nh;g.hand={x:hand.x,y:hand.y};if(u>=1){this.bonk(g);return;}const k=Math.sin(PI*Math.min(1,u*1.02))**.7;g.x=lerp(hand.x,p.x,smooth((u-.4)/.6))+150*k;g.y=lerp(hand.y,p.y,smooth((u-.4)/.6))-90*k-10;g.a=u<.5?-.5:-.5+PI*.95*smooth((u-.5)/.5);return;}
  if(g.stuck!=null){const s=t-g.stuck;g.x+=road*h;if(g.kind==='ruler')g.curve=62*Math.exp(-s/.22)*Math.cos(TAU*15*s);else g.a=g.rest+.30*Math.exp(-s/.16)*Math.sin(TAU*14*s);return;}
  g.vy+=G*h;g.x+=g.vx*h;g.y+=g.vy*h;g.a+=g.va*h;
  if(g.kind==='smg'&&g.shots<5&&t>.10+g.shots*.085){g.shots++;g.flash=.05;g.va+=2.5;g.vx-=Math.cos(g.a)*50;g.vy-=Math.sin(g.a)*50+45;this.say('deathGunSmg');}
  if(g.y>lim){g.y=lim;const v=g.vy;
   if(g.kind==='pencil'||g.kind==='ruler'){if(this.over(this.x+g.x*SCALE))return;g.stuck=t;g.rest=g.kind==='ruler'?-PI/2-.16:PI/2+.24;g.a=g.rest;g.y=g.kind==='ruler'?lim+6:lim-62;this.say('deathStick',g.kind==='ruler'?1:0);this.mark('puff',g.x,this.floor-3,{r:8});return;}
   if(g.kind==='shotgun'&&!g.shots&&v>200){g.shots=1;g.flash=.07;g.a=((g.a%TAU)+TAU)%TAU;g.vy=-560;g.va=-15;this.say('deathGunShot');return;}
   if(g.kind==='stapler'&&v>130){g.open=1;this.say('deathClack');}else if(v>150)this.say('deathClatter',clamp(v/700));
   g.vy=v>90?-v*.40:0;g.va*=v>90?.55:0;if(!g.vy){const flatA=Math.round(g.a/PI)*PI;g.a+=(flatA-g.a)*Math.min(1,h*22);}g.vx+=(road-g.vx)*(v>90?.35:Math.min(1,h*14));}
  g.open=Math.max(0,g.open-h*4);
 }
 // Everything the picture needs, whichever way he is being moved.
 figure(points=null){
  const d=points||this.doll||this.joints(),sh=(k)=>({x:lerp(d.hip.x,d.neck.x,k),y:lerp(d.hip.y,d.neck.y,k)}),up=this.cut?.split&&d.cutU,axis=up?Math.atan2(d.neck.y-d.cutU.y,d.neck.x-d.cutU.x):Math.atan2(d.neck.y-d.hip.y,d.neck.x-d.hip.x),low=up?Math.atan2(d.cutL.y-d.hip.y,d.cutL.x-d.hip.x):axis;
  const s=up?{x:d.neck.x-Math.cos(axis)*7,y:d.neck.y-Math.sin(axis)*7}:sh(.86),limb=(from,mid,end,a,b)=>reach(from,end,a,b,Math.sign(side(from,mid,end))||1);
  const foot=(l)=>l.b-PI/2;
  return {hip:{x:d.hip.x,y:d.hip.y},neck:{x:d.neck.x,y:d.neck.y},torso:axis,low,upHip:up?{x:d.neck.x-Math.cos(axis)*BONE.torso,y:d.neck.y-Math.sin(axis)*BONE.torso}:{x:d.hip.x,y:d.hip.y},skull:{x:d.head.x,y:d.head.y,a:Math.atan2(d.head.y-d.neck.y,d.head.x-d.neck.x)+PI/2},near:limb(s,d.ne,d.nh,BONE.upper,BONE.fore),far:limb({x:s.x+2,y:s.y},d.fe,d.fh,BONE.upper,BONE.fore),legs:[[d.nk,d.nf],[d.fk,d.ff]].map(([m,e])=>{const l=limb(d.hip,m,e,BONE.thigh,BONE.shin);return {...l,foot:foot(l)};})};
 }
}
// Which side of the line from a to b the joint m lies on, matching reach()'s sign.
function side(a,m,b){return -((b.x-a.x)*(m.y-a.y)-(b.y-a.y)*(m.x-a.x))*-1;}
