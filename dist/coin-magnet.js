// Coin Magnet: a caught coin first hangs where it is, so a big drop can be admired, then the
// coins peel off one after another and curve into his hands. A caught coin always arrives.
export const MAGNET=Object.freeze({ahead:440,behind:300,hang:.16,stagger:.018,drift:12,flight:.20,pace:2100});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const inReach=(x,px)=>x>=px-MAGNET.behind&&x<=px+MAGNET.ahead;
// order is the coin's place in its drop; lines of coins on the road have none and come straight away.
export function catchCoin(e,speed){
 e.magnetized=true;const n=e.order??-1;e.pull={t:0,wait:n<0?.01:MAGNET.hang+n*MAGNET.stagger,drift:-Math.sign(speed)*Math.min(620,Math.abs(speed)),u:null,side:n%2?1:-1,bow:n<0?26:44+(n*37%50)};
}
// Moves the coin (its centre x, and y at its foot). Returns true once it is in his hands.
export function pullCoin(e,dt,tx,ty){
 const p=e.pull;
 if(p.u===null){
  // Slow from the road's speed to a stop in front of him, then wait its turn.
  const k=Math.exp(-MAGNET.drift*dt);e.x+=p.drift*(1-k)/MAGNET.drift;p.drift*=k;p.t+=dt;
  if(e.burst||p.t<p.wait)return false;
  p.u=0;p.x=e.x;p.y=e.y;p.v=p.drift;p.T=MAGNET.flight+Math.hypot(tx-e.x,ty-e.y)/MAGNET.pace;dt=0;
 }
 p.u=Math.min(1,p.u+dt/p.T);const u=p.u,k=u*u*(1.35-.35*u),dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy)||1,swell=Math.sin(Math.PI*u)**2,bow=swell*Math.min(p.bow,d*.3)*p.side,coast=p.v*u*p.T*(1-u)**2;
 e.x=p.x+dx*k+(-dy/d)*bow+coast;e.y=p.y+dy*k+(dx/d)*bow-swell*16;return u>=1;
}
// Drawn under a flying coin: fading copies along the way it came.
export function coinTrail(e,draw){
 const p=e.pull;if(!p){return;}const trail=e.trail??=[],last=trail.at(-1);if(p.u===null||p.u<.06)return;
 if(!last||Math.hypot(last[0]-e.x,last[1]-e.y)>5)trail.push([e.x,e.y]);if(trail.length>7)trail.shift();
 trail.forEach(([x,y],i)=>draw(x,y-e.h/2,.35+.5*i/7,.05+.32*(i+1)/7));
}
export function drawPickup(c,s){
 const u=s.t/.32;if(u>=1)return;const r=5+15*(1-(1-u)**2),w=(1-u)*4.5;c.save();c.translate(s.x,s.y);c.rotate(s.a);c.globalAlpha=clamp(1.5-1.5*u);
 for(const [fill,k]of [['#ffffff',1.35],['#ffc928',1]]){c.fillStyle=fill;c.beginPath();for(let i=0;i<8;i++){const a=i/4*Math.PI,l=i%2?w*k*.6:(r+2*k)*(k>1?1.1:1);c.lineTo(Math.cos(a)*l,Math.sin(a)*l);}c.closePath();c.fill();}c.restore();
}
