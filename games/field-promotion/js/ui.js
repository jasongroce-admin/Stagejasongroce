// Battle controls: camera, selection, orders, building placement, HUD panel and minimap.
import * as THREE from 'three';
import { NATIONS, UNITS, BUILDINGS, TECH, BUILD_MENU, UNIT_TAB, CAMP } from './data.js';
import { Icons } from './icons.js';
import { HALF, SIZE } from './world.js';
import * as M from './models.js';

const $ = (id) => document.getElementById(id);
const fmtCost = (c) => ['food', 'wood', 'ammo', 'fuel'].filter(k => c[k]).map(k => `<i class="ic ${k}"></i>${c[k]}`).join(' ');
const BKEY = { berm: 'X', farm: 'F', depot: 'P', supply: 'U', barracks: 'K', motor: 'M', workshop: 'W', hospital: 'O', signals: 'J', airfield: 'I', sandbags: 'G', wire: 'Z', tower: 'T', bunker: 'N', tanktrap: 'C', atgun: 'Y', mortar: 'E', flak: 'L', pillbox: 'Q', howitzer: 'H', hq: 'V' };
const GRID = ['Q', 'W', 'E', 'R', 'T', 'Y'];
const ROLE = { worker: 'ENG', rifle: 'RIF', mg: 'MG', at: 'AT', sniper: 'SNP', flamer: 'FLM', officer: 'CO', jeep: 'JEEP', ht: 'HT', tank: 'TANK', heavy: 'HVY', arty: 'GUN', fighter: 'AIR' };

export class BattleUI {
  constructor(game, renderer, camera, sound) {
    this.g = game; this.r = renderer; this.cam = camera; this.snd = sound; this.el = renderer.domElement;
    const p = game.world.pBase; this.t = new THREE.Vector3(p.x, 0, p.z - 22); this.dist = 72; this.yaw = 0; this.pitch = 0.95;
    this.keys = {}; this.mouse = { x: 0, y: 0, in: false }; this.mode = null; this.place = null; this.menu = 'main'; this.lastClick = 0; this.alerts = []; this.speed = 1; this.paused = false;
    this.overlay = document.createElement('canvas'); this.overlay.id = 'overlay'; $('gl').appendChild(this.overlay); this.ox = this.overlay.getContext('2d');
    this.mini = $('mini'); this.mx = this.mini.getContext('2d'); this.bakeMini(); this.icons = new Icons(game); this.tab = 'base';
    this.bind(); this.resize(); this.panelT = 0; this.miniT = 0; this.selKey = '';
    game.hooks.ping = (x, z) => { this.alerts.push({ x, z, t: 0 }); this.lastAlert = { x, z }; };
    $('helpText').innerHTML = HELP;
  }
  // ---------- camera ----------
  updateCamera(dt) {
    const k = this.keys, sp = this.dist * 0.9 * dt; let mx = 0, mz = 0;
    if (k.ArrowLeft) mx -= 1; if (k.ArrowRight) mx += 1; if (k.ArrowUp) mz -= 1; if (k.ArrowDown) mz += 1;
    // edge scrolling like AoE and Warcraft II: the deeper into the edge band, the faster
    if (this.mouse.in && !this.drag && !this.pan && !this.miniDrag && this.edgeOn !== false) { const e = this.mouse.ui ? 7 : Math.max(24, Math.min(48, innerHeight * 0.04)), W = innerWidth, H = innerHeight, x = this.mouse.x, y = this.mouse.y;
      const f = (d) => Math.min(1, Math.max(0, (e - d) / e)) * 0.6 + 0.4; if (x < e) mx -= f(x); if (x > W - 1 - e) mx += f(W - 1 - x); if (y < e) mz -= f(y); if (y > H - 1 - e) mz += f(H - 1 - y); }
    if (mx || mz) { this.edgeT = Math.min(1, (this.edgeT || 0) + dt * 2.5); } else this.edgeT = 0;
    const acc = 0.55 + 0.9 * (this.edgeT || 0), c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.t.x += (mx * c + mz * s) * sp * acc * 1.5; this.t.z += (-mx * s + mz * c) * sp * acc * 1.5;
    this.t.x = Math.max(-HALF + 10, Math.min(HALF - 10, this.t.x)); this.t.z = Math.max(-HALF + 10, Math.min(HALF - 10, this.t.z));
    const gh = Math.max(0, this.g.world.h(this.t.x, this.t.z)); this.t.y += (gh - this.t.y) * Math.min(1, dt * 4);
    const d = this.dist, cp = Math.cos(this.pitch); this.cam.position.set(this.t.x + Math.sin(this.yaw) * d * cp, this.t.y + d * Math.sin(this.pitch), this.t.z + Math.cos(this.yaw) * d * cp); this.cam.lookAt(this.t);
    this.g.view.follow(this.t, d); this.g.view.fx.setScale(innerHeight * 0.9 / Math.tan(this.cam.fov * Math.PI / 360) * 0.5);
  }
  centerOn(x, z) { this.t.x = x; this.t.z = z + 0; }
  // ---------- picking ----------
  ray(sx, sy) { const v = new THREE.Vector3((sx / innerWidth) * 2 - 1, -(sy / innerHeight) * 2 + 1, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return v; }
  ground(sx, sy) { const d = this.ray(sx, sy), o = this.cam.position.clone(), w = this.g.world; let t = 0, prev = 0;
    for (let i = 0; i < 400; i++) { t += 1.5; const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < w.h(x, z)) { let a = prev, b = t; for (let j = 0; j < 10; j++) { const m = (a + b) / 2; if (o.y + d.y * m < w.h(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return new THREE.Vector3(o.x + d.x * b, 0, o.z + d.z * b); } prev = t; }
    return null; }
  screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z }; }
  pick(sx, sy) { const g = this.g; let best = null, bd = 1e9; const gp = this.ground(sx, sy);
    for (const e of g.ents) { if (e.gone || (e.dead && e !== g.officer) || e.dead) continue; if (e.side === 'e' && !g.canSee('p', e)) continue; if ((e.cls === 'res' || e.cls === 'loot') && !g.world.explored(e.x, e.z)) continue;
      if (e.cls === 'bldg' || e.cls === 'res') { if (gp && Math.abs(gp.x - e.x) < e.r + 0.5 && Math.abs(gp.z - e.z) < e.r + 0.5) { const d = 40; if (d < bd) { bd = d; best = e; } } continue; }
      const h = e.kind === 'inf' ? 1 : e.kind === 'air' ? 0 : 1.2, s = this.screen(e.x, e.y + h, e.z), dd = Math.hypot(s.x - sx, s.y - sy);
      const rad = Math.max(16, e.r * innerHeight / (this.dist * 0.9)); if (dd < rad && dd < bd) { bd = dd; best = e; } }
    return best; }
  // ---------- input ----------
  bind() {
    const el = this.el;
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', e => this.down(e)); addEventListener('pointermove', this._mv = e => this.move(e)); document.addEventListener('mouseenter', () => this.mouse.in = true); addEventListener('pointerup', this._up = e => this.up(e));
    el.addEventListener('wheel', e => { e.preventDefault(); this.dist = Math.max(28, Math.min(175, this.dist * (1 + Math.sign(e.deltaY) * 0.12))); }, { passive: false });
    addEventListener('keydown', this._kd = e => this.key(e, true)); addEventListener('keyup', this._ku = e => this.key(e, false));
    addEventListener('resize', this._rs = () => this.resize());
    // if the cursor leaves the window through an edge, keep scrolling that way until it comes back
    document.addEventListener('mouseleave', (e) => { const near = e.clientX <= 2 || e.clientY <= 2 || e.clientX >= innerWidth - 3 || e.clientY >= innerHeight - 3; if (near) { this.mouse.x = Math.max(0, Math.min(innerWidth - 1, e.clientX)); this.mouse.y = Math.max(0, Math.min(innerHeight - 1, e.clientY)); } else this.mouse.in = false; });
    addEventListener('blur', this._bl = () => { this.mouse.in = false; this.keys = {}; });
    this.mini.addEventListener('pointerdown', e => { e.preventDefault(); const r = this.mini.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * SIZE - HALF, z = (e.clientY - r.top) / r.height * SIZE - HALF;
      if (e.button === 2 && this.g.sel.some(u => u.side === 'p' && u.cls === 'unit')) this.g.order(this.mine(), this.mode === 'amove' ? 'amove' : 'move', { x, z }); else { this.centerOn(x, z); this.miniDrag = true; } });
    this.mini.addEventListener('pointermove', e => { if (!this.miniDrag) return; const r = this.mini.getBoundingClientRect(); this.centerOn((e.clientX - r.left) / r.width * SIZE - HALF, (e.clientY - r.top) / r.height * SIZE - HALF); });
    addEventListener('pointerup', () => this.miniDrag = false); this.mini.addEventListener('contextmenu', e => e.preventDefault());
    // touch: pinch zoom and two-finger pan
    this.touches = new Map();
    $('cmds').addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (b) { this.snd.resume(); this.command(b.dataset.c); } });
    $('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { this.tab = b.dataset.tab; this.sideKey = ''; this.snd.play('click'); this.sidebar(); } };
    $('tabGrid').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { this.snd.resume(); this.command(b.dataset.c, true); this.sideKey = ''; } };
    $('tabGrid').oncontextmenu = e => { e.preventDefault(); const b = e.target.closest('[data-c]'); if (!b) return; const [k, key] = b.dataset.c.split(':'); if (k !== 'train') return; for (const bb of this.g.ents) if (bb.side === 'p' && bb.cls === 'bldg' && !bb.gone) { const i = bb.queue.map(q => q.type).lastIndexOf(key); if (i >= 0) { this.g.cancel(bb, i); this.sideKey = ''; return; } } };
    $('tabGrid').onpointerover = e => { const b = e.target.closest('[data-c]'); this.tip(b ? b.dataset.c : null, b); }; $('tabGrid').onpointerout = () => this.tip(null);
    $('cards').onclick = e => { const c = e.target.closest('[data-card]'); const q = e.target.closest('[data-q]'); if (q) { this.g.cancel(this.g.sel[0], +q.dataset.q); this.panelT = 0; return; } if (!c) return; const u = this.cardList[+c.dataset.card]; if (!u) return; if (e.shiftKey) this.g.sel = this.g.sel.filter(s => s !== u); else if (e.ctrlKey || e.metaKey) this.g.sel = this.g.sel.filter(s => s.type === u.type); else { this.g.sel = [u]; if (e.detail > 1) this.centerOn(u.x, u.z); } this.panelT = 0; this.selKey = ''; };
    $('cmds').addEventListener('pointerover', e => { const b = e.target.closest('button[data-c]'); this.tip(b ? b.dataset.c : null, b); });
    $('cmds').addEventListener('pointerout', () => this.tip(null));
  }
  dispose() { removeEventListener('pointermove', this._mv); removeEventListener('pointerup', this._up); removeEventListener('keydown', this._kd); removeEventListener('keyup', this._ku); removeEventListener('resize', this._rs); this.overlay.remove(); this.icons.dispose(); }
  mine() { return this.g.sel.filter(u => u.side === 'p' && u.cls === 'unit' && !u.dead); }
  down(e) {
    this.snd.resume(); if (e.pointerType === 'touch') return this.tdown(e);
    this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.in = true;
    if (e.button === 1 || (e.button === 0 && e.altKey)) { this.pan = { x: e.clientX, y: e.clientY, t: this.t.clone(), yaw: this.yaw, rot: e.altKey && e.button === 1 }; e.preventDefault(); return; }
    if (e.button === 2) { if (this.place || this.mode) { this.place = null; this.mode = null; this.ghost && (this.ghost.visible = false); return; } this.rightClick(e.clientX, e.clientY, e.shiftKey); return; }
    if (e.button === 0) {
      if (this.place) { this.tryPlace(e.shiftKey); return; }
      if (this.mode === 'amove') { const gp = this.ground(e.clientX, e.clientY); const t = this.pick(e.clientX, e.clientY); if (t && t.side === 'e') this.g.order(this.mine(), 'attack', null, t); else if (gp) this.g.order(this.mine(), 'amove', gp, null, e.shiftKey); if (!e.shiftKey) this.mode = null; this.voice('attack'); return; }
      if (this.mode === 'strike') { const gp = this.ground(e.clientX, e.clientY); if (gp && this.g.airstrike(gp.x, gp.z)) this.mode = null; return; }
      if (this.mode === 'rally') { const gp = this.ground(e.clientX, e.clientY), t = this.pick(e.clientX, e.clientY); for (const b of this.g.sel) if (b.cls === 'bldg') b.rally = t && (t.cls === 'res' || t.d?.farm) ? { node: t, x: t.x, z: t.z } : gp; this.mode = null; return; }
      this.drag = { x: e.clientX, y: e.clientY, x2: e.clientX, y2: e.clientY, shift: e.shiftKey, ctrl: e.ctrlKey };
    }
  }
  move(e) {
    if (e.pointerType === 'touch') return this.tmove(e);
    this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.in = true; this.mouse.ui = !!e.target?.closest?.('#sidebar,#panel,#topbar,#tooltip');
    if (this.pan) { if (this.pan.rot) { this.yaw = this.pan.yaw - (e.clientX - this.pan.x) * 0.006; } else { const k = this.dist / innerHeight * 1.6, c = Math.cos(this.yaw), s = Math.sin(this.yaw), dx = -(e.clientX - this.pan.x) * k, dz = -(e.clientY - this.pan.y) * k; this.t.x = this.pan.t.x + dx * c + dz * s; this.t.z = this.pan.t.z - dx * s + dz * c; } return; }
    if (this.drag) { this.drag.x2 = e.clientX; this.drag.y2 = e.clientY; }
  }
  up(e) {
    if (e.pointerType === 'touch') return this.tup(e);
    if (this.pan) { this.pan = null; return; }
    const d = this.drag; if (!d) return; this.drag = null; $('selbox').style.display = 'none';
    if (Math.abs(d.x2 - d.x) < 6 && Math.abs(d.y2 - d.y) < 6) this.clickSelect(d.x, d.y, d.shift, d.ctrl); else this.boxSelect(d, d.shift);
  }
  clickSelect(x, y, shift, ctrl) { const g = this.g, t = this.pick(x, y), now = performance.now(), dbl = now - this.lastClick < 320 && t && this.lastPick === t; this.lastClick = now; this.lastPick = t;
    if (!t) { if (!shift) g.sel = []; this.panelT = 0; return; }
    if ((dbl || ctrl) && t.side === 'p') { const same = g.ents.filter(e => e.type === t.type && e.side === 'p' && !e.dead && !e.gone && this.onScreen(e)); g.sel = same; }
    else if (shift && t.side === 'p' && g.sel.every(s => s.side === 'p')) { g.sel = g.sel.includes(t) ? g.sel.filter(s => s !== t) : [...g.sel, t]; }
    else g.sel = [t];
    this.menu = 'main'; this.panelT = 0; if (t.side === 'p' && t.cls === 'unit') this.voice('select', t); }
  onScreen(e) { const s = this.screen(e.x, e.y, e.z); return s.z < 1 && s.x > 0 && s.y > 0 && s.x < innerWidth && s.y < innerHeight; }
  boxSelect(d, shift) { const x0 = Math.min(d.x, d.x2), x1 = Math.max(d.x, d.x2), y0 = Math.min(d.y, d.y2), y1 = Math.max(d.y, d.y2); const g = this.g;
    let got = g.ents.filter(e => e.side === 'p' && e.cls === 'unit' && !e.dead && !e.gone && (() => { const s = this.screen(e.x, e.y + 1, e.z); return s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1 && s.z < 1; })());
    if (got.some(u => u.type !== 'worker')) got = got.filter(u => u.type !== 'worker'); // army first, like most RTS games
    g.sel = shift ? [...new Set([...g.sel.filter(s => s.side === 'p'), ...got])] : got; this.menu = 'main'; this.panelT = 0; if (got[0]) this.voice('select', got[0]); }
  rightClick(x, y, shift) {
    const g = this.g, units = this.mine(), t = this.pick(x, y), gp = this.ground(x, y);
    if (units.length) { if (t && t.side === 'e') { g.order(units, 'attack', null, t); this.voice('attack'); }
      else if (t && (t.cls === 'res' || (t.cls === 'bldg' && t.side === 'p' && (t.d.farm || t.built < 1)))) { g.order(units, 'move', gp, t, shift); this.voice('work'); }
      else if (t && t.cls === 'loot') { g.order(units, 'move', { x: t.x, z: t.z }, null, shift); this.voice('move'); }
      else if (gp) { g.order(units, this.mode === 'amove' ? 'amove' : 'move', gp, null, shift); this.voice('move'); } return; }
    const bs = g.sel.filter(b => b.cls === 'bldg' && b.side === 'p' && b.d.trains); if (bs.length && gp) { for (const b of bs) b.rally = t && (t.cls === 'res' || t.d?.farm) ? { node: t, x: t.x, z: t.z } : { x: gp.x, z: gp.z }; g.view.marker(gp.x, gp.z, 'move'); }
  }
  // touch
  tdown(e) { this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }); if (this.touches.size === 2) { const [a, b] = [...this.touches.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: this.dist }; }
    if (this.touches.size === 1) { this.tpan = { x: e.clientX, y: e.clientY, t: this.t.clone() }; this.lpT = setTimeout(() => { if (this.tpan && !this.tpan.moved) { this.tbox = { x: e.clientX, y: e.clientY, x2: e.clientX, y2: e.clientY }; this.tpan = null; navigator.vibrate?.(20); } }, 450); } }
  tmove(e) { const t = this.touches.get(e.pointerId); if (!t) return; t.x = e.clientX; t.y = e.clientY;
    if (this.touches.size === 2 && this.pinch) { const [a, b] = [...this.touches.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); this.dist = Math.max(28, Math.min(175, this.pinch.dist * this.pinch.d / Math.max(20, d))); return; }
    if (this.tbox) { this.tbox.x2 = e.clientX; this.tbox.y2 = e.clientY; this.drag = { ...this.tbox }; return; }
    if (this.tpan) { const dx0 = e.clientX - this.tpan.x, dy0 = e.clientY - this.tpan.y; if (Math.hypot(dx0, dy0) > 10) this.tpan.moved = true; if (this.tpan.moved) { const k = this.dist / innerHeight * 1.6, c = Math.cos(this.yaw), s = Math.sin(this.yaw), dx = -dx0 * k, dz = -dy0 * k; this.t.x = this.tpan.t.x + dx * c + dz * s; this.t.z = this.tpan.t.z - dx * s + dz * c; } } }
  tup(e) { const t = this.touches.get(e.pointerId); this.touches.delete(e.pointerId); clearTimeout(this.lpT); if (this.touches.size < 2) this.pinch = null;
    if (this.tbox) { const d = this.tbox; this.tbox = null; this.drag = null; $('selbox').style.display = 'none'; this.boxSelect(d, false); return; }
    if (this.tpan && !this.tpan.moved && t && performance.now() - t.t < 450) { const x = e.clientX, y = e.clientY;
      if (this.place) { this.mouse.x = x; this.mouse.y = y; this.updateGhost(); this.tryPlace(false); }
      else if (this.mode) { this.down({ button: 0, clientX: x, clientY: y, shiftKey: false, pointerType: 'mouse' }); }
      else { const p = this.pick(x, y); if (p && (p.side === 'p' && !(this.mine().length && (p.d?.farm || p.built < 1)))) this.clickSelect(x, y, false, false); else if (this.mine().length || this.g.sel.some(b => b.cls === 'bldg')) this.rightClick(x, y, false); else this.clickSelect(x, y, false, false); } }
    this.tpan = null; }
  key(e, down) {
    if (e.target?.tagName === 'INPUT') return; const k = e.key; this.keys[k] = down; if (!down) return;
    const g = this.g;
    if (k === 'Escape') { if (this.place || this.mode) { this.place = null; this.mode = null; if (this.ghost) this.ghost.visible = false; } else if (this.menu !== 'main') { this.menu = 'main'; this.panelT = 0; } else this.onPause?.(); return; }
    if (k === 'Pause' || k === 'F10') { e.preventDefault?.(); this.onPause?.(); return; }
    if (/^[0-9]$/.test(k)) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); g.groups[k] = g.sel.filter(s => s.side === 'p'); this.toastLocal(`Group ${k} set`); } else { const grp = (g.groups[k] || []).filter(u => !u.dead && !u.gone); if (grp.length) { const now = performance.now(); if (this.lastGroup === k && now - this.lastGroupT < 400) this.centerOn(grp[0].x, grp[0].z); this.lastGroup = k; this.lastGroupT = now; g.sel = grp; this.panelT = 0; } } return; }
    if (k === '.') { const idle = g.ents.filter(u => u.side === 'p' && u.type === 'worker' && !u.dead && !u.gone && !u.order); if (idle.length) { this.idleI = ((this.idleI || 0) + 1) % idle.length; const u = idle[this.idleI]; g.sel = [u]; this.centerOn(u.x, u.z); this.panelT = 0; } else this.toastLocal('No idle engineers'); return; }
    if (k === ' ') { e.preventDefault(); if (this.lastAlert) this.centerOn(this.lastAlert.x, this.lastAlert.z); else if (g.sel[0]) this.centerOn(g.sel[0].x, g.sel[0].z); return; }
    if (k === 'h' && !this.cmdKeys?.H) { const hq = g.ents.find(b => b.side === 'p' && b.type === 'hq' && !b.gone); if (hq) { g.sel = [hq]; this.centerOn(hq.x, hq.z); this.panelT = 0; } return; }
    if (k === 'Delete' && g.sel.length === 1 && g.sel[0].side === 'p' && g.sel[0].cls === 'bldg' && g.sel[0].built < 1) { const b = g.sel[0]; g.pay('p', b.d.cost, -0.75); g.remove(b); g.sel = []; return; }
    if (k === '[') this.yaw += 0.2; if (k === ']') this.yaw -= 0.2; if (k === 'Home') this.yaw = 0;
    const up = k.toUpperCase(); const c = this.cmdKeys?.[up]; if (c) { e.preventDefault(); this.command(c); }
  }
  voice(kind, u) { const L = { select: ['Yes sir?', 'Sir?', 'Orders?', 'Ready.'], move: ['Moving out.', 'On our way.', 'Yes sir.', 'Right away.'], attack: ['Engaging!', 'Open fire!', 'Attack!'], work: ['On it.', 'Getting to work.', 'Yes sir.'] }[kind]; if (L && Math.random() < 0.5) this.g.hooks.say?.(L[(Math.random() * L.length) | 0]); }
  // ---------- commands from panel buttons / hotkeys ----------
  command(c) {
    const g = this.g, [kind, key] = c.split(':'); this.snd.play('click');
    if (kind === 'menu') { this.tab = 'base'; this.sideKey = ''; this.sidebar(); return; }
    if (kind === 'build') { const w = g.why('p', 'bldg', key); if (w) { this.toastLocal(w); return; } this.place = key; this.makeGhost(key); return; }
    if (kind === 'train') { const can = (b) => b.cls === 'bldg' && b.side === 'p' && !b.gone && b.built >= 1 && (b.d.trains?.includes(key) || b.d.research?.includes(key)); let bs = g.sel.filter(can); if (!bs.length) bs = g.ents.filter(can); if (!bs.length) { this.toastLocal(this.tileList?.find(t => t.c === c)?.why || 'Nothing can make that yet'); return; } const b = bs.sort((a, c2) => a.queue.length - c2.queue.length)[0]; const w = g.train(b, key); if (w) this.toastLocal(w); this.panelT = 0; return; }
    if (kind === 'unit') { const u = this.mine(); if (key === 'amove') this.mode = 'amove'; else if (key === 'stop') g.order(u, 'stop'); else if (key === 'hold') g.order(u, 'hold'); else if (key === 'rally') g.rally(); else if (key === 'strike') { if (g.strikeCd > 0) this.toastLocal(`Bombers ready in ${Math.ceil(g.strikeCd)}s`); else this.mode = 'strike'; } else if (key === 'idle') { this.key({ key: '.', target: null }, true); } else if (key === 'army') { g.sel = g.ents.filter(e => e.side === 'p' && e.cls === 'unit' && e.type !== 'worker' && !e.dead && !e.gone); } return; }
    if (kind === 'form') { g.formation.p = key; const u = this.mine().filter(x => x.cls === 'unit' && !x.dead); this.panelT = 0; this.cmdKey = '';
      if (u.length > 1) { const d = u.find(x => x.dest && x.order && (x.order.t === 'move' || x.order.t === 'amove'))?.dest; if (d) g.order(u, d.cmd, { x: d.x, z: d.z }); else { const cx = u.reduce((s, x) => s + x.x, 0) / u.length, cz = u.reduce((s, x) => s + x.z, 0) / u.length, r = u[0].rot; const f0 = g.formation.p; if (f0 === 'flankL' || f0 === 'flankR') g.formation.p = 'col'; g.order(u, 'move', { x: cx + Math.sin(r) * 3, z: cz + Math.cos(r) * 3 }); g.formation.p = f0; } }
      this.toastLocal({ wedge: 'Spearhead formation', line: 'Wall formation', flankL: 'Flank left: next move swings out left', flankR: 'Flank right: next move swings out right', col: 'Column formation' }[key]); return; }
    if (kind === 'bld') { if (key === 'rally') this.mode = 'rally'; if (key === 'unload') for (const b of g.sel) if (b.inside?.length) g.eject(b); return; }
  }
  makeGhost(type) { if (this.ghost) this.g.view.scene.remove(this.ghost); const geo = this.g.view.ghostGeo?.(type) || M.buildingModel(type, this.g.side).geo; this.ghostMat = this.ghostMat || new THREE.MeshBasicMaterial({ color: 0x70ff70, transparent: true, opacity: 0.45, depthWrite: false }); this.ghost = new THREE.Mesh(geo, this.ghostMat); this.ghost.rotation.y = Math.PI; this.g.view.scene.add(this.ghost); this.updateGhost(); }
  updateGhost() { if (!this.place || !this.ghost) return; const gp = this.ground(this.mouse.x, this.mouse.y); if (!gp) return; const s = BUILDINGS[this.place].size, snap = (v) => Math.round(v / 2) * 2 + (s / 2 % 2 ? 1 : 0); gp.x = snap(gp.x); gp.z = snap(gp.z);
    this.ghost.visible = true; this.ghost.position.set(gp.x, this.g.world.h(gp.x, gp.z), gp.z); this.ghostOk = this.g.world.canPlace(gp.x, gp.z, s) && this.g.world.explored(gp.x, gp.z); this.ghostMat.color.set(this.ghostOk ? 0x70ff70 : 0xff5050); this.ghostPos = gp; }
  tryPlace(keep) { const g = this.g; if (!this.ghostOk) { this.toastLocal('Cannot build there'); return; } const berm = BUILDINGS[this.place].dozer, can = (u) => berm ? u.type === 'dozer' : u.type === 'worker' || u.type === 'dozer'; const ws = this.mine().filter(can);
    if (!ws.length) { const any = g.ents.filter(u => u.side === 'p' && can(u) && !u.dead && !u.gone).sort((a, b) => (a.x - this.ghostPos.x) ** 2 + (a.z - this.ghostPos.z) ** 2 - (b.x - this.ghostPos.x) ** 2 - (b.z - this.ghostPos.z) ** 2); if (any[0]) ws.push(any[0]); }
    const b = g.placeBuilding('p', this.place, this.ghostPos.x, this.ghostPos.z, ws); if (!b) { this.toastLocal(g.why('p', 'bldg', this.place) || 'Cannot build there'); return; }
    this.voice('work'); if (!keep || g.why('p', 'bldg', this.place)) { this.place = null; this.ghost.visible = false; } }
  // ---------- HUD ----------
  toastLocal(t) { this.g.toast(t, 'info'); }
  name(e) { const g = this.g; return e.cls === 'unit' ? g.unitName(e) : e.cls === 'bldg' ? e.d.name : e.cls === 'res' ? ({ ammo: 'Munitions drop point', fuel: e.id % 2 === 0 ? 'Oil well' : 'Fuel dump', wood: 'Tree' })[e.type] : 'Supply crate'; }
  icon(e) { const I = this.icons; if (!I) return ''; return e.cls === 'unit' ? I.unit(e.type, e.side) : e.cls === 'bldg' ? I.bldg(e.type, e.side) : ''; }
  img(src, cls = '') { return src ? `<img class="${cls}" src="${src}" alt="">` : `<span class="${cls} noimg"></span>`; }
  // C&C style side menu: every unit, building and upgrade you can make, by tab
  tiles() { const g = this.g, nat = NATIONS[g.nat.p], tab = this.tab || 'base', I = this.icons, out = [];
    const own = g.ents.filter(b => b.side === 'p' && b.cls === 'bldg' && !b.gone);
    const makers = (key) => own.filter(b => b.built >= 1 && (b.d.trains?.includes(key) || b.d.research?.includes(key)));
    const queued = (key) => { let n = 0, head = null; for (const b of own) b.queue.forEach((q, i) => { if (q.type === key) { n++; if (i === 0 && (!head || q.t / q.T > head)) head = q.t / q.T; } }); return { n, head }; };
    if (tab === 'base' || tab === 'def') for (const k of BUILD_MENU) { const d = BUILDINGS[k]; if (d.tab !== tab) continue; out.push({ c: 'build:' + k, name: d.name, cost: d.cost, why: g.why('p', 'bldg', k), img: I?.bldg(k), desc: d.desc, time: d.time, key: BKEY[k] }); }
    else if (tab === 'up') { for (const k of Object.keys(TECH)) { if (g.tech.p.has(k)) continue; const d = TECH[k]; const m = makers(k), q = queued(k); out.push({ c: 'train:' + k, name: d.name, cost: d.cost, why: m.length ? g.why('p', 'tech', k) : (q.n ? '' : `Needs a ${k.startsWith('tier') ? 'Command Post' : 'Workshop'}`), img: I?.tech(k), desc: d.desc, time: d.time, q }); } }
    else for (const k of Object.keys(UNITS)) { if (UNIT_TAB[k] !== tab) continue; const d = UNITS[k], m = makers(k), q = queued(k); const where = Object.values(BUILDINGS).find(b => b.trains?.includes(k))?.name; out.push({ c: 'train:' + k, name: nat.names[k], cost: d.cost, why: m.length ? g.why('p', 'unit', k) : `Needs a ${where}`, img: I?.unit(k, 'p'), desc: d.desc, time: d.time, q }); }
    return out; }
  sidebar() { const tiles = this.tiles(), key = (this.tab || 'base') + JSON.stringify(tiles.map(t => [t.c, t.why, t.q?.n, t.q?.head == null ? -1 : Math.floor(t.q.head * 20)]));
    if (key === this.sideKey) return; this.sideKey = key; this.tileList = tiles;
    $('tabGrid').innerHTML = tiles.map(t => `<button class="tile ${t.why ? 'off' : ''}" data-c="${t.c}">${this.img(t.img)}<b>${t.name}</b>${t.q?.n ? `<span class="qn">${t.q.n}</span>` : ''}${t.q?.head != null ? `<i class="prog" style="height:${(1 - t.q.head) * 100}%"></i>` : ''}${t.key ? `<span class="hk">${t.key}</span>` : ''}</button>`).join('');
    for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.tab === (this.tab || 'base')); }
  panel() {
    const g = this.g, sel = g.sel.filter(e => !e.gone && !e.dead && !e.inside); g.sel = sel; const nat = NATIONS[g.nat.p];
    const cmds = []; let info = '', cards = '';
    if (!sel.length) { info = `<div class="nosel"><b>${nat.name} · ${CAMP[g.tier('p') - 1]}</b><br><span>Left-click or drag to select. Right-click to give orders. Build and train from the menu on the right.</span></div>`; cmds.push(['unit:army', 'All army', 'Select every combat unit', 'A'], ['unit:idle', 'Idle engineer', 'Jump to an engineer with nothing to do', '.']); }
    else if (sel.length === 1) { const e = sel[0], hpk = e.hp / e.maxHp;
      info = `<div class="portrait">${this.img(this.icon(e), 'big')}</div><div class="det"><div class="nm">${this.name(e)} ${e.vet ? '<span class="vet">' + '★'.repeat(e.vet) + '</span>' : ''}</div>`;
      if (e.side !== 'n') info += `<div class="hpbar"><i style="width:${hpk * 100}%;background:${hpk > 0.6 ? '#6c3' : hpk > 0.3 ? '#db3' : '#d43'}"></i></div><div class="sub">${Math.ceil(e.hp)} / ${Math.ceil(e.maxHp)}${e.side === 'e' ? ' · enemy' : ''}</div>`;
      if (e.cls === 'unit') { info += `<div class="sub">${e.d.desc}</div>`; if (e.carry?.n) info += `<div class="sub">Carrying ${e.carry.n} ${e.carry.k === 'wood' ? 'lumber' : e.carry.k === 'fuel' ? 'fuel in jerry cans' : e.carry.k}</div>`; if (e.kills) info += `<div class="sub">Kills: ${e.kills}</div>`; }
      if (e.cls === 'res') info += `<div class="sub">${e.amount} left. Right-click it with engineers to ${e.type === 'wood' ? 'cut timber' : 'haul it'} back to the HQ or a supply drop.</div>`;
      if (e.cls === 'loot') info += `<div class="sub">Move any unit onto it to claim it.</div>`;
      if (e.cls === 'bldg') { info += `<div class="sub">${e.built < 1 ? `Under construction: ${Math.floor(e.built * 100)}%. Right-click it with engineers to help.` : e.d.desc}</div>`; if (e.d.farm) info += `<div class="sub">Food in store: ${Math.floor(e.stock)}</div>`; if (e.d.garrison) info += `<div class="sub">Inside: ${(e.inside || []).length} / ${e.d.garrison}. Right-click it with infantry to man it.</div>`; if (e.type === 'hq') info += `<div class="sub">Camp level ${g.tier(e.side)}: ${CAMP[g.tier(e.side) - 1]}</div>`; }
      info += '</div>';
      if (e.cls === 'bldg' && e.side === 'p' && e.queue.length) cards = '<div class="qrow">' + e.queue.map((q, i) => `<span class="card" data-q="${i}" title="Click to cancel">${this.img(UNITS[q.type] ? this.icons?.unit(q.type, 'p') : this.icons?.tech(q.type))}${i === 0 ? `<i class="cp" style="width:${q.t / q.T * 100}%"></i>` : ''}${q.wait ? '<em>!</em>' : ''}</span>`).join('') + (e.queue[0].wait ? '<span class="warn">Waiting for room. Build a supply house.</span>' : '') + '</div>';
      if (e.cls === 'bldg' && e.side === 'p' && e.built >= 1) { let i = 0; for (const t of e.d.trains || []) cmds.push(['train:' + t, nat.names[t], t, GRID[i++] || '', UNITS[t].cost, g.why('p', 'unit', t), this.icons?.unit(t, 'p')]); for (const t of e.d.research || []) { if (g.tech.p.has(t)) continue; cmds.push(['train:' + t, TECH[t].name, t, GRID[i++] || '', TECH[t].cost, g.why('p', 'tech', t), this.icons?.tech(t)]); } if (e.d.trains) cmds.push(['bld:rally', 'Rally point', 'Where new units go. You can also right-click the ground', 'V']); if (e.inside?.length) cmds.push(['bld:unload', 'Unload', 'Bring the soldiers out', 'U']); }
    } else { const shown = sel.slice(0, 48); cards = '<div class="cards">' + shown.map((e, i) => { const k = e.hp / e.maxHp; return `<span class="card" data-card="${i}" title="${this.name(e)}">${this.img(this.icon(e))}<i class="hp" style="width:${k * 100}%;background:${k > 0.6 ? '#6c3' : k > 0.3 ? '#db3' : '#d43'}"></i>${e.vet ? '<em>' + '★'.repeat(e.vet) + '</em>' : ''}</span>`; }).join('') + (sel.length > 48 ? `<span class="more">+${sel.length - 48}</span>` : '') + '</div>';
      info = `<div class="det"><div class="nm">${sel.length} selected</div><div class="sub">Click a card to pick one soldier or vehicle. Shift-click to drop it from the group. Ctrl-click to pick all of that kind.</div></div>`; this.cardList = shown; }
    const mine = sel.filter(e => e.side === 'p'), units = mine.filter(e => e.cls === 'unit');
    if (units.length) { if (units.some(u => u.type === 'worker' || u.type === 'dozer')) cmds.push(['menu:build', 'Build', 'Open the buildings menu on the right', 'B']);
      cmds.push(['unit:amove', 'Attack-move', 'Move and fight anything on the way (A, then click)', 'A'], ['unit:stop', 'Stop', 'Stop and stand ground', 'S'], ['unit:hold', 'Hold', 'Hold position. Fire only at what comes in range', 'D']);
      if (units.filter(u => u.type !== 'worker').length > 1) { const F = g.formation.p; for (const [f, n, d, k] of [['wedge', 'Spearhead', 'Wedge formation: point man in front, the rest fan out behind. Good for breaking through', 'F'], ['line', 'Wall', 'Line abreast: everyone side by side so every gun can fire forward', 'G'], ['flankL', 'Flank left', 'Swing out to the left on the way, then close in from the side', 'Z'], ['flankR', 'Flank right', 'Swing out to the right on the way, then close in from the side', 'C'], ['col', 'Column', 'Tight block. Easiest to move through towns and woods', 'N']]) cmds.push(['form:' + f, (F === f ? '● ' : '') + n, d, k]); }
      if (units.includes(g.officer)) cmds.push(['unit:rally', 'Rally!', g.rallyCd > 0 ? `Ready in ${Math.ceil(g.rallyCd)}s` : 'Nearby troops move and fight 30% harder for 15 seconds', 'R']); }
    if (g.tech.p.has('airstrike')) cmds.push(['unit:strike', 'Air strike', g.strikeCd > 0 ? `Ready in ${Math.ceil(g.strikeCd)}s` : 'Click a spot to bomb it', 'X']);
    const key = info + cards + JSON.stringify(cmds.map(c => [c[0], c[1], c[5], c[2]]));
    if (key !== this.selKey) { this.selKey = key; $('selInfo').innerHTML = info; $('cards').innerHTML = cards; $('cards').style.display = cards ? '' : 'none';
      $('cmds').innerHTML = cmds.map(c => `<button data-c="${c[0]}" class="${c[5] ? 'off' : ''}${c[6] ? ' withimg' : ''}">${c[6] ? this.img(c[6]) : ''}<span class="hk">${c[3] === 'Escape' ? 'Esc' : c[3] || ''}</span><b>${c[1]}</b>${c[4] ? `<small>${fmtCost(c[4])}</small>` : ''}</button>`).join('');
      this.cmdKeys = {}; for (const c of cmds) if (c[3] && c[3] !== 'Escape') this.cmdKeys[c[3]] = c[0]; if (!units.length || !units.some(u => u.type === 'worker')) {} else for (const [b, k] of Object.entries(BKEY)) if (!this.cmdKeys[k]) this.cmdKeys[k] = 'build:' + b; this.cmdList = cmds; }
    this.sidebar();
  }
  tip(c, btn) { const t = $('tooltip'); if (!c) { t.style.display = 'none'; return; } const row = this.cmdList?.find(r => r[0] === c), tile = this.tileList?.find(r => r.c === c); const [kind, key] = c.split(':');
    const d = kind === 'build' ? BUILDINGS[key] : kind === 'train' ? (UNITS[key] || TECH[key]) : null; const name = tile?.name || row?.[1], why = tile ? tile.why : row?.[5], hk = tile?.key || row?.[3];
    t.innerHTML = `<b>${name}</b>${hk ? ` <span class="hk">${hk}</span>` : ''}${d?.cost ? `<div>${fmtCost(d.cost)}${d.time ? ` · ${d.time}s` : ''}</div>` : ''}<div>${d?.desc || row?.[2] || ''}</div>${why ? `<div class="warn">${why}</div>` : ''}${tile && kind === 'train' ? '<div class="sub">Right-click to cancel one.</div>' : ''}`;
    const r = btn.getBoundingClientRect(); t.style.display = 'block'; const left = r.left > innerWidth - 300 ? r.left - 272 : r.left; t.style.left = Math.max(4, Math.min(innerWidth - 270, left)) + 'px'; t.style.bottom = (innerHeight - r.top + 8) + 'px'; }
  top() { const g = this.g, r = g.res.p; $('rFood').textContent = Math.floor(r.food); $('rWood').textContent = Math.floor(r.wood); $('campLine').textContent = `Camp level ${g.tier('p')}: ${CAMP[g.tier('p') - 1]}`; $('rAmmo').textContent = Math.floor(r.ammo); $('rFuel').textContent = Math.floor(r.fuel); const pu = g.popUsed('p'), pc = g.popCap('p'); $('rPop').textContent = `${pu}/${pc}`; $('rPop').parentElement.classList.toggle('warn', pu >= pc);
    const ob = $('objective'); if (g.defendTime) { const left = Math.max(0, g.defendTime - g.time); ob.textContent = `Hold out: ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}  or destroy the enemy command post`; } else ob.textContent = 'Destroy the enemy command post'; }
  bakeMini() { const w = this.g.world, cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), img = x.createImageData(128, 128), th = w.theme, c = new THREE.Color(), g0 = new THREE.Color(th.ground[0]), g1 = new THREE.Color(th.ground[1]);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const px = i * 2 - HALF + 1, pz = j * 2 - HALF + 1, h = w.h(px, pz), k = (j * 128 + i) * 4; if (h < -0.6) c.set(0x2c4a5a); else { c.copy(g0).lerp(g1, w.noise(px / 25, pz / 25, 3)); c.multiplyScalar(0.75 + Math.min(0.5, h / 30)); if (w.grid[j * 128 + i] === 2) c.multiplyScalar(0.7); if (w.roadDist(px, pz) < 3) c.lerp(new THREE.Color(0x8a7a5a), 0.6); }
      img.data[k] = c.r * 255; img.data[k + 1] = c.g * 255; img.data[k + 2] = c.b * 255; img.data[k + 3] = 255; }
    x.putImageData(img, 0, 0); this.miniBase = cv; this.fogCv = document.createElement('canvas'); this.fogCv.width = this.fogCv.height = 128; this.fogImg = this.fogCv.getContext('2d').createImageData(128, 128); }
  drawMini() { const g = this.g, w = g.world, x = this.mx, W = this.mini.width, k = W / SIZE; x.imageSmoothingEnabled = false; x.drawImage(this.miniBase, 0, 0, W, W);
    const f = this.fogImg.data; for (let i = 0; i < 128 * 128; i++) { f[i * 4 + 3] = w.vis[i] ? 0 : w.seen[i] ? 110 : 235; } this.fogCv.getContext('2d').putImageData(this.fogImg, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(this.fogCv, 0, 0, W, W);
    for (const e of g.ents) { if (e.gone || e.dead) continue; const vis = e.side === 'p' || (e.cls === 'bldg' ? w.explored(e.x, e.z) : e.cls === 'unit' ? w.visible(e.x, e.z) : w.explored(e.x, e.z)); if (!vis) continue;
      if (e.inside) continue; x.fillStyle = e.side === 'p' ? (g.sel.includes(e) ? '#fff' : '#5fd35f') : e.side === 'e' ? '#ff4a3a' : e.cls === 'loot' ? '#ffd040' : e.type === 'wood' ? '#2f4a22' : e.type === 'ammo' ? '#e0a040' : '#d0c060'; const s = e.cls === 'bldg' ? Math.max(3, e.r * 2 * k) : e.cls === 'unit' ? (e.kind === 'inf' ? 2 : 3) : e.type === 'wood' ? 2 : 3.5; x.fillRect((e.x + HALF) * k - s / 2, (e.z + HALF) * k - s / 2, s, s); }
    for (const a of this.alerts) { a.t += 0.2; x.strokeStyle = `rgba(255,60,40,${1 - a.t / 4})`; x.lineWidth = 2; x.beginPath(); x.arc((a.x + HALF) * k, (a.z + HALF) * k, 6 + (a.t % 1) * 10, 0, 7); x.stroke(); } this.alerts = this.alerts.filter(a => a.t < 4);
    // camera view
    const corners = [[0, 0], [innerWidth, 0], [innerWidth, innerHeight], [0, innerHeight]].map(([sx, sy]) => this.ground(sx, sy) || this.t); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1; x.beginPath(); corners.forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, (p.x + HALF) * k, (p.z + HALF) * k)); x.closePath(); x.stroke(); }
  drawOverlay() { const x = this.ox, g = this.g; x.clearRect(0, 0, this.overlay.width, this.overlay.height); const dpr = this.dpr;
    x.save(); x.scale(dpr, dpr);
    for (const e of g.ents) { if (e.gone || e.dead || e.side === 'n') continue; const show = g.sel.includes(e) || e.hp < e.maxHp * 0.999 || (e.cls === 'bldg' && e.built < 1); if (!show) continue; if (e.side === 'e' && !g.canSee('p', e)) continue;
      const h = e.cls === 'bldg' ? (e.d.size * 0.55 + 2) : e.kind === 'inf' ? 2.3 : e.kind === 'air' ? 2.5 : 3.6, s = this.screen(e.x, e.y + h, e.z); if (s.z > 1 || s.x < -50 || s.x > innerWidth + 50) continue;
      const w = e.cls === 'bldg' ? 46 : e.kind === 'inf' ? 18 : 28, k = Math.max(0, e.hp / e.maxHp); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(s.x - w / 2 - 1, s.y - 1, w + 2, 5); x.fillStyle = e.side === 'e' ? '#e04030' : k > 0.6 ? '#6c3' : k > 0.3 ? '#db3' : '#d43'; x.fillRect(s.x - w / 2, s.y, w * k, 3);
      if (e.cls === 'bldg' && e.built < 1) { x.fillStyle = '#e0c060'; x.fillRect(s.x - w / 2, s.y + 4, w * e.built, 2); }
      if (e.cls === 'bldg' && e.queue?.length && e.side === 'p') { const q = e.queue[0]; x.fillStyle = '#9cf'; x.fillRect(s.x - w / 2, s.y + 4, w * q.t / q.T, 2); }
      if (e.vet) { x.fillStyle = '#f0d060'; x.font = '10px sans-serif'; x.fillText('★'.repeat(e.vet), s.x + w / 2 + 2, s.y + 5); } }
    for (const f of g.view.floats) { const s = this.screen(f.x, f.y, f.z); if (s.z > 1) continue; x.globalAlpha = 1 - f.t / 1.6; x.fillStyle = '#ffe9a0'; x.font = 'bold 13px Georgia,serif'; x.textAlign = 'center'; x.fillText(f.text, s.x, s.y); x.textAlign = 'left'; x.globalAlpha = 1; }
    const o = g.officer; if (o && !o.dead) { const s = this.screen(o.x, o.y + 2.8, o.z); if (s.z < 1) { x.fillStyle = '#f0d060'; x.font = 'bold 12px Georgia,serif'; x.textAlign = 'center'; x.fillText('★ ' + (this.officerName || 'You'), s.x, s.y - 6); x.textAlign = 'left'; } }
    x.restore();
    const d = this.drag; const sb = $('selbox'); if (d && (Math.abs(d.x2 - d.x) > 6 || Math.abs(d.y2 - d.y) > 6)) { sb.style.display = 'block'; sb.style.left = Math.min(d.x, d.x2) + 'px'; sb.style.top = Math.min(d.y, d.y2) + 'px'; sb.style.width = Math.abs(d.x2 - d.x) + 'px'; sb.style.height = Math.abs(d.y2 - d.y) + 'px'; }
    this.el.style.cursor = this.place ? 'copy' : this.mode ? 'crosshair' : 'default'; }
  resize() { this.dpr = Math.min(2, devicePixelRatio || 1); this.overlay.width = innerWidth * this.dpr; this.overlay.height = innerHeight * this.dpr; this.overlay.style.width = innerWidth + 'px'; this.overlay.style.height = innerHeight + 'px'; const ms = innerWidth < 700 ? 120 : 216; this.mini.width = this.mini.height = ms; }
  update(dt) { this.updateCamera(dt); this.updateGhost(); this.panelT -= dt; if (this.panelT <= 0) { this.panelT = 0.25; this.panel(); this.top(); } this.miniT -= dt; if (this.miniT <= 0) { this.miniT = 0.2; this.drawMini(); } this.drawOverlay(); }
}

const HELP = `<b>Controls</b><br>
Left-click or drag: select · Double-click: select all of that type · Right-click: move, attack, gather or build<br>
Arrow keys, screen edge or middle-drag: move the camera · Wheel: zoom · [ ]: turn the camera<br>
A then click: attack-move · S: stop · D: hold · B: build menu · R: rally (your officer)<br>
Ctrl+1–9: make a group · 1–9: select group (twice to jump there) · . (period): next idle engineer · H: command post · Space: jump to the latest alert<br>
Touch: tap to select, tap the ground to order, drag to move the camera, pinch to zoom, press and hold then drag to box-select.<br><br>
<b>Supplies</b><br>
Food grows at farms. Engineers carry it to the command post or a supply house. Munitions and fuel come from drop points on the map; send engineers to haul them. Supply houses add room for 8 more troops.`;
