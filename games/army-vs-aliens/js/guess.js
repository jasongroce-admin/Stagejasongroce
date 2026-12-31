// Each new corner of a packed shape lies close to where the triangles before it point, so only the small miss is stored.
// Returns the corner every corner leans on, and its guessed place. `P` holds the true places when packing; `miss` holds the misses when opening, and P is filled in.
export function guess(tri, n, P, miss) { const pa = new Int32Array(n).fill(-1), pr = new Int32Array(n * 3), far = new Map(), done = new Uint8Array(n); let last = -1;
  for (let t = 0; t < tri.length; t += 3) for (let e = 0; e < 3; e++) { const v = tri[t + e], a = tri[t + (e + 1) % 3], b = tri[t + (e + 2) % 3];
    if (!done[v]) { const A = done[a], B = done[b], o = A && B ? far.get(b * 65536 + a) : undefined, q = pa[v] = A ? a : B ? b : last; for (let c = 0; c < 3; c++) { pr[v * 3 + c] = o !== undefined ? P[a * 3 + c] + P[b * 3 + c] - P[o * 3 + c] : A && B ? P[a * 3 + c] + P[b * 3 + c] >> 1 : q < 0 ? 0 : P[q * 3 + c]; if (miss) P[v * 3 + c] = pr[v * 3 + c] + miss[c * n + v]; } done[v] = 1; last = v; }
    if (e === 2) for (let k = 0; k < 3; k++) far.set(tri[t + k] * 65536 + tri[t + (k + 1) % 3], tri[t + (k + 2) % 3]); }
  return [pa, pr]; }
// Triangles as steps from their neighbours: most share an edge with one of the last fifteen and add one corner. Two streams of bytes.
export function untri(n, code, extra) { const T = new Int32Array(n * 3), E = [], V = []; let next = 0, last = 0, x = 0;
  const look = k => { let v; if (k === 0) v = next++; else if (k < 15) return V[V.length - k]; else { const z = extra[x++] | extra[x++] << 8; v = last + (z >>> 1 ^ -(z & 1)); } last = v; V.push(v); if (V.length > 64) V.splice(0, 40); return v; };
  for (let t = 0; t < n; t++) { const c = code[t], j = c >> 4; let a, b, d; if (j < 15) { [a, b] = E[E.length - 1 - j]; d = look(c & 15); E.push([d, b], [a, d]); } else { a = look(extra[x++]); b = look(extra[x++]); d = look(extra[x++]); E.push([b, a], [d, b], [a, d]); } T[t * 3] = a; T[t * 3 + 1] = b; T[t * 3 + 2] = d; if (E.length > 90) E.splice(0, 60); }
  return T; }
