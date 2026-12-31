# Buildings

`base.vhc` holds everything that stands still: Army and alien buildings, the three neutral sites, mines, supplies, gold rocks and the oil pump. They were made for this game in Blender from the game's own earlier shapes; no outside models were used.

The file is one gzip of a short list followed by plain numbers. Plain blocks are stored as boxes and get their worn edges in the browser. Shapes that repeat (sandbags, barrels, windows, pipes) are stored once and copied. `js/house.js` puts each building together and `js/coat.js` paints it with dirt, rust and faded paint. Sizes are set in `BASE`, `CAMP` and `SITE` in `js/models.js`.
