import {area, line, number, select, check, file, result, json, need, boundedFiles, formatBytes, hex, encodeBase64, decodeBase64} from './fields.js?v=20261202.3';

export const tools = [];
const add = (group, id, title, desc, fields, run, action) => tools.push({group,id,title,desc,fields,run,action});
const pdf = '.pdf,application/pdf';
const images = '.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,.ico,image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif';
const audio = 'audio/*,.wav,.m4a,.aac,.ogg,.mp3,.flac';
const video = 'video/*,.mp4,.m4v,.mov,.webm,.ogv';
const zip = '.zip,application/zip,application/x-zip-compressed';
const pdfLib = () => import('./vendor/pdf.js?v=20261202.3');
const zipLib = () => import('./vendor/archive.js?v=20261202.3');
const stem = name => name.replace(/\.[^.]+$/, '') || 'file';
const single = (files, maxMB = 60) => boundedFiles(files,1,maxMB,1)[0];
const blobResult = (blob,name,options = {}) => ({blob,name,...options});
const color = (key,label,value) => line(key,label,{kind:'color',value});
const imageInput = (multiple = false) => file('files',multiple ? 'Image files' : 'Image file',images,multiple);
const pdfInput = (multiple = false) => file('files',multiple ? 'PDF files' : 'PDF file',pdf,multiple);

function imageElement(source) {
  return new Promise((resolve,reject) => {
    const image = new Image();
    const url = URL.createObjectURL(source);
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(Error('This browser could not read the image. Try a JPEG, PNG, or WebP file.')); };
    image.src = url;
  });
}
async function decodeImage(source) {
  need(!/\.svgz?$/i.test(source.name) && source.type !== 'image/svg+xml', 'Choose a raster image such as PNG or JPEG.');
  for (const byte of new Uint8Array(await source.slice(0,1).arrayBuffer())) need(byte !== 60,'Choose a raster image such as PNG or JPEG.');
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(source); } catch { /* Use the browser image decoder as a fallback. */ }
  }
  return imageElement(source);
}
const imageFormat = (value = 'image/png') => select('format','Output format',
  [['image/png','PNG'],['image/jpeg','JPEG'],['image/webp','WebP'],['image/avif','AVIF · browser-dependent']],value);
const quality = number('quality','Quality · 1 to 100',82,{min:1,max:100,required:true});
const outWidth = number('width','Output width (px)',undefined,{min:1,max:8192,hint:'Leave blank to keep the original scale.'});
const outHeight = number('height','Output height (px)',undefined,{min:1,max:8192});
const turn = select('rotate','Rotation', [['0','None'],['90','90° clockwise'],['180','180°'],['270','90° counterclockwise']]);
const flip = select('flip','Flip',[['none','None'],['horizontal','Horizontal'],['vertical','Vertical']]);
function canvasOf(width,height) {
  need(width > 0 && height > 0 && width <= 16384 && height <= 16384 && width * height <= 32_000_000,
    'Choose dimensions under 16,384 pixels per side and 32 megapixels overall.');
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
function canvasBlob(canvas,type,quality) {
  return new Promise((resolve,reject) => {
    canvas.toBlob(blob => {
      if (!blob || blob.type !== type) reject(Error('Your browser cannot export this format. Try PNG, JPEG, or WebP.'));
      else resolve(blob);
    },type,quality);
  });
}
async function prepareImage(source,values) {
  const decoded = await decodeImage(source);
  try {
    const x = values.x || 0, y = values.y || 0;
    const sourceWidth = values.cropWidth ?? decoded.width - x;
    const sourceHeight = values.cropHeight ?? decoded.height - y;
    need(sourceWidth > 0 && sourceHeight > 0 && x + sourceWidth <= decoded.width && y + sourceHeight <= decoded.height,
      'The crop must fit inside the image (' + decoded.width + ' × ' + decoded.height + ' px).');
    const width = values.width ?? (values.height ? Math.max(1,Math.round(sourceWidth * values.height / sourceHeight)) : sourceWidth);
    const height = values.height ?? (values.width ? Math.max(1,Math.round(sourceHeight * values.width / sourceWidth)) : sourceHeight);
    const rotation = Number(values.rotate || 0);
    const quarter = rotation === 90 || rotation === 270;
    const canvas = canvasOf(quarter ? height : width, quarter ? width : height);
    const ctx = canvas.getContext('2d');
    const type = values.format || 'image/png';
    if (type === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    ctx.translate(canvas.width/2,canvas.height/2);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.scale(values.flip === 'horizontal' ? -1 : 1, values.flip === 'vertical' ? -1 : 1);
    ctx.imageSmoothingQuality = 'high';
    ctx.filter = {gray:'grayscale(1)',sepia:'sepia(1)',contrast:'contrast(1.35)'}[values.filter] || 'none';
    ctx.drawImage(decoded,x,y,sourceWidth,sourceHeight,-width/2,-height/2,width,height);
    const blob = await canvasBlob(canvas,type,(values.quality ?? 82)/100);
    const extension = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
    return {blob,name:stem(source.name) + '-toolbox.' + extension,w:canvas.width,h:canvas.height};
  } finally {
    decoded.close?.();
  }
}
const crop = [
  number('x','Crop left (px)',0,{min:0,required:true}),number('y','Crop top (px)',0,{min:0,required:true}),
  number('cropWidth','Crop width (px)',undefined,{min:1}),number('cropHeight','Crop height (px)',undefined,{min:1})
];
function imageTool(id,title,desc,options,action) {
  add('images',id,title,desc,[imageInput(),...options], async values => {
    const source = single(values.files,40);
    const {blob,name,w,h} = await prepareImage(source,values);
    const change = blob.size < source.size ? Math.round(100 * (1 - blob.size / source.size)) + '% smaller.'
      : blob.size > source.size ? 'Output is larger than the original.' : 'Same size as the original.';
    return blobResult(blob,name,{image:true,message:w + ' × ' + h + ' px · ' + formatBytes(blob.size) + '\n' + change});
  },action);
}
imageTool('image-compress','Image Compressor','Adjust quality and download a smaller JPEG or WebP.',[imageFormat('image/webp'),quality,outWidth],'Compress image');
imageTool('image-convert','Image Converter','Convert among browser-supported raster formats.',[imageFormat(),quality],'Convert image');
imageTool('image-resize','Image Resizer','Resize to exact dimensions or keep the original ratio.',[outWidth,outHeight,imageFormat(),quality],'Resize image');
imageTool('image-crop','Image Cropper','Crop to a rectangle using pixel coordinates.',[...crop,imageFormat()],'Crop image');
imageTool('image-rotate','Image Rotator','Rotate or mirror a photo.',[turn,flip,imageFormat()],'Transform image');
imageTool('image-metadata-remove','Remove Image Metadata','Re-encode pixels to remove original EXIF and location data.',[imageFormat(),quality],'Strip metadata');
imageTool('photo-editor','Photo Editor','Crop, resize, rotate, flip, and apply a color filter.',
  [...crop,outWidth,outHeight,turn,flip,select('filter','Filter',[['none','None'],['gray','Grayscale'],['sepia','Sepia'],['contrast','High contrast']]),imageFormat(),quality],'Apply edits');
add('images','batch-images','Batch Image Processor','Convert or resize a set of images and download them in a ZIP.',[imageInput(true),outWidth,outHeight,imageFormat('image/webp'),quality],
  async values => {
    const sources = boundedFiles(values.files,1,60,25);
    const {zipSync} = await zipLib();
    const entries = Object.create(null);
    let total = 0;
    for (const [index,source] of sources.entries()) {
      const {blob,name} = await prepareImage(source,values);
      total += blob.size;
      need(total <= 120 * 1024 * 1024, 'The converted images total more than 120 MB. Choose fewer images or smaller dimensions.');
      entries[(index+1) + '-' + name] = new Uint8Array(await blob.arrayBuffer());
    }
    return blobResult(new Blob([zipSync(entries,{level:0})],{type:'application/zip'}),'converted-images.zip',{message:sources.length + ' images ready.'});
  },'Process images');

async function loadPdf(PDFDocument,source) {
  try { return await PDFDocument.load(await source.arrayBuffer(),{updateMetadata:false}); }
  catch (error) { throw Error(source.name + ': ' + (error.message || 'This PDF could not be read.')); }
}
const pdfBlob = async (doc,name,message) =>
  blobResult(new Blob([await doc.save()],{type:'application/pdf'}),name,{message});
function pageList(text,count) {
  const value = text.trim();
  if (!value) return Array.from({length:count},(_,i)=>i);
  const pages = [];
  for (const part of value.split(',')) {
    const range = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    need(range,'Use comma-separated pages and ranges, for example 1, 3-5.');
    const first = Number(range[1]), last = Number(range[2] || range[1]);
    need(first >= 1 && first <= count && last >= 1 && last <= count, 'Pages must be between 1 and ' + count + '.');
    const direction = first <= last ? 1 : -1;
    for (let page = first; page !== last + direction; page += direction) {
      pages.push(page-1);
      need(pages.length <= 2500, 'Choose at most 2,500 output pages.');
    }
  }
  return pages;
}
add('pdf','pdf-merge','Merge PDF','Combine PDF files in the order shown.',[pdfInput(true)],async ({files}) => {
  const sources = boundedFiles(files,2,65,30);
  const {PDFDocument} = await pdfLib();
  const merged = await PDFDocument.create();
  for (const source of sources) {
    const doc = await loadPdf(PDFDocument,source);
    for (const page of await merged.copyPages(doc,doc.getPageIndices())) merged.addPage(page);
  }
  return pdfBlob(merged,'merged.pdf',merged.getPageCount() + ' pages merged.');
},'Merge PDFs');
const rangeField = line('pages','Page numbers or ranges',{placeholder:'1, 3-5',hint:'Leave blank to use all pages.'});
for (const [id,title,desc,action] of [
  ['pdf-extract','Extract PDF Pages','Save selected pages in a new document.','Extract pages'],
  ['pdf-reorder','Reorder PDF Pages','Enter page numbers in the order you want.','Reorder pages'],
  ['pdf-delete','Delete PDF Pages','Remove the specified pages and save a new copy.','Delete pages']
]) {
  add('pdf',id,title,desc,[pdfInput(),{...rangeField,required:true,hint:id === 'pdf-delete' ? 'List the pages to remove.' : 'Pages are copied in the order entered.'}],
    async ({files,pages}) => {
      const source = single(files);
      const {PDFDocument} = await pdfLib();
      const doc = await loadPdf(PDFDocument,source);
      need(pages.trim(),'Enter page numbers.');
      const requested = pageList(pages,doc.getPageCount());
      const indices = id === 'pdf-delete' ? doc.getPageIndices().filter(page => !requested.includes(page)) : requested;
      need(indices.length,'At least one page must be kept.');
      const output = await PDFDocument.create();
      for (const page of await output.copyPages(doc,indices)) output.addPage(page);
      return pdfBlob(output,stem(source.name)+'-'+id.slice(4)+'.pdf',indices.length + ' pages ready.');
    },action);
}
add('pdf','pdf-split','Split PDF','Save pages as separate PDFs in a ZIP.',[pdfInput(),rangeField],async ({files,pages}) => {
  const source = single(files,45);
  const [{PDFDocument},{zipSync}] = await Promise.all([pdfLib(),zipLib()]);
  const doc = await loadPdf(PDFDocument,source);
  const indices = [...new Set(pageList(pages,doc.getPageCount()))];
  need(indices.length <= 250, 'Split at most 250 pages at a time.');
  const entries = Object.create(null);
  let size = 0;
  for (const index of indices) {
    const piece = await PDFDocument.create();
    piece.addPage((await piece.copyPages(doc,[index]))[0]);
    const bytes = await piece.save();
    size += bytes.length;
    need(size <= 120 * 1024 * 1024,'Split fewer pages at a time.');
    entries['page-' + String(index+1).padStart(String(doc.getPageCount()).length,'0') + '.pdf'] = bytes;
  }
  return blobResult(new Blob([zipSync(entries,{level:0})],{type:'application/zip'}),stem(source.name)+'-pages.zip',{message:indices.length+' PDF files ready.'});
},'Split PDF');
add('pdf','pdf-rotate','Rotate PDF Pages','Rotate selected pages and save a copy.',[pdfInput(),rangeField,
  select('rotation','Rotation',[['90','90° clockwise'],['180','180°'],['270','90° counterclockwise']])],
  async ({files,pages,rotation}) => {
    const source = single(files);
    const {PDFDocument,degrees} = await pdfLib();
    const doc = await loadPdf(PDFDocument,source);
    const indices = [...new Set(pageList(pages,doc.getPageCount()))];
    for (const index of indices) {
      const page = doc.getPage(index);
      page.setRotation(degrees((page.getRotation().angle + Number(rotation)) % 360));
    }
    return pdfBlob(doc,stem(source.name)+'-rotated.pdf',indices.length + ' pages rotated.');
  },'Rotate pages');
add('pdf','images-to-pdf','Images to PDF','Make a PDF with one image per page.',[imageInput(true),
  select('size','Page size',[['letter','US Letter'],['a4','A4'],['image','Match the image']])],async ({files,size}) => {
  const {PDFDocument} = await pdfLib();
  const doc = await PDFDocument.create();
  for (const source of boundedFiles(files,1,65,30)) {
    const {blob} = await prepareImage(source,{format:'image/jpeg',quality:92});
    const image = await doc.embedJpg(await blob.arrayBuffer());
    const [w,h] = {letter:[612,792],a4:[595.28,841.89],image:[image.width*.75,image.height*.75]}[size];
    const margin = size === 'image' ? 0 : 24;
    const scale = Math.min((w-2*margin)/image.width,(h-2*margin)/image.height);
    doc.addPage([w,h]).drawImage(image,{x:(w-image.width*scale)/2,y:(h-image.height*scale)/2,width:image.width*scale,height:image.height*scale});
  }
  return pdfBlob(doc,'images.pdf',doc.getPageCount()+' pages ready.');
},'Create PDF');
add('pdf','pdf-metadata','PDF Metadata','Read a document’s title, author, and page count.',[pdfInput()],async ({files}) => {
  const {PDFDocument} = await pdfLib();
  const doc = await loadPdf(PDFDocument,single(files));
  return json({pages:doc.getPageCount(),title:doc.getTitle(),author:doc.getAuthor(),subject:doc.getSubject(),
    creator:doc.getCreator(),producer:doc.getProducer(),created:doc.getCreationDate(),modified:doc.getModificationDate()},'pdf-metadata.json');
},'Read metadata');
add('pdf','pdf-page-numbers','Add PDF Page Numbers','Stamp page numbers at the bottom of every page.',[pdfInput(),
  number('start','Start at',1,{min:0,max:999999,required:true})],async ({files,start}) => {
  const source = single(files);
  const {PDFDocument,StandardFonts,rgb} = await pdfLib();
  const doc = await loadPdf(PDFDocument,source);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.getPages().forEach((page,index) => {
    const text = String(index + start);
    page.drawText(text,{x:(page.getWidth()-font.widthOfTextAtSize(text,10))/2,y:14,size:10,font,color:rgb(.2,.2,.2)});
  });
  return pdfBlob(doc,stem(source.name)+'-numbered.pdf',doc.getPageCount()+' pages numbered.');
},'Add page numbers');

function identify(bytes) {
  const signature = hex(bytes.subarray(0,12));
  const formats = [
    ['255044462d','PDF'],['89504e470d0a1a0a','PNG'],['ffd8ff','JPEG'],['47494638','GIF'],
    ['504b0304','ZIP or Open XML document'],['504b0506','Empty ZIP'],['1f8b','Gzip'],['424d','BMP'],['664c6143','FLAC'],
    ['4f676753','Ogg'],['494433','MP3'],['774f4646','WOFF'],['774f4632','WOFF2'],['1a45dfa3','WebM or Matroska'],
    ['377abcaf271c','7-Zip'],['00000100','ICO']
  ];
  if (signature.startsWith('52494646')) {
    const format = new TextDecoder().decode(bytes.subarray(8,12));
    return {'WEBP':'WebP','WAVE':'WAV','AVI ':'AVI'}[format] || 'RIFF';
  }
  if (signature.slice(8,16) === '66747970') return 'ISO media (MP4, AVIF, or HEIF)';
  return formats.find(([prefix])=>signature.startsWith(prefix))?.[1] || 'Unknown binary or plain text';
}
add('files','file-inspector','File Inspector','Inspect the file type, size, and first bytes.',[file('files','File')],async ({files}) => {
  const source = files[0];
  need(source,'Choose a file.');
  const bytes = new Uint8Array(await source.slice(0,256).arrayBuffer());
  const rows = [];
  for (let i=0;i<bytes.length;i+=16) {
    const row = bytes.subarray(i,i+16);
    rows.push(i.toString(16).padStart(4,'0')+'  '+hex(row).match(/../g).join(' ').padEnd(47,' ')+'  '+
      Array.from(row,byte=>byte>=32 && byte<127 ? String.fromCharCode(byte) : '.').join(''));
  }
  return result([source.name,formatBytes(source.size),'Reported type: '+(source.type || 'None'),
    'Detected signature: '+identify(bytes),'',...rows].join('\n'));
},'Inspect file');
add('files','file-type-detector','File Type Detector','Identify common file formats by their signature.',[file('files','File')],async ({files}) => {
  need(files[0],'Choose a file.');
  return result(identify(new Uint8Array(await files[0].slice(0,24).arrayBuffer())));
},'Detect type');
add('files','zip-create','ZIP Creator','Pack local files into a ZIP archive.',[file('files','Files to add','',true)],async ({files}) => {
  const {zipSync} = await zipLib();
  const entries = Object.create(null);
  for (const source of boundedFiles(files,1,80,100)) {
    const clean = source.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/^[. ]+|[. ]+$/g,'') || 'file';
    let name = clean;
    let duplicate = 2;
    while (Object.hasOwn(entries,name)) name = duplicate++ + '-' + clean;
    entries[name] = new Uint8Array(await source.arrayBuffer());
  }
  const bytes = zipSync(entries,{level:3});
  return blobResult(new Blob([bytes],{type:'application/zip'}),'archive.zip',{message:files.length + ' files archived.'});
},'Create ZIP');
add('files','zip-tool','ZIP Extractor','Inspect a ZIP and download individual entries.',[file('files','ZIP archive',zip)],async ({files}) => {
  const {unzipSync} = await zipLib();
  const source = single(files,50);
  const data = new Uint8Array(await source.arrayBuffer());
  let total = 0, count = 0;
  const entries = unzipSync(data,{filter:({originalSize,name}) => {
    const parts = name.split(/[\\/]/);
    need(!parts.includes('..') && !/^[\\/:]/.test(name) && !name.includes(':'),'The ZIP contains an unsafe filename.');
    if (/[\\/]$/.test(name)) return false;
    need(++count <= 150,'This tool opens ZIPs with up to 150 files.');
    total += originalSize;
    need(total <= 85 * 1024 * 1024,'This ZIP expands to more than 85 MB.');
    return true;
  }});
  const downloads = Object.entries(entries).map(([name,bytes]) => ({
    name:name.split(/[\\/]/).at(-1),
    blob:new Blob([bytes],{type:'application/octet-stream'})
  }));
  return {text:Object.entries(entries).map(([name,bytes])=>name+' · '+formatBytes(bytes.length)).join('\n'),
    downloads,message:downloads.length + ' files found.'};
},'Open ZIP');
add('files','file-to-base64','File to Base64','Encode a local file as Base64.',[file('files','File')],async ({files}) => {
  const source = single(files,8);
  return result(encodeBase64(new Uint8Array(await source.arrayBuffer())),source.name+'.base64.txt');
},'Encode file');
add('files','base64-to-file','Base64 to File','Decode a Base64 string into a downloadable file.',[area('text','Base64 input',{required:true}),
  line('name','Output filename',{value:'decoded.bin',required:true,maxLength:120})],({text,name}) => {
  need(text.length <= 12 * 1024 * 1024,'Enter less than 12 MB of Base64 text.');
  return blobResult(new Blob([decodeBase64(text)],{type:'application/octet-stream'}),name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_'));
},'Decode file');

const hashOptions = select('algorithm','Algorithm',['SHA-256','SHA-384','SHA-512','SHA-1']);
add('security','file-hash','File Hash / Checksum','Calculate the SHA checksum of a local file.',[file('files','File'),hashOptions],async ({files,algorithm}) => {
  const data = await single(files,120).arrayBuffer();
  return result(hex(new Uint8Array(await crypto.subtle.digest(algorithm,data))));
},'Calculate checksum');
add('security','image-info','Image Inspector','Read pixel dimensions and file details.',[imageInput()],async ({files}) => {
  const source = single(files,40);
  const decoded = await decodeImage(source);
  try {
    return result([source.name,source.type || 'Unknown media type',decoded.width+' × '+decoded.height+' px',formatBytes(source.size)].join('\n'));
  } finally { decoded.close?.(); }
},'Inspect image');

async function audioBuffer(source) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  try { return await ctx.decodeAudioData(await source.arrayBuffer()); }
  catch { throw Error('Your browser could not decode this audio file. Try WAV or MP3.'); }
  finally { await ctx.close(); }
}
add('media','audio-inspector','Audio Inspector','Read duration, sample rate, and channel count.',[file('files','Audio file',audio)],async ({files}) => {
  const source = single(files,35);
  const buffer = await audioBuffer(source);
  return result([source.name,'Duration: '+buffer.duration.toFixed(3)+' seconds','Sample rate: '+buffer.sampleRate+' Hz',
    'Channels: '+buffer.numberOfChannels,'File size: '+formatBytes(source.size)].join('\n'));
},'Inspect audio');
function wave(buffer,start,end) {
  const frames = end - start;
  const channels = buffer.numberOfChannels;
  const size = frames * channels * 2;
  need(size <= 100 * 1024 * 1024,'Choose a shorter audio segment.');
  const output = new ArrayBuffer(44+size);
  const view = new DataView(output);
  const label = (offset,text) => [...text].forEach((ch,i)=>view.setUint8(offset+i,ch.charCodeAt(0)));
  label(0,'RIFF'); view.setUint32(4,36+size,true); label(8,'WAVE'); label(12,'fmt ');
  view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,channels,true);
  view.setUint32(24,buffer.sampleRate,true); view.setUint32(28,buffer.sampleRate*channels*2,true);
  view.setUint16(32,channels*2,true); view.setUint16(34,16,true); label(36,'data'); view.setUint32(40,size,true);
  const data = Array.from({length:channels},(_,channel)=>buffer.getChannelData(channel));
  let offset = 44;
  for (let frame=start;frame<end;frame++) {
    for (const channel of data) {
      const sample = Math.max(-1,Math.min(1,channel[frame]));
      view.setInt16(offset,sample < 0 ? sample*32768 : sample*32767,true);
      offset += 2;
    }
  }
  return new Blob([output],{type:'audio/wav'});
}
add('media','audio-trimmer','Audio Trimmer','Cut an audio clip and export it as WAV.',
  [file('files','Audio file',audio),number('start','Start (seconds)',0,{min:0,step:'any',required:true}),number('end','End (seconds)',undefined,{min:0,step:'any',hint:'Leave blank to use the end of the file.'})],
  async ({files,start,end}) => {
    const source = single(files,35);
    const buffer = await audioBuffer(source);
    const finish = end ?? buffer.duration;
    need(finish > start && finish <= buffer.duration, 'Choose a range within the file’s ' + buffer.duration.toFixed(3) + ' seconds.');
    const first = Math.floor(start*buffer.sampleRate), last = Math.min(buffer.length,Math.round(finish*buffer.sampleRate));
    need(last > first,'Choose a range at least one sample long.');
    return blobResult(wave(buffer,first,last),stem(source.name)+'-clip.wav',{message:(finish-start).toFixed(3)+' seconds exported.'});
  },'Trim audio');
function awaitMedia(element,event) {
  return new Promise((resolve,reject) => {
    const cleanup = () => { clearTimeout(timer); element.removeEventListener(event,success); element.removeEventListener('error',fail); };
    const success = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(Error('Your browser could not read this video. Try MP4 or WebM.')); };
    const timer = setTimeout(fail,12000);
    element.addEventListener(event,success);
    element.addEventListener('error',fail);
  });
}
add('media','video-frames','Video Frame Extractor','Save a still image at a specific time in a video.',
  [file('files','Video file',video),number('time','Time (seconds)',0,{min:0,step:'any',required:true})],async ({files,time}) => {
    const source = single(files,200);
    const element = document.createElement('video');
    element.preload = 'auto';
    element.muted = true;
    const url = URL.createObjectURL(source);
    try {
      const first = awaitMedia(element,'loadeddata');
      element.src = url;
      await first;
      need(time < element.duration,'Choose a time before the video ends.');
      if (time > 0) {
        const seek = awaitMedia(element,'seeked');
        element.currentTime = time;
        await seek;
      }
      const canvas = canvasOf(element.videoWidth,element.videoHeight);
      canvas.getContext('2d').drawImage(element,0,0);
      return blobResult(await canvasBlob(canvas,'image/png'),stem(source.name)+'-frame.png',{image:true,message:'Frame at '+time+' seconds.'});
    } finally {
      element.removeAttribute('src');
      element.load();
      URL.revokeObjectURL(url);
    }
  },'Extract frame');
