// Before It Flies. The aliens, battle 8: a night raid against the clock, with no ark behind you. Its name, goal and map size are in index.js.
export default {
  seed: 251, map: { vert: false }, land: [0.1, 0.93], sites: 0,
  squad: true, // no ark and no moles
  limit: 300, late: 'The rocket is away. The ship in orbit never saw it coming.', // seconds until lift-off
  night: { p: 0.9, e: 0.62 }, // how far each side sees, compared with daylight
  start: { res: { a: 0, b: 0, c: 200 }, units: { vael: 1, slothcat: 10, grey: 6, reptile: 4, chameleon: 2, strangler: 1, jelly: 3, nordic: 1, cow: 3, toad: 1, newt: 2 }, bldg: [] },
  enemyStart: { bldg: [], units: [] },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'smash', tag: 'fuel', goal: 'Blow up the three fuel depots', mark: 'Fuel depot', say: 'Every depot you burn costs them time: one more minute on the clock. An Exploding Cow walks right up to a building before anyone looks twice.' },
    { t: 'free', goal: 'Break the Giant out of its cage', say: 'They caught one of ours and keep it locked up by the road. It is hungry, and it knows who did this.' },
    { t: 'smash', tag: 'rocket', goal: 'Destroy the Launch Site', say: 'The rocket stands behind towers and bunkers. Let the Giant go first.' },
  ],
  camps: [
    { at: [0.52, 0.66], bldg: ['depot', 'tower'], tag: 'fuel', more: 60, say: 'Fuel burning! They lose a minute', units: { rifleman: 5, gunner: 1 } },
    { at: [0.3, 0.42], bldg: ['depot', 'tower', 'bunker'], tag: 'fuel', more: 60, say: 'Fuel burning! They lose a minute', units: { rifleman: 6, gunner: 2 } },
    { at: [0.74, 0.62], bldg: ['depot', 'tower', 'bunker'], tag: 'fuel', more: 60, say: 'Fuel burning! They lose a minute', units: { rifleman: 6, gunner: 2, rocket: 1 } },
    { at: [0.56, 0.28], bldg: ['depot', 'tower'], held: { giant: 1 }, name: 'The cage', units: { rifleman: 6, gunner: 2, rocket: 1 }, answer: { units: { bike: 4, rifleman: 4 }, from: [0.9, 0.45] } },
    { at: [0.84, 0.2], bldg: ['launch', 'tower'], tag: 'rocket', units: { rifleman: 6, flamer: 1, gunner: 3, rocket: 3, medic: 1 } },
    { at: [0.72, 0.24], bldg: ['tower', 'bunker'], units: { rifleman: 3, gunner: 1 } },
    { at: [0.86, 0.34], bldg: ['tower', 'bunker'], units: { rifleman: 3, sniper: 1 } },
  ],
  patrols: [
    { units: { rifleman: 4 }, way: [[0.3, 0.74], [0.46, 0.8], [0.22, 0.6]] },
    { units: { bike: 3 }, way: [[0.8, 0.44], [0.58, 0.4], [0.7, 0.3]] },
    { units: { rifleman: 4, gunner: 1 }, way: [[0.6, 0.56], [0.86, 0.72], [0.66, 0.78]] },
  ],
  tips: [
    'The clock in the corner is the countdown. Press Q to select everyone, then A and click a ring on the small map.',
    'Right-click a depot with an Exploding Cow. Nobody shoots at a cow until it is very close.',
    'Your two Ember Newts burn crowds at short range, and their fire finds its way into bunkers.',
    'Hurt troops? The Medusa Medics heal everyone on foot around them, but not the Giant.',
  ],
  story: [
    'Across the plain they have built a rocket. It carries one thing, and that thing is meant for the ship in orbit.',
    'It lifts off in five minutes, or later if the fuel burns. There is no time to land an ark, so you walk in tonight with what you have.',
    'Burn the fuel, free the beast they caught, and do not let that thing fly.',
  ],
  won: 'The rocket lies across its own launch pad. The Giant sits down beside it, quite pleased, and has to be asked twice to leave.',
};
