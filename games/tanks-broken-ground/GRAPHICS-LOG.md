# Graphics log

Every change from the graphics round of 28 December 2026, built from a list of twelve techniques. Each one has its own switch.

**To compare:** open the game with `?off=name` in the address, for example `?off=mist,clouds`. `?off=all` turns off every switch below.
**To take one back for good:** set its number to 0 in the `GFX` line of `js/gfx.js`. Nothing else needs to change.
**To take everything back:** use the version before this round (the "Nijmegen fix" build), or set every number to 0. A few colour settings in `js/maps.js` have no switch; they are listed at the end.

| Switch | Technique | What it does | Where |
| --- | --- | --- | --- |
| `ground` | 1 noise, 3 roughness | Large and small colour patches on soil and rock. Ruts, snow and paving shine differently. Rocks sit in the ground. Duller straw. | `terrain.js`, `props.js` |
| `walls` | 1 noise | Weathered boards, rain streaks, damp at the foot of walls, moss on roofs, snow with real edges. | `structures.js` |
| `ao` | 4 ambient occlusion | The reach of the corner shading grows with distance. | `sky.js` |
| `ambient` | 5 sky lighting | Grass blades get light from the sky, so they are no longer black. | `ground.js` |
| `clouds` | 5 sky | New clouds lit by the sun, different on every map. | `sky.js` |
| `cloudShade` | 6 soft shadows | Cloud shadows drift over the land. | `sky.js` |
| `soft` | 6 soft shadows | Shadows are crisp where a thing touches the ground and softer further away. Off on phones. | `gfx.js` |
| `mirror` | 7 planar reflection | Rivers and the sea mirror the scene, bent by ripples. Third size, only when water is in view, only at full detail. | `sky.js`, `main.js` |
| `glow` | 8 subsurface scattering | Sun shines through leaves and grass. | `terrain.js`, `ground.js` |
| `crowns` | 4 and 8 | Tree crowns made of several clumps, darker inside. | `terrain.js` |
| `fire` | 9 particles | Explosions show flame and smoke instead of a white dome. Their light is weaker. | `fx.js` |
| `mist` | 10 volumetric light | Thin mist that catches the sun. Full detail only. | `sky.js` |
| `blur` | 11 motion blur | Edges of the picture blur when driving fast. Your tank and the centre stay sharp. Off in the cockpit, zoom and top view, and at low detail. | `sky.js`, `main.js` |
| `grade` | 12 colour grade | Cool shadows, warm light, a gentle contrast curve, greens and yellows held back. | `sky.js` |
| `fringe` | not on the list | Less rainbow colour at the edges of the picture. | `sky.js` |

## Cloth, leaves and antennas on springs, 30 December 2026

| Switch | What changed | Where |
|---|---|---|
| `sway` | Whip antennas lag when a vehicle speeds up, brakes or fires. The checkpoint flags hang from a chain of linked springs. On High, one gust travels through the trees and grass, and a blast shoves them away before they swing back. On Smooth only the flags and antennas move this way. Still for anyone whose device asks for less motion. | `js/softbody.js`, `js/sway.js`, `js/whips.js`, `js/battle.js`, `js/terrain.js`, `js/ground.js`, `js/vehicles.js` |

All antennas are drawn in one go. The springs come from the Lightweight Soft-Body Animation skill.

## Sixth round, 28 December 2026: gun blast, soldiers, wrecks

No switches in this round, because the changes are part of how the battle plays. To take it back, use the copy of the round before.

- Firing: a short bright flash, flame, a rolling fireball, more smoke and a dust ring. The shell in flight is drawn smaller with a longer streak. The tank rocks and slides back, and the barrel recoils (`looks.js`, `fx.js`, `game.js`, `chase.js`).
- Soldiers: broader build, combat stance, helmet nets, leaf scraps, ammunition belts, camouflage covers and caps, and each army's own rifles, submachine guns and machine guns. Our own models (`squad.js`, `rig.js`, `troops.js`).
- Wrecks: the first shell that hits a burnt-out tank leaves twisted metal (`wrecks.js`).
- New vehicles: M3 half-track, the same with a 75 mm gun, and the Universal Carrier (`fleet.js`, `support.js`).

Drawing work on Smooth, measured in software at Nijmegen and Cologne, stayed level with the fifth round.

## Fifth round, 28 December 2026: steady picture

| Switch | What changed | Where |
|---|---|---|
| `still` | Smooth no longer draws blade grass, so none grows in while driving. On High, grass thins out over a long distance instead of ending at a moving edge. The shadow grid moves in whole steps, so shadow edges hold still. | `js/main.js`, `js/ground.js`, `js/terrain.js`, `js/sky.js` |
| `shutters` | Doors, shutters and sills are already painted on distant houses. | `js/structures.js` |

No switch: Smooth is the default (`gfx` in `js/core.js`), Full is now called High, and shadows are redrawn for every picture (`sh:1` in `GRADES`, `js/main.js`). On Smooth they used to be redrawn for every third one, which made the shadow on the turret flicker.

## Fourth round, 28 December 2026: what still looked off in normal play

| Switch | What changed | Where |
|---|---|---|
| `gables` | Houses and barns seen from a distance had stair-shaped ends. They now have smooth slopes, and houses also get eaves, edge boards and a chimney. Chimney brick is a duller red. | `js/structures.js` |
| `copse` | Trees in the far distance have broad, broken crowns instead of a few round balls. | `js/vista.js` |
| `sheets` | Metal walls on factories are made of overlapping sheets with bolts, seams and running rust. | `js/structures.js` |
| `tufts` | Grass clumps beyond the blade grass match the ground, and shrink when seen from above, where they looked like dark stars. | `js/terrain.js` |

Drawing time in a busy fight, measured in software, stayed level with the third round.

## Third round, 28 December 2026: soldiers and vehicles up close

| Switch | What changed | Where |
|---|---|---|
| `men` | Soldiers have modelled faces, uniforms with folds and pockets, proper boots, hands with fingers, and the gear of their own army. The crews in vehicles got the same faces and sleeves. Beyond about 26 m a lighter version is drawn. Each man's uniform differs a little in shade. | `js/squad.js` (new), `js/rig.js`, `js/people.js`, `js/troops.js` |
| `steel` | Armor is smooth rolled steel with sprayed camouflage, scuffed edges, streaks on upright plates and mud thrown up from the tracks. Light from the ground keeps shaded sides from going black. | `js/vehicles.js`, `js/slim.js` |

Also fixed, with no switch: dark stripes on sloped armor. The corner shading read depth between two pixels. The change is one line in `js/sky.js`, marked with a comment.

Drawing time in a busy fight, measured in software, stayed level with the second round.

## Heavy action speed, 29 December 2026

Jason: "better but during heavy action its slow". Measured over whole battles: shapes pile up as walls break, rubble spreads and soldiers arrive, and most were drawn a second time for shadows.

- `plain` (`js/structures.js`, `js/rig.js`): broken blocks and rubble cast their shadow from a plain box, cut in where the block is broken. Near soldiers cast theirs from the plainer body used for men further off. Late in Cologne the triangle count fell from about 2.3 to 2.7 million to 1.6 to 2.0 million.
- `thrift` (`js/gfx.js`, `js/sky.js`): no shadow lookup on sides facing away from the sun, no sums for flashes that are out, and the sky is drawn last, only where it shows. 10 to 14% less work per picture in a software test, same look.
- `js/main.js`: on Smooth, the picture gets softer sooner when the game falls below about 30 a second.

Turn off with `?off=plain,thrift`, or set either to 0 in `js/gfx.js`.

## Zossen speed fix, 29 December 2026
- `cones`: pine shadows come from a plain solid shape instead of see-through needle cards. In a software test Zossen takes 17 to 28% less work to draw.
- `veil`: leaf and needle outlines are drawn first, so hidden ones are not lit. Same picture.
- No switch: the battle keeps real time when pictures come slowly (`frame` in `js/game.js`), Smooth lowers the picture size when it stays under about 30 pictures a second (`squeeze` in `js/main.js`), shapes from earlier battles are cleared from graphics memory (`note` in `js/main.js`), and the camp flag stands beside the camera instead of in front of it (`js/vista.js`).

## Second round, 28 December 2026: rocks, trees and the distance

| Switch | What it does | Where |
| --- | --- | --- |
| `rocks` | Boulders with flat broken faces, soil at the foot, worn tops, snow on winter maps, and broken pieces around the big ones. | `wild.js`, `terrain.js` |
| `trees` | Fuller pines, leaf trees and bare trees, each a little different, with real twigs, bark and dark inner crowns. | `wild.js`, `terrain.js` |
| `far` | Distant towns have window frames, brick courses, tiled roofs, stains and broken ruins. Trees stand among them. Hills are rounder and fade to blue, except at Kasserine, which keeps its sharp peaks. | `vista.js`, `terrain.js` |
| `fields` | Fields, plough lines and hedges beyond the battlefield, on the farmland maps. | `terrain.js` |
| `herd` | Speed: rocks and trees are drawn only near you or ahead of you, with a lighter shape far off. | `wild.js` |
| `lean` | Speed: the ground skips rock and fine detail where it can't be seen, and is drawn after the buildings. | `terrain.js` |

To take only this round back, set these six to 0. A small fix without a switch: in a small window on a computer, the first-battle help text no longer covers the shells (`style.css`).

## Already in the game, so nothing was added
- 2, normal maps: ground, walls and vehicles already had bumps from noise.
- 9, dust, snow and dirt from tracks: already there. More would hide the fight.

## Left out, and why
- 5, a photographed sky: each battle needs its own weather and hour, and the pictures are large to download. The drawn sky lights the scene and matches its sun.
- 8, light through snow and skin: too small to see from a tank.
- 10, headlight beams: every battle is by day.

## Colour settings without a switch (`js/maps.js`)
Zossen is 14% brighter (`ex`). Sun `0xffc890` became `0xffd8b0`. One ground pair `g1 0x96803c, g2 0xc8ad68` became `0x928252, 0xc4b482`. `b1:1.35, b2:1.25` was added on one map. Grades: `ex 1.02, sat .98, tint [1.01,1,1]` became `ex 1.0, sat .82, tint [1,1,1.03]`; `sat 1.04` became `.95`; `sat 1.05` became `.96`.
