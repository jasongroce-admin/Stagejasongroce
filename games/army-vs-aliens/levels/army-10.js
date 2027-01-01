// Cold Front. The Army, battle 10: fight up a snowed-in pass past crystals that outshoot everything but the new guns. Its name, goal and map size are in index.js.
export default {
  seed: 283, map: { river: false, home: [0.17, 0.78], foe: [0.82, 0.2], roads: [[[0.17, 0.78], [0.42, 0.86], [0.8, 0.74], [0.82, 0.2]], [[0.17, 0.78], [0.2, 0.36], [0.5, 0.14], [0.82, 0.2]]] },
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 50, // how big an army the computer builds up to
  hero: 'Major',
  start: { res: { a: 1000, b: 1000, c: 600 }, units: { engineer: 11, rifleman: 8, gunner: 3, rocket: 3, medic: 2, sniper: 2, flamer: 1, railgun: 2, officer: 1 }, bldg: ['hq', 'barracks', 'motor', 'depot', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'farm', 'laser'] },
  startLvl: 2,
  enemyStart: { bldg: ['ark', 'genelab', 'genelab', 'works', 'splicer', 'mast', 'mast', 'burrow', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat'], units: { mole: 6, grey: 8, slothcat: 6, toad: 3, reptile: 3, jelly: 1, tortoise: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'smash', tag: 'prism', goal: 'Break the four Prism Corals in the pass', say: 'Those crystals burn hotter the longer they look at you. A Rail Cannon reaches farther than they do, so let it shoot first and keep your people in front of it.' },
    { t: 'smash', type: 'ark', say: 'The pass is open. Their Ark sits at the top of it, and there is nowhere for it to go. Two tanks and a fresh platoon just came up the road behind you.', arrive: { at: [0.22, 0.72], units: { tank: 2, railgun: 1, rifleman: 6, gunner: 2, rocket: 2 } } },
  ],
  camps: [
    { at: [0.4, 0.6], bldg: ['prism'], tag: 'prism', units: { grey: 5, toad: 2 }, answer: { units: { slothcat: 6 }, from: [0.5, 0.14] } },
    { at: [0.3, 0.27], bldg: ['prism', 'mast'], tag: 'prism', units: { grey: 4, reptile: 2 }, answer: { units: { slothcat: 6, grey: 3 }, from: [0.5, 0.14] } },
    { at: [0.68, 0.72], bldg: ['prism', 'burrow'], tag: 'prism', units: { grey: 4, slothcat: 4, newt: 1 }, answer: { units: { hound: 4, slothcat: 5 }, from: [0.84, 0.5] } },
    { at: [0.6, 0.4], bldg: ['prism', 'prism', 'burrow'], tag: 'prism', units: { grey: 5, reptile: 2, toad: 2, tortoise: 1 } },
  ],
  tips: [
    'Select the Rail Cannons and right-click a Prism Coral from far away. They can hit it while it cannot hit back.',
    'A Laser Turret at home stops tortoises and giants. Put a few riflemen beside it, because a crowd wears it out.',
  ],
  story: [
    'Three quiet weeks, Major. Then the snow on Harlan Pass began to glow at night.',
    'One Ark never answered the call to leave. It has dug in at the top of the pass and grown a wall of light in front of it. Whatever that light touches, melts.',
    'The workshop has been busy too. Take the new guns up there and put the lights out.',
  ],
  won: 'The last crystal cracks like ice on a pond. Under it the engineers find a cable, and the cable runs on, down the far side of the mountain.',
};
