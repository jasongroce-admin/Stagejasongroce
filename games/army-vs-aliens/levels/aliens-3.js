// Gold in the Quarry. The aliens, battle 3. Its name, goal and map size are in index.js.
export default {
  seed: 140,
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  start: { res: { a: 400, b: 500, c: 200 }, units: { mole: 4, grey: 1, slothcat: 2, vael: 1 }, bldg: ['ark'] },
  enemyStart: { bldg: ['hq', 'barracks', 'tent', 'depot', 'tower'], units: { rifleman: 2, gunner: 2, engineer: 3 } },
  story: [
    "The quarry is full of gold, and the ark's hold is empty.",
    'Upgrade to a Colony and build a Beast Works.',
    'Destroy the human Command Post that guards the quarry.',
  ],
};
