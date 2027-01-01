// The loading screen: still pictures of camp life and of the battlefield, one sliding over the last.
// Building a battle keeps the page busy for seconds at a time. Nothing inside a picture moves, and every slide is planned
// well ahead as a plain sideways move, which the browser can carry on with by itself while the page is busy.
const HOLD = 6, MOVE = 0.9, AHEAD = 26, url = n => new URL(`../stills/${n}.webp`, import.meta.url).href;

// what each picture is called and what it says
export const TEXT = {
  mess: ['Supper by the fire', 'Beans again. Nobody complains tonight.'],
  wrench: ['The Engineer', 'Out of parts, out of coffee, still fixing the tank before sunrise.'],
  patch: ['The Medic', 'Sews you up, sends you back, and remembers every name.'],
  plans: ['The Officer', 'Three hours of sleep and one map. The plan has to work.'],
  haul: ['The Gold Moles', 'They dig all day and carry all night. The ark is never full.'],
  vats: ['By the vats', 'A Nordic, a toad and a sloth cat. Nobody asks what is in the soup.'],
  cow: ['The Giant', 'Tall enough to step over a barn. Gentle with cows.'],
  watch: ['Off duty', 'The fire is stolen. So is the firewood. The Wheelhound wants both.'],
};
export const CAMP = { army: ['mess', 'wrench', 'patch', 'plans'], aliens: ['haul', 'watch', 'cow', 'vats'] };
// a battlefield's own picture carries the battle's name and the first line of its story
export const PLACE = { 'Harlan Valley farms': 'valley', 'Harlan Valley': 'valley', 'Mill Road crossing': 'mill', 'Valley woods': 'mill', 'Quarry ridge': 'quarry', 'Old rail yard': 'yard', 'Burned forest': 'burnt', 'The Mothership crater': 'crater', 'Harlan Fort': 'fort', 'Blackwater Woods': 'woods', 'Harlan road': 'road', 'The launch field': 'launch', 'Harlan river': 'river', 'The launch field at night': 'pad', 'The gold meadows': 'meadow', 'Harlan Pass': 'pass', 'The Coldwater oil field': 'oil', 'Harlan Pass at night': 'frost', 'The Rust Flats': 'rust', 'The blue lagoon': 'lagoon', 'The Rust Flats at night': 'violet', 'The thawing fields': 'thaw', 'The Harlan orchards': 'autumn', 'Harlan Valley at sunrise': 'sunrise', 'The white moon': 'moon', 'The salt flats': 'salt', 'Harlan Valley at dusk': 'dusk' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The pictures for one battle: the place first, then life in your own camp with a look at the other side. */
export function pick(side, place, n = 0) { const own = CAMP[side], them = CAMP[side === 'army' ? 'aliens' : 'army'], k = i => (n * 2 + i) % own.length; return [PLACE[place], own[k(0)], own[k(1)], them[n % them.length], own[k(2)], own[k(3)]].filter((x, i, a) => x && a.indexOf(x) === i); }

const ready = new Map();
/** Fetches the pictures while the player reads the briefing, so the first one is there at once. */
export const fetchAll = names => { for (const n of names) if (!ready.has(n)) { const im = new Image(); im.src = url(n); ready.set(n, new Promise(ok => { im.onerror = () => ok(null); im.onload = () => { setTimeout(ok, 800, im); im.decode().then(() => ok(im), () => ok(im)); }; })); } };

/** Starts the show inside `box`. Returns how to end it. */
export function play(box, names, place) { fetchAll(names); box.textContent = ''; const t0 = performance.now(), on = []; let i = 0, at = 0, off = false, busy = false;
  const plan = async () => { if (busy || off) return; busy = true; const now = (performance.now() - t0) / 1000;
    while (on.length > 1 && on[1].at + MOVE + 0.5 < now) on.shift().el.remove(); // what lies under a picture that has fully arrived is not needed any more
    while (!off && at < (performance.now() - t0) / 1000 + AHEAD) { const n = names[i % names.length], im = await ready.get(n); if (off) break; if (!im) { names = names.filter(x => x !== n); if (!names.length) break; continue; }
      const el = document.createElement('figure'), p = im.cloneNode(), c = document.createElement('figcaption'), [who, line] = TEXT[n] || ['', '']; p.alt = ''; p.decoding = 'sync'; c.innerHTML = '<b></b><span></span>'; c.firstChild.textContent = who || place.name; c.lastChild.textContent = line || place.line; el.append(p, c);
      const wait = Math.max(0, at - (performance.now() - t0) / 1000); if (i) { el.className = calm() ? 'cut' : i % 2 ? 'right' : 'left'; el.style.animationDelay = `${wait}s`; } el.style.zIndex = i; box.append(el); on.push({ el, at }); i++; at = Math.max(at, (performance.now() - t0) / 1000) + HOLD; }
    busy = false; };
  plan(); const timer = setInterval(plan, 400);
  return { stop() { off = true; clearInterval(timer); box.textContent = ''; } }; }
