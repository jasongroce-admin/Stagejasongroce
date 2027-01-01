// Gold in the Quarry. The aliens, battle 3. Its name, goal and map size are in index.js.
export default {
  seed: 140,
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  army: 32, // how big an army the computer builds up to
  wave: -3, // its first attacks are smaller
  start: { res: { a: 650, b: 600, c: 200 }, units: { grey: 6, slothcat: 5, toad: 2, vael: 1 }, bldg: [] },
  // played in stages, see js/quest.js
  stages: [
    { t: 'take', name: 'Quarry Farm', say: 'Move in quietly and clear out the humans. The bridges stay blocked until you hold it.', guard: { units: { rifleman: 3, gunner: 1 }, bldg: ['tent', 'depot'] }, counter: { rifleman: 2 } },
    { t: 'camp', say: 'The bridges are open. Gold moles and a few more troops are digging their way here. Walk over the crates to collect the supplies.', help: { mole: 5, grey: 3, toad: 2, reptile: 2 }, crates: 15 },
    { t: 'army', n: 20, say: 'They know you are here now. Raise an army before you go after them.' },
    { t: 'finish', say: 'You are strong enough. Cross the river and finish it.' },
  ],
  enemyStart: { bldg: ['hq', 'barracks', 'tent', 'depot', 'tower'], units: { rifleman: 2, gunner: 2, engineer: 3 } },
  story: [
    'The humans hold Quarry Farm, the only good ground on this side of the river.',
    'Their Command Post guards a quarry full of gold, and the ark is empty.',
    'You arrive with fourteen hunters and no ark. Take the farm, set up camp and raise an army.',
  ],
};
