// No Bridges. The aliens, battle 7: the bridges are blown, so the river has to be crossed some other way. Its name, goal and map size are in index.js.
export default {
  seed: 247, map: { vert: true, blown: true }, sites: 2,
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  army: 46, // how big an army the computer builds up to
  start: { res: { a: 700, b: 800, c: 600 }, units: { mole: 8, grey: 9, slothcat: 5, toad: 3, reptile: 4, jelly: 2, tortoise: 1, nordic: 1, vael: 1 }, bldg: ['ark', 'genelab', 'habitat', 'habitat', 'habitat', 'vats'] },
  startLvl: 2,
  guns: 840, // seconds before the enemy may dig in mortars, which could shell the landing from out of sight
  dock: [0.44, 0.62], ferry: 2, // a dock on your own bank, with this many boats
  enemyStart: { bldg: ['hq', 'barracks', 'barracks', 'motor', 'tower', 'tower', 'bunker', 'depot', 'tent', 'tent', 'tent'], units: { engineer: 5, rifleman: 9, gunner: 3, rocket: 3, medic: 1, jeep: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'take', awake: 1, at: [0.57, 0.49], name: 'the far landing', say: 'Load your troops on a Manta Ferry and set them down on the other bank, or let the Nordic open a portal across. Then hold the ground.', guard: { units: { rifleman: 7, gunner: 2, rocket: 1 }, bldg: ['tower', 'bunker'] }, counter: { rifleman: 5, bike: 3, gunner: 1 } },
    { t: 'smash', tag: 'dock', goal: 'Destroy their Boathouse', say: 'Their boats come from a Boathouse further up the river. Break it, and your moles can lay the middle bridge again in peace.' },
    { t: 'finish', mend: 1, say: 'The far bank is yours, and your moles have laid the middle bridge again. Bring everything you have and end it.' },
  ],
  camps: [{ at: [0.54, 0.24], bldg: ['boathouse', 'tower'], tag: 'dock', units: { rifleman: 6, gunner: 2 } }],
  tips: [
    'Select some troops and right-click a Manta Ferry to get them on board. Then select the ferry, press W and click the far bank.',
    'The Nordic is quicker for a small group. Select it with some troops, press O and click the other bank, inside the circle.',
  ],
  story: [
    'The fort has fallen, but its army has not. It slipped over the river in the night and blew every bridge behind it.',
    'They think water is a wall. Your mantas were bred in deeper water than this, and a Nordic does not need a bridge at all.',
    'Cross, Vael. Take the far landing, stop their boats, and bury their Command Post.',
  ],
  won: 'The river runs quiet again. The mantas circle slowly, waiting to be fed.',
};
