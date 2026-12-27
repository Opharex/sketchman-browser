// Draws Boss Rush, Page Turner, Hot Potato, Ink Shortage and Doodle Storm over the ordinary run.
import {PERKS,PAGES,POTATO,INK as INKS,TURN,CURL_WARN} from './mode-rules.js?v=shot-01';
import {INK,RED,PALE,NOTE,CREAM,CORAL,GOLD,GREEN,BLUE,sticker,tape,words,ink,say,seeded} from './sketch-ui.js?v=sketch-02';
import {outlineOf,star} from './pencil-art.js?v=bones-01';
const TAU=Math.PI*2,FLOOR=492,PX=150,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=u=>{u=clamp(u);return u*u*(3-2*u);},hash=n=>{const s=Math.sin(n*127.1+9.7)*43758.5453;return s-Math.floor(s);};
const outBack=(u,k=1.9)=>{u=clamp(u)-1;return 1+u*u*((k+1)*u+k);};
const at=(c,x,y,a,k,paint)=>{c.save();c.translate(x,y);if(a)c.rotate(a);if(k!==1)c.scale(k,k);paint(c);c.restore();};
// Still pictures are inked once at double size, then only moved about.
const stills=new Map();
function still(key,w,h,paint){let k=stills.get(key);if(!k){if(stills.size>90)stills.delete(stills.keys().next().value);k=document.createElement('canvas');k.width=(w+32)*2;k.height=(h+32)*2;const g=k.getContext('2d');g.scale(2,2);g.translate(16+w/2,16+h/2);paint(g,w,h);stills.set(key,k);}return k;}
function put(c,k,x,y,{a=0,s=1,sx=1,alpha=1}={}){c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(s*sx,s);c.globalAlpha*=alpha;c.drawImage(k,-k.width/4,-k.height/4,k.width/2,k.height/2);c.restore();}
const icons=new Map();
function weaponIcon(letter){let im=icons.get(letter);if(!im){im=new Image();im.src=`shop-art/STR_ICO_Weapon${letter}_01.png`;icons.set(letter,im);}return im;}
export const iconLetter=w=>w.icon.match(/Weapon([A-Z])/)[1];
export function loadModeArt(weapons){for(const w of weapons)weaponIcon(iconLetter(w));}
// Drawn ahead of time so the first card or banner never costs a frame.
export function warmModeArt(rule,weapons){
 const c=document.createElement('canvas').getContext('2d'),jobs=[];
 if(rule==='bossRush')for(const id of Object.keys(PERKS))jobs.push(()=>{perkCard(id,false);perkCard(id,true);perkIcon(id);});
 if(rule==='pages')for(const [id,p]of Object.entries(PAGES))jobs.push(()=>{drawBanner(c,p.name,p.line,1);tab('page'+id,'',230);});
 if(rule==='potato'){loadModeArt(weapons);for(const w of weapons)jobs.push(()=>drawBanner(c,w.name.toUpperCase()+'!','',1));}
 if(rule==='doodle')jobs.push(bigPencil,()=>still('early'+false,250,70,g=>words(g,'X2 COINS!',0,0,52)));if(rule==='ink')jobs.push(inkBottle);
 const next=()=>{const job=jobs.shift();if(!job)return;job();setTimeout(next,30);};setTimeout(next,120);
}
// ---- Shared pieces ----
// Lettering slams on to the page, sits, and is whisked away.
export function drawBanner(c,text,line,t,{y=205,hold=1.7,color='#1b34aa'}={}){
 if(t<0||t>hold+.35)return;const u=clamp(t/.2),k=u<1?lerp(2.1,.94,u*u):1+.05*Math.exp(-(t-.2)*9)*Math.cos((t-.2)*34),out=clamp((t-hold)/.35),x=480-out*out*900;
 const pic=still('banner'+text+line,620,120,(g)=>{words(g,text,0,line?-16:0,92,600);if(line){g.save();g.rotate(-.01);say(g,line,0,40,25,{halo:true,max:600});g.restore();}});
 if(t>.17&&t<.75){const v=(t-.17)/.58;c.save();c.globalAlpha=(1-v)*.9;c.strokeStyle=color;c.lineCap='round';for(let i=0;i<18;i++){const a=i/18*TAU+hash(i)*.2,r0=110+150*(1-(1-v)**2),l=20+26*hash(i+5);c.lineWidth=(1-v)*6*hash(i+3)+1;c.beginPath();c.moveTo(480+Math.cos(a)*r0*1.7,y+Math.sin(a)*r0*.55);c.lineTo(480+Math.cos(a)*(r0+l)*1.7,y+Math.sin(a)*(r0+l)*.55);c.stroke();}c.restore();}
 put(c,pic,x,y,{s:k,a:-.02+.03*(1-u),alpha:clamp(t/.08)*(1-out*.4)});
}
function tab(key,text,w=230){return still('tab'+key+text,w,46,(g)=>{sticker(g,-w/2,-23,w,46,{...CREAM,seed:61,r:12,rim:4});if(text)words(g,text,0,1,42,w-18);});}
const HUD={x:545,y:42};
function drop(c,x,y,r,a=0,color='#1b34aa'){c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,-r*1.7);c.bezierCurveTo(r*.5,-r*.8,r,-r*.35,r,r*.15);c.arc(0,r*.15,r,0,Math.PI);c.bezierCurveTo(-r,-r*.35,-r*.5,-r*.8,0,-r*1.7);c.closePath();c.strokeStyle='#fffdf3';c.lineWidth=r*.55+2;c.lineJoin='round';c.stroke();c.fillStyle=color;c.fill();c.strokeStyle='#0c1a55';c.lineWidth=Math.max(1.2,r*.16);c.stroke();c.fillStyle='#ffffffc8';c.beginPath();c.ellipse(-r*.38,r*.05,r*.17,r*.34,.35,0,TAU);c.fill();c.restore();}

// ---- Boss Rush ----
const PERK_ICONS={
 patch(g){at(g,0,0,-.6,1,()=>{ink(g,[[-38,-14],[38,-14],[43,0],[38,14],[-38,14],[-43,0]],4,INK,true,'#f2b98a');ink(g,[[-13,-13],[13,-13],[13,13],[-13,13]],3,INK,true,'#ffe2c4');for(const [x,y]of [[-27,-5],[-27,6],[27,-5],[27,6],[-4,-4],[5,-4],[-4,5],[5,5]]){g.fillStyle=INK;g.beginPath();g.arc(x,y,2,0,TAU);g.fill();}});},
 sharp(g){at(g,0,0,.75,1,()=>{ink(g,[[0,42],[-19,0],[-12,-32],[12,-32],[19,0]],4,INK,true,'#ffc62e');ink(g,[[0,42],[0,6]],3);g.fillStyle='#fff';g.beginPath();g.arc(0,2,5,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke();ink(g,[[-12,-32],[-9,-43],[9,-43],[12,-32]],4,INK,true,RED);});drop(g,-28,30,8,0);},
 armor(g){ink(g,[[-31,-34],[0,-41],[31,-34],[29,10],[0,40],[-29,10]],5,INK,true,'#cf9a5c');for(let i=-2;i<=2;i++)ink(g,[[i*11,-32+Math.abs(i)*3],[i*11,20-Math.abs(i)*8]],2,'#8f5f2c');at(g,0,-4,-.1,1,()=>tape(g,0,0,66,17,0,4));},
 bubble(g){g.save();g.beginPath();g.arc(0,0,37,0,TAU);g.fillStyle='#8fdcff99';g.fill();g.strokeStyle=INK;g.lineWidth=4;g.stroke();g.lineCap='round';g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.arc(0,0,26,-2.7,-1.8);g.stroke();g.beginPath();g.arc(0,0,26,-1.45,-1.3);g.stroke();g.restore();man(g,0,2,.62);},
 slow(g){ink(g,[[-36,26],[38,26],[42,8],[34,10]],4,INK,true,'#ffd79a');g.save();g.beginPath();g.arc(-4,0,26,0,TAU);g.fillStyle='#c98bd9';g.fill();g.strokeStyle=INK;g.lineWidth=4;g.stroke();g.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU*1.7,r=21-i*.46;g.lineTo(-4+Math.cos(a)*r,Math.sin(a)*r);}g.lineWidth=3;g.stroke();g.restore();ink(g,[[35,10],[31,-12]],3);ink(g,[[40,9],[45,-10]],3);for(const [x,y]of [[31,-14],[45,-12]]){g.fillStyle=INK;g.beginPath();g.arc(x,y,4,0,TAU);g.fill();}},
 dent(g){ink(g,[[-28,-38],[10,-38],[30,-18],[30,38],[-28,38]],4,INK,true,'#fffdf3');ink(g,[[10,-38],[8,-15],[30,-18]],4,INK,true,'#9fc4dc');man(g,-1,12,.55);ink(g,[[-22,-4],[20,32]],5,RED);ink(g,[[20,-4],[-22,32]],5,RED);},
 double(g){for(const [x,y]of [[-12,7],[13,-7]]){g.save();g.beginPath();g.arc(x,y,25,0,TAU);g.fillStyle='#ffd02e';g.fill();g.strokeStyle=INK;g.lineWidth=4;g.stroke();g.beginPath();g.arc(x,y,17,0,TAU);g.strokeStyle='#c98a00';g.lineWidth=3;g.stroke();g.restore();}words(g,'X2',14,-7,28);},
 life(g){g.save();g.lineJoin='round';g.beginPath();g.moveTo(0,36);g.bezierCurveTo(-52,2,-36,-40,-14,-34);g.quadraticCurveTo(-3,-31,0,-19);g.quadraticCurveTo(3,-31,14,-34);g.bezierCurveTo(36,-40,52,2,0,36);g.closePath();g.fillStyle='#e8584c';g.fill();g.strokeStyle=INK;g.lineWidth=4.5;g.stroke();g.restore();man(g,0,-1,.55,'#fff');}
};
function man(g,x,y,k,color=INK){at(g,x,y,0,k,()=>{g.save();g.beginPath();g.arc(0,-24,12,0,TAU);g.fillStyle='#fff';g.fill();g.strokeStyle=color;g.lineWidth=5;g.stroke();g.restore();ink(g,[[0,-12],[0,12]],6,color);ink(g,[[-17,-8],[0,-3],[17,-10]],5,color);ink(g,[[-14,32],[0,12],[15,31]],6,color);});}
const CARD={w:286,h:126};
const perkIcon=id=>still('perk'+id,96,96,g=>PERK_ICONS[id](g));
const perkCard=(id,on)=>still('card'+id+on,CARD.w,CARD.h,(g,w,h)=>{const p=PERKS[id];sticker(g,-w/2,-h/2,w,h,{...(on?NOTE:PALE),seed:71+id.length*3,r:16,rim:on?8:5});tape(g,-w/2+34,-h/2+3,70,20,-.16,3);at(g,-w/2+58,4,0,.92,PERK_ICONS[id]);const size=p.name.length>12?25:31;words(g,p.name.toUpperCase(),46,-22,size,w-118);say(g,p.line,46,24,p.line.length>21?17:20,{max:w-116});});
function stampPic(n){return still('round'+n,230,150,(g)=>{g.save();g.rotate(-.07);g.strokeStyle=RED;g.lineWidth=7;g.globalAlpha=.93;const rnd=seeded(n*7+3);for(const [w,h,l]of [[104,58,7],[94,49,3]]){g.lineWidth=l;g.beginPath();for(let i=0;i<=44;i++){const a=i/44*TAU,q=1+(rnd()-.5)*.016,sq=Math.pow(Math.abs(Math.cos(a)),.5)*Math.sign(Math.cos(a)),cq=Math.pow(Math.abs(Math.sin(a)),.5)*Math.sign(Math.sin(a));g.lineTo(sq*w*q,cq*h*q);}g.closePath();g.stroke();}words(g,'ROUND',0,-20,40);words(g,String(n),0,24,62);
 // worn rubber: flecks missing from the ink
 g.globalCompositeOperation='destination-out';for(let i=0;i<110;i++){g.globalAlpha=.25+.6*rnd();g.beginPath();g.arc((rnd()-.5)*216,(rnd()-.5)*126,.5+1.5*rnd(),0,TAU);g.fill();}g.restore();});}
function drawRush(c,w,r){
 const t=r.t-r.stampAt;if(t<1.75){const u=clamp(t/.13),k=u<1?lerp(3.2,1,u*u):1+.06*Math.exp(-(t-.13)*14)*Math.cos((t-.13)*50),out=smooth((t-1.4)/.35);put(c,stampPic(r.round),480,210,{s:k,alpha:clamp(t/.06)*(1-out),a:-.05});if(t>.12&&t<.5){const v=(t-.12)/.38;c.save();c.globalAlpha=1-v;for(let i=0;i<14;i++){const a=hash(i+2)*TAU,d=120+120*v*hash(i+9);c.fillStyle=RED;c.beginPath();c.arc(480+Math.cos(a)*d*1.1,210+Math.sin(a)*d*.7,(1-v)*6*hash(i)+1,0,TAU);c.fill();}c.restore();}}
 const q=r.cards;if(!q)return;
 const reading=!q.off;
 q.list.forEach((l,i)=>{
  const on=l===q.near,bob=Math.sin(r.t*3+i*2)*4;l.k=lerp(l.k??1,on?1.09:.93,.25);
  if(!q.chosen){const x=q.x+i*9,y=l.y+bob*(reading?1:0);if(on&&reading){c.save();c.globalAlpha=.55+.3*Math.sin(r.t*9);c.strokeStyle='#ffb300';c.lineWidth=5;c.setLineDash([16,13]);c.lineDashOffset=-r.t*60;c.lineCap='round';c.beginPath();c.moveTo(PX+48,w.y-64);c.quadraticCurveTo((PX+x)/2-40,(w.y-64+l.y)/2,x-CARD.w/2-16,y);c.stroke();c.restore();}put(c,perkCard(l.id,on),x,y,{s:l.k,a:(on?Math.sin(r.t*7)*.016:.02*(i-1))});return;}
  const u=(q.t-q.at)/.7;
  if(l===q.chosen){const v=smooth(u*1.7);put(c,perkCard(l.id,true),lerp(PX+30,PX,v),lerp(l.y,w.y-70,v),{s:lerp(1.09,.05,v),a:v*2.2,alpha:1-clamp(v*1.2-.4)});if(u>.4)rays(c,PX,w.y-70,(u-.4)/.6,'#ffb300');}
  else{ // the two left behind are torn in half and dropped
   const pic=perkCard(l.id,false),fall=u*u*420,W=pic.width/4,H=pic.height/4;for(const s of [-1,1]){c.save();c.globalAlpha=1-u;c.translate(PX+40+s*(14+u*60),l.y+fall-26*Math.sin(u*3));c.rotate(s*u*.9);c.beginPath();c.moveTo(s*W*1.1,-H*1.1);c.lineTo(0,-H*1.1);for(let k=1;k<=8;k++)c.lineTo((k%2?9:-7)*1,-H*1.1+k*H*2.2/8);c.lineTo(s*W*1.1,H*1.1);c.closePath();c.clip();c.scale(.93,.93);c.drawImage(pic,-W,-H,W*2,H*2);c.restore();}}
 });
 if(reading&&q.t>.35)put(c,still('pick',300,44,g=>say(g,'Jump to line up with one!',0,0,24,{halo:true})),PX+150,338,{alpha:.95});
}
function rays(c,x,y,u,color){if(u<=0||u>=1)return;c.save();c.globalAlpha=1-u;c.strokeStyle=color;c.lineCap='round';for(let i=0;i<14;i++){const a=i/14*TAU+.2,r0=30+60*u;c.lineWidth=5*(1-u)+1;c.beginPath();c.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);c.lineTo(x+Math.cos(a)*(r0+24),y+Math.sin(a)*(r0+24));c.stroke();}c.restore();}
function rushHud(c,w,r){
 const list=Object.entries(r.owned);put(c,tab('round','ROUND '+r.round,170),HUD.x-95,HUD.y);
 list.forEach(([id,n],i)=>{const x=HUD.x+22+i*38;put(c,perkIcon(id),x,HUD.y,{s:.38});if(n>1)say(c,'x'+n,x+11,HUD.y+17,15,{halo:true});});
}

// ---- Page Turner ----
const TINT={floaty:['#39318f',.17],barrels:['#a5662a',.15],fast:['#e0442c',.09],brawl:['#c4182c',.10],golden:['#ffbf1f',.27],boss:['#7a1020',.07]};
const PAGE_ICON={
 plain(g){man(g,0,4,1);},
 floaty(g){g.save();g.beginPath();g.arc(0,2,25,0,TAU);g.fillStyle='#b9b3ff';g.fill();g.strokeStyle=INK;g.lineWidth=4;g.stroke();g.beginPath();g.ellipse(0,4,43,11,-.3,0,TAU);g.stroke();g.restore();},
 barrels(g){ink(g,[[-25,-36],[25,-36],[33,0],[25,36],[-25,36],[-33,0]],4,INK,true,'#d5463a');ink(g,[[-31,-13],[31,-13]],4);ink(g,[[-31,14],[31,14]],4);},
 fast(g){for(const x of [-24,8])ink(g,[[x-12,-28],[x+20,0],[x-12,28]],5,INK,true,'#ff8a3c');},
 dark(g){at(g,0,0,-.5,1,()=>{ink(g,[[-40,-9],[4,-9],[18,-19],[18,19],[4,9],[-40,9]],4,INK,true,'#8a93a8');ink(g,[[26,-20],[46,-30]],4,'#f0a800');ink(g,[[28,0],[50,0]],4,'#f0a800');ink(g,[[26,20],[46,30]],4,'#f0a800');});},
 brawl(g){man(g,-17,2,.9,RED);man(g,19,2,.9,INK);star(g,1,-8,15,7,1,'#ffd02e',INK,2);},
 golden(g){PERK_ICONS.double(g);},
 boss(g){g.save();g.beginPath();g.arc(0,-6,27,0,TAU);g.fillStyle='#fffdf3';g.fill();g.strokeStyle=INK;g.lineWidth=5;g.stroke();g.restore();ink(g,[[-13,14],[-13,30],[13,30],[13,14]],4,INK,true,'#fffdf3');for(const s of [-1,1]){g.fillStyle=RED;g.beginPath();g.ellipse(s*11,-7,7,9,s*.3,0,TAU);g.fill();ink(g,[[s*21,-22],[s*4,-15]],4);}ink(g,[[0,18],[0,29]],3);}
};
function tintPage(c,page,x=0,y=0,w=960,h=640){const q=TINT[page];if(!q)return;c.save();c.globalCompositeOperation='multiply';c.globalAlpha=q[1];c.fillStyle=q[0];c.fillRect(x,y,w,h);c.restore();}
// Margin doodles that belong to the page, behind everything that moves.
export function drawPageBack(c,w){
 const r=w.rules,p=r.page,s=w.backgroundScroll;tintPage(c,p);c.save();
 if(p==='floaty'){
  for(let i=0;i<26;i++){const x=((hash(i)*1100-s*(.12+.2*hash(i+40)))%1100+1100)%1100-70,y=50+300*hash(i+80),tw=.45+.4*Math.sin(r.t*2+i*2.1);c.globalAlpha=tw;star(c,x,y,4+7*hash(i+7),i%3?4:5,i,'#fff6c2','#4a3fb0',1.6);}
  c.globalAlpha=.8;for(const [i,x0,y0,k]of [[0,300,130,1.25],[1,820,95,.75]]){const x=((x0-s*.16*(1+i*.4))%1160+1160)%1160-100;at(c,x,y0+Math.sin(r.t*.8+i)*7,0,k,PAGE_ICON.floaty);}
 }else if(p==='golden'){for(let i=0;i<22;i++){const u=(r.t*.55+hash(i))%1,x=hash(i+30)*960,y=hash(i+60)*430+30;c.globalAlpha=Math.sin(u*Math.PI)*.9;star(c,x,y,3+9*Math.sin(u*Math.PI),4,i*.3,'#fff7c4','#d08a00',1.5);}}
 else if(p==='brawl'){for(let i=0;i<7;i++){const x=((i*210-s*.55)%1470+1470)%1470-160;c.globalAlpha=.20;c.fillStyle='#b3122a';c.beginPath();for(let k=0;k<=18;k++){const a=k/18*TAU,q=(30+32*hash(i*20+k%18))*(.7+.5*hash(i));c.lineTo(x+Math.cos(a)*q,170+130*hash(i+4)+Math.sin(a)*q);}c.fill();}}
 else if(p==='barrels'){c.globalAlpha=.16;c.strokeStyle='#6d3b10';c.lineWidth=3;for(let i=0;i<9;i++){const x=((i*170-s*.4)%1530+1530)%1530-140,y=90+230*hash(i+3);c.beginPath();for(let k=0;k<3;k++){c.moveTo(x+26+k*13,y);c.ellipse(x,y,26+k*13,(26+k*13)*.55,0,0,TAU);}c.stroke();}}
 else if(p==='fast'){c.globalAlpha=.16;c.fillStyle='#d5362f';for(let i=0;i<4;i++){const x=((i*300-w.t*1500)%1200+1200)%1200-140;c.beginPath();c.moveTo(x+60,150);c.lineTo(x,235);c.lineTo(x+60,320);c.lineTo(x+100,320);c.lineTo(x+40,235);c.lineTo(x+100,150);c.closePath();c.fill();}}
 c.restore();
}
let shade=null,glowPic=null,beamPic=null;
function glow(){if(!glowPic){glowPic=document.createElement('canvas');glowPic.width=glowPic.height=192;const g=glowPic.getContext('2d'),G=g.createRadialGradient(96,96,24,96,96,96);G.addColorStop(0,'#000');G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.fillRect(0,0,192,192);}return glowPic;}
function beam(){if(!beamPic){beamPic=document.createElement('canvas');beamPic.width=405;beamPic.height=380;const g=beamPic.getContext('2d');g.scale(.5,.5);for(let i=0;i<22;i++){const v=i/21,spread=lerp(.44,.12,v),far=lerp(560,790,v),a=.095,G=g.createLinearGradient(0,0,far,0);G.addColorStop(0,`rgba(0,0,0,${a})`);G.addColorStop(.55,`rgba(0,0,0,${a})`);G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.beginPath();g.moveTo(4,366);g.lineTo(far,366-far*spread);g.lineTo(far,400+far*spread);g.lineTo(4,400);g.closePath();g.fill();}}return beamPic;}
function lamp(){if(!shade){shade=document.createElement('canvas');shade.width=480;shade.height=320;}return shade;}
const EYES=new Set(['hazard','enemy']);
export function drawPageFront(c,w){
 const r=w.rules,p=r.page;c.save();
 if(p==='fast'){c.lineCap='round';for(let i=0;i<20;i++){const u=(w.t*(1.7+hash(i))+hash(i+9))%1,x=1100-u*1500,y=30+hash(i+Math.floor(w.t*(1.7+hash(i))+hash(i+9))*7)*440;c.globalAlpha=.5*Math.sin(u*Math.PI);c.strokeStyle=i%3?'#fffef8':'#5a83a8';c.lineWidth=2+3*hash(i+2);c.beginPath();c.moveTo(x,y);c.lineTo(x+150+170*hash(i+4),y);c.stroke();}}
 if(p==='dark'){
  const k=smooth((r.t-r.shown-.25)/.6)*(r.turn>0&&r.page!=='dark'?0:1)*smooth(r.left/.12+.4),s=lamp(),g=s.getContext('2d'),flick=1-.05*hash(Math.floor(w.t*24))-(hash(Math.floor(w.t*3))>.93?.10:0);
  g.setTransform(.5,0,0,.5,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,960,640);g.fillStyle='#070b22';g.globalAlpha=.94;g.fillRect(0,0,960,640);g.globalAlpha=1;g.globalCompositeOperation='destination-out';
  const pool=(x,y,q,a)=>{g.globalAlpha=Math.min(1,a);g.drawImage(glow(),x-q,y-q,q*2,q*2);g.globalAlpha=1;},y=w.y-78;
  pool(PX,y+6,205,1);
  // the beam: soft fans, one inside the other
  g.globalAlpha=flick;g.drawImage(beam(),PX,y-380,810,760);g.globalAlpha=1;
  // anything he fires, and coins, give a little light of their own
  if(w.poseTimer>0)pool(PX+60,y,150+500*w.poseTimer,.75);for(const b of w.bullets)pool(b.x,b.y,95,.8);for(const e of w.entities)if(e.type==='coin')pool(e.x,e.y-13,34,.75);else if(!EYES.has(e.type))pool(e.x,e.y-48,110,.9);for(const q of w.particles.slice(0,24))if(q.life>.2)pool(q.x,q.y,46,.35);
  c.globalAlpha=k;c.drawImage(s,0,0,960,640);
  // whatever is still out in the dark gives itself away
  for(const e of w.entities){if(!EYES.has(e.type)||e.x<620||e.x>980||e.dying)continue;const a=k*smooth((e.x-620)/110)*(hash(Math.floor(w.t*2.2+e.x*.0001)+e.id)>.12?1:.15),ey=e.y-e.h*.62;for(const d of [-9,9]){c.globalAlpha=a*.35;c.fillStyle='#ff5a3c';c.beginPath();c.arc(e.x+d,ey,11,0,TAU);c.fill();c.globalAlpha=a;c.fillStyle='#ffe9a8';c.beginPath();c.ellipse(e.x+d,ey,5.6,6.6,0,0,TAU);c.fill();c.fillStyle='#8a1010';c.beginPath();c.arc(e.x+d-2,ey+.6,2.5,0,TAU);c.fill();}}
 }
 c.restore();
}
// A sheet folded along a line: everything past it is the turned-up back of the paper.
function flap(c,pts,fold,edge,depth,ghost){
 c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.save();c.translate(-7,6);c.lineJoin='round';c.strokeStyle='#141e3c';c.globalAlpha=.055;for(const w of [6,14,24,36,50]){c.lineWidth=w;c.stroke();}c.restore();c.fillStyle='#f1efdf';c.fill();
 c.clip();ghost?.(c);
 const G=c.createLinearGradient(fold[0],fold[1],edge[0],edge[1]),d=clamp(depth);G.addColorStop(0,'rgba(60,70,105,.62)');G.addColorStop(.10*d,'rgba(120,130,150,.30)');G.addColorStop(.26*d,'rgba(255,255,255,.75)');G.addColorStop(.5*d,'rgba(255,255,255,.12)');G.addColorStop(1,'rgba(90,100,130,.26)');c.fillStyle=G;c.fillRect(-1200,-400,3400,1500);c.restore();
}
// The page turning over, right to left. snap is the page as it was.
export function drawTurn(c,snap,left){
 const u=1-left/TURN,e=u<.5?2*u*u:1-2*(1-u)**2,fx=lerp(1130,-330,e),tilt=.30*Math.cos(u*Math.PI*.9)+.04,H=640,n=[Math.cos(tilt),Math.sin(tilt)],P=[fx,H*.5];
 const along=y=>fx+(H*.5-y)*Math.tan(tilt);
 // the old sheet still lying flat
 c.save();c.beginPath();c.moveTo(-10,-10);c.lineTo(along(-10),-10);c.lineTo(along(H+10),H+10);c.lineTo(-10,H+10);c.closePath();c.clip();c.drawImage(snap,0,0,960,640);c.restore();
 // shadow on the new page beside the fold
 c.save();c.transform(1,0,-Math.tan(tilt),1,Math.tan(tilt)*H*.5,0);const S=c.createLinearGradient(fx,0,fx+150,0);S.addColorStop(0,'rgba(18,26,52,.50)');S.addColorStop(1,'rgba(18,26,52,0)');c.fillStyle=S;c.fillRect(fx,-20,150,H+40);c.restore();
 const mirror=([x,y])=>{const d=(x-P[0])*n[0]+(y-P[1])*n[1];return [x-2*d*n[0],y-2*d*n[1]];};
 // The part of the sheet past the fold, reflected across it.
 const page=[[968,-6],[968,H+6],[-8,H+6],[-8,-6]],side=([x,y])=>(x-P[0])*n[0]+(y-P[1])*n[1],cut=[];
 page.forEach((q,i)=>{const o=page[(i+1)%4],a=side(q),b=side(o);if(a>=0)cut.push(q);if(a*b<0){const k=a/(a-b);cut.push([lerp(q[0],o[0],k),lerp(q[1],o[1],k)]);}});
 const far=Math.max(0,...cut.map(side)),width=far;
 if(width>4&&cut.length>2)flap(c,cut.map(mirror),P,[P[0]-n[0]*far,P[1]-n[1]*far],1,g=>{g.save();g.globalAlpha=.13;g.transform(1-2*n[0]*n[0],-2*n[0]*n[1],-2*n[0]*n[1],1-2*n[1]*n[1],2*n[0]*(P[0]*n[0]+P[1]*n[1]),2*n[1]*(P[0]*n[0]+P[1]*n[1]));g.drawImage(snap,0,0,960,640);g.restore();});
}
// The bottom corner lifts and shows what is on the next page.
function drawCurl(c,r,t){
 if(!r.curl)return;const k=smooth(r.curl)*(1+.05*Math.sin(t*9)*r.curl),s=30+k*300,X=946,Y=622,A=[X-s,Y],B=[X,Y-s*.9];
 c.save();c.beginPath();c.moveTo(...A);c.lineTo(X,Y);c.lineTo(...B);c.closePath();c.clip();c.fillStyle='#e7ebe0';c.fillRect(X-s,Y-s,s,s);const q=TINT[r.next];if(q){c.globalAlpha=Math.min(.6,q[1]*2.6);c.fillStyle=q[0];c.fillRect(X-s,Y-s,s,s);c.globalAlpha=1;}if(r.next==='dark'){c.fillStyle='#101638';c.fillRect(X-s,Y-s,s,s);}
 c.strokeStyle='#7fa9bd55';c.lineWidth=1;for(let i=0;i<s;i+=18){c.beginPath();c.moveTo(X-i,Y);c.lineTo(X-i,Y-s);c.moveTo(X-s,Y-i);c.lineTo(X,Y-i);c.stroke();}
 const G=c.createLinearGradient((A[0]+B[0])/2,(A[1]+B[1])/2,X-s*.12,Y-s*.12);G.addColorStop(0,'rgba(18,26,52,.55)');G.addColorStop(.6,'rgba(18,26,52,.05)');G.addColorStop(1,'rgba(18,26,52,0)');c.fillStyle=G;c.fillRect(X-s,Y-s,s,s);c.restore();
 const dx=B[0]-A[0],dy=B[1]-A[1],l=dx*dx+dy*dy,m=((X-A[0])*dx+(Y-A[1])*dy)/l,F=[A[0]+dx*m,A[1]+dy*m],C=[2*F[0]-X,2*F[1]-Y];
 flap(c,[A,[lerp(A[0],C[0],.55)-s*.035,lerp(A[1],C[1],.55)+s*.01],C,[lerp(B[0],C[0],.55)+s*.01,lerp(B[1],C[1],.55)-s*.035],B],F,C,1);
 // what is coming, on a note stuck to the turned corner
 if(r.curl>.35)put(c,still('peek'+r.next,92,92,g=>{sticker(g,-44,-44,88,88,{...(r.next==='boss'?CORAL:r.next==='golden'?GOLD:NOTE),seed:81,r:8,rim:4});at(g,0,0,0,.78,PAGE_ICON[r.next]);}),C[0]+s*.16,C[1]+s*.17,{s:.55+.45*outBack((r.curl-.35)/.3),a:-.12+.05*Math.sin(t*6),alpha:clamp((r.curl-.35)*8)});
}
function pagesHud(c,w,r){
 const p=PAGES[r.page],finite=Number.isFinite(p.length),left=finite?clamp(r.left/p.length):1,hot=finite&&r.left<CURL_WARN;
 put(c,tab('page'+r.page,'',230),HUD.x,HUD.y);put(c,still('ptitle'+r.page,220,40,g=>{at(g,-90,0,0,.36,PAGE_ICON[r.page]);words(g,p.name,18,-5,34,166);}),HUD.x,HUD.y);
 if(finite){c.save();c.lineCap='round';c.strokeStyle='#b9c9d2';c.lineWidth=5;c.beginPath();c.moveTo(HUD.x-60,HUD.y+14);c.lineTo(HUD.x+96,HUD.y+14);c.stroke();c.strokeStyle=hot&&Math.sin(r.t*16)>0?'#ff9a3c':hot?RED:'#1c8fe6';c.beginPath();c.moveTo(HUD.x-60,HUD.y+14);c.lineTo(HUD.x-60+156*left,HUD.y+14);c.stroke();c.restore();}
}

// ---- Hot Potato ----
function potatoPic(mood){return still('potato'+mood,110,90,g=>{
 const path=()=>{g.beginPath();g.moveTo(-42,8);g.bezierCurveTo(-50,-20,-24,-37,4,-33);g.bezierCurveTo(34,-34,48,-12,43,8);g.bezierCurveTo(40,30,16,36,-8,33);g.bezierCurveTo(-28,33,-39,24,-42,8);g.closePath();};
 g.lineJoin=g.lineCap='round';path();g.strokeStyle='#fffdf3';g.lineWidth=13;g.stroke();const G=g.createLinearGradient(0,-34,0,34);const C=[['#e3b577','#b87c3b'],['#eb9b52','#c25a28'],['#ff7a3a','#d22c1c']][mood];G.addColorStop(0,C[0]);G.addColorStop(1,C[1]);g.fillStyle=G;g.fill();
 g.save();path();g.clip();g.strokeStyle='#ffffff66';g.lineWidth=5;for(let i=-3;i<5;i++){g.beginPath();g.moveTo(i*18-30,40);g.lineTo(i*18+6,-40);g.stroke();}g.restore();path();g.strokeStyle=INK;g.lineWidth=4;g.stroke();
 for(const [x,y]of [[-28,-10],[30,-14],[-22,20],[24,20],[4,27]]){g.fillStyle='#6b3d16';g.beginPath();g.ellipse(x,y,3.4,2.2,.4,0,TAU);g.fill();}
 for(const s of [-1,1]){g.fillStyle='#fff';g.beginPath();g.ellipse(s*12,-6,mood===2?10:8,mood===2?12:9.5,0,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke();g.fillStyle=INK;g.beginPath();g.arc(s*12+(mood===2?0:2),-4,mood===2?2.6:4,0,TAU);g.fill();if(mood)ink(g,[[s*23,-23],[s*6,-19+(mood===2?-5:0)]],3.4);}
 if(mood===2){g.beginPath();g.ellipse(0,17,8,9,0,0,TAU);g.fillStyle='#6b0f12';g.fill();g.stroke();}else if(mood)ink(g,[[-10,16],[-3,12],[4,16],[11,12]],3.4);else{g.beginPath();g.arc(0,8,9,.3,Math.PI-.3);g.stroke();}
 });}
function steam(c,x,y,t,n,k,heat){c.save();c.lineCap='round';for(let i=0;i<n;i++){const u=(t*(.8+heat)+i/n)%1,dx=(i-(n-1)/2)*17*k;c.globalAlpha=Math.sin(u*Math.PI)*(.35+.6*heat);for(const [l,col]of [[7*k,'#fffdf3'],[3.4*k,heat>.75?'#e8482c':'#6d8aa3']]){c.strokeStyle=col;c.lineWidth=l;c.beginPath();for(let j=0;j<=6;j++)c.lineTo(x+dx+Math.sin(j*1.1+t*6+i)*5*k,y-(u*26+j*4.4)*k);c.stroke();}}c.restore();}
function potatoHud(c,w,r,weapons){
 const h=r.heat,drum=r.next!=null,mood=h>.86||drum?2:h>.45?1:0,j=drum?3.2:h*1.5,x=HUD.x+Math.sin(w.t*61)*j,y=HUD.y+12+Math.cos(w.t*53)*j*.6;
 if(drum){
  // The reel spins down and lands on what he is about to be handed.
  const u=clamp((POTATO.drum-r.left)/(POTATO.drum-.35)),spin=13*(1-(1-u)**2.6),W=104,top=HUD.y+54,H=84,ids=reel(r,weapons);
  put(c,still('reel',W,H,g=>sticker(g,-W/2,-H/2,W,H,{...NOTE,seed:91,r:12,rim:6})),HUD.x,top+H/2,{s:outBack((POTATO.drum-r.left)/.2,1.4)});
  c.save();c.beginPath();c.rect(HUD.x-W/2+3,top+4,W-6,H-8);c.clip();for(let k=Math.floor(spin)-1;k<=Math.ceil(spin)+1;k++){const im=weaponIcon(iconLetter(weapons[ids[((k%ids.length)+ids.length)%ids.length]]));if(k<0||k>13||!im.complete||!im.naturalWidth)continue;const q=66/im.naturalWidth;c.drawImage(im,HUD.x-33,top+H/2-im.naturalHeight*q/2+(k-spin)*78,66,im.naturalHeight*q);}c.restore();
  if(u>=1){c.save();c.globalAlpha=.6+.4*Math.sin(w.t*40);c.strokeStyle=RED;c.lineWidth=5;c.strokeRect(HUD.x-W/2+3,top+3,W-6,H-6);c.restore();}
 }
 steam(c,x,y-26,w.t,mood+1,.9,h);put(c,potatoPic(mood),x,y,{s:.72*(1+.07*Math.sin(w.t*(6+16*h))),sx:1+.05*Math.sin(w.t*(6+16*h)+1.6)});
 // the seconds left, scratched in a ring round him
 c.save();c.lineCap='round';c.lineWidth=9;c.strokeStyle='#fffdf3';c.beginPath();c.arc(HUD.x+74,HUD.y+6,18,0,TAU);c.stroke();c.fillStyle='#fffdf3';c.fill();c.lineWidth=5;c.strokeStyle=mood===2?RED:mood?'#f08a24':'#1c8fe6';c.beginPath();c.arc(HUD.x+74,HUD.y+6,18,-Math.PI/2,-Math.PI/2+TAU*clamp(r.left/POTATO.hold));c.stroke();c.restore();say(c,Math.max(1,Math.ceil(r.left)),HUD.x+74,HUD.y+8,19,{color:mood===2?RED:INK});
}
function reel(r,weapons){if(r.reelFor!==r.swaps){r.reelFor=r.swaps;const all=weapons.map(w=>w.id).filter(id=>id!==r.next);r.reel=Array.from({length:14},(_,i)=>all[Math.floor(hash(i+r.swaps*31)*all.length)]);r.reel[13]=r.next;r.reel[0]=r.w.weapon.id;}return r.reel;}
function drawPotato(c,w,r,weapons){
 const t=r.t-r.swapped;if(t>2.1)return;const x=PX,y=w.y-70;
 if(t<.5){const u=t/.5,e=1-(1-u)**2.4;c.save();c.globalAlpha=1-u*u;for(let i=0;i<9;i++){const a=i/9*TAU+.3,d=20+58*e;c.fillStyle=i%2?'#fff6e4':'#ffd9a8';c.strokeStyle='#b8552a';c.lineWidth=2.5;c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.85,(1-u)*17+5,0,TAU);c.fill();c.stroke();}c.restore();rays(c,x,y,u,'#ff7a2e');}
 // the old weapon is tossed over his shoulder
 if(t<.8&&r.was!=null){const im=weaponIcon(iconLetter(weapons[r.was]));if(im.complete&&im.naturalWidth){c.save();c.globalAlpha=1-smooth((t-.5)/.3);c.translate(x-150*t,y-240*t+520*t*t);c.rotate(-t*13);c.drawImage(im,-27,-27,54,54);c.restore();}}
 drawBanner(c,w.weapon.name.toUpperCase()+'!','',t,{hold:1.25,color:'#e8482c'});
}

// ---- Ink Shortage ----
const BOTTLE={w:250,h:44};
function inkBottle(){return still('inkbottle',BOTTLE.w+40,60,g=>{const {w,h}=BOTTLE;g.lineJoin='round';
 // the bottle lies on its side with the nib of a pen for a stopper
 const body=()=>{g.beginPath();g.roundRect(-w/2,-h/2,w,h,14);};body();g.strokeStyle='#fffdf3';g.lineWidth=14;g.stroke();g.beginPath();g.moveTo(w/2,-9);g.lineTo(w/2+12,-9);g.lineTo(w/2+27,0);g.lineTo(w/2+12,9);g.lineTo(w/2,9);g.closePath();g.stroke();g.fillStyle='#ffc62e';g.fill();g.strokeStyle=INK;g.lineWidth=3.4;g.stroke();ink(g,[[w/2+27,0],[w/2+11,0]],2.4);body();g.fillStyle='#dff0f6';g.fill();g.lineWidth=4;g.strokeStyle=INK;g.stroke();});}
function inkHud(c,w,r){
 const {w:W,h:H}=BOTTLE,low=r.ink<INKS.low,dry=r.t-r.dry,shake=dry<.35?Math.sin(dry*70)*7*(1-dry/.35):low?Math.sin(r.t*30)*1:0,gulp=r.t-r.gulp,pop=gulp<.25?1+.05*Math.sin(gulp/.25*Math.PI):1;
 r.level=lerp(r.level??r.ink,r.ink,.22);const x=HUD.x-10+shake,y=HUD.y+2,f=r.level/100;
 c.save();c.translate(x,y);c.scale(pop,pop);c.translate(-x,-y);put(c,inkBottle(),x,y);
 c.save();c.beginPath();c.roundRect(x-W/2+5,y-H/2+5,W-10,H-10,10);c.clip();const edge=x-W/2+5+(W-10)*f,wave=2.2+Math.min(5,Math.abs(r.ink-r.level)*.5);
 c.fillStyle=low&&Math.sin(r.t*12)>0?'#d5362f':'#1b34aa';c.beginPath();c.moveTo(x-W/2,y-H/2);for(let i=0;i<=10;i++)c.lineTo(edge+Math.sin(i*1.1+r.t*7)*wave,y-H/2+H*i/10);c.lineTo(x-W/2,y+H/2);c.closePath();c.fill();
 c.strokeStyle='#4f7df0';c.lineWidth=3;c.beginPath();for(let i=0;i<=10;i++)c.lineTo(edge-4+Math.sin(i*1.1+r.t*7)*wave,y-H/2+H*i/10);c.stroke();
 for(let i=0;i<4;i++){const u=(r.t*.4+i/4)%1,bx=x-W/2+16+hash(i+3)*Math.max(8,(W-34)*f-14);if(bx<edge-9){c.globalAlpha=.5*(1-u);c.fillStyle='#bcd2ff';c.beginPath();c.arc(bx,y+14-u*28,2+2*hash(i),0,TAU);c.fill();}}c.restore();
 c.globalAlpha=.75;c.strokeStyle='#ffffff';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(x-W/2+16,y-H/2+10);c.lineTo(x+W/2-60,y-H/2+10);c.stroke();c.globalAlpha=1;
 c.strokeStyle=INK;c.lineWidth=2;for(let i=1;i<4;i++){c.beginPath();c.moveTo(x-W/2+W*i/4,y+H/2-3);c.lineTo(x-W/2+W*i/4,y+H/2-11);c.stroke();}
 c.restore();
}
function blob(c,x,y,r,k,seed,t){c.save();c.translate(x,y);c.scale(1+k*.7,1-k*.45);for(const [q,col]of [[r+3,'#fffdf3'],[r,'#1b34aa']]){c.fillStyle=col;c.beginPath();for(let i=0;i<=16;i++){const a=i/16*TAU,l=q*(1+.10*Math.sin(a*3+seed+t*9));c.lineTo(Math.cos(a)*l,Math.sin(a)*l);}c.fill();}c.fillStyle='#8fb2ff';c.beginPath();c.ellipse(-r*.3,-r*.35,r*.28,r*.17,-.5,0,TAU);c.fill();c.restore();}
function drawInk(c,w,r){
 for(const d of r.drops){
  if(d.puddle&&d.down){const u=clamp((d.t-d.down)/.16);c.save();c.translate(d.x,FLOOR-7);c.fillStyle='#fffdf3';c.beginPath();c.ellipse(0,0,37*u+4,11,0,0,TAU);c.fill();c.fillStyle='#1b34aa';c.beginPath();for(let i=0;i<=22;i++){const a=i/22*TAU,q=1+.12*Math.sin(a*4+d.seed);c.lineTo(Math.cos(a)*(32*u+4)*q,Math.sin(a)*8.5*q);}c.fill();c.fillStyle='#8fb2ff';c.beginPath();c.ellipse(-9,-3,10,2.2,0,0,TAU);c.fill();c.restore();drop(c,d.x,FLOOR-40-6*Math.abs(Math.sin(r.t*5+d.seed)),8);}
  else if(d.puddle)drop(c,d.x,d.y,12,Math.atan2(-d.vx,d.vy)*.6);
  else{d.trail??=[];d.trail.push([d.x,d.y]);if(d.trail.length>7)d.trail.shift();c.save();c.fillStyle='#1b34aa';d.trail.forEach(([x,y],i)=>{c.globalAlpha=.10+.09*i;c.beginPath();c.arc(x,y,2+i*.6,0,TAU);c.fill();});c.restore();blob(c,d.x,d.y,5+Math.min(5,d.amount*.9),0,d.seed,r.t);}
 }
 const dry=r.t-r.dry;if(dry<.55&&!w.dead){const u=dry/.55,x=PX+52,y=w.y-92;c.save();c.globalAlpha=1-u;c.lineCap='round';c.strokeStyle='#6d8aa3';c.lineWidth=3;c.setLineDash([3,9]);c.beginPath();for(let i=0;i<=14;i++)c.lineTo(x+i*7*(.6+.4*u),y+Math.sin(i*1.4)*7);c.stroke();c.restore();c.save();c.globalAlpha=1-u*u;drop(c,PX+4,y-46-14*u,11,0,'#dfe8ee');ink(c,[[PX-11,y-60-14*u],[PX+19,y-31-14*u]],5,RED);c.restore();}
}

// ---- Doodle Storm ----
export function bigPencil(){return still('bigpencil',460,64,g=>{ // tip at the left end
 g.lineJoin=g.lineCap='round';const L=-230,R=230,h=22,path=()=>{g.beginPath();g.moveTo(L,0);g.lineTo(L+58,-h);g.lineTo(R-18,-h);g.quadraticCurveTo(R,-h,R,0);g.quadraticCurveTo(R,h,R-18,h);g.lineTo(L+58,h);g.closePath();};
 path();g.strokeStyle='#fffdf3';g.lineWidth=14;g.stroke();g.save();path();g.clip();
 g.fillStyle='#f6d7a8';g.fillRect(L,-h,60,h*2);g.fillStyle='#ffc62e';g.fillRect(L+50,-h,330,h*2);g.fillStyle='#ffe07a';g.fillRect(L+50,-h,330,13);g.fillStyle='#e39a12';g.fillRect(L+50,9,330,14);
 for(let i=0;i<4;i++){g.fillStyle=i%2?'#f6d7a8':'#ffc62e';g.beginPath();g.arc(L+56,-h+5.5+i*11,7.5,0,TAU);g.fill();}
 g.fillStyle='#aebccb';g.fillRect(R-82,-h,34,h*2);g.fillStyle='#f58a9c';g.fillRect(R-48,-h,60,h*2);g.fillStyle='#ffc3cb';g.fillRect(R-48,-h,60,12);
 g.strokeStyle='#ffffff55';g.lineWidth=4;for(let x=L+80;x<R-90;x+=17){g.beginPath();g.moveTo(x,h);g.lineTo(x+18,-h);g.stroke();}
 g.fillStyle='#1b2a55';g.beginPath();g.moveTo(L-4,0);g.lineTo(L+20,-9);g.lineTo(L+20,9);g.fill();g.restore();
 for(const x of [R-82,R-71,R-59,R-48])ink(g,[[x,-h],[x,h]],3);ink(g,[[L+62,-8],[R-84,-8]],2.4);ink(g,[[L+62,8],[R-84,8]],2.4);path();g.strokeStyle=INK;g.lineWidth=4.4;g.stroke();
 say(g,'TROUBLE  No.2',20,0,17,{color:'#8a4f00'});});}
// A thing as far as it has been drawn: guide strokes first, then line by line from the top.
export function drawSketch(c,e,picture,t){
 const p=e.sketch,x=e.x+(e.type==='enemy'?0:0),cy=e.type==='enemy'?e.y-64:e.y-e.h/2;
 if(e.prize){drawPrize(c,x,cy,p,t,e);return;}
 const art=picture({source:e}),o=outlineOf(art.key,art.w,art.h,art.paint),jx=(hash(Math.floor(t*9)+e.seed)-.5)*1.6,jy=(hash(Math.floor(t*9)+e.seed+5)-.5)*1.6;
 c.save();c.translate(x+jx,cy+jy);
 c.globalAlpha=clamp(p*8)*.5;c.strokeStyle='#4f7fc0';c.lineWidth=1.8;c.setLineDash([7,6]);c.strokeRect(-e.w/2,-e.h/2,e.w,e.h);c.beginPath();c.moveTo(-e.w/2-6,-e.h/2-6);c.lineTo(e.w/2+6,e.h/2+6);c.stroke();c.setLineDash([]);
 c.globalAlpha=.16;c.drawImage(o.canvas,-o.w/2,-o.h/2,o.w,o.h);
 // zigzag front where the pencil has got to
 const front=lerp(-o.h/2,o.h/2+4,p);c.beginPath();c.moveTo(-o.w,-o.h);c.lineTo(o.w,-o.h);for(let i=8;i>=-8;i--)c.lineTo(i*o.w/14,front+(i%2?5:-5));c.closePath();c.clip();c.globalAlpha=1;c.drawImage(o.canvas,-o.w/2,-o.h/2,o.w,o.h);c.restore();
}
function drawPrize(c,x,y,p,t,e){
 c.save();c.translate(x,y+Math.sin(t*4+e.seed)*5);c.rotate(Math.sin(t*2.2)*.12);const n=10,pts=[];for(let i=0;i<n;i++){const a=-Math.PI/2+i/n*TAU,r=i%2?19:43;pts.push([Math.cos(a)*r,Math.sin(a)*r]);}
 c.lineJoin=c.lineCap='round';if(p>=1){const g=1+.05*Math.sin(t*8);c.scale(g,g);c.save();c.globalAlpha=.35;c.fillStyle='#ffd84a';c.beginPath();c.arc(0,0,58,0,TAU);c.fill();c.restore();}
 const upto=p*n;c.beginPath();for(let i=0;i<=Math.min(n,Math.floor(upto));i++)c.lineTo(...pts[i%n]);if(p<1){const i=Math.floor(upto),f=upto-i,a=pts[i%n],b=pts[(i+1)%n];c.lineTo(lerp(a[0],b[0],f),lerp(a[1],b[1],f));}else c.closePath();
 c.strokeStyle='#fffdf3';c.lineWidth=13;c.stroke();if(p>=1){c.fillStyle='#ffc62e';c.fill();}c.strokeStyle=p<1?'#c98a00':INK;c.lineWidth=5;c.stroke();if(p>=1){c.fillStyle='#fff3b0';c.beginPath();c.ellipse(-12,-10,7,11,.7,0,TAU);c.fill();for(const s of [-1,1]){c.fillStyle=INK;c.beginPath();c.arc(s*7,-1,3,0,TAU);c.fill();}c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.arc(0,4,6,.2,Math.PI-.2);c.stroke();}c.restore();
}
// Just finished: the ink snaps into colour with a little jolt. Returns how to draw it.
export function inkedPop(e,rules){const t=rules.t-(e.inked??-9);return t<.24?1+.17*Math.sin(t/.24*Math.PI):1;}
export function drawInked(c,e,rules){const t=rules.t-(e.inked??-9);if(t<0||t>.34)return;const u=t/.34,x=e.x+(e.ox||0),y=e.y-e.h/2,r=Math.max(e.w,e.h)*.6;c.save();c.globalAlpha=1-u;c.strokeStyle='#1b34aa';c.lineCap='round';for(let i=0;i<10;i++){const a=i/10*TAU+.3,r0=r+22*u;c.lineWidth=4*(1-u)+1;c.beginPath();c.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);c.lineTo(x+Math.cos(a)*(r0+13),y+Math.sin(a)*(r0+13));c.stroke();}c.restore();}
// Where a shot is pointing while it is drawn, and the streaks behind it once it flies.
function shotLine(c,e){
 const d=e.doodle;if(d?.kind!=='shot'||d.aim===null)return;const x=e.x+(e.ox||0),y=e.y-e.h/2;
 c.save();c.lineCap='round';
 if(!d.gone){const ty=d.aim-e.h/2,u=clamp((d.t/d.draw-.45)/.3);c.globalAlpha=.75*u;c.strokeStyle='#d5362f';c.lineWidth=4;c.setLineDash([16,12]);c.lineDashOffset=d.t*140;c.beginPath();c.moveTo(x-e.w*.6,y+(ty-y)*.08);c.lineTo(PX,ty);c.stroke();c.setLineDash([]);c.beginPath();c.moveTo(PX+22,ty-14);c.lineTo(PX,ty);c.lineTo(PX+24,ty+11);c.stroke();}
 else{const slope=(d.aim-d.from)/(d.x0-PX);c.strokeStyle='#33406a';for(let i=0;i<4;i++){const off=(i-1.5)*e.h*.24,from=e.w*.55+(i%2)*14,len=46+(i%3)*22;c.globalAlpha=.55;c.lineWidth=3.5-i%2;c.beginPath();c.moveTo(x+from,y+off-slope*from);c.lineTo(x+from+len,y+off-slope*(from+len));c.stroke();}}
 c.restore();
}
// Where a doodle in the sky is going to land.
function landing(c,e){const d=e.doodle;if(d?.kind!=='drop'||d.down)return;const u=clamp(d.t/(d.draw+d.fall)),k=.45+.55*u;c.save();c.globalAlpha=.20+.38*u;c.fillStyle='#d5362f';c.beginPath();c.ellipse(e.x+(e.ox||0),FLOOR-6,e.w*.62*k,9*k,0,0,TAU);c.fill();c.globalAlpha=.8;c.strokeStyle='#d5362f';c.lineWidth=2.5;c.setLineDash([8,6]);c.stroke();c.restore();}
function drawDoodle(c,w,r){
 for(const e of w.entities)if(e.doodle){landing(c,e);shotLine(c,e);}
 const p=r.pen;if(p.y>-52){const a=-.86+.05*Math.sin(r.t*31)*p.down,k=.8;c.save();c.globalAlpha=.16;c.fillStyle='#1b2a3a';c.beginPath();c.ellipse(p.x+60,p.y+34,120,15,-.7,0,TAU);c.fill();c.restore();put(c,bigPencil(),p.x+Math.cos(a)*230*k,p.y+Math.sin(a)*230*k,{a,s:k});
  if(p.down>.5){c.save();c.fillStyle='#33406a';for(let i=0;i<5;i++){const u=(r.t*3+i/5)%1;c.globalAlpha=(1-u)*.7;c.beginPath();c.arc(p.x+(hash(i+Math.floor(r.t*3+i/5)*5)-.5)*34,p.y+u*30,2.2*(1-u)+.6,0,TAU);c.fill();}c.restore();}}
 for(const m of r.marks){const u=m.t/.9,pic=still('early'+m.prize,250,70,g=>words(g,m.prize?'JACKPOT!':'X2 COINS!',0,0,m.prize?62:52));put(c,pic,m.x-60*u,m.y-34-70*(1-(1-u)**2),{s:outBack(m.t/.16,2.6)*(m.prize?1.1:.9),alpha:1-smooth((u-.6)/.4),a:-.06});}
}

// ---- Entry points for the game ----
export function drawModeUnder(c,w){if(w.rules?.page)drawPageBack(c,w);}
export function drawModeOver(c,w,weapons){
 const r=w.rules;if(!r)return;
 if(r.page)drawPageFront(c,w);else if(r.phase)drawRush(c,w,r);else if(r.left!=null)drawPotato(c,w,r,weapons);else if(r.drops)drawInk(c,w,r);else if(r.pen)drawDoodle(c,w,r);
}
export function drawModeHud(c,w,weapons){
 const r=w.rules;if(!r)return;
 if(r.page){pagesHud(c,w,r);if(!w.dead&&!r.turn)drawCurl(c,r,w.t);if(r.number>1||r.t>2.4)drawBanner(c,PAGES[r.page].name,PAGES[r.page].line,r.t-r.shown-(r.number>1?.72:0));}
 else if(r.phase)rushHud(c,w,r);else if(r.left!=null)potatoHud(c,w,r,weapons);else if(r.drops)inkHud(c,w,r);
 else if(r.pen){const pop=r.marks.length?Math.max(0,1-r.marks.at(-1).t/.25):0;put(c,still('x2tab',170,46,g=>{sticker(g,-85,-23,170,46,{...(NOTE),seed:63,r:12,rim:4});words(g,'X2',-46,1,40,70);}),HUD.x,HUD.y,{s:1+.14*pop});say(c,r.early,HUD.x+34,HUD.y+2,28,{max:80});}
}
// ---- Pictures for the mode cards, drawn in a window about 360x190 around (0,0) ----
export const MODE_PICTURES={
 boss_rush(c,t,at){for(let i=0;i<3;i++){const u=(t*.22+i/3)%1,x=175-u*150,s=.62+.5*u,a=Math.min(1,u*6,(1-u)*6);at(`ENM_EnemyBOSS_Idle_0${1+Math.floor((t*15+i*3)%9)}`,x,40-34*u,s*.95,a);}at('SCN_Shadow_01',-122,75);at('CHR_RunNGun_'+String(1+Math.floor(t*1000/29)%17).padStart(2,'0'),-120,16);const b=t%2.4;if(b<1.2)put(c,stampPic(3),30,-28,{s:.52*(b<.12?lerp(2.4,1,b/.12):1),alpha:1-smooth((b-.9)/.3),a:-.1});},
 page_turner(c,t,at){
  const names=['floaty','barrels','golden','brawl'],k=Math.floor(t/2.6),u=clamp((t/2.6-k)*2.6/1.0-1.2),page=n=>{const id=names[((n%4)+4)%4];c.fillStyle='#f4f2e2';c.fillRect(-180,-130,370,220);tintPage(c,id,-180,-130,370,220);c.save();c.globalAlpha=.9;PAGE_ICON[id]&&at2(c,70,-6,1.35+.08*Math.sin(t*5),PAGE_ICON[id]);c.restore();};
  c.save();c.beginPath();c.roundRect(-179,-127,363,210,12);c.clip();page(k+1);const f=lerp(230,-260,smooth(u));c.save();c.beginPath();c.moveTo(-200,-132);c.lineTo(f+30,-132);c.lineTo(f-26,92);c.lineTo(-200,92);c.clip();page(k);c.restore();if(u>0&&u<1){const w=Math.min(190,192-f);c.save();c.beginPath();c.moveTo(f+30,-132);c.lineTo(f+30-w*.95,-146);c.lineTo(f-26-w*.95,84);c.lineTo(f-26,92);c.closePath();const G=c.createLinearGradient(f,0,f-w,0);G.addColorStop(0,'#8d97ad');G.addColorStop(.2,'#fffef6');G.addColorStop(1,'#cfd3d6');c.fillStyle=G;c.fill();c.restore();}c.restore();
  at('SCN_Shadow_01',-88,75);at('CHR_Run_'+String(1+Math.floor(t*1000/29)%17).padStart(2,'0'),-85,16);},
 hot_potato(c,t,at,weapons){const u=t%1.5/1.5,k=Math.floor(t/1.5),hop=Math.sin(u*Math.PI);at('SCN_Shadow_01',-118,75);at('CHR_Run_'+String(1+Math.floor(t*1000/29)%17).padStart(2,'0'),-115,16);const im=weaponIcon(iconLetter(weapons[(k*4+3)%weapons.length]));if(im.complete&&im.naturalWidth){const q=outBack(u*4)*92;c.drawImage(im,92-q/2,20-q/2,q,q);}const px=lerp(-60,40,k%2?1-u:u);steam(c,px,-26-46*hop,t,3,1.2,.9);put(c,potatoPic(2),px,8-46*hop,{s:.9,a:Math.sin(t*9)*.25});},
 ink_shortage(c,t,at){const f=.5+.42*Math.sin(t*1.1);const r={ink:f*100,level:f*100,t,dry:-9,gulp:-9};c.save();c.translate(-HUD.x+44,-HUD.y-50);inkHud(c,null,r);c.restore();at('SCN_Shadow_01',-98,78,.9);at('CHR_RunNGun_'+String(1+Math.floor(t*1000/29)%17).padStart(2,'0'),-95,26,.85);at('SCN_Shadow_01',100,78,.8);at('HAZ_Barrel_01',100,40,.8);for(let i=0;i<4;i++){const u=(t*.8+i/4)%1;drop(c,lerp(84,-70,u),lerp(24,-4,u)-64*Math.sin(u*Math.PI)*(.6+.2*i),7+i%2*2,-1.1+u*2);}},
 doodle_storm(c,t,at,weapons,sketch){at('SCN_Shadow_01',-128,75);at('CHR_RunNGun_'+String(1+Math.floor(t*1000/29)%17).padStart(2,'0'),-125,16);const u=(t*.45)%1,p=clamp(u/.62);sketch?.(c,62,34,p,t);const a=-.86,x=62+Math.cos(p*21)*30,y=lerp(-6,74,p)-(u>.62?60*smooth((u-.62)/.2):0);c.save();c.beginPath();c.roundRect(-179,-127,363,210,12);c.clip();put(c,bigPencil(),x+Math.cos(a)*150,y+Math.sin(a)*150,{a,s:.65});c.restore();}
};
const at2=(c,x,y,k,paint)=>at(c,x,y,0,k,paint);
