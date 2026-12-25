// Shotgun rhythm shared by the simulation, the sounds and the boss figure.
export const BOSS_SHOT_SOUND='assets/Sounds/Sfx/S_0003_ShotgunFire.wav';
export const BOSS_COCK_SOUND='assets/Sounds/Sfx/S_0028_BossCockShotgun.wav';
export function bossShotTiming(interval){const scale=Math.min(1,Math.max(1/60,interval-1/60)/1.4);return {scale,pumpAt:.52*scale,duration:1.4*scale,soundRate:1/scale};}
