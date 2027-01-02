# Graphics and sound log

What changed, where, and how to undo it. Newest first.

## 2027-01-02: Medium and Ultra graphics, and no more old soldiers

The version before this is commit `5f12855` on stage.

- **Graphics buttons** are now Auto, Low, Medium, High and Ultra (`GFX` in `js/render.js`). Medium is the level Auto used as its second step. Ultra draws up to 8.3 million pixels (also more than the screen has, for smoother edges), 4096 pixel shadows, full size river reflections, and the finest models and grass from further away.
- **Too slow for the chosen level**: the game goes one step down (Ultra, High, Medium, Low) with a note, once for each level (`ease()`).
- **The Soldiers New/Old switch is gone**, and slow computers keep the new soldiers too. The drawn soldiers in `js/troops.js` only step in when the files cannot be loaded.

## 2027-01-01: battles 13 to 15, and the end of the story

- **Six battles** in `levels/`: Heavy Steps, Shut the Doors and The Last Ark for the Army; Old Bones, Three Clocks and Everyone Comes Home for the aliens. New in `js/errands.js`: landers that keep sending troops (`drops`) and targets with a countdown each (`race`).
- **New places** in `js/looks.js`: thawing fields, autumn orchards, the valley at sunrise and at dusk, a white moon and salt flats. Six new pictures in `stills/`.
- **New for the Army**: Titan Walker, Shield Generator, Plasma Rounds. **New for the aliens**: War Mammoth, Nautilus Dome, Star Venom. Models in **`arsenal/thirteen.vhc`** (120 KB, loaded only from battle 13 on and in survival), domes of light in **`js/domes.js`**.

## 2027-01-01: battles 10 to 12, and the weapons that open with them

- **Six battles** in `levels/`: Cold Front, Black Gold and Cut the Line for the Army; Nothing Gets Out, The Nursery and Lights Out for the aliens. New kinds of stages in `js/errands.js`: stopping enemy trucks (`stop`) and looking after several outposts at once (`guard`), and lasers that go dark when their generator falls (`grid`).
- **New places** in `js/looks.js`: a pass in the snow by day and by night, an oil field at dusk, a red world by day and by night, and a lagoon with palms. Six new pictures in `stills/`.
- **Fixed**: trucks, tanks and boats tipped over for half a second when they first appeared. They now stand level at once (`js/render.js`).
- **New for the Army**: Rail Cannon, Laser Turret, Reactive Armour. **New for the aliens**: Pistol Shrimp, Prism Coral, Molting Shells. Models in **`arsenal/ten.vhc`** (121 KB, loaded only from battle 10 on).

## 2027-01-01: new weapons from battle 7

The version before this is commit `afbf69d` on stage.

- **New for the Army**: Flame Trooper, Mortar Pit and Night Sights. **New for the aliens**: Ember Newt, Barnacle Mortar and Owl Eyes. All open in battle 7 and in survival. Battles 1 to 6 play exactly as before.
- **`arsenal/seven.vhc`** (new, 110 KB, loaded only from battle 7 on), **`js/arsenal.js`**, **`js/burner.js`**: the models.
- **`js/arms.js`** (new): how fire, mortars and the later weapons work.
- **`js/data.js`**: the numbers, and `SOON`, the list of weapons that stay out of the game until their models are finished.

## 2027-01-01: the loading screen is a show of stills

The version before this is commit `61c98932` (stage: `313e5a8`). The moving opening shot is gone. Undo by reverting this one commit.

- **`stills/`** (new, 1.7 MB): fifteen pictures of camp life and of the battlefields, rendered in Blender from the game's own models. A battle loads only the five or six it shows.
- **`js/slides.js`** (new): which pictures each battle shows, their captions, and the show itself. Each slide is planned well ahead as a plain sideways move, so the browser can carry on while the page is busy building. With "less motion" set on the device, pictures change without sliding. A picture that does not load is left out.
- **`js/play.js`**: the battle is built behind the stills. Shaders are asked for first and waited on, then a few pictures are drawn out of sight, then "Start the battle" appears. Any key or click starts.
- **`play.html`**, **`style.css`**: the new loading screen.

## 2026-12-31: remodelled vehicles

The version before this is commit `df003a4`.

- **`vehicles/army.vhc`** (new, 117 KB): all ten vehicles, modelled in Blender. Sizes and moving parts match the old ones. `vehicles/README.md` explains the file.
- **`js/motor.js`**, **`js/shell.js`** (new): load the file and build each vehicle with one material and three levels of detail that share their corners.
- **`js/batch.js`**: models may share corners between levels of detail and bring their own shadow shape.
- **`js/models.js`**, **`js/render.js`**: use the new vehicles. The old drawing code is gone from `js/army.js`, `js/base.js`, `js/carriers.js` and `js/airwar.js`.
- Graphics memory for one full set went from 51.8 MB to 5.1 MB. The download grew by about 116 KB.

## Cloth and leaves on springs, 30 December 2026

Flags, the camouflage net and the wind sock hang from linked springs. One gust travels through the trees and grass, and a blast shoves them away before they swing back. No extra orders to the graphics card: the shapes bend in place. Switch: "Moving cloth and leaves" on the first page and in the Pause menu. Always off on the lightest graphics level, and still for anyone whose device asks for less motion. Code: `tbg/softbody.js`, `tbg/sway.js`, `js/batch.js`, `js/buildings.js`.

## 2026-12-30: units are easy to select

The version before this is commit `a1666ae`. With walking troops, about a third of clicks and boxes picked the unit in tests; now all do.

- **`js/ui.js`**: a click picks what was under the mouse when the button went down (`drag.hit`), anywhere from feet to head (`body()`), and your own units come before others. A hand that slips up to 9 pixels still clicks. A box also picks units that walked out of it while it was drawn (`track()`, `boxed()`).
- **`js/render.js`**: units light up while a box is drawn over them.

## 2026-12-29: scanned ground and paint (Quixel Megascans)

The version before this is commit `9e2f39e`.

- **`tex/`** (new): seven free Megascans surfaces from Fab, cut down to 512 pixels and packed into eight small WebP pictures (about 300 KB together): grass and rubble, mud with tank tracks, construction rubble, burnt forest floor and rock cliff for the ground, and a rusty metal sheet and scratched paint for the vehicles. Only these packed, shrunk versions are in the game, never the original downloads, because the Fab Standard License does not allow handing out the asset files on their own.
- **`tbg/scans.js`** (new): loads the pictures after the battle has started, fades them in, and keeps each battle's own colours by using only the detail of each scan.
- **`tbg/terrain.js`**: meadow, bare dirt, roads, rock slopes, craters and scorch marks each take the detail and height of their scan.
- **`tbg/vehicles.js`**: smooth painted metal (vehicles, steel buildings) gets fine scratches and scanned rust around chips and grime. Rough materials like brick, canvas and rock are left alone.
- **`js/engine.js`**: if a graphics card ever refuses the new shaders, the game rebuilds them without the scans, so a battle always draws.
- To see the game without the scans, add `?scans=0` to the address. To take them out for good, remove `loadScans()` from `tbg/terrain.js` and the `scanned(...)` wrappers.

## 2026-12-29: the real pointer with two screens, and cheaper pictures

The version before this is commit `9d0499b`. With a second screen connected the game still used the pointer it draws itself.

- **`js/grab.js`**: in full screen the real pointer is always used. On another screen it keeps the view scrolling that way. The pause menu button goes fast, locked in the game, free (`ava.lock`, `ava.hold`).
- **`tbg/light.js`, `tbg/sky.js`**: detail levels 1 and 2 of 4 use a quick shadow blur (`sky.lite`). Levels 3 and 4 keep the soft one.
- **`js/render.js`**: near trees are drawn first and the ground last, so hidden parts are skipped. The lightest level redraws shadows every second picture and smooths edges less. Auto starts one level lower on a graphics chip built into the processor. The pause menu shows the speed and the chip (`report()`).

## 2026-12-29: a quick mouse

The version before this is commit `c5ef6d4`. The game drew its own pointer, which could only move as often as the 3D picture did.

- **`js/grab.js`**: Begin opens the battle in full screen. With one monitor the computer's own pointer is used there (`free()`). In a window, or with two monitors, the mouse is still held and the pointer drawn, now with a speed setting (`ava.pace`).
- **`js/play.js`**: the camera and the rules use real time, so scrolling no longer slows down below 20 pictures a second.
- **`js/render.js`** (`govern`): the automatic level aims for about 50 pictures a second instead of 33, gets there sooner, has one lighter step, and remembers the level (`ava.found`).

## 2026-12-29: unit voices and building sounds

The version before this is commit `4d00ac3`.

- **`js/voices.js`** (new): who speaks, when, and which line. **`sounds/`** (new): one small mp3 for each unit and one for each side's buildings, `clips.js` with where each clip sits, and `SOURCES.md` with where every sound came from.
- Units answer when selected, ordered to move, work or attack, and when they come out of a building. A group answers with its hero, or else with the kind there is most of. Seven Army jobs have both a man's and a woman's voice (files ending in `-w`); each unit keeps the one it has. Buildings play a soft two-note tone when selected, slightly different for each one.
- A unit's sounds load the first time that unit is needed. If a file is missing, the old short beep plays.
- To go back to beeps, make `say()` and `building()` in `js/voices.js` return false at once.

## 2026-12-29: battles that can be won

The version before this is commit `149dd37`. Every battle was played to the end by a simulated player.

- **`js/map.js`**: maps of 100 tiles and more get a second oil well and gold outcrop near each base.
- **`js/game.js`**: on Recruit the enemy starts with a third fewer fighters.
- **`levels/`**: battles 5 and 6 of both sides start with smaller attacks (`wave`), battle 5 has more lumber, the Army gets a second tank there, and the aliens start battle 2 with more troops and a Storm Mast.

## 2026-12-28: survival mode

The version before this is commit `a390cd1`.

- **`js/survival.js`** (new): the 20 waves and the random bonuses. **`js/perks.js`** (new): the lasting upgrades and their prices in medals. **`levels/survival.js`** (new): the four valleys and what each side starts with.
- What a bonus changes sits in `g.boon` in `js/game.js`. It only ever changes the player's side, and does nothing outside survival.
- To take the mode out, remove the Survival button (`btnSurv`) from `index.html`.

## 2026-12-28: missions in stages

The version before this is commit `90a8b60`.

- **`js/quest.js`** (new): the stages a mission can have and how each one ends. Battles 3 and 5 of both sides list theirs under `stages` in `levels/`.
- To make a battle ordinary again, remove `stages` from its file and from `levels/index.js`, and give it back workers and a main building in `start`.

## 2026-12-28: mines, wrecks and captures

The version before this is commit `20c9c6c`.

- **`js/tricks.js`** (new): the rules for mines, salvage and captures, and how the computer uses them (`aiTricks`). Numbers are `MINE`, `SALVAGE`, `CAPTURE` and `SITES` in `js/data.js`.
- **`js/sites.js`** (new): models of the fuel station, clinic, radio mast and both mines.
- To leave out the empty buildings, add `sites: 0` to a battle's file in `levels/`. To leave out wrecks, make `wreck()` return at once.

## 2026-12-28: the Jungle Fighter and the Strangler

The version before this is commit `1f04885`.

- **`js/hunt.js`** (new): how both hunters stalk, ambush, plant charges and slip away. Prices and strength are `hunter` and `strangler` in `js/data.js`, the gun upgrades are `belts` and `collar`. To take them out of the game, remove those two names from the `trains` lists.
- **Models**: `jungle()` in `js/soldier.js` (sculpted torso, arms, hair and beard), its knife and belt-fed gun in `TOOLS`, knife poses in `js/troops.js`, the python in `js/strangler.js`. A pose must always have the same number of corners, or the creature tears when it attacks.

## 2026-12-28: ranks, flak and helicopters

The version before this is commit `fccc6ea`.

- **`js/airwar.js`** (new): the Attack Helicopter, the Flak Gun, the Lancebill (a giant hummingbird) and the Archerfish. Prices and strength are in `js/data.js`.
- **Ranks**: `RANKS` in `js/data.js`, `earn()` in `js/game.js`, the chevrons in `overlay()` in `js/render.js`. To undo only this, make `earn()` return at once.
- **What can hit aircraft**: `reaches()` in `js/data.js`. Claws, tank shells, mortars and exploding cows can't. Flak hits nothing else.

## 2026-12-28: the computer uses boats and troop carriers

The version before this is commit `7c9dcdf`.

- **`ferry`, `flank`, `landing` and `dock` in `js/game.js`**: the computer builds carriers and a boathouse, loads idle troops, sets them down beside the player's base or up the river, and goes back for more. To undo only this, remove the line `this.ferry(army, diff);`.

## 2026-12-28: the mouse stays in the battle

The version before this is commit `2be0ecc`.

- **`js/grab.js`** holds the mouse (the browser's pointer lock), draws the game's own pointer and passes clicks on. `edges()` says which way the view should scroll, and `update()` in `js/ui.js` moves the camera. To undo only this, set `want` to false in `js/grab.js`: the mouse is free again, and the view scrolls near the edges as before.

## 2026-12-28: start page, one file per battle, larger maps, bigger armies

The version before all of this is commit `80e2ff7`. To put the whole game back:

    git rm -rq games/army-vs-aliens && git checkout 80e2ff7 -- games/army-vs-aliens

- **Pages**: `index.html` with `js/start.js` is the start page and loads no 3D. `play.html` with `js/play.js` is one battle, as in `play.html?side=army&battle=3`. Leaving a battle opens another page, so all of its memory goes back. `js/progress.js` keeps wins, best times and tries in the browser.
- **Battles**: `levels/index.js` lists them, and each has its own file such as `levels/army-3.js`. To add one, add a line to the list and a file beside it.
- **Map sizes**: 64, 76, 92, 108, 120 and 136 tiles (they were 56 to 96). `globalThis.FIELD` tells `tbg/terrain.js` how much ground to make.
- **Armies**: `MOST` in `js/game.js` is the largest army, 250. `army` and `wave` in a battle's file set how far the computer builds up.
- **Finding the way**: `ROUTES` and `plans()` in `js/game.js` spread the work of a large order over several steps.
- **Plainer copies in a crowd** (`coarse` and `levels` in `js/batch.js`, `crowd` in `js/render.js`): large fights use simpler shapes, and so do all shadows. To undo only this, make `crowd` always false.
- **Only the trees in view are drawn** (`show` in `tbg/terrain.js`).

## 2026-12-28: airfield, carriers, boats, portals, upgrades you can see

The version before all of this is commit `f66f707`. To put the whole game back:

    git rm -rq games/army-vs-aliens && git checkout f66f707 -- games/army-vs-aliens

- **Airfield and Aviary** (`PADS` in `js/data.js`, "aircraft" in `js/game.js`): where aircraft stand, how they scout, fly routes, come home, land and get repaired.
- **Carriers** (`js/carriers.js` models, `carry` in `js/data.js`, "carrying troops" in `js/game.js`): how many troops each one takes.
- **Boats** (`naval` and `shore` in `js/data.js`, `float` in `js/map.js`): they use the river tiles and pass under bridges.
- **Portals** (`PORTAL` in `js/data.js`): reach, warning, time open, wait and price. Drawn by `gates` in `js/render.js`.
- **Upgrades you can see** (`MUT` in `js/hide.js`, `variant` and `remodel` in `js/models.js`): to turn them off, let `variant` return ''.

## 2026-12-28: new aliens, detailed buildings, gold, groups, Recycle

The version before all of this is commit `bb1c8c2`. To put the whole game back:

    git rm -rq games/army-vs-aliens && git checkout bb1c8c2 -- games/army-vs-aliens

- **Army buildings** (`js/buildings.js`): all twelve remodelled.
- **Aliens** (`js/visitors.js` races, `js/mutants.js` creatures, `js/arks.js` buildings, `js/shapes.js` and `js/hide.js` skin and shapes): the whole faction is new. The spreading alien ground is gone from `tbg/terrain.js`.
- **Weapons** (`js/game.js`, drawn in `js/render.js`, heard in `js/sounds.js`): pulse, chain lightning, sonic rings, exploding cow, falling giant.
- **Groups** (`squad` in `js/data.js`): set it to 1 to train units singly again. The price covers the whole group.
- **Path around buildings** (`gap` and `CLUSTER` in `js/data.js`): how many tiles stay open, and which buildings may touch.
- **Recycle** (`REFUND` in `js/data.js`): share of the price that comes back.
- **Sky** (`tbg/sky.js`): drifting cloud shadows no longer streak across the sky in cut scenes.

## 2026-12-28: twelve graphics techniques, opening cut scenes, new battle sounds

The version before all of this is commit `a4a00e7`. To put the whole game back:

    git checkout a4a00e7 -- games/army-vs-aliens && git rm -q --ignore-unmatch games/army-vs-aliens/tbg/light.js games/army-vs-aliens/js/sounds.js games/army-vs-aliens/vendor/zzfx.js games/army-vs-aliens/vendor/zzfx-LICENSE.txt

To undo one part, use the switch in the last column.

| Technique | Where | What it does now | Turn it off |
|---|---|---|---|
| Procedural noise | `tbg/terrain.js` ground, `barkMat` | Meadow broken up at every size, worn patches, small flowers; noisy bark | Put back the `vec3 g=mix(uG1,...` line from `a4a00e7` |
| Normal maps | `tbg/terrain.js` `barkMat` | The bark noise is also a bump. The ground already had bumps | Remove the bump from `barkMat` |
| Roughness | `tbg/terrain.js` ground | Packed ruts and clay shine, grass does not | Restore the ground roughness line |
| Ambient occlusion | `tbg/sky.js` (`uRe`, `uFar`), `js/render.js` | Reach grows with camera distance, so it shows from the game view | Set `uRe` to its old fixed value |
| Sky light | `tbg/sky.js` | Was already in the engine; only the sun was retuned | `js/looks.js` sun values |
| Soft shadows | `tbg/light.js`, `tbg/sky.js` `shadow.radius` | Crisp at the foot, softer further away; drifting cloud shadows | Remove the `ShaderChunk` patch in `light.js`; take `clouds` out of `js/looks.js` |
| Planar reflection | `tbg/sky.js` `Water.mirror`, `js/render.js` `mirrored` | River mirrors banks and bridges. Half size, every 2nd frame, High graphics only | Return early from `mirrored` |
| Subsurface scattering | `tbg/light.js` `softlit` | Light wraps and glows through leaves and alien skin | Make `softlit` return the material unchanged |
| Particles | `tbg/fx.js` | Was already in the engine; not changed | |
| Volumetric light | `tbg/sky.js` (`uVs`, `post.vol`) | Thin sunlit mist, set per battle | `mist: 0` in `js/looks.js` |
| Motion blur | not used | It smears a strategy view and makes units hard to read | |
| Color grade | `tbg/sky.js` (`film`, `lo`, `hi`), `js/looks.js` | Cool shadows, warm highlights, greens pulled back | `film` to 0 in `js/render.js` |

Other changes:

- **Opening cut scenes**: `intro`, `filmAim` and `endFilm` in `js/render.js`, `opening` in `js/main.js`, `#film` in `index.html` and `style.css`. Off switch: change `film = true` to `film = false` in `start` in `js/main.js`.
- **Battle sounds**: recipes in `js/sounds.js`, built with ZzFX 1.4.0 (`vendor/zzfx.js`, MIT, unmodified). Off switch: remove the `this.bank()` call in `js/ui.js`; the old simple sounds then play.

## 2026-12-30: lifelike rifleman, engineer and officer

The version before this is commit `46006e0` on stage. To put the old soldiers back for everyone, change `'new'` to `'old'` in `js/look.js`.

- **Soldiers** (`js/men.js`, `men/`): a real body with bones, recorded running, a proper kneel, a log carried on the shoulder, a wrench job on one knee, and a fall. About 1.2 MB in all. The other five foot troops followed in the next entry.
- **Switch** (`js/look.js`, Soldiers: New or Old on the start page and in the pause menu): works in the middle of a battle.
- **Slow computers** (`govern` in `js/render.js`): when even the lightest picture is slow, the drawn soldiers come back by themselves, unless the player picked New.

## 2026-12-30: lifelike machine gunner, rocket trooper, sniper, medic and jungle fighter

The version before this is commit `f9a67d8` on stage and `de6d1c39` on live. To put the old soldiers back for everyone, change `'new'` to `'old'` in `js/look.js`; that covers all eight foot troops.

- **Bodies** (`js/men.js`, `men/`): five more bodies with their own gear, about 1.9 MB more.
- **Moves**: the machine gunner fires lying down behind a bipod, the rocket trooper fires from the shoulder and reloads, the sniper kneels, the medic turns to the patient and kneels by the case, and the jungle fighter slashes with a knife, or fires from the hip after the machine gun upgrade.
- **Muzzle flashes and portraits** (`js/render.js`): moved to match the new weapons.
- **Known limit**: boots still slip about 1 cm a frame at a full run, the same as the first three.

## 2026-12-31: the player can turn the view

- **Controls** (`js/ui.js`, `#turn` in `play.html`): hold `[` or `]`, the two arrows above the small map, Shift with the mouse wheel, or Shift with a middle-button drag. `\` or the compass button goes back to the usual view.
- **Camera** (`turn`, `across` and `aim` in `js/render.js`): `cam.rot` is the angle asked for and `sr` the eased angle on screen. Scrolling, the arrows over hidden troops, shadows and what gets drawn all follow it.

## 2026-12-31: everything remodelled in Blender, smaller files

The version before this is commit `6b12ea9` on stage and `df003a4` on live.

- **Vehicles** (`vehicles/army.vhc`, `js/motor.js`), **alien creatures** (`aliens/creatures.vhc`, `js/skin.js`), **buildings, sites, gold and oil** (`buildings/base.vhc`, `js/house.js`) and **soldiers** (`men/squad.vhc`, `js/men.js`): remodelled with worn edges, mud, rust and tired faces. Each folder has a README.
- **Shared readers**: `js/crate.js` opens the files, `js/guess.js` unpacks corners and triangles, `js/shell.js` matches the levels of detail, `js/coat.js` is the paint.
- **Removed**: the code that drew the old creatures and buildings (`mutants`, `visitors`, `arks`, `buildings`, `carriers`, `airwar`, `sites`, `strangler`, `gold`, `hide`, `shapes`, `army`). The drawn soldiers (Soldiers: Old) are still there.
- **Pictures**: title, cover and side pictures are WebP.
- **Measured**: with two of every unit on the field, model memory went from 81 MB to 38 MB and draw calls from 351 to 248.

## 2026-12-31: High changes to Low on a slow computer

- **Switch** (`ease` in `js/render.js`): High that stays under 20 pictures a second for a few seconds changes to Low. It happens once; a player who picks High again keeps it (`ava.eased`).
- **Note** (`#note` in `play.html` and `style.css`, `r.eased` in `js/play.js`): a small message in the top right corner for 7 seconds.

## 2027-01-01: battles 7 to 9 for both sides

The version before this is commit `3bc1c2a` on stage. The first twelve battles and survival end exactly as before, compared game by game with the same dice.

- **Battles** (`levels/army-7.js` to `army-9.js`, `levels/aliens-7.js` to `aliens-9.js`): a night rescue with no base, a convoy, a launch site held from two sides, a river with its bridges blown, a night raid against the clock, and an ark filled under fire.
- **New kinds of steps** (`js/errands.js`): go somewhere, free prisoners, escort, hold a place, bring something home, smash something. `js/quest.js` says how a battle uses them.
- **Maps** (`js/map.js`): a battle can say where the bases are, which way the river runs, which bridges are down and where the convoy road goes.
- **Night** (`js/looks.js`, `L.night` in `js/game.js`): troops see less far in the dark. Brightness is `power`, `amb` and `ex` in the looks `night` and `plain`.
- **On screen** (`js/render.js`, `js/ui.js`): yellow rings with names show where to go, an arrow at the edge points there, and a clock counts down when there is one.
- **Loading pictures**: six more in `stills/`, made from the game itself.

## 2027-01-01: random maps

A choice beside the campaigns and survival. The 30 battles and survival end exactly as before, compared game by game with the same dice. Wins on random maps are kept apart from campaign progress (`ava.maps` and `ava.wild` in the browser's storage).

- **The generator** (`js/wild.js`): the switches, the map codes, the building of a battle and the checks every map must pass. New kinds of land or weather go at the END of their lists, because a code stores each switch by its place. Units that data.js opens after battle 6 join "Newest weapons" by themselves.
- **The screen** (`js/wildmenu.js`, `js/wildplan.js`, `js/wildbook.js`, `random.css`): switches, the plan, and the maps played before.
- **Hooks in shared files**: `opt.wild` in `js/map.js`, `OFF` in `js/data.js`, `dress` in `js/looks.js`, `st.rand` in `js/play.js`. All of them do nothing in the other battles.
- **Codes**: the same code gives the same map as long as the rules in `js/map.js` and `js/wild.js` stay the same. A change there gives old codes new maps.
