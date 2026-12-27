# Tanks: Broken Ground
Static files, no build step. Copy this folder to a new path on the site, for example `/games/tanks-broken-ground/`, and open `index.html` over http(s).

- `js/chase.js` holds driving, aiming, spotting, enemy behaviour and the four cameras (`VIEWS`: first person, third person, high, top down). `js/game.js` holds the shared rules.
- `js/overlay.js` draws the markers, sight and radar, and the labels of the briefing flight.
- `js/shells.js` holds the exotic and outrageous shells.
- `js/maps.js` holds the thirteen battles: ground, buildings, forces, waves and the history shown before and after.
- `js/dem.js` holds real elevation for each site (Terrain Tiles by Mapzen on AWS), packed as 16-bit heights.
- `js/streets.js` holds the real street plans (Overture Maps, © OpenStreetMap contributors, ODbL) and where the houses stand. `town()` in `js/maps.js` builds them; `lead` in each battle lists the checkpoints of the first half of the field.
- `js/weapons.js` holds shell, enemy and difficulty numbers.
- `js/structures.js` holds the building blueprints and the collapse rules. Buildings near you are drawn block by block; the rest use one light merged shape each (`World.focus`).
- Progress is saved only in the player's browser.

Uses three.js 0.180.0 (MIT, licence in `lib/`). Fonts load from Google Fonts.

- `js/brief.js`: the briefing flight before a battle and its texts, bonus tasks, kill streaks and ranks.
- `js/haze.js`: battle smoke on a 12 m grid. It thickens where the fighting is, drifts, and thins out with time.
- `js/people.js`: crews and soldiers, with the uniform of each nation.

## Controls

W/S throttle, A/D turn the hull, mouse aims, left click fires, right click locks on (hold to look around), Shift or wheel zooms, Space brakes, R/F cruise, G machine gun, V air raid, 1-6/X/Tab/Z shells, C next view, Ctrl frees the cursor.

`js/battle.js` adds friendly tanks, checkpoints, air raids and the machine gun on top of `js/chase.js`.

`js/bomber.js` is the player's air raid: the bombsight view, the row of bombs and its controls.

## Shells, armor and light
- `js/classic.js`: Classic mode. Each tank's real shells, the armor table, and what happens on a hit. The wild shells live in `js/weapons.js` and `js/shells.js`.
- `js/fleet.js`: every tank, gun, truck and car, built from published measurements, with its name, armor, speed and strength in `ROSTER`. `mix` in `js/maps.js` says which ones appear in each battle.
- `js/vehicles.js`: shared model parts, the 88, rocket launcher, dive bomber, Goliath and Maus. The paint shader adds worn edges, rust, dust, rain and snow.
- `js/fx.js`: smoke puffs are modelled in 3D at start-up and lit from six sides. `js/sky.js`: `Post` adds corner shading, contact shadows, soft smoke edges, light shafts, bloom and sharpening. It drops these by itself when the frame rate is low.
