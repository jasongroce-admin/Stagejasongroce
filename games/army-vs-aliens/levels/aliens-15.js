// Everyone Comes Home. The aliens, battle 15: the end of it. Its name, goal and map size are in index.js.
export default {
  seed: 463, map: { vert: true },
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 120, // how big an army the computer builds up to
  keep: 'ark', keepHp: 4500, // lost when this falls
  start: { res: { a: 1900, b: 1600, c: 1000 }, units: { mole: 14, grey: 14, slothcat: 10, toad: 6, reptile: 5, newt: 3, jelly: 3, tortoise: 2, shrimp: 1, mammoth: 1, nordic: 1, vael: 1 }, bldg: ['ark', 'genelab', 'genelab', 'works', 'splicer', 'smelter', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'vats', 'vats', 'vats', 'mast', 'mast', 'prism', 'nautilus'] },
  startLvl: 3,
  enemyStart: { bldg: ['hq', 'barracks', 'barracks', 'motor', 'motor', 'workshop', 'tower', 'tower', 'tower', 'laser', 'shield', 'bunker', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 8, rifleman: 22, gunner: 8, rocket: 9, medic: 3, sniper: 3, flamer: 3, tank: 3, railgun: 2, titan: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'hold', calm: 1, name: 'the ark', goal: 'Hold the landing', time: 180, r: 7, at: [0.18, 0.8], say: 'They saw us land, and they are coming with everything that has wheels. Three minutes until the engines are cool and the big doors open.',
      waves: { first: 30, every: 34, from: [[0.46, 0.5], [0.2, 0.3], [0.5, 0.94]], mix: [{ rifleman: 7, gunner: 1 }, { bike: 5, rifleman: 4 }, { jeep: 2, rifleman: 5, rocket: 2 }, { tank: 1, rifleman: 6, flamer: 1 }, { titan: 1, rifleman: 6, gunner: 2 }] } },
    { t: 'smash', tag: 'bank', goal: 'Take the two river forts', mark: 'River fort', say: 'The doors are open, and everyone is out. Two forts hold the crossings. Each one sits under a shield, so walk in and bite.', arrive: { at: [0.24, 0.74], units: { mammoth: 1, slothcat: 6, hound: 4, toad: 3 } } },
    { t: 'smash', type: 'hq', say: 'One house is left, Vael. Everybody is here: the Giant, the mantas, the old ones from the ice. Go and knock.', arrive: { at: [0.3, 0.68], units: { mammoth: 1, giant: 1, tortoise: 1, grey: 8, reptile: 4, newt: 2 } } },
  ],
  camps: [
    { at: [0.58, 0.74], bldg: ['shield', 'laser', 'tower'], tag: 'bank', units: { rifleman: 11, gunner: 4, rocket: 4 } },
    { at: [0.52, 0.26], bldg: ['shield', 'tower', 'bunker'], tag: 'bank', units: { rifleman: 11, gunner: 4, flamer: 3 } },
  ],
  tips: [
    'You start with everything unlocked. Let the Splicer work from the first minute: Star Venom makes every small bite count.',
    'The War Mammoth treads on riflemen. Keep it in front of the ark, and keep the Medusa Medics behind it.',
    'A shield only stops shots from outside. Sloth cats walk right through.',
  ],
  story: [
    'The cross on the map is Harlan Valley. That is where the first ark stood, and where the first of ours are buried, and the humans have built a school on it.',
    'They will say that we came back for the gold. Let them. We came back for everyone we left behind.',
    'This is the last landing, Vael. Hold the ark until the doors open, take the river, and then bring them home.',
  ],
  won: 'The valley is quiet, and the gold lies where it fell. Nobody picks it up. They carry their own up the ramp, one after another, and the Giant carries four. Last of all comes Vael, who stops at the door, and puts down a photograph of a green valley on the grass. Then the ark goes home.',
};
