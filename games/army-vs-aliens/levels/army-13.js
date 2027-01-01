// Heavy Steps. The Army, battle 13: two Titan Walkers and whoever can keep up, straight through three shielded lines. Its name, goal and map size are in index.js.
export default {
  seed: 401, map: { river: false, home: [0.1, 0.86], foe: [0.9, 0.12], roads: [[[0.1, 0.86], [0.36, 0.66], [0.56, 0.5], [0.74, 0.32], [0.9, 0.12]]] }, land: [0.1, 0.86], sites: 0,
  squad: true, need: 6, // no base and no workers. This many of your own have to live
  hero: 'Major',
  start: { res: { a: 0, b: 0, c: 0 }, units: { officer: 1, titan: 2, railgun: 1, rifleman: 9, gunner: 4, rocket: 3, flamer: 2, sniper: 2, medic: 4 }, bldg: [] },
  enemyStart: { bldg: [], units: [] },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'smash', tag: 'dome', goal: 'Break the three Nautilus Domes', mark: 'Nautilus Dome', say: 'Nothing gets through a dome from outside until it runs dry. So walk in. The Titans go first, and everyone else stays behind their legs.' },
    { t: 'go', n: 6, at: [0.9, 0.12], r: 6, name: 'the old bridgehead', say: 'The road is open. Bring at least six of yours to the bridgehead, and do not stop for anything.' },
  ],
  camps: [
    { at: [0.35, 0.65], bldg: ['nautilus', 'mast'], tag: 'dome', hp: 900, units: { grey: 6, slothcat: 5, toad: 2 } },
    { at: [0.56, 0.5], bldg: ['nautilus', 'mast', 'burrow'], tag: 'dome', hp: 1000, units: { grey: 7, toad: 3, reptile: 3, newt: 1 }, answer: { units: { slothcat: 8, hound: 2 }, from: [0.5, 0.2] } },
    { at: [0.74, 0.32], bldg: ['nautilus', 'prism', 'mast'], tag: 'dome', hp: 1100, units: { grey: 7, reptile: 3, toad: 3, tortoise: 1 }, answer: { units: { mammoth: 1, grey: 4, slothcat: 4 }, from: [0.92, 0.5] } },
  ],
  patrols: [
    { units: { slothcat: 3 }, way: [[0.3, 0.44], [0.46, 0.6], [0.2, 0.62]] },
    { units: { grey: 3 }, way: [[0.62, 0.7], [0.66, 0.42], [0.46, 0.76]] },
  ],
  tips: [
    'A Titan treads on whatever gets close to its feet, so let the packs come to it. Keep rockets near it, because aircraft are the one thing it fears.',
    'Inside a dome your shots count in full. Press A and click right beside the building in the middle.',
    'Medics patch up anyone on foot, but not the Titans. Share the hits between the two.',
  ],
  story: [
    'The signal broke off in the middle, but half a song was enough. Something heard it, and it is walking here through the thaw.',
    'They have laid three lines across the fields, each one under a dome of light that no shell gets through.',
    'The workshop has finished two machines nobody has tried yet. They are called Titans, Major, and the only road to the bridgehead runs straight ahead.',
  ],
  won: 'The first Titan stops at the bridgehead and steams in the rain. Children will draw it for years, always much too big. It is not much too big. Then the sky over the orchards opens.',
};
