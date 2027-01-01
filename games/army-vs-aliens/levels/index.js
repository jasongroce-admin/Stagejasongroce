// Every battle, in the order it is played. The start page reads only this list. A battle's own file is loaded when it is played.
// To add a battle: add a line here, and put a file beside it named after the side and its number, such as army-7.js.
// goal: 'destroy' (every enemy building), 'survive' (time in seconds) 'kill' (every building of the target type) or 'mission' (its last stage). size: tiles along each edge of the map.
// note: what the battle is about, in a few words, for the list of battles.
// stages: how many steps the mission has. The steps themselves are in the battle's own file, and js/quest.js says what they can be.
export const LEVELS = {
  army: [
    { name: 'Landfall', place: 'Harlan Valley farms', goal: 'destroy', size: 64 },
    { name: 'Hold the Mill Road', place: 'Mill Road crossing', goal: 'survive', time: 480, size: 76 },
    { name: 'Gold Fever', place: 'Quarry ridge', goal: 'kill', target: 'ark', size: 92, stages: 4 },
    { name: "Breaker's Yard", place: 'Old rail yard', goal: 'destroy', size: 108 },
    { name: 'Iron Spearhead', place: 'Burned forest', goal: 'destroy', size: 120, stages: 5 },
    { name: 'Field Promotion', place: 'The Mothership crater', goal: 'kill', target: 'ark', size: 136 },
    { name: 'The Ones We Left', place: 'Blackwater Woods', goal: 'mission', size: 96, stages: 2, note: 'Night raid, no base' },
    { name: 'The Road Out', place: 'Harlan road', goal: 'mission', size: 112, stages: 2, note: 'Escort a convoy' },
    { name: 'Lift-Off', place: 'The launch field', goal: 'mission', target: 'ark', size: 112, stages: 2, note: 'Hold out, then strike back' },
    { name: 'Cold Front', place: 'Harlan Pass', goal: 'mission', target: 'ark', size: 112, stages: 2, note: 'Long guns in the snow' },
    { name: 'Black Gold', place: 'The Coldwater oil field', goal: 'mission', size: 112, stages: 2, note: 'Pump the fuel, then drive it out' },
    { name: 'Cut the Line', place: 'Harlan Pass at night', goal: 'mission', size: 104, stages: 2, note: 'Night column against the clock' },
    { name: 'Heavy Steps', place: 'The thawing fields', goal: 'mission', size: 112, stages: 2, note: 'Two Titans, no base' },
    { name: 'Shut the Doors', place: 'The Harlan orchards', goal: 'mission', size: 116, stages: 1, note: 'Three landers that never stop' },
    { name: 'The Last Ark', place: 'Harlan Valley at sunrise', goal: 'mission', target: 'ark', size: 136, stages: 3, note: 'Everything you have' },
  ],
  aliens: [
    { name: 'First Landing', place: 'Harlan Valley', goal: 'destroy', size: 64 },
    { name: 'Hold the Woods', place: 'Valley woods', goal: 'survive', time: 480, size: 76 },
    { name: 'Gold in the Quarry', place: 'Quarry ridge', goal: 'kill', target: 'hq', size: 92, stages: 4 },
    { name: 'Steel and Fire', place: 'Old rail yard', goal: 'destroy', size: 108 },
    { name: 'The Long Shadow', place: 'Burned forest', goal: 'destroy', size: 120, stages: 5 },
    { name: 'The Last Fort', place: 'Harlan Fort', goal: 'kill', target: 'hq', size: 136 },
    { name: 'No Bridges', place: 'Harlan river', goal: 'kill', target: 'hq', size: 108, stages: 3, note: 'Cross the river' },
    { name: 'Before It Flies', place: 'The launch field at night', goal: 'mission', size: 112, stages: 3, note: 'Night raid against the clock' },
    { name: 'The Full Hold', place: 'The gold meadows', goal: 'mission', size: 124, stages: 3, note: 'Fill the ark under fire' },
    { name: 'Nothing Gets Out', place: 'The Rust Flats', goal: 'mission', target: 'hq', size: 112, stages: 2, note: 'Ambush three convoys' },
    { name: 'The Nursery', place: 'The blue lagoon', goal: 'mission', target: 'hq', size: 112, stages: 2, note: 'Guard three pools at once' },
    { name: 'Lights Out', place: 'The Rust Flats at night', goal: 'mission', target: 'hq', size: 116, stages: 2, note: 'Cut the power to a laser fort' },
    { name: 'Old Bones', place: 'The white moon', goal: 'mission', target: 'hq', size: 112, stages: 2, note: 'Free four mammoths' },
    { name: 'Three Clocks', place: 'The salt flats', goal: 'mission', target: 'hq', size: 120, stages: 2, note: 'Three rockets, three countdowns' },
    { name: 'Everyone Comes Home', place: 'Harlan Valley at dusk', goal: 'mission', target: 'hq', size: 136, stages: 3, note: 'The last battle' },
  ],
};

/** Load one battle. units may be a list, or counts such as { rifleman: 9 }. */
export async function loadLevel(side, i) {
  const own = (await import(`./${side}-${i + 1}.js`)).default, list = u => Array.isArray(u) ? u : Object.entries(u || {}).flatMap(([k, n]) => Array(n).fill(k)), base = s => ({ ...s, units: list(s.units) });
  return { ...LEVELS[side][i], battle: i + 1, ...own, start: base(own.start), enemyStart: base(own.enemyStart) };
}
