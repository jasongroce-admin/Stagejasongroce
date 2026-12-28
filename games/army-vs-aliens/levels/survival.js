// Survival: one base against 20 waves, on one of four valleys. js/survival.js holds the waves and the bonuses.
const PLACES = [{ place: 'Harlan Valley', seed: 118 }, { place: 'Quarry ridge', seed: 135 }, { place: 'Old rail yard', seed: 152 }, { place: 'Mill Road crossing', seed: 140 }];
const START = {
  army: { units: { engineer: 5, rifleman: 3, gunner: 1, officer: 1 }, bldg: ['hq', 'barracks', 'tent', 'farm'] },
  aliens: { units: { mole: 5, grey: 3, toad: 1, vael: 1 }, bldg: ['ark', 'genelab', 'habitat', 'vats'] },
};
/** perks: the steps bought of each lasting upgrade. n: which valley. */
export default (side, perks, n = 0) => { const list = u => Object.entries(u).flatMap(([k, c]) => Array(c).fill(k)), S = START[side];
  return { name: 'Survival', goal: 'waves', size: 84, enemy: 0, survival: perks, sites: 2, ...PLACES[n % PLACES.length], start: { res: { a: 400, b: 450, c: 150 }, units: list(S.units), bldg: S.bldg }, enemyStart: { bldg: [], units: [] }, story: [] }; };
