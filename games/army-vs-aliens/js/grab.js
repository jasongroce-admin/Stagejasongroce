// Keeps the mouse inside the game, as a full-screen strategy game does. While it is held the browser hides the real pointer and only
// reports how far the mouse moved, so this file draws a pointer of its own, stops it at the edges of the picture, and passes every
// click, drag and wheel turn on to whatever lies under it. Esc always lets the mouse go: that is the browser's own rule.
const SHAPES = {
  default: ['<path d="M2 1v19l5-4.600 3.300 7.400 3.300-1.500-3.300-7.200H17z"/>', 2, 1],
  pointer: ['<path d="M9 23c-2-3-5-6-6.500-8.500-.8-1.500 1-2.700 2.300-1.500L7 15V3.500c0-2 3-2 3 0V10c.5-1.300 2.800-1.200 3 .2.700-1 2.700-.7 2.900.7.800-.8 2.600-.3 2.600 1.300V17c0 2.500-1 4-1.500 6z"/>', 8, 2],
  crosshair: ['<path d="M11 1h2v7h-2zM11 16h2v7h-2zM1 11h7v2H1zM16 11h7v2h-7zM11 11h2v2h-2z"/>', 12, 12],
  scroll: ['<path d="M23 12 12 3v5H2v8h10v5z"/>', 23, 12],
};
const W = () => innerWidth, H = () => innerHeight, can = !!document.body.requestPointerLock && !matchMedia('(pointer:coarse)').matches;
let want = localStorage.getItem('ava.hold') !== '0', strict = localStorage.getItem('ava.lock') === '1', at = { x: 0, y: 0 }, over = null, lit = null, press = null, lost = () => {}, letting = false, shift = 0;
let pace = +localStorage.getItem('ava.pace') || 1; // how far the drawn pointer goes for each step of the mouse
export const speed = () => pace;
export function setSpeed(v) { pace = Math.max(0.5, Math.min(3, Math.round(v * 4) / 4)); localStorage.setItem('ava.pace', pace); return pace; }
const el = document.createElement('div'); el.id = 'cursor'; document.body.append(el);

export const held = () => document.pointerLockElement === document.body;
export const wanted = () => can && want;
// The drawn pointer can only move when the picture does, so it is the second choice. In full screen the computer's own pointer is left
// alone, and it moves at full speed however busy the battle is. With a second screen it can slip over there: the view then keeps
// scrolling that way until it is back. A player who would rather have the mouse locked in can say so in the pause menu.
export const free = () => can && want && !strict && !!document.fullscreenElement;
export const mode = () => !wanted() ? 'loose' : strict ? 'locked' : 'fast';
export function setMode(m) { strict = m === 'locked'; localStorage.setItem('ava.lock', strict ? '1' : '0'); setWanted(m !== 'loose'); }
let slipped = () => {}; /** f() runs when the real pointer goes to another screen. */
export function onSlip(f) { slipped = f; }
document.addEventListener('mouseleave', e => { if (!e.isTrusted || !free()) return; const x = e.clientX, y = e.clientY, d = [x, W() - 1 - x, y, H() - 1 - y], i = d.indexOf(Math.min(...d)); at.x = i === 0 ? 0 : i === 1 ? W() - 1 : Math.max(60, Math.min(W() - 61, x)); at.y = i === 2 ? 0 : i === 3 ? H() - 1 : Math.max(60, Math.min(H() - 61, y)); slipped(); });
/** True while the game itself looks after the edges, either way. */
export const kept = () => held() || free();
export function setWanted(v) { want = v; localStorage.setItem('ava.hold', v ? '1' : '0'); if (!v) release(); }
/** Take the mouse. The browser only allows it just after a click or a key, and not within about a second of Esc. */
export function hold(e) { if (!can || !want || held() || free()) return; if (e) { at.x = e.clientX; at.y = e.clientY; } try { document.body.requestPointerLock()?.catch?.(() => {}); } catch { /* the next click tries again */ } }
export function release() { if (!held()) return; letting = true; document.exitPointerLock(); }
/** f(focused) runs when the player or the browser takes the mouse out, but not when the game lets go by itself. */
export function onLost(f) { lost = f; }

let shape = '';
function draw() { let k = 'default', a = 0; const s = edges(); if (s.x || s.y) { k = 'scroll'; a = Math.atan2(s.y, s.x) * 180 / Math.PI; } else if (over?.id === 'view') k = over.style.cursor || 'default'; else if (over?.closest?.('button,[data-id],[data-q],#mini')) k = 'pointer';
  const [p, hx, hy] = SHAPES[k] || SHAPES.default; if (k !== shape) { shape = k; el.innerHTML = `<svg viewBox="0 0 24 24">${p}</svg>`; el.firstChild.style.transformOrigin = `${hx}px ${hy}px`; }
  el.style.transform = `translate3d(${at.x - hx}px,${at.y - hy}px,0)`; el.firstChild.style.transform = a ? `rotate(${a}deg)` : ''; }

/** Which way the pointer pushes against the edge: -1, 0 or 1 each way. Near a corner it goes both ways. */
let scrolling = false; export const allowScroll = v => { scrolling = v; };
export function edges() { if (!scrolling || !kept()) return { x: 0, y: 0 }; const side = (v, n, b) => v <= b ? -1 : v >= n - 1 - b ? 1 : 0; let x = side(at.x, W(), 1), y = side(at.y, H(), 1); if (x && !y) y = side(at.y, H(), 48); else if (y && !x) x = side(at.x, W(), 48); return { x, y }; }

const under = () => document.elementFromPoint(Math.min(at.x, W() - 1), Math.min(at.y, H() - 1)) || document.body;
const same = (e, more) => ({ bubbles: true, cancelable: true, composed: true, view: window, clientX: at.x, clientY: at.y, screenX: at.x, screenY: at.y, button: e.button, buttons: e.buttons, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey, detail: e.detail, ...more });
const send = (t, type, e, K = MouseEvent, more) => t.dispatchEvent(new K(type, same(e, more)));
function hover(e) { const t = under(); if (t === over) return; if (over?.isConnected) send(over, 'mouseout', e, MouseEvent, { relatedTarget: t }); over = t; send(t, 'mouseover', e); const b = t.closest('button,.card'); if (b !== lit) { lit?.classList.remove('hov'); lit = b; b?.classList.add('hov'); } }
const act = {
  mousemove(e) { // a browser now and then reports one wild jump. Leave that out
    if (Math.abs(e.movementX) > W() * 1.5 || Math.abs(e.movementY) > H() * 1.5) return; at.x = Math.max(0, Math.min(W() - 1, at.x + e.movementX * pace)); at.y = Math.max(0, Math.min(H() - 1, at.y + e.movementY * pace)); hover(e); send(over, 'mousemove', e); draw(); },
  mousedown(e) { hover(e); press = { t: over, x: at.x, y: at.y }; if (send(over, 'pointerdown', e, PointerEvent, { pointerType: 'mouse' })) send(over, 'mousedown', e); draw(); },
  mouseup(e) { hover(e); const p = press; press = null; send(over, 'pointerup', e, PointerEvent, { pointerType: 'mouse' }); send(over, 'mouseup', e); if (!p || e.button) return;
    // the panel may have been redrawn between press and release. A still mouse counts as a click on what is there now
    const t = p.t === over || p.t.contains(over) ? p.t : over.contains(p.t) || !p.t.isConnected && Math.hypot(p.x - at.x, p.y - at.y) < 6 ? over : null; if (t) send(t, 'click', e); },
  wheel(e) { send(under(), 'wheel', e, WheelEvent, { deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode }); },
};
for (const k of ['mousemove', 'mousedown', 'mouseup', 'wheel', 'click', 'dblclick', 'auxclick', 'contextmenu', 'pointerdown', 'pointerup', 'pointermove', 'mouseover', 'mouseout']) addEventListener(k, e => { if (!e.isTrusted) return; if (!held()) { if (k === 'mousemove') { at.x = Math.max(0, Math.min(W() - 1, e.clientX)); at.y = Math.max(0, Math.min(H() - 1, e.clientY)); } return; } e.stopImmediatePropagation(); if (e.cancelable && k !== 'pointerdown') e.preventDefault(); act[k]?.(e); }, { capture: true, passive: false });
document.addEventListener('pointerlockchange', () => { const on = held(); el.classList.toggle('on', on); if (on) { letting = false; over = null; draw(); return; }
  lit?.classList.remove('hov'); lit = over = press = null; const mine = letting || performance.now() < shift; letting = false; if (!mine) lost(document.hasFocus()); });
addEventListener('resize', () => { at.x = Math.min(at.x, W() - 1); at.y = Math.min(at.y, H() - 1); if (held()) draw(); });
// Full screen can end without the game asking (Esc held down, F11), and Alt+Tab can take the player elsewhere. Then the battle pauses.
let full = false; document.addEventListener('fullscreenchange', () => { const was = full; full = !!document.fullscreenElement; if (was && !full && want && performance.now() > shift && !held()) lost(document.hasFocus()); });
addEventListener('blur', () => { if (free() && performance.now() > shift) lost(false); });
/** Full screen on or off. Where the browser allows it, Esc then reaches the game instead of ending full screen. */
export async function fullscreen(e) { if (e) { at.x = e.clientX; at.y = e.clientY; } shift = performance.now() + 1500; try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await navigator.keyboard?.lock?.(['Escape']); } } catch { /* not allowed here */ } hold(); }
export const refresh = () => { if (held()) { const t = under(); if (t !== over) hover({ button: 0, buttons: 0, detail: 0 }); draw(); } };
