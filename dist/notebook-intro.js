// Opening animation: a sketchbook on a desk is opened, its pages flip past as a
// flipbook of a run, and the last page becomes the main menu. Everything is a
// function of time, drawn on the game canvas with the game's own artwork.
export const INTRO_ART=Object.freeze({desk:'intro/desk.jpg',cover:'intro/cover.webp',coverBack:'intro/cover-back.webp',rings:'intro/rings.png'});
const SFX='assets/Sounds/Sfx/';
const FLIPS=['S_0055_PageFlipA.wav','S_0056_PageFlipB.wav','S_0057_PageFlipC.wav'];
// The page as it sits inside the menu's notebook border; it hinges on its top edge.
const PAGE={x:7,y:9,w:946,h:621},CX=480,CY=320,LENS=1500;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const outBack=(t,k=1.9)=>{t=clamp(t)-1;return 1+t*t*((k+1)*t+k);};
const outCubic=t=>1-Math.pow(1-clamp(t),3);
const hash=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v);};

// ---- Timeline -------------------------------------------------------------
const COVER={at:.10,dur:.62};
export const STORY_PAGES=31; // pages 0-30 carry the run; page 31 is blank and becomes the menu
// How long each page is seen: unhurried at first, then a real flipbook, with a
// breath on the mid-air shot (19) and the leap into the page (28-30).
const hold=k=>k<6?[.40,.27,.20,.155,.125,.105][k]:k===19?.21:k===30?.13:.086;
export const FLIP_TIMES=(()=>{const at=[];let t=COVER.at+COVER.dur-.06;for(let k=0;k<STORY_PAGES;k++){t+=hold(k);at.push(t);}return Object.freeze(at);})();
const flightOf=k=>k<3?.34:k===STORY_PAGES-1?.36:.215;
export const LANDED=FLIP_TIMES[STORY_PAGES-1]+.27;
const FIGURE=.10,SKETCH=.27,MAN=.35,SHOT=.55,BUTTONS=.72,STEP=.05;
const BUTTON_ORDER=['Play','Shop','Skins','Scores','Controls','Tutorial','Options'];
export const INTRO_SECONDS=LANDED+BUTTONS+STEP*BUTTON_ORDER.length+.30;
const pageAt=k=>k?FLIP_TIMES[k-1]:0; // the moment page k is first uncovered
export const INTRO_CUES=Object.freeze([
 [COVER.at-.03,'S_0054_NotebookOpen.wav',.95,1],
 ...FLIP_TIMES.map((t,k)=>[t-.02,FLIPS[k*2%3],k<5||k===STORY_PAGES-1?.8:.42,.92+.2*hash(k)+(k>5&&k<30?.1:0)]),
 [pageAt(5)+.02,'S_0002_GunFire.wav',.62,1],[pageAt(7)+.02,'S_0019_CrateDestroyed.wav',.75,1],
 [pageAt(9),'S_0016_Coin2.wav',.5,1],[pageAt(10)+.03,'S_0016_Coin2.wav',.5,1.06],[pageAt(12),'S_0016_Coin2.wav',.5,1.12],
 [pageAt(14),'S_0011_Jump.wav',.8,1],[pageAt(17),'S_0012_Jump2.wav',.8,1],[pageAt(19)+.03,'S_0002_GunFire.wav',.72,1],
 [pageAt(21),'S_0015_Explosion2.wav',.6,1.1],[pageAt(25),'S_0009_DryThump.wav',.4,1.2],[pageAt(27),'S_0011_Jump.wav',.85,.9],
 [LANDED+FIGURE-.02,'S_0058_PaperTear.wav',1,1],[LANDED+SKETCH+.09,'S_0059_InkStamp.wav',.8,.86],[LANDED+MAN+.09,'S_0059_InkStamp.wav',.9,.78],
 [LANDED+SHOT,'S_0002_GunFire.wav',1,.9],
 ...BUTTON_ORDER.map((_,i)=>[LANDED+BUTTONS+STEP*i+.05,'S_0059_InkStamp.wav',i?.3:.5,1.1+i*.06])
].sort((a,b)=>a[0]-b[0]).map(Object.freeze));
export const INTRO_SOUNDS=Object.freeze([...new Set(INTRO_CUES.map(c=>SFX+c[1]))]);

// ---- Flipbook drawings ----------------------------------------------------
const S=1.5,GROUND=492; // the run is drawn half again as large as in play
const frameNo=(prefix,n,count)=>prefix+String((n%count+count)%count+1).padStart(2,'0');
// Sketchman on page k: centre height, scale and clip.
export function heroPose(k){
 const run=k*3+4;
 if(k>=26){ // gathers, then leaps out of the run into the middle of the page
  const t=clamp((k-26)/4),lift=Math.sin(t*Math.PI*.62);
  return {x:mix(292,482,smooth(t)),y:mix(GROUND-64*S,206,lift/Math.sin(Math.PI*.62)),s:mix(S,3.1,t*t),name:k===26?'CHR_Jump_03':frameNo('CHR_Roll_',k*2,7),flash:false};
 }
 let height=0,name=k>=4&&k<=8?frameNo('CHR_RunNGun_',run,17):frameNo('CHR_Run_',run,17);
 if(k>=14&&k<25){
  // jump, somersault, shot at the top, then a glide down
  height=[86,142,164,206,240,252,244,212,166,112,54][k-14];
  name=k<16?['CHR_Jump_03','CHR_Jump_05'][k-14]:k===16?'CHR_Jump_08':k<19?frameNo('CHR_Roll_',(k-17)*3+1,7):k<22?'CHR_JumpNGun_01':frameNo('CHR_Glide_',k,2);
 }
 return {x:292+(k>=14&&k<25?Math.sin((k-14)/10*Math.PI)*36:0),y:GROUND-64*S-height,s:S,name,flash:k===5||k===19};
}
function drawStory(c,k,{sprite,skin}){
 // scenery drifts slower than the ground, as in a run
 const drift=k*15;for(let i=0;i<2;i++)sprite(c,'SCN_Hills_Tile_01',i*1024-drift+512,238,2);
 const scroll=k*47%1024;for(let i=0;i<3;i++)sprite(c,'SCN_Floor_01',i*1024-scroll+512,436,1);
 for(let i=0;i<3;i++)sprite(c,'SCN_FrontFloor_01',i*1024-scroll*1.02%1024+512,566,1);
 const shadow=(x,s,a=.5)=>sprite(c,'SCN_Shadow_01',x,GROUND+1,s,a);
 // crate, shot to pieces
 const crate=1130-88*(k-2);
 if(k>=2&&k<7){shadow(crate,1.3);sprite(c,'HAZ_Crate_01',crate,GROUND-72,1.35);}
 if(k>=7&&k<12){const u=k-7;if(u<3)burst(c,686-u*30,GROUND-78,[118,96,46][u],u+3);else scribbleSmoke(c,686-u*30,GROUND-96-u*6,34+u*3,u,.8-u*.12);
  for(let i=0;i<9;i++){const a=i*.7+.3,d=30+u*(26+18*hash(i)),x=686+Math.cos(a)*d-u*14,y=GROUND-78+Math.sin(a)*d*.8+u*u*7;c.save();c.translate(x,Math.min(y,GROUND+14));c.rotate(i+u*.6);plank(c,52-i%3*10,16,i%2?'#c9302c':'#e2564a');c.restore();}}
 // its coins sail into his hands
 for(let i=0;i<4;i++){const u=(k-7-i*.55)/4.2;if(u<0||u>=1)continue;sprite(c,frameNo('CON_Coin_',k+i,6),mix(690+i*26,300,u*u),mix(GROUND-90,GROUND-120,u)-Math.sin(u*Math.PI)*(90+i*16),1);}
 // spikes to clear
 const spikes=1130-90*(k-9);if(k>=9&&spikes>-140){shadow(spikes,1.6);sprite(c,'HAZ_FlatSpikes_01',spikes,GROUND-34,1.4);sprite(c,'HAZ_FlatSpikes_01',spikes+128,GROUND-34,1.4);}
 // jetpack enemy
 if(k>=15&&k<21)sprite(c,k>=18?frameNo('ENM_EnemyJet_Shot_',k-18,8):frameNo('ENM_EnemyJet_Idle_',k,9),[1040,930,846,800,782,776][k-15],186+Math.sin(k*1.4)*8,1.5);
 if(k>=21&&k<25){const u=k-21;for(let i=0;i<3;i++)if(u)scribbleSmoke(c,772-u*26+Math.cos(i*2.1)*(46+u*24),180-u*10+Math.sin(i*2.1)*(34+u*16),50+u*4,i+u*.3,1-u*.18);if(u<3)burst(c,772-u*26,186,[168,132,60][u],u+8);
  for(let i=0;i<7;i++){const a=i*.9+.2,d=60+u*58;c.save();c.translate(772-u*26+Math.cos(a)*d,186+Math.sin(a)*d*.85+u*u*8);c.rotate(i*2+u);plank(c,34,13,i%2?'#e98a1f':'#1b3f86');c.restore();}}
 const p=heroPose(k);
 if(k<26)shadow(p.x,1.5*clamp(1-(GROUND-64*S-p.y)/420,.4),.5);
 if(k>=26)streaks(c,p,k);
 sprite(c,skin(p.name),p.x,p.y,p.s);
 // muzzle star and tracer
 if(p.flash||k===6||k===20){const mx=p.x+66,my=k<10?GROUND-64*S-42:p.y-42,far=k===5?560:k===6?650:k===19?560:720;if(p.flash)burst(c,mx+20,my,44,k);
  c.save();c.lineCap='round';for(const [w,col]of[[13,'#fffdf0'],[7,'#13265c'],[2.5,'#9ed3ff']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(p.flash?mx+70:mx+230,my+(k>10?1:2));c.lineTo(far,my+(k>10?2:4));c.stroke();}c.restore();}
}
// Jagged ink burst: navy edge, orange and yellow spikes, white heart.
function burst(c,x,y,r,seed=0,alpha=1){
 if(r<2)return;c.save();c.globalAlpha*=alpha;c.translate(x,y);c.lineJoin='round';
 const spikes=(size,k)=>{c.beginPath();const n=11;for(let i=0;i<n*2;i++){const a=(i+(hash(i+seed*7)-.5)*.55)/n*Math.PI,q=size*(i%2?.46+.1*hash(i+seed+k):.72+.34*hash(i*3+seed+k));i?c.lineTo(Math.cos(a)*q,Math.sin(a)*q):c.moveTo(Math.cos(a)*q,Math.sin(a)*q);}c.closePath();};
 spikes(r,0);c.strokeStyle='#fffdf0';c.lineWidth=r*.09+7;c.stroke();c.strokeStyle='#14214f';c.lineWidth=r*.05+2.5;c.stroke();c.fillStyle='#e8641b';c.fill();
 spikes(r*.76,0);c.fillStyle='#ffc928';c.fill();spikes(r*.44,2);c.fillStyle='#fffbe6';c.fill();
 c.strokeStyle='rgba(20,33,79,.55)';c.lineWidth=1.6;for(let i=0;i<9;i++){const a=i*.7+hash(i+seed);c.beginPath();c.moveTo(Math.cos(a)*r*.5,Math.sin(a)*r*.5);c.lineTo(Math.cos(a)*r*.68,Math.sin(a)*r*.68);c.stroke();}
 c.restore();
}
// Scribbled smoke: overlapping pen loops, filled like the game's stickers.
function scribbleSmoke(c,x,y,r,seed,alpha=1){
 c.save();c.globalAlpha*=alpha;c.translate(x,y);const lobes=[...Array(6)].map((_,i)=>[Math.cos(i*1.05+seed)*r*.52,Math.sin(i*1.05+seed)*r*.42,r*(.44+.16*hash(i+seed))]);
 for(const [grow,col]of[[4,'#fffdf0'],[2,'#33457f'],[-.5,'#dfe5ee']]){c.fillStyle=col;c.beginPath();for(const [a,b,q]of[...lobes,[0,0,r*.6]]){c.moveTo(a+Math.max(0,q+grow),b);c.arc(a,b,Math.max(0,q+grow),0,Math.PI*2);}c.fill();}
 c.strokeStyle='rgba(51,69,127,.6)';c.lineWidth=1.8;for(const [a,b,q]of lobes){c.beginPath();c.arc(a,b,q*.6,seed+.3,seed+2.4);c.stroke();}c.restore();
}
function plank(c,w,h,color){c.beginPath();c.moveTo(-w/2,-h/2);c.lineTo(w/2,-h/3);c.lineTo(w*.42,h/2);c.lineTo(-w*.45,h/3);c.closePath();c.lineJoin='round';c.strokeStyle='#fffdf0';c.lineWidth=7;c.stroke();c.fillStyle=color;c.fill();c.strokeStyle='#13204d';c.lineWidth=2.4;c.stroke();}
function streaks(c,p,k){ // speed lines converging on the leap
 c.save();c.translate(p.x,p.y);c.strokeStyle='#23479c';c.lineCap='round';const n=26;
 for(let i=0;i<n;i++){const a=(i+hash(i+k*31)*.7)/n*Math.PI*2,r=p.s*52+40*hash(i*3+k),l=70+170*hash(i*7+k);c.globalAlpha=.25+.5*hash(i+k*5);c.lineWidth=1.5+3*hash(i*5+k);c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*(r+l),Math.sin(a)*(r+l));c.stroke();}
 c.restore();
}

// ---- Turning pages --------------------------------------------------------
// A sheet is a chain of short strips. The lifted edge leads on the way up and
// drags behind on the way down, which bends the paper.
export function sheetProfile(progress,bend=1.25,strips=34){
 const p=clamp(progress),turn=Math.PI*(p<.5?2*p*p*(1.5-p):1-2*(1-p)*(1-p)*(.5+p)),curl=bend*Math.sin(2*Math.PI*p)*(p<.5?1:.85),ds=1/strips,out=[{y:0,z:0,a:0}];
 let y=0,z=0;for(let i=0;i<strips;i++){const s=(i+.5)*ds,a=clamp(turn+curl*(s*1.5-.62),0,Math.PI);y+=Math.cos(a)*ds;z+=Math.sin(a)*ds;out.push({y,z,a});}
 return out;
}
function drawSheet(c,front,back,progress,{bend,shade=1,whole=false}={}){
 const pts=sheetProfile(progress,bend).map(q=>{const k=LENS/(LENS-q.z*PAGE.h);return {...q,k,sy:CY+(PAGE.y+q.y*PAGE.h-CY)*k,l:CX+(PAGE.x-CX)*k,r:CX+(PAGE.x+PAGE.w-CX)*k};}),n=pts.length-1;
 for(let from=0;from<n;){
  // one run of strips that all show the same side
  const facing=pts[from+1].sy>=pts[from].sy;let to=from+1;while(to<n&&(pts[to+1].sy>=pts[to].sy)===facing)to++;
  const im=facing?front:back,full=whole||!facing,sh=(full?im.height:PAGE.h)/n;
  c.save();c.beginPath();c.moveTo(pts[from].l,pts[from].sy);for(let i=from+1;i<=to;i++)c.lineTo(pts[i].l,pts[i].sy);for(let i=to;i>=from;i--)c.lineTo(pts[i].r,pts[i].sy);c.closePath();c.clip();
  for(let i=from+1;i<=to;i++){
   const p=pts[i-1],q=pts[i],d=Math.min(p.sy,q.sy)-.4,h=Math.abs(q.sy-p.sy)+.8,x=Math.min(p.l,q.l)-.5,w=Math.max(p.r,q.r)+.5-x,sy=(full?0:PAGE.y)+(i-1)*sh;
   if(facing)c.drawImage(im,full?0:PAGE.x,sy,full?im.width:PAGE.w,sh,x,d,w,h);
   else{c.save();c.translate(0,d+h);c.scale(1,-1);c.drawImage(im,0,sy,im.width,sh,x,0,w,h);c.restore();}
   // lamp above and to the left: a lifting face darkens, a falling back catches light
   const a=q.a,dark=(facing?.30*Math.pow(Math.sin(a),1.5):.05+.22*Math.pow(Math.sin(a),2))*shade,glint=facing&&a>.1&&a<.85?.26*Math.sin((a-.1)/.75*Math.PI)*shade:0;
   if(dark>.004){c.fillStyle=`rgba(20,16,44,${dark.toFixed(3)})`;c.fillRect(x,d+.4,w,h-.8);}
   if(glint>.004){c.fillStyle=`rgba(255,255,250,${glint.toFixed(3)})`;c.fillRect(x,d+.4,w,h-.8);}
  }
  c.restore();from=to;
 }
 const end=pts[n],y0=end.sy,k0=end.k;
 // the free edge of the paper
 const x=CX+(PAGE.x-CX)*k0,w=PAGE.w*k0;c.strokeStyle='rgba(30,34,70,.45)';c.lineWidth=1.2;c.beginPath();c.moveTo(x,y0);c.lineTo(x+w,y0);c.stroke();
 return {tip:y0,left:x,width:w};
}

export function createNotebookIntro({canvas,images,kit}){
 const ctx=canvas.getContext('2d');let progress=0,shownProgress=0,raf=0,started=0,startAt=null,lastCue=0,done=null,hint=null;
 const pages=new Map(),pool=[];let back=null,menu=null;
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 function pageBack(){if(back)return back;back=make(473,311);const c=back.getContext('2d');c.drawImage(kit.paper(),7,9,946,621,0,0,473,311);c.fillStyle='rgba(255,253,244,.55)';c.fillRect(0,0,473,311);return back;}
 // Only the few sheets in the air are kept, so phones never hold the whole book.
 function page(k){
  k=Math.min(k,STORY_PAGES);let c=pages.get(k);if(c)return c;
  if(pages.size>=6){const old=Math.min(...pages.keys());pool.push(pages.get(old));pages.delete(old);}
  c=pool.pop()||make(960,640);const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(kit.paper(),0,0,960,640);
  if(k<STORY_PAGES)drawStory(g,k,kit);
  // the gutter under the binding
  const s=g.createLinearGradient(0,9,0,46);s.addColorStop(0,'rgba(24,20,50,.22)');s.addColorStop(1,'rgba(24,20,50,0)');if(k<STORY_PAGES){g.fillStyle=s;g.fillRect(0,0,960,46);}
  pages.set(k,c);return c;
 }
 function camera(t){
  const push=t<0?0:smooth((t-.25)/(LANDED-.35)),idle=t<0?1:1-smooth(t/.5),press=t<0?0:Math.sin(clamp(t/.16)*Math.PI)*.012;
  return {push,z:mix(.655,1,push)-press,rot:mix(-.052,0,push)+Math.sin(Math.max(0,started)*.7)*.0025*idle,y:mix(-14,0,push)};
 }
 function boxShadow(alpha){ctx.save();ctx.shadowColor=`rgba(30,8,0,${alpha})`;ctx.shadowBlur=34*ctx.getTransform().a;ctx.shadowOffsetX=12;ctx.shadowOffsetY=18;ctx.fillStyle='#e9e6d8';ctx.fillRect(PAGE.x+4,PAGE.y+2,PAGE.w-8,PAGE.h);ctx.restore();}
 function render(t){
  const cam=camera(t),flips=FLIP_TIMES;ctx.save();
  // Sharp screens draw the 960x640 page at twice the size; fill whatever canvas we were given.
  const fill=canvas.width/960;ctx.setTransform(fill,0,0,fill,0,0);ctx.globalAlpha=1;
  // jolts: board landing, shots and the tear
  const land=t-LANDED;let shake=0;for(const [at,power,fade]of [[COVER.at+COVER.dur-.08,4,.16],[pageAt(21),5,.2],[LANDED+FIGURE,8,.24],[LANDED+SHOT,9,.22]]){const u=t-at;if(u>=0&&u<fade)shake+=power*(1-u/fade);}
  ctx.translate(480+Math.sin(t*97)*shake,320+cam.y+Math.cos(t*83)*shake*.7);ctx.rotate(cam.rot);ctx.scale(cam.z,cam.z);ctx.translate(-480,-320);
  ctx.drawImage(images.desk,-340,-240);
  const lift=t<0?0:clamp((t-COVER.at)/COVER.dur),open=lift>=1;
  boxShadow(.62);
  // the block of unread sheets under the top one
  const read=flips.filter(f=>t>=f).length,left=Math.round((STORY_PAGES-read)/5)+1;
  for(let i=left;i>0;i--){ctx.fillStyle=i%2?'#d9d5c4':'#f3f0e4';ctx.fillRect(PAGE.x+i*.7,PAGE.y,PAGE.w,PAGE.h+i*1.9);}
  // everything already turned lies above the binding
  if(open){const turned=flips.filter((f,k)=>t>=f+flightOf(k)).length;ctx.save();ctx.translate(0,PAGE.y);ctx.scale(1,-1);ctx.save();ctx.shadowColor='rgba(30,8,0,.55)';ctx.shadowBlur=26*cam.z;ctx.shadowOffsetX=10;ctx.shadowOffsetY=12;ctx.drawImage(images.coverBack,PAGE.x,0,PAGE.w,PAGE.h);ctx.restore();
   if(turned){const b=pageBack(),n=Math.min(5,Math.ceil(turned/5));for(let i=0;i<n;i++)ctx.drawImage(b,PAGE.x-i*.7+(hash(turned+i)-.5)*2,0,PAGE.w,PAGE.h-3+i*1.7);const s=ctx.createLinearGradient(0,0,0,90);s.addColorStop(0,'rgba(20,14,40,.32)');s.addColorStop(1,'rgba(20,14,40,0)');ctx.fillStyle=s;ctx.fillRect(PAGE.x,0,PAGE.w,90);}ctx.restore();}
  if(t>=0){
   ctx.drawImage(page(read),PAGE.x,PAGE.y,PAGE.w,PAGE.h,PAGE.x,PAGE.y,PAGE.w,PAGE.h);
   const flying=[];flips.forEach((f,k)=>{const p=(t-f)/flightOf(k);if(p>=0&&p<1)flying.push({k,p});});
   if(flying.length||!open){const p=open?flying.at(-1).p:lift,a=.30*Math.pow(1-p,.8);const s=ctx.createLinearGradient(0,PAGE.y,0,PAGE.y+PAGE.h);s.addColorStop(0,`rgba(16,12,40,${a})`);s.addColorStop(1,`rgba(16,12,40,${a*(p<.35?.75:.1)})`);ctx.fillStyle=s;ctx.fillRect(PAGE.x,PAGE.y,PAGE.w,PAGE.h);}
   for(const f of flying.filter(f=>f.p>=.5))drawSheet(ctx,page(f.k),pageBack(),f.p);
   for(const f of flying.filter(f=>f.p<.5).reverse())drawSheet(ctx,page(f.k),pageBack(),f.p);
  }
  // the board: stiff, with a visible thickness
  if(!open){const p=Math.max(lift,0);
   const e=drawSheet(ctx,images.cover,images.coverBack,p,{bend:.10,shade:p>.02?1:.0,whole:true});if(p>.02&&p<.98){ctx.fillStyle='#0a2a66';ctx.fillRect(e.left+12,e.tip-(p<.5?0:5),e.width-24,5);}}
  ctx.globalAlpha=1;
  if(cam.push<1){ctx.save();ctx.globalAlpha=1-smooth((cam.push-.9)/.1);ctx.drawImage(images.rings,0,-13);ctx.restore();}
  if(land>-.4){ctx.save();ctx.globalAlpha=smooth((cam.push-.9)/.1);kit.frameEdges(ctx);ctx.restore();}
  if(land>0)title(land);
  ctx.restore();
 }
 // ---- Title assembly on the last page -------------------------------------
 function buildMenu(){
  const {canvas:art,buttons,muzzle}=kit.menuArt(),poly=(points,skipBullet)=>{const c=make(960,640),g=c.getContext('2d');g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();g.drawImage(art,0,0);if(skipBullet){g.globalCompositeOperation='destination-out';g.beginPath();bullet.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}return c;};
  // Regions measured on the title art (menu-page coordinates).
  const X=v=>muzzle.ox+v*muzzle.sx,Y=v=>muzzle.oy+v*muzzle.sy,P=l=>l.map(([x,y])=>[X(x),Y(y)]);
  const bullet=P([[571,0],[760,0],[760,96],[655,106],[648,130],[571,130]]);
  const sketch=P([[40,104],[238,120],[264,150],[296,152],[298,130],[318,130],[322,152],[352,166],[354,212],[330,226],[160,290],[40,290]]),man=P([[553,140],[571,130],[648,130],[655,106],[800,84],[800,280],[553,280]]);
  menu={bullet:poly(bullet),sketch:poly(sketch),man:poly(man,true),figure:null,buttons:buttons.map(b=>({...b,x:X(b.rect[0]),y:Y(b.rect[1]),w:b.rect[2]*muzzle.sx,h:b.rect[3]*muzzle.sy})),muzzle:[X(573),Y(103)],heart:[X(432),Y(190)],art};
  // the figure and the torn paper are whatever the other three regions leave
  const f=make(960,640),g=f.getContext('2d');g.drawImage(art,0,0);g.globalCompositeOperation='destination-out';for(const p of [bullet,sketch,man]){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}g.fillRect(0,Y(306),960,640);menu.figure=f;
 }
 function title(t){
  if(!menu)buildMenu();const m=menu,[hx,hy]=m.heart;
  const part=(im,cx,cy,sx,sy=sx,rot=0,dx=0,dy=0,alpha=1)=>{ctx.save();ctx.globalAlpha=clamp(alpha);ctx.translate(cx+dx,cy+dy);ctx.rotate(rot);ctx.scale(sx,sy);ctx.translate(-cx,-cy);ctx.drawImage(im,0,0);ctx.restore();};
  // the page bulges and cracks before he comes through
  if(t<FIGURE+.05){const u=clamp(t/FIGURE);ctx.save();ctx.translate(hx,hy);const g=ctx.createRadialGradient(0,0,10,0,0,150);g.addColorStop(0,`rgba(255,255,255,${.5*u})`);g.addColorStop(.6,`rgba(40,40,90,${.16*u})`);g.addColorStop(1,'rgba(40,40,90,0)');ctx.fillStyle=g;ctx.fillRect(-150,-150,300,300);ctx.strokeStyle='#16224f';ctx.lineWidth=3;ctx.lineJoin='round';
   for(let i=0;i<6;i++){const a=i*1.05+.35;ctx.beginPath();ctx.moveTo(0,0);for(let j=1;j<=4;j++){const r=j*30*u;ctx.lineTo(Math.cos(a+(hash(i*9+j)-.5)*.5)*r,Math.sin(a+(hash(i*9+j)-.5)*.5)*r);}ctx.stroke();}ctx.restore();}
  if(t>=FIGURE){const u=(t-FIGURE)/.26;part(m.figure,hx,hy,mix(.22,1,outBack(u,2.4)),undefined,(1-outCubic(u))*-.16);}
  if(t>=SKETCH){const u=(t-SKETCH)/.2,e=outBack(u,1.7);part(m.sketch,215,215,1+.12*(1-outCubic(u)),1,0,(1-e)*-330,(1-e)*46,u*4);}
  if(t>=MAN){const u=(t-MAN)/.2,e=outBack(u,1.7);part(m.man,690,215,1+.12*(1-outCubic(u)),1,0,(1-e)*330,(1-e)*-46,u*4);}
  // scraps of page thrown out by the tear
  for(let i=0;i<18;i++){const u=t-FIGURE;if(u<0||u>1)break;const a=i/18*Math.PI*2+hash(i),v=260+330*hash(i+40),x=hx+Math.cos(a)*v*u,y=hy+Math.sin(a)*v*u*.8-120*u+620*u*u,s=(7+11*hash(i+9))*(1-smooth((u-.55)/.45));if(s<.4)continue;ctx.save();ctx.translate(x,y);ctx.rotate(hash(i+3)*6+u*(hash(i)-.5)*22);ctx.beginPath();ctx.moveTo(-s,-s*.5);ctx.lineTo(s*.8,-s*.7);ctx.lineTo(s*.4,s*.8);ctx.lineTo(-s*.6,s*.5);ctx.closePath();ctx.fillStyle=i%4?'#f7f4e6':'#c4262a';ctx.fill();ctx.strokeStyle='#1c2a5e';ctx.lineWidth=1.7;ctx.stroke();ctx.restore();}
  if(t>=SHOT){const u=(t-SHOT)/.16,[mx,my]=m.muzzle,e=outCubic(u);
   ctx.save();ctx.beginPath();ctx.arc(mx,my,14+250*e,0,Math.PI*2);ctx.clip();part(m.bullet,mx,my,mix(.35,1,outBack(u,1.4)));ctx.restore();
   if(u<1.4){ctx.save();ctx.globalAlpha=1-clamp((u-.8)/.6);burst(ctx,mx+14,my-5,mix(78,34,clamp(u/1.4)),Math.floor(u*3)+2);ctx.restore();}
   for(let i=0;i<3;i++){const v=(t-SHOT-.10-.05*i)/.5;if(v>0&&v<1)scribbleSmoke(ctx,mx+26+i*20+v*22,my-26-i*8-v*40,(20+18*v)*(1-v*.3),i,(1-v)*.85);}}
  BUTTON_ORDER.forEach((name,i)=>{const u=(t-BUTTONS-STEP*i)/.2;if(u<0)return;const b=m.buttons.find(b=>b.name===name);if(!b)return;const s=mix(1.5,1,outBack(u,2.2)),a=u*3;ctx.save();ctx.globalAlpha=clamp(a);ctx.translate(b.x+b.w/2,b.y+b.h/2);ctx.scale(s,s);ctx.drawImage(m.art,b.x,b.y,b.w,b.h,-b.w/2,-b.h/2,b.w,b.h);ctx.restore();});
  const u=(t-BUTTONS-.22)/.2;if(u>0)kit.splash(outBack(u,2.4));
 }
 // ---- Waiting on the desk ---------------------------------------------------
 function prompt(){
  shownProgress+=(progress-shownProgress)*.12;
  if(hint){const pulse=1+.045*Math.sin(started*4),w=Math.min(400,hint.width*1.62)*pulse,h=w*hint.height/hint.width;ctx.save();ctx.globalAlpha=smooth(hintAge*3);ctx.translate(480,584);ctx.rotate(-.012);ctx.drawImage(hint,-w/2,-h/2,w,h);ctx.restore();hintAge+=1/60;return;}
  // loading: a pencil line scribbled across a strip of paper
  ctx.save();ctx.translate(300,562);ctx.rotate(-.012);ctx.shadowColor='rgba(30,8,0,.5)';ctx.shadowBlur=10;ctx.shadowOffsetY=5;ctx.fillStyle='#f7f4e4';ctx.beginPath();ctx.moveTo(-6,2);ctx.lineTo(366,-3);ctx.lineTo(369,37);ctx.lineTo(-3,41);ctx.closePath();ctx.fill();ctx.shadowColor='transparent';ctx.strokeStyle='#13265c';ctx.lineWidth=3;ctx.stroke();
  ctx.lineCap=ctx.lineJoin='round';const end=8+344*clamp(shownProgress);for(const [w,col,o]of[[6,'#1670d6',0],[2.4,'#0c3f96',2]]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();for(let x=8,i=0;x<=end;x+=5.5,i++){const y=(i%2?31:8)+o+3*(hash(i+o)-.5);i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}ctx.restore();
 }
 let hintAge=0,previous=0,still=null,stripShown=-1,frames=0;
 // While the game loads, the desk is painted once and only the strip of paper under
 // the notebook is touched up, which leaves the phone free to get on with loading.
 const STRIP=[220,528,520,112];
 function waiting(){
  const k=canvas.width/960;
  if(!still||still.width!==canvas.width){started=0;render(-1);still=make(canvas.width,canvas.height);still.getContext('2d').drawImage(canvas,0,0);stripShown=-1;}
  if(!hint&&stripShown>=0&&progress-shownProgress<.004&&frames++%60)return;
  const whole=stripShown<0||frames%60===0,[x,y,w,h]=whole?[0,0,960,640]:STRIP;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.drawImage(still,x*k,y*k,w*k,h*k,x*k,y*k,w*k,h*k);
  ctx.setTransform(k,0,0,k,0,0);prompt();ctx.restore();stripShown=shownProgress;if(hint)frames++;
 }
 function tick(now){
  const dt=previous?Math.min(.05,(now-previous)/1000):0;previous=now;started+=dt;
  if(startAt===null)waiting();
  else{startAt+=dt;for(;lastCue<INTRO_CUES.length&&INTRO_CUES[lastCue][0]<=startAt;lastCue++){const [,file,volume,rate]=INTRO_CUES[lastCue];kit.sound(SFX+file,volume,rate);}
   if(startAt>=INTRO_SECONDS){finish();return;}render(Math.max(0,startAt));}
  raf=requestAnimationFrame(tick);
 }
 function finish(){if(!done)return;cancelAnimationFrame(raf);const end=done;done=null;pages.clear();pool.length=0;back=menu=null;end();}
 return {
  setProgress(v){progress=v;},
  wait(){raf=requestAnimationFrame(tick);},
  stop(){cancelAnimationFrame(raf);},
  ready(label){hint=label;progress=1;},
  // A short settle lets the screen finish turning before the cover lifts.
  play(settle=.4){return new Promise(resolve=>{done=resolve;startAt=-settle;previous=started=0;still=null;page(0);page(1);buildMenu();});},
  skip:finish,
  get playing(){return !!done;},
  renderAt:render // still frames, for checking the artwork
 };
}
export async function loadIntroArt(factory=()=>new Image()){
 return Object.fromEntries(await Promise.all(Object.entries(INTRO_ART).map(async([name,url])=>{const im=factory();await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(new Error('Missing intro art '+name));im.src=url+'?v=notebook-01';});return [name,im];})));
}
