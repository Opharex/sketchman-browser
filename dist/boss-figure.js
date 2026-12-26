// The boss: a jointed figure cut from skin-painted parts, posed every frame.
// Poses are pure functions of the simulation; nothing here affects combat.
import {drawScarf,figureTie} from './scarf.js?v=crew-01';
import {bossShotTiming} from './boss-shot-animation.js?v=boss-02';
import {SMG,smgPivot,bossHand,boomerangFlight,bossBoomerangAt,BOSS_WINDUP} from './boss.js?v=health-01';
import {ensureStick,drawStick,drawFlight,stickReady} from './boomerang-art.js?v=bones-01';
export const BONE=Object.freeze({upper:25,fore:24,thigh:33,shin:31,torso:50});
const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=u=>{u=clamp(u);return u*u*(3-2*u);},lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>{const o={};for(const k in a)o[k]=typeof a[k]==='number'?lerp(a[k],b[k]??a[k],t):a[k];return o;};
// Local space: the boss faces +x, y is down, (0,0) is the jeep bed between his feet.
export const bossFeet=b=>({x:b.x-92,y:b.y-19});
export const toLocal=(b,p)=>{const o=bossFeet(b);return {x:o.x-p.x,y:p.y-o.y};};
const toWorld=(b,p)=>{const o=bossFeet(b);return {x:o.x-p.x,y:o.y+p.y};};
const turn=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
// Two-bone reach. side picks which way the middle joint folds.
export function reach(from,to,a,b,side){
 const dx=to.x-from.x,dy=to.y-from.y,d=clamp(Math.hypot(dx,dy),Math.abs(a-b)+.01,a+b-.01),base=Math.atan2(dy,dx);
 const off=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),A=base+side*off,mid={x:from.x+Math.cos(A)*a,y:from.y+Math.sin(A)*a},end={x:from.x+Math.cos(base)*d,y:from.y+Math.sin(base)*d};
 return {from,mid,end,a:A,b:Math.atan2(end.y-mid.y,end.x-mid.x)};
}
// ---- Shotgun: fire, kick, raise, two pump strokes on the cocking sound, settle ----
const GUN={grip:[-2,-75.5],muzzle:[70,-5.5],pump:40};
const READY={gx:GUN.grip[0],gy:GUN.grip[1],ga:0,pump:0,lean:.07,crouch:3,head:0};
const SHOTGUN=[[0,READY],[.05,{...READY,gx:-14,gy:-80,ga:-.24,lean:-.15,crouch:8,head:-.12}],[.17,{...READY,gx:-6,gy:-77,ga:-.06,lean:.0,crouch:4,head:.03}],[.26,{...READY,gx:-3,gy:-75,ga:.05,lean:.09,crouch:5}],
 [.46,{...READY,gx:9,gy:-86,ga:-1.12,lean:-.10,crouch:1,head:-.10}],[.55,{...READY,gx:9,gy:-88,ga:-1.18,lean:-.11,crouch:0,head:-.12}],[.66,{...READY,gx:6,gy:-83,ga:-1.10,pump:1,lean:-.02,crouch:5,head:.02}],[.77,{...READY,gx:7,gy:-84,ga:-1.12,pump:1,lean:-.04,crouch:4,head:0}],
 [.87,{...READY,gx:10,gy:-90,ga:-1.22,pump:0,lean:-.12,crouch:0,head:-.14}],[.98,{...READY,gx:8,gy:-86,ga:-1.05,lean:-.07,crouch:2,head:-.06}],[1.20,{...READY,gx:1,gy:-73,ga:.10,lean:.13,crouch:6,head:.05}],[1.40,READY]];
function track(keys,t){let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const [a,p]=keys[i],[b,q]=keys[i+1];return mix(p,q,smooth((t-a)/(b-a)));}
export function shotgunPose(b){const t=b.shotAge/bossShotTiming(b.interval).scale;return Number.isFinite(t)&&t<1.4&&b.phase==='fight'?track(SHOTGUN,t):{...READY};}
export function shotgunMuzzle(b,p=shotgunPose(b)){const [x,y]=turn(...GUN.muzzle,p.ga);return toWorld(b,{x:p.gx+x,y:p.gy+y});}
// ---- SMGs: up on target before a burst, chatter, then a spin and a loose carry ----
export function smgPose(b){
 const age=b.shotAge,firing=b.burst>0,p=toLocal(b,smgPivot(b)),since=Number.isFinite(age)?age:9;
 const up=b.phase!=='fight'?0:firing?1:Math.max(smooth((.62-b.shoot)/.26),since<.55?1-smooth((since-.22)/.3):0);
 const dir=[Math.cos(b.aim),Math.sin(b.aim)],down=[-dir[1],dir[0]],hands=[0,1].map(gun=>{
  const kick=(firing||since<.2)&&(b.gun??0)===gun?Math.exp(-since/.03):0,o=(gun?-SMG.offset:SMG.offset)+6;
  const aimed={x:p.x+dir[0]*(40-8*kick)+down[0]*o,y:p.y+dir[1]*(40-8*kick)+down[1]*o,a:b.aim-.16*kick};
  const spin=since>.42&&since<.95?-2*PI*smooth((since-.42)/.5):0,sway=Math.sin(b.t*5+gun*2)*1.5;
  const loose=gun?{x:27,y:-84+sway,a:-.62+spin}:{x:21,y:-60-sway,a:.34};
  const m=mix(loose,aimed,up);if(up>0&&up<1)m.a=lerp(loose.a%(2*PI),aimed.a,up);return m;});
 const buzz=firing?Math.sin(b.t*95)*.02:0;
 return {hands,up,lean:lerp(.05,.12+b.aim*.12,up)-(firing?.07:0)+buzz,crouch:lerp(2,8,up)+(firing?2:0),head:b.aim*.35*up+buzz};
}
// ---- Boomerang: cock, throw, taunt, catch and twirl ----
export function boomerangPose(b){
 const age=b.lost?99:Number.isFinite(b.shotAge)?b.shotAge:99,flight=boomerangFlight(b.pace),hand=toLocal(b,bossHand(b)),fight=b.phase==='fight';
 const carry={x:24,y:-70+Math.sin(b.t*4)*2,lean:.04,crouch:2,head:0,far:0},cocked={x:-36,y:-124,lean:-.30,crouch:9,head:.10,far:1},release={x:hand.x,y:hand.y,lean:.20,crouch:4,head:.06,far:0};
 let p=carry,held=!b.lost,stick=b.t*3;
 if(fight&&b.shoot<BOSS_WINDUP&&age>flight-1e-6){const u=1-b.shoot/BOSS_WINDUP;p=u<.62?mix(carry,cocked,smooth(u/.62)):mix(cocked,release,((u-.62)/.38)**1.7);held=true;stick=-1.2+u*2;}
 else if(fight&&age<flight){held=false;
  const follow={x:22,y:-52,lean:.36,crouch:12,head:.12,far:0},idle={x:14,y:-62+Math.sin(b.t*5)*1.5,lean:.0,crouch:2,head:-.04,far:2};
  if(age<.10)p=mix(release,follow,Math.sin(clamp(age/.10)*PI/2));else p=mix(follow,idle,smooth((age-.10)/.35));
  if(!b.lost)p=mix(p,release,smooth(1-(flight-age)/.28));
 }else if(fight&&age-flight<.32){const u=(age-flight)/.32;p=b.lost?carry:mix({x:26,y:-112,lean:-.14,crouch:6,head:-.06,far:0},carry,smooth(u));if(!b.lost&&u<.25)p=mix(release,p,u/.25);stick=age*14;}
 if(b.lost&&fight&&age>=flight-.2&&b.shoot>=BOSS_WINDUP){ // knocked out of the air: he reaches back for another
  const u=clamp((.95-b.shoot)/.5);p=mix(carry,{x:-20,y:-92,lean:-.05,crouch:4,head:-.10,far:0},Math.sin(u*PI));held=u>.5;}
 return {...p,held,stick};
}
// ---- Shared skeleton ----
const road=t=>Math.sin(t*9.1)*.9+Math.sin(t*14.7+1)*.7+Math.max(0,Math.sin(t*2.3)-.93)*-38;
export function skeleton({lean=0,crouch=0,head=0,hip:hx=0,bob=0,near,far,feet=[[15,0],[-17,0]]}){
 const hip={x:hx-lean*8,y:-62+crouch+bob},[tx,ty]=turn(0,-BONE.torso,lean),neck={x:hip.x+tx,y:hip.y+ty},sh={x:lerp(hip.x,neck.x,.86),y:lerp(hip.y,neck.y,.86)};
 const [ex,ey]=turn(1.5,-19.5,lean*.5+head),skull={x:neck.x+ex,y:neck.y+ey,a:lean*.4+head};
 const legs=feet.map(([x,y])=>({...reach({x:hip.x,y:hip.y},{x,y:y-8},BONE.thigh,BONE.shin,-1),foot:0}));
 return {hip,neck,torso:Math.atan2(ty,tx),skull,legs,sh,near:reach({x:sh.x-1,y:sh.y+1},near,BONE.upper,BONE.fore,1),far:reach({x:sh.x+2,y:sh.y},far,BONE.upper,BONE.fore,1)};
}
// ---- Art ----
const ROOT='boss/',V='?v=eyes-01';let rig=null;const sheets=new Map(),loads=new Map();
const image=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>resolve(im));im.onerror=()=>reject(new Error('Unable to load '+src));im.src=src;});
export async function ensureBossArt(skin,keep=[]){
 if(!sheets.has(skin)){
  if(!loads.has(skin))loads.set(skin,(async()=>{const [r,sheet]=await Promise.all([rig||fetch(ROOT+'rig.json'+V).then(x=>{if(!x.ok)throw new Error('Boss rig missing');return x.json();}),image(ROOT+skin+'.webp'+V),ensureStick(skin)]);rig=r;sheets.set(skin,sheet);})().finally(()=>loads.delete(skin)));
  await loads.get(skin);
 }
 for(const id of [...sheets.keys()])if(id!==skin&&!keep.includes(id))sheets.delete(id);
}
export const bossSheet=skin=>({rig,sheet:sheets.get(skin)});
export const bossArtReady=skin=>!!rig&&sheets.has(skin)&&stickReady(skin);
function part(c,sheet,name,layer,x,y,a){const p=rig.parts[name],q=rig.scale;c.save();c.translate(x,y);c.rotate(a);c.drawImage(sheet,layer*p.w*q,p.y*q,p.w*q,p.h*q,-p.px,-p.py,p.w,p.h);c.restore();}
const arm=r=>[['upperArm',r.from.x,r.from.y,r.a],['foreArm',r.mid.x,r.mid.y,r.b]];
const leg=r=>[['thigh',r.from.x,r.from.y,r.a],['shin',r.mid.x,r.mid.y,r.b],['foot',r.end.x,r.end.y,r.foot]];
// groups run back to front; each is [parts...] so its ink joins into one drawing.
function drawGroups(c,sheet,groups,flash=0){
 for(const g of groups)for(const p of g)part(c,sheet,p[0],0,p[1]-3.8,p[2]+5.2,p[3]);
 for(const g of groups)for(const p of g)part(c,sheet,p[0],1,...p.slice(1));
 for(const g of groups){for(const p of g)part(c,sheet,p[0],2,...p.slice(1));for(const p of g)part(c,sheet,p[0],3,...p.slice(1));}
 if(flash>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(.6,flash*6);for(const g of groups)for(const p of g)part(c,sheet,p[0],3,...p.slice(1));c.restore();}
}
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};
// Inked comic flash, a new shape for every shot.
function muzzleFlash(c,x,y,a,k,size,seed){
 c.save();c.translate(x,y);c.rotate(a+(hash(seed)-.5)*.3);c.scale(size*(1.15-.35*k),size*(1.15-.35*k));c.globalAlpha=1-k*k;c.lineJoin='round';
 for(const [r,fill,ink]of [[1,'#ff8a1c','#7c1d0b'],[.62,'#ffe14a',null],[.32,'#ffffff',null]]){c.beginPath();for(let i=0;i<12;i++){const t=i/12*2*PI,l=(i%2?.36:1)*(1+.35*(hash(seed+i)-.5))*(Math.cos(t)>.5?1.55:Math.cos(t)<-.4?.35:.8)*r;c.lineTo(8+Math.cos(t)*18*l,Math.sin(t)*15*l);}c.closePath();c.fillStyle=fill;if(ink){c.strokeStyle='#fffdf3';c.lineWidth=5;c.stroke();c.strokeStyle=ink;c.lineWidth=2;c.stroke();}c.fill();}
 c.restore();
}
function puff(c,x,y,r,alpha,color='#6f8aa3'){c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=1.6;c.lineCap='round';c.fillStyle='#f4f3e6';c.beginPath();c.arc(x,y,r,0,7);c.globalAlpha=alpha*.55;c.fill();c.globalAlpha=alpha;c.beginPath();for(let a=0;a<8.5;a+=.5)c.lineTo(x+Math.cos(a)*r*(1-a*.07),y+Math.sin(a)*r*(1-a*.07));c.stroke();c.restore();}
function drawJeep(c,b,x,y,t,draw,speed=1){
 // dust kicked back by both wheels, and exhaust
 for(const [wx,n]of [[-85,0],[110,3]])for(let i=0;i<4;i++){const k=(t*2.6+i/4+n*.1)%1,s=Math.floor(t*2.6+i/4+n*.1)*4+i+n*7;puff(c,x+wx-22-k*(46+20*hash(s))*speed,b.y+78-k*(14+16*hash(s+1)),3+9*k,(1-k)*.62);}
 draw('ENM_Jeep_01',x,y);
 for(const dx of [-85,110])draw('ENM_JeepWheel_01',x+dx,y*.35+b.y*.65+48,t*2*1000*PI/180);
}
// Everything on the jeep bed for this moment, back to front.
export function figure(b){
 const bob=b.phase==='fight'?0:road(b.t-.09)*-.7,breath=Math.sin(b.t*3.4),hurt=Math.max(0,1-(b.hurtAge??9)/.22),entering=b.phase==='pass'?1:b.phase==='catch'?smooth((b.x-760)/240):0;
 const give=q=>({...q,lean:q.lean-.24*hurt,head:q.head-.22*hurt+breath*.012,crouch:q.crouch+breath*.7+4*hurt,bob});
 const cheer=Math.sin(b.t*11),wave={lean:-.08+cheer*.05,crouch:4+cheer*3,head:-.14};
 if(b.kind==='smg'){
  let p=smgPose(b);const lift=[{x:26,y:-138+cheer*7,a:-1.2},{x:-12,y:-142-cheer*7,a:-1.75}];
  p={...p,...mix({lean:p.lean,crouch:p.crouch,head:p.head},wave,entering),hands:p.hands.map((h,i)=>mix(h,lift[i],entering))};
  const s=skeleton({...give(p),near:p.hands[0],far:p.hands[1]}),e=[s.near.end,s.far.end];
  return {s,groups:[leg(s.legs[1]),[['smg',e[1].x,e[1].y,p.hands[1].a]],arm(s.far),leg(s.legs[0]),[['torso',s.hip.x,s.hip.y,s.torso]],[['head',s.skull.x,s.skull.y,s.skull.a]],[['smg',e[0].x,e[0].y,p.hands[0].a]],arm(s.near)]};
 }
 if(b.kind==='boomerang'){
  let p=boomerangPose(b);p={...p,...mix({x:p.x,y:p.y,lean:p.lean,crouch:p.crouch,head:p.head},{x:20,y:-142+cheer*6,...wave},entering)};
  const beckon=Math.sin(b.t*9),far=[{x:20,y:-58},{x:44,y:-104},{x:42,y:-92+beckon*5}],f=mix(far[0],far[Math.round(p.far)]||far[0],p.far>0?1:0);
  const s=skeleton({...give(p),near:p,far:entering?mix(f,{x:-26,y:-132-cheer*6},entering):f}),e=s.near.end,a=s.near.b;
  return {s,stick:p.held||entering?{x:e.x+Math.cos(a)*17,y:e.y+Math.sin(a)*17,a:a+.7+(entering?0:Math.sin(p.stick)*.2)}:null,groups:[leg(s.legs[1]),arm(s.far),leg(s.legs[0]),[['torso',s.hip.x,s.hip.y,s.torso]],[['head',s.skull.x,s.skull.y,s.skull.a]],'stick',arm(s.near)]};
 }
 let p=shotgunPose(b);p=mix(p,{gx:4,gy:-128+cheer*7,ga:-.35+cheer*.12,pump:0,...wave},entering);
 const spot=(x,y)=>{const [ax,ay]=turn(x,y,p.ga);return {x:p.gx+ax,y:p.gy+ay};},slide=GUN.pump-13*p.pump,fore=spot(slide,.5);
 const s=skeleton({...give(p),near:{x:p.gx,y:p.gy+1},far:spot(slide-2,3)});
 return {s,gun:p,groups:[leg(s.legs[1]),arm(s.far),leg(s.legs[0]),[['torso',s.hip.x,s.hip.y,s.torso]],[['head',s.skull.x,s.skull.y,s.skull.a]],[['shotgun',p.gx,p.gy,p.ga],['pump',fore.x,fore.y,p.ga]],arm(s.near)]};
}
function drawFigure(c,skin,f,flash){
 const sheet=sheets.get(skin),at=f.groups.indexOf('stick'),tie=figureTie(skin,f.s.neck,f.s.torso,f.s.skull);drawScarf(c,skin,tie,{scale:1.3});
 if(at<0){drawGroups(c,sheet,f.groups,flash);drawScarf(c,skin,tie,{scale:1.3,front:true});return;}
 drawGroups(c,sheet,f.groups.filter(g=>g!=='stick').slice(0,at),flash);
 if(f.stick)drawStick(c,skin,f.stick.x,f.stick.y,f.stick.a,60);
 drawGroups(c,sheet,f.groups.slice(at+1),flash);drawScarf(c,skin,tie,{scale:1.3,front:true});
}
export function drawBoss(c,b,skin,draw){
 const age=b.shotAge,heavy=b.kind==='shotgun'?1:b.kind==='smg'?.35:0,kick=Number.isFinite(age)?heavy*Math.sin(Math.min(1,age/.09)*PI)*Math.exp(-age/.2):0;
 const speed=b.phase==='pass'?1.6:1,lurch=b.phase==='pass'?-.035:b.phase==='catch'?.03*smooth((b.x-740)/200):0;
 c.save();c.translate(b.x-40,b.y+70);c.rotate(kick*.022+lurch);c.translate(-(b.x-40),-(b.y+70)+road(b.t)+kick*1.5);
 drawJeep(c,b,b.x,b.y,b.t,draw,speed);
 const o=bossFeet(b);c.save();c.translate(o.x,o.y);c.scale(-1,1);const f=figure(b);drawFigure(c,skin,f,b.flash);
 if(b.kind==='shotgun'&&f.gun&&b.phase==='fight'){ // the spent shell
  const t=age/bossShotTiming(b.interval).scale-.64;if(t>0&&t<.7){const x=f.gun.gx-8-60*t,y=f.gun.gy-22-150*t+420*t*t;c.save();c.translate(x,y);c.rotate(-t*19);c.fillStyle='#fffdf3';c.fillRect(-7,-4.5,14,9);c.fillStyle='#c5281c';c.fillRect(-5,-2.8,7,5.6);c.fillStyle='#e8b23a';c.fillRect(2,-2.8,3.4,5.6);c.restore();}}
 c.restore();
 if(b.phase==='fight'&&heavy&&Number.isFinite(age)){
  const shot=Math.floor(b.fightTime*60-age*60+.5);
  if(b.kind==='shotgun'){const m=shotgunMuzzle(b),a=PI+shotgunPose(b).ga*-1;if(age<.075)muzzleFlash(c,m.x,m.y,a,age/.075,1.35,shot);for(let i=0;i<3;i++){const k=clamp((age-.03-i*.05)/.55);if(k>0&&k<1)puff(c,b.x-172-k*(30+12*i),b.y-104-k*(20+16*i),4+9*k,(1-k)*.7);}}
  else{const p=toWorld(b,figureMuzzle(f,b.gun??0));if(age<.05)muzzleFlash(c,p.x,p.y,PI-b.aim,age/.05,.95,shot);
   if(!b.burst&&age>.12&&age<.7)for(const gun of [0,1]){const q=toWorld(b,figureMuzzle(f,gun)),k=((age-.12)*2.4+gun*.5)%1;puff(c,q.x+k*6,q.y-k*22,2.5+4*k,(1-k)*.6*(1-(age-.12)/.6));}}
 }
 c.restore();
}
function figureMuzzle(f,gun){const g=f.groups.flat().filter(p=>p[0]==='smg')[gun?0:1],[x,y]=turn(SMG.reach-40,-6,g[3]);return {x:g[1]+x,y:g[2]+y};}
// Knocked off the jeep: thrown up and back, a somersault, a thud, then swept off with the page.
export function deathPath(b,floor){
 const u=b.deathTime,G=1150,V=-430,x0=(b.deathX??b.x)-92,y0=b.y-81,rest=floor-15,land=(-V+Math.sqrt(V*V+2*G*(rest-y0)))/G,air=Math.min(u,land),after=Math.max(0,u-land);
 const bounce=after<.22?-26*Math.sin(after/.22*PI):0;
 return {x:x0+95*air-after*414,y:u<land?y0+V*u+G*u*u/2:rest+bounce,spin:-(PI/2+2*PI)*(u<land?1-(1-u/land)**1.25:1),land,after,air};
}
export function drawBossDeath(c,b,skin,draw,floor){
 const u=b.deathTime,p=deathPath(b,floor),jx=(b.deathX??b.x)+640*u*u,swerve=Math.sin(u*13)*.05*Math.min(1,u*4);
 if(jx<1300){c.save();c.translate(jx-85,b.y+80);c.rotate(-Math.min(.16,u*.5)*Math.max(0,1-u*1.6)+swerve);c.translate(-(jx-85),-(b.y+80));drawJeep(c,b,jx,b.y+road(b.t+u),b.t+u*1.6,draw,1.8);c.restore();}
 const fade=clamp((1.58-u)/.2),flail=Math.sin(u*26)*(p.after?0:1),limp=smooth(p.after/.16);
 const s=skeleton({lean:lerp(-.35,.02,limp),crouch:0,head:lerp(-.3+flail*.2,-.05,limp),near:{x:lerp(26+flail*10,-14,limp),y:lerp(-128-flail*8,-66,limp)},far:{x:lerp(-20-flail*10,22,limp),y:lerp(-130+flail*10,-76,limp)},feet:[[lerp(30+flail*6,12,limp),lerp(-12,2,limp)],[lerp(-8-flail*8,-6,limp),lerp(-4,2,limp)]]});
 c.save();c.globalAlpha=fade;c.translate(p.x,p.y);c.scale(-1,1);c.rotate(p.spin);c.translate(0,62);
 const tie=figureTie(skin,s.neck,s.torso,s.skull);drawScarf(c,skin,tie,{scale:1.3,heading:.5});
 drawGroups(c,sheets.get(skin),[leg(s.legs[1]),arm(s.far),leg(s.legs[0]),[['torso',s.hip.x,s.hip.y,s.torso]],[['head',s.skull.x,s.skull.y,s.skull.a]],arm(s.near)],u<.1?.1:0);drawScarf(c,skin,tie,{scale:1.3,heading:.5,front:true});c.restore();
 // his weapon goes its own way
 const wx=(b.deathX??b.x)-130-70*u,wy=b.y-120-560*u+620*u*u;
 if(wy<floor+30){c.save();c.globalAlpha=fade;c.translate(wx,wy);if(b.kind==='boomerang'){if(!b.lost&&b.shotAge>boomerangFlight(b.pace))drawStick(c,skin,0,0,-u*16,60);}else{c.scale(-1,1);c.rotate(-u*13);drawGroups(c,sheets.get(skin),[[[b.kind==='smg'?'smg':'shotgun',0,0,0]]]);}c.restore();}
 if(p.after>0&&p.after<.4)for(let i=0;i<6;i++){const k=p.after/.4;puff(c,p.x+(i-2.5)*22*(1+k),floor-6-k*(10+14*hash(i)),5+9*k,(1-k)*.8);}
}
export function drawBossBoomerang(c,b,skin,floor){
 const path=age=>bossBoomerangAt(age,b.path);
 drawFlight(c,skin,b,{size:60,path,floor});
 // It leaves the page behind you: show which height it is coming back at.
 const t=b.age/b.path.pace,k=clamp((t-.80)/.12)*(1-clamp((t-1.62)/.08));
 if(k>0){const y=b.path.back,j=Math.sin(b.age*26)*3;c.save();c.globalAlpha=k;c.lineCap=c.lineJoin='round';for(const [w,col]of [[13,'#fffdf3'],[6.5,'#d5362f']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(const dx of [0,17]){c.moveTo(34+dx+j,y-13);c.lineTo(47+dx+j,y);c.lineTo(34+dx+j,y+13);}c.stroke();}c.restore();}
}
