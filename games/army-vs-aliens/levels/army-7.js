// The Ones We Left. The Army, battle 7: a night raid with a handful of soldiers and no base. Its name, goal and map size are in index.js.
export default {
  seed: 203, map: { vert: true }, land: [0.2, 0.94], sites: 0,
  squad: true, need: 12, // no base and no workers. This many of your own have to live
  hero: 'Captain',
  night: { p: 0.9, e: 0.62 }, // how far each side sees, compared with daylight
  start: { res: { a: 0, b: 0, c: 0 }, units: { officer: 1, rifleman: 5, sniper: 3, hunter: 2, medic: 2, rocket: 2, flamer: 2 }, bldg: [] },
  enemyStart: { bldg: [], units: [] },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'free', goal: 'Break open the four holding pens', say: 'Knock a pen down and everyone inside joins you. They see badly in the dark, so let the snipers shoot first and keep the medics close.' },
    { t: 'go', home: 1, n: 12, at: [0.2, 0.94], r: 6, name: 'the trucks', say: 'That is all of them. Get back to where you came in. At least twelve have to make it.' },
  ],
  camps: [
    { at: [0.1, 0.62], bldg: ['smelter'], held: { rifleman: 4, medic: 1 }, name: 'First pen', units: { grey: 4, slothcat: 3 } },
    { at: [0.28, 0.12], bldg: ['smelter', 'mast'], held: { rocket: 3, rifleman: 2 }, name: 'Hill pen', units: { grey: 4, toad: 2, slothcat: 3 }, answer: { units: { slothcat: 6, grey: 2 }, from: [0.3, 0.42] } },
    { at: [0.74, 0.24], bldg: ['smelter', 'mast', 'burrow'], held: { gunner: 4, sniper: 2 }, name: 'Road pen', units: { grey: 5, newt: 1, reptile: 2, toad: 2, chameleon: 1 }, answer: { units: { hound: 4, slothcat: 5, grey: 4 }, from: [0.72, 0.5] } },
    { at: [0.74, 0.74], bldg: ['smelter', 'mast', 'burrow'], held: { rifleman: 5, medic: 1 }, name: 'River pen', units: { grey: 4, newt: 1, toad: 3, slothcat: 4, reptile: 2 }, answer: { units: { slothcat: 7, grey: 4, toad: 2 }, from: [0.97, 0.6] } },
  ],
  patrols: [
    { units: { slothcat: 4 }, way: [[0.26, 0.72], [0.42, 0.52], [0.3, 0.36]] },
    { units: { grey: 3, toad: 1 }, way: [[0.36, 0.24], [0.5, 0.1], [0.38, 0.46]] },
    { units: { grey: 4 }, way: [[0.6, 0.78], [0.62, 0.52], [0.9, 0.56]] },
    { units: { grey: 3, toad: 1, reptile: 1 }, way: [[0.68, 0.34], [0.52, 0.22], [0.92, 0.12]] },
  ],
  tips: [
    'Press Q to select everyone, then A and click the yellow ring on the small map. Nobody new is coming, so stay together.',
    'Select the two Jungle Fighters, press J and click the woods beside a pen. In the dark they strike before anyone sees them.',
    'Your two Flame Troopers burn a whole pack at short range. Let them lead when sloth cats come, and when you reach a bunker.',
    'Hurt soldiers? Stop for a moment. The medics patch up anyone on foot close by.',
  ],
  story: [
    'The crater has gone quiet, Captain. But roll call came up short: twenty-two of ours never walked out of that fight.',
    'A scout saw them in Blackwater Woods, locked in four holding pens. By morning the aliens will have moved them.',
    'No base and no backup. Seventeen of you go in tonight. Break them out and bring them home.',
  ],
  won: 'The trucks pull out before sunrise. Nobody says much, and nobody is missing who could still be found.',
};
