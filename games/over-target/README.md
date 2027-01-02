# Over Target

Stage prototype. Plain files, no build step. Open `index.html` over HTTP.

Pick a WWII Stuka, a modern A-10, or a future flying wing. Fly a 9.6 km valley of towns, fields, and a river. Line up from any heading, switch to the bombardier, and drop over several passes. Houses, shops, churches, factories, and the rail yard fracture and collapse into rubble, fire, and smoke. Damage stays on the map for the next pass.

## Towns
Harwick, Redmill, Low Station, Chapel End, and Fordham sit on a 9.6 km map, with farms and crop fields between them. Buildings are procedural meshes: pitched and hip roofs, chimneys, windows, doors, porches, a church steeple, saw-tooth factories, warehouses, a water tower, a bridge, rail wagons, fences, trees, and parked cars. Intact buildings are instanced. Far houses drop to a cheaper silhouette.

## Controls
- Mouse or A/D: turn
- W/S: pitch and speed
- Shift / C: faster / slower
- B: bombardier. Autopilot holds heading, altitude, and speed. The mouse moves the aim.
- Space: drop one bomb
- R or right click: guided drop
- G or left click: guns
- V: chase, cockpit, side, or far camera
- Mouse wheel: chase zoom
- P or Esc: pause, or skip the destruction film
- Gamepad: left stick flies, triggers drop, Start pauses

After a drop the target screen follows the bombs down. A short film then shows the hit. Skipping it, or letting it finish, puts you back in the camera you had before the run.

## Address options
- `?q=light|balanced|high|ultra`
- `?craft=stuka|a10|drone`
- `?fly` starts at once

## Simulation
The playable build steps bombs and debris in JavaScript on the main thread. That path beat both the Blood WebAssembly kernel and a Web Worker on collapse-sized debris. `sim/otsim.wasm` is still in the folder, built from `sim/main.blood` with Blood 0.0.30. Open the game with `?kernel=blood` to run that kernel. Players do not need Blood.

The renderer is WebGL2. See `GRAPHICS-LOG.md` for the WebGPU decision and the tier measurements.
