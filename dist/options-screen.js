// The Options page, with its "start fresh?" and "how to play" cards.
import {INK,RED,ICONS,art,inkButton,backArrow,sheet,place,painting,sticker,tape,words,ink,cross,tick,seeded} from './sketch-ui.js?v=sketch-01';

const BLUE={fill:'#1c8fe6',stroke:'#63cbf8'},PALE={fill:'#cfeafb',stroke:'#ffffff'},NOTE={fill:'#ffe27a',stroke:'#fff3bd'},
 SKY={fill:'#2aa4ee',stroke:'#7ad6fb'},GREY={fill:'#a9b7c2',stroke:'#cbd5dc'},CORAL={fill:'#e8584c',stroke:'#f9948a'},CREAM={fill:'#fbf7e8',stroke:'#efe8cf'};

const icon=(c,name,x,y,scale=1)=>{c.save();c.translate(x,y);c.scale(scale,scale);ICONS[name](c);c.restore();};
// A wide button: doodle on the left, lettering beside it.
const labelled=(name,text,colors,seed)=>(c,w,h)=>{sticker(c,0,0,w,h,{...colors,seed,r:16,rim:5});icon(c,name,46,h/2,.72);words(c,text,(w+74)/2,h/2+1,Math.min(46,h*.62),w-96);};

export function optionsScreen({ui,settings,change,play,back,controls,about,exportSave,importSave,reset}){
 const page=sheet(ui,'Options');
 art(page,260,24,440,76,(c,w)=>{words(c,'OPTIONS',w/2,40,104,430);});
 backArrow(page,()=>{play('page');back();});

 // Sound card
 art(page,44,122,470,348,(c,w,h)=>{sticker(c,0,0,w,h,{...PALE,seed:11,hatch:.6});tape(c,62,2,92,24,-.3,4);tape(c,w-58,4,92,24,.28,9);words(c,'VOLUME',72,312,38,128);});
 for(const [id,label,x]of [['music','Music',76],['sound','Sound',294]]){
  const b=inkButton(page,x,150,188,194,label,()=>{
   const on=!settings[id];
   if(!on)play('toggleOff',true);
   change(id,on);
   if(on)play('toggleOn',true);
   refresh();
  },(c,w,h)=>{
   const on=settings[id];
   sticker(c,0,0,w,h,{...(on?BLUE:GREY),seed:id==='music'?21:29,r:24});
   icon(c,id,w/2+(id==='sound'?4:0),66,1.25);
   if(!on)cross(c,w/2,66,38);
   words(c,label,w/2,140,58,w-20);
   words(c,on?'ON':'OFF',w/2,176,30,w-40);
  });
  const refresh=()=>{b.repaint();b.setAttribute('aria-pressed',String(settings[id]));b.setAttribute('aria-label',label+' '+(settings[id]?'on':'off'));};
  refresh();
 }
 volumeSlider(page,76,412,406,44,settings,change,play);

 // Game card, a yellow sticky note
 art(page,540,122,376,348,(c,w,h)=>{sticker(c,0,0,w,h,{...NOTE,seed:33,r:6,hatch:.5});tape(c,w/2,0,128,28,.03,6);words(c,'GAME',w/2,42,56);});
 const shake=inkButton(page,566,200,324,78,'Screen shake',()=>{
  change('shake',!settings.shake);play(settings.shake?'toggleOn':'toggleOff');shake.repaint();shake.setAttribute('aria-pressed',String(settings.shake));
  if(settings.shake){shake.classList.remove('sk-rattle');void shake.offsetWidth;shake.classList.add('sk-rattle');}
 },(c,w,h)=>{
  sticker(c,0,0,w,h,{...CREAM,seed:41,r:16,rim:5});icon(c,'shake',52,h/2,.8);words(c,'SHAKE',w/2+2,h/2+1,44,150);
  const x=w-66,y=h/2-22;ink(c,[[x,y+2],[x+43,y],[x+45,y+43],[x+2,y+45]],4,INK,true,'#fff');
  if(settings.shake)tick(c,x+25,y+19,23);
 });
 shake.setAttribute('aria-pressed',String(settings.shake));
 inkButton(page,566,292,324,74,'Controls',()=>{play('scribble');controls();},labelled('keys','CONTROLS',SKY,51));
 inkButton(page,566,380,324,74,'How to play',()=>{play('page');about();},labelled('help','HOW TO PLAY',SKY,57));

 // Save file strip
 art(page,44,500,872,106,(c,w,h)=>{sticker(c,0,0,w,h,{...CREAM,seed:61,r:14});tape(c,4,16,70,22,-.9,12);words(c,'SAVE FILE',94,h/2,38,150);
  ink(c,[[184,18],[181,h/2],[185,h-18]],3,'#8fa7b8');});
 inkButton(page,246,518,196,70,'Export save',()=>{play('scribble');exportSave();},labelled('save','EXPORT',BLUE,71));
 inkButton(page,462,518,196,70,'Import save',()=>{play('scribble');importSave();},labelled('load','IMPORT',BLUE,77));
 inkButton(page,694,518,200,70,'Reset all',()=>{play('page');reset();},labelled('eraser','RESET',CORAL,83));
}

// A pencil-drawn volume bar; a real range input on top keeps it accessible.
function volumeSlider(page,x,y,w,h,settings,change,play){
 const box=place(document.createElement('label'),x+132,y-2,w-132,h+4);box.className='sk-slider';
 const canvas=painting(w-132,h+4,(c,bw,bh)=>{
  const v=settings.volume,n=14,gap=(bw-18)/n;
  for(let i=0;i<n;i++){
   const k=i/(n-1),bar=12+k*(bh-14),bx=4+i*gap;
   const lit=v>0&&i<Math.max(1,Math.round(v*n));
   ink(c,[[bx,bh-bar],[bx+gap-6,bh-bar-2],[bx+gap-5,bh-1],[bx+1,bh]],3,INK,true,lit?(i>10?'#ff8b3d':'#1c8fe6'):'#fffdf3');
  }
 });
 const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.05;input.value=settings.volume;input.setAttribute('aria-label','Volume');
 let last=0;
 input.oninput=()=>{change('volume',Number(input.value));canvas.paint();const now=performance.now();if(now-last>70){last=now;play('tick',false,.8+Number(input.value)*.6);}};
 input.onchange=()=>{play('toggleOn');};
 box.append(canvas,input);page.append(box);
}

export function resetScreen({ui,play,cancel,confirm}){
 const page=sheet(ui,'Start fresh?');
 art(page,190,92,580,456,(c,w,h)=>{
  sticker(c,0,0,w,h,{...CREAM,seed:91,r:14});tape(c,30,6,110,28,-.62,5);tape(c,w-30,6,110,28,.62,8);
  words(c,'START FRESH?',w/2,66,88,w-60);
  icon(c,'eraser',w/2,158,1.5);
  c.fillStyle=INK;c.textAlign='center';c.font="bold 23px 'Comic Sans MS','Chalkboard SE','Comic Neue',cursive";
  ['This rubs out your coins, weapons, powerups,','missions, scores, codes and chosen skin.','Sound and control settings stay.'].forEach((t,i)=>c.fillText(t,w/2,236+i*31));
  c.fillStyle=RED;c.fillText('It cannot be undone.',w/2,340);
 });
 const note=document.createElement('p');note.className='sk-sr';note.textContent='This erases your coins, weapons, powerups, missions, scores, codes and chosen skin. Your sound and control settings stay. It cannot be undone.';page.append(note);
 inkButton(page,226,454,240,70,'Cancel',()=>{play('page');cancel();},(c,w,h)=>{sticker(c,0,0,w,h,{...BLUE,seed:95});words(c,'KEEP IT',w/2,h/2+1,48,w-30);});
 inkButton(page,494,454,240,70,'Yes, reset everything',()=>{play('erase');confirm();},(c,w,h)=>{sticker(c,0,0,w,h,{...CORAL,seed:97});icon(c,'eraser',44,h/2,.7);words(c,'ERASE ALL',(w+62)/2,h/2+1,46,w-90);});
}

export function aboutScreen({ui,play,back,icons,jumpKey,fireKey}){
 const page=sheet(ui,'How to play');
 art(page,230,22,500,78,(c,w)=>words(c,'HOW TO PLAY',w/2,40,100,w));
 backArrow(page,()=>{play('page');back();});
 const cards=[
  ['CHR_Jump_05','JUMP',['Tap JUMP or press '+jumpKey+'.','Tap again in mid-air','to jump once more.']],
  ['CHR_Glide_01','GLIDE',['After two jumps, press','a third time and hold','to slow your fall.']],
  ['CHR_RunNGun_01','FIRE',['Hold FIRE or '+fireKey+'.','Shoot red obstacles,','enemies and bullets.']],
  ['CON_Coin_01','UPGRADE',['Collect coins and finish','missions to unlock','weapons and powerups.']]
 ];
 cards.forEach(([frame,title,lines],i)=>{
  const x=46+(i%2)*444,y=124+Math.floor(i/2)*228;
  const image=new Image();
  const card=art(page,x,y,424,206,(c,w,h)=>{
   sticker(c,0,0,w,h,{...(i===0||i===3?PALE:NOTE),seed:101+i*7,r:12,hatch:.45});tape(c,w/2,0,100,24,(seeded(i+2)()-.5)*.2,i+3);
   if(image.complete&&image.naturalWidth)c.drawImage(image,4,46,128,128);
   words(c,title,270,46,54,260);
   c.fillStyle=INK;c.textAlign='center';c.font="bold 21px 'Comic Sans MS','Chalkboard SE','Comic Neue',cursive";
   lines.forEach((t,n)=>c.fillText(t,270,100+n*31,270));
  });
  image.onload=()=>card.firstChild.paint();image.src=icons(frame);
  const text=document.createElement('p');text.className='sk-sr';text.textContent=title+'. '+lines.join(' ');page.append(text);
 });
 const note=document.createElement('p');note.className='sk-foot';note.textContent='Super Sketchman: hold Jump to fly up, release to drop. P or Esc pauses.';page.append(note);
}
