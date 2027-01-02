# Over Target

Stage prototype. Plain files, no build step. Open `index.html` over HTTP.

Pick a WWII Stuka, a modern A-10, or a future flying wing. Fly a 4.2 km valley, spot hidden targets, and drop bombs over several passes. Buildings fracture and collapse into instanced rubble. After a drop you can watch the bombs, then skip a short replay.

## Controls
- Mouse or A/D: turn
- W/S: pitch and speed
- Shift / C: faster / slower
- B: bombsight or targeting pod
- Space: drop one bomb
- R or right click: guided drop
- G or left click: guns
- P or Esc: pause, or skip the replay
- Gamepad: left stick flies, triggers drop, Start pauses

## Address options
- `?q=light|balanced|high|ultra`
- `?craft=stuka|a10|drone`
- `?fly` starts at once

## Simulation
The playable build steps bombs and debris in JavaScript on the main thread. That path beat both the Blood WebAssembly kernel and a Web Worker on collapse-sized debris. `sim/otsim.wasm` is still in the folder, built from `sim/main.blood` with Blood 0.0.30. Open the game with `?kernel=blood` to run that kernel. Players do not need Blood.

The renderer is WebGL2. See `GRAPHICS-LOG.md` for the WebGPU decision and the tier measurements.
