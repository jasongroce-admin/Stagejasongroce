# Graphics log

## 2027-01-02: town pass

The valley is 9.6 km across. Harwick, Redmill, Low Station, Chapel End, and Fordham are street grids of procedural houses, shops, churches, factories, warehouses, a rail yard, water towers, a bridge, trees, fences, and parked cars. Terrain splats Megascans grass, mud, rubble, burnt ground, and rock, with roads, crop fields, a river, and town pads.

Intact buildings are one instanced mesh per style. Far houses swap to a cheaper silhouette. A hit fractures a building into chunks, then a collapse throws rubble that stays, with fire and a smoke column.

Bombardier mode holds heading, altitude, and speed. The target screen looks down, follows the bombs, then a skippable film shows the hit and returns the previous camera.

Placed counts and wall-clock frame times, Chrome on SwiftShader. No RTX 5070 was available, so these are not 5070 frame times. Ultra is the 5070 tier.

| Tier | Buildings | Trees | Cars | View | Idle frame | After a town blast |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| Light | 1101 | 312 | 90 | 1280×720 | 794 ms | 833 ms |
| Balanced | 2197 | 664 | 87 | 1280×720 | 3055 ms | 2819 ms |
| High | 3249 | 1008 | 93 | 1600×900 | 4325 ms | 4019 ms |
| Ultra | 4470 | 1488 | 87 | 1920×1080 | 5814 ms | 5525 ms |

A Balanced drop on Harwick collapsed a block of houses and filled the 2800 debris slots.

## 2027-01-02: first Over Target prototype

- Terrain splats five Megascans layers: grass, mud, rubble, burnt ground and rock. Craters darken the ground with the burnt scan.
- Sun, hemisphere fill, fog and a sky dome share one sun direction. Shadows turn on above Light.
- Explosions use pooled fire, smoke, dust, embers and a shock ring, plus point lights that flicker on nearby ground.
- Smoke columns linger and drift with the wind.
- Post pass: HDR bright extract, blur bloom, ACES tone map, a light warm grade. Replay adds letterbox and, on High and Ultra, a cheap depth blur.

## Destruction

A block house is built from instanced blocks, then pre-fractured into Voronoi cells. A hard hit hides the intact blocks and shows those cells. A collapse turns the cells into flying debris and fills the rest of the tier budget with smaller shards. Dust lifts with the blast. Settled pieces stay as rubble for the rest of the mission.

One Block house collapse, measured in the running game:

| Tier | Pre-fracture chunks | Pieces thrown | Debris alive after | View |
| --- | ---: | ---: | ---: | --- |
| Light | 36 | 280 | 328 | 1280×720 |
| Balanced | 90 | 700 | 748 | 1280×720 |
| High | 180 | 1400 | 1448 | 1600×900 |
| Ultra | 360 | 2800 | 2848 | 2560×1440 |

The extra debris past the thrown count comes from blocks knocked off before the collapse.

## Renderer choice

WebGPU and TSL were the first choice for debris, fire and smoke. This machine's Chrome reports `navigator.gpu === false`, and the only WebGL device is SwiftShader. The terrain, sky, particles and post pass are GLSL. Three.js WebGPURenderer does not run those ShaderMaterials, so a WebGPU build would need a second material path that could not be tested here. The shipped renderer is WebGL2, with instanced debris.

Ultra is the 5070 tier: 4096 shadows, bloom, 2800 collapse pieces, 9000 debris slots, denser smoke. Light keeps shadows off and throws 280 pieces so a laptop has less to draw.

## Frame times on this machine

Chrome, SwiftShader, one Block house collapse. These are wall-clock frame times, not a 5070 measurement. A 5070 was not available, so 60 fps at 1440p is the Ultra target and was not measured here.

| Tier | Idle frame | Collapse frame |
| --- | ---: | ---: |
| Light, 1280×720 | 876 ms | 957 ms |
| Balanced, 1280×720 | 1148 ms | 776 ms |
| High, 1600×900 | 1986 ms | 2031 ms |
| Ultra, 2560×1440 | 4000 ms | 4300 ms |

## Simulation placement

Blood 0.0.30 built `sim/otsim.wasm`. Debris step times, heights kept resident:

| Pieces | JavaScript | Blood WASM | JavaScript worker round trip |
| --- | ---: | ---: | ---: |
| 700 | 0.072 ms | 0.077 ms | 0.297 ms |
| 2800 | 0.080 ms | 0.098 ms | 0.333 ms |
| 9000 | 0.270 ms | 0.308 ms | 0.680 ms |

JavaScript on the main thread was fastest at collapse size, so that is the playable path. `?kernel=blood` still runs the WebAssembly kernel. The worker lost because the copy out and back cost more than the step.
