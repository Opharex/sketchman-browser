// Coin drops, recovered from TWeaponDispenser.a(x,y,count) and dragon.all in the APK.
// Coins leave the defeated actor's centre in rings, glide out and settle.
const DRAG=1.2; // px/ms lost per second (0.02 per 60 Hz update)
export function burstLayout(count,rand){
 const coins=[];let slots=Math.min(6,count),used=0,speed=380,step=360/slots;
 for(let i=0;i<count;i++){
  if(++used>slots){used=0;slots+=4;speed+=180;step=360/slots;}
  const angle=step*i*Math.PI/180;
  coins.push({speed:(speed+Math.floor(rand()*80))/1000-.01,kx:Math.cos(angle),ky:Math.sin(angle)});
 }
 return coins;
}
export function advanceBurst(e,dt){
 const b=e.burst,t=Math.min(dt,b.speed/DRAG),travel=1000*(b.speed*t-DRAG*t*t/2);
 e.x+=b.kx*travel;
 // the original keeps a flying coin's centre between y=100 and y=462
 e.y=Math.max(100,Math.min(462,e.y-e.h/2+b.ky*travel))+e.h/2;
 b.speed-=DRAG*t;if(b.speed<=1e-6)delete e.burst;
}
