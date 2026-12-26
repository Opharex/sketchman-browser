// Missions pay out the moment they are done. missionCheer remembers which ones still owe him a celebration.
export function payMission(save,mission){
 save.missionClaimed??=[];
 if(!mission||save.missionClaimed.includes(mission.id))return 0;
 save.missionClaimed.push(mission.id);save.coins+=mission.reward;
 (save.missionCheer??=[]).push(mission.id);
 return mission.reward;
}
// Anything finished before missions paid themselves and never collected.
export function payOwed(save,missions){return (save.completed||[]).reduce((sum,id)=>sum+payMission(save,missions[id]),0);}
// Takes everything waiting to be celebrated.
export function takeCheers(save,missions){const list=(save.missionCheer||[]).map(id=>missions[id]).filter(Boolean);save.missionCheer=[];return list;}
