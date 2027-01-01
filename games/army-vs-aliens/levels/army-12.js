// Cut the Line. The Army, battle 12: a small night column with two Rail Cannons against the clock. Its name, goal and map size are in index.js.
export default {
  seed: 331, map: { vert: false }, land: [0.1, 0.92], sites: 0,
  squad: true, // no base and no workers
  limit: 300, clock: 'Signal complete', late: 'The call went out. Somewhere up there, something has turned around.', // seconds until the signal is complete
  hero: 'Major',
  night: { p: 0.95, e: 0.62 }, // how far each side sees, compared with daylight
  start: { res: { a: 0, b: 0, c: 0 }, units: { officer: 1, railgun: 2, rifleman: 7, gunner: 3, sniper: 3, hunter: 2, flamer: 3, rocket: 2, medic: 3 }, bldg: [] },
  enemyStart: { bldg: [], units: [] },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'smash', tag: 'call', goal: 'Silence the three Callers on the slopes', mark: 'Caller', say: 'Every Caller you break costs them a minute and a quarter. Shoot from far off with the Rail Cannons, and let the Flame Troopers meet whatever runs at you.' },
    { t: 'smash', tag: 'heart', goal: 'Destroy the Great Caller', mark: 'Great Caller', say: 'That was the last of the small ones. The big one stands on the ridge, with two crystals in front of it.' },
  ],
  camps: [
    { at: [0.46, 0.7], bldg: ['caller', 'mast'], tag: 'call', more: 75, say: 'The signal stutters! You gain a minute and a quarter', units: { grey: 6, slothcat: 4 }, answer: { units: { slothcat: 6, grey: 3 }, from: [0.3, 0.5] } },
    { at: [0.26, 0.38], bldg: ['caller', 'prism'], tag: 'call', more: 75, say: 'The signal stutters! You gain a minute and a quarter', units: { grey: 7, toad: 3 }, answer: { units: { slothcat: 9, newt: 1 }, from: [0.45, 0.2] } },
    { at: [0.78, 0.6], bldg: ['caller', 'prism', 'burrow'], tag: 'call', more: 75, say: 'The signal stutters! You gain a minute and a quarter', units: { grey: 6, reptile: 3, slothcat: 4 }, answer: { units: { hound: 7, slothcat: 4 }, from: [0.96, 0.4] } },
    { at: [0.72, 0.2], bldg: ['caller', 'mast'], tag: 'heart', units: { grey: 9, reptile: 4, toad: 3, newt: 2, tortoise: 2 } },
    { at: [0.63, 0.29], bldg: ['prism', 'burrow'], units: { grey: 3, newt: 1 } },
    { at: [0.8, 0.31], bldg: ['prism'], units: { grey: 4, slothcat: 5 } },
  ],
  patrols: [
    { units: { slothcat: 4 }, way: [[0.24, 0.66], [0.42, 0.52], [0.2, 0.5]] },
    { units: { grey: 3, toad: 1 }, way: [[0.58, 0.56], [0.66, 0.78], [0.5, 0.44]] },
    { units: { shrimp: 1, grey: 3 }, way: [[0.5, 0.34], [0.66, 0.42], [0.42, 0.3]] },
  ],
  tips: [
    'The clock in the corner is their signal. Press Q to select everyone, then A and click a ring on the small map.',
    'Rail Cannons shoot farther than anything that waits up there. Select both and right-click a Prism Coral before it sees you.',
  ],
  story: [
    'The lights down the valley are Callers, four of them, singing the same note at the sky. In five minutes the song is finished.',
    'The ones who left would hear it. They would come back, all of them.',
    'There is no time for a base, Major. Two Rail Cannons, whoever is awake, and the dark. Go.',
  ],
  won: 'The note breaks off in the middle. Nobody cheers. They all stand in the snow and listen, and for a while there is only the wind. Then the ground begins to shake, in steps.',
};
