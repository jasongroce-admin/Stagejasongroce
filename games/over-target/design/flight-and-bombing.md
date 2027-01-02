# Flight and bombing

Reader: Jason · 2027-01-02

Over Target uses a light simulator. Speeds inside the game are metres per second. The HUD shows knots, km/h, feet, metres, heading, vertical speed, and G. Easy assist holds cruise, keeps the nose up, and catches a stall. H turns assist off.

The playable B-17 run starts at 1,200 m (3,937 ft). The bombardier can set altitude with [ and ], from 700 m to 2,200 m. A wartime combat box flew much higher, often around 20,000 to 25,000 ft. The sight is magnified so the town fills the glass at the altitude being flown. The stick and the ballistics still use that altitude, the set airspeed, and the set drift.

## Ju 87 Stuka

Dive bomber. B or X starts the dive with the brakes out. The canopy marks 60°, 70°, and 80°. The reflector sight is the aiming mark. Below 700 m the sight calls the release. Space drops the bomb, and the automatic pull-out brings the nose up.

| | Game | Published |
| --- | --- | --- |
| Cruise | 89 m/s · 173 kn · 320 km/h | 319 km/h cruise, Ju 87 D |
| Maximum | 114 m/s · 222 kn · 410 km/h | 410 km/h at 4,100 m |
| Stall | 31 m/s · 60 kn · 112 km/h | game value, below cruise |
| Dive with brakes | limited to 167 m/s · 600 km/h | 500–600 km/h in the dive, structure tested to 600 km/h |
| Dive angle | 70°, marks at 60° and 80° | 60–90° |
| Bomb | SC 250, 250 kg | typical Ju 87 load |

The Jericho siren is optional. Sources: [Junkers Ju 87](https://en.wikipedia.org/wiki/Junkers_Ju_87).

## B-17 Flying Fortress

Main bombardier aircraft. The sight is the Tanks: Broken Ground bomber seat, used as a Norden-style run. The bombardier sets the run, steers with the mouse or A/D, and that correction yaws the aeroplane through the autopilot, the way a pilot direction indicator steers the pilot. The sight computes the release from altitude, airspeed, and wind, and drops the stick at the release point. Space or Drop also releases. Bombs fall with gravity, drag, and wind. Two wing bombers fly the formation, and flak reaches the bomber at altitude.

| | Game | Published |
| --- | --- | --- |
| Cruise | 81 m/s · 158 kn · 293 km/h | B-17G cruise about 182 mph |
| Maximum | 128 m/s · 249 kn · 461 km/h | 295 mph · 472 km/h at 25,000 ft |
| Stall | 42 m/s · 82 kn · 151 km/h | game value |
| Bomb | 8 × AN-M64, 500 lb · 227 kg | common 500 lb general-purpose bomb |
| Run altitude | 1,200 m · 3,937 ft | combat boxes often 20,000–25,000 ft |

Sources: [Boeing B-17 Flying Fortress](https://en.wikipedia.org/wiki/Boeing_B-17_Flying_Fortress), [Norden bombsight](https://en.wikipedia.org/wiki/Norden_bombsight). The Norden page describes the sight measuring ground speed, the analog release calculation, the autopilot, and the pilot direction indicator.

## A-10

HUD modes, cycled with M:

- CCIP: the pipper is the continuously computed impact point.
- CCRP: a steering line and a release cue.
- TGP: targeting-pod view. L turns the laser on. A guided bomb tracks the designated point.
- Gun: GAU-8 pipper.

| | Game | Published |
| --- | --- | --- |
| Cruise | 154 m/s · 300 kn · 556 km/h | 300 kn |
| Maximum | 196 m/s · 381 kn · 706 km/h | 381 kn at sea level, clean |
| Stall | 62 m/s · 120 kn · 222 km/h | 120 kn at 30,000 lb |
| Gun | 30 mm, game rate one burst each 0.035 s | GAU-8/A, 3,900 rounds per minute |
| Bomb | Mk 82 / GBU-12, 500 lb · 227 kg | Mk 82 is a 500 lb bomb |

Sources: [Fairchild Republic A-10 Thunderbolt II](https://en.wikipedia.org/wiki/Fairchild_Republic_A-10_Thunderbolt_II).

## Wraith Wing

Near-future flying wing. The numbers are a plausible step past the A-10, not a published aircraft.

| | Game |
| --- | --- |
| Cruise | 216 m/s · 420 kn · 778 km/h |
| Maximum | 278 m/s · 540 kn · 1,000 km/h |
| Stall | 67 m/s · 130 kn · 241 km/h |
| Weapon | sensor pod, GPS or laser bomb, glide bomb from standoff |
| Bomb | 113 kg class, about 250 lb |

The glide bomb holds a shallow descent while it is far from the designated point, then falls in.

## What came from Tanks: Broken Ground

The bombsight glass is adapted from `games/tanks-broken-ground/js/bomber.js` `sightView`: the circular eyepiece, degree ticks, dashed flight line, bomb-strip rings, target brackets, altitude and heading, status line, and time bar. The seat camera uses the same idea as that file: up is the flight line, and after the drop the sight watches the bombs in. Mouse or A/D steers the run. Click, Space, or Drop releases. Over Target does not import the Tanks module graph, because that graph expects the tank battle. The drawing and the seat were copied and pointed at this valley.
