// The Last Fort. The aliens, battle 6. Its name, goal and map size are in index.js.
export default {
  seed: 191,
  enemy: 3, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 200, // how big an army the computer builds up to
  wave: 3, // how many waves ahead its first attack counts as
  start: { res: { a: 700, b: 800, c: 500 }, units: { mole: 8, grey: 15, slothcat: 10, toad: 4, eel: 2, octopus: 2, chameleon: 2, jelly: 2, tortoise: 1, nordic: 1, vael: 1 }, bldg: ['ark', 'genelab', 'smelter', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat'] },
  enemyStart: { bldg: ['hq', 'barracks', 'barracks', 'motor', 'workshop', 'tower', 'tower', 'tower', 'bunker', 'bunker', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 5, rifleman: 21, gunner: 8, rocket: 7, sniper: 3, medic: 3, bike: 6, jeep: 2, tank: 4, howitzer: 2 } },
  story: [
    'Their lieutenant leads the last army on this world.',
    'Its Command Post is the heart of the human resistance.',
    'Break it, and every ounce of gold on Earth is yours.',
  ],
};
