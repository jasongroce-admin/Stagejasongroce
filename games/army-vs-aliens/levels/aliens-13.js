// Old Bones. The aliens, battle 13: four War Mammoths in the ice, and the humans who are digging them out. Its name, goal and map size are in index.js.
export default {
  seed: 443, map: { river: false, homes: false, home: [0.16, 0.5], foe: [0.84, 0.5], roads: [[[0.16, 0.5], [0.34, 0.2], [0.62, 0.16], [0.84, 0.5]], [[0.16, 0.5], [0.34, 0.8], [0.62, 0.84], [0.84, 0.5]]] },
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 60, // how big an army the computer builds up to
  start: { res: { a: 1300, b: 1000, c: 600 }, units: { mole: 12, grey: 10, slothcat: 6, toad: 4, reptile: 4, newt: 1, jelly: 3, tortoise: 1, vael: 1 }, bldg: ['ark', 'genelab', 'genelab', 'works', 'splicer', 'smelter', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'vats', 'vats', 'nautilus'] },
  startLvl: 3,
  enemyStart: { bldg: ['hq', 'barracks', 'barracks', 'motor', 'workshop', 'tower', 'tower', 'laser', 'laser', 'shield', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 6, rifleman: 14, gunner: 5, rocket: 7, medic: 2, tank: 2, railgun: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'free', goal: 'Free the four mammoths', say: 'They sleep in the ice at four digging sites, and the humans keep them fenced in. Break the site, and the old one inside wakes up. It will be on your side and in a bad mood.' },
    { t: 'smash', type: 'hq', say: 'Four of them, awake after ten thousand years. Point them at the Command Post and stand well back.' },
  ],
  camps: [
    { at: [0.36, 0.22], bldg: ['depot', 'tower'], held: { mammoth: 1 }, name: 'North dig', units: { rifleman: 9, gunner: 3, rocket: 1 } },
    { at: [0.36, 0.79], bldg: ['depot', 'bunker'], held: { mammoth: 1 }, name: 'South dig', units: { rifleman: 9, rocket: 3, gunner: 1 } },
    { at: [0.6, 0.18], bldg: ['depot', 'shield', 'tower'], held: { mammoth: 1 }, name: 'Far north dig', units: { rifleman: 9, gunner: 3, flamer: 2, rocket: 3 }, answer: { units: { jeep: 2, rifleman: 5 }, from: [0.84, 0.3] } },
    { at: [0.6, 0.83], bldg: ['depot', 'shield', 'laser'], held: { mammoth: 1 }, name: 'Far south dig', units: { rifleman: 9, gunner: 3, railgun: 1, rocket: 3 }, answer: { units: { tank: 1, rifleman: 5 }, from: [0.84, 0.7] } },
  ],
  tips: [
    'Each digging site holds one War Mammoth. Free the two near ones first, and let them do the heavy work at the others.',
    'A Shield Generator stops shots from outside. Troops that walk in, like sloth cats and mammoths, do not care.',
  ],
  story: [
    'The moving star was a ship. It went by without a word and stopped at a white moon, where nothing has lived for ten thousand years.',
    'Nothing that is awake. Our oldest songs are about that ice, Vael, and about who lies down there.',
    'The humans are digging. Get to the old ones first.',
  ],
  won: 'The four of them stand on the hill in a row and look at the black sky. Then the oldest one lifts its trunk, and every beast in the ark answers.',
};
