// Flat pictures that bend, in plain WebGL 2. Three kinds of layer, drawn in order: a still background, soft pictures, floating specks.
// Meshes and picture coordinates are uploaded once. Each frame sends only the anchors' offsets.
import { softGLSL, pinMask } from './softbody.js';

const FS = `#version 300 es
precision highp float; in vec2 vUv; in vec3 vN; uniform sampler2D uTex; uniform vec4 uMat; uniform float uAlpha, uDark; out vec4 o;
void main() { vec4 c = texture(uTex, vUv); vec3 n = normalize(vN), L = normalize(vec3(-.45, .6, .8)), H = normalize(L + vec3(0., 0., 1.));
 float lit = 1. + uMat.x * (dot(n, L) - L.z), shine = uMat.y * (pow(max(dot(n, H), 0.), uMat.z) - pow(H.z, uMat.z));
 vec3 k = c.rgb * max(lit, .15) + c.a * max(shine, 0.) + c.rgb * uMat.w * max(-n.x, 0.); o = mix(vec4(k, c.a), vec4(vec3(.06, .09, .12) * c.a, c.a), uDark) * uAlpha; }`;
const VS = n => `#version 300 es
precision highp float; in vec3 position; in vec2 uv; in vec4 aPin; uniform vec4 uView; uniform vec3 uShift; out vec2 vUv; out vec3 vN; out vec3 vAt;
${softGLSL(n)}
void main() { vUv = uv; vN = vec3(0., 0., 1.); vec3 p = soft(position, aPin, vN); vAt = p; p += uShift; gl_Position = vec4((p.xy + p.z * vec2(.10, .06) - uView.xy) * uView.zw, 0., 1.); }`;
const PV = `#version 300 es
in vec4 aSeed; uniform vec4 uView, uBox; uniform float uT, uPx; out float vA;
void main() { vec2 q = fract(aSeed.xy + vec2(uT * (.012 + .02 * aSeed.w) + .012 * sin(uT * .7 + aSeed.z * 40.), -uT * .008 * (.4 + aSeed.z) + .01 * sin(uT * .9 + aSeed.w * 30.)));
 vec2 p = mix(uBox.xy, uBox.zw, q); vA = smoothstep(0., .08, q.x) * smoothstep(1., .92, q.x) * (.3 + .6 * aSeed.z); gl_Position = vec4((p - uView.xy) * uView.zw, 0., 1.); gl_PointSize = uPx * (.5 + aSeed.w); }`;
const PF = `#version 300 es
precision highp float; in float vA; uniform vec3 uTint; out vec4 o; void main() { float a = smoothstep(.5, .12, length(gl_PointCoord - .5)) * vA; o = vec4(uTint * a, a); }`;
const WF = `#version 300 es
precision highp float; in vec3 vAt; uniform vec4 uInk; out vec4 o; void main() { o = vec4(uInk.rgb, 1.) * uInk.a; }`;

export class FlatStage {
  /** view: the part of the scene that must stay visible, { x, y, w, h }, measured from its center, y up. */
  constructor(canvas, view) { this.canvas = canvas; this.want = view; this.layers = []; this.bytes = { mesh: 0, picture: 0 }; this.time = 0; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL 2 is not available here'); this.progs = new Map(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.resize(); }
  program(vs, fs, feed) { const key = vs + fs + (feed || ''), was = this.progs.get(key); if (was) return was; const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } ['position', 'uv', 'aPin'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); if (feed) gl.transformFeedbackVaryings(p, feed, gl.SEPARATE_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } const r = { p, u }; this.progs.set(key, r); return r; }
  buffer(data, target = this.gl.ARRAY_BUFFER) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); this.bytes.mesh += data.byteLength; return b; }
  texture(img) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); this.bytes.picture += img.width * img.height * 4 * 4 / 3; return t; }
  /**
   * A picture on a grid. box is [left, bottom, width, height]. springs bends it; free(x, y) is the weight mask, 0 held to 1 loose.
   * look: { shade, shine, tight, glow } sets the material. shadow: [x, y, strength] drops a shadow on what lies behind.
   */
  picture(img, box, { springs = null, free = () => 1, grid = [1, 1], look = {}, shadow = null, name = '' } = {}) {
    const gl = this.gl, [nx, ny] = grid, P = [], U = [], I = [], W = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push(box[0] + box[2] * i / nx, box[1] + box[3] * j / ny, 0); U.push(i / nx, j / ny); if (i < nx && j < ny) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); W.push(a, b, a, c); } else if (i < nx) W.push(j * (nx + 1) + i, j * (nx + 1) + i + 1); else if (j < ny) W.push(j * (nx + 1) + i, (j + 1) * (nx + 1) + i); }
    const L = { kind: 'picture', name, box, springs, grid, positions: new Float32Array(P), uvs: new Float32Array(U), pin: springs ? pinMask(P, free) : new Float32Array(P.length / 3 * 4), free, count: I.length, look: { shade: springs ? .9 : 0, shine: 0, tight: 20, glow: 0, ...look }, shadow, tex: this.texture(img), wireN: W.length };
    L.vao = gl.createVertexArray(); gl.bindVertexArray(L.vao); [[L.positions, 3], [L.uvs, 2], [L.pin, 4]].forEach(([d, n], i) => { this.buffer(d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); }); L.index = this.buffer(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); L.wire = this.buffer(new Uint16Array(W), gl.ELEMENT_ARRAY_BUFFER); this.layers.push(L); return L;
  }
  specks(n, box, tint = [1, .97, .85], size = .008) { const S = new Float32Array(n * 4); let r = 11; for (let i = 0; i < S.length; i++) { r = r * 16807 % 2147483647; S[i] = r / 2147483647; } const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); this.buffer(S); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); const L = { kind: 'specks', vao, n, box, tint, size }; this.layers.push(L); return L; }
  /** Fits the drawing buffer to the element. The springs do not notice. */
  resize(cap = 2) { const c = this.canvas, d = Math.min(cap, globalThis.devicePixelRatio || 1), w = Math.max(1, Math.round(c.clientWidth * d)), h = Math.max(1, Math.round(c.clientHeight * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const V = this.want, a = w / h, k = Math.max(V.h / 2, V.w / 2 / a); this.view = [V.x, V.y, 1 / (k * a), 1 / k]; this.gl.viewport(0, 0, w, h); }
  /** A pointer event to scene coordinates. */
  place(e) { const r = this.canvas.getBoundingClientRect(), V = this.view; return [V[0] + ((e.clientX - r.left) / r.width * 2 - 1) / V[2], V[1] - ((e.clientY - r.top) / r.height * 2 - 1) / V[3], 0]; }
  toScreen(p) { const r = this.canvas.getBoundingClientRect(), V = this.view; return [r.left + ((p[0] - V[0]) * V[2] + 1) / 2 * r.width, r.top + (1 - (p[1] - V[1]) * V[3]) / 2 * r.height]; }
  /** The soft picture under p, front one first. */
  hit(p) { for (let i = this.layers.length; i--;) { const L = this.layers[i]; if (!L.springs) continue; const d = L.springs.move(p, Math.min(1, Math.max(0, L.free(p[0], p[1])))), x = p[0] - d[0], y = p[1] - d[1], b = L.box; if (x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3]) return L; } return null; }
  prepare(L, fs) { const gl = this.gl, n = L.springs ? L.springs.n : 1, q = this.program(VS(n), fs); gl.useProgram(q.p); gl.uniform4fv(q.u.uView, this.view); gl.uniform4fv(q.u.uSoftAt, L.springs ? L.springs.rest : [0, 0, 0, 1]); gl.uniform3fv(q.u.uSoftBy, L.springs ? L.springs.out : [0, 0, 0]); return q; }
  draw(mesh = false) {
    const gl = this.gl; for (const L of this.layers) { gl.bindVertexArray(L.vao); if (L.kind === 'specks') { const q = this.program(PV, PF); gl.useProgram(q.p); gl.uniform4fv(q.u.uView, this.view); gl.uniform4fv(q.u.uBox, L.box); gl.uniform1f(q.u.uT, this.time); gl.uniform1f(q.u.uPx, L.size * this.view[3] * this.canvas.height); gl.uniform3fv(q.u.uTint, L.tint); gl.drawArrays(gl.POINTS, 0, L.n); continue; }
      const q = this.prepare(L, FS), m = L.look; gl.bindTexture(gl.TEXTURE_2D, L.tex); gl.uniform1i(q.u.uTex, 0); gl.uniform4f(q.u.uMat, m.shade, m.shine, m.tight, m.glow); if (L.shadow) { gl.uniform3f(q.u.uShift, L.shadow[0], L.shadow[1], 0); gl.uniform1f(q.u.uDark, 1); gl.uniform1f(q.u.uAlpha, L.shadow[2]); gl.drawElements(gl.TRIANGLES, L.count, gl.UNSIGNED_SHORT, 0); } gl.uniform3f(q.u.uShift, 0, 0, 0); gl.uniform1f(q.u.uDark, 0); gl.uniform1f(q.u.uAlpha, 1); gl.drawElements(gl.TRIANGLES, L.count, gl.UNSIGNED_SHORT, 0); }
    if (mesh) for (const L of this.layers) if (L.springs) { gl.bindVertexArray(L.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.wire); const q = this.prepare(L, WF); gl.uniform3f(q.u.uShift, 0, 0, 0); gl.uniform4f(q.u.uInk, .04, .09, .14, .5); gl.drawElements(gl.LINES, L.wireN, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.index); } gl.bindVertexArray(null);
  }
  /** Reads the bent mesh back from the graphics card, for tests. */
  readBack(L) {
    const gl = this.gl, q = this.program(VS(L.springs.n), FS, ['vAt', 'vUv']), n = L.positions.length / 3, B = [3, 2].map(k => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, n * k * 4, gl.STREAM_READ); return b; }); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.useProgram(q.p); gl.uniform4fv(q.u.uView, this.view); gl.uniform4fv(q.u.uSoftAt, L.springs.rest); gl.uniform3fv(q.u.uSoftBy, L.springs.out); gl.uniform3f(q.u.uShift, 0, 0, 0); gl.bindVertexArray(L.vao); const t = gl.createTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, t); B.forEach((b, i) => gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, i, b)); gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.bindVertexArray(null);
    const R = B.map((b, i) => { const a = new Float32Array(n * [3, 2][i]); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.getBufferSubData(gl.ARRAY_BUFFER, 0, a); gl.deleteBuffer(b); return a; }); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.deleteTransformFeedback(t); return { at: R[0], uv: R[1] };
  }
}
