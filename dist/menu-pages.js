// Pause, Scores, Missions, Controls and the code keypad, in the sticker style.
import {INK,RED,BLUE,SKY,PALE,NOTE,CREAM,CORAL,GREEN,GOLD,art,chip,inkButton,backArrow,sheet,place,sticker,tape,words,say,icon,coin,picture,ink,hidden} from './sketch-ui.js?v=sketch-02';
import {scoreText} from './game-modes.js?v=doodle-02';

const title=(page,text,x=260,w=440)=>art(page,x,22,w,78,(c,bw)=>words(c,text,bw/2,40,104,bw));

export function pauseScreen({ui,distance,coins,play,actions}){
 const page=sheet(ui,'Paused');page.classList.add('paused','sk-pause');
 const press=(sound,fn)=>()=>{play(sound);fn();};
 art(page,235,50,490,526,(c,w,h)=>{
  sticker(c,0,0,w,h,{...PALE,seed:191,r:26,rim:9});tape(c,26,8,110,28,-.66,5);tape(c,w-26,8,110,28,.66,8);
  words(c,'PAUSED',w/2,62,100,w-80);
  sticker(c,60,114,170,58,{...CREAM,seed:193,r:24,rim:4});picture(c,'icons/CHR_Run_01.png',92,143,40,44);say(c,typeof distance==='number'?Math.floor(distance).toLocaleString()+'m':distance,170,145,28,{max:100});
  sticker(c,260,114,170,58,{...CREAM,seed:197,r:24,rim:4});coin(c,292,143,38);say(c,Math.floor(coins).toLocaleString(),370,145,28,{max:100});
 });
 chip(page,270,252,420,100,'Resume',press('scribble',actions.resume),{glyph:'play',text:'RESUME',colors:GREEN,seed:201,size:60});
 chip(page,270,374,200,80,'Restart',press('page',actions.restart),{glyph:'replay',text:'RESTART',colors:CORAL,seed:203,size:38});
 chip(page,490,374,200,80,'Shop',press('page',actions.shop),{glyph:'cart',text:'SHOP',colors:SKY,seed:207,size:40});
 chip(page,270,470,200,80,'Controls',press('page',actions.controls),{glyph:'keys',text:'CONTROLS',colors:SKY,seed:209,size:38});
 chip(page,490,470,200,80,'Menu',press('page',actions.menu),{glyph:'home',text:'MENU',colors:SKY,seed:211,size:40});
}

export function scoresScreen({ui,modes,boardFor,initialMode,missionsDone,weaponName,play,back,chooseMode}){
 const page=sheet(ui,'Personal bests');
 title(page,'SCORES');backArrow(page,()=>{play('page');back();});
 const tabs=place(document.createElement('div'),0,0,960,640);tabs.className='sk-group';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Game mode records');page.append(tabs);
 const panel=place(document.createElement('div'),0,0,960,640);panel.className='sk-group';panel.setAttribute('role','tabpanel');panel.id='score-mode-panel';page.append(panel);
 let current=initialMode;
 // One big tab for the mode on show, with its neighbours peeking in on both sides.
 const buttons=new Map(),reads=(mode,n)=>scoreText(mode.id,n);
 function layTabs(focus){
  tabs.replaceChildren();buttons.clear();const n=modes.length,index=modes.findIndex(m=>m.id===current);
  for(const step of n>2?[-1,0,1]:[...modes.keys()].map(i=>i-index)){
   const mode=modes[(index+step+n)%n],on=!step,w=on?360:226,x=on?300:step<0?52:682;
   const b=inkButton(tabs,x,on?108:112,w,on?66:58,mode.name,()=>{if(!on){play('page');show(mode.id,true);}},(c,bw,bh)=>{
    sticker(c,0,0,bw,bh,{...(on?GOLD:BLUE),seed:221+(step+1)*5,r:18,rim:5});words(c,mode.name,bw/2+(on?0:-step*9),bh/2+1,on?40:25,bw-(on?26:46));
    if(!on){const ax=step<0?17:bw-17;ink(c,[[ax-step*5,bh/2-10],[ax+step*5,bh/2],[ax-step*5,bh/2+10]],5,'#fffdf3');}
   });
   b.setAttribute('role','tab');b.setAttribute('aria-controls','score-mode-panel');b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;buttons.set(mode.id,b);
  }
  if(focus)buttons.get(current).focus({preventScroll:true});
 }
 function show(id,focus=false){
  const board=boardFor(id),records=board.scores.slice(0,10);current=board.mode.id;
  layTabs(focus);
  panel.replaceChildren();panel.setAttribute('aria-label',board.mode.name+' records');
  [['BEST',reads(board.mode,board.best)],['RUNS SAVED',records.length],['MISSIONS DONE',missionsDone]].forEach(([label,value],i)=>{
   art(panel,62+i*288,188,260,74,(c,w,h)=>{sticker(c,0,0,w,h,{...(i===0?NOTE:PALE),seed:231+i*4,r:10,rim:5});words(c,label,w/2,21,28,w-20);say(c,value,w/2,52,30,{max:w-20});});
  });
  art(panel,62,278,836,336,(c,w,h)=>{
   sticker(c,0,0,w,h,{fill:'#fbf8ea',stroke:'#fbf8ea',seed:241,r:12,rim:6});tape(c,w/2,0,130,24,-.03,4);
   ink(c,[[66,14],[64,h-14]],2,'#e27878');
   if(!records.length){words(c,'NO RUNS YET',w/2,110,70,w-100);say(c,'Play a '+board.mode.name+' run to start your list.',w/2,170,22);return;}
   const cols=[36,190,330,530,740];
   ['#',board.mode.metric==='bosses'?'Bosses':'Distance','Coins','Weapon','Date'].forEach((t,i)=>say(c,t,cols[i],22,19,{color:'#2d5d86'}));
   ink(c,[[14,36],[w-14,35]],3);
   records.forEach((r,i)=>{
    const y=52+i*28.4;
    if(i===0){c.fillStyle='#ffe27a99';c.fillRect(10,y-13,w-20,27);}
    ink(c,[[14,y+14],[w-14,y+13]],1,'#8ab4cf');
    say(c,i+1,cols[0],y,19);say(c,reads(board.mode,r.distance),cols[1],y,21);say(c,Math.floor(r.coins).toLocaleString(),cols[2],y,19);
    say(c,weaponName(r.weapon),cols[3],y,19,{max:220});say(c,new Date(r.date).toLocaleDateString(undefined,{month:'short',day:'numeric'}),cols[4],y,19);
   });
  });
  if(!records.length)chip(panel,360,500,240,76,'Choose a mode',()=>{play('scribble');chooseMode();},{glyph:'play',text:'PLAY',colors:GREEN,seed:251,size:48});
  const list=hidden(panel,'ol','');for(const r of records){const li=document.createElement('li');li.textContent=`${reads(board.mode,r.distance)}, ${Math.floor(r.coins)} coins, ${weaponName(r.weapon)}`;list.append(li);}
 }
 tabs.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();const index=modes.findIndex(m=>m.id===current);
  const next=e.key==='Home'?0:e.key==='End'?modes.length-1:(index+(e.key==='ArrowRight'?1:-1)+modes.length)%modes.length;
  show(modes[next].id,true);
 });
 show(initialMode);
}

export function missionsScreen({ui,rows,balance,claimed,total,play,back,claim,done}){
 const page=sheet(ui,'Your missions');
 title(page,'MISSIONS',280,400);backArrow(page,()=>{play('page');back();});
 const wallet={value:balance};
 const purse=art(page,38,32,210,58,(c,w,h)=>{sticker(c,0,0,w,h,{...CREAM,seed:261,r:26,rim:5});coin(c,32,h/2,40);say(c,wallet.value.toLocaleString(),(w+46)/2,h/2+2,28,{max:w-70});});
 purse.classList.add('balance');
 const icons=['icons/CON_Coin_01.png','icons/CHR_Run_01.png','icons/STR_ICO_WeaponA_01.png'];
 rows.forEach((row,i)=>{
  const y=118+i*140;
  art(page,46,y,868,122,(c,w,h)=>{
   sticker(c,0,0,w,h,{...(row.completed?NOTE:CREAM),seed:271+i*8,r:16,rim:6});tape(c,4,14,66,20,-.85,i+2);
   picture(c,icons[row.group]||icons[0],66,h/2,76,80);
   say(c,row.text,128,32,26,{align:'left',max:540});
   const bar=470,k=Math.min(1,row.progress/row.target);
   sticker(c,130,58,bar,22,{fill:'#fffdf3',stroke:'#fffdf3',seed:281+i,r:11,rim:2});
   if(k>0)sticker(c,130,58,Math.max(22,bar*k),22,{...(row.completed?GREEN:BLUE),seed:281+i,r:11,rim:0,hatch:.9});
   say(c,row.completed?'Complete!':`${row.progress.toLocaleString()} / ${row.target.toLocaleString()}  ·  ${row.cumulative?'across runs':'in one run'}`,128,101,19,{align:'left',color:row.completed?'#1d7a33':'#2d5d86'});
   const rx=row.completed?652:w-84;say(c,'+'+row.reward.toLocaleString(),rx,row.completed?44:h/2,28,{max:96});coin(c,rx,row.completed?84:h/2+36,row.completed?36:30);
  });
  hidden(page,'p',`${row.text} ${row.progress} of ${row.target}, reward ${row.reward}`);
  if(!row.completed)return;
  const b=chip(page,762,y+27,136,68,'Collect '+row.reward+' coins',()=>{
   const paid=claim(row.id);if(!paid)return;
   b.disabled=true;b.classList.add('sk-spent');play('sticker');
   const before=wallet.value,after=paid.balance;
   for(let n=0;n<9;n++){
    const fly=document.createElement('img');fly.src=icons[0];fly.alt='';fly.className='sk-fly';place(fly,812,y+42,36,36);page.append(fly);
    const move=fly.animate?.([{},{left:'5%',top:'6.5%',transform:'rotate(360deg)'}],{duration:520,delay:n*55,easing:'cubic-bezier(.5,-.3,.6,1)',fill:'forwards'});
    const land=()=>{fly.remove();wallet.value=n===8?after:Math.round(before+(after-before)*(n+1)/9);purse.firstChild.paint();play('tick',false,1+n*.07);};
    if(move)move.onfinish=land;else land();
   }
   setTimeout(done,1200);
  },{text:'GET!',colors:GREEN,seed:291+i,size:46});
  b.classList.add('sk-pulse');
 });
 if(!rows.length)art(page,190,200,580,220,(c,w,h)=>{sticker(c,0,0,w,h,{...NOTE,seed:295});words(c,'ALL DONE!',w/2,86,100,w-40);say(c,'Every mission is complete.',w/2,166,28);});
 art(page,60,546,500,62,(c,w,h)=>say(c,`${claimed} / ${total} missions claimed`,w/2,h/2,24,{halo:true}));
 chip(page,600,544,300,66,'Back to weapons',()=>{play('page');back();},{glyph:'gun',text:'WEAPONS',seed:297,size:40});
}

export function controlsPage({ui,keys,play,back,rebind,reset}){
 const page=sheet(ui,'Controls');
 title(page,'CONTROLS');backArrow(page,()=>{play('page');back();});
 art(page,44,120,420,470,(c,w,h)=>{
  sticker(c,0,0,w,h,{...NOTE,seed:301,r:8,rim:6});tape(c,w/2,0,120,26,.03,6);words(c,'TOUCH',w/2,44,60,w-60);
  // A sideways phone: left half jumps, right half fires.
  sticker(c,30,92,w-60,224,{fill:'#26415c',stroke:'#35597c',seed:303,r:30,rim:4});
  sticker(c,56,108,w-112,192,{fill:'#fbf8ea',stroke:'#dcebf2',seed:305,r:8,rim:0});
  ink(c,[[w/2,114],[w/2,294]],3,'#8aa5bb');
  picture(c,'icons/CHR_Jump_05.png',132,180,76,90);picture(c,'icons/CHR_RunNGun_01.png',w-132,180,92,90);
  words(c,'JUMP',132,262,46,130);words(c,'FIRE',w-132,262,46,130);
  say(c,'Tap the left side to jump.',w/2,356,23);say(c,'Tap the right side to fire.',w/2,390,23);say(c,'Tap jump again to double jump.',w/2,424,23);
 });
 art(page,490,120,426,470,(c,w,h)=>{
  sticker(c,0,0,w,h,{...PALE,seed:311,r:8,rim:6});tape(c,w/2,0,120,26,-.03,9);words(c,'KEYBOARD',w/2,44,60,w-60);
  ['JUMP','FIRE','PAUSE'].forEach((t,i)=>words(c,t,88,129+i*92,44,140));
  say(c,'Tap a key, then press the new one.',w/2,372,20,{color:'#2d5d86'});
 });
 let listening=null;const caps=new Map();
 ['jump','fire','pause'].forEach((action,i)=>{
  const name=action[0].toUpperCase()+action.slice(1);
  const b=inkButton(page,668,214+i*92,222,70,`Change ${name} key: ${keys[action]}`,()=>{
   play('scribble');listening=action;rebind(action);
   for(const [other,o]of caps){o.repaint();o.classList.toggle('sk-pulse',other===action);}
   status.textContent=`Press a key for ${name}. Escape cancels.`;
  },(c,w,h)=>{const on=listening===action;sticker(c,0,0,w,h,{...(on?GOLD:BLUE),seed:313+i*5,r:16,rim:5});words(c,on?'PRESS A KEY':keys[action],w/2,h/2+1,on?34:48,w-24);});
  caps.set(action,b);
 });
 const status=hidden(page,'p','Escape always pauses.');status.setAttribute('role','status');
 chip(page,578,512,250,66,'Reset',()=>{play('erase');reset();},{glyph:'eraser',text:'DEFAULTS',colors:CORAL,seed:331,size:38});
}

export function codesPage({ui,play,back,submit}){
 const page=sheet(ui,'Enter Code');page.classList.add('codes-screen');page.tabIndex=0;
 backArrow(page,()=>{play('page');back();});
 let entry='',wrong=false;
 art(page,270,26,420,590,(c,w,h)=>{sticker(c,0,0,w,h,{...PALE,seed:341,r:24,rim:8});tape(c,24,8,100,26,-.66,5);tape(c,w-24,8,100,26,.66,8);words(c,'ENTER CODE',w/2,56,80,w-60);});
 const slots=art(page,314,122,332,74,(c)=>{
  for(let i=0;i<4;i++){sticker(c,i*86,0,74,74,{...(wrong?CORAL:CREAM),seed:343+i,r:14,rim:4});if(entry[i])say(c,entry[i],i*86+37,40,46);else ink(c,[[i*86+20,54],[i*86+54,53]],4,'#8aa5bb');}
 });
 const status=hidden(page,'p','');status.setAttribute('role','status');
 const show=()=>{slots.firstChild.paint();status.textContent=[0,1,2,3].map(i=>entry[i]??'_').join(' ');};
 const press=key=>{
  wrong=false;
  if(key==='Clear'){entry='';play('erase');show();return;}
  if(key==='Delete'){entry=entry.slice(0,-1);play('toggleOff');show();return;}
  if(entry.length>=4)return;entry+=key;play('tick',false,.8+Number(key)*.06);show();
  if(entry.length<4||submit(entry))return;
  entry='';wrong=true;play('toggleOff');show();slots.classList.remove('sk-shake');void slots.offsetWidth;slots.classList.add('sk-shake');
 };
 ['1','2','3','4','5','6','7','8','9','Clear','0','Delete'].forEach((key,i)=>{
  const special=key.length>1;
  chip(page,314+(i%3)*114,216+Math.floor(i/3)*97,104,80,key,()=>press(key),{text:key==='Delete'?'BACK':key==='Clear'?'CLEAR':key,colors:special?CORAL:BLUE,seed:351+i,size:special?36:56});
 });
 page.addEventListener('keydown',e=>{if(/^[0-9]$/.test(e.key)){e.preventDefault();press(e.key);}else if(e.key==='Backspace'){e.preventDefault();press('Delete');}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();back();}});
 show();page.focus({preventScroll:true});
}
