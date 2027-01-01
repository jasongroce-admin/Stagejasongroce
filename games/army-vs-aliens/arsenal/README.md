# Arsenal

The newer units and defenses, which open every third battle from battle 7 on. Each file is loaded only when a battle can use it.

- `seven.vhc` (battle 7 and survival): Ember Newt, Mortar Pit, Barnacle Mortar, and the Flame Trooper's tanks, mask and flamethrower. The soldier inside that kit is the game's own rifleman.
- `ten.vhc` (battle 10 and survival): Rail Cannon, Laser Turret, Pistol Shrimp and Prism Coral.
- `thirteen.vhc` (battle 13 and survival): Titan Walker, Shield Generator, War Mammoth and Nautilus Dome. The domes of light are drawn by `js/domes.js`.

All of it was modelled for this game. Each file is one gzip of a short list followed by plain numbers. `js/arsenal.js` unpacks it, paints it and hands it to the rest of the game. `js/burner.js` dresses the Flame Trooper. What the weapons do is in `js/arms.js`, and the numbers are in `js/data.js`.
