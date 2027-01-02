// Bombsight glass, adapted from Tanks: Broken Ground js/bomber.js sightView.
// Circular eyepiece, degree ticks, dashed flight line, bomb-strip rings, target brackets, altitude, heading, status, time bar.
import * as THREE from 'three';

const F = '"Segoe UI",sans-serif', RED = '#ff4a24', TEAL = '#6fe3ff', INK = 'rgba(12,11,8,.75)', PALE = '#f3ecd2';
const _v = new THREE.Vector3();

export function projector(camera, W, H) {
  return (x, y, z) => {
    _v.set(x, y, z).project(camera);
    return [(_v.x * 0.5 + 0.5) * W, (-_v.y * 0.5 + 0.5) * H, _v.z > 1 || _v.z < -1];
  };
}

function label(h2, text, x, y, size, color) {
  h2.font = `600 ${size}px ${F}`;
  h2.textAlign = 'center';
  h2.lineWidth = 4;
  h2.strokeStyle = INK;
  h2.strokeText(text, x, y);
  h2.fillStyle = color;
  h2.fillText(text, x, y);
}

export function drawEyepiece(h2, W, H, info) {
  const small = Math.min(W, H) < 500;
  const cx = W / 2, cy = H / 2, R = W < H ? H * 0.5 : H * 0.62;
  h2.clearRect(0, 0, W, H);
  h2.lineCap = 'round';
  h2.lineJoin = 'round';

  const pt = info.pt;
  const gnd = (x, z) => pt(x, info.ground(x, z) + 0.4, z);
  const dx = info.dx, dz = info.dz, px = -dz, pz = dx;
  const row = info.row || [];
  const anchor = row.length ? row[Math.floor(row.length / 2)] : { x: info.x, z: info.z };

  // Line of flight, same dashed stroke as Tanks, drawn through the bomb strip.
  h2.setLineDash([10, 8]);
  const line = (s0, s1, lat, color, width) => {
    h2.strokeStyle = color; h2.lineWidth = width; h2.beginPath();
    let started = false;
    for (let i = 0; i <= 18; i++) {
      const s = s0 + (s1 - s0) * i / 18;
      const q = gnd(anchor.x + dx * s + px * lat, anchor.z + dz * s + pz * lat);
      if (q[2]) { started = false; continue; }
      if (!started) { h2.moveTo(q[0], q[1]); started = true; }
      else h2.lineTo(q[0], q[1]);
    }
    h2.stroke();
  };
  line(-180, 220, info.lat || 0, INK, 4);
  line(-180, 220, info.lat || 0, PALE, 1.6);
  h2.setLineDash([]);

  const hot = !!info.hot;
  const col = hot ? RED : PALE;
  if (row.length) {
    const a = row[0], b = row[row.length - 1];
    const lat = info.lat || 0;
    const half = info.half || 8;
    const along = (p, side) => {
      const s = (p.x - info.x) * dx + (p.z - info.z) * dz;
      return gnd(info.x + dx * s + px * (lat + side), info.z + dz * s + pz * (lat + side));
    };
    const q = [along(a, -half), along(a, half), along(b, half), along(b, -half)];
    h2.beginPath();
    q.forEach((p, i) => i ? h2.lineTo(p[0], p[1]) : h2.moveTo(p[0], p[1]));
    h2.closePath();
    h2.fillStyle = hot ? 'rgba(255,74,36,.2)' : 'rgba(243,236,210,.13)';
    h2.fill();
    h2.strokeStyle = INK; h2.lineWidth = 5; h2.stroke();
    h2.strokeStyle = col; h2.lineWidth = 2.2; h2.stroke();
    for (const p of row) {
      h2.beginPath();
      for (let i = 0; i <= 20; i++) {
        const ang = i / 20 * 6.2832;
        const g = gnd(p.x + Math.cos(ang) * (info.ring || 6), p.z + Math.sin(ang) * (info.ring || 6));
        i ? h2.lineTo(g[0], g[1]) : h2.moveTo(g[0], g[1]);
      }
      h2.lineWidth = 4.5; h2.strokeStyle = INK; h2.stroke();
      h2.lineWidth = 2; h2.strokeStyle = col; h2.stroke();
    }
  }

  for (const u of info.marks || []) {
    const q = gnd(u.x, u.z);
    if (q[2] || q[0] < -20 || q[0] > W + 20 || q[1] < -20 || q[1] > H + 20) continue;
    const e = pt(u.x + px * 8, info.ground(u.x, u.z) + 0.5, u.z + pz * 8);
    const r = Math.max(12, Math.abs(e[0] - q[0]));
    const on = row.some(p => Math.hypot(u.x - p.x, u.z - p.z) < (info.ring || 6) + 10);
    const c = on ? RED : '#ff9a78';
    for (const [stroke, w] of [[INK, 5], [c, 2.4]]) {
      h2.strokeStyle = stroke; h2.lineWidth = w; h2.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        h2.moveTo(q[0] + sx * r, q[1] + sy * r * 0.5);
        h2.lineTo(q[0] + sx * r, q[1] + sy * r);
        h2.lineTo(q[0] + sx * r * 0.5, q[1] + sy * r);
      }
      h2.stroke();
    }
    if (u.primary && q[1] > (small ? 86 : 104)) label(h2, u.name || 'Target', q[0], q[1] - r - 6, small ? 12 : 14, c);
  }

  if (info.impact) {
    const q = gnd(info.impact.x, info.impact.z);
    const pulse = 10 + (info.impact.k || 0) * 28;
    h2.strokeStyle = RED; h2.lineWidth = 3;
    h2.beginPath(); h2.arc(q[0], q[1], pulse, 0, 6.2832); h2.stroke();
    h2.strokeStyle = PALE; h2.lineWidth = 1.5;
    h2.beginPath(); h2.arc(q[0], q[1], pulse * 0.55, 0, 6.2832); h2.stroke();
  }

  // Glass: dark outside the eyepiece, fine cross hairs and drift marks. Copied from the Tanks sight.
  h2.fillStyle = 'rgba(10,9,6,.7)';
  h2.beginPath(); h2.rect(0, 0, W, H); h2.moveTo(cx + R, cy); h2.arc(cx, cy, R, 0, 6.2832, true); h2.fill();
  const v = h2.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
  v.addColorStop(0, 'rgba(10,9,6,0)');
  v.addColorStop(1, 'rgba(10,9,6,.62)');
  h2.fillStyle = v; h2.beginPath(); h2.arc(cx, cy, R, 0, 6.2832); h2.fill();
  h2.strokeStyle = 'rgba(243,236,210,.5)'; h2.lineWidth = 2;
  h2.beginPath(); h2.arc(cx, cy, R - 1, 0, 6.2832); h2.stroke();
  h2.lineWidth = 1; h2.beginPath();
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * 6.2832, k = i % 6 ? 8 : 16;
    h2.moveTo(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4));
    h2.lineTo(cx + Math.cos(a) * (R - 4 - k), cy + Math.sin(a) * (R - 4 - k));
  }
  h2.stroke();

  const top = small ? Math.max(26, H * 0.045) : 44;
  label(h2, info.readout, cx, top, small ? 14 : 16, PALE);
  label(h2, info.msg, cx, top + (small ? 26 : 32), small ? 20 : 26, hot && !info.dropped ? RED : '#fff');
  if (!info.dropped) {
    const w = small ? 120 : 170, k = Math.max(0, Math.min(1, info.bar ?? 1));
    h2.fillStyle = INK; h2.fillRect(cx - w / 2 - 1, top + (small ? 35 : 43), w + 2, 6);
    h2.fillStyle = PALE; h2.fillRect(cx - w / 2, top + (small ? 36 : 44), w * k, 4);
  }
  label(h2, info.help, cx, H - (small ? 28 : 36), small ? 13 : 15, PALE);

  // Bombs stay visible over the glass while the sight watches them in.
  for (const b of info.bombs || []) {
    const q = pt(b.x, b.y, b.z);
    if (q[2]) continue;
    const nose = pt(b.x + (b.vx || 0) * 0.04, b.y + (b.vy || 0) * 0.04, b.z + (b.vz || 0) * 0.04);
    const ang = Math.atan2(nose[1] - q[1], nose[0] - q[0]);
    h2.save();
    h2.translate(q[0], q[1]);
    h2.rotate(ang);
    h2.fillStyle = '#2a2c28';
    h2.strokeStyle = '#fff6d8';
    h2.lineWidth = 2;
    h2.beginPath();
    h2.ellipse(0, 0, 22, 7.5, 0, 0, 6.2832);
    h2.fill();
    h2.stroke();
    h2.fillStyle = '#c4a15a';
    h2.beginPath();
    h2.moveTo(16, 0); h2.lineTo(9, -4); h2.lineTo(9, 4); h2.closePath();
    h2.fill();
    h2.restore();
  }
}

export function drawDiveSight(h2, W, H, info) {
  h2.clearRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  // Canopy angle marks: 60 and 80 degrees, the Ju 87 dive window.
  h2.strokeStyle = 'rgba(243,236,210,.85)'; h2.fillStyle = '#f3ecd2';
  h2.font = '600 14px "Segoe UI",sans-serif'; h2.textAlign = 'left';
  for (const deg of [60, 70, 80]) {
    const y = cy + (deg - 70) * 7;
    h2.lineWidth = deg === 70 ? 2.5 : 1.5;
    h2.beginPath(); h2.moveTo(cx - 150, y); h2.lineTo(cx - 90, y); h2.stroke();
    h2.fillText(deg + '°', cx - 84, y + 4);
  }
  // Reflector sight.
  h2.strokeStyle = '#ffb14a'; h2.lineWidth = 2;
  h2.beginPath(); h2.arc(cx, cy, 28, 0, 6.2832); h2.stroke();
  h2.beginPath(); h2.moveTo(cx - 46, cy); h2.lineTo(cx - 16, cy); h2.moveTo(cx + 16, cy); h2.lineTo(cx + 46, cy);
  h2.moveTo(cx, cy - 46); h2.lineTo(cx, cy - 16); h2.moveTo(cx, cy + 16); h2.lineTo(cx, cy + 46); h2.stroke();
  h2.fillStyle = '#ffb14a'; h2.beginPath(); h2.arc(cx, cy, 2.2, 0, 6.2832); h2.fill();
  const dive = Math.round((-info.pitch) * 57.3);
  label(h2, `Dive ${dive}°    ${info.readout}`, cx, 42, 16, PALE);
  label(h2, info.msg, cx, 74, 24, info.warn ? RED : '#fff');
  label(h2, info.help, cx, H - 36, 15, PALE);
}

function tape(h2, x, y, w, h, value, step, unit, side) {
  h2.save();
  h2.beginPath(); h2.rect(x, y, w, h); h2.clip();
  h2.strokeStyle = '#7dff9a'; h2.fillStyle = '#d7ffe4';
  h2.lineWidth = 1.4; h2.font = '600 12px "Segoe UI",sans-serif';
  h2.textAlign = side === 'left' ? 'left' : 'right';
  const mid = y + h / 2;
  const px = h / (step * 8);
  const base = Math.floor(value / step) * step;
  for (let n = base - step * 6; n <= base + step * 6; n += step) {
    const yy = mid - (n - value) * px;
    const major = Math.abs(n / step) % 2 < 0.01;
    h2.beginPath();
    if (side === 'left') {
      h2.moveTo(x + w, yy); h2.lineTo(x + w - (major ? 14 : 8), yy);
      if (major) h2.fillText(String(Math.round(n)), x + 4, yy + 4);
    } else {
      h2.moveTo(x, yy); h2.lineTo(x + (major ? 14 : 8), yy);
      if (major) h2.fillText(String(Math.round(n)), x + w - 4, yy + 4);
    }
    h2.stroke();
  }
  h2.restore();
  h2.strokeStyle = '#7dff9a'; h2.lineWidth = 1.6;
  h2.strokeRect(x, y, w, h);
  const boxX = side === 'left' ? x + w + 4 : x - 58;
  h2.fillStyle = 'rgba(6,18,10,.72)';
  h2.fillRect(boxX, mid - 12, 54, 24);
  h2.strokeRect(boxX, mid - 12, 54, 24);
  label(h2, String(Math.round(value)), boxX + 27, mid + 5, 15, '#eafff0');
  label(h2, unit, x + w / 2, y + h + 16, 13, '#eafff0');
}

export function drawHud(h2, W, H, info) {
  h2.clearRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  h2.strokeStyle = '#7dff9a'; h2.fillStyle = '#7dff9a';
  h2.lineWidth = 1.6; h2.font = '600 14px "Segoe UI",sans-serif'; h2.textAlign = 'center';
  tape(h2, 28, H * 0.26, 62, H * 0.40, info.kts, 20, 'KT', 'left');
  tape(h2, W - 90, H * 0.26, 62, H * 0.40, info.ft, 200, 'FT', 'right');
  label(h2, 'HDG ' + String(info.hdg).padStart(3, '0'), cx, 36, 18, '#eafff0');
  label(h2, `VSI ${info.vsi}    G ${info.g}    ${info.m} m`, cx, 60, 15, '#eafff0');

  if (info.mode === 'gun') {
    h2.beginPath(); h2.arc(cx, cy + 18, 16, 0, 6.2832); h2.stroke();
    h2.beginPath(); h2.moveTo(cx, cy - 8); h2.lineTo(cx, cy + 8); h2.stroke();
    label(h2, 'GAU-8', cx, cy + 52, 14, '#7dff9a');
  } else if (info.mode === 'ccrp') {
    h2.beginPath(); h2.moveTo(cx, cy - 70); h2.lineTo(cx + info.steer * 40, cy + 40); h2.stroke();
    h2.strokeRect(cx - 18, cy - 8, 36, 16);
    if (info.cue) { h2.fillStyle = '#ff4a24'; h2.fillRect(cx - 10, cy - 90, 20, 8); }
    label(h2, info.cue ? 'RELEASE' : 'CCRP', cx, cy + 64, 16, info.cue ? RED : '#7dff9a');
  } else {
    // CCIP pipper.
    const px = cx + (info.pipX || 0), py = cy + (info.pipY || 0);
    h2.beginPath(); h2.arc(px, py, 14, 0, 6.2832); h2.stroke();
    h2.beginPath(); h2.moveTo(px, py - 22); h2.lineTo(px, py + 22); h2.moveTo(px - 22, py); h2.lineTo(px + 22, py); h2.stroke();
    h2.beginPath(); h2.moveTo(cx, cy); h2.lineTo(px, py); h2.stroke();
    label(h2, 'CCIP', cx, cy + 78, 16, '#7dff9a');
  }
  label(h2, info.help, cx, H - 28, 14, '#d7ffe4');
}

export function drawTgp(h2, W, H, info) {
  h2.clearRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  const R = Math.min(W, H) * 0.46;
  h2.fillStyle = 'rgba(2,8,4,.55)';
  h2.beginPath(); h2.rect(0, 0, W, H); h2.moveTo(cx + R, cy); h2.arc(cx, cy, R, 0, 6.2832, true); h2.fill();
  h2.fillStyle = 'rgba(40,90,48,.16)';
  h2.beginPath(); h2.arc(cx, cy, R, 0, 6.2832); h2.fill();
  h2.strokeStyle = info.laser ? '#ff4a24' : '#9dffb0';
  h2.lineWidth = 2;
  h2.beginPath(); h2.arc(cx, cy, R - 1, 0, 6.2832); h2.stroke();
  h2.strokeRect(cx - 78, cy - 58, 156, 116);
  h2.beginPath(); h2.moveTo(cx - 108, cy); h2.lineTo(cx - 82, cy); h2.moveTo(cx + 82, cy); h2.lineTo(cx + 108, cy);
  h2.moveTo(cx, cy - 88); h2.lineTo(cx, cy - 62); h2.moveTo(cx, cy + 62); h2.lineTo(cx, cy + 88); h2.stroke();
  h2.fillStyle = info.laser ? '#ff4a24' : '#9dffb0';
  h2.beginPath(); h2.arc(cx, cy, 3.2, 0, 6.2832); h2.fill();
  label(h2, info.title, cx, 36, 16, '#d7ffe4');
  label(h2, info.laser ? 'LASER ON' : 'LASER STBY', cx, 60, 18, info.laser ? RED : '#d7ffe4');
  if (info.target) label(h2, info.target, cx, 84, 14, '#d7ffe4');
  if (info.range) label(h2, info.range, cx, H - 58, 14, '#d7ffe4');
  label(h2, info.help, cx, H - 32, 14, '#d7ffe4');
}
