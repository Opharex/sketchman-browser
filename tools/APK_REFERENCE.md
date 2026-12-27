# APK reference audit — normal runs and animation

Reference: user-supplied `sketchman-1-0-5.apk` (Sketchman 1.0.5). This environment has no Android device, emulator, or Android execution service. No claim of live APK playtesting is made; the evidence below comes from its bytecode and assets. Browser runs and automated simulations validate the reimplementation.

## Separate the tutorial

`com.blitpop.dragon.s` invokes `aboard.b()` only for the first-run / explicit tutorial flag. `TWeaponDispenser.b(float)` advances its clock normally for standard play and by four times the elapsed milliseconds in tutorial mode. `the.b()` also skips purchased consumables while the tutorial flag is active. Normal gameplay must not inherit the tutorial's pacing or input prompts.

## Actual normal spawn sequence

`assets/SketchMan001.xma` is 749 records, each ten little-endian signed int32 fields. 101 markers (`event=5555`) delimit 100 timed patterns. `normal-patterns.json` preserves all event times and original arguments. `extract-patterns.py` reproduces it from the supplied APK.

The normal selector (`TWeaponDispenser.a()` / `.b()`) starts with counter 80, speed multiplier 1, coin interval 4. Initial difficulty patterns are 53–64, followed by 35–45, then 65–90, then 0–34. Coin interludes select 46–52 or 91–99. The interval increases after every coin interlude. Speed increases by 0.075 after each three pattern selections, capped at 4. The normal boss timer is 75 seconds, paused during a boss fight. The distance counter advances one metre per 100 ms.

The original default hazard / coin velocity is 0.43 pixels per ms multiplied by the current speed multiplier. The ground scroller moves 6.8 pixels per 60 Hz frame, scenery 4, foreground 6.9. The foreground is rendered after the actors. The scenery tile sequence starts Hills → Desert → West → Field → City → Sea → Tropical → West/Wall → Wall → Canyon → Ice, with the supplied transition tile at every fifth tile.

## Animation and registration

`framework.We.draw()` computes each frame's origin from its **untrimmed** width/height, then applies its saved trim offsets. It does not centre every independently cropped image. That was the source of the browser version's previous frame wobble.

`framework.re` derives frame duration using integer division of the declared clip time by its frame count. Restored clocks:

| State | Frames | Milliseconds per frame |
| --- | ---: | ---: |
| Unarmed / weapon run | 17 | 29 |
| First jump | 14 | 60 |
| Double-jump roll | 7 | 35 |
| Glide | 2 | 64 |
| Player death | 9 | 33 |
| Knife enemy idle / attack | 8 | 50 |
| Knife enemy death | 5 | 60 |
| Jet idle | 9 | 44 |
| Jet firing | 8 | 50 |
| Boss idle | 9 | 66 |
| Boss death | 8 | 50 |
| Shield | 3 | 85 |
| Saw | 2 | 48 |
| Mine | 2 | 128 |
| Death ray | 2 | 64 |
| Coin | 6 | 83, then 500 ms end pause |

`the.a(float)` chooses the first jump, then roll, then glide. `the.b(int)` returns to unarmed running between shots and to rolling when an airborne gun pose expires. Gun poses persist 400–600 ms by weapon. The ground death sequence uses frames 8, 7, then `CHR_DeadFloor_01`; enemies and bosses also retain their death frames instead of vanishing immediately.

The player's source centre is `(150, 428)` at ground level. Collision dimensions and render pivots are distinct. The health gauge is `(348, 534, 268, 34)`; the pause button is centred `(886, 69)`, jump `(144, 576)`, fire `(816, 576)`. `SCN_Background.jpg` is stored in a 1024-square texture, but only its original 960×640 rectangle is used. Scaling the full padded texture was another cause of the prior layout mismatch.

## Remaining limits

Boss movement/attack tactics, some projectile/effect behavior, exact enemy collision reactions, and tutorial scripting remain browser reimplementations. Original spawn data and animation registration/timing are recovered, but a side-by-side recording of later APK runs is still needed for visual verification against the running original.

## Jet movement correction

Two separate APK classes share the jet artwork. `impossible` (spawn type 7) updates position using `0.05 * elapsedMilliseconds`; its horizontal parameter is first divided by 1000. Thus `-4300` gives **-215 px/s**, before the difficulty multiplier, rather than -4300 px/s. Vertical input is an oscillation coefficient with that same 0.05 time factor; it is not a constant downward velocity. The optional horizontal sway is applied per fixed simulation tick. Negative fire flags suppress shooting, and enabled flying jets use a 1500 ms firing interval.

`vessels` (spawn type 10) travels between two source positions at `350 * difficultyMultiplier` px/s using 2D distance, stays completely stationary for the final argument's duration in milliseconds, then retraces the path to its entry point and despawns. Its hold duration does not shrink with difficulty. It fires during the hold, with the existing 200 ms wind-up. Generic world scrolling and decorative bobbing must not be added to the held position. Source zero-coordinate defaults are y=160..416 and destination x=144..864.

Regression tests use the actual type-7 and type-10 records, assert numerical speed and vertical bounds, measure stationary coordinates and retreat direction, and compare 30/60/120 FPS updates. Live APK execution remains unavailable.


## Obstacle destruction effects and sounds

Recovered from `through.a(int)`, `framework.all.c/d` and `framework.probed` in the supplied 1.0.5 APK. `tools/extract-destruction.py` reads the original .pag/.par definitions into `dist/destruction-data.js`: texture frame sizes, source offsets, particle counts, start/end colors, alpha midpoint, scale, velocity, rotation, spread, delays, lifetime and blend mode. The browser interpolates those values on a fixed 60 Hz particle clock, retaining the source renderer's per-update movement while keeping refresh rates consistent. This is recovered-code validation; no Android runtime was available.

| Obstacle | Original group | Destruction sound ID |
|---|---|---|
| Crate | G_BoxDest | 19 |
| Vertical spikes | G_SpikesVDest | 21 |
| Horizontal/reverse spikes | G_SpikesHDest | 21 |
| Saw | G_SawDest | 22 |
| Air mine | G_AirMineDest | 23 |
| Barrel shot | G_BarrelExplodeDest | 23 |
| Barrel player collision | G_BarrelCrashDest | 24 |
| Junk | G_JunkDest | 21 |
| Land mine | G_LandMineDest | 23 |
| Death ray | G_RayDest | 26 |

Nonlethal projectile impacts use wood sound 20, barrel sound 25, ray sound 27, or metal sound 10. Lethal hits use only the destruction sound, as in the source. Player collisions select the same destruction group except for barrel collisions, which tumble the intact barrel instead of using its blast. Enemy deaths use their smoke group and optional blood group, with explosion sound 15 instead of crate destruction. The existing barrel area-damage behavior remains, but does not add a second generic explosion visual/audio over its recovered effect.


## Boss encounter, projectile orientation, and damage bars

`dragon.and`, `and$re`, `TWeaponDispenser`, and `dragon.probed` define the jeep encounter. It starts at (-200,382), passes through (1200,382), then settles at (720,412). Each update approaches with gain 20/10000 per millisecond, capped at 10 pixels per axis. The port runs that movement at a fixed 60 Hz. The boss is invulnerable until the second waypoint is reached. Its gunman offset is (-100,-100), wheels are (-85,48) and (110,48), and bullet origin is (-160,-100); sprites now use their original scale.

This port uses 1200, then 2400, then 3600 for every later boss (`bossHealth`), at the owner's request. In the APK the first boss has 800 health and a 1750 ms volley interval; subsequent encounters add 300 health and shorten the interval by 250 ms, down to 250 ms. Projectile code applies the linear movement twice, yielding horizontal speeds 700/800/700 px/s. Source player-centre height bands <202, 202–358, and >358 select upward, level, or downward three-shot spreads. The first volley starts when combat begins. Enemy projectiles use the original BUL_HeliBullet sprite rotated into their velocity vector; jet muzzle placement follows the shooter's facing. Existing obstacles remain and keep moving during the entrance/fight; the director pauses new obstacle spawns.

Both flying (`impossible.w`) and hovering (`vessels.s`) jetpack enemies use exactly 50 health in the APK. This replaces the earlier user-requested 35-health one-shot override. Damage is not scaled with difficulty. Pistol/semi-auto (40 damage) and SMG (35 damage) need two projectile hits; weapons dealing at least 50 damage need one. The requested immediate removal of dead jet sprites remains. Damage bars use GPROP_DamageBar/Base art, remain hidden until damage, and follow live obstacles/enemies. Bars remain visible after the first hit per the user's requested behavior rather than the recovered one-second display timer. Boss health follows its gunman rather than appearing as a fixed HUD strip. Verification uses recovered APK code, simulation tests and browser rendering; no Android runtime is available here.


## Mobile shop presentation

`dragon.We` provides the six-category chooser and `TGameStore.b/a` the vertically scrolling catalog. The category screen now uses the supplied APK's STR_Categories_Back_01 artwork, with matching button regions and back control. The catalog follows the recovered category and weapon order with 150px rows at the original 960px logical width, original 128px item icons, STR_Splitter, STR_Buy/BuyBtn/Purchased, and STR_HUD coin counter/back artwork. `tools/extract-shop-art.py` restores original trimmed images into their full source dimensions for responsive DOM rendering. Weapon descriptions follow the recovered shop text.

Earned-coin purchases, weapon equipment and consumable stock/enabling retain the browser game's existing behavior. The Coins category displays original coin pack artwork with an earned-coins message; paid mobile IAP is not connected. Text remains accessible browser-rendered text rather than the APK bitmap font. Pointer and keyboard scrolling work independently of gameplay controls. Category and item lists were visually verified in the browser along with insufficient-funds feedback and back navigation.


## UI button audio

`up.b`, `We.b`, and `TGameStore.b/c` call sound ID 1 for main-menu selection, category selection/back, catalog back, successful purchases and insufficient-funds attempts. `framework.way.a(int)` resolves ID 1 as its first sound entry, S_0001_Click.wav. All active shop buttons now call the same existing audio player once at activation, including enable controls; purchase callbacks no longer play an extra click. HUD pause and browser fullscreen controls use the same click; jump/fire retain their gameplay sounds. Disabled purchased/equipped buttons do not activate audio. The original WAV bytes are retained and sound/volume preferences apply.


## Original pre-run player selection

`TILayer_PlayerSelect` defines a horizontal 10-card carousel in order 0,5,2,1,4,7,3,6,8,9. The browser now renders its original PLS_WeaponBase, description panel, title graphics, coin counter, lock/cost, Select/Unlock and Shop/Back artwork directly from the already loaded atlases. The recovered card centre is (480,290), neighboring card stride 450, preview offset (45,20), stat offsets (-122,-20) and (-122,70), title offset (0,-160), and action offset (120,145). Side cards use a reduced preview scale; button/keyboard/swipe browsing is bounded at the ends. Original source stat mark levels and armed 17-frame character previews are used, including Super and clone variants. Descriptions use the recovered two-line text.

Select on an owned weapon now equips it and starts the run, using its weapon sound as in the source. Unlock purchases keep the carousel open and reveal Select; failed purchases leave the balance untouched. The Shop return path restores the browsed weapon. The browser keeps accessible DOM controls above the canvas art, with visible desktop browsing arrows; text remains browser rendered. Tests verify original order, all atlas references and preview frames, and locked/owned art states. Browser checks covered insufficient coins, Shop return, browsing and starting a run.


## Carousel motion and source powerup scheduling

The selector now follows drag movement continuously, applies velocity-based release targeting, and eases to the target using TIOS_Swipe_Control's 0.01 × elapsed-ms factor and 2px snap cutoff. It runs on a fixed 60Hz clock for refresh-rate consistency; neighboring card positions and scales update continuously rather than jumping to the next card.

Normal-run powerup timing follows TWeaponDispenser's marker 5555 path. Its active counter starts at -20000ms with a 12000ms gate, making the first attempt at a pattern boundary after 32 active seconds. Each attempt resets that counter and adds 3000ms to the gate (15s, 18s, etc.). A five-way roll yields no item for 0/1, invincibility for 2, and health for 3/4. No-item attempts continue the adjacent source timeline pattern without advancing random-pattern difficulty counters. Spawned items create a 1500ms director pause, after which normal pattern selection resumes. Pickups start at x1160, random centre y140–449, travel horizontally at 430 × difficulty pixels/sec, and use source 96px collision bounds with 64px artwork. The active scheduler pauses during boss fights and spawning gaps; existing actors continue moving. Tutorial random powerups are suppressed as in the source flag.

## Customizable controls and themed controls menu

Default PC bindings are W jump, Space fire, and P pause; Escape remains a pause/cancel key. The controls menu is available on the home screen, Options and pause menu. Rebinding saves with existing version-1 progress and swaps conflicting assignments. Reset restores defaults. Touch controls keep their half-screen behavior. The menu uses original STR_BuyBtn blue artwork and the original S1_Dialogs22 glyph atlas/metrics, with layered red/white/navy outlines styled after the home-screen lettering. No system-font substitution is used for button labels. The atlas-label renderer was exercised with a local canvas render; browser verification was unavailable because automatic approval review hit the account usage limit. Unit tests cover default migration, remap persistence, conflicts, invalid input and save isolation, plus carousel and powerup timing.

## Original main-menu Options panel restored

The user's original Sketchman 1.0.5 APK contains a dedicated `IMM_Options_01` sprite in the `MMN_MainMenu` atlas (native size 520×344, trimmed 516×340). Its built-in title is **OPTIONS** in the game's original illustrated lettering, with two large graphic choices: Music (note) and Sound (speaker). The companion `IMM_Options_MusicON_01` and `IMM_Options_SoundON_01` sprite overlays contain cyan highlighted labels. These sprites are distinct from the separate `IMM_Ingame_Options_01.jpg` asset, which depicts the paused-game missions/retry/shop screen despite its filename.

The recreated Options screen now draws the real panel and ON overlays from the APK atlas, with transparent clickable regions aligned to the music/sound illustrations. Browser-only controls (volume, screen shake, key mapping, save export/import, and About) remain in a smaller extension below the original graphics. The original `IMM_BackButton_01` curved red arrow replaces the generic header X and appears in the upper-right on screens without an existing lower-left back control.

Weapon carousel browsing via prev/next or keyboard arrows/A/D no longer triggers navigation sound effects. Selecting an owned weapon continues to emit the appropriate `shoot` effect before the run starts. This is a requested browser behavior adjustment, not a claim about source APK browsing audio.

## Exact main-menu click boxes and in-place hover tint

The `IMM_MainMenu_01` source artwork in the original 1.0.5 APK lives in `MMN_MainMenu_1.png`; its 860×589 trimmed sprite is located at atlas (0,49), with untrimmed dimensions 968×648 and saved trim offset (55,18). The browser displays the untrimmed coordinate space at (35,13) with target size 890×596.

Measured blue-button pixel rectangles **in trimmed sprite coordinates**:

| Button | x | y | width | height |
| --- | ---: | ---: | ---: | ---: |
| Play | 271 | 309 | 317 | 111 |
| Shop | 296 | 416 | 266 | 94 |
| Scores | 576 | 435 | 272 | 73 |
| Tutorial | 302 | 511 | 256 | 69 |
| Options | 582 | 508 | 272 | 73 |

The HTML hitbox for each button is computed from exactly that sprite rectangle and the same render scale and offsets used to paint the sprite. Do **not** independently estimate percentages; it causes graphics-to-click misalignment.

The original APK also supplies separate `IMM_PlayON_01`, `IMM_ShopON_01`, `IMM_ScoresON_01`, `IMM_TutorialON_01` and `IMM_OptionsON_01` sprites. Their lettering and sizing differ from the embedded labels; blindly rendering them above the menu caused the displaced duplicate button seen in the user's screenshots.

The browser instead generates an offscreen copy of the **existing** menu artwork, recolors blue/cyan pixels in the five measured rectangles (dark by default, lighter on hover), and swaps those pixels at the exact source position. Red-and-white glyph pixels and the sprite alpha are preserved. It updates cached regions only when the hovered button changes. The browser-only Controls button uses the existing blank `STR_BuyBtn_01` and `STR_BuyBtnON_01` backgrounds beneath a separate unchanged sketchbook-font label.

The user supplied hover screenshots demonstrating the previously misaligned duplicate; the updated pixel bounding boxes and preserved red/white pixels were checked against extracted APK artwork. Live browser playtesting remains necessary to verify the rendered result.

## Weapons

From `com.blitpop.dragon.the` (stats, firing) and `dragon.That` (projectiles). Not compared against a running copy of the APK.

`dragon.the.b(int)` advances the shot timer once per update and again while fire is held, so held fire repeats at half the table interval.

| Weapon | Table ms | Speed px/s | Damage | Behaviour |
| --- | ---: | ---: | ---: | --- |
| Pistol | 600 | 1200 | 40 | Single bullet |
| Shotgun | 800 | 1200 | 55 | Three bullets, vy = -0.1 / 0 / 0.1 of speed |
| SMG | 250 | 1800 | 35 | Alternates 10px; sound every third shot |
| RPG | 800 | 1400 | 400 | Slight wobble; no splash radius |
| Bow | 1000 | 1400 | 250 | Gravity arc; bursts on hit or at 350ms into five 50-damage shards |
| Semi-Auto | 400 | 1200 | 40 | Alternates 3px |
| Homing | 1000 | 1000 | 400 | Seeks a target, else a random point ahead |
| Shockwaves | 900 | 1500 | 200 | After 150ms hits every foe with x 150-750, and the boss |
| Super | 1200 | 1500 | 200 | Three beams 30px apart; no piercing |
| Shadow Clone | 900 | 1500 | 50 | Three hitboxes (outer two invisible), pierce, damage every frame of contact |

Rechecked against `dragon.That` / `through`: bow shards are drawn as plain bullets; the outer clone hitboxes settle 60 px above and 40 px below; barrels do no area damage; homing has no right-hand target limit; Super Sketchman follows the finger (clamped y 110..428, gain 0.004 per ms) and hovers on release. Keyboard jump still flies it up and down. Obstacle durability (crate 50, barrel 130, junk 100, saw 200, air mine 100, mine 10, ray 60, spikes 400) matches. Bullets end at x 970 / y 522.

Obstacle boxes are the clip size times the `through.a` factors, shifted by its `d(x,0)` offset, and overlap the player box from `dragon.the` (run 64x110, jump 64x96, roll 60x54, glide/Super 96x48). Projectiles hit them as points.

Damage power-ups multiply bullet, arrow, beam and clone damage, not rockets, shockwaves or shards.
Not reproduced: the Super beam, shockwave muzzle and shadow trail particle emitters. Homing picks the first on-screen target rather than following the source's object-pool order.

The Boomerang (weapon ID 10) is not in the APK. It is an original addition: 20,000 coins, 100 damage per pass, one in the air at a time, about 0.8 s per throw. Its rules live in `dist/boomerang-flight.js`.

Clone details (`shadow-clone.js`, `clone-art.js`): one is drawn, additively, as pale light; types 14 are unseen. Launched in the air it plays Glide and eases to the
player's height each update; it becomes Run when he lands, and Roll only when he leaves the ground while it is running. Trail and blast are the two .par emitters.
One deliberate change: firing it does not end his glide or start a roll, and does not cost him his remaining jumps.

Jumping was compared step by step with `the.a(float)` / `the.b(int)`: heights, air times and glides match. Built-up fall speed (`bd`) carries
into a second jump, as there. Left out at the owner's request: losing further jumps and glides after a mid-air shot (`bf`), and jumping dropping a held trigger.

## Damage, coin drops and Game Over

The APK player has 30 health (`the$re.e`; Armor items double or triple it). This port shows 100, so incoming damage is scaled by 100/30. Obstacles (`through.u`): crate 10, barrel 20, junk 25, all others lethal. Knife enemy 20, jetpack enemy contact 25, every enemy or boss bullet 5 (`What.A[1].c`). `the.e(int)` has no invulnerability window after a hit. Knife and jet enemies both have 50 health.

`TWeaponDispenser.a(x,y,n)` drops coins in a ring of up to six (further rings +4 slots, +180 speed), speed 380-459 thousandths of a px/ms, slowing by .02 per update (`all.a`). Knife 2, flying jet 3, hovering jet 4, doubled with Blood; obstacles drop none (the port keeps its three). Bosses drop 22 (44 with Blood) in Classic; Oops All Bombs drops 22 coins worth exactly 100.

`IMM_GameOver_01` and `MSN_MissionsDisplay_01` are the source Game Over and Missions cards.

## Boss variants and The Eraser (original additions, not from the APK)

The recovered shotgun fight is unchanged. `boss.js` adds SMG and boomerang fights with the same
health and coin drops; the weapon is random (never twice running) on its own random stream.
`boss-figure.js` draws the boss from `dist/boss/<skin>.webp`, painted by `tools/skin-art/boss_parts.py`,
which also paints `dist/boomerang/item-<skin>.webp`. `eraser-course.js` simulates the mode's gaps and swipes.
Test link: `?bossTest=1&bossKind=smg|boomerang|shotgun&bossSkin=<id>`.

## Giant Pencil and Shockwave heat (original additions, not from the APK)

`pencil-swing.js` holds the pencil's rules and poses, `engine.js` the outlines ("echoes") and barrel drops,
and `pencil-art.js` the drawing. Art comes from `tools/skin-art/make_pencil.py`, sounds from `tools/make-pencil-sfx.py`.
The Shockwave overheat (`HEAT`) is also new; the APK weapon has no such limit.

A tap swings; holding (`holdStart`, `charge`) winds the circling outlines up and letting go sends them.

## Stapler, Steel Ruler, Rubber Band Glove and Coin Magnet (original additions, not from the APK)

`desk-tools.js` holds the rules, timing and poses of weapons 12-14 and the per-run `DeskTools` simulation; `desk-art.js`
draws them. Art: `tools/skin-art/make_desk.py` (then `pack-art.py` for the titles). Sounds: `tools/make-desk-sfx.py`.
The Stapler's whole stack is worth one hit (a volley or burst counts as one), and it launches dead level; so does the giant fist.
`coin-magnet.js` replaces the old instant pull: caught coins hang, then stream in one by one and always arrive.

## Death scenes (original additions, not from the APK)

`death.js` runs one scene per kind of killer (`DEATHS`, `causeOf`) plus the weapon's own part (`GEAR`); `death-art.js` draws it
from the jointed parts in `dist/boss/<skin>.webp`. The APK's death frames remain as the fallback while that art loads.
Sounds: `tools/make-death-sfx.py`. A tap after 0.7 s goes straight to the Game Over card.

## Packed artwork (browser build only)

The game loads `dist/packed/` rather than the APK sheets. After changing `dist/assets/Graphics`, `sprites.json`,
`dist/skins/generated` or the menu portraits, run `python3 tools/pack-art.py`; after changing any import or `?v=` string,
run `node tools/build-preload.mjs`. The tests fail if either is out of date.

## Boss Rush, Page Turner, Hot Potato, Ink Shortage and Doodle Storm (original additions, not from the APK)

A mode with a `rule` in `game-modes.js` gets a rules object from `mode-rules.js` (`world.rules`); the engine only calls its hooks
(`update`, `added`, `spend`, `broken`, `bossStart` …), so Classic is untouched. `mode-art.js` draws them, `tools/make-mode-sfx.py`
makes sounds S_0115-0139 and `tools/skin-art/make_mode_titles.py` the card titles. Boss Rush is ranked by bosses (`metric`), not metres.
`World.swapWeapon(id)` changes weapon mid-run and settles whatever the old one was holding.

Doodle Storm never pauses the course. In calm weather one obstacle in `DOODLE.rare` arrives as a sketch and an extra one is now and then dropped or shot in; during a storm everything is sketched and extras fill every opening, always at least `DOODLE.gap` seconds from anything else.

## The crew skins (Scrap Reaper, Chain Ninja, Moon Blade, Yellow Jacket, Bare Bones)
Drawn as parts by `tools/skin-art/crew.py` on the original skeleton, so size, frames and hitbox are unchanged.
`python tools/skin-art/build_crew.py [ids]` rebuilds every picture they need; then run `tools/pack-art.py` and `tools/build-preload.mjs`.
Bare Bones has a window in his chest: the white edge and shadow are kept out of it (`HOLES`), so the page shows between the ribs. The scarf ends are not in the frames: `dist/scarf.js` draws them live from the knots in `dist/tail-rig.js`.
