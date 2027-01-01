// Lift-Off. The Army, battle 9: hold a launch site from two sides, then use what it put in orbit. Its name, goal and map size are in index.js.
export default {
  seed: 237, map: { river: false, home: [0.5, 0.55], foe: [0.84, 0.14], roads: [[[0.5, 0.55], [0.3, 0.72], [0.03, 0.86]], [[0.5, 0.55], [0.74, 0.6], [0.97, 0.52]]] },
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 110, // how big an army the computer builds up to
  hero: 'Captain',
  keep: 'launch', keepHp: 1200, // lost when this falls
  start: { res: { a: 900, b: 1000, c: 600 }, units: { engineer: 9, rifleman: 9, gunner: 5, rocket: 6, medic: 2, sniper: 2, tank: 2, officer: 1 }, bldg: ['hq', 'launch', 'barracks', 'depot', 'motor', 'tent', 'tent', 'tent', 'tent', 'tent', 'farm', 'tower', 'tower', 'bunker'] },
  startLvl: 2,
  enemyStart: { bldg: ['ark', 'genelab', 'genelab', 'works', 'splicer', 'mast', 'mast', 'mast', 'mast', 'burrow', 'burrow', 'burrow', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat'], units: { mole: 6, grey: 10, slothcat: 8, toad: 4, reptile: 6, eel: 2, jelly: 2, tortoise: 2, giant: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'hold', calm: 1, type: 'launch', name: 'the Launch Site', time: 420, r: 4.5, gift: 'orbital', say: 'They come up the west road and the east road, in turns. Towers and mines on both. If the rocket falls, it is over.',
      waves: { first: 60, every: 46, from: [[0.05, 0.86], [0.95, 0.52]], mix: [{ slothcat: 5 }, { grey: 4, slothcat: 3 }, { slothcat: 6, toad: 2 }, { grey: 5, reptile: 2 }, { hound: 5, slothcat: 4 }, { grey: 5, toad: 3, reptile: 2 }, { octopus: 1, slothcat: 7 }, { tortoise: 1, grey: 5, toad: 3 }] } },
    { t: 'smash', type: 'ark', say: 'The satellite is up. Press X and click anything you can see. Break the last Ark.' },
  ],
  story: [
    'There is one Ark left, and it is calling the ship in orbit back for another load. We have one rocket, one satellite to put on it, and seven minutes of fuelling to go.',
    'The launch field is open on both sides. They know what it is, and they are coming for it from west and east.',
    'Hold it until lift-off. After that the sky is on our side.',
  ],
  won: 'Something burns up high over the valley, slow and gold, like a second sunset. The radio stays quiet for a long time. Then somebody laughs. It is over, Major. Or so everyone says, until the snow starts to glow.',
};
