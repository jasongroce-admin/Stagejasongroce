export const area = (key, label, options = {}) => ({key, label, kind:'textarea', ...options});
export const line = (key, label, options = {}) => ({key, label, ...options});
export const number = (key, label, value, options = {}) => ({key, label, kind:'number', value, ...options});
export const select = (key, label, options, value) => ({key, label, kind:'select', options, value});
export const check = (key, label, value = false) => ({key, label, kind:'checkbox', value});
export const file = (key, label, accept, multiple = false) => ({key, label, kind:'file', accept, multiple});
export const result = (text, name, type) => ({text:String(text), name, type});
export const json = (value, name = 'result.json', space = 2) => result(JSON.stringify(value, null, space), name, 'application/json');
export const need = (condition, message) => { if (!condition) throw Error(message); };
export const textOrFile = async ({text, files}) => {
  const source = files?.[0];
  if (source) {
    need(source.size <= 12 * 1024 * 1024, 'Choose a text file smaller than 12 MB.');
    return source.text();
  }
  return text ?? '';
};
export const lines = text => text.replace(/\r\n?/g, '\n').split('\n');
export const utf8 = new TextEncoder();
export const decodeUtf8 = bytes => new TextDecoder('utf-8', {fatal:true}).decode(bytes);
export const hex = bytes => Array.from(bytes, value => value.toString(16).padStart(2,'0')).join('');
export function fromHex(value) {
  const hexText = value.replace(/\s+/g, '').replace(/^0x/i, '');
  need(/^(?:[a-f\d]{2})*$/i.test(hexText), 'Enter complete pairs of hexadecimal digits.');
  return Uint8Array.from(hexText.match(/.{2}/g) || [], pair => parseInt(pair,16));
}
export function encodeBase64(bytes) {
  const parts = [];
  for (let i = 0; i < bytes.length; i += 8192) parts.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  return btoa(parts.join(''));
}
export function decodeBase64(value) {
  const cleaned = value.trim().replace(/^data:[^,]+;base64,/i,'').replace(/\s+/g,'').replace(/-/g,'+').replace(/_/g,'/');
  try { return Uint8Array.from(atob(cleaned), ch => ch.charCodeAt(0)); }
  catch { throw Error('Enter valid Base64 or Base64URL.'); }
}
export function boundedFiles(files, min = 1, maxMB = 60, maxCount = 30) {
  need(files.length >= min, 'Choose ' + (min === 1 ? 'a file' : 'at least ' + min + ' files') + '.');
  need(files.length <= maxCount, 'Choose at most ' + maxCount + ' files at a time.');
  need(files.reduce((sum, file) => sum + file.size, 0) <= maxMB * 1024 * 1024,
    'Choose files totaling less than ' + maxMB + ' MB.');
  return files;
}
export const formatBytes = bytes => new Intl.NumberFormat('en-US').format(bytes) + ' bytes';
