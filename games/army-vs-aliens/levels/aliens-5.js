// The Long Shadow. The aliens, battle 5. Its name, goal and map size are in index.js.
export default {
  seed: 174,
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 150, // how big an army the computer builds up to
  wave: 1, // how many waves ahead its first attack counts as
  start: { res: { a: 700, b: 1300, c: 500 }, units: { grey: 12, slothcat: 10, toad: 3, octopus: 1, jelly: 2, vael: 1 }, bldg: [] },
  // played in stages, see js/quest.js
  stages: [
    { t: 'take', name: 'the burned crossroads', say: 'Clear the crossroads. Everything you build will stand on it. The bridges stay blocked until you hold it.', guard: { units: { rifleman: 7, gunner: 2, rocket: 1 }, bldg: ['tower', 'tent'] }, counter: { rifleman: 3, bike: 3 } },
    { t: 'camp', say: 'The bridges are open. Gold moles and a Nordic are on their way. Collect the crates.', help: { mole: 6, nordic: 1 }, crates: 15 },
    { t: 'army', n: 40, lvl: 2, say: 'Dig in, build up and get ready for their attacks.' },
    { t: 'smash', type: 'motor', say: 'The Motor Pool builds their tanks. Break it first.' },
    { t: 'finish', say: 'No more tanks. Leave nothing standing.' },
  ],
  enemyStart: { bldg: ['hq', 'barracks', 'motor', 'workshop', 'tower', 'tower', 'bunker', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 4, rifleman: 12, gunner: 5, rocket: 4, sniper: 2, medic: 2, jeep: 1, tank: 2, bike: 3 } },
  story: [
    'One crossroads leads through the burned forest, and the humans have dug in on it.',
    'Behind it stands their fortress, with a Motor Pool that never stops building tanks.',
    'Take the crossroads, set up camp there and raise what it takes to break them.',
  ],
};
