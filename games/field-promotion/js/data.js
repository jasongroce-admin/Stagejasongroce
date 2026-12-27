// Field Promotion: nations, units, buildings, technology and historical battles.

export const RANKS = {
  default: ['Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier General', 'Major General'],
  germany: ['Leutnant', 'Oberleutnant', 'Hauptmann', 'Major', 'Oberstleutnant', 'Oberst', 'Generalmajor', 'Generalleutnant'],
  ussr: ['Leytenant', 'Starshiy Leytenant', 'Kapitan', 'Mayor', 'Podpolkovnik', 'Polkovnik', 'General-Mayor', 'General-Leytenant'],
  japan: ['Shōi', 'Chūi', 'Taii', 'Shōsa', 'Chūsa', 'Taisa', 'Shōshō', 'Chūjō'],
  italy: ['Sottotenente', 'Tenente', 'Capitano', 'Maggiore', 'Tenente Colonnello', 'Colonnello', 'Generale di Brigata', 'Generale di Divisione'],
  france: ['Sous-lieutenant', 'Lieutenant', 'Capitaine', 'Commandant', 'Lieutenant-colonel', 'Colonel', 'Général de brigade', 'Général de division'],
  poland: ['Podporucznik', 'Porucznik', 'Kapitan', 'Major', 'Podpułkownik', 'Pułkownik', 'Generał brygady', 'Generał dywizji'],
  hungary: ['Hadnagy', 'Főhadnagy', 'Százados', 'Őrnagy', 'Alezredes', 'Ezredes', 'Tábornok', 'Altábornagy'],
};

// Tank shapes used by the model builder. Sizes are metres, close to the real vehicles.
export const TANKS = {
  sherman:  { L: 5.9, W: 2.6, H: 1.75, glacis: 0.75, sponson: true, turret: 'cast', tr: 1.05, th: 0.85, tz: 0.15, gun: 2.6, gr: 0.075, wheels: 'vvss', n: 6, wr: 0.32, hatch: 2, mg50: true },
  pershing: { L: 6.3, W: 3.5, H: 1.6, glacis: 0.6, turret: 'cast', tr: 1.25, th: 0.8, tz: 0.1, gun: 4.2, gr: 0.09, muzzle: true, wheels: 'torsion', n: 6, wr: 0.36, hatch: 2, mg50: true },
  cromwell: { L: 6.35, W: 2.9, H: 1.5, glacis: 0.15, turret: 'box', tr: 1.1, th: 0.8, tz: 0.2, gun: 2.7, gr: 0.075, wheels: 'christie', n: 5, wr: 0.42, hatch: 2 },
  churchill:{ L: 7.4, W: 3.25, H: 1.7, glacis: 0.1, turret: 'box', tr: 1.15, th: 0.85, tz: 0.6, gun: 2.5, gr: 0.075, wheels: 'small', n: 11, wr: 0.2, hatch: 1, fullTrack: true },
  t34:      { L: 6.0, W: 3.0, H: 1.45, glacis: 1.05, slopedSides: true, turret: 'hex', tr: 1.1, th: 0.75, tz: 0.55, gun: 3.0, gr: 0.08, wheels: 'christie', n: 5, wr: 0.42, hatch: 1 },
  is2:      { L: 6.8, W: 3.1, H: 1.55, glacis: 0.9, slopedSides: true, turret: 'cast', tr: 1.25, th: 0.85, tz: 0.4, gun: 4.6, gr: 0.1, muzzle: true, wheels: 'small', n: 6, wr: 0.32, hatch: 2 },
  panzer4:  { L: 5.9, W: 2.9, H: 1.45, glacis: 0.2, turret: 'box', tr: 1.05, th: 0.75, tz: 0.1, gun: 3.1, gr: 0.07, muzzle: true, wheels: 'bogie', n: 8, wr: 0.24, hatch: 2, skirts: true, cupola: true },
  tiger:    { L: 6.3, W: 3.55, H: 1.65, glacis: 0.2, turret: 'tiger', tr: 1.35, th: 0.85, tz: 0.15, gun: 4.7, gr: 0.09, muzzle: true, wheels: 'interleaved', n: 8, wr: 0.4, hatch: 2, cupola: true },
  m13:      { L: 4.9, W: 2.2, H: 1.25, glacis: 0.3, turret: 'box', tr: 0.85, th: 0.6, tz: 0.35, gun: 1.6, gr: 0.05, wheels: 'small', n: 8, wr: 0.18, hatch: 1, rivets: true },
  p40:      { L: 5.8, W: 2.8, H: 1.4, glacis: 0.6, turret: 'hex', tr: 1.0, th: 0.65, tz: 0.4, gun: 2.6, gr: 0.07, muzzle: true, wheels: 'small', n: 8, wr: 0.22, hatch: 1 },
  chiha:    { L: 5.5, W: 2.3, H: 1.25, glacis: 0.35, turret: 'chiha', tr: 0.8, th: 0.6, tz: 0.6, gun: 1.3, gr: 0.06, wheels: 'small', n: 6, wr: 0.25, hatch: 1, rivets: true, rail: true },
  chinu:    { L: 5.7, W: 2.3, H: 1.35, glacis: 0.4, turret: 'box', tr: 0.95, th: 0.7, tz: 0.35, gun: 2.9, gr: 0.07, wheels: 'small', n: 6, wr: 0.26, hatch: 1 },
  somua:    { L: 5.4, W: 2.1, H: 1.45, glacis: 0.3, turret: 'cast', tr: 0.85, th: 0.75, tz: 0.4, gun: 1.6, gr: 0.05, wheels: 'small', n: 9, wr: 0.2, hatch: 1, cupola: true, skirts: true },
  b1:       { L: 6.4, W: 2.5, H: 1.85, glacis: 0.1, turret: 'cast', tr: 0.85, th: 0.75, tz: 0.6, gun: 1.6, gr: 0.05, wheels: 'small', n: 12, wr: 0.18, hatch: 1, fullTrack: true, hullGun: true, skirts: true },
  tp7:      { L: 4.6, W: 2.4, H: 1.25, glacis: 0.3, turret: 'box', tr: 0.85, th: 0.6, tz: 0.4, gun: 1.5, gr: 0.05, wheels: 'bogie', n: 8, wr: 0.18, hatch: 1, rivets: true },
  t26:      { L: 4.6, W: 2.4, H: 1.2, glacis: 0.3, turret: 'cast', tr: 0.8, th: 0.6, tz: 0.4, gun: 1.6, gr: 0.05, wheels: 'bogie', n: 8, wr: 0.18, hatch: 1, rail: true },
  turan:    { L: 5.5, W: 2.4, H: 1.4, glacis: 0.3, turret: 'box', tr: 0.95, th: 0.75, tz: 0.4, gun: 2.1, gr: 0.06, wheels: 'bogie', n: 8, wr: 0.22, hatch: 1, rivets: true, skirts: true },
  zrinyi:   { L: 5.9, W: 2.9, H: 1.9, glacis: 0.45, turret: 'none', gun: 1.6, gr: 0.1, wheels: 'bogie', n: 8, wr: 0.22, casemate: true, skirts: true },
};

// Nation tables. Unit roles are shared; names, shapes and colours change per nation.
export const NATIONS = {
  us: { name: 'United States', side: 'allies', flag: ['#b22234', '#ffffff', '#3c3b6e'], uni: 0x6b6544, veh: 0x4b5320, helmet: 'm1', emblem: 'star', plane: { spec: 'mustang', col: 0x9aa0a4, emblem: 'starbar' }, officer: 'Lt. John Hale',
    names: { worker: 'Combat Engineer', rifle: 'Rifleman (M1 Garand)', mg: 'Gunner (BAR)', at: 'Bazooka Team', jeep: 'Willys Jeep', ht: 'M3 Half-track', tank: 'M4 Sherman', heavy: 'M26 Pershing', arty: 'M2A1 105mm Howitzer', fighter: 'P-51 Mustang', sniper: 'Sniper (M1903A4)', flamer: 'Flamethrower (M2)', officer: 'Officer' },
    tank: 'sherman', heavy: 'pershing', jeep: 'jeep', ht: 'halftrack' },
  uk: { name: 'United Kingdom', side: 'allies', flag: ['#012169', '#ffffff', '#c8102e'], uni: 0x7a6a46, veh: 0x535a3a, desertVeh: 0xc2a878, helmet: 'brodie', emblem: 'flash', plane: { spec: 'spitfire', col: 0x6f7a5a, emblem: 'roundel' }, officer: 'Lt. Thomas Ashby',
    names: { worker: 'Royal Engineer', rifle: 'Rifleman (Lee-Enfield)', mg: 'Gunner (Bren)', at: 'PIAT Team', jeep: 'Daimler Dingo', ht: 'Universal Carrier', tank: 'Cromwell', heavy: 'Churchill', arty: 'QF 25-pounder', fighter: 'Supermarine Spitfire', sniper: 'Sniper (No. 4 T)', flamer: 'Flamethrower (Lifebuoy)', officer: 'Officer' },
    tank: 'cromwell', heavy: 'churchill', jeep: 'scoutcar', ht: 'carrier' },
  ussr: { name: 'Soviet Union', side: 'allies', flag: ['#cc0000', '#ffd700', '#cc0000'], uni: 0x6c6a46, veh: 0x4a5a2f, helmet: 'ssh', emblem: 'redstar', plane: { spec: 'yak', col: 0x5d6a4a, emblem: 'redstar' }, officer: 'Lt. Mikhail Orlov',
    names: { worker: 'Sapper', rifle: 'Rifleman (Mosin-Nagant)', mg: 'Gunner (DP-28)', at: 'AT Rifle Team (PTRD)', jeep: 'GAZ-67', ht: 'BA-64 Armoured Car', tank: 'T-34', heavy: 'IS-2', arty: 'ZiS-3 76mm Gun', fighter: 'Yak-3', sniper: 'Sniper (Mosin PU)', flamer: 'Flamethrower (ROKS-3)', officer: 'Officer' },
    tank: 't34', heavy: 'is2', jeep: 'jeep', ht: 'armoredcar' },
  france: { name: 'France', side: 'allies', flag: ['#0055a4', '#ffffff', '#ef4135'], uni: 0x6f6545, veh: 0x5a5f3a, helmet: 'adrian', emblem: 'tricolor', plane: { spec: 'dewoitine', col: 0x6a6f5a, emblem: 'tricolor' }, officer: 'Lt. Henri Marchand',
    names: { worker: 'Sapeur', rifle: 'Fusilier (MAS-36)', mg: 'Gunner (FM 24/29)', at: 'AT Team', jeep: 'Panhard 178', ht: 'Lorraine 37L Carrier', tank: 'Somua S35', heavy: 'Char B1 bis', arty: 'Canon de 75', fighter: 'Dewoitine D.520', sniper: 'Sniper (MAS-36)', flamer: 'Flamethrower', officer: 'Officer' },
    tank: 'somua', heavy: 'b1', jeep: 'armoredcar', ht: 'carrier' },
  poland: { name: 'Poland', side: 'allies', flag: ['#ffffff', '#dc143c', '#ffffff'], uni: 0x6b6a4c, veh: 0x585d3a, helmet: 'stahl', emblem: 'checker', plane: { spec: 'gull', col: 0x6a704f, emblem: 'checker' }, officer: 'Lt. Jan Wolski',
    names: { worker: 'Saper', rifle: 'Strzelec (wz.29 Mauser)', mg: 'Gunner (wz.28)', at: 'AT Rifle (wz.35)', jeep: 'Polski Fiat 508', ht: 'TKS Tankette', tank: '7TP', heavy: 'M4 Sherman (1st Armoured)', arty: 'wz.97 75mm', fighter: 'PZL P.11', sniper: 'Sniper (wz.29)', flamer: 'Flamethrower', officer: 'Officer' },
    tank: 'tp7', heavy: 'sherman', jeep: 'jeep', ht: 'carrier' },
  china: { name: 'Republic of China', side: 'allies', flag: ['#fe0000', '#000095', '#ffffff'], uni: 0x5e6a6a, veh: 0x4b5320, helmet: 'stahl', emblem: 'kmt', plane: { spec: 'i16', col: 0x6c7468, emblem: 'kmt' }, officer: 'Lt. Wei Zhang',
    names: { worker: 'Engineer', rifle: 'Rifleman (Chiang Kai-shek rifle)', mg: 'Gunner (ZB vz.26)', at: 'AT Team (Boys rifle)', jeep: 'Willys Jeep', ht: 'Armoured Car', tank: 'T-26', heavy: 'M4A4 Sherman', arty: 'Bofors 75mm', fighter: 'Polikarpov I-16', sniper: 'Sniper', flamer: 'Flamethrower', officer: 'Officer' },
    tank: 't26', heavy: 'sherman', jeep: 'jeep', ht: 'armoredcar' },
  germany: { name: 'Germany', side: 'axis', flag: ['#000000', '#dd0000', '#ffce00'], uni: 0x5d6152, veh: 0xb7a26a, earlyVeh: 0x4e5354, desertVeh: 0xc0a46e, helmet: 'stahl', emblem: 'cross', plane: { spec: 'bf109', col: 0x7d8580, emblem: 'cross' }, officer: 'Lt. Karl Brenner',
    names: { worker: 'Pionier', rifle: 'Grenadier (Kar98k)', mg: 'Gunner (MG 42)', at: 'Panzerschreck Team', jeep: 'Kübelwagen', ht: 'Sd.Kfz. 251', tank: 'Panzer IV', heavy: 'Tiger I', arty: 'leFH 18 105mm', fighter: 'Bf 109', sniper: 'Scharfschütze (Kar98k ZF)', flamer: 'Flammenwerfer 41', officer: 'Officer' },
    tank: 'panzer4', heavy: 'tiger', jeep: 'kubel', ht: 'halftrack' },
  italy: { name: 'Italy', side: 'axis', flag: ['#009246', '#ffffff', '#ce2b37'], uni: 0x6f6d54, veh: 0xb8a16f, helmet: 'adrian', emblem: 'none', plane: { spec: 'macchi', col: 0xa89a6a, emblem: 'whiteband' }, officer: 'Lt. Marco Ferri',
    names: { worker: 'Geniere', rifle: 'Fuciliere (Carcano)', mg: 'Gunner (Breda 30)', at: 'AT Team (Solothurn)', jeep: 'Fiat 508 CM', ht: 'AB 41 Armoured Car', tank: 'M13/40', heavy: 'P26/40', arty: 'Obice 75/18', fighter: 'Macchi C.202 Folgore', sniper: 'Tiratore scelto', flamer: 'Lanciafiamme M41', officer: 'Officer' },
    tank: 'm13', heavy: 'p40', jeep: 'kubel', ht: 'armoredcar' },
  japan: { name: 'Japan', side: 'axis', flag: ['#ffffff', '#bc002d', '#ffffff'], uni: 0x7b6d45, veh: 0x6b6640, helmet: 'jp', emblem: 'jpstar', plane: { spec: 'zero', col: 0xc9c5b0, emblem: 'hinomaru' }, officer: 'Lt. Kenji Sato',
    names: { worker: 'Engineer', rifle: 'Rifleman (Arisaka)', mg: 'Gunner (Type 99 LMG)', at: 'AT Rifle Team (Type 97)', jeep: 'Type 95 Kurogane', ht: 'Type 1 Ho-Ha', tank: 'Type 97 Chi-Ha', heavy: 'Type 3 Chi-Nu', arty: 'Type 91 105mm', fighter: 'A6M Zero', sniper: 'Sniper (Type 97)', flamer: 'Flamethrower (Type 100)', officer: 'Officer' },
    tank: 'chiha', heavy: 'chinu', jeep: 'kubel', ht: 'halftrack' },
  hungary: { name: 'Hungary', side: 'axis', flag: ['#cd2a3e', '#ffffff', '#436f4d'], uni: 0x6b5e3e, veh: 0x585f3c, helmet: 'stahl', emblem: 'hcross', plane: { spec: 'macchi', col: 0x6f765c, emblem: 'hcross' }, officer: 'Lt. László Kovács',
    names: { worker: 'Utász', rifle: 'Rifleman (35M rifle)', mg: 'Gunner (Solothurn 31M)', at: 'AT Team (Panzerfaust)', jeep: 'Botond Truck', ht: 'Csaba Armoured Car', tank: '40M Turán I', heavy: '43M Zrínyi II', arty: '40M 105mm', fighter: 'Re.2000 Héja', sniper: 'Sniper (43M)', flamer: 'Flamethrower', officer: 'Officer' },
    tank: 'turan', heavy: 'zrinyi', jeep: 'jeep', ht: 'armoredcar' },
};

// Unit stats. dmg/cd/range are per weapon. wclass picks the damage table.
export const UNITS = {
  worker:  { kind: 'inf', hp: 55, speed: 4.3, sight: 15, cost: { food: 50 }, time: 12, pop: 1, w: { dmg: 3, cd: 1.6, range: 9, wclass: 'small' }, desc: 'Cuts timber, farms, and hauls food, lumber, munitions and fuel back to the HQ or a supply drop. Builds everything.' },
  rifle:   { kind: 'inf', hp: 80, speed: 4.6, sight: 21, cost: { food: 50, ammo: 25 }, time: 10, pop: 1, w: { dmg: 7, cd: 1.4, range: 17, wclass: 'small' }, desc: 'Steady infantry. Good against other infantry.' },
  mg:      { kind: 'inf', hp: 85, speed: 3.9, sight: 21, cost: { food: 60, ammo: 50 }, time: 14, pop: 1, w: { dmg: 3, cd: 0.28, range: 19, wclass: 'small' }, desc: 'Pins down infantry with heavy fire. Weak against armour.' },
  at:      { kind: 'inf', hp: 75, speed: 3.9, sight: 20, cost: { food: 60, ammo: 70 }, time: 15, pop: 1, tier: 2, w: { dmg: 55, cd: 4, range: 19, wclass: 'at', proj: 'rocket' }, desc: 'Anti-tank weapon. Hunts vehicles.' },
  sniper:  { kind: 'inf', hp: 60, speed: 4.4, sight: 34, cost: { food: 60, ammo: 60 }, time: 16, pop: 1, tier: 2, w: { dmg: 48, cd: 4.2, range: 31, wclass: 'small' }, desc: 'Picks off infantry from long range. Sees far.' },
  flamer:  { kind: 'inf', hp: 115, speed: 4.0, sight: 18, cost: { food: 70, ammo: 60, fuel: 30 }, time: 18, pop: 1, tier: 3, w: { dmg: 10, cd: 0.25, range: 8, wclass: 'fire', flame: true }, desc: 'Flamethrower. Burns out bunkers, buildings and infantry up close.' },
  officer: { kind: 'inf', hp: 260, speed: 5.0, sight: 26, cost: {}, time: 0, pop: 0, w: { dmg: 12, cd: 1.0, range: 18, wclass: 'small' }, hero: true, desc: 'You. Nearby troops fight harder. Returns to the HQ if wounded out.' },
  dozer:   { kind: 'light', hp: 420, speed: 5.5, sight: 18, cost: { ammo: 20, fuel: 80 }, time: 22, pop: 2, turn: 1.6, builder: true, w: { dmg: 0, cd: 99, range: 0, wclass: 'small' }, desc: 'Armoured bulldozer. Builds twice as fast as engineers and is the only one that can push up earth berms.' },
  jeep:    { kind: 'light', hp: 170, speed: 12, sight: 28, cost: { ammo: 40, fuel: 60 }, time: 18, pop: 2, turn: 3, w: { dmg: 3, cd: 0.25, range: 18, wclass: 'small' }, desc: 'Fast scout with a mounted machine gun. Finds drop points and loot.' },
  ht:      { kind: 'light', hp: 330, speed: 8.5, sight: 24, cost: { ammo: 80, fuel: 80 }, time: 24, pop: 3, turn: 2.2, tier: 2, w: { dmg: 3.5, cd: 0.22, range: 19, wclass: 'small' }, desc: 'Armoured carrier with a heavy machine gun.' },
  tank:    { kind: 'armor', hp: 620, speed: 6.6, sight: 25, cost: { ammo: 150, fuel: 150 }, time: 34, pop: 4, turn: 1.4, tier: 2, w: { dmg: 62, cd: 3.0, range: 25, wclass: 'cannon', proj: 'shell', splash: 3 }, w2: { dmg: 2, cd: 0.3, range: 16, wclass: 'small' }, desc: 'Main battle tank of the period.' },
  arty:    { kind: 'light', hp: 200, speed: 3.4, sight: 18, cost: { ammo: 180, fuel: 60 }, time: 30, pop: 3, turn: 1.0, tier: 3, w: { dmg: 85, cd: 6, range: 58, min: 10, wclass: 'he', proj: 'arc', splash: 6.5 }, desc: 'Towed field gun. Long range, needs other units to spot targets.' },
  heavy:   { kind: 'armor', hp: 1150, speed: 4.8, sight: 26, cost: { ammo: 260, fuel: 220 }, time: 48, pop: 6, turn: 0.9, tier: 4, w: { dmg: 115, cd: 4.0, range: 28, wclass: 'cannon', proj: 'shell', splash: 3.5 }, w2: { dmg: 2, cd: 0.3, range: 16, wclass: 'small' }, desc: 'Heavy tank. Slow and very hard to stop.' },
  fighter: { kind: 'air', hp: 230, speed: 34, sight: 34, cost: { ammo: 120, fuel: 180 }, time: 30, pop: 3, tier: 3, w: { dmg: 6, cd: 0.12, range: 34, wclass: 'aircannon' }, desc: 'Fighter-bomber. Patrols where you send it and strafes anything it finds.' },
};
export const UNIT_TAB = { dozer: 'veh', worker: 'inf', rifle: 'inf', mg: 'inf', at: 'inf', sniper: 'inf', flamer: 'inf', jeep: 'veh', ht: 'veh', tank: 'veh', arty: 'veh', heavy: 'veh', fighter: 'air' };

export const DMG = {
  small:     { inf: 1, light: 0.5, armor: 0.04, air: 0.3, bldg: 0.3 },
  at:        { inf: 0.25, light: 1.2, armor: 1, air: 0, bldg: 1 },
  cannon:    { inf: 0.75, light: 1, armor: 1, air: 0, bldg: 1 },
  he:        { inf: 1, light: 1, armor: 0.6, air: 0, bldg: 1.2 },
  flak:      { inf: 0.6, light: 0.6, armor: 0.1, air: 1, bldg: 0.2 },
  aircannon: { inf: 1, light: 1, armor: 0.25, air: 1, bldg: 0.3 },
  bomb:      { inf: 1, light: 1, armor: 0.9, air: 0, bldg: 1.5 },
  fire:      { inf: 1.4, light: 0.8, armor: 0.25, air: 0, bldg: 1.6 },
};

// Buildings. size is the footprint in metres (square). tab sorts them in the side menu. tier is the camp level needed.
export const BUILDINGS = {
  hq:       { name: 'Command Post', tab: 'base', hp: 2600, size: 14, cost: { wood: 400, food: 200 }, time: 70, drop: true, pop: 25, sight: 30, w: { dmg: 3, cd: 0.35, range: 22, wclass: 'small' }, trains: ['worker'], research: ['tier2', 'tier3', 'tier4'], desc: 'Your headquarters. Trains engineers, takes in supplies and is where you raise the camp level.' },
  farm:     { name: 'Farm', tab: 'base', hp: 500, size: 12, cost: { wood: 60 }, time: 20, sight: 12, farm: true, desc: 'Grows food into its store. Engineers carry it to the HQ or a supply drop. Food feeds new troops.' },
  depot:    { name: 'Supply Drop', tab: 'base', hp: 450, size: 6, cost: { wood: 50 }, time: 12, drop: true, sight: 14, desc: 'A drop-off for lumber, food, munitions and jerry cans of fuel. Build it near trees and fuel dumps.' },
  supply:   { name: 'Supply House', tab: 'base', hp: 650, size: 8, cost: { wood: 80 }, time: 16, drop: true, pop: 8, sight: 14, desc: 'Quarters and stores. Room for 8 more troops, and a drop-off point.' },
  barracks: { name: 'Barracks', tab: 'base', hp: 1500, size: 12, cost: { wood: 150 }, time: 30, sight: 16, trains: ['rifle', 'mg', 'at', 'sniper', 'flamer'], desc: 'Trains infantry.' },
  motor:    { name: 'Motor Pool', tab: 'base', hp: 1800, size: 14, cost: { wood: 200, ammo: 50 }, time: 40, sight: 16, need: 'barracks', trains: ['dozer', 'jeep', 'ht', 'tank', 'arty', 'heavy'], desc: 'The mechanics shop. Builds bulldozers, jeeps, half-tracks, tanks and towed guns.' },
  workshop: { name: 'Workshop', tab: 'base', hp: 1200, size: 10, cost: { wood: 150 }, time: 30, sight: 14, research: ['rations', 'saws', 'trucks', 'rifles', 'medics', 'radio', 'concrete', 'plating', 'apRounds', 'auto', 'airstrike'], desc: 'Researches better weapons, armour and supply methods.' },
  hospital: { name: 'Field Hospital', tab: 'base', hp: 700, size: 10, cost: { wood: 120, food: 60 }, time: 24, sight: 14, tier: 2, heal: 20, desc: 'Heals infantry within 20 metres.' },
  signals:  { name: 'Signals Post', tab: 'base', hp: 800, size: 7, cost: { wood: 120, ammo: 60 }, time: 24, sight: 40, tier: 3, desc: 'Radio station. Sees far, and is needed for the airfield and air strikes.' },
  airfield: { name: 'Airfield', tab: 'base', hp: 2000, size: 18, cost: { wood: 250, fuel: 80 }, time: 50, sight: 18, tier: 3, need: 'signals', trains: ['fighter'], desc: 'Builds fighter planes.' },
  sandbags: { name: 'Sandbag Wall', tab: 'def', hp: 420, size: 4, cost: { wood: 15 }, time: 5, sight: 8, fort: true, desc: 'Cover for infantry. Blocks the way.' },
  berm:     { name: 'Earth Berm', tab: 'def', hp: 1800, size: 6, cost: { fuel: 15 }, time: 10, sight: 6, fort: true, dozer: true, desc: 'A long bank of earth pushed up by a bulldozer. Stops everything and gives infantry cover.' },
  wire:     { name: 'Barbed Wire', tab: 'def', hp: 250, size: 4, cost: { wood: 10 }, time: 4, sight: 6, fort: true, desc: 'Cheap obstacle that funnels the enemy.' },
  tower:    { name: 'Watchtower', tab: 'def', hp: 600, size: 4, garrison: 3, perch: 6, cost: { wood: 60 }, time: 14, sight: 34, fort: true, w: { dmg: 2.5, cd: 0.35, range: 22, wclass: 'small' }, desc: 'Wooden tower with a light machine gun. Holds 3 soldiers, who fire from up high with extra range.' },
  bunker:   { name: 'MG Bunker', tab: 'def', hp: 1600, size: 5, garrison: 4, perch: 3, cost: { wood: 80, ammo: 60 }, time: 25, sight: 22, fort: true, tier: 2, w: { dmg: 4, cd: 0.25, range: 21, wclass: 'small' }, desc: 'Concrete bunker with a machine gun. Holds 4 soldiers who fire from cover.' },
  tanktrap: { name: 'Tank Traps', tab: 'def', hp: 900, size: 4, cost: { wood: 10, ammo: 20 }, time: 6, sight: 6, fort: true, tier: 2, desc: 'Steel hedgehogs that stop vehicles.' },
  atgun:    { name: 'AT Gun Pit', tab: 'def', hp: 700, size: 5, cost: { wood: 40, ammo: 120 }, time: 22, sight: 24, fort: true, tier: 2, w: { dmg: 75, cd: 4, range: 27, wclass: 'at', proj: 'shell', vehOnly: true }, desc: 'Dug-in anti-tank gun. Only fires at vehicles.' },
  mortar:   { name: 'Mortar Pit', tab: 'def', hp: 600, size: 5, cost: { wood: 60, ammo: 90 }, time: 22, sight: 20, fort: true, tier: 2, w: { dmg: 34, cd: 5, range: 42, min: 8, wclass: 'he', proj: 'arc', splash: 4.5 }, desc: 'Lobs shells at anything your troops can see.' },
  flak:     { name: 'Flak Gun', tab: 'def', hp: 700, size: 5, cost: { wood: 40, ammo: 120, fuel: 30 }, time: 22, sight: 30, fort: true, tier: 3, w: { dmg: 14, cd: 0.4, range: 36, wclass: 'flak', air: true }, desc: 'Anti-aircraft gun. Shoots planes, and soft ground targets nearby.' },
  pillbox:  { name: 'Concrete Pillbox', tab: 'def', hp: 3200, size: 6, garrison: 6, perch: 4, cost: { wood: 150, ammo: 120 }, time: 34, sight: 24, fort: true, tier: 3, w: { dmg: 5, cd: 0.2, range: 24, wclass: 'small' }, desc: 'Heavy concrete strongpoint with twin machine guns. Holds 6 soldiers.' },
  howitzer: { name: 'Howitzer Battery', tab: 'def', hp: 1200, size: 8, cost: { wood: 120, ammo: 220 }, time: 40, sight: 22, fort: true, tier: 4, w: { dmg: 110, cd: 8, range: 78, min: 14, wclass: 'he', proj: 'arc', splash: 7 }, desc: 'Dug-in heavy guns that shell targets far away.' },
};
export const BUILD_MENU = Object.keys(BUILDINGS);

export const CAMP = ['Field Camp', 'Battalion HQ', 'Regimental HQ', 'Division HQ'];
export const TECH = {
  tier2:      { name: 'Battalion HQ', level: 2, cost: { wood: 300, food: 200 }, time: 45, desc: 'Camp level 2. Unlocks AT teams, snipers, half-tracks, tanks, bunkers, AT guns, mortars, tank traps and the field hospital.' },
  tier3:      { name: 'Regimental HQ', level: 3, cost: { wood: 500, ammo: 300, fuel: 100 }, time: 60, need: 'tier2', desc: 'Camp level 3. Unlocks flamethrowers, towed guns, fighters, flak, concrete pillboxes, the signals post and the airfield.' },
  tier4:      { name: 'Division HQ', level: 4, cost: { wood: 800, ammo: 500, fuel: 300 }, time: 75, need: 'tier3', desc: 'Camp level 4. Unlocks heavy tanks, howitzer batteries and air strikes.' },
  rations:    { name: 'Better Rations', cost: { wood: 100, food: 100 }, time: 30, desc: 'Farms grow 40% faster.' },
  saws:       { name: 'Crosscut Saws', cost: { wood: 120 }, time: 25, desc: 'Engineers cut timber 40% faster.' },
  trucks:     { name: 'Supply Trucks', cost: { wood: 120, fuel: 40 }, time: 30, desc: 'Engineers carry 50% more each trip.' },
  rifles:     { name: 'Improved Rifles', cost: { wood: 50, ammo: 150 }, time: 35, desc: 'Infantry do 20% more damage.' },
  medics:     { name: 'Field Medics', cost: { food: 150, ammo: 50 }, time: 30, desc: 'Infantry slowly heal when out of combat.' },
  radio:      { name: 'Radio Net', cost: { wood: 100, ammo: 100 }, time: 25, desc: 'All units see 25% further.' },
  concrete:   { name: 'Reinforced Concrete', cost: { wood: 150, ammo: 100 }, time: 30, tier: 2, desc: 'Fortifications get 50% more health.' },
  plating:    { name: 'Armour Plating', cost: { ammo: 200, fuel: 100 }, time: 40, tier: 2, desc: 'Vehicles get 20% more health.' },
  apRounds:   { name: 'AP Rounds', cost: { ammo: 250 }, time: 40, tier: 3, desc: '25% more damage against armour.' },
  auto:       { name: 'Automatic Weapons', cost: { ammo: 300, wood: 100 }, time: 45, tier: 3, desc: 'Riflemen get submachine guns and semi-automatics: 35% faster fire.' },
  airstrike:  { name: 'Air Strike', cost: { ammo: 300, fuel: 200 }, time: 45, tier: 4, desc: 'Call in bombers on a spot every 90 seconds. Needs a signals post.' },
};

// Major battles. lon/lat place them on the campaign map. attacker is who attacked historically.
export const BATTLES = [
  { id: 'bzura', theater: 'eu', name: 'Battle of the Bzura', place: 'Poland', date: '9 September 1939', year: 1939, lon: 20.0, lat: 52.2, theme: 'steppe', allies: ['poland'], axis: ['germany'], attacker: 'allies', won: 'axis',
    text: 'Polish armies cut off west of Warsaw turn and strike the flank of the German advance along the Bzura river.' },
  { id: 'shanghai', theater: 'pac', name: 'Battle of Shanghai', place: 'China', date: '13 August 1937', year: 1937, lon: 121.4, lat: 31.2, theme: 'city', allies: ['china'], axis: ['japan'], attacker: 'axis', won: 'axis',
    text: 'Japanese forces land and push into the city. Chinese divisions dig into the ruins to hold every street.' },
  { id: 'sedan', theater: 'eu', name: 'Sedan and the Meuse', place: 'France', date: '13 May 1940', year: 1940, lon: 4.9, lat: 49.7, theme: 'bocage', allies: ['france', 'uk'], axis: ['germany'], attacker: 'axis', won: 'axis',
    text: 'German panzers come out of the Ardennes and cross the Meuse. French troops must hold the river line.' },
  { id: 'changsha', theater: 'pac', name: 'Battle of Changsha', place: 'China', date: '17 September 1939', year: 1939, lon: 113.0, lat: 28.2, theme: 'jungle', allies: ['china'], axis: ['japan'], attacker: 'axis', won: 'allies',
    text: 'Japanese columns drive on Changsha. Chinese forces fall back, then close in from the hills.' },
  { id: 'singapore', theater: 'pac', name: 'Fall of Singapore', place: 'Malaya', date: '8 February 1942', year: 1942, lon: 103.8, lat: 1.35, theme: 'jungle', allies: ['uk'], axis: ['japan'], attacker: 'axis', won: 'axis',
    text: 'Japanese troops cross the Johor Strait at night. The British garrison must hold the island.' },
  { id: 'birhakeim', theater: 'eu', name: 'Bir Hakeim', place: 'Libya', date: '26 May 1942', year: 1942, lon: 23.5, lat: 31.6, theme: 'desert', allies: ['france', 'uk'], axis: ['germany', 'italy'], attacker: 'axis', won: 'axis',
    text: 'Free French troops hold a desert fort against Rommel’s tanks and Italian armour for two weeks.' },
  { id: 'guadalcanal', theater: 'pac', name: 'Guadalcanal', place: 'Solomon Islands', date: '7 August 1942', year: 1942, lon: 160.0, lat: -9.5, theme: 'jungle', allies: ['us'], axis: ['japan'], attacker: 'allies', won: 'allies', island: true,
    text: 'US Marines land and take the airfield. Japanese forces counterattack through the jungle at night.' },
  { id: 'alamein', theater: 'eu', name: 'Second El Alamein', place: 'Egypt', date: '23 October 1942', year: 1942, lon: 28.9, lat: 30.8, theme: 'desert', allies: ['uk'], axis: ['germany', 'italy'], attacker: 'allies', won: 'allies',
    text: 'After a huge barrage, Commonwealth infantry and armour break through the minefields at El Alamein.' },
  { id: 'stalingrad', theater: 'eu', name: 'Stalingrad', place: 'Soviet Union', date: '19 November 1942', year: 1942, lon: 44.5, lat: 48.7, theme: 'snowcity', allies: ['ussr'], axis: ['germany', 'italy', 'hungary'], attacker: 'allies', won: 'allies',
    text: 'Operation Uranus. Soviet fronts strike the weaker flanks and close the ring around the Sixth Army.' },
  { id: 'kursk', theater: 'eu', name: 'Kursk: Prokhorovka', place: 'Soviet Union', date: '12 July 1943', year: 1943, lon: 36.6, lat: 51.0, theme: 'steppe', allies: ['ussr'], axis: ['germany'], attacker: 'axis', won: 'allies',
    text: 'The largest tank battle of the war. Soviet armour meets the German spearhead on open steppe.' },
  { id: 'sicily', theater: 'eu', name: 'Invasion of Sicily', place: 'Italy', date: '10 July 1943', year: 1943, lon: 14.3, lat: 37.1, theme: 'beachdry', allies: ['us', 'uk'], axis: ['germany', 'italy'], attacker: 'allies', won: 'allies', beach: true,
    text: 'Operation Husky. Allied troops come ashore on the south coast of Sicily.' },
  { id: 'cassino', theater: 'eu', name: 'Monte Cassino', place: 'Italy', date: '17 May 1944', year: 1944, lon: 13.8, lat: 41.5, theme: 'mountain', allies: ['poland', 'uk', 'us', 'france'], axis: ['germany'], attacker: 'allies', won: 'allies',
    text: 'The fourth assault on the Gustav Line. Polish troops storm the ruined abbey on the mountain.' },
  { id: 'kohima', theater: 'pac', name: 'Kohima', place: 'India', date: '4 April 1944', year: 1944, lon: 94.1, lat: 25.7, theme: 'jungle', allies: ['uk'], axis: ['japan'], attacker: 'axis', won: 'allies',
    text: 'A small garrison holds the ridge at Kohima against a Japanese division marching on India.' },
  { id: 'myitkyina', theater: 'pac', name: 'Myitkyina', place: 'Burma', date: '17 May 1944', year: 1944, lon: 97.4, lat: 25.4, theme: 'jungle', allies: ['china', 'us'], axis: ['japan'], attacker: 'allies', won: 'allies',
    text: 'Chinese and American troops seize the airfield at Myitkyina and lay siege to the town.' },
  { id: 'normandy', theater: 'eu', name: 'Omaha Beach', place: 'Normandy, France', date: '6 June 1944', year: 1944, lon: -0.9, lat: 49.37, theme: 'beach', allies: ['us', 'uk', 'france', 'poland'], axis: ['germany'], attacker: 'allies', won: 'allies', beach: true,
    text: 'D-Day. Landing craft hit the beach under the bluffs. The guns above must be silenced.' },
  { id: 'budapest', theater: 'eu', name: 'Siege of Budapest', place: 'Hungary', date: '29 December 1944', year: 1944, lon: 19.04, lat: 47.5, theme: 'snowcity', allies: ['ussr'], axis: ['germany', 'hungary'], attacker: 'allies', won: 'allies',
    text: 'Soviet armies encircle Budapest. German and Hungarian troops defend the city street by street.' },
  { id: 'bastogne', theater: 'eu', name: 'Bastogne', place: 'Belgium', date: '20 December 1944', year: 1944, lon: 5.72, lat: 50.0, theme: 'snow', allies: ['us'], axis: ['germany'], attacker: 'axis', won: 'allies',
    text: 'The Battle of the Bulge. Surrounded American paratroopers hold the crossroads town in the snow.' },
  { id: 'iwojima', theater: 'pac', name: 'Iwo Jima', place: 'Volcano Islands', date: '19 February 1945', year: 1945, lon: 141.3, lat: 24.8, theme: 'volcanic', allies: ['us'], axis: ['japan'], attacker: 'allies', won: 'allies', beach: true, island: true,
    text: 'Marines land on black volcanic sand under Mount Suribachi. The defenders fire from tunnels and bunkers.' },
  { id: 'okinawa', theater: 'pac', name: 'Okinawa', place: 'Ryukyu Islands', date: '1 April 1945', year: 1945, lon: 127.8, lat: 26.3, theme: 'jungle', allies: ['us', 'uk'], axis: ['japan'], attacker: 'allies', won: 'allies', beach: true, island: true,
    text: 'The last great island battle. Allied troops land and push south into the Shuri Line.' },
  { id: 'berlin', theater: 'eu', name: 'Battle of Berlin', place: 'Germany', date: '16 April 1945', year: 1945, lon: 13.4, lat: 52.5, theme: 'city', allies: ['ussr', 'poland'], axis: ['germany'], attacker: 'allies', won: 'allies',
    text: 'The final assault. Soviet and Polish armies fight into the heart of Berlin.' },
];
BATTLES.sort((a, b) => a.year - b.year || monthOf(a.date) - monthOf(b.date));
function monthOf(d) { const m = ['January','February','March','April','May','June','July','August','September','October','November','December']; for (let i = 0; i < 12; i++) if (d.includes(m[i])) return i; return 0; }

export const THEMES = {
  steppe:   { ground: [0x6f7a3c, 0x8a8a4a, 0x7a6a44], sky: [0x8fb2d6, 0xdfe6e0], fog: 0xc9d2c8, trees: 'decid', treeN: 70, fields: true, houses: 'village' },
  bocage:   { ground: [0x4f6a2c, 0x5e7a34, 0x6b5a3a], sky: [0x8aa8c8, 0xd7dfe0], fog: 0xbfc9c4, trees: 'decid', treeN: 120, hedges: true, houses: 'village' },
  beach:    { ground: [0x5b6e36, 0x6d7a40, 0xc8b98c], sky: [0x9ab0c4, 0xd8dde0], fog: 0xb8c4c8, trees: 'decid', treeN: 40, sea: true, sand: 0xcfc092, obstacles: true, houses: 'village', bluffs: true },
  beachdry: { ground: [0x8a8450, 0xa59a62, 0xd2bf8c], sky: [0x9cc0e0, 0xe8e6da], fog: 0xd8d4c4, trees: 'olive', treeN: 50, sea: true, sand: 0xd8c898, houses: 'village' },
  desert:   { ground: [0xc8a86a, 0xd8bc80, 0xb89460], sky: [0x9cc2e6, 0xf0e6d0], fog: 0xe2d4b4, trees: 'palm', treeN: 14, desert: true, houses: 'desert' },
  snow:     { ground: [0xe8eef2, 0xd8e0e6, 0xa8b0a8], sky: [0xa8b4c0, 0xdde2e6], fog: 0xd0d8de, trees: 'pine', treeN: 160, snow: true, houses: 'village' },
  snowcity: { ground: [0xdfe6ea, 0xc8ced2, 0x8f9090], sky: [0x9aa4ae, 0xc8ccd0], fog: 0xb4bac0, trees: 'pine', treeN: 30, snow: true, city: true, houses: 'city' },
  city:     { ground: [0x6b6a5a, 0x7a7868, 0x5a5850], sky: [0x8c9aa6, 0xc8ccc8], fog: 0xa8aca6, trees: 'decid', treeN: 30, city: true, houses: 'city' },
  mountain: { ground: [0x6f7448, 0x8a8660, 0x9a9488], sky: [0x92b0cc, 0xdde2e0], fog: 0xc4ccd0, trees: 'olive', treeN: 70, mountain: true, houses: 'village' },
  jungle:   { ground: [0x3e5a24, 0x4a6a2a, 0x6a5a3a], sky: [0x9ab8c8, 0xe0e6dc], fog: 0xb8c8b8, trees: 'palm', treeN: 200, jungle: true, sea: false, houses: 'hut' },
  volcanic: { ground: [0x4a4440, 0x5a524a, 0x2e2a28], sky: [0xa0acb4, 0xd8d8d0], fog: 0xb0b4b0, trees: 'scrub', treeN: 40, sea: true, sand: 0x2e2c2a, mountain: true, houses: 'none' },
};

export const STORY = {
  intro(side, nat, name, b) {
    const n = NATIONS[nat];
    return [
      `${b.date}. ${b.place}.`,
      `You were a sergeant this morning. Your battalion was ordered forward with the ${n.name} line, and you went with them.`,
      `In the first hour a shell found the command post. The colonel, the major and both captains are gone. The radio operator looks at you and says it plainly: you are the most senior officer left alive.`,
      `By the authority of the field, you are now ${name}. The men are waiting for orders.`,
    ];
  },
  after(win, b, rank, nat) {
    if (win) return [`The men cheer as the guns fall quiet at ${b.name}.`, `Word of what you did travels up the line. You are promoted to ${rank}.`, `There is no time to rest. New orders are already coming in over the radio.`];
    return [`The line could not hold at ${b.name}.`, `You gather the survivors and fall back. Command gives you another chance to take the field.`];
  },
  finale(name) {
    return [`The war is over.`, `You started in a burning command post with a handful of frightened men. You end it as ${name}, a name every soldier in the army knows.`, `They will tell stories about you for the rest of their lives.`];
  },
};
