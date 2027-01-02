// Recorded blasts from Tanks: Broken Ground (Freesound CC0). Engines and wind are made here.
const FILES = ['boom1','boom2','boom3','mid1','mid2','gun1','gun2','mg1','mg2','whistle','click','wind','prop','stuka','p51','far1','far2','dirt1','dirt2','crash1','static','siren'];
const pick = a => a[Math.random() * a.length | 0];

export class Sound {
  constructor() { this.v = 0.8; this.raw = {}; this.b = {}; this.n = 0; this.on = false; }
  load() {
    for (const f of FILES) fetch(`sounds/${f}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).then(a => { if (a) { this.raw[f] = a; if (this.c) this.dec(f); } }).catch(() => {});
  }
  dec(f) { const a = this.raw[f]; if (!a || this.b[f] || !this.c) return; delete this.raw[f]; this.c.decodeAudioData(a, b => { this.b[f] = b; }, () => {}); }
  wake() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!this.c) { try { this.make(new A({ latencyHint: 'interactive' })); } catch { return; } for (const f of FILES) this.dec(f); }
    if (this.c.state !== 'running') this.c.resume?.();
  }
  vol(v) { this.v = v; if (this.c) this.m.gain.setTargetAtTime(v * v, this.c.currentTime, 0.05); }
  make(c) {
    this.c = c; const g = (v, to) => { const q = c.createGain(); q.gain.value = v; if (to) q.connect(to); return q; };
    this.m = g(this.v * this.v); const comp = c.createDynamicsCompressor(); this.m.connect(comp); comp.connect(c.destination);
    this.eng = g(0, this.m); this.windG = g(0, this.m);
    const buf = (sec, f) => { const n = Math.floor(sec * c.sampleRate), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); f(d, n, c.sampleRate); return b; };
    const noise = buf(3, (d, n) => { let a = 0; for (let i = 0; i < n; i++) { a += (Math.random() * 2 - 1 - a) * 0.08; d[i] = a; } });
    const loop = (b, to) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(); return s; };
    this.engF = c.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.frequency.value = 700; this.engF.connect(this.eng); loop(noise, this.engF);
    this.windF = c.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 480; this.windF.connect(this.windG); loop(noise, this.windF);
  }
  fly(on, kind) {
    this.on = on; if (!this.c) return;
    const t = this.c.currentTime;
    this.eng.gain.setTargetAtTime(on ? (kind === 'prop' ? 0.22 : 0.28) : 0, t, 0.2);
    this.windG.gain.setTargetAtTime(on ? 0.08 : 0, t, 0.3);
    if (this.engF) this.engF.frequency.setTargetAtTime(kind === 'prop' ? 420 : 1400, t, 0.2);
  }
  hold(h) { if (!this.c) return; h ? this.c.suspend?.() : this.c.resume?.(); }
  play(n, v = 1, o = {}) {
    const c = this.c, b = this.b[n]; if (!c || !b || v < 0.01 || this.n > 28) return;
    const t = c.currentTime + (o.d || 0), s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.playbackRate.value = o.r || 1; g.gain.value = v; s.connect(g);
    let p = g; if (c.createStereoPanner && o.p !== undefined) { p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.p)); g.connect(p); }
    p.connect(this.m); this.n++; s.onended = () => this.n--; s.start(t); s.stop(t + (o.len || b.duration) + 0.02);
  }
  boom(dist, big) {
    const v = Math.max(0.08, 1 / (1 + dist / 280));
    this.play(big ? pick(['boom1', 'boom2', 'boom3']) : pick(['mid1', 'mid2', 'far1']), v * (big ? 1.3 : 0.9), { r: 0.85 + Math.random() * 0.2 });
    if (big) this.play(pick(['dirt1', 'dirt2', 'crash1']), v * 0.7, { d: 0.18 });
  }
  gun() { this.play(pick(['mg1', 'mg2', 'gun1']), 0.28, { r: 0.9 + Math.random() * 0.15 }); }
  flak(dist) { this.play(pick(['mid1', 'far1', 'far2']), Math.max(0.05, 0.45 / (1 + dist / 400)), { r: 1.1 + Math.random() * 0.3 }); }
  drop() { this.play('whistle', 0.28, { r: 1.15 }); this.play('click', 0.4); }
  click() { this.play('click', 0.45); }
  siren() { this.play('siren', 0.35, { r: 1 }); }
}
