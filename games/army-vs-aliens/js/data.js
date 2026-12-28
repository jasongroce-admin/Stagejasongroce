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
    name: 'The Collectors', short: 'Aliens', hero: 'vael', hall: 'ark', worker: 'mole', pop: 'habitat', color: '#c040c8',
    res: { a: 'Feed', b: 'Timber', c: 'Gold' }, resIcon: { a: 'feed', b: 'timber', c: 'gold' },
    levels: ['Landing Site', 'Colony', 'Dominion'],
    blurb: 'Greys, Reptilians and Nordics who strip worlds for gold. They rebuild Earth\'s own animals into weapons and send them back at us.',
  },
};
// Team colours: the player is always blue, the enemy always red, so friend and foe never mix up.
export const TEAM = { p: { main: 0x3f74e0, dark: 0x1e3c8a, css: '#3f74e0' }, e: { main: 0xd8372a, dark: 0x7a1a12, css: '#d8372a' } };

// Resource nodes on the map. 'tree' gives lumber to the Army and timber to the Collectors.
export const NODES = {
  tree: { army: 'b', aliens: 'b', amount: 120 },
  oil: { army: 'c', aliens: null, amount: 2400, name: 'Oil well' },
  gold: { army: null, aliens: 'c', amount: 2400, name: 'Gold outcrop' },
};

// cost: { a, b, c }  pop: population used  hp, armor, speed (tiles/s), sight (tiles)
// w: weapon { dmg, range (tiles), cd, kind, splash, vsBig, vsSmall, vsBldg }
//   kind: 'bullet' | 'pulse' | 'beam' | 'zap' | 'sonic' | 'melee' hit at once, 'shell' | 'rocket' | 'salvo' | 'acid' fly there
//   sweep: a swing also hits everything this close to the target   boom: works once, blowing itself up   chain: lightning jumps to this many more
//   stun: seconds a machine stands still   vs: extra damage against one kind of unit
// sneak: hidden while it stands still. disguise: nobody shoots until it is this close (tiles).
// carry: how many troops it takes along (anyone who is not big). naval: moves on the river only. portal: can open a short portal.
// squad: how many come out for one order. The price is for the whole group.
// role: shown on the unit card, so nobody has to guess what a unit does.
export const UNITS = {
  // ---------- Army ----------
  engineer: { side: 'army', name: 'Engineer', role: 'Builds, cuts lumber, pumps fuel, repairs', cost: { a: 50 }, pop: 1, hp: 50, armor: 0, speed: 2.4, sight: 6, w: { dmg: 4, range: 4, cd: 1.3, kind: 'bullet' }, build: 14, worker: true, from: 'hq', key: 'E' },
  rifleman: { side: 'army', name: 'Rifleman', role: 'All-round infantry', cost: { a: 150, b: 25 }, pop: 1, hp: 70, armor: 1, speed: 2.4, sight: 7, w: { dmg: 9, range: 5.5, cd: 1.1, kind: 'bullet' }, build: 30, squad: 3, from: 'barracks', key: 'R' },
  gunner: { side: 'army', name: 'Machine Gunner', role: 'Shreds infantry and packs. Lies down to fire', cost: { a: 80, b: 20 }, pop: 1, hp: 85, armor: 1, speed: 2.0, sight: 7, w: { dmg: 5, range: 6, cd: 0.25, kind: 'bullet', vsBig: 0.5 }, build: 20, from: 'barracks', key: 'G' },
  rocket: { side: 'army', name: 'Rocket Trooper', role: 'Kills machines, tortoises and giants', cost: { a: 70, b: 30, c: 15 }, pop: 1, hp: 70, armor: 1, speed: 2.2, sight: 7, w: { dmg: 45, range: 6.5, cd: 3.2, kind: 'rocket', vsBig: 1.8, vsSmall: 0.4 }, build: 22, from: 'barracks', key: 'T', lvl: 2 },
  sniper: { side: 'army', name: 'Sniper', role: 'Long range. Picks off medics and Nordics', cost: { a: 90, b: 20 }, pop: 1, hp: 55, armor: 0, speed: 2.3, sight: 10, w: { dmg: 40, range: 10, cd: 3.5, kind: 'bullet', vsBig: 0.6 }, build: 24, from: 'barracks', key: 'S', lvl: 2 },
  medic: { side: 'army', name: 'Medic', role: 'Heals nearby infantry', cost: { a: 70, b: 10 }, pop: 1, hp: 60, armor: 0, speed: 2.5, sight: 7, heal: 6, build: 18, from: 'barracks', key: 'M', lvl: 2 },
  bike: { side: 'army', name: 'Motorcycle', role: 'Fastest on the ground. Raids workers and spots for the guns', cost: { a: 100, b: 15, c: 55 }, pop: 1, hp: 95, armor: 1, speed: 5.4, sight: 9, w: { dmg: 5, range: 5, cd: 0.35, kind: 'bullet', vsBig: 0.7 }, build: 32, squad: 3, from: 'motor', key: 'B', vehicle: true, big: true },
  jeep: { side: 'army', name: 'Patrol Truck', role: 'Fast armoured scout with a roof gun. Carries 3 troops', carry: 3, cost: { a: 40, b: 40, c: 40 }, pop: 2, hp: 160, armor: 2, speed: 4.6, sight: 9, w: { dmg: 6, range: 6, cd: 0.3, kind: 'bullet' }, build: 22, from: 'motor', key: 'J', vehicle: true, big: true },
  transport: { side: 'army', name: 'Transport Truck', role: 'Carries 8 troops under a canvas cover. No gun', cost: { a: 30, b: 60, c: 30 }, pop: 1, hp: 240, armor: 2, speed: 4.0, sight: 7, build: 20, from: 'motor', key: 'T', vehicle: true, big: true, carry: 8 },
  boat: { side: 'army', name: 'Landing Boat', role: 'Carries 8 troops along the river. Has a deck gun', cost: { a: 40, b: 90, c: 40 }, pop: 2, hp: 300, armor: 3, speed: 3.6, sight: 9, w: { dmg: 6, range: 6.5, cd: 0.3, kind: 'bullet' }, build: 26, from: 'boathouse', key: 'B', vehicle: true, big: true, naval: true, carry: 8 },
  tank: { side: 'army', name: 'Battle Tank', role: 'Heavy armour. Main battle unit', cost: { a: 60, b: 120, c: 120 }, pop: 3, hp: 520, armor: 6, speed: 2.1, sight: 8, w: { dmg: 55, range: 7, cd: 2.6, kind: 'shell', splash: 0.8 }, build: 40, from: 'motor', key: 'K', vehicle: true, big: true, lvl: 3 },
  howitzer: { side: 'army', name: 'Rocket Launcher', role: 'Fires rocket salvos at bases from far away. Weak up close', cost: { a: 60, b: 150, c: 100 }, pop: 3, hp: 220, armor: 2, speed: 1.8, sight: 7, w: { dmg: 70, range: 13, min: 3, cd: 5, kind: 'salvo', splash: 1.6, arc: true }, build: 45, from: 'motor', key: 'H', vehicle: true, big: true, lvl: 3 },
  stealth: { side: 'army', name: 'Stealth Jet', role: 'Flies over walls. Hidden until it fires', cost: { a: 60, b: 120, c: 200 }, pop: 3, hp: 240, armor: 2, speed: 6, sight: 10, w: { dmg: 40, range: 6, cd: 2.4, kind: 'rocket', splash: 0.8 }, build: 40, from: 'airstrip', key: 'J', air: true, big: true, lvl: 3 },
  recon: { side: 'army', name: 'Recon Drone', role: 'Unarmed scout. Send it to a spot or give it a route. It comes home to land', cost: { a: 30, c: 40 }, pop: 1, hp: 90, armor: 0, speed: 6.5, sight: 13, build: 18, from: 'airstrip', key: 'P', air: true, big: true, scout: true },
  officer: { side: 'army', name: 'Lieutenant', role: 'Your hero. Rally nearby troops (they fight harder)', cost: {}, pop: 0, hp: 260, armor: 2, speed: 2.6, sight: 9, w: { dmg: 14, range: 5.5, cd: 0.8, kind: 'bullet' }, hero: true },
  // ---------- Aliens ----------
  mole: { side: 'aliens', name: 'Gold Mole', role: 'Drills gold, cuts timber, carries feed and builds', cost: { a: 50 }, pop: 1, hp: 55, armor: 0, speed: 2.4, sight: 6, w: { dmg: 5, range: 1, cd: 1.2, kind: 'melee' }, build: 14, worker: true, from: 'ark', key: 'M' },
  grey: { side: 'aliens', name: 'Grey Trooper', role: 'All-round infantry with a pulse rifle', cost: { a: 150, b: 25 }, pop: 1, hp: 66, armor: 1, speed: 2.4, sight: 7, w: { dmg: 9, range: 5.5, cd: 1.1, kind: 'pulse' }, build: 30, squad: 3, from: 'genelab', key: 'G' },
  slothcat: { side: 'aliens', name: 'Rabid Sloth Cat', role: 'Cheap, fast and vicious. Send a pack', cost: { a: 160, b: 20 }, pop: 1, hp: 60, armor: 0, speed: 3.7, sight: 7, w: { dmg: 9, range: 1, cd: 0.75, kind: 'melee' }, build: 34, squad: 5, from: 'genelab', key: 'S' },
  toad: { side: 'aliens', name: 'Acid Toad', role: 'Sprays acid. Melts infantry, weak against armour', cost: { a: 80, b: 20 }, pop: 1, hp: 95, armor: 1, speed: 2.0, sight: 7, w: { dmg: 7, range: 5, cd: 0.4, kind: 'acid', vsBig: 0.5 }, build: 20, from: 'genelab', key: 'T' },
  reptile: { side: 'aliens', name: 'Reptilian Guard', role: 'Shield and glaive. Goes in front and soaks up fire', cost: { a: 90, b: 30, c: 10 }, pop: 2, hp: 230, armor: 4, speed: 2.3, sight: 7, w: { dmg: 22, range: 1.3, cd: 1.2, kind: 'melee' }, build: 22, from: 'genelab', key: 'R', lvl: 2 },
  eel: { side: 'aliens', name: 'Storm Eel', role: 'Lightning jumps between vehicles and stalls their engines', cost: { a: 70, b: 20, c: 25 }, pop: 1, hp: 75, armor: 0, speed: 2.4, sight: 7, w: { dmg: 40, range: 6, cd: 3, kind: 'zap', chain: 2, stun: 0.9, vsBig: 1.7, vsSmall: 0.4 }, build: 22, from: 'genelab', key: 'E', lvl: 2 },
  chameleon: { side: 'aliens', name: 'Chameleon', role: 'Sniper. Vanishes when it stands still, until it fires', cost: { a: 90, b: 20 }, pop: 1, hp: 55, armor: 0, speed: 2.5, sight: 10, w: { dmg: 38, range: 9.5, cd: 3.5, kind: 'beam', vsBig: 0.6 }, build: 24, from: 'genelab', key: 'C', lvl: 2, sneak: true },
  jelly: { side: 'aliens', name: 'Medusa Medic', role: 'Floats behind the line and heals', cost: { a: 70, b: 10 }, pop: 1, hp: 60, armor: 0, speed: 2.5, sight: 7, heal: 6, build: 18, from: 'genelab', key: 'M', lvl: 2 },
  nordic: { side: 'aliens', name: 'Nordic', role: 'Tall, calm and deadly. A light staff that burns a whole group. Opens short portals', portal: true, cost: { a: 100, b: 20, c: 60 }, pop: 2, hp: 110, armor: 1, speed: 2.4, sight: 9, w: { dmg: 24, range: 7, cd: 2.2, kind: 'beam', splash: 1.1 }, build: 28, from: 'genelab', key: 'N', lvl: 3 },
  hound: { side: 'aliens', name: 'Wheelhound', role: 'Half dog, half motorcycle. Runs down bikes and trucks', cost: { a: 110, b: 25, c: 65 }, pop: 1, hp: 120, armor: 1, speed: 5.6, sight: 9, w: { dmg: 13, range: 1.2, cd: 0.7, kind: 'melee', vs: { bike: 2, jeep: 1.6, engineer: 1.4 } }, build: 34, squad: 3, from: 'works', key: 'H', big: true },
  skiff: { side: 'aliens', name: 'Grav Skiff', role: 'Fast floating sled with a pulse gun. Carries 3 troops', cost: { a: 40, b: 40, c: 40 }, pop: 2, hp: 150, armor: 2, speed: 4.7, sight: 9, w: { dmg: 8, range: 6, cd: 0.4, kind: 'pulse' }, build: 22, from: 'works', key: 'K', vehicle: true, big: true, carry: 3 },
  armadillo: { side: 'aliens', name: 'Armadillo Hauler', role: 'Carries 8 troops behind its plates. Slow to die. No weapon', cost: { a: 60, b: 40, c: 30 }, pop: 1, hp: 300, armor: 4, speed: 3.6, sight: 7, build: 22, from: 'works', key: 'A', big: true, carry: 8 },
  manta: { side: 'aliens', name: 'Manta Ferry', role: 'Giant ray that carries 8 troops along the river. Stings what comes close', cost: { a: 80, b: 60, c: 40 }, pop: 2, hp: 300, armor: 2, speed: 3.8, sight: 9, w: { dmg: 14, range: 5, cd: 1, kind: 'zap', chain: 1 }, build: 26, from: 'tidepool', key: 'M', big: true, naval: true, carry: 8 },
  cow: { side: 'aliens', name: 'Exploding Cow', role: 'Looks like a cow until it is too late. Works once. Hit a crowd or a wall', cost: { a: 60, c: 40 }, pop: 1, hp: 130, armor: 0, speed: 3.0, sight: 6, w: { dmg: 170, range: 0.9, cd: 1, kind: 'melee', boom: 2.6, vsBldg: 1.6 }, build: 18, from: 'works', key: 'C', disguise: 3.5 },
  octopus: { side: 'aliens', name: 'Octobreaker', role: 'Swings a steel girder through a whole crowd. Breaks buildings', cost: { a: 100, b: 60, c: 40 }, pop: 3, hp: 400, armor: 4, speed: 2.1, sight: 7, w: { dmg: 32, range: 1.7, cd: 1.7, kind: 'melee', sweep: 1.7, vsBldg: 1.8 }, build: 32, from: 'works', key: 'O', big: true },
  tortoise: { side: 'aliens', name: 'Siege Tortoise', role: 'Slow, armoured shell with twin cannons. Main battle unit', cost: { a: 80, b: 120, c: 100 }, pop: 3, hp: 580, armor: 6, speed: 1.8, sight: 8, w: { dmg: 54, range: 7, cd: 2.7, kind: 'shell', splash: 0.8 }, build: 40, from: 'works', key: 'T', big: true, lvl: 3 },
  quillback: { side: 'aliens', name: 'Quillback', role: 'Porcupine that fires rocket quills at bases from far away. Weak up close', cost: { a: 80, b: 140, c: 90 }, pop: 3, hp: 220, armor: 2, speed: 1.8, sight: 7, w: { dmg: 68, range: 13, min: 3, cd: 5, kind: 'salvo', splash: 1.6, arc: true }, build: 45, from: 'works', key: 'Q', big: true, lvl: 3 },
  giant: { side: 'aliens', name: 'The Giant', role: 'Eight metres of starved muscle. Slams everything in reach. It crushes what it falls on', cost: { a: 260, b: 100, c: 220 }, pop: 6, hp: 1050, armor: 5, speed: 1.6, sight: 9, w: { dmg: 75, range: 2, cd: 3, kind: 'melee', sweep: 2.2, vsBldg: 1.5 }, build: 65, from: 'works', key: 'G', big: true, lvl: 3 },
  bat: { side: 'aliens', name: 'Screech Bat', role: 'Flies over walls. Its scream hits a whole squad', cost: { a: 80, b: 100, c: 200 }, pop: 3, hp: 240, armor: 2, speed: 5.8, sight: 10, w: { dmg: 36, range: 5.5, cd: 2.3, kind: 'sonic', splash: 1.1 }, build: 40, from: 'aviary', key: 'B', air: true, big: true, lvl: 3 },
  owl: { side: 'aliens', name: 'Spy Owl', role: 'Unarmed scout. Send it to a spot or give it a route. It comes home to roost', cost: { a: 30, c: 40 }, pop: 1, hp: 90, armor: 0, speed: 6.3, sight: 13, build: 18, from: 'aviary', key: 'O', air: true, big: true, scout: true },
  vael: { side: 'aliens', name: 'Vael, Eldest Grey', role: 'Your hero. Rally nearby troops (they fight harder)', cost: {}, pop: 0, hp: 260, armor: 2, speed: 2.6, sight: 9, w: { dmg: 16, range: 5.5, cd: 0.9, kind: 'beam' }, hero: true },
};

// size in tiles (square). drop: resources that can be dropped here. pop: population room.
export const BUILDINGS = {
  // ---------- Army ----------
  hq: { side: 'army', name: 'Command Post', role: 'Trains engineers. Takes every resource. Upgrade it to unlock more', size: 4, hp: 1600, armor: 4, cost: { b: 400 }, build: 90, drop: ['a', 'b', 'c'], pop: 12, trains: ['engineer'], sight: 9, key: 'C', hall: true },
  tent: { side: 'army', name: 'Barracks Tents', role: 'Room for 10 more troops', size: 2, hp: 300, armor: 1, cost: { b: 60 }, build: 18, pop: 10, sight: 4, key: 'T' },
  farm: { side: 'army', name: 'Mess Farm', role: 'Grows rations. Engineers carry them to the Command Post or a Supply Depot', size: 3, hp: 320, armor: 1, cost: { b: 80 }, build: 22, farm: true, sight: 4, key: 'F' },
  depot: { side: 'army', name: 'Supply Depot', role: 'Drop point for lumber, fuel and rations. Build it near trees or oil', size: 3, hp: 450, armor: 2, cost: { b: 100 }, build: 30, drop: ['a', 'b', 'c'], sight: 5, key: 'D' },
  barracks: { side: 'army', name: 'Barracks', role: 'Trains infantry', size: 3, hp: 700, armor: 2, cost: { b: 160 }, build: 40, trains: ['rifleman', 'gunner', 'rocket', 'sniper', 'medic'], sight: 5, key: 'B' },
  motor: { side: 'army', name: 'Motor Pool', role: 'Builds motorcycles, trucks, troop transports, tanks and rocket launchers', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 60 }, build: 50, trains: ['bike', 'jeep', 'transport', 'tank', 'howitzer'], sight: 5, key: 'M', lvl: 2 },
  workshop: { side: 'army', name: 'Workshop', role: 'Researches better weapons and armour', size: 3, hp: 550, armor: 2, cost: { b: 150, c: 40 }, build: 40, research: ['rifles', 'helmets', 'treads', 'plating', 'aprounds'], sight: 5, key: 'W' },
  tower: { side: 'army', name: 'Watchtower', role: 'Sees far and shoots. Put a rifleman in to double its fire', size: 2, hp: 400, armor: 3, cost: { b: 90 }, build: 25, sight: 11, w: { dmg: 10, range: 7, cd: 1, kind: 'bullet' }, garrison: 2, key: 'O' },
  bunker: { side: 'army', name: 'Bunker', role: 'Concrete cover for 4 soldiers. They fire from inside', size: 2, hp: 1100, armor: 7, cost: { b: 120, c: 30 }, build: 35, sight: 7, garrison: 4, key: 'U', lvl: 2 },
  airstrip: { side: 'army', name: 'Airfield', role: 'Builds recon drones and stealth jets. Two at a time can land here to be repaired', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 80 }, build: 50, trains: ['recon', 'stealth'], sight: 6, key: 'A', lvl: 2 },
  boathouse: { side: 'army', name: 'Boathouse', role: 'Builds landing boats. Must stand beside the river', size: 3, hp: 500, armor: 2, cost: { b: 140, c: 20 }, build: 32, trains: ['boat'], sight: 6, key: 'E', lvl: 2, shore: true },
  launch: { side: 'army', name: 'Launch Site', role: 'A reusable rocket. Research Orbital Strike here', size: 3, hp: 700, armor: 3, cost: { b: 300, c: 300 }, build: 70, research: ['orbital'], sight: 6, key: 'R', lvl: 3 },
  sandbags: { side: 'army', name: 'Sandbag Wall', role: 'Blocks the path', size: 1, hp: 260, armor: 4, cost: { b: 15 }, build: 6, wall: true, sight: 1, key: 'L' },
  // ---------- Aliens ----------
  ark: { side: 'aliens', name: 'Landing Ark', role: 'Makes gold moles. Takes every resource. Upgrade it to unlock more', size: 4, hp: 1600, armor: 4, cost: { b: 400 }, build: 90, drop: ['a', 'b', 'c'], pop: 12, trains: ['mole'], sight: 9, key: 'C', hall: true },
  habitat: { side: 'aliens', name: 'Habitat', role: 'Room for 10 more troops', size: 2, hp: 300, armor: 1, cost: { b: 60 }, build: 18, pop: 10, sight: 4, key: 'H' },
  vats: { side: 'aliens', name: 'Feed Vats', role: 'Grow feed. Moles carry it to the Ark or a Smelter', size: 3, hp: 320, armor: 1, cost: { b: 80 }, build: 22, farm: true, sight: 4, key: 'F' },
  smelter: { side: 'aliens', name: 'Smelter', role: 'Drop point for gold, timber and feed. Build it near gold or trees', size: 3, hp: 450, armor: 2, cost: { b: 100 }, build: 30, drop: ['a', 'b', 'c'], sight: 5, key: 'S' },
  genelab: { side: 'aliens', name: 'Gene Lab', role: 'Raises troops and small creatures', size: 3, hp: 700, armor: 2, cost: { b: 160 }, build: 40, trains: ['grey', 'slothcat', 'toad', 'reptile', 'eel', 'chameleon', 'jelly', 'nordic'], sight: 5, key: 'G' },
  works: { side: 'aliens', name: 'Beast Works', role: 'Fits big animals with wheels, girders and cannons', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 60 }, build: 50, trains: ['hound', 'skiff', 'armadillo', 'cow', 'octopus', 'tortoise', 'quillback', 'giant'], sight: 5, key: 'W', lvl: 2 },
  splicer: { side: 'aliens', name: 'Splicing Lab', role: 'Improves the creatures and their machines', size: 3, hp: 550, armor: 2, cost: { b: 150, c: 40 }, build: 40, research: ['claws', 'hides', 'muscle', 'plates', 'venom'], sight: 5, key: 'P' },
  mast: { side: 'aliens', name: 'Storm Mast', role: 'Sees far and throws lightning. Troops inside add their fire', size: 2, hp: 400, armor: 3, cost: { b: 90 }, build: 25, sight: 11, w: { dmg: 10, range: 7, cd: 1, kind: 'zap' }, garrison: 2, key: 'M' },
  burrow: { side: 'aliens', name: 'Burrow', role: 'Armoured dome for 4 troops. They fire from inside', size: 2, hp: 1100, armor: 7, cost: { b: 120, c: 30 }, build: 35, sight: 7, garrison: 4, key: 'U', lvl: 2 },
  aviary: { side: 'aliens', name: 'Aviary', role: 'Raises spy owls and screech bats. Four at a time can roost here and heal', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 80 }, build: 50, trains: ['owl', 'bat'], sight: 6, key: 'A', lvl: 2 },
  tidepool: { side: 'aliens', name: 'Tide Pool', role: 'Raises manta ferries. Must stand beside the river', size: 3, hp: 500, armor: 2, cost: { b: 140, c: 20 }, build: 32, trains: ['manta'], sight: 6, key: 'D', lvl: 2, shore: true },
  caller: { side: 'aliens', name: 'Star Caller', role: 'Signals the ship in orbit. Research Starfall here', size: 3, hp: 700, armor: 3, cost: { b: 300, c: 300 }, build: 70, research: ['meteor'], sight: 6, key: 'R', lvl: 3 },
  fence: { side: 'aliens', name: 'Light Fence', role: 'Blocks the path', size: 1, hp: 260, armor: 4, cost: { b: 15 }, build: 6, wall: true, sight: 1, key: 'L' },
};
export const POWERS = { orbital: { name: 'Orbital Strike', cd: 90, dmg: 260, radius: 3, key: 'X' }, meteor: { name: 'Starfall', cd: 90, dmg: 260, radius: 3, key: 'X' } };
// Paths between buildings: how many free tiles must stay open around each one, so troops and vehicles can get through.
// Housing, farms and barracks may stand shoulder to shoulder with each other, and walls may touch anything.
export const CLUSTER = new Set(['tent', 'farm', 'barracks', 'habitat', 'vats', 'genelab']);
export const gap = (a, b) => BUILDINGS[a].wall || BUILDINGS[b].wall || (CLUSTER.has(a) && CLUSTER.has(b)) ? 0 : BUILDINGS[a].size > 2 && BUILDINGS[b].size > 2 ? 2 : 1;
// Where aircraft stand on their airfield: tiles from the middle of the building, metres above the ground, and which way they face.
export const PADS = { airstrip: [[-1.15, -1.1, 0.75, 1.57], [-1.15, 1.15, 0.75, 1.57]], aviary: [0.8, 2.4, 3.9, 5.5].map(a => [Math.cos(a) * 0.98, Math.sin(a) * 0.98, 8.3, a]) };
// Portals: how far they reach (tiles), the warning before they open and how long they stay (seconds), the wait before the next one, and the price.
export const PORTAL = { range: 16, warn: 4, open: 14, cd: 60, cost: { c: 40 } };
export const REFUND = 1 / 3; // share of the price that comes back when a building is recycled

export const BUILD_MENU = {
  army: ['hq', 'tent', 'farm', 'depot', 'barracks', 'motor', 'workshop', 'tower', 'bunker', 'airstrip', 'boathouse', 'launch', 'sandbags'],
  aliens: ['ark', 'habitat', 'vats', 'smelter', 'genelab', 'works', 'splicer', 'mast', 'burrow', 'aviary', 'tidepool', 'caller', 'fence'],
};

// Main building upgrades and research. Hall upgrades are researched at the hall.
export const TECH = {
  lvl2_army: { side: 'army', name: 'Upgrade to Field Base', desc: 'Unlocks the Motor Pool, Airfield, Boathouse, Bunkers, Rocket Troopers, Snipers and Medics', cost: { a: 200, b: 300, c: 100 }, time: 60, at: 'hq', level: 2 },
  lvl3_army: { side: 'army', name: 'Upgrade to Fortress', desc: 'Unlocks Battle Tanks, Rocket Launchers, Stealth Jets and the Launch Site', cost: { a: 300, b: 400, c: 250 }, time: 80, at: 'hq', level: 3, need: ['workshop'] },
  rifles: { side: 'army', name: 'Better Rifles', desc: 'Infantry do 25% more damage', cost: { a: 100, b: 100 }, time: 40, at: 'workshop' },
  helmets: { side: 'army', name: 'Steel Helmets', desc: 'Infantry get +2 armour', cost: { a: 100, b: 120 }, time: 40, at: 'workshop' },
  treads: { side: 'army', name: 'Wide Treads', desc: 'Vehicles move 20% faster', cost: { b: 120, c: 100 }, time: 40, at: 'workshop', lvl: 2 },
  plating: { side: 'army', name: 'Armour Plating', desc: 'Vehicles and buildings get +3 armour', cost: { b: 200, c: 150 }, time: 50, at: 'workshop', lvl: 3 },
  aprounds: { side: 'army', name: 'AP Rounds', desc: 'Rockets and tank shells do 30% more damage', cost: { b: 150, c: 200 }, time: 50, at: 'workshop', lvl: 3 },
  orbital: { side: 'army', name: 'Orbital Strike', desc: 'A rocket puts a strike satellite in orbit. Call down a blast anywhere you can see, every 90 seconds', cost: { a: 200, b: 300, c: 400 }, time: 60, at: 'launch', lvl: 3, power: 'orbital' },
  lvl2_aliens: { side: 'aliens', name: 'Upgrade to Colony', desc: 'Unlocks the Beast Works, Aviary, Tide Pool, Burrows, Reptilian Guards, Storm Eels, Chameleons and Medusa Medics', cost: { a: 200, b: 300, c: 100 }, time: 60, at: 'ark', level: 2 },
  lvl3_aliens: { side: 'aliens', name: 'Upgrade to Dominion', desc: 'Unlocks Siege Tortoises, Quillbacks, Giants, Nordics with portals, Screech Bats and the Star Caller', cost: { a: 300, b: 400, c: 250 }, time: 80, at: 'ark', level: 3, need: ['splicer'] },
  claws: { side: 'aliens', name: 'Sharper Weapons', desc: 'Troops and small creatures do 25% more damage', cost: { a: 100, b: 100 }, time: 40, at: 'splicer' },
  hides: { side: 'aliens', name: 'Thicker Hides', desc: 'Troops and small creatures get +2 armour', cost: { a: 100, b: 120 }, time: 40, at: 'splicer' },
  muscle: { side: 'aliens', name: 'Grown Muscle', desc: 'Big creatures move 20% faster', cost: { b: 120, c: 100 }, time: 40, at: 'splicer', lvl: 2 },
  plates: { side: 'aliens', name: 'Bolted Plates', desc: 'Big creatures and buildings get +3 armour', cost: { b: 200, c: 150 }, time: 50, at: 'splicer', lvl: 3 },
  venom: { side: 'aliens', name: 'Overcharge', desc: 'Acid, lightning, cannons and quills do 30% more damage', cost: { b: 150, c: 200 }, time: 50, at: 'splicer', lvl: 3 },
  meteor: { side: 'aliens', name: 'Starfall', desc: 'The ship in orbit drops a burning rock anywhere you can see, every 90 seconds', cost: { a: 200, b: 300, c: 400 }, time: 60, at: 'caller', lvl: 3, power: 'meteor' },
};

// ---------- campaign ----------
// goal: 'destroy' (every enemy building), 'survive' (seconds), 'kill' (a named building type)
// enemy: how strong the enemy AI is (0 to 3). start: what the player starts with.
export const CAMPAIGN = {
  army: [
    { name: 'Landfall', place: 'Harlan Valley farms', goal: 'destroy', size: 56, enemyLvl: 1, enemy: 0, start: { res: { a: 300, b: 300, c: 100 }, units: ['engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'officer'], bldg: ['hq'] }, enemyStart: { bldg: ['ark'], units: ['grey', 'slothcat', 'mole', 'mole'] },
      story: ['The sky over Harlan Valley split open three days ago. They came for our gold.', 'Captain Reyes is dead, and the radio says you are in command now, Lieutenant.', 'A small landing site sits past the old mill. Build a camp, train riflemen, and clear it out before it grows.'] },
    { name: 'Hold the Mill Road', place: 'Mill Road crossing', goal: 'survive', time: 480, size: 60, enemyLvl: 2, enemy: 1, start: { res: { a: 400, b: 450, c: 150 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'gunner', 'officer'], bldg: ['hq', 'barracks', 'tent'] }, enemyStart: { bldg: ['ark', 'genelab', 'habitat'], units: ['slothcat', 'slothcat', 'grey', 'mole', 'mole', 'mole'] },
      story: ['Refugees from the valley are coming down the Mill Road.', 'The aliens want that road. Dig in with sandbags and towers.', 'Hold for eight minutes until the convoy is through.'] },
    { name: 'Gold Fever', place: 'Quarry ridge', goal: 'kill', target: 'ark', size: 72, enemyLvl: 2, enemy: 1, start: { res: { a: 400, b: 500, c: 200 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'gunner', 'gunner', 'officer'], bldg: ['hq'] }, enemyStart: { bldg: ['ark', 'genelab', 'habitat', 'smelter', 'mast'], units: ['grey', 'grey', 'slothcat', 'slothcat', 'mole', 'mole', 'mole'] },
      story: ['The aliens are stripping the gold out of the quarry, and they never stop at one hill.', 'Upgrade your camp to a Field Base, build a Motor Pool and bring jeeps.', 'Destroy their Landing Ark to stop the mining.'] },
    { name: 'Breaker\'s Yard', place: 'Old rail yard', goal: 'destroy', size: 76, enemyLvl: 2, enemy: 2, start: { res: { a: 500, b: 600, c: 300 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'rocket', 'rocket', 'officer'], bldg: ['hq', 'barracks'] }, enemyStart: { bldg: ['ark', 'genelab', 'habitat', 'habitat', 'works', 'mast', 'mast'], units: ['octopus', 'octopus', 'cow', 'grey', 'toad', 'slothcat', 'slothcat', 'mole', 'mole', 'mole'] },
      story: ['Something with eight arms is swinging rail girders through our lines.', 'Rifles barely scratch it. Rocket troopers can stop it. And if you see a lone cow, shoot it.', 'Clear the rail yard of every alien building.'] },
    { name: 'Iron Spearhead', place: 'Burned forest', goal: 'destroy', size: 84, enemyLvl: 3, enemy: 2, start: { res: { a: 600, b: 700, c: 400 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'gunner', 'rocket', 'medic', 'officer'], bldg: ['hq', 'barracks', 'tent', 'tent'] }, enemyStart: { bldg: ['ark', 'genelab', 'works', 'splicer', 'habitat', 'habitat', 'mast', 'mast', 'burrow'], units: ['tortoise', 'octopus', 'reptile', 'grey', 'toad', 'eel', 'chameleon', 'jelly', 'slothcat', 'hound', 'mole', 'mole', 'mole'] },
      story: ['High command is sending you the new battle tanks.', 'Upgrade to a Fortress, build tanks and lead them in a spearhead. Stealth jets can strike from the air.', 'Their colony is past the burned forest. Bring it down.'] },
    { name: 'Field Promotion', place: 'The Mothership crater', goal: 'kill', target: 'ark', size: 96, enemyLvl: 3, enemy: 3, start: { res: { a: 700, b: 800, c: 500 }, units: ['engineer', 'engineer', 'engineer', 'engineer', 'engineer', 'engineer', 'rifleman', 'rifleman', 'gunner', 'gunner', 'rocket', 'sniper', 'medic', 'officer'], bldg: ['hq', 'barracks', 'tent', 'tent', 'depot'] }, enemyStart: { bldg: ['ark', 'genelab', 'genelab', 'works', 'splicer', 'habitat', 'habitat', 'habitat', 'mast', 'mast', 'mast', 'burrow', 'burrow'], units: ['giant', 'tortoise', 'tortoise', 'quillback', 'octopus', 'reptile', 'reptile', 'grey', 'grey', 'eel', 'chameleon', 'jelly', 'nordic', 'hound', 'mole', 'mole', 'mole'] },
      story: ['They dug in around the crater where their ship came down. Its hold is filling with Earth\'s gold.', 'Their Landing Ark commands every alien on the planet, and something very tall walks beside it. Build a Launch Site and put a strike satellite in orbit.', 'This is it, Lieutenant. End it, and the medal is yours.'] },
  ],
  aliens: [
    { name: 'First Landing', place: 'Harlan Valley', goal: 'destroy', size: 56, enemyLvl: 1, enemy: 0, start: { res: { a: 300, b: 300, c: 100 }, units: ['mole', 'mole', 'mole', 'grey', 'slothcat', 'vael'], bldg: ['ark'] }, enemyStart: { bldg: ['hq'], units: ['rifleman', 'rifleman', 'engineer', 'engineer'] },
      story: ['The home world is running dry. This green one is full of gold.', 'You are Vael, the eldest Grey, and the landing is yours to lead.', 'A small human camp is close. Set your moles to work, raise troops, and clear it.'] },
    { name: 'Hold the Woods', place: 'Valley woods', goal: 'survive', time: 480, size: 60, enemyLvl: 2, enemy: 1, start: { res: { a: 400, b: 450, c: 150 }, units: ['mole', 'mole', 'mole', 'mole', 'slothcat', 'slothcat', 'grey', 'vael'], bldg: ['ark', 'genelab', 'habitat'] }, enemyStart: { bldg: ['hq', 'barracks', 'tent'], units: ['rifleman', 'rifleman', 'gunner', 'engineer', 'engineer', 'engineer'] },
      story: ['The humans are angry. Their soldiers march on the landing site.', 'Build storm masts and light fences.', 'Hold for eight minutes while the ark refuels.'] },
    { name: 'Gold in the Quarry', place: 'Quarry ridge', goal: 'kill', target: 'hq', size: 72, enemyLvl: 2, enemy: 1, start: { res: { a: 400, b: 500, c: 200 }, units: ['mole', 'mole', 'mole', 'mole', 'grey', 'slothcat', 'slothcat', 'vael'], bldg: ['ark'] }, enemyStart: { bldg: ['hq', 'barracks', 'tent', 'depot', 'tower'], units: ['rifleman', 'rifleman', 'gunner', 'gunner', 'engineer', 'engineer', 'engineer'] },
      story: ['The quarry is full of gold, and the ark\'s hold is empty.', 'Upgrade to a Colony and build a Beast Works.', 'Destroy the human Command Post that guards the quarry.'] },
    { name: 'Steel and Fire', place: 'Old rail yard', goal: 'destroy', size: 76, enemyLvl: 2, enemy: 2, start: { res: { a: 500, b: 600, c: 300 }, units: ['mole', 'mole', 'mole', 'mole', 'mole', 'grey', 'grey', 'octopus', 'eel', 'vael'], bldg: ['ark', 'genelab'] }, enemyStart: { bldg: ['hq', 'barracks', 'tent', 'tent', 'motor', 'tower', 'tower'], units: ['bike', 'bike', 'jeep', 'rocket', 'rocket', 'gunner', 'rifleman', 'rifleman', 'engineer', 'engineer', 'engineer'] },
      story: ['The humans bring machines that roll on iron.', 'Storm eels stall their engines, and wheelhounds run down their trucks.', 'Wipe out the rail yard.'] },
    { name: 'The Long Shadow', place: 'Burned forest', goal: 'destroy', size: 84, enemyLvl: 3, enemy: 2, start: { res: { a: 600, b: 700, c: 400 }, units: ['mole', 'mole', 'mole', 'mole', 'mole', 'grey', 'grey', 'slothcat', 'octopus', 'jelly', 'nordic', 'vael'], bldg: ['ark', 'genelab', 'habitat', 'habitat'] }, enemyStart: { bldg: ['hq', 'barracks', 'motor', 'workshop', 'tent', 'tent', 'tower', 'tower', 'bunker'], units: ['tank', 'rocket', 'gunner', 'gunner', 'sniper', 'medic', 'rifleman', 'rifleman', 'engineer', 'engineer', 'engineer'] },
      story: ['The humans built a fortress in the burned forest.', 'Upgrade to a Dominion. Raise tortoises, and wake a giant.', 'Leave nothing standing.'] },
    { name: 'The Last Fort', place: 'Harlan Fort', goal: 'kill', target: 'hq', size: 96, enemyLvl: 3, enemy: 3, start: { res: { a: 700, b: 800, c: 500 }, units: ['mole', 'mole', 'mole', 'mole', 'mole', 'mole', 'grey', 'grey', 'slothcat', 'slothcat', 'octopus', 'chameleon', 'jelly', 'nordic', 'vael'], bldg: ['ark', 'genelab', 'habitat', 'habitat', 'smelter'] }, enemyStart: { bldg: ['hq', 'barracks', 'barracks', 'motor', 'workshop', 'tent', 'tent', 'tent', 'tower', 'tower', 'tower', 'bunker', 'bunker'], units: ['tank', 'tank', 'howitzer', 'rocket', 'rocket', 'gunner', 'gunner', 'sniper', 'medic', 'medic', 'jeep', 'engineer', 'engineer', 'engineer'] },
      story: ['Their lieutenant leads the last army on this world.', 'Its Command Post is the heart of the human resistance.', 'Break it, and every ounce of gold on Earth is yours.'] },
  ],
};
