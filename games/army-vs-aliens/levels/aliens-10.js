// Nothing Gets Out. The aliens, battle 10: stop three convoys on a red world. Its name, goal and map size are in index.js.
export default {
  seed: 347, map: { river: false, homes: false, home: [0.2, 0.22], foe: [0.86, 0.14], track: [[0.9, 0.24], [0.76, 0.42], [0.5, 0.48], [0.34, 0.66], [0.3, 0.985]], roads: [[[0.2, 0.22], [0.42, 0.5]], [[0.2, 0.22], [0.5, 0.16], [0.86, 0.14]]] },
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 36, // how big an army the computer builds up to
  start: { res: { a: 1200, b: 900, c: 500 }, units: { mole: 12, grey: 8, slothcat: 5, toad: 3, reptile: 2, jelly: 2, shrimp: 2, vael: 1 }, bldg: ['ark', 'genelab', 'works', 'smelter', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'vats', 'vats', 'prism'] },
  startLvl: 2,
  enemyStart: { bldg: ['hq', 'barracks', 'motor', 'workshop', 'tower', 'laser', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 6, rifleman: 6, gunner: 2, rocket: 2, medic: 1, jeep: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'stop', calm: 1, goal: 'Stop the trucks', max: 4, hp: 300, say: 'The first convoy rolls in a minute and a half. They drive in a line, and a Pistol Shrimp shoots through a whole line. Wait beside the road.',
      runs: [{ at: 90, trucks: 4, guard: { rifleman: 5, bike: 2 } }, { at: 215, trucks: 5, guard: { rifleman: 6, gunner: 2, jeep: 1 } }, { at: 340, trucks: 6, guard: { rifleman: 6, rocket: 2, gunner: 2, tank: 1 } }] },
    { t: 'smash', type: 'hq', say: 'No more trucks. Now go up the road they came from and close the door behind them. The ark has sent you some heavy help.', arrive: { at: [0.28, 0.3], units: { tortoise: 2, shrimp: 1, grey: 6, reptile: 3, toad: 2 } } },
  ],
  tips: [
    'The small map shows the road the trucks take. Put your Pistol Shrimps where it bends, so they look along the line.',
    'Slow them down: an Electric Eel stops an engine for a moment.',
  ],
  story: [
    'The next world over was supposed to be empty. Red sand, a little gold, nobody home. But there are tyre marks in the sand, Vael.',
    'Humans got here first. They have packed the gold on trucks, and the trucks are leaving for their ship.',
    'Three convoys, fifteen trucks. Let no more than four of them through.',
  ],
  won: 'The last truck burns slowly in the thin air. In its cab there is a photograph of a green valley. Vael turns it over and keeps it.',
};
