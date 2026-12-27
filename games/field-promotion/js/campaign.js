// The strategic map: a hex map of the theatre with the major battles of your nation's war.
import { BATTLES, NATIONS } from './data.js';

const EU = { lon: [-12, 50], lat: [28, 62],
  base: [[-14, 26], [-10, 29], [-9.7, 30.5], [-8.6, 33.3], [-6.8, 34.2], [-5.9, 35.8], [-6.3, 36.6], [-7.4, 37.2], [-8.9, 37], [-8.8, 38.7], [-9.5, 38.8], [-8.8, 40.5], [-8.9, 42], [-9.3, 43], [-8, 43.7], [-5, 43.5], [-1.8, 43.4], [-1.2, 44.7], [-1.3, 46], [-2.2, 47.2], [-4.5, 47.9], [-4.7, 48.5], [-3, 48.8], [-1.6, 48.6], [-1.4, 49.7], [0.2, 49.5], [1.6, 50.2], [2.5, 51.1], [4, 51.4], [4.8, 53], [7, 53.5], [8.6, 53.9], [8.6, 55.4], [8.1, 56.8], [9.9, 57.6], [10.6, 57.7], [11.9, 57.7], [11.2, 58.9], [10.5, 59.3], [10.5, 59.9], [9.5, 59], [8, 58.2], [6.5, 58.1], [5.6, 58.9], [5, 60.5], [5.2, 61.9], [6, 64], [55, 64], [55, 24], [-14, 24]],
  seas: [
    [[-5.6, 35.95], [-4.4, 36.7], [-2.1, 36.7], [-0.5, 37.6], [0.2, 38.8], [-0.3, 39.5], [0.9, 41], [3.2, 41.9], [3.1, 43.1], [4.5, 43.4], [6, 43.1], [7.5, 43.8], [8.8, 44.4], [10.2, 43.9], [10.5, 42.9], [12, 41.8], [13.6, 41.2], [15.6, 40], [15.7, 38.3], [16.1, 38], [16.6, 38.4], [17.1, 39.1], [16.5, 39.8], [17.2, 40.4], [18.5, 40.1], [18, 40.7], [16, 41.5], [14.1, 42.5], [12.4, 44.2], [12.3, 45.3], [13.6, 45.7], [14.5, 45.2], [16.4, 43.5], [18.5, 42.4], [19.4, 41.8], [19.4, 40.3], [20.2, 39.5], [21.1, 38.3], [21.7, 36.9], [22.5, 36.4], [23, 37.5], [23.9, 38.2], [22.9, 39.4], [23.5, 40.2], [24.4, 40.9], [26, 40.8], [26.2, 40.1], [26.7, 39.5], [26.3, 38.3], [27.3, 37.5], [28, 36.8], [30.5, 36.5], [32.5, 36.1], [34.5, 36.8], [36.2, 36.6], [35.9, 35.5], [35.5, 34], [34.9, 32.5], [34.3, 31.3], [32.3, 31.3], [29.9, 31.2], [27, 31.3], [25, 31.6], [23.2, 32.2], [21.6, 32.9], [20, 32.1], [20.1, 31], [19, 30.3], [17, 31], [15.3, 32.3], [13, 32.9], [11.5, 33.1], [10, 34], [11, 35.2], [10.5, 36], [11, 37], [9.8, 37.3], [7, 37.1], [3, 36.8], [0, 35.9], [-2, 35.1], [-5, 35.9]],
    [[27.9, 42], [28.6, 43.7], [29.7, 45.2], [30.8, 46.5], [31.8, 46.5], [32.6, 45.9], [33.5, 45.9], [32.5, 45.3], [33.6, 44.4], [35.2, 44.8], [36.6, 45.2], [38, 47.1], [39.3, 47.2], [38, 46.3], [37.6, 45.2], [38.6, 44.3], [40, 43.4], [41.6, 41.5], [39, 41], [36, 41.7], [33, 42], [31, 41.2], [29.1, 41.2]],
    [[47, 44.5], [49, 46.5], [51, 47], [53, 46.8], [53.5, 45], [51.3, 43.2], [52.8, 41.8], [53.9, 38.9], [52.8, 36.8], [50.5, 37], [49, 38.3], [49.5, 40.3], [48, 42]],
    [[10.6, 57.6], [11.9, 57.6], [12.8, 56.3], [12.7, 55.6], [14.3, 55.4], [16, 56.2], [16.6, 57.5], [16.5, 59], [18, 59.5], [17.2, 60.7], [17.4, 62.5], [19, 64], [25, 64], [21.5, 61], [21.4, 60.4], [24, 60.2], [30, 60], [28.5, 59.5], [23.5, 59.3], [23.5, 58.5], [24.2, 57.9], [23.8, 57], [22, 57.6], [21, 56.8], [21, 55.5], [19.6, 54.4], [18.5, 54.7], [16.5, 54.5], [14.2, 53.9], [12.5, 54.4], [11, 54], [10.8, 54.8], [10.2, 55.6], [10.5, 56.3], [10.3, 57]],
    [[32.4, 30], [34.9, 29.4], [34.3, 27.6], [33.2, 28]],
  ],
  islands: [
    [[-5.7, 50], [-3.5, 50.3], [-1, 50.7], [1.4, 51.2], [1.7, 52.6], [0.3, 53.4], [-0.1, 54.5], [-1.6, 55.6], [-2, 56], [-3.2, 56], [-1.8, 57.5], [-3.4, 58.6], [-5, 58.6], [-6.2, 57.5], [-5.6, 56.5], [-5.5, 55.4], [-4.9, 54.8], [-3.2, 54.9], [-3, 53.9], [-3.1, 53.3], [-4.6, 53.3], [-4.2, 52.3], [-5.2, 51.8], [-3.1, 51.5], [-4.3, 51.2]],
    [[-6, 52], [-6.2, 53.5], [-5.6, 54.5], [-7.3, 55.3], [-8.5, 54.4], [-10, 54.1], [-9.6, 53], [-10.3, 52], [-9.6, 51.5], [-8, 51.7]],
    [[12.4, 38], [13.4, 38.2], [15.6, 38.3], [15.1, 37.2], [15.1, 36.6], [14.3, 37], [12.5, 37.6]],
    [[8.4, 39], [9.6, 39.1], [9.8, 40.9], [9.2, 41.2], [8.2, 40.9], [8.5, 39.9]], [[8.6, 41.4], [9.4, 41.4], [9.5, 42.9], [8.6, 42.3]],
    [[23.5, 35.3], [26.3, 35.1], [26.1, 35.4], [23.6, 35.6]], [[32.3, 34.7], [34, 34.9], [34.6, 35.7], [32.9, 35.2]],
    [[10.2, 55.6], [12.6, 55.6], [12.4, 56.1], [10.6, 56.2]],
  ] };
const PAC = { lon: [90, 165], lat: [-14, 46],
  base: [[88, 46], [88, 21], [92, 22], [94.5, 17], [97.7, 16.5], [98.5, 13.5], [98.7, 10], [98.3, 8], [100.2, 6], [101.2, 2.8], [103.4, 1.3], [104.3, 1.4], [103.4, 4.5], [102.5, 6], [101, 6.9], [100, 9], [99.2, 10.5], [100, 12.5], [100.9, 13.4], [102.5, 12], [104.8, 10.5], [105, 8.7], [106.8, 10.4], [109.2, 11.6], [109.4, 13.5], [108.7, 15.3], [106.7, 17.4], [105.7, 18.9], [106.6, 20.3], [108, 21.5], [109.7, 21.5], [110.4, 20.3], [111.2, 21.5], [113.4, 22.3], [114.3, 22.5], [116.6, 23.2], [118.6, 24.6], [119.6, 26], [120.3, 27.5], [121.8, 29.6], [121.9, 30.9], [120.9, 32.6], [119.4, 34.5], [120.5, 36.2], [122.5, 37], [121.7, 37.5], [119.3, 37.2], [118.9, 38.4], [117.8, 38.9], [118.9, 39.2], [121.2, 40.8], [121.5, 39], [122.5, 39.8], [124.3, 39.9], [125.3, 39.5], [125, 38], [126.7, 37], [126.3, 35], [126.6, 34.4], [129, 35.1], [129.5, 36.5], [128.5, 38.5], [127.5, 39.8], [129.7, 40.9], [129.8, 42.4], [131, 42.6], [133, 42.8], [135.5, 43.7], [138, 46], [140, 48], [88, 48]],
  seas: [],
  islands: [
    [[130.9, 34], [132.3, 34.3], [133.8, 34.5], [135.2, 34.6], [135.4, 33.6], [136.8, 34.4], [137.3, 34.6], [138.6, 34.7], [139.8, 35], [140.8, 35.7], [140.6, 36.9], [141, 38.3], [141.6, 39.5], [141.4, 41.4], [140.3, 41.2], [139.9, 40], [140, 39], [139.4, 38.1], [138.5, 37.4], [137, 37], [136.8, 36.4], [135.9, 35.6], [133.2, 35.5], [131.7, 34.7]],
    [[129.6, 33.3], [130.8, 33.9], [131.9, 33.3], [131.4, 31.4], [130.3, 31.1], [130.2, 32.6]], [[132.4, 33.4], [134, 34.2], [134.7, 33.8], [133.1, 32.8]],
    [[140, 41.6], [141.2, 41.8], [143.3, 42], [145.5, 43.3], [142, 45.4], [141.4, 43.5]], [[120.2, 22.6], [120.9, 21.9], [121.8, 24.5], [121.5, 25.3], [120.5, 24.2]],
    [[108.7, 19.2], [110, 20.1], [111, 19.6], [109.6, 18.2]],
    [[119.8, 16.3], [120.6, 18.5], [122.2, 18.5], [122, 17], [121.6, 15.7], [124, 13.8], [123.8, 13], [122.6, 13.9], [121.7, 14.1], [120.6, 13.9], [120.6, 14.6]],
    [[122, 7], [124, 7.4], [125.4, 9.8], [126.5, 7.3], [125.4, 5.6], [123.6, 7.8]], [[123.5, 10.5], [125, 11], [124.8, 12.5], [123.8, 11.3]],
    [[109, 1.5], [109.6, -1], [110.2, -2.9], [114.6, -3.8], [116.2, -3.6], [116.6, -1], [118, 1], [119, 5], [117.2, 7], [116, 6.8], [115.3, 5.2], [113, 3.1], [111.3, 2.7]],
    [[95.3, 5.6], [97.5, 5.2], [100.2, 2], [103.4, -1], [106, -3], [105.9, -5.8], [104.5, -5.9], [102.2, -4], [100.5, -1], [98.7, 1.7], [96.5, 3.8]],
    [[105.2, -6.8], [106, -5.9], [108.5, -6.4], [110.8, -6.4], [112.6, -6.9], [114.4, -7.7], [114.6, -8.6], [111, -8.2], [108, -7.8]],
    [[119.4, -5.5], [120.4, -5.6], [120.3, -2.9], [121.5, -4.6], [123.2, -4.5], [121.9, -1.8], [123.3, -0.9], [121, -0.9], [120.6, 0.5], [124.9, 1.6], [124.3, 0.4], [120.1, 0.3], [119.8, -1], [118.8, -3], [119.6, -3.5]],
    [[131, -1.4], [134, -0.8], [136.5, -2.2], [138.5, -1.7], [141, -2.6], [145.8, -4.6], [147.5, -6.2], [147.8, -8], [150.2, -10.6], [147, -10], [146, -8.2], [144, -7.6], [143.4, -9], [141, -9.1], [139, -8.1], [138, -5.5], [135, -4.3], [133, -4.1], [132, -2.8]],
    [[130, -12.5], [131, -11.3], [132.6, -11.5], [135.5, -12], [136.8, -12.2], [136, -13.3], [135.5, -15], [137.5, -16.2], [139.4, -17.4], [141, -16.5], [141.6, -12.6], [142.5, -10.7], [143.6, -14], [145.3, -15], [146, -18], [146, -20], [120, -20], [122, -18], [125, -15], [127, -14], [129.6, -14.9]],
    [[159.4, -9.2], [160.8, -9.6], [160.8, -10], [159.6, -9.8]], [[127.6, 26.0], [128.3, 26.8], [127.9, 26.9]], [[141.2, 24.7], [141.4, 24.8], [141.3, 24.9]],
  ] };
const THEATERS = { eu: EU, pac: PAC };
const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const isLand = (T, lon, lat) => T.islands.some(p => inPoly(lon, lat, p)) || (inPoly(lon, lat, T.base) && !T.seas.some(p => inPoly(lon, lat, p)));

export function campaignBattles(nation) { return BATTLES.filter(b => b.allies.includes(nation) || b.axis.includes(nation)); }

export class CampaignMap {
  constructor(canvas, save, onPick) {
    this.cv = canvas; this.x = canvas.getContext('2d'); this.save = save; this.onPick = onPick; this.t = 0; this.hover = null;
    this.list = campaignBattles(save.nation); const next = this.next();
    this.theater = next ? next.theater : this.list[0]?.theater || 'eu';
    this.bind(); this.resize(); this.loop = () => { if (!this.alive) return; this.t += 0.016; this.draw(); requestAnimationFrame(this.loop); }; this.alive = true; this.loop();
  }
  next() { return this.list.find(b => !this.save.done.includes(b.id)); }
  stop() { this.alive = false; removeEventListener('resize', this._rs); }
  bind() { this._rs = () => this.resize(); addEventListener('resize', this._rs);
    this.cv.onpointermove = (e) => { this.hover = this.hit(e.clientX, e.clientY); this.cv.style.cursor = this.hover ? 'pointer' : 'default'; this.tip(e); };
    this.cv.onclick = (e) => { const tab = this.tabHit(e.clientX, e.clientY); if (tab) { this.theater = tab; this.cache = null; return; } const b = this.hit(e.clientX, e.clientY); if (b) this.onPick(b, this.state(b)); }; }
  tip(e) { const t = document.getElementById('mapTip'), b = this.hover; if (!b) { t.style.display = 'none'; return; } const st = this.state(b);
    t.innerHTML = `<b>${b.name}</b><div class="date">${b.date} · ${b.place}</div><div>${b.text}</div><div class="st ${st}">${st === 'done' ? 'Won' : st === 'next' ? 'Next battle. Click to read your orders.' : 'Win the battles before this one first'}</div>`;
    t.style.display = 'block'; t.style.left = Math.min(innerWidth - 300, e.clientX + 14) + 'px'; t.style.top = Math.min(innerHeight - 160, e.clientY + 14) + 'px'; }
  state(b) { return this.save.done.includes(b.id) ? 'done' : this.next() === b ? 'next' : 'locked'; }
  resize() { const d = Math.min(2, devicePixelRatio || 1); this.dpr = d; this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; this.cv.style.width = innerWidth + 'px'; this.cv.style.height = innerHeight + 'px'; this.cache = null; }
  proj(lon, lat) { const T = THEATERS[this.theater], W = innerWidth, H = innerHeight - 70, ax = (T.lon[1] - T.lon[0]), ay = (T.lat[1] - T.lat[0]) * 1.25; const s = Math.min(W / ax, H / ay), ox = (W - ax * s) / 2, oy = 70 + (H - ay * s) / 2;
    return { x: ox + (lon - T.lon[0]) * s, y: oy + (T.lat[1] - lat) * 1.25 * s, s }; }
  unproj(x, y) { const T = THEATERS[this.theater], W = innerWidth, H = innerHeight - 70, ax = (T.lon[1] - T.lon[0]), ay = (T.lat[1] - T.lat[0]) * 1.25; const s = Math.min(W / ax, H / ay), ox = (W - ax * s) / 2, oy = 70 + (H - ay * s) / 2; return [T.lon[0] + (x - ox) / s, T.lat[1] - (y - oy) / s / 1.25]; }
  hit(x, y) { for (const b of this.list) { if (b.theater !== this.theater) continue; const p = this.proj(b.lon, b.lat); if (Math.hypot(p.x - x, p.y - y) < 20) return b; } return null; }
  tabs() { const th = [...new Set(this.list.map(b => b.theater))]; return th.length > 1 ? th : []; }
  tabHit(x, y) { const tabs = this.tabs(); for (let i = 0; i < tabs.length; i++) { const tx = innerWidth / 2 - tabs.length * 80 + i * 160; if (x > tx && x < tx + 150 && y > 76 && y < 106) return tabs[i]; } return null; }
  owner(lon, lat) { // each land hex is held by whoever holds the nearest battle site right now
    let best = null, bd = 1e9; for (const b of this.list) { if (b.theater !== this.theater) continue; const d = (b.lon - lon) ** 2 + (b.lat - lat) ** 2; if (d < bd) { bd = d; best = b; } }
    if (!best || bd > 60) return null; const my = this.save.side, done = this.save.done.includes(best.id);
    const holder = done ? my : (best.attacker === 'allies' ? 'axis' : 'allies'); return { side: holder, d: bd }; }
  bake() { const cv = document.createElement('canvas'); cv.width = this.cv.width; cv.height = this.cv.height; const x = cv.getContext('2d'), d = this.dpr; x.scale(d, d);
    const g = x.createLinearGradient(0, 0, 0, innerHeight); g.addColorStop(0, '#1e3442'); g.addColorStop(1, '#14242e'); x.fillStyle = g; x.fillRect(0, 0, innerWidth, innerHeight);
    const T = THEATERS[this.theater], p0 = this.proj(T.lon[0], T.lat[1]), p1 = this.proj(T.lon[1], T.lat[0]), cols = innerWidth < 700 ? 44 : 64, r = (p1.x - p0.x) / cols / Math.sqrt(3), hw = Math.sqrt(3) * r;
    const rows = Math.ceil((p1.y - p0.y) / (r * 1.5)) + 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols + 1; i++) { const cx = p0.x + i * hw + (j % 2 ? hw / 2 : 0), cy = p0.y + j * r * 1.5; const [lon, lat] = this.unproj(cx, cy);
      let land = isLand(T, lon, lat); if (!land && this.list.some(b => b.theater === this.theater && Math.hypot(b.lon - lon, b.lat - lat) < 0.8)) land = true;
      x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * r * 0.97, cy + Math.sin(a) * r * 0.97); } x.closePath();
      if (land) { const desert = this.theater === 'eu' ? lat < 33.5 : false, snow = lat > 57, jungle = this.theater === 'pac' && lat < 26; let base = desert ? [196, 172, 118] : snow ? [178, 186, 180] : jungle ? [72, 104, 58] : [104, 116, 70];
        const n = (Math.sin(lon * 1.7) * Math.cos(lat * 2.1) + 1) * 0.08; base = base.map(v => v * (0.92 + n));
        const o = this.owner(lon, lat); if (o) { const tint = o.side === 'allies' ? [70, 110, 170] : [170, 70, 60], k = 0.32 * Math.max(0.3, 1 - o.d / 60); base = base.map((v, q) => v * (1 - k) + tint[q] * k); }
        x.fillStyle = `rgb(${base.map(v => v | 0).join(',')})`; x.fill(); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; x.stroke(); }
      else { x.strokeStyle = 'rgba(255,255,255,.03)'; x.stroke(); } }
    x.fillStyle = 'rgba(239,230,207,.5)'; x.font = 'italic 13px Georgia,serif'; const labels = this.theater === 'eu' ? [['ATLANTIC OCEAN', -10, 46], ['MEDITERRANEAN SEA', 16, 35], ['BLACK SEA', 34, 43.5], ['NORTH SEA', 2.5, 56]] : [['PACIFIC OCEAN', 150, 20], ['SOUTH CHINA SEA', 113, 13], ['CORAL SEA', 152, -13], ['SEA OF JAPAN', 134, 40]];
    for (const [t, lo, la] of labels) { const p = this.proj(lo, la); x.fillText(t, p.x - x.measureText(t).width / 2, p.y); }
    this.cache = cv; }
  draw() { const x = this.x, d = this.dpr; if (!this.cache) this.bake(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.cache, 0, 0); x.setTransform(d, 0, 0, d, 0, 0);
    const list = this.list.filter(b => b.theater === this.theater), next = this.next();
    x.setLineDash([6, 6]); x.strokeStyle = 'rgba(239,230,207,.55)'; x.lineWidth = 2; x.beginPath(); list.forEach((b, i) => { const p = this.proj(b.lon, b.lat); i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); }); x.stroke(); x.setLineDash([]);
    for (const b of list) { const p = this.proj(b.lon, b.lat), st = this.state(b), hov = this.hover === b;
      if (st === 'next') { const k = (Math.sin(this.t * 3) + 1) / 2; x.strokeStyle = `rgba(217,164,65,${0.4 + k * 0.5})`; x.lineWidth = 3; x.beginPath(); x.arc(p.x, p.y, 16 + k * 6, 0, 7); x.stroke(); }
      x.fillStyle = st === 'done' ? (this.save.side === 'allies' ? '#3d6aa8' : '#a83d32') : st === 'next' ? '#d9a441' : '#55574a'; x.strokeStyle = '#111'; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, hov ? 13 : 11, 0, 7); x.fill(); x.stroke();
      x.fillStyle = '#fff'; x.font = 'bold 12px Georgia,serif'; x.textAlign = 'center'; x.fillText(st === 'done' ? '✓' : st === 'next' ? '★' : '·', p.x, p.y + 4);
      x.font = (hov || st === 'next' ? 'bold ' : '') + '13px Georgia,serif'; x.fillStyle = st === 'locked' ? 'rgba(239,230,207,.6)' : '#efe6cf'; x.shadowColor = '#000'; x.shadowBlur = 4; x.fillText(b.name, p.x, p.y - 18); x.font = '11px Georgia,serif'; x.fillText(String(b.year), p.x, p.y + 28); x.shadowBlur = 0; x.textAlign = 'left'; }
    const tabs = this.tabs(); tabs.forEach((t, i) => { const tx = innerWidth / 2 - tabs.length * 80 + i * 160; x.fillStyle = t === this.theater ? 'rgba(75,83,32,.95)' : 'rgba(30,32,24,.85)'; x.fillRect(tx, 76, 150, 30); x.strokeStyle = '#c3b091'; x.strokeRect(tx + 0.5, 76.5, 149, 29); x.fillStyle = '#efe6cf'; x.font = '14px Georgia,serif'; x.textAlign = 'center'; x.fillText(t === 'eu' ? 'Europe & Africa' : 'Asia & Pacific', tx + 75, 96); x.textAlign = 'left'; });
    if (!next) { x.fillStyle = '#efe6cf'; x.font = 'bold 22px Georgia,serif'; x.textAlign = 'center'; x.fillText('Campaign complete. Replay any battle from Quick Battle.', innerWidth / 2, innerHeight - 30); x.textAlign = 'left'; }
  }
}
