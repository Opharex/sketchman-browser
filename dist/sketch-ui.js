// Hand-inked notebook pieces for the Options and Skins screens. Everything is laid
// out on the game's 960x640 page and painted at twice that size for sharp phones.
import {menuLettering} from './menu-lettering.js?v=preloaded-menus';

export const INK='#10355f',RED='#d5362f';
const SCALE=2;

// Repeatable jitter, so a repainted button keeps the same pencil strokes.
export function seeded(seed){let a=seed>>>0||1;return ()=>{a^=a<<13;a>>>=0;a^=a>>>17;a^=a<<5;a>>>=0;return a/4294967296;};}

function wobblyPath(c,x,y,w,h,r,rand,amp=1.6){
 const pts=[],side=(x0,y0,x1,y1)=>{const n=Math.max(2,Math.round(Math.hypot(x1-x0,y1-y0)/46));for(let i=0;i<=n;i++){const k=i/n,edge=i&&i<n?1:0;pts.push([x0+(x1-x0)*k+(rand()-.5)*amp*2*edge,y0+(y1-y0)*k+(rand()-.5)*amp*2*edge]);}};
 r=Math.min(r,w/2,h/2);
 side(x+r,y,x+w-r,y);const a=pts.length;side(x+w,y+r,x+w,y+h-r);const b=pts.length;side(x+w-r,y+h,x+r,y+h);const d=pts.length;side(x,y+h-r,x,y+r);
 c.beginPath();
 pts.forEach(([px,py],i)=>{
  if(!i)c.moveTo(px,py);
  else if(i===a)c.quadraticCurveTo(x+w,y,px,py);
  else if(i===b)c.quadraticCurveTo(x+w,y+h,px,py);
  else if(i===d)c.quadraticCurveTo(x,y+h,px,py);
  else c.lineTo(px,py);
 });
 c.quadraticCurveTo(x,y,pts[0][0],pts[0][1]);c.closePath();
}

// A die-cut sticker: soft shadow, white rim, ink outline and coloured-pencil fill.
export function sticker(c,x,y,w,h,{fill='#1e93e8',stroke='#57c3f7',r=18,seed=7,rim=6,hatch=.55}={}){
 const rand=seeded(seed);
 c.save();c.lineJoin=c.lineCap='round';
 wobblyPath(c,x+4,y+6,w,h,r,seeded(seed),1.4);c.fillStyle='#1b2a3a3d';c.strokeStyle='#1b2a3a3d';c.lineWidth=rim*2;c.stroke();c.fill();
 wobblyPath(c,x,y,w,h,r,seeded(seed),1.4);c.strokeStyle='#fffdf3';c.lineWidth=rim*2+3;c.stroke();c.fillStyle=fill;c.fill();
 c.save();c.clip();c.strokeStyle=stroke;c.globalAlpha=hatch;
 for(let k=-h;k<w;k+=9){c.lineWidth=3+rand()*5;c.beginPath();c.moveTo(x+k+rand()*6,y+h+4);c.lineTo(x+k+h*.62+rand()*14,y-4+rand()*h*.25);c.stroke();}
 c.restore();
 wobblyPath(c,x,y,w,h,r,seeded(seed),1.4);c.strokeStyle=INK;c.lineWidth=3.2;c.stroke();
 wobblyPath(c,x+1,y+1,w-2,h-1,r,seeded(seed+5),2.2);c.lineWidth=1;c.globalAlpha=.55;c.stroke();
 c.restore();
}

export function tape(c,x,y,w=86,h=24,angle=-.08,seed=3){
 const rand=seeded(seed);c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(-w/2,-h/2);c.lineTo(w/2,-h/2);
 for(let i=1;i<=5;i++)c.lineTo(w/2-(i%2)*6*rand()-1,-h/2+h*i/5);
 c.lineTo(-w/2,h/2);for(let i=4;i>=0;i--)c.lineTo(-w/2+(i%2)*6*rand()+1,-h/2+h*i/5);
 c.closePath();c.fillStyle='#f3e3a5c4';c.fill();c.strokeStyle='#b39c5a55';c.lineWidth=1;c.stroke();c.restore();
}

// The game's own title lettering, centred and shrunk to fit.
export function words(c,text,cx,cy,height,maxWidth=Infinity){
 const art=menuLettering(text);if(!art?.width)return;
 // The lettering sheet has generous margins, so small labels are boosted to stay readable on phones.
 const k=Math.min(height*(height<60?1.5:1.1)/art.height,maxWidth/art.width);
 c.drawImage(art,cx-art.width*k/2,cy-art.height*k/2,art.width*k,art.height*k);
}

export function ink(c,points,width=4,color=INK,close=false,fill=null){
 c.save();c.lineJoin=c.lineCap='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();
 if(fill){c.fillStyle=fill;c.fill();}c.strokeStyle=color;c.lineWidth=width;c.stroke();c.restore();
}

// White doodle icons with an ink edge, drawn around (0,0) in a box about 80 wide.
export const ICONS={
 music(c){
  const head=(x,y)=>{c.save();c.translate(x,y);c.rotate(-.35);c.beginPath();c.ellipse(0,0,16,12,0,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle=INK;c.lineWidth=4;c.stroke();c.restore();};
  ink(c,[[-12,-24],[34,-36],[34,-20],[-12,-8]],4,INK,true,'#fff');
  ink(c,[[-12,-22],[-12,26]],5);ink(c,[[34,-34],[34,16]],5);head(-25,27);head(21,18);
 },
 sound(c){
  ink(c,[[-38,-12],[-20,-12],[6,-36],[6,36],[-20,12],[-38,12]],4,INK,true,'#fff');
  for(const [r,w]of [[17,7],[31,6]]){c.save();c.lineCap='round';c.beginPath();c.arc(10,0,r,-.8,.8);c.strokeStyle=INK;c.lineWidth=w+5;c.stroke();c.strokeStyle='#fff';c.lineWidth=w;c.stroke();c.restore();}
 },
 shake(c){
  c.save();c.rotate(.2);ink(c,[[-14,-26],[14,-26],[14,26],[-14,26]],4,INK,true,'#fff');ink(c,[[-5,19],[5,19]],3);c.restore();
  for(const s of [-1,1]){ink(c,[[s*27,-20],[s*33,-9],[s*27,2],[s*33,13]],4);ink(c,[[s*40,-12],[s*44,-4],[s*40,6]],3);}
 },
 keys(c){
  for(const [x,y]of [[-13,-28],[-41,2],[-13,2],[15,2]]){ink(c,[[x,y],[x+26,y],[x+26,y+26],[x,y+26]],4,INK,true,'#fff');}
  ink(c,[[-6,-11],[0,-19],[6,-11]],3);
 },
 help(c){c.save();c.beginPath();c.arc(0,0,30,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle=INK;c.lineWidth=4;c.stroke();c.restore();words(c,'?',0,1,54);},
 save(c){ink(c,[[-32,6],[-32,30],[32,30],[32,6]],6);ink(c,[[-9,-30],[9,-30],[9,-6],[21,-6],[0,18],[-21,-6],[-9,-6]],4,INK,true,'#fff');},
 load(c){ink(c,[[-32,6],[-32,30],[32,30],[32,6]],6);ink(c,[[-9,18],[9,18],[9,-6],[21,-6],[0,-30],[-21,-6],[-9,-6]],4,INK,true,'#fff');},
 home(c){ink(c,[[-27,-2],[-27,30],[27,30],[27,-2]],4,INK,true,'#fff');ink(c,[[-38,2],[0,-32],[38,2]],11);ink(c,[[-38,2],[0,-32],[38,2]],5,'#fff');ink(c,[[-8,30],[-8,10],[8,10],[8,30]],4);},
 replay(c){
  for(const [w,color]of [[19,INK],[11,'#fff']]){c.save();c.lineCap='round';c.beginPath();c.arc(0,2,27,-.5,4.5);c.strokeStyle=color;c.lineWidth=w;c.stroke();c.restore();}
  ink(c,[[-22,-40],[6,-27],[-15,-6]],4,INK,true,'#fff');
 },
 play(c){ink(c,[[-20,-30],[30,0],[-20,30]],5,INK,true,'#fff');},
 cart(c){ink(c,[[-40,-26],[-27,-23],[-18,14],[24,14]],6);ink(c,[[-23,-15],[36,-15],[27,6],[-17,6]],4,INK,true,'#fff');for(const x of [-12,19]){c.save();c.beginPath();c.arc(x,27,7,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=4;c.strokeStyle=INK;c.stroke();c.restore();}},
 gun(c){ink(c,[[-34,-18],[34,-18],[34,-2],[2,-2],[-3,26],[-22,26],[-18,-2],[-34,-2]],4,INK,true,'#fff');ink(c,[[2,-2],[8,11],[-1,11]],3);},
 list(c){ink(c,[[-26,-32],[26,-32],[26,32],[-26,32]],4,INK,true,'#fff');for(const y of [-17,1,19]){tick(c,-13,y,7);ink(c,[[0,y+2],[17,y]],3);}},
 share(c){ink(c,[[-20,0],[20,-22]],6);ink(c,[[-20,0],[20,22]],6);for(const [x,y]of [[-22,0],[22,-24],[22,24]]){c.save();c.beginPath();c.arc(x,y,11,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=4;c.strokeStyle=INK;c.stroke();c.restore();}},
 menu(c){for(const y of [-18,0,18]){ink(c,[[-26,y],[26,y-1]],12);ink(c,[[-26,y],[26,y-1]],5,'#fff');}},
 eraser(c){
  c.save();c.rotate(-.55);ink(c,[[-32,-15],[8,-15],[8,15],[-32,15]],4,INK,true,'#f58f9a');ink(c,[[8,-15],[32,-15],[32,15],[8,15]],4,INK,true,'#fff');c.restore();
  ink(c,[[-22,31],[24,31]],3);ink(c,[[-8,24],[2,24]],3);
 }
};

export function cross(c,x,y,r,color=RED){ink(c,[[x-r,y-r*.8],[x+r*.2,y+r*.1],[x+r,y+r]],11,'#fffdf3');ink(c,[[x+r,y-r],[x,y],[x-r,y+r*.9]],11,'#fffdf3');ink(c,[[x-r,y-r*.8],[x+r*.2,y+r*.1],[x+r,y+r]],6,color);ink(c,[[x+r,y-r],[x,y],[x-r,y+r*.9]],6,color);}
export function tick(c,x,y,r,color='#1f9e4b'){const p=[[x-r,y],[x-r*.3,y+r*.7],[x+r,y-r*.8]];ink(c,p,r*.8,'#fffdf3');ink(c,p,r*.42,color);}

// ---- DOM helpers: place painted canvases and buttons by page coordinates ----
const pct=(v,of)=>(v/of*100)+'%';
export function place(node,x,y,w,h,pw=960,ph=640){Object.assign(node.style,{left:pct(x,pw),top:pct(y,ph),width:pct(w,pw),height:pct(h,ph)});return node;}
// Padding leaves room for the rim and shadow, which sit outside the shape.
export const PAD=14;
export function painting(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=(w+PAD*2)*SCALE;canvas.height=(h+PAD*2)*SCALE;canvas.className='sk-art';
 Object.assign(canvas.style,{left:pct(-PAD,w),top:pct(-PAD,h),width:pct(w+PAD*2,w),height:pct(h+PAD*2,h)});
 const c=canvas.getContext('2d');
 canvas.paint=()=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);c.setTransform(SCALE,0,0,SCALE,PAD*SCALE,PAD*SCALE);draw(c,w,h);};
 canvas.paint();return canvas;
}
export function art(parent,x,y,w,h,draw){const d=place(document.createElement('div'),x,y,w,h);d.className='sk-piece';d.append(painting(w,h,draw));parent.append(d);return d;}
export function inkButton(parent,x,y,w,h,label,onPress,draw){
 const b=place(document.createElement('button'),x,y,w,h);b.type='button';b.className='sk-button';b.setAttribute('aria-label',label);
 const canvas=painting(w,h,draw);b.repaint=canvas.paint;b.append(canvas);b.onclick=onPress;parent.append(b);return b;
}
export function backArrow(parent,onPress){
 const b=place(document.createElement('button'),858,24,76,74);b.type='button';b.className='sk-button sk-back';b.setAttribute('aria-label','Back');
 const im=document.createElement('img');im.src='shop-art/IMM_BackButton_01.png';im.alt='';b.append(im);b.onclick=onPress;parent.append(b);return b;
}
export function sheet(ui,label){const s=document.createElement('section');s.className='sk-page';s.setAttribute('aria-label',label);ui.append(s);return s;}

export const BLUE={fill:'#1c8fe6',stroke:'#63cbf8'},SKY={fill:'#2aa4ee',stroke:'#7ad6fb'},PALE={fill:'#cfeafb',stroke:'#ffffff'},NOTE={fill:'#ffe27a',stroke:'#fff3bd'},
 CREAM={fill:'#fbf7e8',stroke:'#efe8cf'},CORAL={fill:'#e8584c',stroke:'#f9948a'},GREEN={fill:'#2fae57',stroke:'#7edc96'},GOLD={fill:'#ffc62e',stroke:'#ffe48a'};
export function icon(c,name,x,y,scale=1){c.save();c.translate(x,y);c.scale(scale,scale);ICONS[name](c);c.restore();}
// Handwriting for body text and changing numbers.
export function say(c,value,x,y,size=22,{color=INK,align='center',max,halo=false}={}){
 c.save();c.font=`bold ${size}px 'Comic Sans MS','Chalkboard SE','Comic Neue',cursive`;c.textAlign=align;c.textBaseline='middle';
 if(halo){c.lineJoin='round';c.strokeStyle='#fffdf3';c.lineWidth=size*.22;c.strokeText(String(value),x,y,max);}
 c.fillStyle=color;c.fillText(String(value),x,y,max);c.restore();
}
// Draws a game picture once it has loaded, then repaints the piece that asked.
const pictures=new Map();
export function picture(c,src,x,y,w,h){
 let p=pictures.get(src);
 if(!p){p={image:new Image(),waiting:new Set()};pictures.set(src,p);p.image.onload=()=>{for(const canvas of p.waiting)canvas.paint?.();p.waiting.clear();};p.image.src=src;}
 if(p.image.complete&&p.image.naturalWidth){const k=Math.min(w/p.image.naturalWidth,h/p.image.naturalHeight);c.drawImage(p.image,x-p.image.naturalWidth*k/2,y-p.image.naturalHeight*k/2,p.image.naturalWidth*k,p.image.naturalHeight*k);}
 else p.waiting.add(c.canvas);
}
export const coin=(c,x,y,size=36)=>picture(c,'icons/CON_Coin_01.png',x,y,size,size);
// A sticker button with a doodle, lettering, or both side by side.
export function chip(parent,x,y,w,h,aria,onPress,{text,glyph,colors=BLUE,seed=5,size}={}){
 return inkButton(parent,x,y,w,h,aria,onPress,(c,bw,bh)=>{
  sticker(c,0,0,bw,bh,{...colors,seed,r:18,rim:5});
  const letter=size||Math.min(46,bh*.6);
  if(glyph&&text){icon(c,glyph,40,bh/2,Math.min(.72,bh/105));words(c,text,(bw+62)/2,bh/2+1,letter,bw-84);}
  else if(glyph)icon(c,glyph,bw/2,bh/2,Math.min(1.2,bh/84));
  else words(c,text,bw/2,bh/2+1,letter,bw-24);
 });
}
export function hidden(parent,tag,text){const n=document.createElement(tag);n.className='sk-sr';n.textContent=text;parent.append(n);return n;}
