// "Mission complete!": each card flies in, fills, gets stamped, and throws its coins into the purse.
// Everything is drawn from one clock onto one canvas, so a tap can jump straight to the end.
import {INK,BLUE,NOTE,CREAM,GREEN,sheet,chip,sticker,tape,words,say,icon,painting,hidden,place,PAD} from './sketch-ui.js?v=sketch-02';

const W=960,H=640,TAU=Math.PI*2,CARD_W=760,CARD_H=112,X=100,TOP=140,STEP=132,PURSE={x:40,y:30,w:220,h:60};
export const CHEER=Object.freeze({lead:.25,each:.8,fly:.32,fill:.34,stamp:.72,coins:.9,travel:.6,gap:.035,pieces:12,flip:2.3});
const clamp=v=>v<0?0:v>1?1:v,lerp=(a,b,k)=>a+(b-a)*k,out=k=>1-(1-clamp(k))**3,back=(k,s=1.7)=>{k=clamp(k)-1;return 1+k*k*((s+1)*k+s);};
const noise=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v);};
export const cheerLength=(count,flips)=>CHEER.lead+(count-1)*CHEER.each+CHEER.coins+CHEER.travel+CHEER.pieces*CHEER.gap+(flips?CHEER.flip-1.5+.5:.2);

export function missionCheer({ui,missions,nextFor,balance,play,done,label='Next'}){
 const page=sheet(ui,'Mission complete');page.classList.add('sk-cheer');
 const list=missions.slice(0,3),reward=list.reduce((s,m)=>s+m.reward,0),nexts=list.map((m,i)=>list.slice(i+1).some(o=>o.group===m.group)?null:nextFor(m));
 const total=cheerLength(list.length,nexts.some(Boolean));
 hidden(page,'p',list.map(m=>`Mission complete: ${m.text} ${m.reward} coins collected.`).join(' ')).setAttribute('role','status');
 const stage=place(document.createElement('canvas'),0,0,W,H);stage.className='sk-art';stage.width=W*2;stage.height=H*2;page.append(stage);
 const c=stage.getContext('2d');
 // Card faces are painted once; only the bar, stamp and confetti move.
 const face=(seed,colors,draw)=>painting(CARD_W,CARD_H,(g,w,h)=>{sticker(g,0,0,w,h,{...colors,seed,r:18,rim:6});tape(g,8,12,70,22,-.8,seed);draw(g,w,h);});
 const fronts=list.map((m,i)=>face(401+i*6,NOTE,(g,w,h)=>{say(g,m.text,40,34,27,{align:'left',max:540});sticker(g,40,66,460,26,{fill:'#fffdf3',stroke:'#fffdf3',seed:431+i,r:13,rim:2});say(g,'+'+m.reward.toLocaleString(),w-92,h/2,34,{max:120});}));
 const backs=nexts.map((m,i)=>m&&face(451+i*6,CREAM,(g,w,h)=>{sticker(g,32,14,200,34,{...BLUE,seed:461+i,r:14,rim:3});words(g,'NEW MISSION',132,32,26,184);say(g,m.text,40,80,27,{align:'left',max:540});say(g,'+'+m.reward.toLocaleString(),w-92,h/2,30,{color:'#2d5d86',max:120});}));
 const bar=painting(460,26,g=>sticker(g,0,0,460,26,{...GREEN,seed:471,r:13,rim:0,hatch:.9}));
 const coinArt=new Image();coinArt.src='icons/CON_Coin_01.png';
 const coin=(x,y,size,a=0)=>{if(!coinArt.naturalWidth)return;c.save();c.translate(x,y);c.scale(Math.cos(a)*.8+(Math.cos(a)<0?-.2:.2),1);c.drawImage(coinArt,-size/2,-size/2,size,size);c.restore();};
 const starts=list.map((m,i)=>CHEER.lead+i*CHEER.each);
 const launch=(i,n)=>starts[i]+CHEER.coins+n*CHEER.gap,land=(i,n)=>launch(i,n)+CHEER.travel;
 let landed=0,shownCoins=balance-reward,pop=0;

 function card(i,t){
  const u=t-starts[i];if(u<0)return;
  const k=back(u/CHEER.fly,1.3),y=TOP+i*STEP,x=lerp(W+60,X,k),tilt=(1-k)*.09;
  const flip=nexts[i]?clamp((t-(starts.at(-1)+CHEER.flip-.6)-i*.14)/.36):0,turned=flip>=.5,press=u-CHEER.stamp;
  const squash=press>0&&press<.22?1-Math.sin(press/.22*Math.PI)*.06:1;
  c.save();c.translate(x+CARD_W/2,y+CARD_H/2);c.rotate(tilt);c.scale(1/squash,squash*Math.max(.02,Math.abs(1-2*flip)));c.translate(-CARD_W/2,-CARD_H/2);
  c.drawImage(turned?backs[i]:fronts[i],-PAD,-PAD,CARD_W+PAD*2,CARD_H+PAD*2);
  if(!turned){
   const fill=out((u-CHEER.fill*.6)/.36);
   if(fill>0){c.save();c.beginPath();c.rect(40-PAD,66-PAD,(460+PAD)*fill,26+PAD*2);c.clip();c.drawImage(bar,40-PAD,66-PAD,460+PAD*2,26+PAD*2);c.restore();}
   coin(CARD_W-92,CARD_H/2+34,30);
   if(press>-.16){ // the rubber stamp slams down
    const s=press<0?lerp(2.8,1,(1+press/.16)**2):1+Math.max(0,.14-press)*.9;
    c.save();c.translate(574,58);c.rotate(-.22);c.scale(s,s);c.globalAlpha=clamp((press+.16)/.1);
    c.strokeStyle='#fffdf3';c.lineWidth=13;c.strokeRect(-66,-30,132,60);c.strokeStyle='#c22b26';c.lineWidth=6;c.strokeRect(-66,-30,132,60);c.lineWidth=2;c.strokeRect(-57,-22,114,44);
    c.font="bold 34px 'Comic Sans MS','Chalkboard SE','Comic Neue',cursive";c.textAlign='center';c.textBaseline='middle';c.fillStyle='#c22b26';c.fillText('DONE!',0,2);c.restore();
   }
  }
  c.restore();
 }
 function burst(i,t){
  const u=t-starts[i]-CHEER.stamp;if(u<0||u>1.1)return;const x=X+574,y=TOP+i*STEP+58;
  if(u<.35){const k=u/.35;c.save();c.globalAlpha=1-k;c.strokeStyle='#ffc62e';c.lineCap='round';c.lineWidth=7*(1-k)+2;for(let n=0;n<12;n++){const a=n/12*TAU+.2;c.beginPath();c.moveTo(x+Math.cos(a)*(78+60*k),y+Math.sin(a)*(40+44*k));c.lineTo(x+Math.cos(a)*(96+74*k),y+Math.sin(a)*(52+52*k));c.stroke();}c.restore();}
  for(let n=0;n<26;n++){ // torn paper confetti
   const r=noise(i*40+n),a=-Math.PI/2+(noise(i*40+n+1)-.5)*3.1,v=170+r*300,px=x+Math.cos(a)*v*u,py=y+Math.sin(a)*v*u+520*u*u;
   c.save();c.globalAlpha=clamp((1.1-u)/.35);c.translate(px,py);c.rotate(u*(5+r*9)*(n%2?1:-1));c.fillStyle=['#e8584c','#2aa4ee','#2fae57','#ffc62e','#fffdf3'][n%5];c.strokeStyle=INK;c.lineWidth=1.4;
   const s=7+r*6;c.beginPath();c.rect(-s/2,-s/4*Math.abs(Math.cos(u*11+n)),s,s/2*Math.abs(Math.cos(u*11+n))+1);c.fill();c.stroke();c.restore();
  }
 }
 function flying(i,t){
  for(let n=0;n<CHEER.pieces;n++){
   const k=(t-launch(i,n))/CHEER.travel;if(k<0||k>=1)continue;
   const sx=X+CARD_W-92,sy=TOP+i*STEP+90,ex=PURSE.x+34,ey=PURSE.y+PURSE.h/2,q=k*k*(3-2*k);
   const mx=sx+(noise(n+i*17)-.3)*260,my=sy+(noise(n*3+i)-.5)*240,a=1-q;
   coin(a*a*sx+2*a*q*mx+q*q*ex,a*a*sy+2*a*q*my+q*q*ey,30+14*Math.sin(q*Math.PI),t*13+n);
  }
 }
 function draw(t){
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,W,H);
  let shake=0;for(const s of starts){const u=t-s-CHEER.stamp;if(u>=0&&u<.25)shake=(1-u/.25)*7;}
  c.save();c.translate(Math.sin(t*97)*shake,Math.cos(t*83)*shake);
  const head=back(t/.35,2.4);c.save();c.translate(590,62);c.scale(head,head);c.rotate(Math.sin(t*2.4)*.018);words(c,list.length>1?'MISSIONS COMPLETE!':'MISSION COMPLETE!',0,0,86,600);c.restore();
  list.forEach((m,i)=>card(i,t));
  c.save();c.translate(PURSE.x+PURSE.w/2,PURSE.y+PURSE.h/2);const s=1+pop*.14;c.scale(s,s);c.translate(-PURSE.w/2,-PURSE.h/2);
  sticker(c,0,0,PURSE.w,PURSE.h,{...CREAM,seed:261,r:26,rim:5});coin(34,PURSE.h/2,42);say(c,shownCoins.toLocaleString(),(PURSE.w+50)/2,PURSE.h/2+2,30,{max:PURSE.w-74});c.restore();
  list.forEach((m,i)=>{burst(i,t);flying(i,t);});
  c.restore();
 }

 let start=null,last=0,clock=0,finished=false,button=null;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const cues=[];list.forEach((m,i)=>{
  cues.push([starts[i],()=>play('page',false,1.1+i*.08)],[starts[i]+CHEER.stamp,()=>play('sticker',false,1+i*.1)]);
  for(let n=0;n<CHEER.pieces;n+=2)cues.push([land(i,n),()=>play('tick',false,1+(i*CHEER.pieces+n)*.025)]);
  cues.push([land(i,CHEER.pieces-1),()=>play('coin',false,1+i*.12)]);
  if(nexts[i])cues.push([starts.at(-1)+CHEER.flip-.42+i*.14,()=>play('scribble',false,1.15)]);
 });
 cues.sort((a,b)=>a[0]-b[0]);let cue=0;
 function finish(){
  if(finished)return;finished=true;
  button=chip(page,360,540,240,80,label,()=>{play('page');done();},{glyph:'play',text:label.toUpperCase(),colors:GREEN,seed:481,size:50});
  button.classList.add('sk-pulse');
 }
 function step(t,dt){
  let got=0,total_=0;list.forEach((m,i)=>{let n=0;for(let p=0;p<CHEER.pieces;p++)if(t>=land(i,p))n++;got+=Math.round(m.reward*n/CHEER.pieces);total_+=n;});
  if(total_>landed)pop=1;landed=total_;pop=Math.max(0,pop-dt*7);shownCoins=balance-reward+got;
  draw(t);if(t>=total)finish();
 }
 function frame(now){
  if(!page.isConnected)return;
  if(start===null)start=last=now;const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;
  while(cue<cues.length&&clock>=cues[cue][0]){const [at,fn]=cues[cue++];if(clock-at<.2)fn();}
  step(clock,dt);
  if(!finished||clock<total+1.5)requestAnimationFrame(frame);
 }
 // A tap after the first moment skips to the end; taps left over from the run are ignored.
 page.addEventListener('pointerdown',()=>{if(finished||clock<.6)return;clock=total;cue=cues.length;play('coin');step(clock,1);});
 if(reduced){clock=total;cue=cues.length;}
 coinArt.addEventListener('load',()=>draw(clock));
 draw(clock);requestAnimationFrame(frame);
 return page;
}
