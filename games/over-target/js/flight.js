// Light simulator flight. Speeds are metres per second. Assist keeps the nose up and holds cruise.
import { clamp, damp } from './core.js';

export function makeCraft(c, x, y, z, yaw) {
  return {
    x, y, z, yaw, pitch: 0, roll: 0,
    spd: c.cruise, vs: 0, g: 1, thr: 0.62,
    bombs: c.bombs, rockets: c.rockets, gunCd: 0, alive: true,
    brakes: false, stall: false, trim: false, pullout: 0, dive: false,
  };
}

export function stepFlight(craft, c, input, dt, ground, assist) {
  const turn = clamp(input.turn, -1, 1);
  const pitchIn = clamp(input.pitch, -1, 1);
  if (input.throttle) craft.thr = clamp(craft.thr + input.throttle * dt * 0.45, 0.15, 1);
  if (craft.pullout > 0) {
    craft.pullout -= dt;
    craft.pitch = damp(craft.pitch, 0.28, 2.4, dt);
    craft.roll = damp(craft.roll, 0, 3, dt);
    craft.brakes = false;
  } else if (craft.dive && c.diveAngle) {
    craft.pitch = damp(craft.pitch, -c.diveAngle, 1.6, dt);
    craft.roll = damp(craft.roll, -turn * 0.25, 4, dt);
    craft.yaw += turn * 0.35 * dt;
  } else {
    const bank = assist && Math.abs(turn) < 0.05 && !craft.trim ? 0 : -turn * c.maxBank;
    craft.roll = damp(craft.roll, craft.trim ? 0 : bank, assist ? 3.4 : 2.2, dt);
    const spd = Math.max(craft.spd, c.stall * 0.7);
    const rate = 9.81 * Math.tan(craft.roll) / spd;
    craft.yaw += rate * dt;
    let wantPitch = craft.trim ? 0 : pitchIn * c.maxPitch;
    if (assist && Math.abs(pitchIn) < 0.05 && !craft.dive) wantPitch = 0.02;
    if (craft.stall && !assist) wantPitch = Math.min(wantPitch, -0.22);
    craft.pitch = damp(craft.pitch, clamp(wantPitch, -1.25, 0.7), assist ? 3.2 : 1.8, dt);
  }

  const q = craft.spd / Math.max(1, c.cruise);
  const drag = c.drag * q * q * (craft.brakes ? c.brakeDrag : 1);
  const thrust = c.thrust * craft.thr;
  const climb = Math.sin(craft.pitch) * 9.81;
  const induced = Math.max(0, craft.g - 1) * c.induced;
  craft.spd += (thrust - drag - climb - induced) * dt;
  if (assist) craft.spd = damp(craft.spd, clamp(c.cruise + (craft.thr - 0.62) * (c.max - c.cruise), c.min, c.max), 1.1, dt);
  const cap = craft.brakes && c.diveMax ? c.diveMax : c.max;
  craft.spd = clamp(craft.spd, assist ? c.stall * 0.92 : 8, cap);
  craft.stall = craft.spd < c.stall;
  if (craft.stall && assist) craft.spd = damp(craft.spd, c.stall + 4, 2, dt);

  const load = 1 / Math.max(0.28, Math.cos(craft.roll));
  craft.g = damp(craft.g || 1, craft.stall ? 0.4 : load, 5, dt);

  const cp = Math.cos(craft.pitch);
  const fx = Math.sin(craft.yaw), fz = -Math.cos(craft.yaw);
  craft.x += fx * craft.spd * cp * dt;
  craft.z += fz * craft.spd * cp * dt;
  const vs = Math.sin(craft.pitch) * craft.spd * (craft.stall && !assist ? 0.35 : 1);
  craft.y += vs * dt;
  craft.vs = vs;
  if (craft.y < ground + 12) {
    craft.y = ground + 12;
    craft.pitch = Math.max(craft.pitch, 0.08);
    craft.vs = Math.max(0, craft.vs);
    return 'ground';
  }
  return craft.stall ? 'stall' : '';
}

export function holdRun(craft, run, dt) {
  craft.yaw = damp(craft.yaw, run.yaw, 3.2, dt);
  craft.pitch = damp(craft.pitch, run.pitch || 0, 3, dt);
  craft.roll = damp(craft.roll, 0, 4, dt);
  craft.spd = damp(craft.spd, run.spd, 1.4, dt);
  craft.y = damp(craft.y, run.y, 1.6, dt);
  craft.vs = 0;
  craft.g = damp(craft.g, 1, 3, dt);
  const cp = Math.cos(craft.pitch);
  craft.x += Math.sin(craft.yaw) * craft.spd * cp * dt;
  craft.z += -Math.cos(craft.yaw) * craft.spd * cp * dt;
}
