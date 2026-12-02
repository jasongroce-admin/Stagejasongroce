import {tools as textTools} from './text-tools.js?v=20261202.3';
import {tools as fileTools} from './file-tools.js?v=20261202.3';
import {tools as otherTools} from './other-tools.js?v=20261202.3';

const categories = [
  ['all', 'All tools', '••'], ['images', 'Images', 'IMG'], ['pdf', 'PDF', 'PDF'],
  ['data', 'Data', '{ }'], ['developer', 'Developer', '</>'], ['text', 'Text', 'Aa'],
  ['design', 'Design', '◒'], ['files', 'Files', 'ZIP'], ['utilities', 'Everyday', '↔'],
  ['business', 'Business', '$'], ['social', 'Social', '#'], ['security', 'Security', 'KEY'],
  ['media', 'Media', '▶']
];
const categoryInfo = new Map(categories.map(([id, name, icon]) => [id, {name, icon}]));
const localTools = [...fileTools, ...textTools, ...otherTools];
const featured = ['image-compress','pdf-merge','json-formatter','qr-generator','word-counter','pdf-split','csv-studio','zip-create','unit-converter'];
localTools.sort((a, b) => (featured.includes(a.id) ? featured.indexOf(a.id) : featured.length)
  - (featured.includes(b.id) ? featured.indexOf(b.id) : featured.length));
const byId = new Map(localTools.map(tool => [tool.id, tool]));
const storagePrefix = 'jg.browser-toolbox.';
const pageSize = 24;
let directory = [];
let directoryRequest;
let directoryError = false;
let favorites = readStorage('pins');
let recent = readStorage('recent');
let view = 'local';
let category = 'all';
let limit = pageSize;
let incoming = [];
let enteringFiles = [];
let stopTool = () => {};
const $ = selector => document.querySelector(selector);
const search = $('#search');
const grid = $('#tool-grid');
const home = $('#home');
const workspace = $('#workspace');
const filePanel = $('#file-panel');

function readStorage(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(storagePrefix + key));
    return Array.isArray(stored) ? stored.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function store(key, value) {
  try {
    localStorage.setItem(storagePrefix + key, JSON.stringify(value));
  } catch {
    // Session state remains usable when browser storage is disabled.
  }
}

function node(tag, className, label) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (label !== undefined) item.textContent = label;
  return item;
}

function button(label, className, action) {
  const item = node('button', className, label);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function loadDirectory() {
  if (directoryRequest) return;
  directoryError = false;
  directoryRequest = fetch('./directory.json?v=20261202.3')
    .then(response => {
      if (!response.ok) throw Error('Directory unavailable');
      return response.json();
    })
    .then(entries => {
      directory = entries.map(([id, title, groups]) => ({
        id: 'jelly:' + id, title, group: groups[0], groups,
        url: new URL('/tools/' + encodeURIComponent(id) + '/', 'https://jellykit.site').href
      }));
    })
    .catch(() => { directoryError = true; directoryRequest = undefined; })
    .finally(renderCatalogue);
}

for (const [id, name, icon] of categories) {
  const item = button(name, '', () => { category = id; limit = pageSize; renderCatalogue(); });
  const symbol = node('span', 'cat-icon', icon);
  symbol.setAttribute('aria-hidden', 'true');
  item.prepend(symbol);
  item.dataset.category = id;
  $('#categories').append(item);
}

function card(tool) {
  const article = node('article', 'tool-card');
  article.dataset.cat = tool.group;
  const link = node('a', 'target');
  link.href = tool.url || '#tool=' + tool.id;
  if (tool.url && tool.external !== false) {
    link.target = '_blank';
    link.rel = 'external noopener noreferrer';
  }
  const {icon, name} = categoryInfo.get(tool.group);
  const glyph = node('span', 'tool-icon', icon);
  glyph.setAttribute('aria-hidden', 'true');
  link.append(glyph, node('h3', '', tool.title), node('p', '', tool.desc || name + ' · Opens Jellykit ↗'));
  if (tool.url) link.addEventListener('click', () => remember(tool.id));
  const pin = button('', 'pin', () => {
    const wasPinned = favorites.includes(tool.id);
    favorites = wasPinned ? favorites.filter(id => id !== tool.id) : [...favorites, tool.id];
    store('pins', favorites);
    if (view === 'pinned') {
      renderCatalogue();
      document.querySelector('[data-view="pinned"]').focus();
    } else updatePin();
  });
  function updatePin() {
    const pinned = favorites.includes(tool.id);
    pin.textContent = pinned ? '★' : '☆';
    pin.setAttribute('aria-label', 'Pin ' + tool.title);
    pin.setAttribute('aria-pressed', String(pinned));
  }
  updatePin();
  article.append(link, pin);
  return article;
}

function remember(id) {
  recent = [id, ...recent.filter(value => value !== id)].slice(0, 20);
  store('recent', recent);
  if (view === 'recent') renderCatalogue();
}

function renderCatalogue() {
  const query = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const all = new Map([...localTools, ...directory].map(tool => [tool.id, tool]));
  let candidates = view === 'directory' ? directory : localTools;
  if (view === 'pinned' || view === 'recent') {
    candidates = (view === 'pinned' ? favorites : recent).map(id => all.get(id)).filter(Boolean);
  }
  const matches = candidates.filter(tool => {
    const groups = tool.groups || [tool.group];
    const text = [tool.title, tool.id, tool.desc, ...groups.map(group => categoryInfo.get(group)?.name)].join(' ').toLowerCase();
    return (category === 'all' || groups.includes(category)) && query.every(word => text.includes(word));
  });
  document.querySelectorAll('[data-view]').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.view === view)));
  document.querySelectorAll('[data-category]').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.category === category)));
  const count = matches.length;
  $('#results').textContent = view === 'directory'
    ? (directory.length ? count + ' matches · Links open on Jellykit' : (directoryError ? 'Directory could not load.' : 'Loading directory…'))
    : count + (count === 1 ? ' tool' : ' tools') + (view === 'local' ? ' on this site' : '');
  grid.replaceChildren(...matches.slice(0, limit).map(card));
  if (!count) {
    const message = query.length || category !== 'all' ? 'Try a different search or category.'
      : ({local:'Choose another category.', directory:'No tools are available in this view.',
          pinned:'Star a tool to keep it here.', recent:'Tools you open appear here.'})[view];
    if (view === 'directory' && directoryError) {
      grid.append(button('Retry directory', 'button secondary', () => { loadDirectory(); renderCatalogue(); }));
    } else if (view !== 'directory' || directory.length) grid.append(node('p', 'empty', message));
  }
  $('#more').hidden = count <= limit;
}

document.querySelectorAll('[data-view]').forEach(item => item.addEventListener('click', () => {
  view = item.dataset.view;
  category = 'all';
  limit = pageSize;
  if (view !== 'local') loadDirectory();
  renderCatalogue();
}));
search.addEventListener('input', () => { limit = pageSize; renderCatalogue(); });
$('#more').addEventListener('click', () => {
  const start = limit;
  limit += pageSize;
  renderCatalogue();
  grid.children[start]?.querySelector('a').focus();
});
$('#browse').addEventListener('click', () => search.focus());
document.addEventListener('keydown', event => {
  if (home.hidden) return;
  const editing = event.target.closest?.('input, textarea, select, [contenteditable]');
  if ((!editing && event.key === '/') || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
    event.preventDefault();
    search.focus();
  }
});

function compatible(file, accept) {
  return accept.split(',').some(value => {
    if (value.startsWith('.')) return file.name.toLowerCase().endsWith(value);
    if (value.endsWith('/*')) return file.type.startsWith(value.slice(0, -1));
    return value === file.type;
  });
}

function reviewFiles(files) {
  if (!files.length) return;
  incoming = [...files];
  $('#file-names').textContent = incoming.map(file => file.name).join(', ');
  const options = localTools.filter(tool => {
    const input = tool.fields?.find(field => field.kind === 'file');
    return input?.accept && incoming.every(file => compatible(file, input.accept));
  });
  const inspector = byId.get('file-inspector');
  const actions = [...new Set([...options.slice(0, 8), inspector])].map(tool => button(tool.title, 'button secondary', () => {
    enteringFiles = incoming;
    if (location.hash === '#tool=' + tool.id) route();
    else location.hash = 'tool=' + tool.id;
  }));
  $('#file-options').replaceChildren(...actions);
  filePanel.hidden = false;
  filePanel.scrollIntoView({block:'nearest'});
}

const drop = $('#drop');
$('#quick-file').addEventListener('change', event => { reviewFiles(event.target.files); event.target.value = ''; });
drop.addEventListener('dragover', event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); drop.classList.add('active'); } });
drop.addEventListener('dragleave', event => { if (!drop.contains(event.relatedTarget)) drop.classList.remove('active'); });
drop.addEventListener('drop', event => { event.preventDefault(); drop.classList.remove('active'); reviewFiles(event.dataTransfer.files); });
document.addEventListener('paste', event => {
  if (!home.hidden && event.clipboardData.files.length && !event.target.closest?.('input, textarea, [contenteditable]')) {
    event.preventDefault();
    reviewFiles(event.clipboardData.files);
  }
});
$('#dismiss-file').addEventListener('click', () => {
  incoming = [];
  filePanel.hidden = true;
  $('#file-names').textContent = '';
  $('#file-options').replaceChildren();
  $('#quick-file').focus();
});

function addField(field) {
  const wrapper = node('label', field.kind === 'checkbox' ? 'field check' : 'field');
  const label = node('span', '', field.label);
  const input = node(field.kind === 'textarea' ? 'textarea' : field.kind === 'select' ? 'select' : 'input');
  input.name = field.key;
  if (input.tagName === 'INPUT') input.type = field.kind || 'text';
  if (field.kind === 'select') {
    for (const option of field.options) {
      const [value, title] = Array.isArray(option) ? option : [option, option];
      const item = node('option', '', title);
      item.value = value;
      input.append(item);
    }
  }
  if (field.kind === 'checkbox') input.defaultChecked = Boolean(field.value);
  if (field.kind === 'select' && field.value !== undefined) {
    const selected = Array.from(input.options).find(option => option.value === String(field.value));
    if (selected) selected.defaultSelected = true;
  } else if (field.kind !== 'file' && field.kind !== 'checkbox' && field.value !== undefined) {
    input.defaultValue = field.value;
  }
  for (const attr of ['placeholder', 'accept', 'min', 'max', 'step', 'maxLength']) {
    if (field[attr] !== undefined) input[attr] = field[attr];
  }
  input.required = Boolean(field.required);
  if (field.kind === 'file') input.multiple = Boolean(field.multiple);
  if (field.kind === 'checkbox') wrapper.append(input, label); else wrapper.append(label, input);
  if (field.hint) wrapper.append(node('span', 'hint', field.hint));
  return {field, input, wrapper};
}

function download(blob, name, urls) {
  const url = URL.createObjectURL(blob);
  urls.add(url);
  const anchor = node('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => { URL.revokeObjectURL(url); urls.delete(url); }, 1500);
}

function openTool(tool, files) {
  const back = node('a', 'back', '← All tools');
  back.href = '#catalogue';
  const title = node('h1', '', tool.title);
  title.id = 'tool-title';
  title.tabIndex = -1;
  const desc = node('p', 'tool-desc', tool.desc);
  const form = node('form', 'tool-form');
  const left = node('section', 'panel');
  left.append(node('h2', '', 'Input'), form);
  const right = node('section', 'panel');
  const status = node('p', 'status', 'Results appear here.');
  status.setAttribute('role', 'status');
  const output = node('textarea', 'output-text');
  output.readOnly = true;
  output.setAttribute('aria-label', 'Tool result');
  output.hidden = true;
  const preview = node('div', 'preview');
  const exportActions = node('div', 'actions');
  right.append(node('h2', '', 'Result'), preview, output, exportActions, status);
  const columns = node('div', 'work-grid');
  columns.append(left, right);
  workspace.replaceChildren(back, node('p', 'eyebrow', categoryInfo.get(tool.group).name + ' · Runs here'), title, desc, columns);

  const inputs = tool.fields.map(addField);
  const selected = new Map();
  const filesLists = new Map();
  const urls = new Set();
  let generation = 0;
  let running = false;
  const run = node('button', 'button primary', tool.action || 'Run tool');
  run.type = 'submit';
  const clear = button('Reset', 'button secondary', () => {
    form.reset();
    selected.clear();
    inputs.forEach(({field}) => renderFiles(field));
    resetOutput();
    status.textContent = 'Results appear here.';
  });

  function resetOutput() {
    generation++;
    running = false;
    run.disabled = false;
    output.value = '';
    output.hidden = true;
    preview.replaceChildren();
    exportActions.replaceChildren();
    status.classList.remove('error');
    urls.forEach(url => URL.revokeObjectURL(url));
    urls.clear();
  }

  function renderFiles(field) {
    const list = filesLists.get(field.key);
    if (!list) return;
    const entries = selected.get(field.key) || [];
    list.replaceChildren(...entries.map((file, index) => {
      const item = node('li');
      const change = delta => {
        [entries[index], entries[index + delta]] = [entries[index + delta], entries[index]];
        resetOutput();
        status.textContent = 'File order updated.';
        renderFiles(field);
        list.children[index + delta]?.querySelector('button')?.focus();
      };
      item.append(node('span', '', file.name));
      if (entries.length > 1) {
        const up = button('↑', '', () => change(-1));
        const down = button('↓', '', () => change(1));
        up.setAttribute('aria-label', 'Move ' + file.name + ' up');
        down.setAttribute('aria-label', 'Move ' + file.name + ' down');
        up.disabled = !index;
        down.disabled = index === entries.length - 1;
        item.append(up, down);
      }
      const remove = button('×', '', () => {
        entries.splice(index, 1);
        resetOutput();
        status.textContent = 'File removed.';
        renderFiles(field);
        form.elements[field.key].focus();
      });
      remove.setAttribute('aria-label', 'Remove ' + file.name);
      item.append(remove);
      return item;
    }));
  }

  for (const {field, input, wrapper} of inputs) {
    form.append(wrapper);
    if (field.kind !== 'file') continue;
    const list = node('ul', 'chosen');
    filesLists.set(field.key, list);
    form.append(list);
    if (files.length) {
      const accepted = field.accept ? files.filter(file => compatible(file, field.accept)) : files;
      selected.set(field.key, field.multiple ? accepted : accepted.slice(0, 1));
      files = [];
      renderFiles(field);
    }
    input.addEventListener('change', () => {
      if (!input.files.length) return;
      const next = [...input.files];
      selected.set(field.key, field.multiple ? [...(selected.get(field.key) || []), ...next] : next);
      input.value = '';
      resetOutput();
      status.textContent = 'Files ready.';
      renderFiles(field);
    });
  }

  const controls = node('div', 'actions');
  controls.append(run, clear);
  form.append(controls);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (running) return;
    resetOutput();
    const attempt = generation;
    running = true;
    run.disabled = true;
    status.textContent = 'Working…';
    try {
      const values = Object.fromEntries(inputs.map(({field, input}) => {
        if (field.kind === 'file') return [field.key, [...(selected.get(field.key) || [])]];
        if (field.kind === 'checkbox') return [field.key, input.checked];
        if (field.kind === 'number') return [field.key, input.value === '' ? undefined : input.valueAsNumber];
        return [field.key, input.value];
      }));
      const result = await tool.run(values);
      if (generation !== attempt) return;
      if (result.text !== undefined) {
        output.hidden = false;
        output.value = result.text;
        exportActions.append(button('Copy result', 'button secondary', async () => {
          try {
            await navigator.clipboard.writeText(output.value);
            status.textContent = 'Copied.';
          } catch {
            output.focus();
            output.select();
            status.textContent = 'Result selected for copying.';
          }
        }));
        if (!result.blob) exportActions.append(button('Download', 'button secondary',
          () => download(new Blob([output.value], {type:result.type || 'text/plain;charset=utf-8'}), result.name || tool.id + '.txt', urls)));
      }
      if (result.preview) preview.append(result.preview);
      if (result.blob) exportActions.append(button('Download ' + result.name, 'button primary',
        () => download(result.blob, result.name, urls)));
      for (const file of result.downloads || []) exportActions.append(button('Download ' + file.name, 'button secondary',
        () => download(file.blob, file.name, urls)));
      if (result.image && result.blob) {
        const url = URL.createObjectURL(result.blob);
        urls.add(url);
        const image = node('img');
        image.alt = 'Result preview';
        image.src = url;
        preview.append(image);
      }
      status.textContent = result.message || 'Done.';
    } catch (error) {
      if (generation !== attempt) return;
      status.textContent = error.message || 'The tool could not finish.';
      status.classList.add('error');
    } finally {
      if (generation === attempt) { run.disabled = false; running = false; }
    }
  });
  form.addEventListener('input', event => {
    if (event.target.type !== 'file' && (running || output.value || exportActions.children.length || status.classList.contains('error'))) {
      resetOutput();
      status.textContent = 'Input updated.';
    }
  });
  if (filesLists.size && [...selected.values()].some(entries => entries.length)) status.textContent = 'Files ready.';
  stopTool = resetOutput;
  title.focus({preventScroll:true});
}

function route() {
  stopTool();
  stopTool = () => {};
  const hash = location.hash;
  const tool = hash.startsWith('#tool=') ? byId.get(hash.slice(6)) : undefined;
  home.hidden = Boolean(tool);
  workspace.hidden = !tool;
  if (tool && !tool.url) {
    remember(tool.id);
    openTool(tool, enteringFiles);
    document.title = tool.title + ' | Browser Toolbox';
    window.scrollTo({top:0, behavior:'instant'});
  } else {
    home.hidden = false;
    workspace.hidden = true;
    workspace.replaceChildren();
    document.title = 'Browser Toolbox | Jason Groce';
    if (hash === '#catalogue') search.focus();
    if (hash === '#about-toolbox') {
      const about = $('#about-toolbox');
      about.scrollIntoView();
      about.querySelector('h2').focus({preventScroll:true});
    }
  }
  enteringFiles = [];
}

window.addEventListener('hashchange', route);
renderCatalogue();
route();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js?v=20261202.3').catch(() => {
    // The live toolbox also works in browser sessions where offline storage is unavailable.
  });
}
