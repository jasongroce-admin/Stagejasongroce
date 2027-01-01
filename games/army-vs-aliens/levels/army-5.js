// Iron Spearhead. The Army, battle 5. Its name, goal and map size are in index.js.
export default {
  seed: 169,
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 150, // how big an army the computer builds up to
  wave: 1, // how many waves ahead its first attack counts as
  start: { res: { a: 700, b: 1300, c: 500 }, units: { rifleman: 12, gunner: 4, rocket: 4, medic: 2, jeep: 1, officer: 1 }, bldg: [] },
  // played in stages, see js/quest.js
  stages: [
    { t: 'take', name: 'the burned crossroads', say: 'Clear the crossroads. Everything you build will stand on it. The bridges stay blocked until you hold it.', guard: { units: { grey: 5, slothcat: 5, toad: 1, reptile: 1 }, bldg: ['burrow', 'habitat'] }, counter: { slothcat: 5, hound: 3 } },
    { t: 'camp', say: 'The bridges are open. Engineers and two battle tanks are on their way. Collect the crates.', help: { engineer: 6, tank: 2 }, crates: 15 },
    { t: 'army', n: 40, lvl: 2, say: 'Dig in, build up and get ready for their attacks.' },
    { t: 'smash', type: 'works', say: 'The Beast Works raises their biggest creatures. Break it first.' },
    { t: 'finish', say: 'Their beasts are done. Bring the whole colony down.' },
  ],
  enemyStart: { bldg: ['ark', 'genelab', 'works', 'splicer', 'mast', 'mast', 'burrow', 'habitat', 'habitat', 'habitat', 'habitat'], units: { mole: 4, grey: 9, slothcat: 10, toad: 4, reptile: 3, eel: 2, tortoise: 2, hound: 3 } },
  story: [
    'One crossroads leads through the burned forest, and the aliens are sitting on it.',
    'Their colony lies behind it, with a Beast Works that raises tortoises the size of tanks.',
    'Take the crossroads, set up camp there and build the spearhead that ends this.',
  ],
};
