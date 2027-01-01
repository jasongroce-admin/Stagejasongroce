// Gold Fever. The Army, battle 3. Its name, goal and map size are in index.js.
export default {
  seed: 135,
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  army: 45, // how big an army the computer builds up to
  wave: -1, // its first attacks are one size smaller
  start: { res: { a: 650, b: 600, c: 200 }, units: { rifleman: 6, gunner: 2, medic: 1, officer: 1 }, bldg: [] },
  // played in stages, see js/quest.js
  stages: [
    { t: 'take', name: 'Quarry Farm', say: 'Move in on foot and clear out the aliens. The bridges stay blocked until you hold it.', guard: { units: { grey: 3, slothcat: 3, toad: 1 }, bldg: ['burrow'] }, counter: { slothcat: 3, grey: 1 } },
    { t: 'camp', say: 'The bridges are open. Engineers and a few more soldiers are on their way. Walk over the crates to collect the supplies.', help: { engineer: 5, rifleman: 3, gunner: 2 }, crates: 12 },
    { t: 'army', n: 20, say: 'They know you are here now. Build up before you go after them.' },
    { t: 'finish', say: 'You are strong enough. Cross the river and finish it.' },
  ],
  enemyStart: { bldg: ['ark', 'genelab', 'habitat', 'smelter', 'mast'], units: { grey: 2, slothcat: 2, mole: 3 } },
  story: [
    'The aliens have taken Quarry Farm, the only good ground on this side of the river.',
    'From their Landing Ark they strip the gold out of the quarry, and they never stop at one hill.',
    'You land with ten soldiers and no base. Take the farm, set up camp and build an army.',
  ],
};
