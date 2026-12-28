// 3D Forge app: wires the Claude builder, the optional Meshy engine, the viewer and the library together.
import * as THREE from 'three';
import { buildModel, groundModel, modelStats } from './builder.js';
import { forgeModel, CLAUDE_MODELS, estimateCost } from './forge.js';
import { Meshy } from './meshy.js';
import { Viewer } from './viewer.js';
import { GLTFExporter } from './vendor/GLTFExporter.js';
import { OBJExporter } from './vendor/OBJExporter.js';
import { STLExporter } from './vendor/STLExporter.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- settings ---------- */
const SKEY = 'forge3d.settings';
function loadSettings() {
  const raw = localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY);
  try { return { claudeModel: 'claude-opus-5-6', remember: true, ...(raw ? JSON.parse(raw) : {}) }; } catch { return { claudeModel: 'claude-opus-5-6', remember: true }; }
}
function saveSettings(s) {
  localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY);
  (s.remember ? localStorage : sessionStorage).setItem(SKEY, JSON.stringify(s));
}
let settings = loadSettings();
let meshy = new Meshy(settings);

/* ---------- toast ---------- */
let toastTimer;
function toast(msg, ms = 4200) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------- library (IndexedDB) ---------- */
const db = await new Promise((res, rej) => {
  const r = indexedDB.open('forge3d', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' });
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}).catch(() => null);
function store(mode) { return db.transaction('items', mode).objectStore('items'); }
const lib = {
  async all() { if (!db) return []; return new Promise((res) => { const q = store('readonly').getAll(); q.onsuccess = () => res(q.result.sort((a, b) => b.updated - a.updated)); q.onerror = () => res([]); }); },
  async put(item) { item.updated = Date.now(); if (!db) return item; await new Promise((res) => { const q = store('readwrite').put(item); q.onsuccess = q.onerror = res; }); return item; },
  async del(id) { if (!db) return; await new Promise((res) => { const q = store('readwrite').delete(id); q.onsuccess = q.onerror = res; }); },
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

/* ---------- viewer ---------- */
let viewer;
try { viewer = new Viewer($('#stage')); } catch {
  $('#stageEmpty').innerHTML = '<p><strong>This browser cannot show 3D right now.</strong></p><p>Turn on hardware acceleration in your browser settings, or try Edge or Chrome. You can still build and download models.</p>';
  const noop = () => {};
  viewer = new Proxy({ clips: [], model: null }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
}
let current = null; // { item, spec?, history: [] }
let partIndex = new Map();

function showSpec(spec, { keepCamera = false } = {}) {
  const { group, warnings, partCount } = buildModel(spec);
  groundModel(group);
  viewer.show(group, { keepCamera });
  $('#stageEmpty').hidden = true;
  indexParts(group);
  renderParts(spec);
  renderStats(group, partCount);
  $('#summary').textContent = spec.summary || '';
  $('#exportBar').hidden = false; $('#exportJson').hidden = false;
  $('#clipPick').hidden = true;
  if (warnings.length) toast(warnings.slice(0, 2).join(' '));
  return group;
}

function renderStats(group, parts) {
  const s = modelStats(group);
  const m = (v) => (v >= 1 ? `${v.toFixed(2)} m` : `${(v * 100).toFixed(1)} cm`);
  $('#stats').innerHTML = `<span>${s.tris.toLocaleString()} triangles</span><span>${s.meshes} meshes${parts ? ` · ${parts} parts` : ''}</span><span>${m(s.size[0])} × ${m(s.size[1])} × ${m(s.size[2])}</span>`;
}

function indexParts(group) {
  partIndex = new Map();
  group.traverse((o) => {
    const p = o.userData.partPath;
    if (p == null) return;
    if (!partIndex.has(p)) partIndex.set(p, []);
    partIndex.get(p).push(o);
  });
}
function meshesUnder(path) {
  const out = [];
  for (const [p, objs] of partIndex) if (p === path || p.startsWith(path + '.')) objs.forEach((o) => o.traverse((m) => { if (m.isMesh) out.push(m); }));
  return [...new Set(out)];
}

function renderParts(spec) {
  const ul = $('#partsList'); ul.innerHTML = '';
  let n = 0;
  const walk = (parts, prefix, depth) => (parts || []).forEach((p, i) => {
    const path = prefix ? `${prefix}.${i}` : String(i);
    n++;
    const li = document.createElement('li');
    li.style.paddingLeft = `${depth * 14}px`;
    li.dataset.path = path;
    const extras = [p.mirror ? 'mirrored' : '', p.array ? `×${p.array.count}` : ''].filter(Boolean).join(', ');
    li.innerHTML = `<button type="button" class="fg-eye" aria-label="Hide or show ${esc(p.name || p.shape)}" aria-pressed="true">◉</button><button type="button" class="fg-part">${esc(p.name || p.shape)} <small>${esc(p.shape || 'group')}${extras ? ' · ' + esc(extras) : ''}</small></button>`;
    ul.append(li);
    if (Array.isArray(p.children)) walk(p.children, path, depth + 1);
  });
  walk(spec.parts, '', 0);
  $('#partsCount').textContent = `(${n})`;
  $('#partsBox').hidden = n === 0;
}

$('#partsList').addEventListener('click', (e) => {
  const li = e.target.closest('li'); if (!li) return;
  const path = li.dataset.path;
  if (e.target.closest('.fg-eye')) {
    const btn = e.target.closest('.fg-eye');
    const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(on)); btn.textContent = on ? '◉' : '○';
    (partIndex.get(path) || []).forEach((o) => { o.visible = on; });
    return;
  }
  selectPath(path);
});
function selectPath(path) {
  $$('#partsList li').forEach((l) => l.classList.toggle('sel', l.dataset.path === path));
  viewer.highlight(path == null ? [] : meshesUnder(path));
  const li = $(`#partsList li[data-path="${CSS.escape(path ?? '')}"]`);
  li?.scrollIntoView({ block: 'nearest' });
}
viewer.onPick = (obj) => {
  let o = obj;
  while (o && o.userData.partPath == null) o = o.parent;
  // pick the deepest named part
  selectPath(o ? o.userData.partPath : null);
};

/* view bar */
$$('[data-view]').forEach((b) => b.addEventListener('click', () => {
  const v = b.dataset.view;
  if (v === 'fit') return viewer.fit();
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(on));
  if (v === 'spin') viewer.setSpin(on);
  if (v === 'wire') viewer.setWire(on);
  if (v === 'clay') viewer.setClay(on);
}));
$('#lightPick').addEventListener('change', (e) => viewer.setLighting(e.target.value));
$('#clipPick').addEventListener('change', (e) => viewer.playClip(Number(e.target.value)));

/* ---------- export ---------- */
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const fileBase = () => (current?.item?.name || 'model').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'model';
function exportRoot() {
  // export without the selection tint and clay/wire looks
  const m = viewer.model;
  if (!m) {
    if (!current?.spec) return null;
    const g = buildModel(current.spec).group; groundModel(g); return g;
  }
  const c = m.clone(true);
  c.traverse((o) => { if (o.isMesh && o.userData.origMat) o.material = o.userData.origMat; });
  c.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.wireframe = false; });
  return c;
}
$('#exportBar').addEventListener('click', async (e) => {
  const kind = e.target.closest('[data-export]')?.dataset.export; if (!kind || (!viewer.model && !current?.spec)) return;
  const root = exportRoot();
  if (!root && kind !== 'json') return;
  try {
    if (kind === 'glb') {
      const data = await new GLTFExporter().parseAsync(root, { binary: true, animations: viewer.clips || [] });
      download(new Blob([data], { type: 'model/gltf-binary' }), `${fileBase()}.glb`);
    } else if (kind === 'obj') {
      download(new Blob([new OBJExporter().parse(root)], { type: 'text/plain' }), `${fileBase()}.obj`);
    } else if (kind === 'stl') {
      const dv = new STLExporter().parse(root, { binary: true });
      download(new Blob([dv], { type: 'model/stl' }), `${fileBase()}.stl`);
    } else if (kind === 'json' && current?.spec) {
      download(new Blob([JSON.stringify(current.spec, null, 2)], { type: 'application/json' }), `${fileBase()}.forge.json`);
    } else if (kind === 'png') {
      const url = viewer.snapshot();
      const blob = await (await fetch(url)).blob();
      download(blob, `${fileBase()}.png`);
    }
  } catch (err) { toast(`Export failed: ${err.message}`); }
});

/* ---------- tabs ---------- */
$$('.fg-tabs [role=tab]').forEach((t) => t.addEventListener('click', () => {
  $$('.fg-tabs [role=tab]').forEach((x) => x.setAttribute('aria-selected', String(x === t)));
  $$('.fg-form[data-pane]').forEach((f) => { f.hidden = f.dataset.pane !== t.dataset.tab; });
}));

/* ---------- pictures ---------- */
async function readImage(file, maxSide = 1568) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('That file is not a picture I can read.')); i.src = url; });
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const dataUrl = cv.toDataURL('image/jpeg', 0.9);
    return { dataUrl, mediaType: 'image/jpeg', data: dataUrl.split(',')[1] };
  } finally { URL.revokeObjectURL(url); }
}
function wireDrop(zone, input, onFiles) {
  zone.addEventListener('click', (e) => { if (!e.target.closest('button')) input.click(); });
  zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => { onFiles([...input.files]); input.value = ''; });
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); zone.classList.remove('over'); onFiles([...e.dataTransfer.files]); });
}

let cImage = null;
function renderCImage() {
  $('#cDropBody').innerHTML = cImage
    ? `<img src="${cImage.dataUrl}" alt="Reference picture"><span>Claude will model this picture. <button type="button" class="fg-btn ghost sm" id="cImgClear">Remove</button></span>`
    : '<strong>Optional: drop a picture</strong> to model from it, or paste one with Ctrl+V.';
  $('#cImgClear')?.addEventListener('click', (e) => { e.stopPropagation(); cImage = null; renderCImage(); });
}
wireDrop($('#cDrop'), $('#cFile'), async (files) => {
  const f = files.find((x) => x.type.startsWith('image/')); if (!f) return;
  try { cImage = await readImage(f); renderCImage(); } catch (e) { toast(e.message); }
});
document.addEventListener('paste', async (e) => {
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
  if (!f) return;
  const meshyTab = !$('#formMeshy').hidden;
  if (meshyTab) { mImages = [...mImages, await readImage(f, 2048)].slice(0, 4); renderMImages(); }
  else { cImage = await readImage(f); renderCImage(); }
});

/* ---------- Claude builder ---------- */
const counter = (ta, el, max) => { const u = () => { el.textContent = `${ta.value.length} / ${max}`; }; ta.addEventListener('input', u); u(); };
counter($('#cPrompt'), $('#cCount'), 2000);
counter($('#mPrompt'), $('#mCount'), 800);
$('#cIdeas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { $('#cPrompt').value = b.textContent; $('#cPrompt').dispatchEvent(new Event('input')); } });

let abort = null;
function setBusy(on, text) {
  $('#cProgress').hidden = !on;
  $('#cGo').disabled = on; $('#cEditGo').disabled = on;
  if (text) $('#cProgText').textContent = text;
  $('#cProgFill').style.width = on ? '6%' : '0';
}

async function runForge({ prompt, previous }) {
  if (!settings.claudeKey) { toast('Add your Claude API key in Settings first.'); openSettings(); return null; }
  abort = new AbortController();
  setBusy(true, previous ? 'Working out the change…' : 'Thinking about the shape…');
  const started = Date.now();
  try {
    const { spec, usage, model } = await forgeModel({
      key: settings.claudeKey,
      model: settings.claudeModel,
      effort: $('#cEffort').value,
      prompt,
      style: $('#cStyle').value,
      detail: $('#cDetail').value,
      image: previous ? null : cImage,
      previous,
      signal: abort.signal,
      onProgress: (chars, parts, phase) => {
        const pct = Math.min(95, 8 + Math.sqrt(chars) * 0.9);
        $('#cProgFill').style.width = `${pct}%`;
        $('#cProgText').textContent = phase === 'thinking' && !chars ? 'Thinking about the shape…' : `Building… ${parts} part${parts === 1 ? '' : 's'} so far`;
      },
    });
    const cost = estimateCost(model, usage);
    $('#cNote').textContent = `Last build: ${((Date.now() - started) / 1000).toFixed(0)} s${cost != null ? `, about $${cost.toFixed(cost < 0.1 ? 3 : 2)}` : ''}.`;
    return spec;
  } catch (e) {
    if (e.name === 'AbortError' || /abort/i.test(e.message)) toast('Stopped.');
    else if (e.status === 401) toast('Claude did not accept the API key. Check it in Settings.');
    else if (e.status === 429) toast('Claude is busy or your rate limit was reached. Try again in a minute.');
    else toast(e.message || 'Something went wrong.');
    return null;
  } finally { setBusy(false); abort = null; }
}
$('#cStop').addEventListener('click', () => abort?.abort());

$('#formClaude').addEventListener('submit', async (e) => {
  e.preventDefault();
  const prompt = $('#cPrompt').value.trim();
  if (!prompt && !cImage) { toast('Describe what to build, or add a picture.'); return; }
  const spec = await runForge({ prompt });
  if (!spec) return;
  const item = { id: uid(), kind: 'claude', name: spec.name || prompt.slice(0, 40) || 'Model', prompt, created: Date.now(), spec, history: [] };
  current = { item, spec };
  showSpec(spec);
  $('#cEditBox').hidden = false; $('#cUndo').disabled = true;
  await saveCurrent();
});

async function saveCurrent() {
  if (!current) return;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  current.item.thumb = viewer.snapshot('image/jpeg', 256);
  current.item.spec = current.spec;
  await lib.put(current.item);
  renderLibrary();
}

async function applyEdit() {
  const ask = $('#cEdit').value.trim();
  if (!ask || !current?.spec) return;
  const spec = await runForge({ prompt: ask, previous: current.spec });
  if (!spec) return;
  current.item.history = [...(current.item.history || []), current.spec].slice(-20);
  current.spec = spec;
  current.item.name = spec.name || current.item.name;
  showSpec(spec, { keepCamera: true });
  $('#cEdit').value = '';
  $('#cUndo').disabled = false;
  await saveCurrent();
}
$('#cEditGo').addEventListener('click', applyEdit);
$('#cEdit').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyEdit(); } });
$('#cUndo').addEventListener('click', async () => {
  const h = current?.item?.history; if (!h?.length) return;
  current.spec = h.pop();
  showSpec(current.spec, { keepCamera: true });
  $('#cUndo').disabled = !h.length;
  await saveCurrent();
});
$('#cNew').addEventListener('click', () => {
  current = null; viewer.clear(); $('#stageEmpty').hidden = false; $('#exportBar').hidden = true; $('#partsBox').hidden = true;
  $('#stats').textContent = ''; $('#summary').textContent = ''; $('#cEditBox').hidden = true; $('#cPrompt').value = ''; $('#cPrompt').focus();
});

/* ---------- Meshy ---------- */
let mImages = [];
function renderMImages() {
  $('#mDropBody').innerHTML = mImages.length
    ? `${mImages.map((m, i) => `<img src="${m.dataUrl}" alt="Picture ${i + 1}">`).join('')}<span>${mImages.length === 1 ? 'One picture: Image to 3D.' : `${mImages.length} views: Multi-view to 3D.`} <button type="button" class="fg-btn ghost sm" id="mImgClear">Remove</button></span>`
    : '<strong>Or drop 1 to 4 pictures</strong> (several views of one object, front first).';
  $('#mImgClear')?.addEventListener('click', (e) => { e.stopPropagation(); mImages = []; renderMImages(); });
}
wireDrop($('#mDrop'), $('#mFile'), async (files) => {
  for (const f of files.filter((x) => x.type.startsWith('image/'))) { if (mImages.length < 4) mImages.push(await readImage(f, 2048)); }
  renderMImages();
});
function updateMCost() {
  $('#mCost').textContent = `About ${Meshy.estimate($('#mModel').value, $('#mTexture').value, $('#mPbr').checked)} Meshy credits`;
}
['#mModel', '#mTexture', '#mPbr'].forEach((s) => $(s).addEventListener('change', updateMCost));
updateMCost();

$('#formMeshy').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!meshy.ready) { toast('Add a Meshy key or proxy in Settings first.'); openSettings(); return; }
  const prompt = $('#mPrompt').value.trim();
  if (!prompt && !mImages.length) { toast('Describe it or add a picture.'); return; }
  const tex = $('#mTexture').value;
  const body = { ai_model: $('#mModel').value, should_texture: !!tex, target_formats: ['glb', 'obj', 'fbx', 'stl', 'usdz'] };
  if (tex) { body.texture_model = tex; if ($('#mPbr').checked && tex !== 'meshy-n1') body.enable_pbr = true; }
  let kind = 'text';
  if (mImages.length === 1) { kind = 'image'; body.image_url = mImages[0].dataUrl; if (prompt && tex && tex !== 'meshy-n1') body.texture_prompt = prompt; }
  else if (mImages.length > 1) { kind = 'multi'; body.image_urls = mImages.map((m) => m.dataUrl); if (body.ai_model === 'meshy-t3-preview') body.ai_model = 'latest'; }
  else body.prompt = prompt;
  try {
    const id = await meshy.create(kind, body);
    const item = { id: uid(), kind: 'meshy', name: prompt.slice(0, 40) || 'Meshy model', prompt, created: Date.now(), meshyId: id, status: 'PENDING', progress: 0, thumb: mImages[0]?.dataUrl || '' };
    await lib.put(item); renderLibrary(); trackMeshy(item);
    toast('Meshy is making it. It shows up in the library when ready.');
  } catch (err) { toast(err.message); }
});

const tracking = new Set();
async function trackMeshy(item) {
  if (tracking.has(item.meshyId)) return;
  tracking.add(item.meshyId);
  try {
    const task = await meshy.waitFor(item.meshyId, async (t) => {
      item.status = t.status; item.progress = t.progress || 0;
      renderQueue();
    });
    item.status = task.status;
    if (task.status === 'SUCCEEDED') {
      const out = task.output || task;
      item.urls = out.model_urls || task.model_urls || {};
      item.thumb = out.thumbnail_url || task.thumbnail_url || item.thumb;
      item.expires = task.expires_at || null;
      toast(`Meshy finished "${item.name}".`);
    } else item.error = task.task_error?.message || task.status;
    await lib.put(item); renderLibrary();
  } catch (e) { item.error = e.message; renderQueue(); }
  finally { tracking.delete(item.meshyId); renderQueue(); }
}
function renderQueue() {
  const live = [...tracking];
  $('#mQueue').innerHTML = live.length ? `<p class="fg-note">Meshy is working on ${live.length} model${live.length > 1 ? 's' : ''}.</p>` : '';
}

async function openMeshyItem(item) {
  const glb = item.urls?.glb;
  if (!glb) { toast('This Meshy model has no GLB file yet.'); return; }
  const { url, headers } = meshy.assetRequest(glb);
  try {
    await viewer.loadGltf(url, headers);
    afterExternalLoad(item);
  } catch {
    toast('Your browser could not load the model straight from Meshy. Use the download links, or set up the proxy in Settings.');
  }
}

function afterExternalLoad(item) {
  current = { item, spec: null };
  $('#stageEmpty').hidden = true; $('#partsBox').hidden = true; $('#cEditBox').hidden = true;
  $('#exportBar').hidden = false; $('#exportJson').hidden = true;
  renderStats(viewer.model, 0);
  const formats = item.urls ? Object.entries(item.urls).filter(([, u]) => u) : [];
  $('#summary').innerHTML = formats.length ? `Meshy files: ${formats.map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(k.toUpperCase())}</a>`).join(' · ')}${item.expires ? ` (links stop working ${new Date(item.expires).toLocaleDateString()})` : ''}` : esc(item.prompt || '');
  const cp = $('#clipPick');
  cp.hidden = !viewer.clips.length;
  cp.innerHTML = viewer.clips.map((c, i) => `<option value="${i}">${esc(c.name || `Animation ${i + 1}`)}</option>`).join('');
}

/* ---------- files ---------- */
async function openFile(file) {
  const name = file.name.replace(/\.[^.]+$/, '');
  if (/\.json$/i.test(file.name)) {
    try {
      const spec = JSON.parse(await file.text());
      if (!Array.isArray(spec.parts)) throw new Error();
      const item = { id: uid(), kind: 'claude', name: spec.name || name, prompt: '', created: Date.now(), spec, history: [] };
      current = { item, spec }; showSpec(spec); $('#cEditBox').hidden = false; await saveCurrent();
    } catch { toast('That file is not a Forge model file.'); }
    return;
  }
  if (!/\.(glb|gltf)$/i.test(file.name)) { toast('Open a .glb, .gltf or Forge .json file.'); return; }
  const buf = await file.arrayBuffer();
  try {
    await viewer.loadGltf(buf);
    const item = { id: uid(), kind: 'file', name, prompt: file.name, created: Date.now(), glb: file.size < 60e6 ? buf : null };
    afterExternalLoad(item);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    item.thumb = viewer.snapshot('image/jpeg', 256);
    if (item.glb) { await lib.put(item); renderLibrary(); }
  } catch (e) { toast(`Could not open that file: ${e.message}`); }
}
$('#libImport').addEventListener('click', () => $('#libFile').click());
$('#libFile').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) openFile(f); e.target.value = ''; });
const stage = $('#stage');
stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('over'); });
stage.addEventListener('dragleave', () => stage.classList.remove('over'));
stage.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) openFile(f); });

/* ---------- library UI ---------- */
async function renderLibrary() {
  const q = $('#libSearch').value.trim().toLowerCase();
  const kind = $('#libKind').value;
  const items = (await lib.all()).filter((i) => (!kind || i.kind === kind) && (!q || `${i.name} ${i.prompt}`.toLowerCase().includes(q)));
  const grid = $('#libGrid');
  if (!items.length) { grid.innerHTML = '<p class="fg-note">Nothing here yet. Models you build are saved here automatically.</p>'; return; }
  grid.innerHTML = items.map((i) => {
    const state = i.kind === 'meshy' && i.status !== 'SUCCEEDED' ? (i.error ? `Failed: ${esc(i.error)}` : `Meshy ${i.progress || 0}%`) : '';
    const label = { claude: 'Claude', meshy: 'Meshy', file: 'File' }[i.kind];
    return `<article class="fg-card" data-id="${esc(i.id)}">
      <button type="button" class="fg-card-open" aria-label="Open ${esc(i.name)}">${i.thumb ? `<img src="${esc(i.thumb)}" alt="" loading="lazy">` : '<span class="fg-card-blank"></span>'}</button>
      <div class="fg-card-body"><span class="badge">${label}</span><h3>${esc(i.name)}</h3>${state ? `<p class="fg-note">${state}</p>` : ''}</div>
      <button type="button" class="fg-card-del" aria-label="Delete ${esc(i.name)}" title="Delete">✕</button>
    </article>`;
  }).join('');
}
$('#libSearch').addEventListener('input', renderLibrary);
$('#libKind').addEventListener('change', renderLibrary);
$('#libGrid').addEventListener('click', async (e) => {
  const card = e.target.closest('.fg-card'); if (!card) return;
  const item = (await lib.all()).find((i) => i.id === card.dataset.id); if (!item) return;
  if (e.target.closest('.fg-card-del')) {
    if (confirm(`Delete "${item.name}" from this computer's library?`)) { await lib.del(item.id); if (current?.item?.id === item.id) $('#cNew').click(); renderLibrary(); }
    return;
  }
  if (item.kind === 'claude') {
    current = { item, spec: item.spec };
    showSpec(item.spec);
    $$('.fg-tabs [role=tab]')[0].click();
    $('#cEditBox').hidden = false; $('#cUndo').disabled = !(item.history || []).length;
  } else if (item.kind === 'meshy') {
    if (item.status === 'SUCCEEDED') openMeshyItem(item);
    else if (meshy.ready && !item.error) { trackMeshy(item); toast('Still being made. I\'ll keep checking.'); }
  } else if (item.kind === 'file' && item.glb) {
    await viewer.loadGltf(item.glb.slice(0));
    afterExternalLoad(item);
  }
  window.scrollTo({ top: $('.fg-grid').offsetTop - 12, behavior: 'smooth' });
});

/* ---------- settings dialog ---------- */
const dlg = $('#settingsDlg'), sf = $('#settingsForm');
sf.claudeModel.innerHTML = CLAUDE_MODELS.map((m) => `<option value="${m.id}">${m.label}</option>`).join('');
function openSettings() {
  sf.claudeKey.value = settings.claudeKey || '';
  sf.claudeModel.value = settings.claudeModel || 'claude-opus-5-6';
  sf.meshyKey.value = settings.meshyKey || '';
  sf.meshyProxy.value = settings.meshyProxy || '';
  sf.meshyPass.value = settings.meshyPass || '';
  sf.remember.checked = settings.remember !== false;
  dlg.showModal();
}
$('#settingsBtn').addEventListener('click', openSettings);
dlg.addEventListener('close', () => {
  if (dlg.returnValue !== 'save') return;
  settings = {
    claudeKey: sf.claudeKey.value.trim(), claudeModel: sf.claudeModel.value,
    meshyKey: sf.meshyKey.value.trim(), meshyProxy: sf.meshyProxy.value.trim(), meshyPass: sf.meshyPass.value,
    remember: sf.remember.checked,
  };
  saveSettings(settings); meshy = new Meshy(settings); refreshPills(); toast('Saved.');
});
$('#forgetBtn').addEventListener('click', () => {
  localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY);
  settings = { claudeModel: 'claude-opus-5-6', remember: true }; meshy = new Meshy(settings);
  dlg.close('cancel'); refreshPills(); toast('Keys removed from this computer.');
});
function refreshPills() {
  const m = CLAUDE_MODELS.find((x) => x.id === settings.claudeModel);
  $('#pillClaude').textContent = settings.claudeKey ? `Claude: ${(m?.label || settings.claudeModel).replace(/ \(.*/, '')}` : 'Claude: not set up';
  $('#pillClaude').classList.toggle('ok', !!settings.claudeKey);
  $('#pillMeshy').hidden = !meshy.ready;
  $('#pillMeshy').textContent = meshy.viaProxy ? 'Meshy: via proxy' : 'Meshy: key';
  $('#mNotice').hidden = meshy.ready;
}

/* ---------- install as an app ---------- */
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('#installBtn').hidden = false; });
$('#installBtn').addEventListener('click', async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#installBtn').hidden = true; });
window.addEventListener('appinstalled', () => { $('#installBtn').hidden = true; toast('Installed. 3D Forge is in your Start menu now.'); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- start ---------- */
if ('launchQueue' in window) window.launchQueue.setConsumer(async (params) => { for (const h of params.files || []) openFile(await h.getFile()); });
refreshPills();
renderLibrary();
for (const i of await lib.all()) if (i.kind === 'meshy' && !['SUCCEEDED', 'FAILED', 'CANCELED'].includes(i.status) && !i.error && meshy.ready) trackMeshy(i);
// show a sample so the stage is never empty on first visit
if (!(await lib.all()).length) {
  try {
    const sample = await (await fetch('samples/jeep.forge.json')).json();
    current = { item: { id: 'sample', kind: 'claude', name: sample.name, prompt: '', created: Date.now(), spec: sample, history: [] }, spec: sample };
    showSpec(sample); $('#summary').textContent = `Sample: ${(sample.summary || sample.name).replace(/\.$/, '')}. Build your own on the left.`;
  } catch (e) { console.warn('Sample failed', e); toast('Sample failed: ' + e.message); }
}
window.__forge = { viewer, THREE, buildModel };
