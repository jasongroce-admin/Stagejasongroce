// Blood WASM kernel with a JavaScript fallback that uses the same layouts and steps.
const BOMB = 10, DEBRIS = 12, PART = 12, G = 9.81;

function sampleH(heights, n, half, x, z) {
  if (n < 2 || heights.length < n * n) return 0;
  const u = Math.min(0.999, Math.max(0, (x + half) / (half * 2))) * (n - 1);
  const v = Math.min(0.999, Math.max(0, (z + half) / (half * 2))) * (n - 1);
  const x0 = u | 0, z0 = v | 0, x1 = Math.min(n - 1, x0 + 1), z1 = Math.min(n - 1, z0 + 1);
  const fx = u - x0, fz = v - z0;
  const h00 = heights[z0 * n + x0], h10 = heights[z0 * n + x1], h01 = heights[z1 * n + x0], h11 = heights[z1 * n + x1];
  return (h00 + (h10 - h00) * fx) * (1 - fz) + (h01 + (h11 - h01) * fx) * fz;
}

export const jsKernel = {
  kind: 'js',
  height: (heights, n, half, x, z) => sampleH(heights, n, half, x, z),
  setHeights() {},
  stepBombs(bombs, heights, n, half, dt, windx, windz) {
    let hits = 0;
    for (let i = 0; i < bombs.length / BOMB; i++) {
      const o = i * BOMB; if (bombs[o + 9] < 0.5) continue;
      const drag = bombs[o + 7] > 0.5 ? 0.04 : 0.028;
      bombs[o + 3] += (windx - bombs[o + 3]) * drag * dt;
      bombs[o + 5] += (windz - bombs[o + 5]) * drag * dt;
      bombs[o + 4] -= G * dt;
      if (bombs[o + 8] > 0.5) { bombs[o + 3] *= 1 - 0.35 * dt; bombs[o + 5] *= 1 - 0.35 * dt; }
      bombs[o] += bombs[o + 3] * dt; bombs[o + 1] += bombs[o + 4] * dt; bombs[o + 2] += bombs[o + 5] * dt;
      bombs[o + 6] += dt;
      const ground = sampleH(heights, n, half, bombs[o], bombs[o + 2]);
      if (bombs[o + 1] <= ground + 0.6 || bombs[o + 6] > 48) { bombs[o + 1] = ground + 0.4; bombs[o + 9] = 0; hits++; }
    }
    return hits;
  },
  stepDebris(debris, heights, n, half, dt) {
    for (let i = 0; i < debris.length / DEBRIS; i++) {
      const o = i * DEBRIS; if (debris[o + 11] < 0.5 || debris[o + 10] >= 5.5) continue;
      debris[o + 4] -= 17 * dt;
      debris[o] += debris[o + 3] * dt; debris[o + 1] += debris[o + 4] * dt; debris[o + 2] += debris[o + 5] * dt;
      debris[o + 6] += debris[o + 7] * dt; debris[o + 8] += 2.4 * dt;
      const ground = sampleH(heights, n, half, debris[o], debris[o + 2]) + debris[o + 9] * 0.35;
      if (debris[o + 1] < ground) {
        debris[o + 1] = ground; debris[o + 4] = Math.abs(debris[o + 4]) * 0.18;
        debris[o + 3] *= 0.52; debris[o + 5] *= 0.52; debris[o + 7] *= 0.45;
        const sp = Math.hypot(debris[o + 3], debris[o + 4], debris[o + 5]);
        if (sp < 1.4) debris[o + 10] += 1;
      }
    }
  },
  stepParts(parts, dt, windx, windz) {
    for (let i = 0; i < parts.length / PART; i++) {
      const o = i * PART; if (parts[o + 11] < 0.5) continue;
      parts[o + 6] += dt;
      if (parts[o + 6] >= parts[o + 7]) { parts[o + 11] = 0; continue; }
      const damp = Math.max(0, 1 - parts[o + 10] * dt);
      parts[o + 3] = parts[o + 3] * damp + windx * dt * 0.35;
      parts[o + 5] = parts[o + 5] * damp + windz * dt * 0.35;
      if (parts[o + 9] > 2.5) parts[o + 4] -= 16 * dt;
      parts[o] += parts[o + 3] * dt; parts[o + 1] += parts[o + 4] * dt; parts[o + 2] += parts[o + 5] * dt;
    }
  },
  predict(heights, n, half, x, y, z, vx, vy, vz, windx, windz) {
    let px = x, py = y, pz = z, pvx = vx, pvy = vy, pvz = vz, t = 0; const dt = 0.05;
    for (let k = 0; k < 1200; k++) {
      if (py <= sampleH(heights, n, half, px, pz) + 0.6) break;
      pvx += (windx - pvx) * 0.028 * dt; pvz += (windz - pvz) * 0.028 * dt; pvy -= G * dt;
      px += pvx * dt; py += pvy * dt; pz += pvz * dt; t += dt;
    }
    return { x: px, y: py, z: pz, t };
  },
};

export async function loadKernel() {
  try {
    const bytes = await (await fetch('sim/otsim.wasm')).arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, {});
    const e = instance.exports; e.__wasm_call_ctors?.();
    const mem = () => e.memory;
    let heightPtr = 0, heightLen = 0, debrisPtr = 0, debrisCap = 0, bombPtr = 0, bombCap = 0;
    const copyIn = (arr) => {
      const ptr = e.blood_alloc(arr.byteLength, 16) >>> 0;
      if (!ptr) throw new Error('alloc');
      new Float32Array(mem().buffer, ptr, arr.length).set(arr);
      return ptr;
    };
    const ensure = (ptr, cap, bytes) => {
      if (ptr && cap >= bytes) return { ptr, cap };
      if (ptr) e.blood_free(ptr, cap);
      const next = Math.max(bytes, 256);
      const p = e.blood_alloc(next, 16) >>> 0;
      if (!p) throw new Error('alloc');
      return { ptr: p, cap: next };
    };
    return {
      kind: 'blood',
      setHeights(heights) {
        if (heightPtr) e.blood_free(heightPtr, heightLen * 4);
        heightPtr = copyIn(heights);
        heightLen = heights.length;
      },
      height(heights, n, half, x, z) {
        if (!heightPtr || heightLen !== heights.length) this.setHeights(heights);
        return e.sim_height(heightPtr, heightLen, n, half, x, z);
      },
      stepBombs(bombs, heights, n, half, dt, windx, windz) {
        if (!heightPtr || heightLen !== heights.length) this.setHeights(heights);
        const slot = ensure(bombPtr, bombCap, Math.max(4, bombs.byteLength));
        bombPtr = slot.ptr; bombCap = slot.cap;
        new Float32Array(mem().buffer, bombPtr, bombs.length).set(bombs);
        const hits = e.sim_step_bombs(bombPtr, bombs.length, heightPtr, heightLen, n, half, dt, windx, windz) >>> 0;
        bombs.set(new Float32Array(mem().buffer, bombPtr, bombs.length));
        return hits;
      },
      stepDebris(debris, heights, n, half, dt) {
        if (!debris.length) return;
        if (!heightPtr || heightLen !== heights.length) this.setHeights(heights);
        const slot = ensure(debrisPtr, debrisCap, debris.byteLength);
        debrisPtr = slot.ptr; debrisCap = slot.cap;
        new Float32Array(mem().buffer, debrisPtr, debris.length).set(debris);
        e.sim_step_debris(debrisPtr, debris.length, heightPtr, heightLen, n, half, dt);
        debris.set(new Float32Array(mem().buffer, debrisPtr, debris.length));
      },
      stepParts(parts, dt, windx, windz) {
        if (!parts.length) return;
        const pp = copyIn(parts); e.sim_step_parts(pp, parts.length, dt, windx, windz);
        parts.set(new Float32Array(mem().buffer, pp, parts.length)); e.blood_free(pp, parts.byteLength);
      },
      predict(heights, n, half, x, y, z, vx, vy, vz, windx, windz) {
        if (!heightPtr || heightLen !== heights.length) this.setHeights(heights);
        const op = e.blood_alloc(12, 16) >>> 0;
        const t = e.sim_predict(heightPtr, heightLen, n, half, x, y, z, vx, vy, vz, windx, windz, op, 3);
        const out = new Float32Array(mem().buffer, op, 3);
        const r = { x: out[0], y: out[1], z: out[2], t };
        e.blood_free(op, 12); return r;
      },
    };
  } catch (err) {
    console.warn('Blood kernel unavailable, using JavaScript fallback', err);
    return jsKernel;
  }
}
