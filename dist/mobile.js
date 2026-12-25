// Safari's visible viewport changes when its address bar or orientation changes.
// Phones held upright show the game turned a quarter, as the landscape-only app did.
let turned=0; // visible width in px while turned, otherwise 0
let tapped=false; // the page opens upright and only turns once the player touches it
export function allowTurn(){tapped=true;}
export function fitViewport(root,view=window){
 const viewport=view.visualViewport;
 const width=viewport?.width||view.innerWidth,height=viewport?.height||view.innerHeight;
 turned=tapped&&view.matchMedia?.('(pointer:coarse)').matches&&height>width?width:0;
 root.classList?.toggle('turned',!!turned);
 root.style.setProperty('--viewport-width',`${turned?height:width}px`);
 root.style.setProperty('--viewport-height',`${turned?width:height}px`);
}
// Screen coordinates to the game's own left-to-right, top-to-bottom ones.
export function localPoint(x,y){return turned?{x:y,y:turned-x}:{x,y};}
export function localRect(element){
 const r=element.getBoundingClientRect();
 return turned?{left:r.top,top:turned-r.right,width:r.height,height:r.width}:{left:r.left,top:r.top,width:r.width,height:r.height};
}
// Track each finger independently. A jump finger lifting must not release fire.
export function bindTouchControls(surface,{active,press,move,release},view=window){
 const start=e=>{
  if(!active(e))return;
  e.preventDefault();const r=localRect(surface);
  for(const t of e.changedTouches){const at=localPoint(t.clientX,t.clientY);press(`touch:${t.identifier}`,at.x<r.left+r.width/2,at.y);}
 };
 const drag=e=>{for(const t of e.changedTouches)move?.(`touch:${t.identifier}`,localPoint(t.clientX,t.clientY).y);};
 view.addEventListener('touchmove',drag,{passive:true});
 const end=e=>{for(const t of e.changedTouches)release(`touch:${t.identifier}`);};
 surface.addEventListener('touchstart',start,{passive:false});
 view.addEventListener('touchend',end);view.addEventListener('touchcancel',end);
 return ()=>{surface.removeEventListener('touchstart',start);view.removeEventListener('touchmove',drag);view.removeEventListener('touchend',end);view.removeEventListener('touchcancel',end);};
}
