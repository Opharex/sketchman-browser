// The Skins page: a taped-up practice sheet on the left, a sticker album on the right.
import {INK,art,inkButton,backArrow,sheet,place,sticker,tape,words,ink,tick,seeded} from './sketch-ui.js?v=sketch-02';
import {frameOf,frameName} from './animation.js?v=pencil-01';

export const POSES=Object.freeze([['run','Run'],['jump','Jump'],['glide','Glide'],['fire','Fire']]);
const STAGE={w:300,h:286,floor:240,x:136,scale:1.6};

// What the figure is doing t seconds into a pose; null frame means the pose is over.
export function poseAt(pose,t){
 const run=()=>({frame:frameName('CHR_Run_',frameOf('run',t)),lift:0});
 if(pose==='jump'){const d=.84;if(t>=d)return {...run(),done:true};return {frame:frameName('CHR_Jump_',frameOf('jump',t)),lift:Math.sin(t/d*Math.PI)*52};}
 if(pose==='glide'){const d=1.7;if(t>=d)return {...run(),done:true};return {frame:frameName('CHR_Glide_',frameOf('glide',t)),lift:t<.3?50*Math.sin(t/.3*Math.PI/2):t>1.3?50*(1-(t-1.3)/.4):50+Math.sin(t*7)*3};}
 if(pose==='fire'){if(t>=1.4)return {...run(),done:true};return {frame:frameName('CHR_RunNGun_',frameOf('run',t)),lift:0};}
 return run();
}

export function skinsScreen({ui,skins,current,icon,thumbnail=()=>null,prefetch=()=>{},draw,effects,equip,play,back}){
 const page=sheet(ui,'Skins');page.classList.add('skins-screen');
 art(page,280,22,400,78,(c,w)=>words(c,'SKINS',w/2,40,104,w));
 backArrow(page,()=>{play('page');back();});

 // Practice sheet
 art(page,46,118,300,372,(c,w,h)=>{
  sticker(c,0,0,w,h,{fill:'#fbf8ea',stroke:'#fbf8ea',seed:13,r:8,rim:7});
  c.strokeStyle='#8ab4cf55';c.lineWidth=1;for(let y=34;y<h-84;y+=22){c.beginPath();c.moveTo(8,y);c.lineTo(w-8,y);c.stroke();}
  c.strokeStyle='#e2787866';c.beginPath();c.moveTo(34,8);c.lineTo(34,h-8);c.stroke();
  tape(c,20,8,88,26,-.7,3);tape(c,w-20,8,88,26,.7,7);
 });
 const stage=place(document.createElement('canvas'),46,126,STAGE.w,STAGE.h);stage.className='sk-stage skin-preview-canvas';
 stage.width=STAGE.w*2;stage.height=STAGE.h*2;stage.setAttribute('aria-hidden','true');page.append(stage);
 const name=art(page,58,412,276,68,(c,w)=>{words(c,current().name,w/2,26,56,w);words(c,'WEARING NOW',w/2,57,26,w);});

 let pose='run',poseStart=0,now=0,burst=-9,shots=0;
 const posers=new Map();
 POSES.forEach(([id,label],i)=>{
  const b=inkButton(page,46+i*77,514,69,70,label,()=>{
   pose=id;poseStart=now;shots=0;play(id==='jump'?'jump':id==='glide'?'glide':id==='fire'?'scribble':'step');
   for(const [other,o]of posers)o.setAttribute('aria-pressed',String(other===id));
  },(c,w,h)=>{sticker(c,0,0,w,h,{fill:'#1c8fe6',stroke:'#63cbf8',seed:111+i*5,r:16,rim:4});words(c,label,w/2,h/2+1,34,w-6);});
  b.setAttribute('aria-pressed',String(id==='run'));posers.set(id,b);
 });

 // Sticker album
 const scroller=place(document.createElement('div'),366,104,564,510);scroller.className='sk-album';scroller.tabIndex=0;
 scroller.setAttribute('role','region');scroller.setAttribute('aria-label','Skin collection');page.append(scroller);
 const COLS=4,CW=126,CH=152,rows=Math.ceil(skins.length/COLS),height=rows*(CH+14)+8;
 const grid=document.createElement('div');grid.className='sk-grid';grid.style.height=(height/510*100)+'%';scroller.append(grid);
 const status=document.createElement('p');status.className='skin-menu-status sk-sr';status.setAttribute('role','status');page.append(status);
 const cards=new Map();let dragged=false,startY=0;
 scroller.addEventListener('pointerdown',e=>{startY=scroller.scrollTop;dragged=false;},{passive:true});
 scroller.addEventListener('scroll',()=>{if(Math.abs(scroller.scrollTop-startY)>8)dragged=true;},{passive:true});

 // The tapped sticker lights up at once; the figure changes as soon as his art arrives.
 // Tapping another one meanwhile simply wins.
 let wanted=current().id;
 const select=async skin=>{
  if(dragged||skin.id===wanted)return;
  wanted=skin.id;play('sticker');status.textContent='Preparing '+skin.name+'…';
  const card=cards.get(skin.id);refresh();card.classList.remove('sk-slap');void card.offsetWidth;card.classList.add('sk-slap','sk-loading');
  try{
   if(!await equip(skin.id,()=>wanted===skin.id&&stage.isConnected))return;
   burst=now;status.textContent=skin.name+' equipped';label();
  }catch(error){
   if(wanted!==skin.id)return;
   console.error('Unable to equip skin',skin.id,error);play('toggleOff');wanted=current().id;refresh();status.textContent='Skin could not load: '+error.message;
  }finally{card.classList.remove('sk-loading');}
 };
 skins.forEach((skin,i)=>{
  const col=i%COLS,row=Math.floor(i/COLS),tilt=(seeded(i*13+5)()-.5)*3.4;
  const image=thumbnail(skin.id)||new Image();
  const holder=place(document.createElement('div'),14+col*(CW+10),12+row*(CH+14),CW,CH,564,height);holder.className='sk-slot';holder.style.transform=`rotate(${tilt}deg)`;grid.append(holder);
  const b=inkButton(holder,0,0,CW,CH,'Equip '+skin.name,()=>select(skin),(c,w,h)=>{
   const on=skin.id===wanted;
   sticker(c,0,0,w,h,{fill:on?'#ffe27a':'#fbf8ea',stroke:on?'#fff3bd':'#dcebf2',seed:201+i*3,r:14,rim:5,hatch:.7});
   if(image.complete&&image.naturalWidth){const k=Math.min(104/image.naturalWidth,100/image.naturalHeight);c.drawImage(image,(w-image.naturalWidth*k)/2,(106-image.naturalHeight*k)/2+4,image.naturalWidth*k,image.naturalHeight*k);}
   const parts=skin.name.split(' ');
   if(parts.length>1){words(c,parts[0],w/2,117,29,w-10);words(c,parts.slice(1).join(' '),w/2,139,29,w-10);}else words(c,skin.name,w/2,128,33,w-10);
   if(on){ink(c,[[w-22,-4],[w-21,-4]],36,'#fffdf3');tick(c,w-21,-3,15);}
  });
  Object.assign(b.style,{left:'0',top:'0',width:'100%',height:'100%'});b.classList.add('skin-card');
  if(!image.src){image.onload=()=>b.repaint();image.src=icon(skin.id);}
  b.addEventListener('pointerdown',()=>prefetch(skin.id),{passive:true});b.setAttribute('aria-pressed',String(skin.id===wanted));cards.set(skin.id,b);
 });
 // Only the sticker coming off and the one going on need repainting.
 let shown=wanted;
 function refresh(){
  for(const id of new Set([shown,wanted])){const b=cards.get(id);b.repaint();b.setAttribute('aria-pressed',String(id===wanted));}
  shown=wanted;
 }
 function label(){name.firstChild.paint();}

 const sc=stage.getContext('2d');
 return {
  tick(time){
   if(!stage.isConnected)return false;
   if(!now)poseStart=time;now=time;
   let t=time-poseStart,state=poseAt(pose,t);
   if(state.done){pose='run';for(const [id,b]of posers)b.setAttribute('aria-pressed',String(id==='run'));}
   sc.setTransform(2,0,0,2,0,0);sc.clearRect(0,0,STAGE.w,STAGE.h);
   const {floor,x,scale}=STAGE,y=floor-37*scale-state.lift;
   // Ground line with pencil ticks sliding past, and a shadow that shrinks as he rises.
   ink(sc,[[14,floor],[90,floor+1.5],[190,floor-1],[286,floor+1]],3);
   for(let i=0;i<7;i++){const gx=((i*47-time*190)%282+282)%282+10;ink(sc,[[gx,floor+7],[gx-9,floor+14]],2,'#6b8aa5');}
   sc.save();sc.globalAlpha=.16*(1-state.lift/140);sc.fillStyle=INK;sc.beginPath();sc.ellipse(x,floor,40*(1-state.lift/180),5,0,0,7);sc.fill();sc.restore();
   draw(sc,state.frame,x,y,scale);
   effects(sc,x,y,time,scale);
   if(pose==='fire'&&!state.done){
    const n=Math.floor(t/.28);if(n>=shots){shots=n+1;play('shot');}
    const k=(t%.28)/.28,bx=x+66+k*130;ink(sc,[[bx,y+1],[bx+20,y+1]],6,'#1d1d1d');ink(sc,[[bx+2,y],[bx+17,y]],3,'#ffd23f');
   }
   // Scribbled spark lines when a new sticker goes on.
   const since=time-burst;
   if(since<.45)for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.3,r0=44+since*150,r1=r0+22*(1-since/.45);ink(sc,[[x+Math.cos(a)*r0,y+Math.sin(a)*r0],[x+Math.cos(a)*r1,y+Math.sin(a)*r1]],4,i%2?'#ffb52e':'#1c8fe6');}
   return true;
  }
 };
}
