// The Last Ark. The Army, battle 15: the end of it. Its name, goal and map size are in index.js.
export default {
  seed: 433, map: { vert: true },
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 105, // how big an army the computer builds up to
  hero: 'General',
  start: { res: { a: 2000, b: 1800, c: 1200 }, units: { engineer: 14, rifleman: 14, gunner: 6, rocket: 6, sniper: 3, medic: 4, flamer: 3, tank: 3, railgun: 1, titan: 1, officer: 1 }, bldg: ['hq', 'barracks', 'barracks', 'motor', 'workshop', 'depot', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'farm', 'farm', 'tower', 'tower', 'laser', 'shield'] },
  startLvl: 3,
  enemyStart: { bldg: ['ark', 'genelab', 'genelab', 'works', 'works', 'splicer', 'mast', 'mast', 'mast', 'prism', 'nautilus', 'burrow', 'burrow', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat'], units: { mole: 8, grey: 24, slothcat: 18, toad: 10, reptile: 9, eel: 3, jelly: 3, newt: 3, tortoise: 3, shrimp: 2, mammoth: 2 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'smash', tag: 'bank', goal: 'Clear the two river forts', mark: 'River fort', say: 'Two forts hold the crossings. While they stand, nothing heavy gets over the river. Break them, and the whole valley comes with you.' },
    { t: 'hold', name: 'your Command Post', goal: 'Hold against their last attack', time: 150, r: 6, at: [0.18, 0.8], say: 'They know what is coming, and they are throwing it all at you first. Two and a half minutes. Everyone back to the line!', gift: 'orbital',
      waves: { first: 5, every: 24, from: [[0.46, 0.5], [0.2, 0.3], [0.5, 0.94]], mix: [{ slothcat: 8, grey: 4 }, { hound: 5, slothcat: 4 }, { grey: 7, toad: 3, reptile: 2 }, { mammoth: 1, slothcat: 5, grey: 4 }] } },
    { t: 'smash', type: 'ark', say: 'The satellite answers again. Press X and click what you see. Everyone who can walk is walking with you, General. Finish it.', arrive: { at: [0.24, 0.74], units: { titan: 1, tank: 2, rifleman: 8, gunner: 3, rocket: 3, medic: 2 } } },
  ],
  camps: [
    { at: [0.58, 0.74], bldg: ['nautilus', 'prism', 'mast'], tag: 'bank', units: { grey: 11, toad: 4, reptile: 4, slothcat: 6, tortoise: 1 } },
    { at: [0.52, 0.26], bldg: ['nautilus', 'mast', 'burrow'], tag: 'bank', units: { grey: 11, toad: 4, newt: 2, slothcat: 6, tortoise: 1 } },
  ],
  tips: [
    'You start with everything unlocked. Put the workshop to work first: armour and Plasma Rounds pay for themselves in a battle this long.',
    'A dome only stops shots from outside. Walk your Titan right in, and it is just a building again.',
    'Keep a strong group at home. They will come for your Command Post in the middle of all this.',
  ],
  story: [
    'It came down at sunrise, on the same hill where the first one landed. The biggest Ark anyone has seen, and the last.',
    'They made you a general this morning. There was no ceremony, because there was no time.',
    'Every truck that still drives is on the road to Harlan, and the six hundred from the cellars are on them. They asked to come. Take the forts on the river, hold the line, and end this where it started.',
  ],
  won: 'The Ark goes dark from the bottom up, one window after another. Somebody rings the church bell in Harlan, badly, for a long time. The general sits down on the steps of a farmhouse, takes off the medal, and gives it to a girl who wants to know whether it is real. It is. So is the morning.',
};
