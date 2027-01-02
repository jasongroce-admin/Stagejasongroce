# Tanks: Broken Ground
Static files, no build step. Copy this folder to a new path on the site, for example `/games/tanks-broken-ground/`, and open `index.html` over http(s).

- `js/chase.js` holds driving, aiming, spotting, enemy behaviour and the four cameras (`VIEWS`: first person, third person, high, top down). `js/game.js` holds the shared rules.
- `js/overlay.js` draws the markers, sight and radar, and the labels of the briefing flight.
- `js/shells.js` holds the exotic and outrageous shells.
- `js/maps.js` holds the twenty-seven battles: ground, buildings, forces, waves and the history shown before and after.
- `js/fields.js` holds the rules that only some battles use: the convoy (Arras), the Tiger hunt (Villers-Bocage), the race for a ridge and fog that lifts (Arracourt), star shells at night (San Manuel), and how thick-skinned or fast a tank is (`tough`, `pace` in `maps.js`).
- `js/dem.js` holds real elevation for each site (Terrain Tiles by Mapzen on AWS), packed as 16-bit heights.
- `js/streets.js` holds the real street plans (Overture Maps, © OpenStreetMap contributors, ODbL) and where the houses stand. `town()` in `js/maps.js` builds them; `lead` in each battle lists the checkpoints of the first half of the field.
- `js/weapons.js` holds shell, enemy and difficulty numbers.
- `js/structures.js` holds the building blueprints and the collapse rules. Buildings near you are drawn block by block; the rest use one light merged shape each (`World.focus`).
- Progress is saved only in the player's browser.

The title screen loops twelve action pictures from `art/title/` behind the menu, with a slow pan toward each shot. Choosing a map does not restart them. They hide when a battle starts and come back on the menu. Open the game with `?slides=0` to keep the old live 3D backdrop.

Uses three.js 0.180.0 (MIT, licence in `lib/`). Fonts load from Google Fonts.

- `js/brief.js`: the briefing flight before a battle and its texts, bonus tasks, kill streaks and ranks.
- `js/haze.js`: battle smoke on a 12 m grid. It thickens where the fighting is, drifts, and thins out with time.
- `js/people.js`: crews and soldiers, with the uniform of each nation.

## Controls

W/S throttle, A/D turn the hull, mouse aims, left click fires, right click locks on (hold to look around), Shift or wheel zooms, Space brakes, R/F cruise, G machine gun, hold H repair, V air support, B changes its kind, 1-6/X/Tab/Z shells, C next view, Ctrl frees the cursor.

`js/endless.js` is endless mode and the daily run: wave plans (`THEMES`), weather (`MOODS`), tasks between waves (`give`, `taskStep`, `won`) and field upgrades (`PERKS`). The daily seed comes from the UTC date. Best wave and best score per map are kept in `save.best` and `save.high`.

`js/battle.js` adds friendly tanks, checkpoints, air raids and the machine gun on top of `js/chase.js`.

`js/bomber.js` is the player's air support: the bombsight view with its row of bombs, marking an area, and the shared charge.

`js/air.js` holds the three kinds and their costs (`KINDS`), the planes for each battle (`WING`), the plane models, and the flights of the strike group and fighters (`Sortie`).

## Shells, armor and light
- `js/classic.js`: Classic mode. Each tank's real shells, the armor table, and what happens on a hit. The wild shells live in `js/weapons.js` and `js/shells.js`.
- `js/fleet.js`: every tank, gun, truck and car, built from published measurements, with its name, armor, speed and strength in `ROSTER`. `mix` in `js/maps.js` says which ones appear in each battle.
- `js/vehicles.js`: shared model parts, the 88, rocket launcher, dive bomber, Goliath and Maus. The paint shader adds worn edges, rust, dust, rain and snow.
- `js/fx.js`: smoke puffs are modelled in 3D at start-up and lit from six sides. `js/sky.js`: `Post` adds corner shading, contact shadows, soft smoke edges, light shafts, bloom and sharpening. It drops these by itself when the frame rate is low.

Support: `js/support.js` brings in friendly units that come and go (`UNITS` lists them per battle). `js/wrecks.js` holds everything about burnt-out vehicles: what they block, crushing them, and the first hit that turns one into scrap.

People: `js/rig.js` draws jointed soldiers as instances, `js/troops.js` runs the infantry, medics, commander and the engineer (hold H or Repair).
`js/grit.js` is the last layer: tracks, engine and turret that can break (`BREAK`), Panzerfausts, men in trenches, the Bell, the notes about what was real (`NOTES`), automatic fire and the menu camera. The name of the made-up-shells mode is `WILD` in `js/core.js`.

- `js/vista.js`: the towns and landmarks beyond the field, and extra homes and farms on it.
- `js/story.js`: solid wrecks, the journey through each battle, and its surprises.
- `js/audio.js` plays the recordings in `sounds/`. `sounds/SOURCES.md` lists where each came from (all Creative Commons 0). Only the made-up shells still use synthesised sound.

## Battles of other nations
Khalkhin Gol, Piotrków, Kunlun Pass, Honkaniemi, Stonne, Bir el Gubi, Cape Endaiadere, Gela, Ortona and Mandalay.
- `js/battles.js`: these ten battles with their events, briefings, helpers, props and far views. `maps.js` sorts them in by date.
- `js/nations.js`: `need(map)` fetches the models and the land a battle uses, just before it opens. Nothing of theirs is loaded at the start.
- `js/land/*.js`: real heights (Terrain Tiles) and streets (Overture Maps, © OpenStreetMap contributors, ODbL) of each place.
- `js/garage.js`: reads `models/*.tk` (32 vehicles, guns and 12 planes, modeled for this game in Blender from published measurements), with a plain version for far away. `KINDS` holds strength, speed and armor.
- `js/places.js`: round tents, tiled halls, log cabins, Italian town houses, a domed church, huts on posts, log bunkers, pagodas and fort walls.
- `js/lay.js`: how each town is built along its streets.
- `js/fields.js` also holds: a count of tanks to knock out (`tally`), lightning (`bolts`) and a hunt for any kind of tank (`huntKind`).
- National signs are kept plain. Finnish and German aircraft fly without tail signs, Italian ones with a plain circle.

## Random maps
- `js/forge.js` makes a battle from a code of eight letters and numbers. The code holds what was picked from the switches (26 bits) and the seed of the land (14 bits). The same code always gives the same land, sides and goal. What the enemy does still changes every time, as in the other battles.
- `GROUPS` lists the switches, `PAIRS` who can fight whom and when, `MIX` the enemy vehicles of each year, `LAND` the look of each landscape, `heaven()` the weather and the time of day. Codes count positions in these lists, so add new entries at the end, or old codes will give other maps.
- `plot()` lays out the roads first, then the villages, farms, guns and water along them. `reach()` floods the field from the start and checks that every checkpoint, gun battery, hidden tank and truck road can be reached. A layout that fails is thrown away and grown again from the next number.
- `enroll(map)` in `js/nations.js` gives the map its place in the tables for events, briefings, helpers, props, planes and the horizon.
- A random map is not in `MAPS`, so the daily run, the order of the battles and the medals are untouched. In `main.js` it is `made`, with `sel=-1`.
- On the front screen, **27 battles** and **Random map** are a mode switch. Battles shows the 27 real cards. Random map hides those cards and shows **New random map**, a code field with **Load**, **Switches**, **Copy link** and the current code. Each mode keeps its last map, and the mode is stored with the other preferences.
- `index.html#map=CODE` opens the game with that map.
