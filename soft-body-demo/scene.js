// The flat demo: which picture bends, where it is held, and how stiff it is.
import { Springs, calm } from './softbody.js';
import { FlatStage } from './flat.js';
import * as art from './art.js';

const clamp = q => Math.min(1, Math.max(0, q)), ease = q => { q = clamp(q); return q * q * (3 - 2 * q); };
const S = { pole: -.50, lineA: -.03, lineB: .50, lineY: .185 };
const lattice = (x0, y0, w, h, nx, ny) => { const L = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) L.push([x0 + w * (i + .5) / nx, y0 + h * (j + .5) / ny, 0]); return L; };

/** Builds the scene. The springs are kept apart from the drawing, so either can be replaced alone. */
export function build(canvas, keep = null) {
  const wide = canvas.clientWidth / canvas.clientHeight > 1.15, st = new FlatStage(canvas, wide ? { x: .02, y: 0, w: 1.3, h: 1 } : { x: 0, y: 0, w: 1.14, h: 1 }), quiet = calm();
  const K = keep || {
    flag: new Springs({ at: lattice(-.48, .13, .43, .29, 4, 2), reach: .115, hz: 1.5, zeta: .14, couple: .9, limit: .075, wind: { push: [-.004, -.006, .03], flutter: [.006, .022, .075], rate: 7.5, lag: [1.5, .15, 0] } }),
    cloth1: new Springs({ at: lattice(.02, -.185, .2, .36, 2, 3), reach: .115, hz: 1.05, zeta: .15, couple: .8, limit: .07, wind: { push: [.022, .004, .03], flutter: [.006, .004, .04], rate: 3.6, lag: [1.4, -1.1, 0] } }),
    cloth2: new Springs({ at: lattice(.27, -.105, .175, .28, 2, 3), reach: .10, hz: 1.25, zeta: .15, couple: .8, limit: .06, wind: { push: [.018, .003, .03], flutter: [.006, .004, .04], rate: 4.2, lag: [1.4, -1.1, 0] } }),
    tree: new Springs({ at: [[.78, -.12, 0], [.70, .08, 0], [.87, .06, 0], [.78, .24, 0]], reach: .19, hz: .8, zeta: .11, couple: .7, limit: .09, wind: { push: [.03, 0, .02], flutter: [.01, .004, .03], rate: 3.1, lag: [.6, -.3, 0] } }),
    lamp: new Springs({ at: [[.605, .02, 0]], reach: .2, hz: .75, zeta: .05, couple: 0, limit: .06, wind: { push: [.012, 0, 0], flutter: [.006, 0, 0], rate: 4, lag: [0, 0, 0] } })
  }; for (const s of Object.values(K)) s.still = quiet;
  const box = [-1.5, -.8, 3, 1.6]; st.picture(art.backdrop(box, S), box, { name: 'backdrop' });
  st.picture(art.sapling(), [.58, -.43, .42, .80], { name: 'tree', springs: K.tree, free: (x, y) => ease((y + .43) / .5), grid: [24, 40], look: { shade: .45, glow: .1 }, shadow: [.02, -.015, .16] });
  st.picture(art.flag(), [-.4915, .125, .44, .30], { name: 'flag', springs: K.flag, free: x => clamp((x + .4915) / .13), grid: [48, 30], look: { shade: 1.15, shine: .10, tight: 18, glow: .25 } });
  st.picture(art.linen('#f4efe2', '#2f6f9f', 1), [.015, -.205, .21, .385], { name: 'cloth1', springs: K.cloth1, free: (x, y) => ease((.18 - y) / .15), grid: [26, 40], look: { shade: .95, glow: .2 }, shadow: [.022, -.02, .22] });
  st.picture(art.linen('#e9b23c', '#c4622d', 0), [.262, -.12, .19, .298], { name: 'cloth2', springs: K.cloth2, free: (x, y) => ease((.178 - y) / .13), grid: [24, 34], look: { shade: .95, glow: .2 }, shadow: [.022, -.02, .22] });
  const peg = art.peg(); for (const x of [.035, .205, .28, .435]) st.picture(peg, [x - .006, .160, .012, .034], { name: 'peg' });
  st.picture(art.lantern(), [.545, -.075, .12, .24], { name: 'lamp', springs: K.lamp, free: (x, y) => clamp((.165 - y) / .2), grid: [10, 18], look: { shade: .3, shine: .35, tight: 30 }, shadow: [.02, -.012, .12] });
  st.specks(70, [-1.3, -.5, 1.3, .5]); return { stage: st, springs: K, soft: Object.fromEntries(st.layers.filter(l => l.springs).map(l => [l.name, l])) };
}
