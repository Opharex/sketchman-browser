import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {freshSave,normalizeSave} from '../dist/engine.js';
import {CLASSIC_MODE,BOMB_MODE,modeScoreRecord} from '../dist/game-modes.js';
import {missionDisplayRows,scoreboardForMode} from '../dist/progress-ui.js';
import {payMission,payOwed,takeCheers} from '../dist/mission-pay.js';
const game=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../dist/style.css',import.meta.url),'utf8');
test('Weapon selection exposes Missions and keeps selected weapon when returning',()=>{
 assert.match(game,/selectionBadges\(\{panel,rows:missionDisplayRows\(missions,save\)/);
 assert.match(game,/const backToWeapons=\(\)=>playSelect\(SELECTION_ORDER\[selectionIndex\]\)/);
 assert.match(css,/\.weapon-selection \.sk-badge/);
});
test('Game over and its mission recap keep every action without changing progress',()=>{
 const view=fs.readFileSync(new URL('../dist/game-over.js',import.meta.url),'utf8');
 for(const label of ['Menu','Retry','Shop','Weapons','Missions','Share score','Next'])assert.ok(view.includes("'"+label+"'"),label);
 assert.doesNotMatch(view,/save\./);
 assert.match(game,/missionRecap\(\{ui,rows:missionDisplayRows\(missions,save\)/);
});
test('Mission snapshot honors incomplete counts and completed rows',()=>{
 const s=freshSave();s.missionProgress={'0':15,'40':8,'80':1};s.completed=[40];
 const m=[];for(const [id,group,goal]of [[0,0,25],[40,1,100],[80,2,4]])
  m[id]={id,group,text:'Mission '+id,target:goal,reward:50,cumulative:false};
 const before=JSON.stringify(s);
 const rows=missionDisplayRows(m,s);
 assert.deepEqual(rows.map(r=>r.progress),[15,100,1]);
 assert.deepEqual(rows.map(r=>r.completed),[false,true,false]);
 assert.equal(JSON.stringify(s),before);
});
test('Separate leaderboard records persist without cross-mode leakage',()=>{
 const s=freshSave();s.best=450;s.scores=[modeScoreRecord(450,30,2,0)];
 s.modeRecords[BOMB_MODE]={best:750,scores:[modeScoreRecord(750,120,3,1)]};
 const loaded=normalizeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(scoreboardForMode(loaded,CLASSIC_MODE).best,450);
 assert.equal(scoreboardForMode(loaded,CLASSIC_MODE).scores[0].distance,450);
 assert.equal(scoreboardForMode(loaded,BOMB_MODE).best,750);
 assert.equal(scoreboardForMode(loaded,BOMB_MODE).scores[0].distance,750);
 assert.equal(scoreboardForMode(loaded,'invalid').mode.id,CLASSIC_MODE);
 assert.deepEqual(scoreboardForMode(freshSave(),BOMB_MODE).scores,[]);
});
test('Scores screen supports separate selectable modes and empty records',()=>{
 const view=fs.readFileSync(new URL('../dist/menu-pages.js',import.meta.url),'utf8');
 assert.match(view,/tabs\.setAttribute\('role','tablist'\)/);
 assert.match(game,/boardFor:id=>scoreboardForMode\(save,id\)/);
 assert.match(view,/panel\.replaceChildren\(\)/);
 assert.match(view,/if\(!records\.length\)/);
});

test('A finished mission pays once, and waits to be celebrated once',()=>{
 const s=freshSave(),m={id:0,group:0,reward:50};
 assert.equal(payMission(s,m),50);assert.equal(payMission(s,m),0);assert.equal(s.coins,50);
 const kept=normalizeSave(JSON.parse(JSON.stringify(s)));assert.deepEqual(takeCheers(kept,[m]),[m]);assert.deepEqual(takeCheers(kept,[m]),[]);
});
test('Rewards finished before auto-collect are paid, without paying collected ones again',()=>{
 const s=freshSave(),list=[{id:0,group:0,reward:50},{id:1,group:0,reward:100}];s.completed=[0,1];s.missionClaimed=[0];
 assert.equal(payOwed(s,list),100);assert.equal(payOwed(s,list),0);assert.deepEqual(takeCheers(s,list),[list[1]]);
});
