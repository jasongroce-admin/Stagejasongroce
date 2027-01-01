# Skyward Vector (3D)

Fly a space fighter low and fast down a channel whose sides are the land itself: forest gorge, river, red canyon, ice, sea cliffs, trench, lava rift and moon. Guns hit aircraft. Bombs hit the ground. Each sector ends at a fortress: bomb its shield pylons, then the open reactor.

The first version, a flat 2D shooter, is kept in `games/archive/skyward-vector-classic/` with its own saves.

## Controls
- Mouse, WASD or arrows steer and aim. Left click or Space fires, right click or X bombs.
- Shift goes faster, C slower (or the mouse wheel). Q and E roll. V changes the view: chase behind, left, right, cockpit. P or Esc pauses.
- Touch: left thumb steers, buttons on the right. Game controllers work.

## Files
No build step. Serve over HTTP(S). `index.html`, `style.css`, `js/`, `lib/` (three.js r180), `maps/` (one height file, one surface picture and one layout file per sector), `art/`, `sounds/`.

- `js/game.js` rules with no drawing, `js/levels.js` the eight sectors, `js/terrain.js` the land (the only file that knows where heights come from), `js/sky.js` sky, cloud, water, weather, `js/trees.js`, `js/models.js` batches and paint, `js/world.js` puts a sector on screen, `js/camera.js` the four views, `js/cockpit.js`, `js/fx.js`, `js/post.js`, `js/hud.js`, `js/audio.js`, `js/main.js`.
- Address options: `?sector=3`, `?q=light|balanced|high|ultra`, `?open` unlocks every sector, `?fly` starts at once.

## Made with
- three.js r180, MIT (`lib/three-LICENSE.txt`).
- Quixel Megascans from Epic's Fab, used under the Fab Standard License as shrunk, packed pictures inside `art/ground*.webp` and `art/hull*.webp`: Rock Cliff, Burnt Forest Floor, Grass And Rubble, Mud Caterpillar Tracks, Construction Rubble, Scratched Painted Metal, Rusty Metal Sheet. Do not lift them out for other use. Sand, snow and leaf floor were made for this game.
- Models made for this game in Blender. Land shaped for this game with stream erosion.
- Recorded sounds: Freesound, Creative Commons 0, listed in `sounds/SOURCES.md`. Jets, wind, echo and tones are made in code.
- Flags, trees and the cockpit tag move with a small spring method after notes by Miraqle, https://miraqle.dev/body-toy/ .

## The ship
`art/hero-v2.glb` is the player's ship (about 13,300 triangles, one 2048 texture set), drawn by `js/hero.js`. The first ship is still in `art/models.bin`. It comes back in Settings, with `?ship=classic`, or by itself if the new file can't load.
