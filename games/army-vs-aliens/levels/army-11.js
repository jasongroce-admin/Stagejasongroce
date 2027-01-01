// Black Gold. The Army, battle 11: pump the fuel, then drive it out. Its name, goal and map size are in index.js.
export default {
  seed: 311, map: { river: false, home: [0.3, 0.46], foe: [0.84, 0.86], exit: [[0.5, 0.3], [0.74, 0.34], [0.985, 0.2]], roads: [[[0.3, 0.46], [0.26, 0.98]], [[0.3, 0.46], [0.02, 0.3]], [[0.3, 0.46], [0.6, 0.72], [0.84, 0.86]]] },
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 55, // how big an army the computer builds up to
  hero: 'Major',
  start: { res: { a: 700, b: 800, c: 300 }, units: { engineer: 12, rifleman: 8, gunner: 4, rocket: 4, medic: 2, flamer: 2, railgun: 1, tank: 1, officer: 1 }, bldg: ['hq', 'barracks', 'motor', 'depot', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'farm', 'tower', 'laser'] },
  startLvl: 2,
  enemyStart: { bldg: ['ark', 'genelab', 'genelab', 'works', 'mast', 'mast', 'burrow', 'habitat', 'habitat', 'habitat', 'habitat'], units: { mole: 5, grey: 6, slothcat: 5, toad: 2, reptile: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'haul', calm: 1, k: 'c', n: 2400, say: 'Put most of your engineers on oil, and build a Supply Depot beside the next well. What you spend still counts. They will come up the south road and out of the west.',
      waves: { first: 75, every: 50, from: [[0.26, 0.97], [0.03, 0.3]], mix: [{ slothcat: 5 }, { grey: 4, slothcat: 2 }, { slothcat: 5, toad: 2 }, { hound: 5, slothcat: 3 }, { grey: 5, reptile: 2, newt: 1 }, { tortoise: 1, slothcat: 5 }, { shrimp: 1, grey: 5, toad: 2 }, { tortoise: 1, newt: 2, grey: 5, toad: 2 }] } },
    { t: 'escort', units: { transport: 6 }, need: 4, hp: 520, to: 'the railhead', say: 'The tankers are full, and one spark is enough. Walk ahead of them, clear the road to the railhead, and bring four of the six through.',
      ambush: [{ at: 0.24, units: { slothcat: 9, newt: 3 } }, { at: 0.46, units: { grey: 7, slothcat: 4, shrimp: 1 }, left: 1 }, { at: 0.64, units: { hound: 7, toad: 3 } }, { at: 0.82, units: { grey: 6, reptile: 3, slothcat: 5 }, both: 1 }] },
  ],
  camps: [
    { at: [0.63, 0.31], bldg: ['prism', 'burrow'], units: { grey: 5, toad: 2, slothcat: 3 } },
    { at: [0.86, 0.3], bldg: ['prism', 'mast'], units: { grey: 5, reptile: 3, toad: 2 } },
  ],
  tips: [
    'More oil: select idle engineers and right-click a well. A Supply Depot next to it saves them the walk.',
    'Two Prism Corals watch the tanker road. Take a Rail Cannon along and break them before the trucks get there.',
  ],
  story: [
    'The cable from the pass ends at Coldwater, in the middle of the oil field. Whatever they are building down the line, it burns a great deal of fuel.',
    'So does a railgun, Major, and our tanks are dry. Coldwater has the only wells still running.',
    'Pump what you can, load it on six tankers and get them to the railhead. Nobody smokes.',
  ],
  won: 'Four whistles from the railhead: the fuel is on the train. Behind you, far down the valley, something very large turns on its lights.',
};
