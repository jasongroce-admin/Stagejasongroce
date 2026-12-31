// Opens the packed models: one gzip of a short list followed by plain numbers.
/** Fetches one packed file. A battle can't be drawn without it, so a lost connection is tried again. */
export async function box(path) { const url = new URL(path, import.meta.url); for (let i = 0; ; i++) try { const res = await fetch(url); if (!res.ok) throw new Error(path + ' ' + res.status); const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new Uint32Array(buf, 0, 1)[0]; return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at: 4 + n, buf }; } catch (e) { if (i > 3) throw e; await new Promise(r => setTimeout(r, 400 * 2 ** i)); } }
/** Whole numbers stored as low bytes, then high bytes. */
export const unzig = (F, [o, n]) => { const b = new Uint8Array(F.buf, F.at + o, n), h = n / 2, a = new Int32Array(h); for (let i = 0; i < h; i++) { const z = b[i] | b[h + i] << 8; a[i] = z >>> 1 ^ -(z & 1); } return a; };
