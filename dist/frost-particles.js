// Frost Runner only. Snow and ice shed from the runner and stream away behind,
// inked like the rest of the notebook art. Stateless and deterministic: no sprite
// mutation, collisions, input state, persistent emitters or allocations per particle.
export const FROST_EFFECT_VERSION='frost-inked-02';
const TAU=Math.PI*2;
const hash=(i,k)=>{const v=Math.sin(i*91.7+k*47.3)*43758.5453;return v-Math.floor(v);};
// Where particle i is in its life, and where that puts it behind the runner.
function drift(i,time,seconds,speed){
 const age=(time/seconds+hash(i,1))%1;
 return {age,x:4-hash(i,2)*30-age*speed*seconds,y:-44+hash(i,3)*92+age*(hash(i,4)*34-10)+Math.sin(age*7+i)*5,
  fade:Math.min(1,age*7)*Math.min(1,(1-age)*2.2)};
}
function inked(ctx,width,light){
 ctx.strokeStyle='#0d2f6e';ctx.lineWidth=width+2;ctx.stroke();
 ctx.strokeStyle=light;ctx.lineWidth=width;ctx.stroke();
}
function snowflake(ctx,x,y,r,spin){
 ctx.beginPath();
 for(let a=0;a<6;a++){
  const t=spin+a*TAU/6,c=Math.cos(t),s=Math.sin(t),mx=x+c*r*.6,my=y+s*r*.6;
  ctx.moveTo(x,y);ctx.lineTo(x+c*r,y+s*r);
  for(const side of[-.75,.75]){ctx.moveTo(mx,my);ctx.lineTo(mx+Math.cos(t+side)*r*.34,my+Math.sin(t+side)*r*.34);}
 }
 inked(ctx,1.5,'#f6fdff');
}
function shard(ctx,x,y,r,spin){
 const c=Math.cos(spin),s=Math.sin(spin),p=(a,b)=>[x+a*c-b*s,y+a*s+b*c];
 const tip=p(r*1.5,0),up=p(0,-r*.62),back=p(-r*1.1,0),down=p(0,r*.62);
 const face=(points,color)=>{ctx.beginPath();ctx.moveTo(...points[0]);for(const q of points.slice(1))ctx.lineTo(...q);ctx.closePath();ctx.fillStyle=color;ctx.fill();};
 face([tip,up,back,down],'#d9f6ff');ctx.strokeStyle='#0d2f6e';ctx.lineWidth=1.6;ctx.stroke();
 face([tip,back,down],'#5cbcf4');
}
function glint(ctx,x,y,r){
 ctx.beginPath();ctx.moveTo(x,y-r);
 ctx.quadraticCurveTo(x,y,x+r*.75,y);ctx.quadraticCurveTo(x,y,x,y+r);
 ctx.quadraticCurveTo(x,y,x-r*.75,y);ctx.quadraticCurveTo(x,y,x,y-r);
 ctx.closePath();ctx.strokeStyle='#2f7fd0';ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle='#ffffff';ctx.fill();
}
// layer 'back' goes under the runner, 'front' over it; leave it out to draw both.
export function drawFrostParticles(ctx,x,y,time,scale=1,layer){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineCap='round';ctx.lineJoin='round';
 if(layer!=='front'){
  // cold breath: soft puffs that swell as they are left behind
  for(let i=0;i<12;i++){
   const d=drift(i+40,time,.55,210);
   ctx.globalAlpha=d.fade*.30;ctx.fillStyle=i%3?'#a9e4ff':'#e8f9ff';
   ctx.beginPath();ctx.arc(d.x-6,d.y*.8+6,4+d.age*11,0,TAU);ctx.fill();
  }
  // wind streaks
  for(let i=0;i<4;i++){
   const d=drift(i+70,time,.42,300);
   ctx.globalAlpha=d.fade*.7;ctx.beginPath();ctx.moveTo(d.x-14,d.y);
   ctx.quadraticCurveTo(d.x-30,d.y+2,d.x-30-16*(1-d.age),d.y-1);
   ctx.strokeStyle='#5cbcf4';ctx.lineWidth=1.5;ctx.stroke();
  }
  for(let i=0;i<6;i++){
   const d=drift(i,time,.8+hash(i,5)*.4,130);
   ctx.globalAlpha=d.fade;snowflake(ctx,d.x-12,d.y,3.6+hash(i,6)*2.8,time*(1.2+hash(i,7))*(i%2?1:-1));
  }
  for(let i=0;i<7;i++){
   const d=drift(i+20,time,.6+hash(i,8)*.35,190);
   ctx.globalAlpha=d.fade;shard(ctx,d.x-16,d.y,(2.4+hash(i,9)*2)*(1-.35*d.age),time*5*(i%2?1:-1)+i);
  }
 }
 if(layer!=='back'){
  // ice catching the light
  for(let i=0;i<3;i++){
   const beat=time*1.5+i/3,n=Math.floor(beat),pulse=Math.sin((beat-n)*Math.PI);
   ctx.globalAlpha=Math.min(1,pulse*1.4);
   glint(ctx,-22+hash(n,i)*46,-36+hash(n,i+9)*82,6.5*pulse);
  }
 }
 ctx.restore();
}
