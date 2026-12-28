// Field Promotion: Army vs Aliens. All game rules and content live here.
// Distances are in tiles. Times in seconds.

export const SIDES = {
  army: {
    name: 'The Army', short: 'Army', hero: 'officer', hall: 'hq', worker: 'engineer', pop: 'tent', color: '#4a78d8',
    res: { a: 'Rations', b: 'Lumber', c: 'Fuel' }, resIcon: { a: 'ration', b: 'lumber', c: 'fuel' },
    levels: ['Outpost', 'Field Base', 'Fortress'],
    blurb: 'Modern soldiers, armour, stealth jets and orbital rockets. Cut lumber, pump fuel, feed the troops and push the invaders off the planet.',
  },
  aliens: {
    name: 'The Swarm', short: 'Aliens', hero: 'overseer', hall: 'core', worker: 'drone', pop: 'nest', color: '#c040c8',
    res: { a: 'Ichor', b: 'Biomass', c: 'Gold' }, resIcon: { a: 'ichor', b: 'biomass', c: 'gold' },
    levels: ['Nest', 'Hive', 'Spire'],
    blurb: 'A living swarm. Drones devour forests for biomass, dig up Earth\'s gold and grow new broods from ichor pools.',
  },
};
// Team colours: the player is always blue, the enemy always red, so friend and foe never mix up.
export const TEAM = { p: { main: 0x3f74e0, dark: 0x1e3c8a, css: '#3f74e0' }, e: { main: 0xd8372a, dark: 0x7a1a12, css: '#d8372a' } };

// Resource nodes on the map. 'tree' gives lumber to the Army and biomass to the Swarm.
export const NODES = {
  tree: { army: 'b', aliens: 'b', amount: 120 },
  oil: { army: 'c', aliens: null, amount: 2400, name: 'Oil well' },
  gold: { army: null, aliens: 'c', amount: 2400, name: 'Gold outcrop' },
};

// cost: { a, b, c }  pop: population used  hp, armor, speed (tiles/s), sight (tiles)
// w: weapon { dmg, range (tiles), cd, kind: 'bullet' | 'shell' | 'acid' | 'beam' | 'melee' | 'spore' | 'flame', splash, vsArmor }
// role: shown on the unit card, so nobody has to guess what a unit does.
export const UNITS = {
  // ---------- Army ----------
  engineer: { side: 'army', name: 'Engineer', role: 'Builds, cuts lumber, pumps fuel, repairs', cost: { a: 50 }, pop: 1, hp: 50, armor: 0, speed: 2.4, sight: 6, w: { dmg: 4, range: 4, cd: 1.3, kind: 'bullet' }, build: 14, worker: true, from: 'hq', key: 'E' },
  rifleman: { side: 'army', name: 'Rifleman', role: 'All-round infantry', cost: { a: 60, b: 10 }, pop: 1, hp: 70, armor: 1, speed: 2.4, sight: 7, w: { dmg: 9, range: 5.5, cd: 1.1, kind: 'bullet' }, build: 16, from: 'barracks', key: 'R' },
  gunner: { side: 'army', name: 'Machine Gunner', role: 'Shreds infantry and swarms. Lies down to fire', cost: { a: 80, b: 20 }, pop: 1, hp: 85, armor: 1, speed: 2.0, sight: 7, w: { dmg: 5, range: 6, cd: 0.25, kind: 'bullet', vsBig: 0.5 }, build: 20, from: 'barracks', key: 'G' },
  rocket: { side: 'army', name: 'Rocket Trooper', role: 'Kills vehicles, brutes and behemoths', cost: { a: 70, b: 30, c: 15 }, pop: 1, hp: 70, armor: 1, speed: 2.2, sight: 7, w: { dmg: 45, range: 6.5, cd: 3.2, kind: 'rocket', vsBig: 1.8, vsSmall: 0.4 }, build: 22, from: 'barracks', key: 'T', lvl: 2 },
  sniper: { side: 'army', name: 'Sniper', role: 'Long range. Picks off casters and spitters', cost: { a: 90, b: 20 }, pop: 1, hp: 55, armor: 0, speed: 2.3, sight: 10, w: { dmg: 40, range: 10, cd: 3.5, kind: 'bullet', vsBig: 0.6 }, build: 24, from: 'barracks', key: 'S', lvl: 2 },
  medic: { side: 'army', name: 'Medic', role: 'Heals nearby infantry', cost: { a: 70, b: 10 }, pop: 1, hp: 60, armor: 0, speed: 2.5, sight: 7, heal: 6, build: 18, from: 'barracks', key: 'M', lvl: 2 },
  jeep: { side: 'army', name: 'Patrol Truck', role: 'Fast armoured scout with a roof gun', cost: { a: 40, b: 40, c: 40 }, pop: 2, hp: 160, armor: 2, speed: 4.6, sight: 9, w: { dmg: 6, range: 6, cd: 0.3, kind: 'bullet' }, build: 22, from: 'motor', key: 'J', vehicle: true, big: true },
  tank: { side: 'army', name: 'Battle Tank', role: 'Heavy armour. Main battle unit', cost: { a: 60, b: 120, c: 120 }, pop: 3, hp: 520, armor: 6, speed: 2.1, sight: 8, w: { dmg: 55, range: 7, cd: 2.6, kind: 'shell', splash: 0.8 }, build: 40, from: 'motor', key: 'K', vehicle: true, big: true, lvl: 3 },
  howitzer: { side: 'army', name: 'Rocket Launcher', role: 'Fires rocket salvos at bases from far away. Weak up close', cost: { a: 60, b: 150, c: 100 }, pop: 3, hp: 220, armor: 2, speed: 1.8, sight: 7, w: { dmg: 70, range: 13, min: 3, cd: 5, kind: 'salvo', splash: 1.6, arc: true }, build: 45, from: 'motor', key: 'H', vehicle: true, big: true, lvl: 3 },
  stealth: { side: 'army', name: 'Stealth Jet', role: 'Flies over walls. Hidden until it fires', cost: { a: 60, b: 120, c: 200 }, pop: 3, hp: 240, armor: 2, speed: 6, sight: 10, w: { dmg: 40, range: 6, cd: 2.4, kind: 'rocket', splash: 0.8 }, build: 40, from: 'airstrip', key: 'J', air: true, big: true, lvl: 3 },
  recon: { side: 'army', name: 'Recon Plane', role: 'Unarmed scout plane. Send it out to see far ahead', cost: { a: 30, c: 40 }, pop: 1, hp: 90, armor: 0, speed: 6.5, sight: 13, build: 18, from: 'hq', key: 'P', air: true, big: true, scout: true },
  officer: { side: 'army', name: 'Lieutenant', role: 'Your hero. Rally nearby troops (they fight harder)', cost: {}, pop: 0, hp: 260, armor: 2, speed: 2.6, sight: 9, w: { dmg: 14, range: 5.5, cd: 0.8, kind: 'bullet' }, hero: true },
  // ---------- Aliens ----------
  drone: { side: 'aliens', name: 'Drone', role: 'Grows buildings, harvests biomass and gold', cost: { a: 50 }, pop: 1, hp: 50, armor: 0, speed: 2.5, sight: 6, w: { dmg: 5, range: 1, cd: 1.2, kind: 'melee' }, build: 14, worker: true, from: 'core', key: 'D' },
  skitter: { side: 'aliens', name: 'Skitter', role: 'Fast, cheap melee. Comes in swarms', cost: { a: 40, b: 10 }, pop: 1, hp: 55, armor: 0, speed: 3.6, sight: 7, w: { dmg: 8, range: 1, cd: 0.8, kind: 'melee' }, build: 12, from: 'pit', key: 'S' },
  spitter: { side: 'aliens', name: 'Spitter', role: 'Spits acid at range', cost: { a: 60, b: 20 }, pop: 1, hp: 70, armor: 1, speed: 2.4, sight: 7, w: { dmg: 11, range: 5.5, cd: 1.3, kind: 'acid' }, build: 16, from: 'pit', key: 'P' },
  brute: { side: 'aliens', name: 'Brute', role: 'Armoured smasher. Wrecks buildings', cost: { a: 90, b: 40, c: 20 }, pop: 2, hp: 300, armor: 4, speed: 2.1, sight: 6, w: { dmg: 30, range: 1.3, cd: 1.6, kind: 'melee', vsBldg: 1.8 }, build: 26, from: 'pit', key: 'B', lvl: 2, big: true },
  psion: { side: 'aliens', name: 'Psion', role: 'Heals the swarm and blasts minds at range', cost: { a: 80, b: 10, c: 40 }, pop: 1, hp: 60, armor: 0, speed: 2.4, sight: 8, heal: 6, w: { dmg: 14, range: 6, cd: 2.2, kind: 'beam' }, build: 20, from: 'pit', key: 'N', lvl: 2 },
  stalker: { side: 'aliens', name: 'Stalker', role: 'Long-range beam. Hunts officers and gunners', cost: { a: 90, b: 20, c: 30 }, pop: 1, hp: 60, armor: 0, speed: 2.8, sight: 10, w: { dmg: 38, range: 9.5, cd: 3.4, kind: 'beam', vsBig: 0.6 }, build: 24, from: 'pit', key: 'K', lvl: 2 },
  skimmer: { side: 'aliens', name: 'Skimmer', role: 'Fast hovering raider', cost: { a: 40, b: 40, c: 40 }, pop: 2, hp: 150, armor: 2, speed: 4.8, sight: 9, w: { dmg: 7, range: 5, cd: 0.4, kind: 'acid' }, build: 22, from: 'forge', key: 'M', big: true, hover: true },
  behemoth: { side: 'aliens', name: 'Behemoth', role: 'Walking fortress. Crushes armour', cost: { a: 80, b: 140, c: 100 }, pop: 3, hp: 560, armor: 6, speed: 1.9, sight: 8, w: { dmg: 50, range: 5, cd: 2.4, kind: 'acid', splash: 1 }, build: 40, from: 'forge', key: 'H', big: true, lvl: 3 },
  mortar: { side: 'aliens', name: 'Spore Mortar', role: 'Lobs spores at bases from far away', cost: { a: 80, b: 140, c: 80 }, pop: 3, hp: 210, armor: 2, speed: 1.4, sight: 7, w: { dmg: 65, range: 13, min: 3, cd: 5, kind: 'spore', splash: 1.6, arc: true }, build: 45, from: 'forge', key: 'O', big: true, lvl: 3 },
  wasp: { side: 'aliens', name: 'Void Wasp', role: 'Flies over walls. Stings from the air', cost: { a: 80, b: 100, c: 200 }, pop: 3, hp: 240, armor: 2, speed: 5.6, sight: 10, w: { dmg: 36, range: 5.5, cd: 2.2, kind: 'acid', splash: 0.8 }, build: 40, from: 'roost', key: 'W', air: true, big: true, lvl: 3 },
  eye: { side: 'aliens', name: 'Eye Spore', role: 'Unarmed floating scout. Send it out to see far ahead', cost: { a: 30, c: 40 }, pop: 1, hp: 90, armor: 0, speed: 6, sight: 13, build: 18, from: 'core', key: 'Y', air: true, big: true, scout: true },
  overseer: { side: 'aliens', name: 'Overseer', role: 'Your hero. Frenzy: nearby swarm attacks faster', cost: {}, pop: 0, hp: 260, armor: 2, speed: 2.6, sight: 9, w: { dmg: 16, range: 5, cd: 0.9, kind: 'beam' }, hero: true },
};

// size in tiles (square). drop: resources that can be dropped here. pop: population room.
export const BUILDINGS = {
  // ---------- Army ----------
  hq: { side: 'army', name: 'Command Post', role: 'Trains engineers. Takes every resource. Upgrade it to unlock more', size: 4, hp: 1600, armor: 4, cost: { b: 400 }, build: 90, drop: ['a', 'b', 'c'], pop: 6, trains: ['engineer', 'recon'], sight: 9, key: 'C', hall: true },
  tent: { side: 'army', name: 'Barracks Tents', role: 'Room for 6 more troops', size: 2, hp: 300, armor: 1, cost: { b: 60 }, build: 18, pop: 6, sight: 4, key: 'T' },
  farm: { side: 'army', name: 'Mess Farm', role: 'Grows rations. Engineers carry them to the Command Post or a Supply Depot', size: 3, hp: 320, armor: 1, cost: { b: 80 }, build: 22, farm: true, sight: 4, key: 'F' },
  depot: { side: 'army', name: 'Supply Depot', role: 'Drop point for lumber, fuel and rations. Build it near trees or oil', size: 3, hp: 450, armor: 2, cost: { b: 100 }, build: 30, drop: ['a', 'b', 'c'], sight: 5, key: 'D' },
  barracks: { side: 'army', name: 'Barracks', role: 'Trains infantry', size: 3, hp: 700, armor: 2, cost: { b: 160 }, build: 40, trains: ['rifleman', 'gunner', 'rocket', 'sniper', 'medic'], sight: 5, key: 'B' },
  motor: { side: 'army', name: 'Motor Pool', role: 'Builds jeeps, tanks and howitzers', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 60 }, build: 50, trains: ['jeep', 'tank', 'howitzer'], sight: 5, key: 'M', lvl: 2 },
  workshop: { side: 'army', name: 'Workshop', role: 'Researches better weapons and armour', size: 3, hp: 550, armor: 2, cost: { b: 150, c: 40 }, build: 40, research: ['rifles', 'helmets', 'treads', 'plating', 'aprounds'], sight: 5, key: 'W' },
  tower: { side: 'army', name: 'Watchtower', role: 'Sees far and shoots. Put a rifleman in to double its fire', size: 2, hp: 400, armor: 3, cost: { b: 90 }, build: 25, sight: 11, w: { dmg: 10, range: 7, cd: 1, kind: 'bullet' }, garrison: 2, key: 'O' },
  bunker: { side: 'army', name: 'Bunker', role: 'Concrete cover for 4 soldiers. They fire from inside', size: 2, hp: 1100, armor: 7, cost: { b: 120, c: 30 }, build: 35, sight: 7, garrison: 4, key: 'U', lvl: 2 },
  airstrip: { side: 'army', name: 'Airstrip', role: 'Builds stealth jets', size: 4, hp: 800, armor: 3, cost: { b: 250, c: 150 }, build: 60, trains: ['stealth'], sight: 6, key: 'A', lvl: 3 },
  launch: { side: 'army', name: 'Launch Site', role: 'A reusable rocket. Research Orbital Strike here', size: 3, hp: 700, armor: 3, cost: { b: 300, c: 300 }, build: 70, research: ['orbital'], sight: 6, key: 'R', lvl: 3 },
  sandbags: { side: 'army', name: 'Sandbag Wall', role: 'Blocks the path', size: 1, hp: 260, armor: 4, cost: { b: 15 }, build: 6, wall: true, sight: 1, key: 'L' },
  // ---------- Aliens ----------
  core: { side: 'aliens', name: 'Hive Core', role: 'Spawns drones. Takes every resource. Evolve it to unlock more', size: 4, hp: 1600, armor: 4, cost: { b: 400 }, build: 90, drop: ['a', 'b', 'c'], pop: 6, trains: ['drone', 'eye'], sight: 9, key: 'C', hall: true },
  nest: { side: 'aliens', name: 'Brood Nest', role: 'Room for 6 more of the swarm', size: 2, hp: 300, armor: 1, cost: { b: 60 }, build: 18, pop: 6, sight: 4, key: 'N' },
  pool: { side: 'aliens', name: 'Ichor Pool', role: 'Wells up ichor. Drones carry it to the Core or a Harvester', size: 3, hp: 320, armor: 1, cost: { b: 80 }, build: 22, farm: true, sight: 4, key: 'I' },
  harvester: { side: 'aliens', name: 'Harvester', role: 'Drop point for biomass, gold and ichor. Grow it near trees or gold', size: 3, hp: 450, armor: 2, cost: { b: 100 }, build: 30, drop: ['a', 'b', 'c'], sight: 5, key: 'H' },
  pit: { side: 'aliens', name: 'Spawning Pit', role: 'Spawns the swarm', size: 3, hp: 700, armor: 2, cost: { b: 160 }, build: 40, trains: ['skitter', 'spitter', 'brute', 'psion', 'stalker'], sight: 5, key: 'P' },
  forge: { side: 'aliens', name: 'Bio-Forge', role: 'Grows skimmers, behemoths and spore mortars', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 60 }, build: 50, trains: ['skimmer', 'behemoth', 'mortar'], sight: 5, key: 'F', lvl: 2 },
  chamber: { side: 'aliens', name: 'Evolution Chamber', role: 'Evolves claws, carapace and acid', size: 3, hp: 550, armor: 2, cost: { b: 150, c: 40 }, build: 40, research: ['claws', 'carapace', 'glands', 'chitin', 'venom'], sight: 5, key: 'E' },
  spine: { side: 'aliens', name: 'Spine Tower', role: 'Fires spines at anything near', size: 2, hp: 400, armor: 3, cost: { b: 90 }, build: 25, sight: 10, w: { dmg: 11, range: 7, cd: 1, kind: 'acid' }, garrison: 2, key: 'O' },
  carapace: { side: 'aliens', name: 'Shell Bunker', role: 'Hard shell for 4 of the swarm. They fire from inside', size: 2, hp: 1100, armor: 7, cost: { b: 120, c: 30 }, build: 35, sight: 7, garrison: 4, key: 'U', lvl: 2 },
  roost: { side: 'aliens', name: 'Wasp Roost', role: 'Grows void wasps', size: 4, hp: 800, armor: 3, cost: { b: 250, c: 150 }, build: 60, trains: ['wasp'], sight: 6, key: 'W', lvl: 3 },
  beacon: { side: 'aliens', name: 'Psi Beacon', role: 'Calls to the mothership. Research Meteor Call here', size: 3, hp: 700, armor: 3, cost: { b: 300, c: 300 }, build: 70, research: ['meteor'], sight: 6, key: 'B', lvl: 3 },
  wall: { side: 'aliens', name: 'Resin Wall', role: 'Blocks the path', size: 1, hp: 260, armor: 4, cost: { b: 15 }, build: 6, wall: true, sight: 1, key: 'L' },
};
export const POWERS = { orbital: { name: 'Orbital Strike', cd: 90, dmg: 260, radius: 3, key: 'X' }, meteor: { name: 'Meteor Call', cd: 90, dmg: 260, radius: 3, key: 'X' } };
export const BUILD_MENU = {
  army: ['hq', 'tent', 'farm', 'depot', 'barracks', 'motor', 'workshop', 'tower', 'bunker', 'airstrip', 'launch', 'sandbags'],
  aliens: ['core', 'nest', 'pool', 'harvester', 'pit', 'forge', 'chamber', 'spine', 'carapace', 'roost', 'beacon', 'wall'],
};

// Main building upgrades and research. Hall upgrades are researched at the hall.
export const TECH = {
  lvl2_army: { side: 'army', name: 'Upgrade to Field Base', desc: 'Unlocks the Motor Pool, Bunkers, Rocket Troopers, Snipers and Medics', cost: { a: 200, b: 300, c: 100 }, time: 60, at: 'hq', level: 2 },
  lvl3_army: { side: 'army', name: 'Upgrade to Fortress', desc: 'Unlocks Battle Tanks, Rocket Launchers, the Airstrip and the Launch Site', cost: { a: 300, b: 400, c: 250 }, time: 80, at: 'hq', level: 3, need: ['workshop'] },
  rifles: { side: 'army', name: 'Better Rifles', desc: 'Infantry do 25% more damage', cost: { a: 100, b: 100 }, time: 40, at: 'workshop' },
  helmets: { side: 'army', name: 'Steel Helmets', desc: 'Infantry get +2 armour', cost: { a: 100, b: 120 }, time: 40, at: 'workshop' },
  treads: { side: 'army', name: 'Wide Treads', desc: 'Vehicles move 20% faster', cost: { b: 120, c: 100 }, time: 40, at: 'workshop', lvl: 2 },
  plating: { side: 'army', name: 'Armour Plating', desc: 'Vehicles and buildings get +3 armour', cost: { b: 200, c: 150 }, time: 50, at: 'workshop', lvl: 3 },
  aprounds: { side: 'army', name: 'AP Rounds', desc: 'Rockets and tank shells do 30% more damage', cost: { b: 150, c: 200 }, time: 50, at: 'workshop', lvl: 3 },
  orbital: { side: 'army', name: 'Orbital Strike', desc: 'A rocket puts a strike satellite in orbit. Call down a blast anywhere you can see, every 90 seconds', cost: { a: 200, b: 300, c: 400 }, time: 60, at: 'launch', lvl: 3, power: 'orbital' },
  lvl2_aliens: { side: 'aliens', name: 'Evolve into Hive', desc: 'Unlocks the Bio-Forge, Shell Bunkers, Brutes, Psions and Stalkers', cost: { a: 200, b: 300, c: 100 }, time: 60, at: 'core', level: 2 },
  lvl3_aliens: { side: 'aliens', name: 'Evolve into Spire', desc: 'Unlocks Behemoths, Spore Mortars, the Wasp Roost and the Psi Beacon', cost: { a: 300, b: 400, c: 250 }, time: 80, at: 'core', level: 3, need: ['chamber'] },
  claws: { side: 'aliens', name: 'Razor Claws', desc: 'The swarm does 25% more damage', cost: { a: 100, b: 100 }, time: 40, at: 'chamber' },
  carapace: { side: 'aliens', name: 'Thick Carapace', desc: 'The swarm gets +2 armour', cost: { a: 100, b: 120 }, time: 40, at: 'chamber' },
  glands: { side: 'aliens', name: 'Adrenal Glands', desc: 'Large creatures move 20% faster', cost: { b: 120, c: 100 }, time: 40, at: 'chamber', lvl: 2 },
  chitin: { side: 'aliens', name: 'Chitin Plates', desc: 'Large creatures and buildings get +3 armour', cost: { b: 200, c: 150 }, time: 50, at: 'chamber', lvl: 3 },
  meteor: { side: 'aliens', name: 'Meteor Call', desc: 'The mothership drops a burning meteor anywhere you can see, every 90 seconds', cost: { a: 200, b: 300, c: 400 }, time: 60, at: 'beacon', lvl: 3, power: 'meteor' },
  venom: { side: 'aliens', name: 'Corrosive Venom', desc: 'Acid and spores do 30% more damage', cost: { b: 150, c: 200 }, time: 50, at: 'chamber', lvl: 3 },
};

// ---------- campaign ----------
// goal: 'destroy' (every enemy building), 'survive' (seconds), 'kill' (a named building type)
// enemy: how strong the enemy AI is (0 to 3). start: what the player starts with.
export const CAMPAIGN = {
  army: [
    { name: 'Landfall', place: 'Harlan Valley farms', goal: 'destroy', size: 56, enemyLvl: 1, enemy: 0, start: { res: { a: 300, b: 300, c: 100 }, units: ['engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'officer'], bldg: ['hq'] }, enemyStart: { bldg: ['core'], units: ['skitter', 'skitter', 'drone', 'drone'] },
      story: ['The sky over Harlan Valley split open three days ago. They came for our gold.', 'Captain Reyes is dead, and the radio says you are in command now, Lieutenant.', 'A small nest has taken root past the old mill. Build a camp, train riflemen, and burn it out before it grows.'] },
    { name: 'Hold the Mill Road', place: 'Mill Road crossing', goal: 'survive', time: 480, size: 60, enemyLvl: 2, enemy: 1, start: { res: { a: 400, b: 450, c: 150 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'gunner', 'officer'], bldg: ['hq', 'barracks', 'tent'] }, enemyStart: { bldg: ['core', 'pit', 'nest'], units: ['skitter', 'skitter', 'spitter', 'drone', 'drone', 'drone'] },
      story: ['Refugees from the valley are coming down the Mill Road.', 'The swarm wants that road. Dig in with sandbags and towers.', 'Hold for eight minutes until the convoy is through.'] },
    { name: 'Gold Fever', place: 'Quarry ridge', goal: 'kill', target: 'core', size: 72, enemyLvl: 2, enemy: 1, start: { res: { a: 400, b: 500, c: 200 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'gunner', 'gunner', 'officer'], bldg: ['hq'] }, enemyStart: { bldg: ['core', 'pit', 'nest', 'harvester', 'spine'], units: ['spitter', 'spitter', 'skitter', 'skitter', 'drone', 'drone', 'drone'] },
      story: ['The aliens are stripping the gold out of the quarry, and they never stop at one hill.', 'Upgrade your camp to a Field Base, build a Motor Pool and bring jeeps.', 'Destroy their Hive Core to stop the mining.'] },
    { name: 'The Brute Line', place: 'Old rail yard', goal: 'destroy', size: 76, enemyLvl: 2, enemy: 2, start: { res: { a: 500, b: 600, c: 300 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'rocket', 'rocket', 'officer'], bldg: ['hq', 'barracks'] }, enemyStart: { bldg: ['core', 'pit', 'nest', 'nest', 'forge', 'spine', 'spine'], units: ['brute', 'brute', 'spitter', 'spitter', 'skitter', 'skitter', 'drone', 'drone', 'drone'] },
      story: ['Brutes are smashing through our lines at the rail yard.', 'Rifles barely scratch them. Rocket troopers can stop them.', 'Clear the rail yard of every alien building.'] },
    { name: 'Iron Spearhead', place: 'Burned forest', goal: 'destroy', size: 84, enemyLvl: 3, enemy: 2, start: { res: { a: 600, b: 700, c: 400 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'gunner', 'rocket', 'medic', 'officer'], bldg: ['hq', 'barracks', 'tent', 'tent'] }, enemyStart: { bldg: ['core', 'pit', 'forge', 'chamber', 'nest', 'nest', 'spine', 'spine', 'carapace'], units: ['behemoth', 'brute', 'spitter', 'spitter', 'stalker', 'psion', 'skitter', 'skitter', 'drone', 'drone', 'drone'] },
      story: ['High command is sending you the new battle tanks.', 'Upgrade to a Fortress, build tanks and lead them in a spearhead. Stealth jets can strike from the air.', 'The Spire is past the burned forest. Bring it down.'] },
    { name: 'Field Promotion', place: 'The Mothership crater', goal: 'kill', target: 'core', size: 96, enemyLvl: 3, enemy: 3, start: { res: { a: 700, b: 800, c: 500 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'gunner', 'gunner', 'rocket', 'sniper', 'medic', 'officer'], bldg: ['hq', 'barracks', 'tent', 'tent', 'depot'] }, enemyStart: { bldg: ['core', 'pit', 'pit', 'forge', 'chamber', 'nest', 'nest', 'nest', 'spine', 'spine', 'spine', 'carapace', 'carapace'], units: ['behemoth', 'behemoth', 'mortar', 'brute', 'brute', 'spitter', 'spitter', 'stalker', 'psion', 'psion', 'skimmer', 'drone', 'drone', 'drone'] },
      story: ['The swarm grew out of the crater where their ship came down. Its hold is filling with Earth\'s gold.', 'Its Hive Core is the heart of every alien on the planet. Build a Launch Site and put a strike satellite in orbit.', 'This is it, Lieutenant. End it, and the medal is yours.'] },
  ],
  aliens: [
    { name: 'Seedfall', place: 'Harlan Valley', goal: 'destroy', size: 56, enemyLvl: 1, enemy: 0, start: { res: { a: 300, b: 300, c: 100 }, units: ['drone', 'drone', 'drone', 'skitter', 'skitter', 'overseer'], bldg: ['core'] }, enemyStart: { bldg: ['hq'], units: ['rifleman', 'rifleman', 'engineer', 'engineer'] },
      story: ['The long sleep is over. The seed has fallen on a green world, rich in gold.', 'You are Overseer Vael, mind of the swarm.', 'A small human camp is close. Grow your nest and consume it.'] },
    { name: 'The Feeding', place: 'Valley woods', goal: 'survive', time: 480, size: 60, enemyLvl: 2, enemy: 1, start: { res: { a: 400, b: 450, c: 150 }, units: ['drone', 'drone', 'drone', 'drone', 'skitter', 'skitter', 'spitter', 'overseer'], bldg: ['core', 'pit', 'nest'] }, enemyStart: { bldg: ['hq', 'barracks', 'tent'], units: ['rifleman', 'rifleman', 'gunner', 'engineer', 'engineer', 'engineer'] },
      story: ['The humans are angry. Their soldiers march on the nest.', 'Grow spine towers and resin walls.', 'Survive eight minutes while the brood matures.'] },
    { name: 'Gold in the Quarry', place: 'Quarry ridge', goal: 'kill', target: 'hq', size: 72, enemyLvl: 2, enemy: 1, start: { res: { a: 400, b: 500, c: 200 }, units: ['drone', 'drone', 'drone', 'drone', 'spitter', 'skitter', 'skitter', 'overseer'], bldg: ['core'] }, enemyStart: { bldg: ['hq', 'barracks', 'tent', 'depot', 'tower'], units: ['rifleman', 'rifleman', 'gunner', 'gunner', 'engineer', 'engineer', 'engineer'] },
      story: ['The quarry is full of gold, and the swarm is starving for it.', 'Evolve into a Hive and grow a Bio-Forge.', 'Destroy the human Command Post that guards the quarry.'] },
    { name: 'Steel and Fire', place: 'Old rail yard', goal: 'destroy', size: 76, enemyLvl: 2, enemy: 2, start: { res: { a: 500, b: 600, c: 300 }, units: ['drone', 'drone', 'drone', 'drone', 'drone', 'spitter', 'spitter', 'brute', 'brute', 'overseer'], bldg: ['core', 'pit'] }, enemyStart: { bldg: ['hq', 'barracks', 'tent', 'tent', 'motor', 'tower', 'tower'], units: ['jeep', 'jeep', 'rocket', 'rocket', 'gunner', 'rifleman', 'rifleman', 'engineer', 'engineer', 'engineer'] },
      story: ['The humans bring machines that roll on iron.', 'Brutes tear steel apart. Send them first.', 'Wipe out the rail yard.'] },
    { name: 'The Long Shadow', place: 'Burned forest', goal: 'destroy', size: 84, enemyLvl: 3, enemy: 2, start: { res: { a: 600, b: 700, c: 400 }, units: ['drone', 'drone', 'drone', 'drone', 'drone', 'spitter', 'spitter', 'skitter', 'brute', 'psion', 'overseer'], bldg: ['core', 'pit', 'nest', 'nest'] }, enemyStart: { bldg: ['hq', 'barracks', 'motor', 'workshop', 'tent', 'tent', 'tower', 'tower', 'bunker'], units: ['tank', 'rocket', 'gunner', 'gunner', 'sniper', 'medic', 'rifleman', 'rifleman', 'engineer', 'engineer', 'engineer'] },
      story: ['The humans built a fortress in the burned forest.', 'Evolve into a Spire and grow Behemoths.', 'Leave nothing standing.'] },
    { name: 'One Mind', place: 'Harlan Fort', goal: 'kill', target: 'hq', size: 96, enemyLvl: 3, enemy: 3, start: { res: { a: 700, b: 800, c: 500 }, units: ['drone', 'drone', 'drone', 'drone', 'drone', 'drone', 'spitter', 'spitter', 'skitter', 'skitter', 'brute', 'stalker', 'psion', 'overseer'], bldg: ['core', 'pit', 'nest', 'nest', 'harvester'] }, enemyStart: { bldg: ['hq', 'barracks', 'barracks', 'motor', 'workshop', 'tent', 'tent', 'tent', 'tower', 'tower', 'tower', 'bunker', 'bunker'], units: ['tank', 'tank', 'howitzer', 'rocket', 'rocket', 'gunner', 'gunner', 'sniper', 'medic', 'medic', 'jeep', 'engineer', 'engineer', 'engineer'] },
      story: ['Their lieutenant leads the last army on this world.', 'Its Command Post is the heart of the human resistance.', 'Break it, and the planet belongs to the swarm.'] },
  ],
};
