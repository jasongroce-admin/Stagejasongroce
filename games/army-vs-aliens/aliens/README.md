# Alien creatures

`creatures.vhc` holds all 22 creatures and their upgrade parts (claws, hides, muscle, plates, collar, venom). They were sculpted for this game in Blender from the game's own earlier shapes; no outside models were used.

The file is one gzip of a short list followed by plain numbers: corners, triangles at three levels of detail, 24 to 44 bones, 17 poses (12 of a stride, 5 of an attack), shade, fur length and muscle. `js/skin.js` opens it, works out the surface directions, and paints skin, fur, scales, scars, mud and rust. Sizes are set in `BEAST` in `js/models.js`, side colours in `SUIT` in `js/skin.js`.
