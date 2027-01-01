// The Full Hold. The aliens, battle 9: fill the ark with gold while everyone who is left comes for it, then take off. Its name, goal and map size are in index.js.
export default {
  seed: 269, map: { vert: true, home: [0.2, 0.52], foe: [0.84, 0.5] },
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 50, // how big an army the computer builds up to
  keep: 'ark', keepHp: 4000, // lost when this falls
  start: { res: { a: 800, b: 900, c: 400 }, units: { mole: 12, grey: 9, slothcat: 5, toad: 4, reptile: 4, eel: 2, jelly: 2, tortoise: 1, vael: 1 }, bldg: ['ark', 'genelab', 'smelter', 'works', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'vats', 'mast', 'mast'] },
  startLvl: 2,
  enemyStart: { bldg: ['hq', 'barracks', 'barracks', 'motor', 'workshop', 'tower', 'tower', 'bunker', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 6, rifleman: 6, gunner: 3, rocket: 3, medic: 1, tank: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'haul', calm: 1, k: 'c', n: 2000, say: 'Put most of your moles on gold, and build a Smelter beside the next outcrop. What you spend still counts. They will come from the north and from the south.',
      waves: { first: 75, every: 58, from: [[0.24, 0.03], [0.26, 0.97]], mix: [{ rifleman: 4 }, { rifleman: 4, gunner: 1 }, { bike: 4, rifleman: 2 }, { rifleman: 5, gunner: 2 }, { jeep: 2, rifleman: 4 }, { rifleman: 5, rocket: 2, gunner: 2 }, { tank: 1, rifleman: 5, gunner: 1 }, { tank: 1, rifleman: 6, gunner: 2, rocket: 2 }] } },
    { t: 'smash', tag: 'flak', goal: 'Destroy the three Flak Guns by the river', say: 'The hold is full, but their Flak Guns would bring the ark down. Three of them stand across the river. Go and get them.' },
    { t: 'hold', calm: 1, name: 'the ark', goal: 'Guard the ark until it lifts off', time: 100, r: 7, at: [0.2, 0.52], say: 'Everyone back to the ark! Its engines are warming up, and they are throwing in everything they have.',
      waves: { first: 6, every: 24, from: [[0.24, 0.03], [0.48, 0.5], [0.26, 0.97]], mix: [{ rifleman: 6, gunner: 1 }, { bike: 4, jeep: 1 }, { tank: 1, rifleman: 5 }, { rifleman: 6, gunner: 2, rocket: 2 }] } },
  ],
  camps: [
    { at: [0.56, 0.22], bldg: ['flak', 'tower'], tag: 'flak', units: { rifleman: 4, gunner: 1 } },
    { at: [0.57, 0.53], bldg: ['flak', 'bunker'], tag: 'flak', units: { rifleman: 4, rocket: 1, gunner: 1 } },
    { at: [0.58, 0.82], bldg: ['flak', 'tower'], tag: 'flak', units: { rifleman: 4, gunner: 1 } },
  ],
  story: [
    'One valley is left with gold in the ground, and every human who can still hold a rifle is on the way to it.',
    'Fill the hold. They will come from the north and the south, and their Flak Guns by the river keep the ark on the ground.',
    'Gold first, then the guns, then home. Do not be late, Vael.',
  ],
  won: 'The ark lifts, heavy and slow, and the valley gets small. The holds are full at last. Vael looks up. There are other worlds, and the nearest one is red.',
};
