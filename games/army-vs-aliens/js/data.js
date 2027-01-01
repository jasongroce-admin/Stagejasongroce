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
//   line: goes on through everything between the shooter and a little past the target   ramp: grows up to this much stronger on one target   burn: seconds it keeps burning
//   stun: seconds a machine stands still   vs: extra damage against one kind of unit
// sneak: hidden while it stands still. disguise: nobody shoots until it is this close (tiles).
// carry: how many troops it takes along (anyone who is not big). naval: moves on the river only. portal: can open a short portal.
// squad: how many come out for one order. The price is for the whole group.
// role: shown on the unit card, so nobody has to guess what a unit does.
export const UNITS = {
  // ---------- Army ----------
  engineer: { side: 'army', name: 'Engineer', role: 'Builds, cuts lumber, pumps fuel, repairs', cost: { a: 50 }, pop: 1, hp: 50, armor: 0, speed: 2.4, sight: 6, w: { dmg: 4, range: 4, cd: 1.3, kind: 'bullet' }, build: 14, worker: true, from: 'hq', key: 'E' },
  rifleman: { side: 'army', name: 'Rifleman', role: 'All-round infantry', cost: { a: 150, b: 25 }, pop: 1, hp: 70, armor: 1, speed: 2.4, sight: 7, w: { dmg: 9, range: 5.5, cd: 1.1, kind: 'bullet' }, build: 30, squad: 3, from: 'barracks', key: 'R' },
  gunner: { side: 'army', name: 'Machine Gunner', role: 'Shreds infantry and packs. Lies down to fire', cost: { a: 80, b: 20 }, pop: 1, hp: 95, armor: 1, speed: 2.0, sight: 7, w: { dmg: 7, range: 6, cd: 0.25, kind: 'bullet', vsBig: 0.5 }, build: 20, from: 'barracks', key: 'G' },
  rocket: { side: 'army', name: 'Rocket Trooper', role: 'Kills machines, tortoises, giants, Reptilian Guards and aircraft', cost: { a: 70, b: 30, c: 15 }, pop: 1, hp: 80, armor: 1, speed: 2.2, sight: 7, w: { dmg: 52, range: 6.5, cd: 2.8, kind: 'rocket', vsBig: 1.8, vsSmall: 0.4, vsAir: 1.2, vs: { reptile: 4, octopus: 1.6, tortoise: 1.5 } }, build: 22, from: 'barracks', key: 'T', lvl: 2 },
  sniper: { side: 'army', name: 'Sniper', role: 'Long range. Picks off medics and Nordics', cost: { a: 90, b: 20 }, pop: 1, hp: 55, armor: 0, speed: 2.3, sight: 10, w: { dmg: 40, range: 10, cd: 3.5, kind: 'bullet', vsBig: 0.6 }, build: 24, from: 'barracks', key: 'S', lvl: 2 },
  hunter: { side: 'army', name: 'Jungle Fighter', role: 'Works alone. Press Hunt and click some woods: stalks, strikes from cover and slips away. The Workshop adds a machine gun', hunter: true, limit: 3, cost: { a: 150, b: 40, c: 60 }, pop: 3, hp: 220, armor: 1, speed: 3.3, sight: 9, w: { dmg: 40, range: 0.95, cd: 0.8, kind: 'melee', vsBig: 0.4 }, w2: { dmg: 9, range: 6, cd: 0.17, kind: 'bullet', vsBig: 0.65 }, gunTech: 'belts', build: 34, from: 'barracks', key: 'J', lvl: 2 },
  medic: { side: 'army', name: 'Medic', role: 'Heals nearby infantry', cost: { a: 70, b: 10 }, pop: 1, hp: 60, armor: 0, speed: 2.5, sight: 7, heal: 6, build: 18, from: 'barracks', key: 'M', lvl: 2 },
  bike: { side: 'army', name: 'Motorcycle', role: 'Fastest on the ground. Raids workers and spots for the guns', cost: { a: 100, b: 15, c: 55 }, pop: 1, hp: 95, armor: 1, speed: 5.4, sight: 9, w: { dmg: 5, range: 5, cd: 0.35, kind: 'bullet', vsBig: 0.7 }, build: 32, squad: 3, from: 'motor', key: 'B', vehicle: true, big: true },
  jeep: { side: 'army', name: 'Patrol Truck', role: 'Fast armoured scout with a roof gun. Carries 3 troops', carry: 3, cost: { a: 40, b: 40, c: 40 }, pop: 2, hp: 190, armor: 2, speed: 4.6, sight: 9, w: { dmg: 7, range: 6, cd: 0.3, kind: 'bullet' }, build: 22, from: 'motor', key: 'J', vehicle: true, big: true },
  transport: { side: 'army', name: 'Transport Truck', role: 'Carries 8 troops under a canvas cover. No gun', cost: { a: 30, b: 60, c: 30 }, pop: 1, hp: 240, armor: 2, speed: 4.0, sight: 7, build: 20, from: 'motor', key: 'T', vehicle: true, big: true, carry: 8 },
  boat: { side: 'army', name: 'Landing Boat', role: 'Carries 8 troops along the river. Has a deck gun', cost: { a: 40, b: 90, c: 40 }, pop: 2, hp: 300, armor: 3, speed: 3.6, sight: 9, w: { dmg: 6, range: 6.5, cd: 0.3, kind: 'bullet' }, build: 26, from: 'boathouse', key: 'B', vehicle: true, big: true, naval: true, carry: 8 },
  tank: { side: 'army', name: 'Battle Tank', role: 'Heavy armour. Main battle unit', cost: { a: 60, b: 120, c: 120 }, pop: 3, hp: 520, armor: 6, speed: 2.1, sight: 8, w: { dmg: 55, range: 7, cd: 2.6, kind: 'shell', splash: 0.8 }, build: 40, from: 'motor', key: 'K', vehicle: true, big: true, lvl: 3 },
  howitzer: { side: 'army', name: 'Rocket Launcher', role: 'Fires rocket salvos at bases from far away. Weak up close', cost: { a: 60, b: 150, c: 100 }, pop: 3, hp: 220, armor: 2, speed: 1.8, sight: 7, w: { dmg: 70, range: 13, min: 3, cd: 5, kind: 'salvo', splash: 1.6, arc: true }, build: 45, from: 'motor', key: 'H', vehicle: true, big: true, lvl: 3 },
  flamer: { side: 'army', name: 'Flame Trooper', role: 'Burns crowds at short range and cooks troops inside bunkers. Weak against armour', cost: { a: 90, b: 20, c: 25 }, pop: 1, hp: 125, armor: 1, speed: 2.3, sight: 7, w: { dmg: 9, range: 3.6, cd: 0.3, kind: 'flame', splash: 0.7, vsBig: 0.45, vsBldg: 2.6, burn: 2.5 }, build: 24, from: 'barracks', key: 'F', lvl: 2 },
  railgun: { side: 'army', name: 'Rail Cannon', role: 'One shot goes through everything in a line. Made for tortoises and giants. Keep troops in front of it', cost: { a: 60, b: 140, c: 130 }, pop: 3, hp: 250, armor: 3, speed: 2.3, sight: 9, w: { dmg: 165, range: 11, cd: 4.6, kind: 'rail', line: true, vsSmall: 0.32, vsBldg: 0.6 }, build: 42, from: 'motor', key: 'R', vehicle: true, big: true, lvl: 3 },
  titan: { side: 'army', name: 'Titan Walker', role: 'Seven metres of steel on two legs. Twin cannons, and it treads on what gets close. Aircraft can hunt it', cost: { a: 200, b: 180, c: 220 }, pop: 6, hp: 1300, armor: 6, steady: true, speed: 1.7, sight: 9, w: { dmg: 58, range: 7.5, cd: 1.9, kind: 'shell', splash: 1 }, tread: { dmg: 26, r: 1.5, cd: 1.1 }, build: 65, from: 'motor', key: 'W', vehicle: true, big: true, lvl: 3 },
  stealth: { side: 'army', name: 'Stealth Jet', role: 'Flies over walls. Hidden until it fires', cost: { a: 60, b: 120, c: 200 }, pop: 3, hp: 240, armor: 2, speed: 6, sight: 10, w: { dmg: 40, range: 6, cd: 2.4, kind: 'rocket', splash: 0.8 }, build: 40, from: 'airstrip', key: 'J', air: true, big: true, lvl: 3 },
  gunship: { side: 'army', name: 'Attack Helicopter', role: 'Hovers over woods and rivers and fires rockets. Flak brings it down', cost: { a: 60, b: 80, c: 130 }, pop: 3, hp: 280, armor: 3, speed: 4.4, sight: 9, w: { dmg: 30, range: 6.5, cd: 1.2, kind: 'rocket', splash: 0.7, vsBig: 1.35, vsBldg: 0.6 }, build: 34, from: 'airstrip', key: 'H', air: true, big: true, lvl: 2 },
  recon: { side: 'army', name: 'Recon Drone', role: 'Unarmed scout. Send it to a spot or give it a route. It comes home to land', cost: { a: 30, c: 40 }, pop: 1, hp: 90, armor: 0, speed: 6.5, sight: 13, build: 18, from: 'airstrip', key: 'P', air: true, big: true, scout: true },
  officer: { side: 'army', name: 'Lieutenant', role: 'Your hero. Rally nearby troops (they fight harder)', cost: {}, pop: 0, hp: 260, armor: 2, speed: 2.6, sight: 9, w: { dmg: 14, range: 5.5, cd: 0.8, kind: 'bullet' }, hero: true },
  // ---------- Aliens ----------
  mole: { side: 'aliens', name: 'Gold Mole', role: 'Drills gold, cuts timber, carries feed and builds', cost: { a: 50 }, pop: 1, hp: 55, armor: 0, speed: 2.4, sight: 6, w: { dmg: 5, range: 1, cd: 1.2, kind: 'melee' }, build: 14, worker: true, from: 'ark', key: 'M' },
  grey: { side: 'aliens', name: 'Grey Trooper', role: 'All-round infantry with a pulse rifle', cost: { a: 150, b: 25 }, pop: 1, hp: 66, armor: 1, speed: 2.4, sight: 7, w: { dmg: 9, range: 5.5, cd: 1.1, kind: 'pulse' }, build: 30, squad: 3, from: 'genelab', key: 'G' },
  slothcat: { side: 'aliens', name: 'Rabid Sloth Cat', role: 'Cheap, fast and vicious. Send a pack', cost: { a: 160, b: 20 }, pop: 1, hp: 50, armor: 0, speed: 3.7, sight: 7, w: { dmg: 9, range: 1, cd: 0.75, kind: 'melee' }, build: 34, squad: 5, from: 'genelab', key: 'S' },
  toad: { side: 'aliens', name: 'Acid Toad', role: 'Sprays acid. Melts infantry, weak against armour', cost: { a: 80, b: 20 }, pop: 1, hp: 110, armor: 1, speed: 2.0, sight: 7, w: { dmg: 7, range: 5, cd: 0.4, kind: 'acid', vsBig: 0.5 }, build: 20, from: 'genelab', key: 'T' },
  reptile: { side: 'aliens', name: 'Reptilian Guard', role: 'Shield and glaive. Goes in front and soaks up fire', cost: { a: 90, b: 30, c: 10 }, pop: 2, hp: 210, armor: 3, speed: 2.3, sight: 7, w: { dmg: 22, range: 1.3, cd: 1.2, kind: 'melee' }, build: 22, from: 'genelab', key: 'R', lvl: 2 },
  eel: { side: 'aliens', name: 'Storm Eel', role: 'Lightning jumps between vehicles, stalls their engines and strikes aircraft', cost: { a: 70, b: 20, c: 25 }, pop: 1, hp: 75, armor: 0, speed: 2.4, sight: 7, w: { dmg: 40, range: 6, cd: 3, kind: 'zap', chain: 1, stun: 0.6, vsBig: 1.55, vsSmall: 0.4, vsAir: 1.2 }, build: 22, from: 'genelab', key: 'E', lvl: 2 },
  chameleon: { side: 'aliens', name: 'Chameleon', role: 'Sniper. Vanishes when it stands still, until it fires', cost: { a: 90, b: 20 }, pop: 1, hp: 55, armor: 0, speed: 2.5, sight: 10, w: { dmg: 38, range: 9.5, cd: 3.5, kind: 'beam', vsBig: 0.6 }, build: 24, from: 'genelab', key: 'C', lvl: 2, sneak: true },
  strangler: { side: 'aliens', name: 'Strangler', role: 'Works alone. Press Hunt and click some woods: a python that winds round its victim, even a truck, and holds it still. The lab adds a gun collar', hunter: true, limit: 3, cost: { a: 150, b: 40, c: 60 }, pop: 3, hp: 320, armor: 3, speed: 3.4, sight: 9, w: { dmg: 36, range: 0.95, cd: 0.8, kind: 'melee', grip: 1.1, vsBig: 0.8 }, w2: { dmg: 17, range: 6, cd: 0.32, kind: 'pulse', vsBig: 0.65 }, gunTech: 'collar', build: 34, from: 'genelab', key: 'P', lvl: 2 },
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
  newt: { side: 'aliens', name: 'Ember Newt', role: 'Spits burning oil at short range and cooks troops inside bunkers. Weak against armour', cost: { a: 90, b: 20, c: 25 }, pop: 1, hp: 125, armor: 1, speed: 2.3, sight: 7, w: { dmg: 9, range: 3.6, cd: 0.3, kind: 'flame', splash: 0.7, vsBig: 0.45, vsBldg: 2.6, burn: 2.5 }, build: 24, from: 'genelab', key: 'F', lvl: 2 },
  shrimp: { side: 'aliens', name: 'Pistol Shrimp', role: 'Snaps its claw and the shock goes through everything in a line. Made for tanks. Keep troops in front of it', cost: { a: 80, b: 130, c: 120 }, pop: 3, hp: 260, armor: 3, speed: 2.25, sight: 9, w: { dmg: 165, range: 11, cd: 4.6, kind: 'snap', line: true, vsSmall: 0.32, vsBldg: 0.6 }, build: 42, from: 'works', key: 'P', big: true, lvl: 3 },
  mammoth: { side: 'aliens', name: 'War Mammoth', role: 'Brought back from the ice with a cannon on each side. It treads on what gets close. Aircraft can hunt it', cost: { a: 240, b: 140, c: 220 }, pop: 6, hp: 1320, armor: 5, speed: 1.75, sight: 9, w: { dmg: 58, range: 7.5, cd: 1.9, kind: 'shell', splash: 1 }, tread: { dmg: 26, r: 1.5, cd: 1.1 }, build: 65, from: 'works', key: 'M', big: true, lvl: 3 },
  bat: { side: 'aliens', name: 'Screech Bat', role: 'Flies over walls. Its scream hits a whole squad', cost: { a: 80, b: 100, c: 200 }, pop: 3, hp: 240, armor: 2, speed: 5.8, sight: 10, w: { dmg: 36, range: 5.5, cd: 2.3, kind: 'sonic', splash: 1.1 }, build: 40, from: 'aviary', key: 'B', air: true, big: true, lvl: 3 },
  lancebill: { side: 'aliens', name: 'Lancebill', role: 'Giant hummingbird. Hovers and stabs with a beam of light. Flak brings it down', cost: { a: 80, b: 60, c: 130 }, pop: 3, hp: 270, armor: 3, speed: 5, sight: 9, w: { dmg: 32, range: 6.5, cd: 1, kind: 'beam', vsBig: 1.4, vsBldg: 0.6 }, build: 34, from: 'aviary', key: 'L', air: true, big: true, lvl: 2 },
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
  barracks: { side: 'army', name: 'Barracks', role: 'Trains infantry', size: 3, hp: 700, armor: 2, cost: { b: 160 }, build: 40, trains: ['rifleman', 'gunner', 'rocket', 'sniper', 'medic', 'hunter', 'flamer'], sight: 5, key: 'B' },
  motor: { side: 'army', name: 'Motor Pool', role: 'Builds motorcycles, trucks, troop transports, tanks and rocket launchers', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 60 }, build: 50, trains: ['bike', 'jeep', 'transport', 'tank', 'howitzer', 'railgun', 'titan'], sight: 5, key: 'M', lvl: 2 },
  workshop: { side: 'army', name: 'Workshop', role: 'Researches better weapons and armour', size: 3, hp: 550, armor: 2, cost: { b: 150, c: 40 }, build: 40, research: ['rifles', 'helmets', 'treads', 'plating', 'aprounds', 'belts', 'nightsight', 'reactive', 'plasma'], sight: 5, key: 'W' },
  tower: { side: 'army', name: 'Watchtower', role: 'Sees far and shoots. Put a rifleman in to double its fire', size: 2, hp: 400, armor: 3, cost: { b: 90 }, build: 25, sight: 11, w: { dmg: 10, range: 7, cd: 1, kind: 'bullet' }, garrison: 2, key: 'O' },
  flak: { side: 'army', name: 'Flak Gun', role: 'Shoots down aircraft from far away. Its radar finds hidden ones. Cannot fire at the ground', size: 2, hp: 450, armor: 3, cost: { b: 100, c: 40 }, build: 24, sight: 10, w: { dmg: 19, range: 10, cd: 0.45, kind: 'flak', air: true }, detect: true, key: 'G', lvl: 2 },
  bunker: { side: 'army', name: 'Bunker', role: 'Concrete cover for 4 soldiers. They fire from inside', size: 2, hp: 1100, armor: 7, cost: { b: 120, c: 30 }, build: 35, sight: 7, garrison: 4, key: 'U', lvl: 2 },
  mortar: { side: 'army', name: 'Mortar Pit', role: 'Lobs shells over walls and woods at anything on the ground your side can see. Helpless up close', size: 2, hp: 420, armor: 3, cost: { b: 120, c: 30 }, build: 28, sight: 7, w: { dmg: 46, range: 12, min: 3.5, cd: 4.2, kind: 'shell', arc: true, splash: 1.4 }, turns: true, key: 'P', lvl: 2 },
  laser: { side: 'army', name: 'Laser Turret', role: 'Its beam grows hotter the longer it stays on one target. Reaches aircraft. Crowds wear it out', size: 2, hp: 480, armor: 3, cost: { b: 130, c: 90 }, build: 34, sight: 10, w: { dmg: 10, range: 8, cd: 0.4, kind: 'laser', ramp: 2.5 }, turns: true, key: 'I', lvl: 3 },
  shield: { side: 'army', name: 'Shield Generator', role: 'A dome that stops shots from outside until it runs dry. It fills up again. Walk inside to get past it', size: 2, hp: 500, armor: 2, cost: { b: 160, c: 160 }, build: 45, sight: 6, field: { r: 5.5, hp: 700, regen: 28, wait: 7 }, key: 'S', lvl: 3 },
  airstrip: { side: 'army', name: 'Airfield', role: 'Builds recon drones, helicopters and jets. Two at a time can land here to be repaired', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 80 }, build: 50, trains: ['recon', 'gunship', 'stealth'], sight: 6, key: 'A', lvl: 2 },
  boathouse: { side: 'army', name: 'Boathouse', role: 'Builds landing boats. Must stand beside the river', size: 3, hp: 500, armor: 2, cost: { b: 140, c: 20 }, build: 32, trains: ['boat'], sight: 6, key: 'E', lvl: 2, shore: true },
  launch: { side: 'army', name: 'Launch Site', role: 'A reusable rocket. Research Orbital Strike here', size: 3, hp: 700, armor: 3, cost: { b: 300, c: 300 }, build: 70, research: ['orbital'], sight: 6, key: 'R', lvl: 3 },
  sandbags: { side: 'army', name: 'Sandbag Wall', role: 'Blocks the path', size: 1, hp: 260, armor: 4, cost: { b: 15 }, build: 6, wall: true, sight: 1, key: 'L' },
  // ---------- places in the valley that either side can take ----------
  station: { side: 'n', name: 'Fuel Station', role: 'Whoever holds it gets a steady trickle of fuel or gold. Stand troops beside it to take it', size: 3, hp: 900, armor: 2, cost: {}, build: 1, sight: 6, site: true, pays: 0.9 },
  clinic: { side: 'n', name: 'Valley Clinic', role: 'Heals the troops of whoever holds it. Stand troops beside it to take it', size: 3, hp: 900, armor: 2, cost: {}, build: 1, sight: 6, site: true, cures: 5, aid: 5 },
  radio: { side: 'n', name: 'Radio Mast', role: 'Lets whoever holds it see far across the valley. Stand troops beside it to take it', size: 2, hp: 800, armor: 2, cost: {}, build: 1, sight: 19, site: true },
  // ---------- Aliens ----------
  ark: { side: 'aliens', name: 'Landing Ark', role: 'Makes gold moles. Takes every resource. Upgrade it to unlock more', size: 4, hp: 1600, armor: 4, cost: { b: 400 }, build: 90, drop: ['a', 'b', 'c'], pop: 12, trains: ['mole'], sight: 9, key: 'C', hall: true },
  habitat: { side: 'aliens', name: 'Habitat', role: 'Room for 10 more troops', size: 2, hp: 300, armor: 1, cost: { b: 60 }, build: 18, pop: 10, sight: 4, key: 'H' },
  vats: { side: 'aliens', name: 'Feed Vats', role: 'Grow feed. Moles carry it to the Ark or a Smelter', size: 3, hp: 320, armor: 1, cost: { b: 80 }, build: 22, farm: true, sight: 4, key: 'F' },
  smelter: { side: 'aliens', name: 'Smelter', role: 'Drop point for gold, timber and feed. Build it near gold or trees', size: 3, hp: 450, armor: 2, cost: { b: 100 }, build: 30, drop: ['a', 'b', 'c'], sight: 5, key: 'S' },
  genelab: { side: 'aliens', name: 'Gene Lab', role: 'Raises troops and small creatures', size: 3, hp: 700, armor: 2, cost: { b: 160 }, build: 40, trains: ['grey', 'slothcat', 'toad', 'reptile', 'eel', 'chameleon', 'jelly', 'nordic', 'strangler', 'newt'], sight: 5, key: 'G' },
  works: { side: 'aliens', name: 'Beast Works', role: 'Fits big animals with wheels, girders and cannons', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 60 }, build: 50, trains: ['hound', 'skiff', 'armadillo', 'cow', 'octopus', 'tortoise', 'quillback', 'giant', 'shrimp', 'mammoth'], sight: 5, key: 'W', lvl: 2 },
  splicer: { side: 'aliens', name: 'Splicing Lab', role: 'Improves the creatures and their machines', size: 3, hp: 550, armor: 2, cost: { b: 150, c: 40 }, build: 40, research: ['claws', 'hides', 'muscle', 'plates', 'venom', 'collar', 'owleyes', 'molt', 'starvenom'], sight: 5, key: 'P' },
  mast: { side: 'aliens', name: 'Storm Mast', role: 'Sees far and throws lightning. Troops inside add their fire', size: 2, hp: 400, armor: 3, cost: { b: 90 }, build: 25, sight: 11, w: { dmg: 10, range: 7, cd: 1, kind: 'zap' }, garrison: 2, key: 'M' },
  archer: { side: 'aliens', name: 'Archerfish', role: 'Spits aircraft out of the sky from far away and senses hidden ones. Cannot fire at the ground', size: 2, hp: 450, armor: 3, cost: { b: 100, c: 40 }, build: 24, sight: 10, w: { dmg: 39, range: 10, cd: 1, kind: 'acid', splash: 0.9, air: true }, detect: true, key: 'K', lvl: 2 },
  burrow: { side: 'aliens', name: 'Burrow', role: 'Armoured dome for 4 troops. They fire from inside', size: 2, hp: 1100, armor: 7, cost: { b: 120, c: 30 }, build: 35, sight: 7, garrison: 4, key: 'U', lvl: 2 },
  barnacle: { side: 'aliens', name: 'Barnacle Mortar', role: 'Lobs acid over walls and woods at anything on the ground your side can see. Helpless up close', size: 2, hp: 420, armor: 3, cost: { b: 120, c: 30 }, build: 28, sight: 7, w: { dmg: 46, range: 12, min: 3.5, cd: 4.2, kind: 'acid', arc: true, splash: 1.4 }, key: 'B', lvl: 2 },
  prism: { side: 'aliens', name: 'Prism Coral', role: 'Its light grows hotter the longer it stays on one target. Reaches aircraft. Crowds wear it out', size: 2, hp: 480, armor: 3, cost: { b: 130, c: 90 }, build: 34, sight: 10, w: { dmg: 10, range: 8, cd: 0.4, kind: 'laser', ramp: 2.5 }, key: 'I', lvl: 3 },
  nautilus: { side: 'aliens', name: 'Nautilus Dome', role: 'A dome that stops shots from outside until it runs dry. It fills up again. Walk inside to get past it', size: 2, hp: 500, armor: 2, cost: { b: 160, c: 160 }, build: 45, sight: 6, field: { r: 5.5, hp: 700, regen: 28, wait: 7 }, key: 'N', lvl: 3 },
  aviary: { side: 'aliens', name: 'Aviary', role: 'Raises spy owls, lancebills and bats. Four at a time can roost here and heal', size: 4, hp: 800, armor: 3, cost: { b: 200, c: 80 }, build: 50, trains: ['owl', 'lancebill', 'bat'], sight: 6, key: 'A', lvl: 2 },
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
// Ranks: what a unit earns by fighting and staying alive. need: how much it must bring down for each rank, counted in its own size.
// Each rank adds to damage and health. At the top rank it also patches itself up between fights.
export const RANKS = { need: [2, 5, 10], dmg: 0.12, hp: 0.12, army: ['Corporal', 'Sergeant', 'Master Sergeant'], aliens: ['Blooded', 'Alpha', 'Ancient'], officer: ['Decorated', 'Twice decorated', 'Medal of Honor'], vael: ['Feared', 'Dreaded', 'Legend'] };
export const rankName = u => u.rank ? (RANKS[u.type] || RANKS[u.d.side])[u.rank - 1] : '';
// Which weapons can reach something in the air. Claws, tank shells, falling shots and exploding cows can't. Flak reaches nothing else.
export const reaches = (w, e) => { const up = e.air && !e.landed; return w.air ? !!up : !up || !(w.kind === 'melee' || w.kind === 'shell' || w.arc || w.boom); };
// Mines: seconds to dig one in and before it is live, how close workers and scouts must come to notice one, and how many a side may have.
export const MINE = { cost: { b: 10, c: 15 }, dig: 1.6, arm: 1.5, notice: 3.6, max: 24, w: { kind: 'shell', dmg: 150, r: 1.5, vsBig: 1.5 }, name: { army: 'Land Mine', aliens: 'Puffer Mine' } };
// Wrecks: the share of a machine's price a worker gets back, the seconds it takes, and how long the wreck lies there.
export const SALVAGE = { share: 0.35, time: 3, lie: 110 };
// Captures: seconds for troops to take an empty place, seconds for a worker to take an enemy building, and how weak that building must be.
export const CAPTURE = { site: 9, reach: 2.2, time: 8, weak: 0.5 };
export const SITES = ['station', 'radio', 'clinic'];
export const REFUND = 1 / 3; // share of the price that comes back when a building is recycled

export const BUILD_MENU = {
  army: ['hq', 'tent', 'farm', 'depot', 'barracks', 'motor', 'workshop', 'tower', 'flak', 'bunker', 'mortar', 'laser', 'shield', 'airstrip', 'boathouse', 'launch', 'sandbags'],
  aliens: ['ark', 'habitat', 'vats', 'smelter', 'genelab', 'works', 'splicer', 'mast', 'archer', 'burrow', 'barnacle', 'prism', 'nautilus', 'aviary', 'tidepool', 'caller', 'fence'],
};

// The campaign holds a few things back at first, the same for both sides: the battle where each one opens. Everything else is open from battle 1, and survival holds nothing back.
export const OPENS = {
  gunship: 2, hunter: 2, tank: 2, belts: 2, lvl3_army: 2, howitzer: 3, stealth: 3, launch: 3, orbital: 3,
  lancebill: 2, strangler: 2, tortoise: 2, collar: 2, lvl3_aliens: 2, quillback: 3, bat: 3, giant: 3, nordic: 3, caller: 3, meteor: 3,
  // new weapons every third battle from here on, one for each side
  flamer: 7, mortar: 7, nightsight: 7, newt: 7, barnacle: 7, owleyes: 7,
  railgun: 10, laser: 10, reactive: 10, shrimp: 10, prism: 10, molt: 10,
  titan: 13, shield: 13, plasma: 13, mammoth: 13, nautilus: 13, starvenom: 13,
};
// Still being built: nobody gets these yet, in survival either.
export const SOON = new Set();
// What the player switched off for a random map, see js/wild.js. Empty in every other battle.
export const OFF = new Set();
/** Is this unit, building or research held back in this battle? Battles count from 1. */
export const held = (key, battle) => SOON.has(key) || OFF.has(key) || !!battle && OPENS[key] > battle;
/** The newer weapons stay off the menus until the battle where they open. */
export const unseen = (key, battle) => OFF.has(key) || OPENS[key] > 6 && held(key, battle);

// Main building upgrades and research. Hall upgrades are researched at the hall.
export const TECH = {
  lvl2_army: { side: 'army', name: 'Upgrade to Field Base', desc: 'Unlocks the Motor Pool, Airfield, Flak Guns, Boathouse, Bunkers, Rocket Troopers, Snipers and Medics', cost: { a: 200, b: 300, c: 100 }, time: 60, at: 'hq', level: 2 },
  lvl3_army: { side: 'army', name: 'Upgrade to Fortress', desc: 'Unlocks Battle Tanks, Rocket Launchers, Stealth Jets and the Launch Site', cost: { a: 300, b: 400, c: 250 }, time: 80, at: 'hq', level: 3, need: ['workshop'] },
  rifles: { side: 'army', name: 'Better Rifles', desc: 'Infantry do 25% more damage', cost: { a: 100, b: 100 }, time: 40, at: 'workshop' },
  helmets: { side: 'army', name: 'Steel Helmets', desc: 'Infantry get +2 armour', cost: { a: 100, b: 120 }, time: 40, at: 'workshop' },
  treads: { side: 'army', name: 'Wide Treads', desc: 'Vehicles move 20% faster', cost: { b: 120, c: 100 }, time: 40, at: 'workshop', lvl: 2 },
  plating: { side: 'army', name: 'Armour Plating', desc: 'Vehicles and buildings get +3 armour', cost: { b: 200, c: 150 }, time: 50, at: 'workshop', lvl: 3 },
  belts: { side: 'army', name: 'Jungle Machine Guns', desc: 'Jungle Fighters carry a belt-fed machine gun as well as the knife', cost: { b: 120, c: 140 }, time: 45, at: 'workshop', lvl: 2 },
  aprounds: { side: 'army', name: 'AP Rounds', desc: 'Rockets and tank shells do 30% more damage', cost: { b: 150, c: 200 }, time: 50, at: 'workshop', lvl: 3 },
  orbital: { side: 'army', name: 'Orbital Strike', desc: 'A rocket puts a strike satellite in orbit. Call down a blast anywhere you can see, every 90 seconds', cost: { a: 200, b: 300, c: 400 }, time: 60, at: 'launch', lvl: 3, power: 'orbital' },
  nightsight: { side: 'army', name: 'Night Sights', desc: 'Troops on foot see 2 tiles farther, by night as well as by day, and shoot half a tile farther', cost: { a: 120, b: 100, c: 60 }, time: 40, at: 'workshop', lvl: 2 },
  reactive: { side: 'army', name: 'Reactive Armour', desc: 'Vehicles and buildings take 25% less damage from cannons, rockets, lightning and shock', cost: { b: 200, c: 220 }, time: 50, at: 'workshop', lvl: 3 },
  plasma: { side: 'army', name: 'Plasma Rounds', desc: 'Troops on foot and towers do 20% more damage and burn through 2 points of armour', cost: { a: 200, b: 200, c: 250 }, time: 55, at: 'workshop', lvl: 3 },
  lvl2_aliens: { side: 'aliens', name: 'Upgrade to Colony', desc: 'Unlocks the Beast Works, Aviary, Archerfish, Tide Pool, Burrows, Reptilian Guards, Storm Eels, Chameleons and Medusa Medics', cost: { a: 200, b: 300, c: 100 }, time: 60, at: 'ark', level: 2 },
  lvl3_aliens: { side: 'aliens', name: 'Upgrade to Dominion', desc: 'Unlocks Siege Tortoises, Quillbacks, Giants, Nordics with portals, Screech Bats and the Star Caller', cost: { a: 300, b: 400, c: 250 }, time: 80, at: 'ark', level: 3, need: ['splicer'] },
  claws: { side: 'aliens', name: 'Sharper Weapons', desc: 'Troops and small creatures do 25% more damage', cost: { a: 100, b: 100 }, time: 40, at: 'splicer' },
  hides: { side: 'aliens', name: 'Thicker Hides', desc: 'Troops and small creatures get +2 armour', cost: { a: 100, b: 120 }, time: 40, at: 'splicer' },
  muscle: { side: 'aliens', name: 'Grown Muscle', desc: 'Big creatures move 20% faster', cost: { b: 120, c: 100 }, time: 40, at: 'splicer', lvl: 2 },
  plates: { side: 'aliens', name: 'Bolted Plates', desc: 'Big creatures and buildings get +3 armour', cost: { b: 200, c: 150 }, time: 50, at: 'splicer', lvl: 3 },
  collar: { side: 'aliens', name: 'Gun Collar', desc: 'Stranglers wear a collar with two pulse guns', cost: { b: 120, c: 140 }, time: 45, at: 'splicer', lvl: 2 },
  venom: { side: 'aliens', name: 'Overcharge', desc: 'Acid, lightning, cannons and quills do 30% more damage', cost: { b: 150, c: 200 }, time: 50, at: 'splicer', lvl: 3 },
  meteor: { side: 'aliens', name: 'Starfall', desc: 'The ship in orbit drops a burning rock anywhere you can see, every 90 seconds', cost: { a: 200, b: 300, c: 400 }, time: 60, at: 'caller', lvl: 3, power: 'meteor' },
  owleyes: { side: 'aliens', name: 'Owl Eyes', desc: 'Troops on foot see 2 tiles farther, by night as well as by day, and shoot half a tile farther', cost: { a: 120, b: 100, c: 60 }, time: 40, at: 'splicer', lvl: 2 },
  molt: { side: 'aliens', name: 'Molting Shells', desc: 'Big creatures and buildings take 25% less damage from cannons, rockets and rail shots', cost: { b: 200, c: 220 }, time: 50, at: 'splicer', lvl: 3 },
  starvenom: { side: 'aliens', name: 'Star Venom', desc: 'Troops on foot and towers do 20% more damage and burn through 2 points of armour', cost: { a: 200, b: 200, c: 250 }, time: 55, at: 'splicer', lvl: 3 },
};
