// The Stapler, Steel Ruler and Rubber Band Glove: rules, timing and poses.
// The runner is pinned to the left and everything comes from the right, so all three are about
// meeting things as they arrive and sending them back up the page.
// Poses are pure functions of time, shared by the drawing and by what connects.
export const STAPLER=Object.freeze({id:12,
 active:[.035,.16],swing:.34,rate:.56,chain:.38,   // a tap: chomp; wait after a miss / a hit
 reach:134,above:70,below:6,                       // past the front of the stack
 limit:3,front:62,tuck:9,size:58,room:50,           // cover: where the jaws grip it, overlap between pieces, drawn size, bite past the end
 holdStart:.28,charge:.32,                         // keep holding this long and the spring starts, then is armed
 volley:.35,                                       // the whole stack goes on one hit; the rest of that same burst goes with it
 speed:1250,boss:Object.freeze({object:150,barrel:240,shot:95,boomerang:210})});
export const RULER=Object.freeze({id:13,
 bend:.55,hum:.26,active:[.05,.16],swing:.56,rate:.36,chain:.20,
 reach:[112,150],behind:46,above:126,below:6,ring:[112,136],
 fling:.42,                                        // bent this far, it launches what it hits; less is a slap
 speed:[760,1560],boss:Object.freeze({object:[90,200],barrel:[140,300],shot:[45,80],boomerang:[140,240]})});
export const GLOVE=Object.freeze({id:14,
 active:[.025,.13],jab:.30,rate:.36,chain:.18,reach:136,aim:240,
 need:2,                                           // landed punches that load the big one
 wind:.13,out:.23,hang:.07,back:.20,radius:66,length:820,
 boss:Object.freeze({giant:360,barrel:170,shot:50,boomerang:150})});
export const isDeskTool=id=>id===STAPLER.id||id===RULER.id||id===GLOVE.id;
export const GIANT_TIME=GLOVE.wind+GLOVE.out+GLOVE.hang+GLOVE.back;
const D=Math.PI/180,PX=150;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=u=>{u=clamp(u);return u*u*(3-2*u);},lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)),stride=run=>Math.cos(run/(17*.029)*2*Math.PI);
export const outBack=(u,k=1.9)=>{u=clamp(u)-1;return 1+u*u*((k+1)*u+k);};
const ring=(t,rate,decay)=>t<0?0:Math.exp(-t/decay)*Math.cos(2*Math.PI*rate*t);

// ---- Poses: {arm:[hand direction, hand distance], tool:angle, lean, dx, ...}, degrees; 0 ahead, 90 down ----
// Stapler. open is the jaw angle, squeeze presses the stack together.
export function staplerPose({act=null,t=0,charge=0,run=0,aim=0,stack=0}){
 const s=stride(run),rest=stack?[62-2*s,24+.5*s,-1+.8*s,2,0,22]:[52-7*s,22+1.4*s,-5+3*s,2,0,9+2.5*s];
 let p=rest;
 if(charge>0){const c=smooth(charge);p=mix(rest,[74,14,1,-11,-13,17],c);const j=c*c*(charge>=1?1.5:.9);p[2]+=Math.sin(run*83)*j;p[4]+=Math.sin(run*97)*j*.8;}
 if(act==='chomp'){const held=stack>0,w=held?[80,15,3,-8,-8,24]:[24,10,aim-5,-8,-6,56],hit=held?[38,31,-2,11,20,16]:[aim*.6-2,33,aim,13,20,0];
  if(t<.035)p=mix(p,w,Math.sin(t/.035*Math.PI/2));
  else if(t<.095){const u=(t-.035)/.06;p=mix(w,hit,1-(1-u)**2.2);if(!held)p[5]=56*(1-u**2.6);}
  else{const u=(t-.095)/(STAPLER.swing-.095);p=mix(hit,rest,smooth(u));p[4]+=5*ring(t-.095,9,.05);p[5]=lerp(hit[5],rest[5],smooth(u))+(held?0:9)*Math.abs(ring(t-.095,8,.06))*(u>.12?1:0);}}
 if(act==='launch'){const from=[74,14,1,-11,-13,17],go=[-3,34,-2,17,26,64];
  if(t<.055)p=mix(from,go,1-(1-t/.055)**2.4);
  else{const u=(t-.055)/.42;p=mix(go,rest,smooth(u*1.05));p[5]=rest[5]+(64-rest[5])*Math.exp(-(t-.055)/.13)*(.55+.45*Math.cos((t-.055)*30));p[3]-=11*Math.exp(-(((t-.17)/.06)**2));p[2]-=13*Math.exp(-(((t-.15)/.06)**2));}}
 return {arm:[p[0],p[1]],tool:p[2],lean:p[3],dx:p[4],open:Math.max(0,p[5])};
}
// Ruler. curve is how far the tip has turned away from the grip, in degrees.
const COCK=[-134,25,-162,-13,-7],STRIKE=[34,33,42,17,14];
export const rulerTurn=t=>360*(1-(1-clamp((t-.015)/.21))**1.8);
export function rulerPose({act=null,t=0,bend=0,power=0,kind=0,run=0}){
 const s=stride(run),rest=[60-9*s,20+1.4*s,-122+5*s,3,0],flop=6*Math.sin(run/(17*.029)*2*Math.PI-.9);
 let p=rest,curve=flop,turn=0;
 if(bend>0){const b=smooth(bend*1.25);p=mix(rest,COCK,b);curve=flop*(1-b)-104*(bend*.85+.15*smooth(bend));if(bend>=1){p[2]+=Math.sin(run*88)*1.4;curve+=Math.sin(run*71)*3;}}
 if(act==='twang'){
  const k=.35+.65*power,from=mix(rest,COCK,smooth(Math.max(.55,power)*1.25)),held=-104*Math.max(.2,power);
  if(kind===2){turn=rulerTurn(t);const mid=[10,32,14,0,0];p=t<.04?mix(from,mid,smooth(t/.04)):t<.27?mid:mix(mid,rest,smooth((t-.27)/.24));
   curve=t<.05?lerp(held,-58*k,t/.05):t<.20?lerp(-58*k,-20*k,(t-.05)/.15):t<.235?lerp(-20*k,62*k,smooth((t-.20)/.035)):62*k*ring(t-.235,15,.10)+flop*smooth((t-.3)/.2);}
  else if(t<.10){const u=t/.10;p=mix(from,STRIKE,1-(1-u)**2);curve=lerp(held,-42*k,smooth(u*1.4));}
  else{const u=(t-.10)/(RULER.swing-.10),over=mix(STRIKE,[42,34,50,19,15],1);p=t<.16?mix(STRIKE,over,Math.sin((t-.10)/.06*Math.PI/2)):mix(over,rest,smooth((t-.16)/(RULER.swing-.16)));
   // the twang: the free end whips past and shivers to rest
   curve=(t<.135?lerp(-42*k,70*k,smooth((t-.10)/.035)):70*k*ring(t-.135,17,.13))+flop*smooth(u*2-1);}
 }
 return {arm:[p[0],p[1]],tool:p[2],lean:p[3],dx:p[4],curve,turn};
}
// Glove. The arm throws it and the band lets it run on: stretch is how far it is past the hand.
export function glovePose({act=null,t=0,hook=0,aim=0,run=0,loaded=0,length=GLOVE.length,dodge=0}){
 const s=stride(run),buzz=loaded>=GLOVE.need?1:0,rest=[2-9*s,17+1.5*s,-24+5*s,3,0];let p=rest,stretch=0,side=0,size=1+.10*Math.min(1,loaded)+.22*buzz,giant=0;
 if(buzz){p=rest.slice();p[2]+=Math.sin(run*61)*2.4;p[1]+=Math.sin(run*47)*.7;}
 if(act==='jab'){
  const back=[hook?120:176,hook?17:12,aim+(hook?26:-6),hook?-3:-9,-5],out=[aim*.85,34,aim,hook?9:15,hook?12:16];
  if(t<.03){p=mix(rest,back,Math.sin(t/.03*Math.PI/2));}
  else if(t<.085){const u=(t-.03)/.055,e=1-(1-u)**2.3;p=mix(back,out,e);stretch=64*e;side=(hook?22:-10)*Math.sin(Math.PI*u);p[2]=lerp(back[2],aim,e);size*=1+.22*Math.sin(Math.PI*u*.9);}
  else if(t<.12){p=out.slice();stretch=64+7*Math.sin((t-.085)/.035*Math.PI);size*=1.12;}
  else{const u=(t-.12)/(GLOVE.jab-.12);p=mix(out,rest,smooth(u));stretch=64*Math.max(0,1-(u/.42))**1.6;p[4]+=0;p[2]+=16*ring(t-.17,9,.05)*(t>.17?1:0);size*=lerp(1.12,1,clamp(u*2));}
 }
 if(act==='giant'){
  const G=GLOVE,a=[168,15,aim-10,-19,-15],b=[aim*.7,34,aim,18,22],t1=G.wind,t2=t1+G.out,t3=t2+G.hang,t4=t3+G.back;
  if(t<t1){const u=t/t1;p=mix(rest,a,1-(1-u)**2);p[2]+=Math.sin(t*150)*2.5*u;giant=outBack(u,2.2);}
  else if(t<t2){const u=(t-t1)/G.out;p=mix(a,b,1-(1-clamp(u*4.2))**2.2);p[2]=lerp(aim-10,aim,clamp(u*6));stretch=length*fistOut(u);giant=1;}
  else if(t<t3){p=b.slice();stretch=length*(1+.03*Math.sin((t-t2)/G.hang*Math.PI));giant=1;}
  else if(t<t4){const u=(t-t3)/G.back;p=mix(b,[aim*.3,24,aim-4,2,6],smooth(u));stretch=length*(1-u**1.7);giant=1;}
  else{const u=(t-t4)/.22,hitBack=[aim*.3-30,15,-20,-12,-12],end=[aim*.3,24,aim-4,2,6];giant=Math.max(0,1-u*3.2);p=u<.25?mix(end,hitBack,Math.sin(u/.25*Math.PI/2)):mix(hitBack,rest,smooth((u-.25)/.75));p[2]+=20*ring(t-t4,8,.07);}
 }
 return {arm:[p[0],p[1]],tool:p[2],lean:p[3],dx:p[4],stretch:Math.max(0,stretch),side,size,giant:clamp(giant,0,1.18)};
}
const fistOut=u=>1-(1-clamp(u))**1.9;
// Centre of the giant fist, measured from the runner's chest, at time t of its punch.
export const GIANT_START=78;
export function giantAt(t,aim,length){
 const G=GLOVE,t1=G.wind,t2=t1+G.out,t3=t2+G.hang;const d=t<t1?0:t<t2?fistOut((t-t1)/G.out):t<t3?1:1-clamp((t-t3)/G.back)**1.7,r=GIANT_START+length*d;
 return {x:8+Math.cos(aim*D)*r,y:-22+Math.sin(aim*D)*r,out:t>=t1&&t<t3+.02,back:t>=t3,d};
}
// The stack is held in the jaws and packed edge to edge, so it moves as one thing with the stapler.
export const pieceSize=p=>{const e=p.source;if(p.shot)return {w:30,h:30,k:1};const k=Math.min(1,(e.type==='enemy'?74:STAPLER.size)/Math.max(e.w,e.h));return {w:e.w*k,h:e.h*k,k};};
export function stackLayout(cover){
 let end=STAPLER.front;const at=[],seams=[],soft=p=>p?.source.type==='enemy'; // figures need elbow room, boxes can overlap
 cover.forEach((p,i)=>{const {w}=pieceSize(p),tuck=!i?0:soft(p)||soft(cover[i-1])?1:STAPLER.tuck;at.push(end-tuck+w/2);seams.push(end-tuck/2);end+=w-tuck;});return {at,seams,end};
}
export const COVER_Y=-3;
export const coverBox=(y,cover)=>({left:PX+STAPLER.front,right:PX+stackLayout(cover).end,top:y-64-50,bottom:y-6});
export const chompBox=(y,cover)=>({left:PX-20,right:PX+(cover.length?stackLayout(cover).end+STAPLER.room:STAPLER.reach),top:y-64-STAPLER.above,bottom:y+STAPLER.below});
export const rulerReach=(power,scale=1)=>lerp(RULER.reach[0],RULER.reach[1],power)+40*Math.max(0,scale-1);
export const twangBox=(y,power,scale)=>({left:PX-RULER.behind,right:PX+rulerReach(power,scale),top:y-64-RULER.above,bottom:y+RULER.below});
export const twangRing=(power,scale=1)=>{const r=lerp(RULER.ring[0],RULER.ring[1],power)+20*Math.max(0,scale-1);return {cx:10,cy:-6,rx:r,ry:r};};
const inRing=(y,o,l,t,r,b)=>{const cx=PX+o.cx,cy=y-64+o.cy,dx=(clamp(cx,l,r)-cx)/o.rx,dy=(clamp(cy,t,b)-cy)/o.ry;return dx*dx+dy*dy<1;};
const boxOf=e=>{const x=e.x+(e.ox||0);return {left:x-e.w/2,right:x+e.w/2,top:e.y-e.h,bottom:e.y};};
const shotBox=b=>({left:b.x-(b.w??12)/2,right:b.x+(b.w??12)/2,top:b.y-(b.h??12)/2,bottom:b.y+(b.h??12)/2});
const meets=(a,b)=>a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom;
const kindOf=p=>p.shot?(p.source.kind==='boomerang'?'boomerang':'shot'):p.source.type==='hazard'&&p.source.id===1?'barrel':'object';

// ---- The simulation, one per run ----
export class DeskTools{
 constructor(world,id){Object.assign(this,{w:world,id,down:false,let:false,queue:0,held:0,act:null,wait:0,charge:0,bend:0,combo:0,cover:[],flung:[],fx:[],seed:1,hinted:false});}
 press(){if(!this.down){if(this.w.rules&&!this.w.rules.ready(this.id))return;this.down=true;this.held=0;this.queue=.2;this.let=false;}}
 // Pausing lets go without firing.
 cancel(){this.blocked=true;this.down=false;this.let=false;this.queue=0;this.held=0;}
 get power(){return this.w.effects.power||1;}
 begin(name,extra={}){const w=this.w;if(name!=='launch'&&name!=='giant')w.rules?.spend(this.id);this.act={name,t:0,hit:false,done:new Set(),...extra};w.shots++;w.event('FireWeapon',1,this.id);if(!w.grounded){w.gliding=false;w.poseTimer=Math.max(w.poseTimer,.3);}}
 update(dt){
  const w=this.w,held=w.fireHeld;
  if(held&&!this.down&&!this.blocked)this.press();if(!held)this.blocked=false;
  if(this.down){this.held+=dt;if(!held){this.down=false;this.let=true;if(this.id===RULER.id&&!this.bend)this.queue=Math.max(this.queue,.2);}}
  this.wait=Math.max(0,this.wait-dt);const before=this.act?.t??0;if(this.act)this.act.t+=dt;
  if(this.id===STAPLER.id)this.stapler(dt,before);else if(this.id===RULER.id)this.ruler(dt,before);else this.glove(dt,before);
  if(this.humming&&!(this.down&&(this.bend>0||this.charge>0))){this.humming=false;w.event('chargeEnd');}
  this.queue=Math.max(0,this.queue-dt);this.let=false;this.coast(dt);
 }
 // Things already in flight finish even if he falls.
 coast(dt){for(const f of this.fx)f.t+=dt;this.fx=this.fx.filter(f=>f.t<.6);for(const p of this.flung)this.fly(p,dt);this.flung=this.flung.filter(p=>!p.done);}
 drop(){for(const p of this.cover)this.crumble(p,PX+p.x,this.w.y-64+p.y);this.cover=[];this.charge=0;this.bend=0;}
 mark(kind,x,y,extra={}){this.fx.push({kind,x,y,t:0,seed:++this.seed,...extra});if(this.fx.length>24)this.fx.shift();}
 // Taken off the board alive: it counts and pays now, and its picture lives on as a piece.
 claim(e){const w=this.w;e.dead=true;w.event(e.type==='enemy'?'KilledMovingEnemy':'DestroyedStaticHazard',1,e.id);if(e.type==='enemy')w.kills++;w.dropCoins(e);return {source:e,shot:false,seed:++this.seed,flip:!!(e.facingRight??e.moveSpeed<0)};}
 grabShot(b){b.life=0;this.w.event('DuarteCompanhia');return {source:b,shot:true,seed:++this.seed,flip:false};}
 crumble(p,x,y){this.w.breakUp(p.source,x,y,p.shot);}
 // The nearest thing still ahead, for aiming.
 ahead(taken=null,min=PX+30){return this.w.targets().filter(e=>!taken?.has(e)&&e.x>min&&e.x<950).sort((a,b)=>a.x-b.x);}
 // Send a piece up the page: at the boss if he is there, else at the next thing in line.
 fling(p,x,y,speed,{pierce=0,damage=0,taken=new Set(),slope=0,straight=false}={}){
  const w=this.w,boss=w.boss?.vulnerable?w.bossAim():null;let vx=speed,vy=slope*speed,target=null;
  if(straight)vy=0;else if(boss){const d=Math.hypot(boss.x-x,boss.y-y)||1;vx=(boss.x-x)/d*speed;vy=(boss.y-y)/d*speed;}
  else{target=this.ahead(taken,x+20).find(e=>Math.abs((e.y-e.h/2-y)/(e.x-x))<.75);if(target){taken.add(target);const close=target.moveSpeed??w.speed,lead=(target.x-x)/(speed+close),dx=target.x-close*lead-x,dy=target.y-target.h/2-y,d=Math.hypot(dx,dy)||1;vx=dx/d*speed;vy=dy/d*speed;}}
  this.flung.push({...p,x,y,vx,vy,a:0,spin:(9+(p.seed%3)*2.5)*(p.seed%2?1:-1),t:0,pierce,damage,hit:new Set()});
 }
 fly(p,dt){
  if(p.done)return;const w=this.w,steps=Math.max(1,Math.ceil(dt*180)),h=dt/steps,r=p.shot?15:28;p.t+=dt;p.a+=p.spin*dt;
  for(let i=0;i<steps&&!p.done;i++){p.x+=p.vx*h;p.y+=p.vy*h;const at={left:p.x-r,right:p.x+r,top:p.y-r,bottom:p.y+r};
   if(!w.dead){
    for(const e of w.targets())if(e.x<1010&&!p.hit.has(e)&&meets(at,boxOf(e))){p.hit.add(e);w.destroy(e);this.mark('smash',(p.x+e.x)/2,p.y);w.shake=Math.max(w.shake,5);w.event('toolSmash');if(p.pierce--<=0){this.finish(p);break;}}
    if(!p.done)for(const b of w.enemyBullets)if(b.life>0&&meets(at,shotBox(b))){b.life=0;w.event('DuarteCompanhia');this.mark('ping',b.x,b.y);}
    if(!p.done&&w.boss?.vulnerable){const o=w.bossAim();if(meets(at,{left:o.x-o.w/2,right:o.x+o.w/2,top:o.y-o.h/2,bottom:o.y+o.h/2})){w.shake=Math.max(w.shake,8);w.event('toolSmash',1,1);this.mark('smash',p.x,p.y,{big:true});w.damageBoss(p.damage*this.power);this.finish(p);}}
   }
   if(p.x>1040||p.x<-80||p.y<-90)p.done=true;
   else if(p.y>w.floor-12&&p.vy>0){p.vy*=-.45;p.y=w.floor-12;}
  }
 }
 finish(p){p.done=true;this.crumble(p,p.x,p.y);}

 // ---- Stapler: tap to staple what is in front to the stack, hold to let the stack go ----
 stapler(dt,before){
  const w=this.w,S=STAPLER,n=this.cover.length,a=this.act;
  if(this.queue>0&&this.wait<=0&&!(a?.name==='launch'&&a.t<.2)){
   this.queue=0;this.charge=0;this.wait=S.rate;const next=[...w.targets().filter(e=>e.x>PX),...w.enemyBullets.filter(b=>b.life>0&&b.x>PX)].filter(e=>e.x<chompBox(w.y,this.cover).right+110).sort((p,q)=>p.x-q.x)[0];
   const ny=next?(next.type?next.y-next.h/2:next.y):0,aim=next&&!n?clamp(Math.atan2(ny-(w.y-88),Math.max(60,next.x-PX))/D,-34,30):0;
   this.begin('chomp',{aim});w.event('stapleSnap');
  }
  const c=this.act;
  if(c?.name==='chomp'&&c.t>S.active[0]&&before<S.active[1]){
   const box=chompBox(w.y,this.cover);
   for(const e of w.targets().filter(e=>meets(box,boxOf(e))).sort((p,q)=>p.x-q.x)){
    if(this.cover.length<S.limit){const p=this.claim(e);this.stick(p,e.x-PX,e.y-e.h/2-(w.y-64));}else{w.destroy(e);this.mark('smash',e.x,e.y-e.h/2);w.event('toolSmash');}
    c.hit=true;}
   for(const b of w.enemyBullets)if(b.life>0&&meets(box,shotBox(b))){
    // One bite of bullets makes one crumpled wad.
    const p=this.grabShot(b);if(p.source.kind!=='boomerang'&&c.wad)c.wad.wads++;else if(this.cover.length<S.limit){p.wads=1;if(p.source.kind!=='boomerang'){c.wad=p;this.biting=S.volley;}this.stick(p,b.x-PX,b.y-(w.y-64));}else this.mark('ping',b.x,b.y);
    c.hit=true;}
   if(c.hit)this.wait=Math.min(this.wait,Math.max(0,S.chain-c.t));
  }
  if(c&&c.t>=(c.name==='launch'?.5:S.swing)&&(c.name!=='launch'||c.t>=.5))this.act=null;
  // Long press: nothing is thrown before the spring is fully wound and he lets go.
  const winding=this.down&&this.cover.length&&this.held>S.holdStart&&(!this.act||this.act.name==='chomp'&&this.act.t>.16);
  if(winding){if(!this.humming){this.humming=true;w.event('staplerWind');}const was=this.charge;this.charge=Math.min(1,this.charge+dt/S.charge);if(this.charge>=1&&was<1)w.event('staplerArmed');if(this.charge>.15&&this.act?.name==='chomp')this.act=null;}
  else if(this.let&&this.charge>=1&&this.cover.length)this.launch();
  else this.charge=Math.max(0,this.charge-dt/.12);
  this.guard(dt);this.settle(dt);
 }
 stick(p,x,y){
  this.cover.push({...p,x,y,t:0});const q=this.cover.at(-1),i=this.cover.length-1,slot=stackLayout(this.cover).at[i];q.fromX=x-slot;q.fromY=y-COVER_Y;this.jolt=(this.jolt||0)+.9;
  this.mark('staple',PX+slot-pieceSize(q).w/2,this.w.y-64+COVER_Y);this.w.shake=Math.max(this.w.shake,5);this.w.event('stapled',1,this.cover.length);if(!this.hinted&&this.cover.length===STAPLER.limit){this.hinted=true;this.w.event('stackFull');}}
 // New pieces snap into line; the whole stack then nods a touch as one when he lands or is hit.
 settle(dt){
  const {at}=stackLayout(this.cover),steps=Math.max(1,Math.ceil(dt*240)),h=dt/steps,vy=(this.w.y-(this.lastY??this.w.y))/Math.max(dt,1e-3);this.lastY=this.w.y;
  this.nod??=0;this.nodV??=0;this.nodV+=clamp((vy-(this.lastV||0))/900,-1,1)*1.6+(this.jolt||0);this.lastV=vy;this.jolt=0;
  for(let k=0;k<steps;k++){this.nodV+=(-this.nod*420-this.nodV*26)*h;this.nod+=this.nodV*h;}this.nod=clamp(this.nod,-.07,.07);
  this.cover.forEach((p,i)=>{p.t+=dt;const k=1-smooth(p.t/.10);p.offX=p.fromX*k;p.offY=p.fromY*k;p.x=at[i]+p.offX;p.y=COVER_Y+p.offY;});
 }
 // The stack is worth one hit however tall it is. Everything goes at once, taking the thing that hit it.
 guard(dt){
  const w=this.w;this.spent=Math.max(0,(this.spent||0)-dt);this.biting=Math.max(0,(this.biting||0)-dt);if(this.act?.name==='chomp'&&this.act.t<STAPLER.active[1])return; // the bite is already on its way
  const wall=this.cover.length?this.cover:this.spent>0?this.lost:null;if(!wall)return;const box=coverBox(w.y,wall);let hit=false;
  if(this.cover.length)for(const e of w.targets()){const o=boxOf(e);if(e.x>PX&&meets(box,o)){hit=true;w.destroy(e);this.mark('smash',o.left+10,e.y-e.h/2);}}
  for(const b of w.enemyBullets){if(b.life<=0||!meets(box,shotBox(b))||(b.kind==='boomerang'&&b.x<PX+20))continue;b.life=0;w.event('DuarteCompanhia');this.mark('ping',b.x,b.y);
   // Stragglers from a burst he has just bitten into join the wad.
   if(this.biting>0&&b.kind!=='boomerang'){this.biting=Math.max(this.biting,.13);continue;}hit=true;if(!this.cover.length)this.spent=Math.max(this.spent,.13);}
  if(hit&&this.cover.length)this.lose();
 }
 lose(){const w=this.w;this.lost=this.cover;this.spent=STAPLER.volley;this.drop();w.shake=Math.max(w.shake,8);w.event('coverBreak');}
 launch(){
  const w=this.w,n=this.cover.length;this.begin('launch');this.wait=.24;this.charge=0;w.shake=Math.max(w.shake,9);w.event('stapleLaunch',1,n);this.mark('blast',PX+96,w.y-66,{n});
  this.cover.forEach((p,i)=>this.fling(p,PX+p.x+14,w.y-64+p.y,STAPLER.speed-70*i,{pierce:1,damage:STAPLER.boss[kindOf(p)],straight:true}));this.cover=[];this.spent=0;
 }

 // ---- Ruler: hold to bend it, let go to twang ----
 ruler(dt,before){
  const w=this.w,R=RULER;
  if(this.down&&this.wait<=0&&(!this.act||this.act.t>.2)){
   if(this.act)this.act=null;const was=this.bend;if(!this.humming&&this.held>=R.hum){this.humming=true;w.event('rulerBend');}this.bend=Math.min(1,this.bend+dt/R.bend);this.queue=0;if(this.bend>=1&&was<1)w.event('rulerReady');
  }else if((this.let&&this.bend>0)||(this.queue>0&&!this.down&&this.wait<=0)){
   const power=smooth(this.bend);this.queue=0;this.bend=0;this.wait=R.rate;this.begin('twang',{power,kind:w.grounded?0:2});w.event('rulerTwang',1,power);
  }else if(!this.down)this.bend=Math.max(0,this.bend-dt/.1);
  const a=this.act;if(!a)return;
  if(a.t>R.active[0]&&before<(a.kind===2?.21:R.active[1])){
   const box=twangBox(w.y,a.power,w.runScale),o=twangRing(a.power,w.runScale),touch=b=>a.kind===2?inRing(w.y,o,b.left,b.top,b.right,b.bottom):meets(box,b),far=a.power>=R.fling,taken=a.taken??=new Set(),speed=lerp(...R.speed,a.power),hurt=k=>lerp(...R.boss[k],a.power);
   for(const e of w.targets().sort((p,q)=>p.x-q.x))if(!taken.has(e)&&touch(boxOf(e))){
    const x=e.x,y=e.y-e.h/2;taken.add(e);this.mark('slap',x-e.w*.3,y,{big:far});w.shake=Math.max(w.shake,far?7:4);w.event('rulerHit',1,far?1:0);
    if(far||w.boss){const p=this.claim(e);this.fling(p,Math.max(x,PX+40),y,speed,{pierce:a.power>.97?99:2,damage:hurt(kindOf(p)),taken,slope:-.07});}else w.destroy(e);a.hit=true;}
   for(const b of w.enemyBullets)if(b.life>0&&touch(shotBox(b))){const p=this.grabShot(b);this.mark('ping',b.x,b.y);this.fling(p,b.x,b.y,Math.max(1100,speed),{pierce:0,damage:hurt(kindOf(p)),taken,slope:(b.y-(w.y-80))/420});w.event('rulerHit',1,2);a.hit=true;}
   if(a.hit)this.wait=Math.min(this.wait,Math.max(0,R.chain-a.t));
  }
  if(a.t>=R.swing)this.act=null;
 }

 // ---- Glove: land two punches and the third is a giant fist across the page ----
 glove(dt,before){
  const w=this.w,G=GLOVE;
  if((this.queue>0||(this.down&&this.held>.3&&this.combo<G.need))&&this.wait<=0&&!(this.act?.name==='giant')){
   this.queue=0;
   if(this.combo>=G.need){const x0=PX+8,y0=w.y-86,o=w.boss?.vulnerable?w.bossAim():null;
    // Always dead level: it only stops short if the boss is standing in its way.
    const aim=0,length=o&&Math.abs(o.y-y0)<o.h/2+G.radius?Math.max(80,o.x-x0-GIANT_START-10):G.length;
    this.combo=0;this.begin('giant',{aim,length});this.wait=G.wind+G.out+G.hang+G.back+.06;w.event('giantWind');}
   else{const near=[...w.targets().map(e=>({x:e.x,y:e.y-e.h/2})),...w.enemyBullets.filter(b=>b.life>0)].filter(e=>e.x>PX-10&&e.x<PX+G.aim).sort((p,q)=>p.x-q.x)[0];
    this.begin('jab',{aim:near?clamp(Math.atan2(near.y-(w.y-88),Math.max(46,near.x-PX-10))/D,-62,62):0,hook:this.hook=1-(this.hook??1)});this.wait=G.rate;w.event('punchSwing');}
  }
  const a=this.act;if(!a)return;
  if(a.name==='jab'){
   if(a.t>G.active[0]&&before<G.active[1]){
    const r=G.reach+24*Math.max(0,w.runScale-1),o={cx:4,cy:-6,rx:r,ry:r*.86},touch=b=>b.right>PX+6&&inRing(w.y,o,b.left,b.top,b.right,b.bottom);let x=0,y=0;
    for(const e of w.targets())if(touch(boxOf(e))){x=e.x-e.w*.25;y=e.y-e.h/2;if(w.boss){const p=this.claim(e);this.fling(p,Math.max(PX+50,e.x),y,1150,{damage:G.boss[kindOf(p)==='object'?'barrel':kindOf(p)]});}else w.destroy(e);this.mark('punch',x,y);if(!a.hit)this.land(a);}
    for(const b of w.enemyBullets)if(b.life>0&&touch(shotBox(b))){const p=this.grabShot(b);x=b.x;y=b.y;if(w.boss)this.fling(p,x,y,1250,{damage:G.boss[kindOf(p)]});this.mark('punch',x,y,{small:true});if(!a.hit)this.land(a);}
   }
   if(!a.hit&&!a.missed&&a.t>=G.active[1]){a.missed=true;if(this.combo){this.combo=0;w.event('comboLost');}}
   if(a.t>=G.jab)this.act=null;
  }else{
   if(before<G.wind&&a.t>=G.wind)w.event('giantLaunch');
   // Follow the fist along its real path, however long the frame was.
   const steps=Math.max(1,Math.ceil((a.t-before)*240));
   for(let i=1;i<=steps;i++){const f=giantAt(before+(a.t-before)*i/steps,a.aim,a.length);if(!f.out||f.d<=0)continue;const cx=PX+f.x,cy=w.y-64+f.y,touch=b=>Math.hypot(clamp(cx,b.left,b.right)-cx,clamp(cy,b.top,b.bottom)-cy)<G.radius;
    for(const e of w.targets())if(e.x<1010&&touch(boxOf(e))){w.destroy(e);this.mark('smash',e.x,e.y-e.h/2,{big:true});w.shake=Math.max(w.shake,8);w.event('giantHit');}
    for(const b of w.enemyBullets)if(b.life>0&&touch(shotBox(b))){b.life=0;w.event('DuarteCompanhia');this.mark('ping',b.x,b.y);}
    if(!a.done.has('boss')&&w.boss?.vulnerable){const o=w.bossAim();if(touch({left:o.x-o.w/2,right:o.x+o.w/2,top:o.y-o.h/2,bottom:o.y+o.h/2})){a.done.add('boss');this.mark('smash',Math.min(o.x,cx+48),clamp(cy-14,o.y-o.h/2,o.y+o.h/2),{big:true});w.shake=Math.max(w.shake,12);w.event('giantHit',1,1);w.damageBoss(G.boss.giant*this.power);}}}
   const home=G.wind+G.out+G.hang+G.back;if(before<home&&a.t>=home)w.event('bandSnap');
   if(a.t>=home+.22)this.act=null;
  }
 }
 land(a){const w=this.w;a.hit=true;this.combo=Math.min(GLOVE.need,this.combo+1);this.wait=Math.min(this.wait,Math.max(0,GLOVE.chain-a.t));w.shake=Math.max(w.shake,4);w.event('punchHit',1,this.combo);if(this.combo>=GLOVE.need)w.event('gloveLoaded');}
}
// Weapon cards: a short scene for each, with a crate or a bullet to use it on.
export function deskShowcase(id,t){
 const cycle=id===STAPLER.id?3.2:id===RULER.id?2.4:3,c=((t%cycle)+cycle)%cycle;
 if(id===STAPLER.id){const chomp=c-.7,wind=c-1.75,go=c-2.35;return {run:t,act:go>=0&&go<.5?'launch':chomp>=0&&chomp<.34?'chomp':null,t:go>=0?go:Math.max(0,chomp),charge:go>=0?0:clamp(wind/.4),crate:go>=0?{fly:go}:chomp>=.06?{held:chomp-.06}:{come:chomp}};}
 if(id===RULER.id){const bend=c-.5,go=c-1.35;return {run:t,act:go>=0&&go<RULER.swing?'twang':null,t:Math.max(0,go),bend:go>=0?0:clamp(bend/.6),power:1,crate:go>=.05?{fly:go-.05}:{come:go-.05}};}
 const jabs=[.5,.95],big=1.45,j=jabs.findLast?.(v=>c>=v&&c<v+GLOVE.jab)??[...jabs].reverse().find(v=>c>=v&&c<v+GLOVE.jab);
 if(c>=big&&c<big+GIANT_TIME+.22)return {run:t,act:'giant',t:c-big,aim:0,loaded:0,length:24};
 return {run:t,act:j!=null?'jab':null,t:j!=null?c-j:0,hook:j===jabs[1]?1:0,aim:0,loaded:c>=big?0:c>=1.02?2:c>=.57?1:0};
}
