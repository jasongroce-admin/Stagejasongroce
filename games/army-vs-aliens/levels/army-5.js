// Iron Spearhead. The Army, battle 5. Its name, goal and map size are in index.js.
export default {
  seed: 169,
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 150, // how big an army the computer builds up to
  wave: 3, // how many waves ahead its first attack counts as
  start: { res: { a: 600, b: 700, c: 400 }, units: { engineer: 6, rifleman: 9, gunner: 4, rocket: 3, medic: 2, jeep: 1, officer: 1 }, bldg: ['hq', 'barracks', 'tent', 'tent', 'tent', 'tent', 'tent'] },
  enemyStart: { bldg: ['ark', 'genelab', 'works', 'splicer', 'mast', 'mast', 'burrow', 'habitat', 'habitat', 'habitat', 'habitat'], units: { mole: 4, grey: 9, slothcat: 10, toad: 4, reptile: 3, eel: 2, tortoise: 2, hound: 3 } },
  story: [
    'High command is sending you the new battle tanks.',
    'Upgrade to a Fortress, build tanks and lead them in a spearhead. Stealth jets can strike from the air.',
    'Their colony is past the burned forest. Bring it down.',
  ],
};
