# Field Promotion graphics log

## 2026-12-28: realistic look
The version before this one is commit `a4a00e7`. The rules of the game, the campaign and the saves did not change.

### Going back
- **For one player:** Menu, then "Look: realistic". The next battle uses the old comic look. The choice is saved in the browser as `fieldPromotion.look2`.
- **For everyone:** in `js/world.js`, make `look` start as comic (`=== 'comic'` becomes `!== 'real'`).
- **Completely:** revert the commit that added this file. `js/real/` and `tbg/` are new folders that nothing else uses.

### The twelve techniques
| Technique | Where | Setting |
|---|---|---|
| 1 Noise at several sizes | ground, walls, bark, rock, paint | `js/real/ground.js`, `js/real/shapes.js`, `tbg/detail.js` |
| 2 Bumps from the same noise | ground, ruts, brick, cloth, bark | same files |
| 3 Varied shine | wet sand, metal, slate, snow | same files |
| 4 Corner shading | whole picture | `Post` in `tbg/sky.js`, off at the lowest level |
| 5 Light from the sky | every battle has its own sky and sun | `js/real/looks.js`, `sky` |
| 6 Soft and cloud shadows | whole field | `js/real/looks.js`, `clouds` |
| 7 Water reflection | reflects the sky only, plus depth and foam | `Water` in `tbg/sky.js` |
| 8 Light through leaves | trees and grass | `leafMat` in `js/real/scenery.js` |
| 9 Particles | dust, smoke, sparks, snow | `js/real/fx.js`, `tbg/fx.js` |
| 10 Mist and sun shafts | low ground | `js/real/looks.js`, `mist` (0 turns it off) |
| 11 Motion blur | not used, it makes a strategy field hard to read | |
| 12 Film colours | whole picture | `js/real/looks.js`, `grade` |

A full mirror image in the water (7) was left out because it draws the whole field a second time.

### Redone because it looked weird
Grass tufts looked like flat stickers (now real blades), surf was a wide white sheet, jungle mist hid units, river banks looked like beaches, bunkers looked like tubs, and earth banks looked like rugs.

### Also changed
- `closeBattle` in `js/main.js` hands graphics memory back after each battle. Before, the icon painter was never closed.
- Slow computers: the picture steps down by itself (`pace` in `js/real/view.js`). Touch devices start on the lighter version.

### Not measured
Frame rate on a real graphics card. A busy battle takes about 170 to 240 draw calls and 2 to 3.4 million triangles, shadows included.
