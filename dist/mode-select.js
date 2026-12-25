// Game mode cards, built from the same card artwork and layout as Weapon Selection.
import {GAME_MODES,BOMB_MODE} from './game-modes.js?v=bomb-boss-bounty-01';
export const MODE_TITLES=Object.freeze({classic:'mode-art/title-classic.png',[BOMB_MODE]:'mode-art/title-bombs.png'});
// PLS_WeaponBase_01 with the baked Fire Rate / Power labels painted out.
export const MODE_CARD='mode-art/card.png';
export const MODE_TITLE_PREFIX='MODE_TITLE_';
const LINES={classic:['The original Sketchman.','Run, jump and blast away!'],[BOMB_MODE]:['Every obstacle is a floating mine.','Survive the chaos!']};
const frame=(prefix,t,ms,count)=>prefix+String(Math.floor(Math.max(0,t)*1000/ms)%count+1).padStart(2,'0');
function picture(mode,t,at){
 if(mode.id===BOMB_MODE){
  // three mines, each bobbing to its own beat
  for(const [i,[dx,dy,s]]of [[-118,22,.85],[8,-4,1.3],[126,30,.75]].entries()){
   at('SCN_Shadow_01',dx-4,88,.6*s);at(frame('HAZ_AirMine_',t+i*.07,128,2),dx,dy+Math.sin(t*2.6+i*2)*7,s);
  }
  return;
 }
 at('SCN_Shadow_01',-88,75);at(frame('CHR_RunNGun_',t,29,17),-85,16);
 at('SCN_Shadow_01',52,75,.9);at('HAZ_Crate_01',52,36,.85);
 at('SCN_Shadow_01',130,75,.85);at('HAZ_Barrel_01',130,38,.85);
}
export function drawModeSelection({index,position=index,save,t,draw,text,number,card,title}){
 draw('PLS_YouHave_01',480,45);number(Math.floor(save.coins).toLocaleString(),490,9,134,40,24,'#173f68');
 draw('PLS_DescriptionBase_01',480,614.4);
 for(const [n,mode]of GAME_MODES.entries()){
  if(Math.abs(n-position)>1.5)continue;
  const scale=Math.max(.5,1-Math.abs(n-position)*.5),x=480+(n-position)*450,y=290;
  const at=(name,dx,dy,s=1,alpha=1)=>draw(name,x+dx*scale,y+dy*scale,s*scale,false,alpha);
  card(x,y,scale);title(mode,x,y-160*scale,scale);
  picture(mode,t,at);
  at('PLS_Coin_01',-175,147);
  number(mode.bossReward.toLocaleString()+' per boss',x-140*scale,y+130*scale,150*scale,35*scale,24*scale,'#fff');
  at('PLS_PlayerSelection_Select_01',120,145);
 }
 const lines=LINES[GAME_MODES[Math.max(0,Math.min(GAME_MODES.length-1,Math.round(position)))].id];
 text(lines[0],480,575,22,'#173f68','center');text(lines[1],480,604,22,'#173f68','center');
 draw('IMM_BackButton_01',68,585);
}
