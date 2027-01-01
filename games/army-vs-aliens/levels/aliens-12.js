// Lights Out. The aliens, battle 12: a fortress of lasers, and the three generators that feed them. Its name, goal and map size are in index.js.
export default {
  seed: 389, map: { river: false, homes: false, home: [0.16, 0.82], foe: [0.72, 0.28], roads: [[[0.16, 0.82], [0.2, 0.3], [0.5, 0.1]], [[0.16, 0.82], [0.6, 0.86], [0.9, 0.6]]] },
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 40, // how big an army the computer builds up to
  night: { p: 0.9, e: 0.75 }, // how far each side sees, compared with daylight
  start: { res: { a: 1300, b: 900, c: 500 }, units: { mole: 12, grey: 9, slothcat: 6, toad: 3, reptile: 3, chameleon: 2, newt: 2, jelly: 2, shrimp: 1, nordic: 1, vael: 1 }, bldg: ['ark', 'genelab', 'genelab', 'works', 'smelter', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'vats', 'vats', 'prism'] },
  startLvl: 2,
  enemyStart: { bldg: ['hq', 'barracks', 'motor', 'workshop', 'tower', 'bunker', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 6, rifleman: 8, gunner: 3, rocket: 3, medic: 1, tank: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'smash', tag: 'power', goal: 'Knock out the three generators', mark: 'Generator', say: 'Six Laser Turrets ring the fort, two on each generator. Leave the lasers alone. Break a generator and its two go dark.' },
    { t: 'smash', type: 'hq', say: 'It is dark in there now, and they are afraid of the dark. Good. Take the big ones in with you.', arrive: { at: [0.24, 0.74], units: { tortoise: 2, giant: 1, grey: 6, toad: 3 } } },
  ],
  camps: [
    { at: [0.3, 0.3], bldg: ['depot', 'tower'], tag: 'power', grid: 'west', units: { rifleman: 6, gunner: 1 }, answer: { units: { rifleman: 6, flamer: 1 }, from: [0.5, 0.1] } },
    { at: [0.62, 0.8], bldg: ['depot', 'bunker'], tag: 'power', grid: 'south', units: { rifleman: 6, gunner: 1 }, answer: { units: { bike: 4, rifleman: 3 }, from: [0.9, 0.6] } },
    { at: [0.91, 0.52], bldg: ['depot', 'tower'], tag: 'power', grid: 'east', units: { rifleman: 5, rocket: 2 } },
    { at: [0.52, 0.28], bldg: ['laser', 'laser'], on: 'west', units: { rifleman: 3 } },
    { at: [0.62, 0.47], bldg: ['laser', 'laser'], on: 'south', units: { rifleman: 3 } },
    { at: [0.84, 0.4], bldg: ['laser', 'laser'], on: 'east', units: { rifleman: 3 } },
  ],
  tips: [
    'Each generator feeds the two Laser Turrets nearest to it. When it falls, they go dark for good.',
    'The Nordic can open a portal right beside a generator. Select it with a few troops, press O and click inside the circle.',
  ],
  story: [
    'The red world again, at night. The humans have built a fort around their ship and filled it with light that cuts.',
    'Light needs power. They have hidden three generators out in the sand, and they think nobody can see the cables from above.',
    'Put the lights out, Vael. Then put the rest out.',
  ],
  won: 'The fort is quiet, and for the first time in weeks you can see the stars from it. One of them is moving. It is not one of yours.',
};
