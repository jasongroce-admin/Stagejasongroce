// The Long Shadow. The aliens, battle 5. Its name, goal and map size are in index.js.
export default {
  seed: 174,
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 150, // how big an army the computer builds up to
  wave: 3, // how many waves ahead its first attack counts as
  start: { res: { a: 600, b: 700, c: 400 }, units: { mole: 6, grey: 9, slothcat: 5, toad: 3, octopus: 1, jelly: 2, armadillo: 1, nordic: 1, vael: 1 }, bldg: ['ark', 'genelab', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat'] },
  enemyStart: { bldg: ['hq', 'barracks', 'motor', 'workshop', 'tower', 'tower', 'bunker', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 4, rifleman: 12, gunner: 5, rocket: 4, sniper: 2, medic: 2, jeep: 1, tank: 2, bike: 3 } },
  story: [
    'The humans built a fortress in the burned forest.',
    'Upgrade to a Dominion. Raise tortoises, and wake a giant.',
    'Leave nothing standing.',
  ],
};
