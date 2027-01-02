# Credits

Over Target is a stage prototype by Jason Groce.

## Engine
- three.js r180, MIT. Licence in `lib/three-LICENSE.txt`.

## Simulation
- The playable build steps bombs and debris in JavaScript. A Blood 0.0.30 WebAssembly module (`sim/otsim.wasm`, source `sim/main.blood`) is included and runs with `?kernel=blood`. Blood is MIT, from Anomaly.

## Aircraft
- Ju 87, A-10 and the Wraith flying wing were modelled for this game in Blender from published silhouettes. They are original meshes, not third-party downloads.

## Towns
- Houses, shops, the church, factories, warehouses, the water tower, bridge, rail wagons, trees, cars, and fences are original procedural meshes made for this game. No third-party building kit is included.

## Ground and metal
Quixel Megascans from Epic's Fab, used under the Fab Standard License as shrunk 512 px WebP maps in `tex/`. Do not lift those pictures out for other use. The Fab licence allows them inside this game and does not allow handing out the asset files on their own.

- Grass And Rubble
- Mud Caterpillar Tracks
- Construction Rubble
- Burnt Forest Floor
- Rock Cliff
- Rusty Metal Sheet
- Scratched Painted Metal (`tduwejdc`, packed metal-roughness only)

Only the packed maps used by the game are in the repository. The original downloads are not.

## Sound
Recorded clips come from Tanks: Broken Ground. Those clips were cut from Freesound recordings released as Creative Commons 0. See `games/tanks-broken-ground/sounds/SOURCES.md`. Engines and wind are made in the browser.
