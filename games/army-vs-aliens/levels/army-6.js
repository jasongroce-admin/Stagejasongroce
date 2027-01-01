// Field Promotion. The Army, battle 6. Its name, goal and map size are in index.js.
export default {
  seed: 186,
  enemy: 3, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 200, // how big an army the computer builds up to
  wave: 5, // how many waves ahead its first attack counts as
  start: { res: { a: 700, b: 800, c: 500 }, units: { engineer: 8, rifleman: 15, gunner: 6, rocket: 6, sniper: 2, medic: 3, transport: 1, tank: 3, officer: 1 }, bldg: ['hq', 'barracks', 'depot', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent'] },
  enemyStart: { bldg: ['ark', 'genelab', 'genelab', 'works', 'splicer', 'mast', 'mast', 'mast', 'mast', 'burrow', 'burrow', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat'], units: { mole: 5, grey: 20, slothcat: 15, toad: 8, reptile: 8, eel: 4, jelly: 2, chameleon: 2, nordic: 1, octopus: 2, tortoise: 4, quillback: 1, hound: 6, giant: 1 } },
  story: [
    "They dug in around the crater where their ship came down. Its hold is filling with Earth's gold.",
    'Their Landing Ark commands every alien on the planet, and something very tall walks beside it. Build a Launch Site and put a strike satellite in orbit.',
    'This is it, Lieutenant. End it, and the medal is yours.',
  ],
  won: 'The Mothership crater is quiet. The general pins the medal on you himself: Captain, now. A true field promotion. Then the roll call comes up short.',
};
