# Soldiers

`squad.vhc` holds all eight bodies (four levels of detail) and their moves, gzipped. The weapons and gear were rebuilt in Blender with worn edges. Only the key poses are stored; `js/men.js` works out the ones between them, 30 a second.
The `.webp` files are the faces (with dirt, stubble and tired eyes painted on) and the cloth folds. `js/men.js` reads and draws them.

- **Body and face**: MakeHuman, CC0.
- **Running and carrying**: the data used was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- **Hand grips**: finger poses from Handcraft, copyright (c) 2026 Kevin Ngo, MIT License (`HANDCRAFT-LICENSE.txt`).
- Uniforms, gear, weapons, medical case, log and wrench: made for this game.

If the files cannot be loaded, the game keeps the drawn soldiers of `js/troops.js` instead.
