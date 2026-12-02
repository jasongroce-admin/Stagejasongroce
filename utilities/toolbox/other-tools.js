import {area, line, number, select, check, result, json, need, lines, utf8, hex, encodeBase64} from './fields.js?v=20261202.2';

export const tools = [];
const add = (group,id,title,desc,fields,run,action) => tools.push({group,id,title,desc,fields,run,action});
const color = (key,label,value) => line(key,label,{kind:'color',value});
const amount = (key,label,value) => number(key,label,value,{min:0,step:'any',required:true});
const numeric = (key,label,value) => number(key,label,value,{step:'any',required:true});
const displayNumber = (value,digits = 8) => new Intl.NumberFormat('en-US',{maximumFractionDigits:digits}).format(value);
const money = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value);
const decimal = value => Math.round((value + Number.EPSILON) * 100) / 100;

const units = {
  length:['Length', [['mm',.001],['cm',.01],['m',1],['km',1000],['in',.0254],['ft',.3048],['yd',.9144],['mi',1609.344]]],
  weight:['Weight', [['mg',.000001],['g',.001],['kg',1],['oz',.028349523125],['lb',.45359237],['metric ton',1000]]],
  temperature:['Temperature', [['°C'],['°F'],['K']]],
  speed:['Speed', [['m/s',1],['km/h',1/3.6],['mph',.44704],['knot',1852/3600]]],
  area:['Area', [['m²',1],['km²',1e6],['ft²',.09290304],['yd²',.83612736],['acre',4046.8564224],['hectare',10000]]],
  volume:['Volume', [['mL',.001],['L',1],['US fl oz',.0295735295625],['US cup',.2365882365],['US pint',.473176473],['US gallon',3.785411784],['UK gallon',4.54609]]],
  data:['Data Size', [['B',1],['kB',1000],['MB',1e6],['GB',1e9],['TB',1e12],['KiB',1024],['MiB',1048576],['GiB',1073741824]]],
  time:['Time', [['ms',.001],['s',1],['min',60],['h',3600],['day',86400],['week',604800]]],
  pressure:['Pressure', [['Pa',1],['kPa',1000],['bar',1e5],['psi',6894.757293168],['atm',101325]]],
  energy:['Energy', [['J',1],['kJ',1000],['kcal',4184],['Wh',3600],['kWh',3600000]]]
};
function convertUnit(value,from,to,group) {
  need(Number.isFinite(value),'Enter a number.');
  if (group === 'temperature') {
    const celsius = from === '°C' ? value : from === '°F' ? (value-32)*5/9 : value-273.15;
    need(celsius >= -273.150000001,'The input is below absolute zero.');
    return to === '°C' ? celsius : to === '°F' ? celsius*9/5+32 : Math.max(0,celsius+273.15);
  }
  const factors = new Map(units[group][1]);
  const converted = value * (factors.get(from) / factors.get(to));
  need(Number.isFinite(converted),'The converted number is too large.');
  return converted;
}
function shown(value) {
  return value !== 0 && (Math.abs(value) < 1e-6 || Math.abs(value) >= 1e15) ? value.toExponential(6) : displayNumber(value);
}
for (const [id,[title,group]] of Object.entries(units)) {
  const choices = group.map(([name])=>name);
  add('utilities',id+'-converter',title+' Converter','Convert commonly used '+title.toLowerCase()+' units.',
    [numeric('value','Value',1),select('from','From',choices,choices[0]),select('to','To',choices,choices[1])],
    ({value,from,to})=>result(shown(value)+' '+from+' = '+shown(convertUnit(value,from,to,id))+' '+to),'Convert');
}
const everyUnit = Object.entries(units).flatMap(([id,[title,group]]) => group.map(([name])=>[id+'|'+name,title+' · '+name]));
add('utilities','unit-converter','Unit Converter','Convert length, weight, temperature, data size, and more.',
  [numeric('value','Value',1),select('from','From unit',everyUnit,'length|mi'),select('to','To unit',everyUnit,'length|km')],
  ({value,from,to}) => {
    const [group,src] = from.split('|'), [target,dst] = to.split('|');
    need(group === target,'Choose two units from the same measurement group.');
    return result(shown(value)+' '+src+' = '+shown(convertUnit(value,src,dst,group))+' '+dst);
  },'Convert units');
add('utilities','aspect-ratio','Aspect Ratio Calculator','Find an image ratio and calculate a scaled height.',
  [number('width','Width',1920,{min:1,max:1000000,required:true}),number('height','Height',1080,{min:1,max:1000000,required:true}),
    number('target','New width',undefined,{min:1,max:1000000})],({width,height,target}) => {
    let a = width, b = height;
    while (b) [a,b] = [b,a%b];
    return result(width/a + ':' + height/a + (target ? '\nScaled: '+target+' × '+Math.round(target*height/width)+' px' : ''));
  },'Calculate ratio');
add('utilities','percentage-calculator','Percentage Calculator','Calculate a percentage, share, or change.',
  [select('mode','Calculation',[['of','A percent of B'],['share','A as a percent of B'],['change','Percent change from A to B']]),
    numeric('a','A',20),numeric('b','B',150)],({mode,a,b}) => {
    if (mode === 'of') return result(shown(a/100*b));
    if (mode === 'share') { need(b !== 0,'B cannot be zero.'); return result(shown(a/b*100)+'%'); }
    need(a !== 0,'A cannot be zero.');
    return result(shown((b-a)/Math.abs(a)*100)+'%');
  },'Calculate');
add('utilities','date-difference','Date Difference','Count calendar days between two dates.',
  [line('a','Start date',{kind:'date',required:true}),line('b','End date',{kind:'date',required:true})],({a,b}) => {
    const days = (Date.parse(b)-Date.parse(a))/86400000;
    return result(days+' days\n'+Math.trunc(days/7)+' weeks and '+Math.abs(days%7)+' days');
  },'Count days');
add('utilities','qr-generator','QR Code Generator','Turn a URL or text into downloadable QR artwork.',
  [area('text','URL or text',{required:true,maxLength:2000}), select('level','Error correction',[['M','Medium'],['L','Low'],['Q','Quartile'],['H','High']])],
  async ({text,level}) => {
    const {qrcode,utf8Bytes} = await import('./vendor/qr.js?v=20261202.2');
    qrcode.stringToBytes = utf8Bytes;
    const code = qrcode(0,level);
    try { code.addData(text,'Byte'); code.make(); }
    catch { throw Error('The text does not fit this QR code. Try shorter text or lower error correction.'); }
    const size = code.getModuleCount(), scale = 9, margin = 4;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = (size+margin*2)*scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#000';
    for (let row=0;row<size;row++) for (let col=0;col<size;col++) {
      if (code.isDark(row,col)) ctx.fillRect((col+margin)*scale,(row+margin)*scale,scale,scale);
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
    const svg = new Blob([code.createSvgTag(4,16)],{type:'image/svg+xml'});
    return {blob,name:'qr-code.png',image:true,downloads:[{blob:svg,name:'qr-code.svg'}],message:size+' × '+size+' modules. Test with your camera before sharing.'};
  },'Make QR code');

const rgb = value => (value.match(/.{2}/g) || []).slice(0,3).map(part => parseInt(part,16));
const channels = value => rgb(value.slice(1));
const fromChannels = values => '#'+values.map(ch=>Math.round(Math.min(255,Math.max(0,ch))).toString(16).padStart(2,'0')).join('');
function hsl(hexColor) {
  const [r,g,b] = channels(hexColor).map(value=>value/255);
  const max = Math.max(r,g,b), min = Math.min(r,g,b), delta = max-min, lightness = (max+min)/2;
  if (!delta) return [0,0,lightness*100];
  const hue = max === r ? (g-b)/delta : max === g ? (b-r)/delta+2 : (r-g)/delta+4;
  return [(hue+6)%6*60,delta/(1-Math.abs(2*lightness-1))*100,lightness*100];
}
function swatches(colors,gradient) {
  const canvas = document.createElement('canvas');
  canvas.width = 420; canvas.height = 90;
  canvas.setAttribute('aria-label', gradient ? 'Gradient preview' : 'Color preview');
  canvas.setAttribute('role','img');
  const ctx = canvas.getContext('2d');
  if (gradient !== undefined) {
    const a = gradient * Math.PI / 180, x = Math.sin(a), y = -Math.cos(a);
    const half = (Math.abs(canvas.width*x)+Math.abs(canvas.height*y))/2;
    const fill = ctx.createLinearGradient(210-x*half,45-y*half,210+x*half,45+y*half);
    colors.forEach((c,i) => fill.addColorStop(i/(colors.length-1),c));
    ctx.fillStyle = fill;
    ctx.fillRect(0,0,canvas.width,canvas.height);
  } else colors.forEach((c,i) => {
    const width = canvas.width/colors.length;
    ctx.fillStyle = c;
    ctx.fillRect(i*width,0,width,canvas.height);
  });
  return canvas;
}
add('design','color-tools','Color Picker','Get HEX, RGB, and HSL for a color.',[color('value','Color','#2d7667')],({value}) => ({
  ...result(value+'\nrgb('+channels(value).join(', ')+')\nhsl('+hsl(value).map((v,i)=>displayNumber(v,1)+(i?'%':'')).join(', ')+')'),
  preview:swatches([value])
}),'Convert color');
add('design','gradient-generator','Gradient Generator','Preview a two-color gradient and copy its CSS.',
  [color('a','Start color','#1d675a'),color('b','End color','#dda178'),number('angle','Angle (degrees)',120,{min:0,max:360,required:true})],
  ({a,b,angle}) => ({...result('background: linear-gradient('+angle+'deg, '+a+', '+b+');','gradient.css','text/css'),preview:swatches([a,b],angle)}),'Make gradient');
add('design','palette-generator','Palette Generator','Make a five-color tint and shade palette.',
  [color('value','Base color','#2d7667')],({value}) => {
    const colors = [-.65,-.32,0,.32,.65].map(factor=>fromChannels(channels(value).map(channel=>channel+Math.abs(factor)*((factor<0 ? 0 : 255)-channel))));
    return {...result(colors.join('\n'),'palette.txt'),preview:swatches(colors)};
  },'Make palette');
add('design','contrast-checker','Contrast Checker','Check WCAG contrast for text and interface colors.',
  [color('a','Foreground','#16372e'),color('b','Background','#ffffff')],({a,b}) => {
    function luminosity(value) {
      const [r,g,b] = channels(value).map(ch=>ch/255).map(ch=>ch<=.04045?ch/12.92:((ch+.055)/1.055)**2.4);
      return .2126*r+.7152*g+.0722*b;
    }
    const [lo,hi] = [luminosity(a),luminosity(b)].sort((x,y)=>x-y);
    const ratio = (hi+.05)/(lo+.05);
    return {...result(ratio.toFixed(2)+':1\nAA normal text: '+(ratio>=4.5?'Pass':'Fail')+
      '\nAA large text: '+(ratio>=3?'Pass':'Fail')+'\nAAA normal text: '+(ratio>=7?'Pass':'Fail')+
      '\nAAA large text: '+(ratio>=4.5?'Pass':'Fail')),preview:swatches([a,b])};
  },'Check contrast');
add('design','px-to-rem','PX ⇄ REM Converter','Convert a CSS size using the root font size.',
  [numeric('value','Value',24),amount('root','Root size (px)',16),select('from','Direction',[['px','px to rem'],['rem','rem to px']])],
  ({value,root,from}) => {
    need(root>0,'Root size must be greater than zero.');
    return result(shown(from==='px'?value/root:value*root)+(from==='px'?'rem':'px'));
  },'Convert');
add('design','border-radius','Border Radius','Generate four-corner border-radius CSS.',
  [amount('tl','Top left (px)',12),amount('tr','Top right (px)',12),amount('br','Bottom right (px)',12),amount('bl','Bottom left (px)',12)],
  ({tl,tr,br,bl})=>result('border-radius: '+[tl,tr,br,bl].map(value=>value+'px').join(' ')+';','radius.css','text/css'),'Build CSS');
add('design','shadow-generator','Shadow Generator','Generate box-shadow CSS.',
  [numeric('x','Horizontal offset (px)',0),numeric('y','Vertical offset (px)',8),amount('blur','Blur (px)',24),
    numeric('spread','Spread (px)',0),color('value','Color','#172e2b'),number('opacity','Opacity (%)',20,{min:0,max:100,required:true}),
    check('inset','Inset shadow')],({x,y,blur,spread,value,opacity,inset}) =>
    result('box-shadow: '+(inset?'inset ':'')+[x,y,blur,spread].map(n=>n+'px').join(' ')+' rgb('+channels(value).join(' ')+' / '+opacity+'%);','shadow.css','text/css'),'Build CSS');

const passwordGroups = [['upper','ABCDEFGHIJKLMNOPQRSTUVWXYZ','Uppercase'],['lower','abcdefghijklmnopqrstuvwxyz','Lowercase'],
  ['digits','0123456789','Digits'],['symbols','!@#$%^&*()-_=+[]{}:,.?','Symbols']];
function randomIndex(length) {
  const limit = 256 - (256 % length);
  const random = new Uint8Array(1);
  do crypto.getRandomValues(random); while (random[0] >= limit);
  return random[0] % length;
}
add('security','password-generator','Password Generator','Generate a password with browser cryptographic randomness.',
  [number('length','Length',24,{min:4,max:256,required:true}),...passwordGroups.map(([key,,label])=>check(key,label,true)),
    check('avoid','Avoid easily confused characters')], values => {
    const groups = passwordGroups.filter(([key])=>values[key]).map(([,alphabet])=>values.avoid ? alphabet.replace(/[0O1lI]/g,'') : alphabet);
    need(groups.length,'Choose at least one character set.');
    const pool = groups.join('');
    const output = groups.map(alphabet=>alphabet[randomIndex(alphabet.length)]);
    while (output.length < values.length) output.push(pool[randomIndex(pool.length)]);
    for (let i=output.length-1;i>0;i--) {
      const j = randomIndex(i+1);
      [output[i],output[j]] = [output[j],output[i]];
    }
    return result(output.join(''));
  },'Generate password');
add('security','random-string','Random String Generator','Generate random letters, numbers, or URL-safe characters.',
  [number('length','Length',24,{min:1,max:4096,required:true}),select('mode','Alphabet',[['url','URL-safe'],['alnum','Letters and numbers'],['hex','Hexadecimal'],['digits','Digits']])],
  ({length,mode}) => {
    const alphabet = {url:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',alnum:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      hex:'0123456789abcdef',digits:'0123456789'}[mode];
    return result(Array.from({length},()=>alphabet[randomIndex(alphabet.length)]).join(''));
  },'Generate string');
add('security','secret-key','Secret Key Generator','Generate random key bytes as hex or Base64.',
  [select('size','Key size',[['16','128 bits'],['32','256 bits'],['64','512 bits']],'32'),select('format','Output',['Hex','Base64','Base64URL'])],
  ({size,format}) => {
    const bytes = crypto.getRandomValues(new Uint8Array(Number(size)));
    const encoded = encodeBase64(bytes);
    return result(format==='Hex'?hex(bytes):format==='Base64'?encoded:encoded.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''));
  },'Generate key');
add('security','hash-generator','Hash Generator','Generate a SHA hash from UTF-8 text.',
  [area('text','Text'),select('algorithm','Algorithm',['SHA-256','SHA-384','SHA-512','SHA-1'])],
  async ({text,algorithm})=>result(hex(new Uint8Array(await crypto.subtle.digest(algorithm,utf8.encode(text))))),'Hash text');
add('security','text-redactor','Text Redactor','Replace common email addresses and phone numbers with placeholders.',
  [area('text','Text'),check('email','Mask email addresses',true),check('phone','Mask North American phone numbers',true)],
  ({text,email,phone}) => {
    if (email) text = text.replace(/\b[\w.%+-]+@[\w.-]+\.[a-z]{2,}\b/gi,'[EMAIL]');
    if (phone) text = text.replace(/(?<!\d)(?:\+?1[.\s-]?)?(?:\(\d{3}\)|\d{3})[.\s-]?\d{3}[.\s-]?\d{4}(?!\d)/g,'[PHONE]');
    return {...result(text),message:'Review the result for other private details before sharing.'};
  },'Mask text');
add('security','url-cleaner','URL Cleaner','Remove common tracking query parameters.',
  [line('url','Web URL',{required:true,placeholder:'https://example.com/?utm_source=example'})],({url})=>{
    let parsed;
    try { parsed = new URL(url.trim()); } catch { throw Error('Enter a complete web URL.'); }
    need(['http:','https:'].includes(parsed.protocol),'Enter an HTTP or HTTPS URL.');
    const removable = /^(utm_.*|fbclid|gclid|msclkid|igshid|mc_cid|mc_eid|dclid|wbraid|gbraid)$/i;
    [...parsed.searchParams.keys()].filter(key=>removable.test(key)).forEach(key=>parsed.searchParams.delete(key));
    return result(parsed.href);
  },'Clean URL');

add('social','social-character-counter','Social Character Counter','Compare your draft against a character limit you set.',
  [area('text','Draft'),number('limit','Character limit',280,{min:1,max:100000,required:true})],({text,limit})=>{
    const count = [...text].length;
    return result(count+' characters\n'+Math.abs(limit-count)+(count<=limit?' remaining':' over the limit'));
  },'Count draft');
add('social','caption-formatter','Caption Formatter','Tidy a caption and append tags once.',
  [area('text','Caption'),line('tags','Hashtags',{placeholder:'garden, indiana, #weekend'})],({text,tags})=>{
    const tail = [...new Set(tags.replace(/#/g,'').split(/[\s,]+/).filter(tag=>/^[\p{L}\p{M}\p{N}_]+$/u.test(tag.toLowerCase())))];
    const body = lines(text.trim()).map(line=>line.trimEnd()).join('\n').replace(/\n{3,}/g,'\n\n');
    return result([body,tail.map(tag=>'#'+tag).join(' ')].filter(Boolean).join('\n\n'),'caption.txt');
  },'Format caption');
add('social','utm-builder','UTM Link Builder','Add standard campaign fields to a web address.',
  [line('url','Destination URL',{required:true,placeholder:'https://example.com/'}),line('source','Source',{required:true}),
    line('medium','Medium',{required:true}),line('campaign','Campaign',{required:true}),line('term','Term'),line('content','Content')],
  values => {
    let url;
    try { url = new URL(values.url.trim()); } catch { throw Error('Enter a complete web URL.'); }
    need(['https:','http:'].includes(url.protocol),'Enter an HTTP or HTTPS URL.');
    for (const key of ['source','medium','campaign','term','content']) {
      if (values[key].trim()) url.searchParams.set('utm_'+key,values[key].trim());
    }
    return result(url.href);
  },'Build link');

add('business','profit-margin','Profit Margin Calculator','Calculate gross profit, margin, and markup.',
  [amount('cost','Cost ($)',70),amount('price','Selling price ($)',100)],({cost,price})=>
    result('Gross profit: '+money(price-cost)+'\nMargin: '+(price?shown((price-cost)/price*100)+'%':'Undefined at zero price')+
      '\nMarkup: '+(cost?shown((price-cost)/cost*100)+'%':'Undefined at zero cost')),'Calculate');
add('business','markup-calculator','Markup Calculator','Find a selling price from cost and markup.',
  [amount('cost','Cost ($)',70),amount('markup','Markup (%)',30)],({cost,markup})=>result('Selling price: '+money(cost*(1+markup/100))),'Calculate');
add('business','break-even','Break-even Calculator','Calculate the sales volume needed to cover costs.',
  [amount('fixed','Fixed costs ($)',1000),amount('variable','Variable cost per unit ($)',10),amount('price','Selling price per unit ($)',20)],
  ({fixed,variable,price}) => {
    need(price>variable,'Selling price must be higher than variable cost.');
    const units = Math.ceil(fixed/(price-variable));
    return result(units+' units\nRevenue at break-even volume: '+money(units*price));
  },'Calculate');
add('business','compound-interest','Compound Interest','Project a balance with interest and regular contributions.',
  [amount('start','Starting balance ($)',1000),amount('contribution','Monthly contribution ($)',50),number('rate','Annual return (%)',4,{min:-100,max:100,step:'any',required:true}),
    number('years','Years',10,{min:1,max:100,required:true})],({start,contribution,rate,years}) => {
    const monthly = rate/1200;
    let balance = start;
    for (let month=0;month<years*12;month++) balance = balance*(1+monthly)+contribution;
    const principal = start+contribution*years*12;
    return result('Projected balance: '+money(balance)+'\nTotal contributed: '+money(principal)+'\nInterest: '+money(balance-principal));
  },'Calculate');
function documentFields(kind) {
  return [line('business','From',{required:true,maxLength:70}),line('customer','To',{required:true,maxLength:70}),
    line('id',kind+' number',{maxLength:30,value:'001'}),line('date','Date',{kind:'date',required:true}),
    area('items','Line items',{required:true,placeholder:'Consulting | 2 | 75',hint:'One item per line. Use description | quantity | unit price.'}),
    number('tax','Sales tax (%)',0,{min:0,max:100,step:'any',required:true}),line('notes','Notes',{maxLength:90})];
}
async function businessDoc(kind,values) {
  const raw = lines(values.items).filter(line=>line.trim());
  need(raw.length && raw.length<=22,'Enter 1 to 22 items.');
  const items = raw.map((row,index) => {
    const [label,quantityText,unitText,extra] = row.split('|').map(text=>text.trim());
    need(label && label.length<=54 && quantityText && unitText && extra === undefined,'Use description | quantity | unit price on line '+(index+1)+'.');
    const quantity = Number(quantityText), unit = Number(unitText);
    need(Number.isFinite(quantity) && Number.isFinite(unit) && quantity>0 && quantity<=1000000 && unit>=0 && unit<=10000000,'Check the quantity and price on line '+(index+1)+'.');
    return [label,quantity,decimal(unit)];
  });
  const {PDFDocument,StandardFonts,rgb} = await import('./vendor/pdf.js?v=20261202.2');
  const doc = await PDFDocument.create();
  const page = doc.addPage([612,792]);
  const regular = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const print = (text,x,y,size=11,font=regular) => {
    try { page.drawText(text,{x,y,size,font,color:rgb(.10,.21,.19)}); }
    catch { throw Error('This PDF font cannot print one of the characters you entered. Use Latin letters and standard punctuation.'); }
  };
  print(kind,42,730,29,bold);
  print('No. '+values.id+'    '+values.date,42,702);
  print('From  '+values.business,42,668);
  print('To      '+values.customer,42,646);
  print('Description',42,609,11,bold); print('Qty',330,609,11,bold);
  print('Unit price',390,609,11,bold); print('Amount',480,609,11,bold);
  let subtotal = 0, y = 589;
  for (const [label,quantity,unit] of items) {
    const cost = decimal(quantity*unit);
    subtotal += cost;
    print(label,42,y,9); print(String(quantity),330,y,9); print(money(unit),390,y,9); print(money(cost),480,y,9);
    y -= 19;
  }
  const tax = decimal(subtotal*values.tax/100);
  print('Subtotal',392,y-8); print(money(subtotal),480,y-8);
  print('Tax',392,y-27); print(money(tax),480,y-27);
  print('Total',392,y-47,12,bold); print(money(subtotal+tax),480,y-47,12,bold);
  if (values.notes) print(values.notes,42,y-71,10);
  return {blob:new Blob([await doc.save()],{type:'application/pdf'}),name:kind.toLowerCase()+'.pdf',message:'Total: '+money(subtotal+tax)};
}
for (const [id,title,kind] of [['invoice-generator','Invoice Generator','Invoice'],['receipt-generator','Receipt Generator','Receipt'],['quote-generator','Quote Generator','Quote']]) {
  add('business',id,title,'Create a PDF with line items, tax, and totals.',documentFields(kind),values=>businessDoc(kind,values),'Create '+kind.toLowerCase());
}
