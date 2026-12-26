// Game Over and the after-run mission recap, as sticker cards over the paused run.
import {INK,RED,BLUE,PALE,CREAM,CORAL,GREEN,NOTE,SKY,art,chip,sheet,sticker,tape,words,say,icon,coin,picture,ink,hidden,inkButton} from './sketch-ui.js?v=sketch-02';

export function gameOverScreen({ui,stats,fresh,play,actions}){
 const page=sheet(ui,'Game Over');page.classList.add('screen-game-over','sk-over');
 hidden(page,'p',`Game over. ${stats.distance} ${stats.unit===''?'bosses beaten':'metres'}, ${stats.coins} coins, ${stats.kills} enemies. Personal best (${stats.mode}): ${stats.best}${stats.unit===''?' bosses':' metres'}.`).setAttribute('role','status');
 art(page,170,34,620,448,(c,w,h)=>{
  sticker(c,0,0,w,h,{...BLUE,seed:121,r:30,rim:9});tape(c,26,8,110,28,-.66,5);tape(c,w-26,8,110,28,.66,8);
  words(c,'GAME OVER',w/2,56,92,w-90);
  sticker(c,150,106,320,62,{...CREAM,seed:123,r:28,rim:4});coin(c,190,137,44);words(c,'TOTAL',270,139,34,110);say(c,stats.total.toLocaleString(),394,139,32,{max:130});
 });
 // Run results count up the first time the card appears.
 const shown={k:fresh&&!matchMedia('(prefers-reduced-motion:reduce)').matches?0:1};
 const results=art(page,196,212,568,134,(c)=>{
  sticker(c,0,0,274,134,{...PALE,seed:131,r:16,rim:5});sticker(c,294,0,274,134,{...PALE,seed:137,r:16,rim:5});
  coin(c,56,66,70);words(c,'COINS',174,26,32,150);say(c,Math.round(stats.coins*shown.k).toLocaleString(),174,70,44,{max:160});
  say(c,stats.kills+(stats.kills===1?' enemy':' enemies'),174,110,20,{color:'#2d5d86'});
  picture(c,'icons/CHR_Run_01.png',352,66,84,92);words(c,stats.label||'DISTANCE',468,26,32,180);say(c,Math.round(stats.distance*shown.k).toLocaleString()+(stats.unit??'m'),468,70,44,{max:170});
  say(c,stats.newBest?'New best!':'Best '+stats.best.toLocaleString()+(stats.unit??'m'),468,110,20,{color:stats.newBest?RED:'#2d5d86'});
 });
 const stamp=()=>{
  if(!stats.newBest||!page.isConnected)return;
  const s=art(page,712,6,132,132,(c,w,h)=>{
   c.translate(w/2,h/2);c.rotate(.2);c.beginPath();for(let i=0;i<=28;i++){const r=i%2?58:68,a=i/28*Math.PI*2;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
   c.fillStyle='#ffc62e';c.strokeStyle='#fffdf3';c.lineWidth=12;c.stroke();c.fill();c.strokeStyle=INK;c.lineWidth=3;c.stroke();
   words(c,'NEW',0,-18,38,96);words(c,'BEST',0,20,38,96);
  });s.classList.add('sk-stamp');if(fresh)play('sticker');
 };
 if(shown.k<1){
  const start=performance.now();let tick=0;
  const step=now=>{
   if(!page.isConnected)return;
   shown.k=Math.min(1,(now-start-250)/700);shown.k=Math.max(0,shown.k);results.firstChild.paint();
   if(shown.k>0&&shown.k<1&&now-tick>90&&(stats.coins||stats.distance)){tick=now;play('tick',false,.9+shown.k*.6);}
   if(shown.k<1)requestAnimationFrame(step);else stamp();
  };requestAnimationFrame(step);
 }else stamp();
 chip(page,214,366,150,96,'Menu',actions.menu,{glyph:'home',colors:SKY,seed:141}).classList.add('sk-tall');
 inkButton(page,384,358,192,110,'Retry',actions.retry,(c,w,h)=>{sticker(c,0,0,w,h,{...GREEN,seed:143,r:28,rim:7});icon(c,'replay',52,h/2-2,.95);words(c,'PLAY',126,h/2+1,56,100);});
 chip(page,596,366,150,96,'Shop',actions.shop,{glyph:'cart',colors:SKY,seed:147});
 chip(page,150,512,208,76,'Weapons',actions.weapons,{glyph:'gun',text:'WEAPONS',seed:151,size:40});
 chip(page,376,512,208,76,'Missions',actions.missions,{glyph:'list',text:'MISSIONS',colors:{...NOTE,fill:'#f0b51f'},seed:153,size:40});
 chip(page,602,512,208,76,'Share score',actions.share,{glyph:'share',text:'SHARE',seed:157,size:40});
}

export function missionRecap({ui,rows,tally,next}){
 const page=sheet(ui,'Mission progress');page.classList.add('screen-game-over','sk-over');
 art(page,140,44,680,430,(c,w,h)=>{
  sticker(c,0,0,w,h,{...BLUE,seed:161,r:30,rim:9});tape(c,26,8,110,28,-.66,5);tape(c,w-26,8,110,28,.66,8);
  words(c,'MISSIONS',w/2,54,88,w-90);say(c,tally,w/2,104,22,{color:'#fffdf3',max:w-60});
  if(!rows.length)words(c,'ALL DONE!',w/2,250,80,w-80);
  rows.slice(0,3).forEach((row,i)=>{
   const y=128+i*96;
   sticker(c,28,y,w-56,80,{...(row.completed?NOTE:CREAM),seed:167+i*6,r:14,rim:4});
   say(c,row.text,52,y+27,23,{align:'left',max:450});
   say(c,row.completed?'Complete! Collect it in Missions':row.progress.toLocaleString()+' / '+row.target.toLocaleString(),52,y+57,19,{align:'left',color:row.completed?'#1d7a33':'#2d5d86'});
   say(c,'+'+row.reward.toLocaleString(),w-92,y+41,28,{align:'right'});coin(c,w-62,y+40,42);
  });
 });
 for(const row of rows.slice(0,3))hidden(page,'p',`${row.text} ${row.progress} of ${row.target}`);
 chip(page,360,502,240,84,'Next',next,{glyph:'play',text:'NEXT',colors:GREEN,seed:181,size:54});
}
