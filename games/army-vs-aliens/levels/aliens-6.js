// The Last Fort. The aliens, battle 6. Its name, goal and map size are in index.js.
export default {
  seed: 191,
  enemy: 3, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 200, // how big an army the computer builds up to
  wave: 1, // how many waves ahead its first attack counts as
  start: { res: { a: 700, b: 800, c: 500 }, units: { mole: 8, grey: 18, slothcat: 10, toad: 7, eel: 2, octopus: 2, chameleon: 2, jelly: 3, reptile: 4, tortoise: 3, nordic: 2, vael: 1 }, bldg: ['ark', 'genelab', 'smelter', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat'] },
  enemyStart: { bldg: ['hq', 'barracks', 'barracks', 'motor', 'workshop', 'tower', 'tower', 'tower', 'bunker', 'bunker', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 5, rifleman: 12, gunner: 3, rocket: 4, sniper: 3, medic: 3, bike: 6, jeep: 2, tank: 3, howitzer: 2 } },
  story: [
    'Their lieutenant leads the last army on this world.',
    'Its Command Post is the heart of the human resistance.',
    'Break it, and every ounce of gold on Earth is yours.',
  ],
  won: 'The last fort is silent, and the gold is yours. Almost all of it. Behind the smoke, their army has slipped away over the river.',
};
