import {area, line, number, select, check, file, result, json, need, textOrFile, lines, utf8, decodeUtf8, hex, fromHex, encodeBase64, decodeBase64} from './fields.js?v=20261202.3';

export const tools = [];
const add = (group, id, title, desc, fields, run, action) => tools.push({group,id,title,desc,fields,run,action});
const transform = (group, id, title, desc, run, options = []) => add(group,id,title,desc,
  [area('text','Text'), ...options], values => result(run(values.text, values)));
const editors = (hint, accept) => [area('text',hint), file('files','Or open a file',accept)];
const jsonFields = editors('JSON input','.json,application/json');
const jsonInput = async values => {
  const source = (await textOrFile(values)).replace(/^\uFEFF/,'').trim();
  need(source, 'Paste JSON or choose a JSON file.');
  try { return JSON.parse(source); }
  catch (error) { throw Error('Invalid JSON. ' + error.message); }
};
function sortObject(value) {
  if (Array.isArray(value)) return value.map(sortObject);
  return value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sortObject(value[key])]))
    : value;
}

add('data','json-formatter','JSON Formatter','Format, validate, or compact JSON.',[...jsonFields,
  select('mode','Style', [['2','2 spaces'],['4','4 spaces'],['tab','Tabs'],['0','Compact']])],
  async values => json(await jsonInput(values),'formatted.json', values.mode === 'tab' ? '\t' : Number(values.mode)), 'Format JSON');
add('data','json-minify','JSON Minifier','Compact JSON into a single line.',jsonFields,
  async values => json(await jsonInput(values),'minified.json',0));
add('data','json-validate','JSON Validator','Check whether your JSON is valid.',jsonFields,
  async values => {
    const parsed = await jsonInput(values);
    return result('Valid JSON · ' + (Array.isArray(parsed) ? parsed.length + ' items' : parsed === null ? 'null' : typeof parsed));
  }, 'Validate JSON');
add('data','json-sort','JSON Sort Keys','Sort object keys throughout a JSON document.',jsonFields,
  async values => json(sortObject(await jsonInput(values)),'sorted.json'));
add('data','json-escape','JSON Escape','Turn pasted text into a JSON string.',[area('text','Text')], values => json(values.text,'string.json'));
add('data','json-unescape','JSON Unescape','Turn a JSON string literal back into plain text.', jsonFields, async values => {
  const text = await jsonInput(values);
  need(typeof text === 'string', 'Enter a JSON string surrounded by double quotes.');
  return result(text);
});

const csvFields = editors('CSV input','.csv,.tsv,text/csv,text/tab-separated-values');
const csvOptions = [
  select('delimiter','Separator', [['','Detect automatically'],[',','Comma'],['\t','Tab'],[';','Semicolon'],['|','Pipe']]),
  check('header','First row contains column names',true)
];
async function parseCsv(values) {
  const {default:Papa} = await import('./vendor/data.js?v=20261202.3');
  const text = await textOrFile(values);
  need(text.trim(), 'Paste CSV or choose a file.');
  const data = Papa.parse(text,{delimiter: values.delimiter, skipEmptyLines:'greedy'});
  need(!data.errors.length, data.errors[0]?.message || 'CSV could not be read.');
  need(data.data.length, 'No rows found.');
  return {Papa, rows:data.data};
}
function csvRecords(rows, header) {
  if (!header) return rows;
  const start = rows[0];
  need(start.every(value => value.trim()) && new Set(start).size === start.length,
    'Column names must be nonempty and unique. Turn off the header option to read raw rows.');
  need(rows.every(row => row.length === start.length), 'Rows have different numbers of columns.');
  return rows.slice(1).map(row => Object.fromEntries(start.map((name, i)=>[name,row[i]])));
}
function csvTable(rows, header) {
  const table = document.createElement('table');
  table.className = 'data-table';
  table.setAttribute('aria-label', 'CSV preview');
  const body = document.createElement('tbody');
  table.append(body);
  rows.slice(0,15).forEach((row,i) => {
    const tr = document.createElement('tr');
    row.slice(0,20).forEach(value => {
      const cell = document.createElement(i === 0 && header ? 'th' : 'td');
      cell.textContent = value;
      if (cell.tagName === 'TH') cell.scope = 'col';
      tr.append(cell);
    });
    body.append(tr);
  });
  return table;
}
add('data','csv-studio','CSV Studio','Preview, clean, and export a table.',[...csvFields,...csvOptions,
  check('trim','Trim surrounding whitespace'), check('dedupe','Remove duplicate rows')], async values => {
  const {Papa,rows} = await parseCsv(values);
  const cleaned = values.trim ? rows.map(row => row.map(value => value.trim())) : rows;
  const body = values.header ? cleaned.slice(1) : cleaned;
  const seen = new Set();
  const unique = values.dedupe ? body.filter(row => {
    const key = JSON.stringify(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }) : body;
  const output = values.header ? [cleaned[0], ...unique] : unique;
  const csv = Papa.unparse(output,{escapeFormulae:true});
  return {...result(csv,'table.csv','text/csv'),preview:csvTable(output,values.header),
    message:unique.length + ' data rows. Preview shows up to 15 rows and 20 columns.'};
}, 'Preview CSV');
add('data','csv-to-json','CSV to JSON','Convert tabular rows to JSON records.',[...csvFields,...csvOptions], async values => {
  const {rows} = await parseCsv(values);
  return json(csvRecords(rows,values.header),'table.json');
}, 'Convert to JSON');
add('data','json-to-csv','JSON to CSV','Turn an array of objects or rows into a spreadsheet.',jsonFields,async values => {
  const {default:Papa} = await import('./vendor/data.js?v=20261202.3');
  const rows = await jsonInput(values);
  need(Array.isArray(rows) && rows.length, 'Enter a nonempty JSON array.');
  if (rows.every(Array.isArray)) return result(Papa.unparse(rows,{escapeFormulae:true}),'table.csv','text/csv');
  need(rows.every(row => row && typeof row === 'object' && !Array.isArray(row)), 'Use an array of objects or an array of rows.');
  const names = [...new Set(rows.flatMap(Object.keys))];
  const table = rows.map(row => names.map(name => {
    const value = Object.hasOwn(row,name) ? row[name] : null;
    return value && typeof value === 'object' ? JSON.stringify(value) : value;
  }));
  return result(Papa.unparse([names,...table],{escapeFormulae:true}),'table.csv','text/csv');
}, 'Convert to CSV');
for (const [id,title,toJson] of [['yaml-to-json','YAML to JSON',true],['json-to-yaml','JSON to YAML',false]]) {
  add('data',id,title,'Convert between structured text formats.',
    toJson ? editors('YAML input','.yml,.yaml,text/yaml') : jsonFields, async values => {
      const {YAML} = await import('./vendor/data.js?v=20261202.3');
      return toJson
        ? json(YAML.parse(await textOrFile(values), {maxAliasCount:50}), 'converted.json')
        : result(YAML.stringify(await jsonInput(values)),'converted.yaml','text/yaml');
    }, 'Convert');
}

const words = text => text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || [];
add('text','word-counter','Word Counter','Count words, characters, and reading time.',editors('Text','.txt,.md,text/plain'),async values => {
  const text = await textOrFile(values);
  const count = words(text).length;
  return result(['Words: ' + count,'Characters: ' + [...text].length,'UTF-8 bytes: ' + utf8.encode(text).length,
    'Lines: ' + (text ? lines(text).length : 0),'Reading time: ' + (count ? Math.ceil(count / 220) : 0) + ' min'].join('\n'));
},'Count');
add('text','character-counter','Character Counter','Count Unicode characters and UTF-8 bytes.',[area('text','Text')], values => result(
  'Characters: ' + [...values.text].length + '\nWithout whitespace: ' + [...values.text.replace(/\s/gu,'')].length +
  '\nUTF-8 bytes: ' + utf8.encode(values.text).length));
add('text','reading-time','Reading Time','Estimate reading and speaking time.',[area('text','Text'),number('rate','Words per minute',220,{min:1,max:2000,required:true})],
  ({text,rate}) => {
    const count = words(text).length;
    return result(count + ' words\n' + Math.floor(count * 60 / rate / 60) + ' min ' + Math.round(count * 60 / rate % 60) + ' sec');
  });
transform('text','case-converter','Case Converter','Switch between upper, lower, title, sentence, and code styles.', (text,{mode}) => {
  const segmented = words(text.replace(/(\p{Ll}|\d)(\p{Lu})/gu,'$1 $2')).map(word => word.toLowerCase());
  const capitalize = word => word.charAt(0).toUpperCase() + word.slice(1);
  if (mode === 'lower') return text.toLowerCase();
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'title') return text.toLowerCase().replace(/\p{L}[\p{L}\p{M}\p{N}]*/gu,capitalize);
  if (mode === 'sentence') return text.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu,(_,prefix,letter)=>prefix+letter.toUpperCase());
  if (mode === 'camel') return segmented.map((word,i) => i ? capitalize(word) : word).join('');
  return segmented.join(mode === 'snake' ? '_' : '-');
}, [select('mode','Case',[['upper','UPPER CASE'],['lower','lower case'],['title','Title Case'],['sentence','Sentence case'],
  ['camel','camelCase'],['snake','snake_case'],['kebab','kebab-case']])]);
transform('text','text-cleaner','Text Cleaner','Trim lines, drop blanks, deduplicate, and sort.', (text,values) => {
  let entries = lines(text);
  if (values.trim) entries = entries.map(entry => entry.trim());
  if (values.blank) entries = entries.filter(entry => entry.trim());
  if (values.dedupe) entries = [...new Set(entries)];
  if (values.sort) entries.sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  return entries.join('\n');
}, [check('trim','Trim each line',true),check('blank','Drop blank lines',true),check('dedupe','Drop duplicate lines'),check('sort','Sort lines')]);
for (const [id,title,desc,operation] of [
  ['dedupe-lines','Remove Duplicate Lines','Keep the first occurrence of each line.', entries => [...new Set(entries)]],
  ['sort-lines','Sort Lines','Sort lines alphabetically and by number.', entries => entries.sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))],
  ['reverse-lines','Reverse Lines','Reverse line order in one pass.', entries => entries.reverse()],
  ['remove-empty-lines','Remove Empty Lines','Delete empty or whitespace-only lines.', entries => entries.filter(line => line.trim())]
]) transform('text',id,title,desc,text => operation(lines(text)).join('\n'));
for (const [id,title,pattern] of [
  ['extract-urls','Extract URLs', /https?:\/\/[^\s<>"']+/gi],
  ['extract-emails','Extract Emails', /[a-z0-9.!#$%&'*+/=?^_{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi],
  ['extract-hashtags','Extract Hashtags', /#[\p{L}\p{M}\p{N}_]+/gu]
]) transform('text',id,title,'List distinct matches from pasted text.',text => [...new Set(text.match(pattern)||[])].join('\n'));
add('text','markdown-editor','Markdown Preview','Preview Markdown and download sanitized HTML.',editors('Markdown','.md,.markdown'),
  async values => {
    const {marked,DOMPurify} = await import('./vendor/markdown.js?v=20261202.3');
    const source = await textOrFile(values);
    const allowed = ['a','blockquote','br','code','del','em','h1','h2','h3','h4','h5','h6','hr','li','ol','p','pre','strong','table','tbody','td','th','thead','tr','ul'];
    const fragment = DOMPurify.sanitize(marked.parse(source), {ALLOWED_TAGS:allowed, ALLOWED_ATTR:['href','title','start'], RETURN_DOM_FRAGMENT:true});
    const div = document.createElement('div');
    div.append(fragment);
    div.querySelectorAll('a').forEach(link => {
      if (!/^(https?:\/\/|mailto:|#)/i.test(link.getAttribute('href') || '')) link.removeAttribute('href');
      link.rel = 'noopener noreferrer';
      if (!link.getAttribute('href')?.startsWith('#')) link.target = '_blank';
    });
    return {...result(div.innerHTML,'markdown.html','text/html'), preview:div};
  },'Preview Markdown');

const encoders = [
  ['base64-encode','Base64 Encoder','Encode UTF-8 text as Base64.',text => encodeBase64(utf8.encode(text))],
  ['base64-decode','Base64 Decoder','Decode Base64 or Base64URL into UTF-8 text.',text => decodeUtf8(decodeBase64(text))],
  ['url-encode','URL Encoder','Percent-encode text for a URL component.',encodeURIComponent],
  ['url-decode','URL Decoder','Decode percent-escaped URL text.',text => decodeURIComponent(text)],
  ['html-encode','HTML Encoder','Escape markup characters as HTML entities.', text => text.replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch])],
  ['html-decode','HTML Decoder','Decode HTML entities in plain text.',text => {
    const buffer = document.createElement('textarea');
    buffer.innerHTML = text.replace(/</g,'&lt;');
    return buffer.value;
  }],
  ['text-to-hex','Text to Hex','Encode Unicode text as hexadecimal UTF-8 bytes.',text=>hex(utf8.encode(text))],
  ['hex-to-text','Hex to Text','Decode hexadecimal UTF-8 bytes.',text=>decodeUtf8(fromHex(text))],
  ['rot13','ROT13','Rotate each Latin letter by thirteen places.',text=>text.replace(/[a-z]/gi, ch => {
    const start = ch < 'a' ? 65 : 97;
    return String.fromCharCode((ch.charCodeAt(0) - start + 13) % 26 + start);
  })]
];
for (const [id,title,desc,operation] of encoders) transform('developer',id,title,desc,operation);
transform('developer','text-binary','Text ⇄ Binary','Encode or decode space-separated UTF-8 bytes.',(text,{mode}) => {
  if (mode === 'encode') return Array.from(utf8.encode(text),byte=>byte.toString(2).padStart(8,'0')).join(' ');
  const packed = text.replace(/\s+/g,'');
  need(/^(?:[01]{8})*$/.test(packed),'Enter complete 8-bit groups containing only 0 or 1.');
  return decodeUtf8(Uint8Array.from(packed.match(/.{8}/g) || [],bits=>parseInt(bits,2)));
},[select('mode','Direction',[['encode','Text to binary'],['decode','Binary to text']])]);
transform('developer','unicode-codepoints','Unicode Code Points','List the Unicode code points in a string.',
  text => Array.from(text,ch=>'U+'+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join(' '));
add('developer','regex-tester','Regex Tester','Find matches and capture groups in pasted text.',
  [line('pattern','Pattern',{required:true,placeholder:'\\b\\w+\\b',maxLength:1000}),line('flags','Flags',{value:'g',maxLength:8}),
    area('text','Test text',{maxLength:250000})], values => new Promise((resolve,reject) => {
    const worker = new Worker('./regex-worker.js?v=20261202.3');
    const stop = setTimeout(() => { worker.terminate(); reject(Error('The pattern took too long. Try a simpler expression or a shorter input.')); },1300);
    worker.onmessage = ({data}) => {
      clearTimeout(stop);
      worker.terminate();
      if (data.error) reject(Error(data.error)); else resolve(result(data.text));
    };
    worker.onerror = () => { clearTimeout(stop); worker.terminate(); reject(Error('The regex worker could not start.')); };
    worker.postMessage(values);
  }), 'Find matches');
add('developer','diff-checker','Diff Checker','Compare two texts line by line.',[area('before','Before'),area('after','After')],async ({before,after}) => {
  need(before.length + after.length <= 250000, 'Use less than 250,000 characters total.');
  const {diffLines} = await import('./vendor/diff.js?v=20261202.3');
  const changes = diffLines(before,after,{timeout:900});
  need(changes, 'The texts are too different to compare within the time limit.');
  return result(changes.map(entry => entry.value.replace(/\n$/,'').split('\n').map(line =>
    (entry.added ? '+ ' : entry.removed ? '- ' : '  ') + line).join('\n')).join('\n'),'comparison.diff');
},'Compare');
add('developer','jwt-decoder','JWT Decoder','Read the header and claims in a token.',[area('text','JWT',{required:true,maxLength:200000})],({text}) => {
  const parts = text.trim().split('.');
  need(parts.length === 3 && parts[0] && parts[1], 'Enter a three-part JWT.');
  const unpack = part => JSON.parse(decodeUtf8(decodeBase64(part)));
  return {...json({header:unpack(parts[0]),claims:unpack(parts[1])},'jwt.json'),
    message:'Decoded only. The signature and claims have not been verified.'};
},'Decode');
add('developer','timestamp-converter','Timestamp Converter','Convert between Unix seconds, milliseconds, and date strings.',
  [line('value','Timestamp or date',{placeholder:'2026-12-02T12:00:00Z'}),select('mode','Input type',[['date','Date or ISO string'],['s','Unix seconds'],['ms','Unix milliseconds']])],
  ({value,mode}) => {
    const clean = value.trim();
    if (mode !== 'date') need(/^-?\d+(?:\.\d+)?$/.test(clean),'Enter a Unix timestamp.');
    const date = !clean ? new Date() : mode === 'date' ? new Date(clean) : new Date(Number(clean) * (mode === 's' ? 1000 : 1));
    need(Number.isFinite(date.getTime()), 'Enter a valid date or timestamp.');
    return result('ISO: ' + date.toISOString() + '\nUnix seconds: ' + date.getTime()/1000 + '\nUnix milliseconds: ' + date.getTime() +
      '\nLocal: ' + new Intl.DateTimeFormat(undefined,{dateStyle:'long',timeStyle:'long'}).format(date));
  }, 'Convert');
add('developer','uuid-generator','UUID Generator','Generate random UUID v4 identifiers.',[number('count','How many',1,{min:1,max:1000,required:true})],
  ({count})=>result(Array.from({length:count},()=>crypto.randomUUID()).join('\n')),'Generate UUIDs');
