// Claude engine for 3D Forge: asks Claude to design a model as a Forge spec (JSON), streams it back.
import { Anthropic } from './vendor/anthropic-sdk.js';

export const CLAUDE_MODELS = [
  { id: 'claude-opus-5-6', label: 'Claude Opus 5.6 (best)' },
  { id: 'claude-sonnet-5-6', label: 'Claude Sonnet 5.6 (faster)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (quickest, cheapest)' },
];

export const STYLES = {
  game: 'Game-ready prop: clean readable silhouette, moderate detail, solid colours with subtle roughness differences.',
  lowpoly: 'Low-poly faceted look: few segments, flat shading, bold flat colours, chunky proportions.',
  cartoon: 'Stylized cartoon: exaggerated proportions, rounded forms (prefer roundbox, capsule, sphere), saturated friendly colours.',
  realistic: 'As realistic as primitives allow: accurate real-world proportions and dimensions, many fine parts (bolts, seams, trims), realistic materials (metalness/roughness).',
  toy: 'Toy / miniature: smooth rounded parts, glossy plastic materials, simplified but charming.',
  print: 'For 3D printing: one solid connected body where possible, no paper-thin parts (min 2 mm), flat base resting on y = 0, single material colour is fine.',
};

export const DETAIL = {
  simple: 'Use about 8 to 25 parts.',
  medium: 'Use about 25 to 80 parts.',
  detailed: 'Use about 80 to 250 parts, adding small details that make it convincing.',
};

const SYSTEM = `You are 3D Forge, a 3D modeller. You build models by composing parametric shapes, and you describe each model as JSON in the Forge spec format below. A program turns the JSON into a real 3D mesh, shows it, and exports it as GLB, OBJ or STL.

COORDINATES: metres. Y is up. The model stands on the ground at y = 0 and faces +Z (its front points toward +Z, so the model's own left side is at +X and its right side at -X). Centre it on x = 0, z = 0. Rotations "rot" are in degrees around X, Y, Z (applied in that order). Use real-world size (a chair seat is about 0.45 m high, a person 1.75 m, a jeep 3.4 m long).

SPEC FORMAT (return exactly one JSON object, nothing else):
{
  "name": "Short name",
  "summary": "One sentence on what you built.",
  "style": "game | lowpoly | cartoon | realistic | toy | print",
  "materials": { "<id>": { "color": "#rrggbb", "roughness": 0-1, "metalness": 0-1, "emissive": "#rrggbb" (optional glow), "emissiveIntensity": number, "opacity": 0-1, "flat": true/false, "doubleSided": true/false } },
  "parts": [ <part>, ... ]
}

A <part> is an object with "name", "shape", the shape's own fields, and optional "pos": [x,y,z], "rot": [x,y,z], "scale": number or [x,y,z], "mat": "<material id>", "mirror": "x" (adds a copy reflected across the YZ plane through the parent's origin; "z" and "xz" also work), "array": {"count": n, "offset": [dx,dy,dz], "rot": [dx,dy,dz]} (repeats the part n times, each copy shifted by offset and rotated around the parent's origin by rot, step by step), and "children": [<part>, ...] (children use the parent's position and rotation as their origin).

SHAPES (all centred on their own origin unless noted):
- "box": "size": [width x, height y, depth z]
- "roundbox": "size": [w,h,d], "radius": edge rounding
- "wedge": "size": [w,h,d]; a ramp: full height at the back (-Z), sloping down to zero at the front (+Z)
- "sphere": "r"; "half": true gives the top half dome (flat side at its origin, dome up)
- "cylinder": "r" or "rTop" and "rBottom", "h", optional "sides", "open": true for no caps. Axis is Y.
- "cone": "r", "h", optional "sides". Point up (+Y).
- "capsule": "r", "length" (straight middle part). Axis is Y.
- "torus": "r" (ring radius), "tube" (thickness radius), optional "arc" in degrees. Ring lies in the XY plane (hole along Z).
- "lathe": "points": [[radius, y], ...] from bottom to top, spun around Y. Great for bottles, vases, wheels' hubs, barrels, domes, helmets.
- "extrude": "outline": [[x,y], ...] a 2D outline in the XY plane (counter-clockwise), optional "holes": [[[x,y],...], ...], "depth" along Z (centred), optional "bevel". Great for silhouettes: car side profiles, gun stocks, logos, gears, window frames.
- "tube": "path": [[x,y,z], ...] smooth curve through the points, "r" radius, optional "closed". Great for pipes, cables, handles, railings, limbs.
- "group": just "children".

HOW TO MODEL WELL:
- Start from the big masses, then add secondary forms, then small details. Get proportions right first.
- Use "mirror" for symmetric parts (wheels, arms, legs, ears, wings) instead of repeating them by hand.
- Use "array" for repeated parts (bolts, planks, fence posts, spokes, steps, windows).
- Use groups with children for assemblies (a wheel = tyre torus + rim lathe + hub), and position the group.
- Parts may overlap or sink into each other; that is fine and usual. Avoid visible gaps.
- Give every part a short clear "name" (they appear in a parts list the user can click).
- Choose a small palette of named materials ("paint", "rubber", "glass", "metal", "skin", ...). Glass: low roughness, opacity about 0.35, doubleSided.
- Characters: build from capsules, spheres, roundboxes and tubes; stand them in a relaxed A-pose unless asked otherwise.
- Never output anything except the JSON object: no markdown fences, no commentary.`;

let client = null, clientKey = '';
function getClient(key) {
  if (!key) throw new Error('Add your Claude API key in Settings first.');
  if (!client || clientKey !== key) {
    client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
    clientKey = key;
  }
  return client;
}

function extractJson(text) {
  let t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1];
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('Claude did not send back a model. Try again or reword the request.');
  return JSON.parse(t.slice(a, b + 1));
}

/**
 * Ask Claude for a model.
 * opts: { key, model, effort, prompt, style, detail, image: {mediaType, data} | null, previous: spec | null, onProgress(chars, partsSoFar) , signal }
 */
export async function forgeModel(opts) {
  const c = getClient(opts.key);
  const content = [];
  if (opts.image) content.push({ type: 'image', source: { type: 'base64', media_type: opts.image.mediaType, data: opts.image.data } });
  let ask;
  if (opts.previous) {
    ask = `Here is the current model as a Forge spec:\n${JSON.stringify(opts.previous)}\n\nChange it as follows, keeping everything else the same unless the change needs it: ${opts.prompt}\n\nReturn the complete updated spec.`;
  } else {
    ask = `${opts.image ? 'Build a 3D model of the object in this picture, matching its shape, proportions and colours as closely as you can. ' : ''}Request: ${opts.prompt || '(use the picture)'}\n\nStyle: ${STYLES[opts.style] || STYLES.game}\nDetail: ${DETAIL[opts.detail] || DETAIL.medium}`;
  }
  content.push({ type: 'text', text: ask });

  const stream = c.beta.messages.stream({
    model: opts.model || 'claude-opus-5-6',
    max_tokens: 64000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: { effort: opts.effort || 'medium' },
    system: SYSTEM,
    messages: [{ role: 'user', content }],
  }, { signal: opts.signal });

  let text = '';
  stream.on('text', (delta) => {
    text += delta;
    if (opts.onProgress) opts.onProgress(text.length, (text.match(/"shape"\s*:/g) || []).length, 'writing');
  });
  stream.on('streamEvent', (ev) => {
    if (ev.type === 'content_block_start' && ev.content_block?.type === 'thinking' && opts.onProgress) opts.onProgress(text.length, 0, 'thinking');
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') throw new Error('Claude declined this request. Try describing it differently.');
  if (msg.stop_reason === 'max_tokens') throw new Error('The model got too big to finish. Try a lower detail level.');
  const full = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const spec = extractJson(full || text);
  return { spec, usage: msg.usage, model: msg.model };
}

/** Rough cost in US dollars from usage, for the cost readout. */
export function estimateCost(model, usage) {
  if (!usage) return null;
  const price = { 'claude-opus-5-6': [4, 20], 'claude-sonnet-5-6': [2, 10], 'claude-haiku-5-5': [0.1, 0.5] }[model] || [4, 20];
  return ((usage.input_tokens || 0) * price[0] + (usage.output_tokens || 0) * price[1]) / 1e6;
}
