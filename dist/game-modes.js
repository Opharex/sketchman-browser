// Shared, extensible game-mode registry. Modes alter *resolved* obstacle
// entities only, never the original pattern director, random stream or events.
export const CLASSIC_MODE='classic';
export const BOMB_MODE='oops_all_bombs';
export const ERASER_MODE='the_eraser';
export const BOSS_RUSH='boss_rush',PAGE_MODE='page_turner',POTATO_MODE='hot_potato',INK_MODE='ink_shortage',DOODLE_MODE='doodle_storm';
export const GAME_MODES=Object.freeze([
 Object.freeze({
  id:CLASSIC_MODE,name:'CLASSIC',
  description:'The original Sketchman experience.',
  previewSprites:Object.freeze(['CHR_RunNGun_01','HAZ_Crate_01','HAZ_Barrel_01']),
  obstacleReplacement:null,
  bossCoins:22, // The original boss drop (44 with Blood); values roll like any coin.
  bossCoinTotal:null,
  bossRewardLabel:'22 coins per boss'
 }),
 Object.freeze({
  id:BOMB_MODE,name:'OOPS ALL BOMBS',
  description:'Every obstacle is a floating mine. Survive the chaos!',
  previewSprites:Object.freeze(['HAZ_AirMine_01']),
  obstacleReplacement:5, // Original floating air mine with native effects and damage.
  bossCoins:22,
  bossCoinTotal:100, // The dropped coins are worth exactly this much.
  bossRewardLabel:'100 per boss'
 }),
 Object.freeze({
  id:ERASER_MODE,name:'THE ERASER',
  description:'A giant eraser is rubbing out the page. Leap the gaps, dodge the swipes!',
  previewSprites:Object.freeze(['CHR_Jump_05']),
  obstacleReplacement:null,
  eraser:true, // Adds the gaps and swipes of eraser-course.js between patterns.
  bossCoins:50, // Fifty plain coins, worth exactly 50.
  bossCoinTotal:50,
  bossRewardLabel:'50 coins per boss'
 }),
 Object.freeze({
  id:BOSS_RUSH,name:'BOSS RUSH',
  description:'Boss after boss after boss. Grab one of three powerups between fights!',
  previewSprites:Object.freeze(['CHR_RunNGun_01']),
  obstacleReplacement:null,
  rule:'bossRush', // mode-rules.js
  metric:'bosses', // Ranked by bosses beaten, not metres.
  bossCoins:30,
  bossCoinTotal:30,
  bossRewardLabel:'30 coins per boss'
 }),
 Object.freeze({
  id:PAGE_MODE,name:'PAGE TURNER',
  description:'Every page has its own rule. Watch the corner: it curls before it turns!',
  previewSprites:Object.freeze(['CHR_Jump_05']),
  obstacleReplacement:null,
  rule:'pages', // mode-rules.js
  bossCoins:50,
  bossCoinTotal:50,
  bossRewardLabel:'50 coins per boss'
 }),
 Object.freeze({
  id:POTATO_MODE,name:'HOT POTATO',
  description:'A new random weapon every 15 seconds. Use it while it is hot!',
  previewSprites:Object.freeze(['CHR_RunNGun_01']),
  obstacleReplacement:null,
  rule:'potato', // mode-rules.js
  bossCoins:50,
  bossCoinTotal:50,
  bossRewardLabel:'50 coins per boss'
 }),
 Object.freeze({
  id:INK_MODE,name:'INK SHORTAGE',
  description:'Every attack uses up ink. Smash things to splash some back!',
  previewSprites:Object.freeze(['HAZ_Barrel_01']),
  obstacleReplacement:null,
  rule:'ink', // mode-rules.js
  bossCoins:50,
  bossCoinTotal:50,
  bossRewardLabel:'50 coins per boss'
 }),
 Object.freeze({
  id:DOODLE_MODE,name:'DOODLE STORM',
  description:'The course, with the odd sketch and sudden doodle storms. Smash a sketch unfinished for double coins!',
  previewSprites:Object.freeze(['HAZ_Crate_01']),
  obstacleReplacement:null,
  rule:'doodle', // mode-rules.js
  bossCoins:50,
  bossCoinTotal:50,
  bossRewardLabel:'50 coins per boss'
 })
]);
const modeIndex=new Map(GAME_MODES.map(mode=>[mode.id,mode]));
export function getGameMode(id){return modeIndex.get(id)||modeIndex.get(CLASSIC_MODE);}
// What a run in this mode is ranked by, and how that reads.
export const runScore=w=>w.mode.metric==='bosses'?w.bossCount:w.distance;
export function scoreText(id,n){n=Math.floor(n);return getGameMode(id).metric==='bosses'?n.toLocaleString()+(n===1?' boss':' bosses'):n.toLocaleString()+'m';}
export function gameModeName(id){return getGameMode(id).name;}
/**
 * Runs AFTER the standard hazard has spawned, so its original RNG usage,
 * spawn timing, pattern history, X position and source Y anchor are fixed.
 * For explicit pattern Y, preserve the original centerline, translating
 * only the bottom-aligned hitbox to the replacement hazard's height.
 * Original airborne hazards preserve their centerline. Floating replacements
 * are lifted where needed to keep their bottom clear of the ground.
 * No extra entities or random calls; each mine is a REAL air-mine hazard.
 */
export function substituteHazard(hazard,modeId,hazards,{explicitY=false,floor=492}={}){
 const mode=getGameMode(modeId);
 if(mode.obstacleReplacement==null)return hazard;
 const target=hazards[mode.obstacleReplacement];
 if(!target)throw new Error('Unknown game-mode hazard '+mode.obstacleReplacement);
 const bottom=hazard.y;
 const center=bottom-hazard.h/2;
 const naturalY=explicitY||hazard.air?center+target.h/2:bottom;
 // Some original grounded patterns have low centerlines; keep air mines airborne.
 const replacementY=target.air?Math.min(naturalY,floor-48):naturalY;
 // Preserve spawn scheduling and movement. Native air-mine stats automatically
 // select its own collision, damage, sound and explosion group.
 return {
  ...target,type:'hazard',id:target.id,x:hazard.x,y:replacementY,
  age:hazard.age??0,maxHp:target.hp,
  modeBomb:true,sourceObstacleId:hazard.id,
  spawnCenterY:center,spawnX:hazard.x
 };
}
export function modeScoreRecord(distance,coins,kills,weapon,date=new Date().toISOString()){
 return {distance:Math.floor(distance),coins,kills,weapon,date};
}
