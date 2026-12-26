import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {World,WEAPONS,FLOOR,PLAYER_X,entityBox} from '../dist/engine.js';
import {STAPLER,RULER,GLOVE,GIANT_TIME,staplerPose,rulerPose,glovePose,giantAt,stackLayout,twangRing,rulerTurn} from '../dist/desk-tools.js';
import {PARTS,SHEET,rulerPath} from '../dist/desk-art.js';
import {createBoss,BOSS_KINDS,bossTarget} from '../dist/boss.js';
import {SELECTION_ORDER,SELECTION_STATS,SELECTION_DESCRIPTIONS} from '../dist/player-select.js';import {SKINS} from '../dist/skins.js';
const FPS=[30,60,120],game=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const world=(weapon,o={})=>{const w=new World({weapon,seed:5,...o});w.spawnTimer=w.coinTimer=w.nextBoss=1e9;return w;};
const run=(w,s,fps=60)=>{for(let i=0;i<Math.round(s*fps);i++)w.update(1/fps);};
const press=(w,s,fps=60)=>{w.fireHeld=true;run(w,s,fps);w.fireHeld=false;w.update(1/fps);};
const put=(w,id,x,extra={})=>{w.spawn('hazard',id,x,FLOOR);return Object.assign(w.entities.at(-1),{moveSpeed:0},extra);};
const coins=w=>w.entities.filter(e=>e.type==='coin').length+(w.counts.GotCoin||0);
const fight=(weapon,kind='shotgun')=>{const w=world(weapon);w.boss=Object.assign(createBoss(0,kind),{x:720,y:412,phase:'fight',vulnerable:true,shoot:99});w.barrelTimer=1e9;return w;};
const volley=(w,x=300)=>{for(const vy of [-10,0,10])w.enemyBullets.push({x,y:420,vx:-300,vy,life:4,w:32,h:32,damage:16,sprite:'BUL_HeliBullet_01',source:'boss'});};
test('a tap staples up to three things on and never throws them',()=>{for(const fps of FPS){
 const w=world(12);for(let i=1;i<=3;i++){put(w,[0,2,1][i-1],[262,334,368][i-1]);press(w,.07,fps);run(w,.5,fps);assert.equal(w.tools.cover.length,i,`${fps}`);}
 assert.equal(w.counts.DestroyedStaticHazard,3);assert.equal(coins(w),9);assert.equal(w.hp,100);
 for(let i=0;i<12;i++){press(w,.12,fps);run(w,.4,fps);}assert.equal(w.tools.cover.length,3);assert.equal(w.counts.stapleLaunch,undefined);
 put(w,0,400);press(w,.07,fps);run(w,.4,fps);assert.equal(w.tools.cover.length,3,'a full stack still smashes what it bites');assert.equal(w.counts.DestroyedStaticHazard,4);}});
test('a quick tap that starts and ends between two frames still counts',()=>{for(const id of [12,13,14]){const w=world(id);put(w,0,255);w.shoot();run(w,.4);assert.equal(w.counts.DestroyedStaticHazard,1,WEAPONS[id].name);}});
test('only a full long press launches the cover, on letting go',()=>{for(const fps of FPS){
 const w=world(12);put(w,0,260);press(w,.07,fps);run(w,.5,fps);
 press(w,.42,fps);run(w,.5,fps);assert.equal(w.tools.cover.length,1,'let go too early');
 w.fireHeld=true;run(w,2,fps);assert.equal(w.tools.charge,1);assert.equal(w.tools.cover.length,1,'still holding');
 const a=put(w,2,560),b=put(w,8,760);w.fireHeld=false;run(w,.8,fps);assert.equal(w.tools.cover.length,0);assert.ok(a.dead&&b.dead);assert.equal(w.counts.stapleLaunch,1);assert.equal(w.tools.flung.length,0);}
 const w=world(12);put(w,0,260);press(w,.07);run(w,.5);w.fireHeld=true;run(w,1);w.fireHeld=false;w.cancelHold();run(w,1);assert.equal(w.tools.cover.length,1,'pausing launches nothing');});
test('the whole stack is worth exactly one hit, whatever its height',()=>{for(const fps of FPS)for(const n of [1,3]){
 const build=(w)=>{for(let i=0;i<n;i++){put(w,[0,1,2][i],[262,320,366][i]);press(w,.07,fps);run(w,.6,fps);}assert.equal(w.tools.cover.length,n);return w;};
 const w=build(world(12)),spikes=put(w,2,700,{moveSpeed:900});run(w,.9,fps);assert.ok(spikes.dead);assert.equal(w.hp,100);assert.equal(w.tools.cover.length,0);assert.equal(w.counts.coverBreak,1);
 const s=build(fight(12));volley(s,420);run(s,.8,fps);assert.equal(s.hp,100,'one volley is one hit');assert.equal(s.tools.cover.length,0);assert.equal(s.counts.coverBreak,1);volley(s,420);run(s,.8,fps);assert.ok(s.hp<100,'nothing left for the next');}});
test('it cannot be mashed: bites are spaced out',()=>{const w=world(12);for(let i=0;i<600;i++){w.fireHeld=i%4<2;w.update(1/60);}assert.ok(w.counts.stapleSnap>=16&&w.counts.stapleSnap<=19,`${w.counts.stapleSnap}`);});
test('the giant fist goes dead level; the jabs still aim',()=>{const w=world(14);put(w,4,560,{y:250});w.boss=null;w.tools.combo=2;press(w,.05);assert.equal(w.tools.act.name,'giant');assert.equal(w.tools.act.aim,0);run(w,1);assert.equal(w.targets().length,1,'it does not chase what is overhead');
 const b=fight(14),hp=b.boss.hp;b.tools.combo=2;press(b,.05);assert.equal(b.tools.act.aim,0);run(b,1);assert.equal(hp-b.boss.hp,GLOVE.boss.giant,'level is enough to reach him');
 const j=world(14);put(j,4,255,{y:400});press(j,.05);assert.ok(j.tools.act.aim<-5);run(j,.3);assert.equal(j.targets().length,0);});
test('dying drops the cover and leaves nothing behind',()=>{const w=world(12);put(w,0,260);press(w,.07);run(w,.5);w.hurt(1e6);assert.ok(w.dead);assert.equal(w.tools.cover.length,0);run(w,1);});
test('a short pull slaps; a long pull sends it smashing down the line',()=>{for(const fps of FPS){
 const w=world(13),a=put(w,0,255),far=put(w,0,640);press(w,.05,fps);run(w,.6,fps);assert.ok(a.dead);assert.ok(!far.dead);
 const v=world(13);v.fireHeld=true;run(v,.8,fps);assert.equal(v.tools.bend,1);run(v,2,fps);assert.equal(v.counts.rulerTwang,undefined,'he can wait as long as he likes');
 const line=[put(v,2,265),put(v,2,480),put(v,1,640),put(v,2,800)];v.fireHeld=false;run(v,.9,fps);assert.ok(line.every(e=>e.dead),`${fps}`);assert.equal(v.counts.DestroyedStaticHazard,4);assert.equal(v.tools.flung.length,0);}});
test('the ruler sends his own bullets back',()=>{const w=fight(13);w.fireHeld=true;run(w,.8);volley(w,290);run(w,.05);w.fireHeld=false;const hp=w.boss.hp;run(w,.9);assert.equal(w.hp,100);assert.equal(Math.round(hp-w.boss.hp),3*RULER.boss.shot[1]);});
test('pausing eases the ruler back without a twang',()=>{const w=world(13);w.fireHeld=true;run(w,.8);w.fireHeld=false;w.cancelHold();run(w,.5);assert.equal(w.tools.bend,0);assert.equal(w.counts.rulerTwang,undefined);});
test('two landed punches load the giant fist, a miss empties it',()=>{for(const fps of FPS){
 const w=world(14);for(let i=1;i<=2;i++){put(w,0,255);press(w,.05,fps);run(w,.4,fps);assert.equal(w.tools.combo,i);}
 const line=[put(w,2,420),put(w,1,600),put(w,8,850)];press(w,.05,fps);run(w,1,fps);assert.ok(line.every(e=>e.dead),`${fps}`);assert.equal(w.tools.combo,0);
 put(w,0,255);press(w,.05,fps);run(w,.4,fps);assert.equal(w.tools.combo,1);press(w,.05,fps);run(w,.4,fps);assert.equal(w.tools.combo,0);assert.equal(w.counts.comboLost,1);}});
test('the giant fist is drawn exactly where it connects, out and back',()=>{let last=null;for(let t=0;t<GIANT_TIME;t+=1/240){const f=giantAt(t,0,GLOVE.length);if(last)assert.ok(Math.abs(f.x-last.x)<34);last=f;}assert.ok(giantAt(GLOVE.wind+GLOVE.out,0,GLOVE.length).x>880);assert.ok(Math.abs(giantAt(GIANT_TIME,0,820).x-86)<2);});
test('each one can beat every boss, and barrels come to help',()=>{for(const id of [12,13,14])for(const kind of BOSS_KINDS){
 const w=world(id);w.boss=Object.assign(createBoss(1,kind),{x:720,y:412,phase:'fight',vulnerable:true});let t=0;
 for(;t<60&&w.boss;t+=1/60){w.hp=100;const near=w.targets().some(e=>e.x<275&&e.x>150)||w.enemyBullets.some(b=>b.x<300&&b.x>160),T=w.tools;
  if(id===13)w.fireHeld=!(T.bend>=1&&near);else if(id===12){const go=T.charge>=1;if(go&&w.grounded)w.jump();w.fireHeld=T.cover.length>=2&&(T.charge>0||!near)?!(go&&w.y<440):near&&!w.fireHeld;}else w.fireHeld=(near||T.combo>=2)&&!w.fireHeld;
  w.update(1/60);}
 assert.ok(!w.boss,`${WEAPONS[id].name} ${kind}`);assert.ok(t>4&&t<60,`${WEAPONS[id].name} ${kind} ${t.toFixed(1)}s`);assert.ok(w.counts.barrelDrop>=1);}});
test('in the air the ruler hits exactly what its drawn ring touches',()=>{const {cx,cy,rx,ry}=twangRing(0);for(let k=0;k<16;k++)for(const [out,hit]of [[-8,true],[8,false]]){
 const w=world(13);w.y=250;w.grounded=false;w.jumps=2;const a=k/16*2*Math.PI,e=put(w,0,0,{w:2,h:2,ox:0});e.x=PLAYER_X+cx+Math.cos(a)*(rx+out);e.y=w.y-64+cy+Math.sin(a)*(ry+out)+1;w.tools.begin('twang',{power:0,kind:2});w.tools.act.t=.06;w.tools.ruler(0,.04);assert.equal(!!e.dead,hit,`${k} ${out}`);}
 assert.ok(rulerTurn(.21)>320);});
test('every pose flows without a jump, at any charge',()=>{
 const step=(f,end,tag,lim)=>{let p=null;for(let t=0;t<end;t+=1/240){const q=f(t),v=[q.arm[1],q.lean,q.dx,q.open??(q.curve??0)*.25];if(p)v.forEach((n,i)=>assert.ok(Math.abs(n-p[i])<lim,`${tag} ${t.toFixed(3)} #${i} ${n-p[i]}`));p=v;}};
 step(t=>staplerPose({act:t<STAPLER.swing?'chomp':null,t,run:0}),.5,'chomp',14);step(t=>staplerPose({act:t<.5?'launch':null,t,charge:0,run:0}),.6,'launch',14);
 for(const power of [.2,.6,1])for(const kind of [0,2])step(t=>rulerPose({act:t<RULER.swing?'twang':null,t,power,kind,run:0}),.7,'twang',14);
 step(t=>rulerPose({bend:Math.min(1,t/.5),run:0}),.6,'bend',6);step(t=>glovePose({act:t<.3?'jab':null,t,run:0}),.4,'jab',12);step(t=>glovePose({act:t<GIANT_TIME+.22?'giant':null,t,run:0}),1,'giant',12);});
test('the bent ruler keeps its length and joins up',()=>{for(const curve of [-104,-30,0,50,70]){const p=rulerPath(0,0,0,curve);let d=6;for(let i=1;i<p.length;i++)d+=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y);assert.ok(Math.abs(d-107)<.01);}});
test('priced in order, described, and drawn in every skin',()=>{
 assert.equal(new Set(SELECTION_ORDER).size,WEAPONS.length);for(const a of [SELECTION_STATS,SELECTION_DESCRIPTIONS])assert.equal(a.length,WEAPONS.length);
 for(const id of [12,13,14]){const i=SELECTION_ORDER.indexOf(id),c=k=>WEAPONS[SELECTION_ORDER[k]].cost;assert.ok(c(i-1)<c(i)&&c(i)<c(i+1),WEAPONS[id].name);}
 for(const s of SKINS)assert.ok(fs.statSync(new URL(`../dist/desk/${s.id}.webp`,import.meta.url)).size>2e4,s.id);
 const last=Object.values(PARTS).at(-1);assert.equal(last.y+last.h*last.q,SHEET.height);assert.equal(Math.max(...Object.values(PARTS).map(p=>p.w*p.q)),SHEET.half);
 for(const [,f]of game.matchAll(/'(S_00(?:7[6-9]|8\d|9\d)_\w+)'/g))assert.ok(fs.existsSync(new URL(`../dist/assets/Sounds/Sfx/${f}.wav`,import.meta.url)),f);});
test('normal runs with each weapon stay healthy at every frame rate',()=>{const patterns=JSON.parse(fs.readFileSync(new URL('../dist/assets/normal-patterns.json',import.meta.url))).patterns;
 for(const id of [11,12,13,14])for(const mode of ['classic','oops_all_bombs','the_eraser'])for(const fps of FPS){const w=new World({weapon:id,seed:fps+id,patterns,mode,effects:{magnet:true,blood:true}});let R=7;
  for(let i=0;i<fps*110;i++){R=R*16807%2147483647;if(R%9===0)w.fireHeld=!w.fireHeld;if(R%41===0)w.jump();w.invincible=.05;if(R%997===0)w.cancelHold();w.update(1/fps);
   if(w.tools){assert.ok(w.tools.cover.length<=3&&w.tools.flung.length<40);for(const p of [...w.tools.cover,...w.tools.flung])assert.ok(Number.isFinite(p.x+p.y));}assert.ok(w.entities.length<140);}
  assert.ok(w.bossCount+!!w.boss>=1,`${id} ${mode}`);}});
test('charging is only heard on a real hold, and stops on letting go',()=>{for(const [id,sound]of [[11,'echoWind'],[12,'staplerWind'],[13,'rulerBend']])for(const fps of FPS){
 const w=world(id);put(w,0,255);press(w,.07,fps);run(w,.6,fps);w.counts={};
 for(let i=0;i<8;i++){press(w,.2,fps);run(w,.45,fps);}assert.equal(w.counts[sound],undefined,`${sound} on taps at ${fps}`);
 if(id<13)assert.ok(id===12?w.tools.cover.length:w.echoes.length);w.fireHeld=true;run(w,.5,fps);assert.equal(w.counts[sound],1);assert.equal(w.counts.chargeEnd,undefined);w.fireHeld=false;run(w,.05,fps);assert.equal(w.counts.chargeEnd,1,sound);}});
test('the stack is packed in one straight line and never drifts from the stapler',()=>{const w=world(12);for(let i=0;i<3;i++){put(w,[0,1,2][i],[262,320,366][i]);press(w,.07);run(w,.5);}assert.equal(w.tools.cover.length,3);const {at}=stackLayout(w.tools.cover);assert.ok(at[0]<at[1]&&at[1]<at[2]);
 w.jump();for(let i=0;i<70;i++){w.update(1/60);w.tools.cover.forEach((p,k)=>{assert.equal(p.x,at[k]);assert.equal(p.y,w.tools.cover[0].y);});assert.ok(Math.abs(w.tools.nod)<=.07);}});
test('the stapler launches dead straight, never at a target',()=>{for(const setup of [w=>put(w,4,620,{y:300}),w=>{w.boss=Object.assign(createBoss(0,'shotgun'),{x:720,y:412,phase:'fight',vulnerable:true,shoot:99});w.barrelTimer=1e9;}]){
 const w=world(12);put(w,0,260);press(w,.07);run(w,.5);setup(w);const hp=w.boss?.hp;press(w,.8);const p=w.tools.flung[0],y=p.y;assert.equal(p.vy,0);while(!p.done&&w.tools.flung.length){assert.equal(p.y,y);w.update(1/60);}assert.equal(w.boss?.hp,hp,'on the ground it passes under him');}});
test('biting into a burst takes all of it',()=>{for(const fps of FPS){const w=fight(12);for(let i=0;i<5;i++)w.enemyBullets.push({x:330+i*66,y:430,vx:-800,vy:0,life:3,w:20,h:12,damage:10});press(w,.05,fps);run(w,.8,fps);assert.equal(w.hp,100);assert.equal(w.tools.cover.length,1,`${fps}`);assert.equal(w.counts.coverBreak,undefined);}});
