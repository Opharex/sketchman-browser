// Game Over, drawn from the APK's own IMM_GameOver panel and Missions card.
// Panel centre (480,300); every offset below is measured on the original art.
export const GAME_OVER_HITS=Object.freeze({
 // left, top, width, height on the 960x640 canvas
 menu:[200,322,160,190],retry:[390,312,185,200],shop:[592,322,165,190],
 next:[506,400,240,84]
});
const NAVY='#173f68';
function fit(ctx,value,x,y,size,width,color=NAVY,align='center'){
 ctx.font=`italic bold ${size}px 'Trebuchet MS',sans-serif`;ctx.textAlign=align;ctx.fillStyle=color;
 ctx.textBaseline='middle';ctx.fillText(String(value),x,y,width);ctx.textBaseline='alphabetic';
}
export function drawGameOver({ctx,draw,stats,hover}){
 draw('IMM_GameOver_01',480,300);
 fit(ctx,stats.total.toLocaleString(),553,143,30,150);
 fit(ctx,stats.coins.toLocaleString(),381,240,30,150);
 fit(ctx,stats.distance.toLocaleString()+'m',628,240,30,150);
 fit(ctx,stats.kills+(stats.kills===1?' enemy':' enemies'),381,269,18,200,'#3b6185');
 fit(ctx,stats.newBest?'New best!':'Best '+stats.best.toLocaleString()+'m',628,269,18,200,stats.newBest?'#b3201a':'#3b6185');
 if(stats.newBest)draw('IMM_NewBest_01',790,120,.85);
 const lit={menu:['IMM_GameOver_MenuON_01',276,474],retry:['IMM_GameOver_RetryON_01',480,474],shop:['IMM_GameOver_ShopON_01',668,474]}[hover];
 if(lit)draw(...lit);
}
export function drawMissionRecap({ctx,draw,rows,tally}){
 draw('MSN_MissionsDisplay_01',480,300);
 fit(ctx,tally,480,176,20,500,'#3b6185');
 if(!rows.length)fit(ctx,'All missions completed!',480,272,28,500);
 for(const [i,row]of rows.slice(0,3).entries()){
  const y=217+i*55;
  fit(ctx,row.text,224,y-9,21,400,NAVY,'left');
  fit(ctx,row.completed?'Complete! Collect in Missions':row.progress.toLocaleString()+' / '+row.target.toLocaleString(),224,y+14,16,340,row.completed?'#1d7a33':'#3b6185','left');
  fit(ctx,'+'+row.reward.toLocaleString(),708,y,22,90,NAVY,'right');
  draw('CON_Coin_01',732,y,.55);
 }
}
