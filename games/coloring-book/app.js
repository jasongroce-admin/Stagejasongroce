const NS='http://www.w3.org/2000/svg';
const artBase=document.documentElement.dataset.artBase||'./';
// Original vector illustrations. Each region has a geometry, palette index, and label position.
const palettes={warm:['#f5c65b','#f07c65','#85b99a','#83bad2','#e9a5a1','#9f8abd','#c49068','#f3e4bd'],cool:['#78b9ce','#f1c761','#e68672','#a4c692','#9b90bd','#df9fbd','#bd936d','#f0e1ba']};
const E=(cx,cy,rx,ry,n)=>({tag:'ellipse',a:{cx,cy,rx,ry},x:cx,y:cy,n});
const R=(x,y,w,h,n,r=0)=>({tag:'rect',a:{x,y,width:w,height:h,rx:r},x:x+w/2,y:y+h/2,n});
const P=(d,x,y,n)=>({tag:'path',a:{d},x,y,n});
function flower(){return [R(0,0,400,400,4),P('M0 300 Q100 260 200 305 Q300 260 400 300 L400 400 H0Z',100,350,3),R(190,220,20,112,3,8),E(160,282,37,15,3),E(238,300,37,15,3),E(200,110,43,65,2),E(200,220,43,65,2),E(145,165,65,43,2),E(255,165,65,43,2),E(158,125,42,42,5),E(242,125,42,42,5),E(158,205,42,42,5),E(242,205,42,42,5),E(200,165,39,39,1)]}
function cat(){return [R(0,0,400,400,4),R(0,315,400,85,3),P('M285 279 Q385 265 345 193 Q337 178 322 188 Q350 232 285 235Z',336,232,6),E(200,275,93,87,6),P('M120 158 L133 63 L179 113 Q200 104 221 113 L267 63 L280 158 Q280 224 200 224 Q120 224 120 158Z',200,145,1),P('M139 89 L143 128 L163 116Z',148,113,5),P('M260 89 L257 128 L237 116Z',252,113,5),E(170,157,10,15,7),E(230,157,10,15,7),E(200,187,13,9,5),E(160,314,30,20,8),E(240,314,30,20,8)]}
function rocket(){return [R(0,0,400,400,4),E(55,75,19,19,1),E(335,85,12,12,1),E(320,245,20,20,5),P('M150 266 L115 321 L165 303Z',141,296,2),P('M250 266 L285 321 L235 303Z',258,296,2),P('M178 312 L200 386 L222 312Z',200,342,1),P('M155 275 Q148 135 200 55 Q252 135 245 275Z',200,240,8),P('M172 109 Q184 75 200 55 Q216 75 228 109Z',200,91,2),R(155,270,90,35,6,8),E(200,175,33,33,3)]}
function butterfly(){let s=[R(0,0,400,400,8),E(110,135,85,105,5),E(290,135,85,105,5),E(115,277,75,81,4),E(285,277,75,81,4),E(103,120,31,39,1),E(297,120,31,39,1),E(115,270,27,29,2),E(285,270,27,29,2),E(200,200,25,120,6),E(200,65,28,28,6)];return s}
function landscape(){return [R(0,0,400,400,4),E(304,91,47,47,1),P('M0 271 L107 115 L214 271Z',105,220,5),P('M143 276 L277 119 L400 276Z',276,219,6),P('M70 170 L107 115 L144 170 L126 164 L108 176 L90 163Z',107,152,8),P('M235 168 L277 119 L318 168 L296 160 L277 175 L257 160Z',277,153,8),P('M0 271 Q100 236 205 281 Q302 236 400 270 L400 400 H0Z',60,335,3),P('M210 272 Q280 300 220 400 H340 Q300 330 400 291 L400 270 Q300 245 210 272Z',291,340,4),E(65,267,32,48,3),R(59,300,12,48,7)]}
function coffee(){return [R(0,0,400,400,8),R(0,305,400,95,7),E(204,317,145,25,6),P('M276 167 Q345 149 339 215 Q335 257 277 258 L277 236 Q314 237 315 210 Q316 180 278 190Z',315,210,2),P('M95 160 L280 160 L265 276 Q260 306 188 306 Q116 306 111 276Z',188,226,2),E(187,160,93,23,6),E(187,155,75,13,7),P('M150 120 Q133 99 150 78 Q163 63 153 44 Q183 67 170 87 Q157 104 170 120Z',157,88,4),P('M215 120 Q198 99 215 78 Q228 63 218 44 Q248 67 235 87 Q222 104 235 120Z',222,88,4),E(188,237,24,24,1)]}
function mandala(){let a=[R(0,0,400,400,8)];for(let i=0;i<12;i++){let t=i*Math.PI/6,x=200+137*Math.sin(t),y=200-137*Math.cos(t);a.push({tag:'ellipse',a:{cx:x,cy:y,rx:22,ry:44,transform:`rotate(${i*30} ${x} ${y})`},x,y,n:i%3+2})}for(let i=0;i<8;i++){let t=i*Math.PI/4,x=200+70*Math.sin(t),y=200-70*Math.cos(t);a.push({tag:'ellipse',a:{cx:x,cy:y,rx:24,ry:36,transform:`rotate(${i*45} ${x} ${y})`},x,y,n:i%2+5})}a.push(E(200,200,34,34,1));return a}
function house(){return [R(0,0,400,400,4),E(70,75,35,35,1),P('M0 290 Q100 255 200 290 Q300 250 400 290 V400 H0Z',65,350,3),R(92,188,216,135,8),P('M65 192 L200 76 L335 192Z',200,146,2),R(173,245,54,78,7,5),R(110,211,42,39,5,3),R(248,211,42,39,5,3),R(267,105,23,53,6),P('M178 323 L226 323 L270 400 H127Z',200,362,6),E(340,262,29,46,3),R(334,298,12,40,7)]}
// Faceted original scenes: shared vertices make each piece a distinct, tappable pane.
const scenicPalettes={
  arches:['#89bcd0','#b6d9d6','#f2c277','#c76643','#e28e5d','#a94f39','#d7a177','#748b70'],
  canyon:['#98c7d5','#e1d3ae','#d9895b','#bf654b','#edb67c','#9a544c','#d9a47f','#6c9f9e'],
  yosemite:['#8dc1d4','#c6dfd9','#b9b9af','#e5d7bd','#85948d','#648c72','#376d60','#8ab3ad'],
  yellowstone:['#a1c8d2','#d9c9a4','#7e9b79','#df9b57','#f1ca7c','#68adb5','#4d88a2','#c77e54'],
  tetons:['#a7cbd4','#e2dad0','#9babb0','#dce3dc','#688c84','#4e796a','#8fb3ad','#c6aa81']
};
function parks(id){
 const sky=R(0,0,400,400,1);sky.x=24;sky.y=24;
 const tree=(x,y,h,n=7)=>P(`M${x-h*.4} ${y} L${x} ${y-h} L${x+h*.4} ${y}Z`,x,y-h*.25,n);
 if(id==='arches'){
 let arch=P('M54 320 Q58 193 76 112 Q88 52 141 57 L268 57 Q323 60 334 119 Q349 204 348 320 L277 320 L275 200 Q269 147 199 146 Q130 147 125 200 L125 320Z',97,160,4);
 return [sky,E(330,50,25,25,3),P('M0 275 L65 229 L128 271 L198 233 L262 272 L333 227 L400 269 V400 H0Z',25,267,5),arch,P('M83 111 Q98 58 141 57 H267 Q312 59 326 110 Q282 91 254 92 H150 Q110 91 83 111Z',206,76,5),P('M57 275 L125 267 L125 320 H54Z',88,292,6),P('M277 266 L345 274 L348 320 H277Z',311,295,6),P('M0 315 Q98 294 187 327 Q279 292 400 315 V400 H0Z',40,345,3),P('M0 367 Q104 337 205 375 Q300 348 400 368 V400 H0Z',90,386,5),E(155,340,20,10,8),E(266,353,25,12,8),P('M330 343 L346 306 L362 343Z',346,334,8)]
 }
 if(id==='canyon')return [sky,E(322,62,28,28,5),P('M0 170 L70 158 L118 169 L181 148 L236 160 L290 143 L350 159 L400 151 V400 H0Z',45,181,2),P('M0 197 L77 184 L120 203 L176 184 L230 198 L286 175 L340 191 L400 178 V400 H0Z',35,211,3),P('M0 235 L53 226 L87 239 L120 227 L163 246 L193 231 L236 247 L267 221 L320 240 L356 221 L400 230 V400 H0Z',40,245,4),P('M0 275 L42 254 L91 270 L119 258 L165 275 L197 264 L233 281 L266 260 L312 278 L352 252 L400 266 V400 H0Z',45,285,5),P('M0 310 L56 292 L106 306 L146 289 L192 312 L232 291 L270 315 L305 288 L355 310 L400 292 V400 H0Z',45,321,6),P('M0 347 L70 324 L121 344 L160 323 L204 345 L244 324 L300 348 L355 321 L400 337 V400 H0Z',55,359,3),P('M171 400 Q198 371 225 366 Q260 359 245 343 Q230 329 265 318 Q292 308 300 296 Q294 318 277 326 Q248 342 267 349 Q291 365 246 377 Q226 383 217 400Z',239,388,8),P('M0 377 L55 357 L104 377 L144 359 L183 379 L160 400 H0Z',60,389,4),P('M269 400 L290 379 L327 360 L365 379 L400 364 V400Z',345,390,4)];
 if(id==='yosemite')return [sky,E(65,69,28,28,2),P('M0 235 L72 146 L132 207 L171 170 L233 235Z',90,209,5),P('M135 242 Q157 207 191 168 Q223 125 251 87 Q283 45 319 57 Q346 68 351 104 L351 244Z',270,125,3),P('M255 88 Q284 47 319 57 Q346 68 351 104 L351 244 L314 244 L310 130 Q300 94 255 88Z',333,168,4),P('M0 244 L84 190 L145 244 L209 205 L266 249 L336 198 L400 241 V400 H0Z',83,237,5),P('M0 274 Q95 247 193 278 Q292 242 400 268 V400 H0Z',195,291,6),P('M0 336 Q107 301 207 338 Q302 307 400 335 V400 H0Z',66,359,7),P('M176 400 Q201 369 206 341 Q212 319 194 299 Q219 321 228 342 Q235 371 253 400Z',218,373,8),tree(38,303,81),tree(75,316,69),tree(332,302,75),tree(369,320,92),P('M0 390 Q80 375 157 400 H0Z',60,395,5),P('M265 400 Q337 375 400 388 V400Z',350,395,5)];
 if(id==='yellowstone')return [sky,E(327,58,25,25,5),P('M0 155 Q76 125 148 153 Q214 124 278 151 Q343 121 400 147 V400 H0Z',50,163,3),P('M0 198 Q93 162 192 198 Q289 161 400 193 V400 H0Z',54,201,2),P('M0 251 Q95 212 196 243 Q302 213 400 250 V400 H0Z',44,256,8),E(200,294,185,89,4),E(200,290,156,70,5),E(200,286,119,50,6),E(200,282,77,28,7),P('M0 345 Q89 327 155 360 Q240 382 400 338 V400 H0Z',45,371,2),tree(35,199,55,3),tree(73,192,55,3),tree(332,187,55,3),tree(366,198,60,3)];
 return [sky,E(325,58,26,26,2),P('M0 236 L66 141 L119 216 L168 103 L210 188 L260 79 L322 202 L357 142 L400 217 V400 H0Z',40,230,3),P('M37 183 L66 141 L92 179 L80 173 L66 185 L53 174Z',66,168,4),P('M129 180 L168 103 L202 173 L184 161 L168 175 L153 160Z',168,143,4),P('M218 159 L260 79 L302 162 L279 145 L262 160 L246 143Z',260,120,4),P('M0 268 Q102 224 200 270 Q300 225 400 263 V400 H0Z',65,275,5),P('M0 304 Q94 282 193 307 Q295 277 400 301 V400 H0Z',80,315,6),P('M0 330 Q100 310 200 330 Q300 307 400 330 V400 H0Z',50,353,7),P('M140 345 Q198 335 258 345 Q200 356 140 345Z',200,345,4),P('M180 369 Q232 362 291 370 Q235 380 180 369Z',235,370,4),tree(26,315,76,6),tree(370,313,83,6),P('M0 380 Q110 361 193 400 H0Z',55,391,8),P('M261 400 Q330 366 400 385 V400Z',342,391,8)];
}
function glassPattern(variant){let pieces=[E(200,200,25,25,1)],sectors=12;for(let ring=0;ring<3;ring++){let inner=25+ring*52,outer=inner+52;for(let i=0;i<sectors;i++){let a=(i/sectors)*Math.PI*2-Math.PI/2,b=((i+1)/sectors)*Math.PI*2-Math.PI/2,pt=(r,t)=>[+(200+r*Math.cos(t)).toFixed(2),+(200+r*Math.sin(t)).toFixed(2)],p=pt(inner,a),q=pt(outer,a),r=pt(outer,b),s=pt(inner,b),mid=(a+b)/2,label=pt((inner+outer)/2,mid),color=variant===0?2+(i+ring*2)%7:variant===1?2+((i%6)*2+ring)%7:2+(Math.floor(i/2)+ring*3)%7;pieces.push(P(`M${p.join(' ')} L${q.join(' ')} A${outer} ${outer} 0 0 1 ${r.join(' ')} L${s.join(' ')} A${inner} ${inner} 0 0 0 ${p.join(' ')}Z`,label[0],label[1],color))}}return pieces}
const extraPages=[
 {id:'glass-rose',title:'Rose window',category:'Patterns',level:'Detailed',shapes:glassPattern(0),palette:['#f2c768','#e57a6b','#eeb49d','#83adb0','#577f8e','#b685a1','#d99463','#a8be9a'],firstLabel:true},
 {id:'glass-jewel',title:'Jewel wheel',category:'Patterns',level:'Detailed',shapes:glassPattern(1),palette:['#f7dfa2','#547e99','#8fb7c4','#e8ac8c','#c96d70','#9b83a2','#e6c979','#76a88f'],firstLabel:true},
 {id:'glass-sunset',title:'Sunset kaleidoscope',category:'Patterns',level:'Detailed',shapes:glassPattern(2),palette:['#f6dc91','#dc785f','#efb577','#e5cc8c','#95b6ae','#668f91','#9c7f9f','#d99c9a'],firstLabel:true},
 ...[['arches','Arches · Utah'],['canyon','Grand Canyon · Arizona'],['yosemite','Yosemite · California'],['yellowstone','Yellowstone · Wyoming'],['tetons','Grand Teton · Wyoming']].map(([id,title])=>({id:'park-'+id,title,category:'Destinations',level:'Detailed',shapes:parks(id),palette:scenicPalettes[id],firstLabel:true}))
];

function rainbowFalls(){return [R(0,0,400,400,4),E(320,55,27,27,1),P('M0 165 Q100 140 200 165 Q300 140 400 165 V400 H0Z',30,180,3),P('M70 195 Q200 20 330 195 L306 195 Q200 65 94 195Z',200,91,2),P('M94 195 Q200 65 306 195 L281 195 Q200 110 119 195Z',200,120,1),P('M119 195 Q200 110 281 195 L255 195 Q200 145 145 195Z',200,155,5),P('M0 220 Q100 200 200 220 Q300 200 400 220 V400 H0Z',25,240,7),P('M140 220 Q160 211 200 220 Q240 211 260 220 L273 340 H127Z',200,265,8),P('M0 340 Q100 320 200 340 Q300 320 400 340 V400 H0Z',60,370,4),E(63,310,33,50,3),E(335,305,34,48,3)]}
function puppy(){return [R(0,0,400,400,4),P('M0 310 Q100 275 200 310 Q300 275 400 310 V400 H0Z',70,345,3),E(200,282,95,85,6),E(126,140,35,70,7),E(274,140,35,70,7),E(200,154,83,77,6),E(200,177,54,43,8),E(170,140,11,14,7),E(230,140,11,14,7),E(200,171,15,10,7),E(161,316,27,18,8),E(239,316,27,18,8),P('M137 228 Q200 248 263 228 L257 248 Q200 268 143 248Z',200,247,2),E(200,254,12,12,1)]}
function easySun(){let a=[R(0,0,400,400,4)];for(let i=0;i<8;i++){let t=i*Math.PI/4,x=200+110*Math.sin(t),y=200-110*Math.cos(t);a.push({tag:'ellipse',a:{cx:x,cy:y,rx:27,ry:51,transform:`rotate(${i*45} ${x} ${y})`},x,y,n:i%2+2})}a.push(E(200,200,52,52,1));return a}
const pages=[{id:'flower',title:'Happy flower',category:'Kids',level:'Easy',shapes:flower(),palette:palettes.warm},{id:'cat',title:'Sunny day cat',category:'Kids',level:'Easy',shapes:cat(),palette:palettes.warm},{id:'rocket',title:'Little rocket',category:'Kids',level:'Easy',shapes:rocket(),palette:palettes.cool},{id:'butterfly',title:'Butterfly garden',category:'Nature',level:'Relaxed',shapes:butterfly(),palette:palettes.warm},{id:'mountains',title:'Mountain morning',category:'Nature',level:'Relaxed',shapes:landscape(),palette:palettes.cool},{id:'coffee',title:'Coffee break',category:'Cozy',level:'Relaxed',shapes:coffee(),palette:palettes.warm},{id:'house',title:'Little cottage',category:'Cozy',level:'Relaxed',shapes:house(),palette:palettes.warm},{id:'mandala',title:'Sunday mandala',category:'Patterns',level:'Detailed',shapes:mandala(),palette:palettes.cool}];
pages.push({id:'rainbow-falls',title:'Rainbow Falls',category:'Wonders',tags:['Kids','Nature','Wild & Scenic','Places'],level:'Easy',shapes:rainbowFalls(),palette:palettes.warm}, {id:'puppy',title:'Happy puppy',category:'Kids',tags:['Dogs & Cats'],level:'Easy',shapes:puppy(),palette:palettes.warm},{id:'sun-pattern',title:'Sunny flower pattern',category:'Patterns',level:'Easy',shapes:easySun(),palette:palettes.warm},...extraPages,...detailedPages,...morePages,...newPages);pages.find(p=>p.id==='cat').tags=['Dogs & Cats'];
for(const p of pages){let tags=p.tags||(p.tags=[]);const add=x=>{if(!tags.includes(x))tags.push(x)};if(p.category==='Nature')add('Wild & Scenic');if(p.category==='Destinations'||p.category==='State Parks')add('Places');if(p.id.startsWith('park-')||/^(yosemite|yellowstone|bryce|artist-point|mather-point|grand-canyon|joshua-tree|death-valley|redwoods|arches-delicate|zion|acadia|glacier|smokies)/.test(p.id))add('National Parks');if(['flower','sun-pattern','garden-mandala-hard','butterfly','butterfly-detailed'].includes(p.id))add('Flowers');if(['cat','puppy','butterfly','butterfly-detailed'].includes(p.id)||p.category==='Dogs & Cats'||p.id.startsWith('yellowstone-bison'))add('Animals')}

const labelPositions={'rainbow-falls':{3:[204.1,106.5],4:[201.2,128.9]},'indy-race-hard':{84:[247.72,340.11]},'niagara-hard':{30:[169,256.35]},'monument-valley-hard':{229:[305.2,216.35]},'arches-delicate-hard':{163:[6.45,35],231:[35.25,230]},'red-rock-hard':{85:[251.7,131.2]},'joshua-tree-hard':{47:[361.7,231.2],235:[260.5,182.5]},'redwoods-hard':{74:[157.92,96.48],199:[136.7,182.5],404:[340.42,281.48],416:[10.46,140.19]},'palo-duro-hard':{139:[172.92,160.28]},'custer-hard':{45:[326.7,131.2]},'watkins-glen-hard':{67:[288.31,158.9]},'fire-wave-hard':{55:[147.85,306.55],122:[35.5,166.2],196:[24.9,10.49]},'mather-point-hard':{77:[110.5,356.2],92:[357.31,214.54],315:[386.1,313.31]},'yellowstone-prismatic-hard':{121:[121.66,335.19],160:[370.5,136.2]},'dogs-flowers-hard':{277:[106.7,31.2]},'cats-garden-hard':{278:[110.5,37.5]},'cozy-cottage-hard':{271:[60.5,386.2]},puppy:{3:[118,133],4:[284,139],5:[201,131],6:[194,182],12:[200,240]},'butterfly-detailed':{160:[265.8,389.2],172:[208.2,188],214:[347.8,137],311:[172,122.3]},'park-canyon':{7:[48,352],8:[236,376]},'park-yosemite':{2:[100,196]},'park-yellowstone':{4:[36,244],5:[200,212],6:[200,344],7:[200,320]},flower:{2:[200,310],5:[200,72],6:[200,260],7:[110,165],8:[290,165]},cat:{1:[190,370]},butterfly:{1:[130,155],2:[270,155],3:[95,300],4:[265,300]},mountains:{6:[50,335]},coffee:{4:[195,205],5:[220,175]},house:{3:[200,235]}};
let current=null,selected=1,painted=[],hintIndex=-1,zoom=1,showLines=true,showOutlineHints=false,activeCategory='All',activeDifficulty='All';const $=id=>document.getElementById(id);const storageKey=id=>'jg-coloring-v1-'+id;
function load(id){try{let v=JSON.parse(localStorage.getItem(storageKey(id))||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function save(){try{localStorage.setItem(storageKey(current.id),JSON.stringify(painted))}catch{$('message').textContent='Progress could not be saved in this browser.'}}
let paintTextureSerial=0;
function installPaintTexture(svg,page){
 const texture=page.paintTexture||page.paintTextureUrl;
 if(!texture)return null;
 const id='paint-texture-'+ ++paintTextureSerial;
 const pattern=document.createElementNS(NS,'pattern');
 pattern.id=id;
 pattern.setAttribute('patternUnits','userSpaceOnUse');
 pattern.setAttribute('width','400');
 pattern.setAttribute('height','400');
 const image=document.createElementNS(NS,'image');
 image.setAttribute('href',texture);
 image.setAttribute('width','400');
 image.setAttribute('height','400');
 pattern.append(image);
 const defs=document.createElementNS(NS,'defs');
 defs.append(pattern);
 svg.append(defs);
 svg.dataset.paintTexture=id;
 return id;
}
function paintFill(page,number,texture){
 const color=paintColor(page,number);
 return texture?'url(#'+texture+') '+color:color;
}
function svg(page,preview=false,lines=showLines,blankPreview=false,shading=true){let s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 400 400');if(!lines)s.classList.add('lines-off');s.setAttribute('role',preview?'img':'group');s.setAttribute('aria-label',page.title+(preview?' preview':' coloring page'));const painter=shading&&!blankPreview&&paintFinish(page)==='art'?installPaintTexture(s,page):null;if(!blankPreview&&shading)installFinish(s,page);if(painter&&!lines&&(preview||painted.length===page.shapes.length)){const image=s.querySelector('pattern image').cloneNode();s.replaceChildren(image);return s}page.shapes.forEach((shape,i)=>{let el=document.createElementNS(NS,shape.tag);Object.entries(shape.a).forEach(([k,v])=>el.setAttribute(k,v));el.setAttribute('fill',blankPreview?'#fffdf8':preview||painted.includes(i)?regionPaint(page,shape.n,s):'#fffdf8');el.setAttribute('stroke',lines?'#514b46':'none');el.setAttribute('stroke-width',page.paintTexture?'.45':page.detail?'1.1':'2.5');if(page.detail)el.style.strokeWidth=page.paintTexture?'.45px':'1.1px';el.setAttribute('stroke-linejoin','round');if(!preview){el.classList.add('region');if(!painted.includes(i)&&shape.n===selected)el.classList.add('match');if(i===hintIndex)el.classList.add('hinted');el.setAttribute('tabindex','0');el.setAttribute('role','button');el.setAttribute('aria-label',`Region ${i+1}, color ${shape.n}${painted.includes(i)?', colored':''}`);el.addEventListener('click',()=>{if(Date.now()>=suppressTapUntil)fill(i)});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fill(i)}})}s.append(el);if(!preview&&!painted.includes(i))s.append(paintLabel(page,i))});if(!preview&&showOutlineHints){let outlines=document.createElementNS(NS,'g');outlines.setAttribute('class','selected-outlines');outlines.setAttribute('pointer-events','none');let regions=s.querySelectorAll('.region');page.shapes.forEach((shape,i)=>{if(shape.n!==selected||painted.includes(i))return;let outline=regions[i].cloneNode(false);outline.removeAttribute('class');outline.removeAttribute('tabindex');outline.removeAttribute('role');outline.removeAttribute('aria-label');outline.setAttribute('data-outline',i);outline.setAttribute('fill','none');outline.setAttribute('stroke','var(--match-color,#7653aa)');outline.setAttribute('stroke-width','1.8');outline.setAttribute('vector-effect','non-scaling-stroke');outline.removeAttribute('style');outlines.append(outline)});s.append(outlines)}return s}
function difficulty(p){if(p.id.startsWith('park-'))return 'Easy';if(p.level==='Intricate'||p.level==='Hard')return 'Hard';if(p.level==='Detailed'||p.level==='Medium')return 'Medium';return 'Easy'}
let collection='all';
const favoriteKey='jg-coloring-favorites-v1';
let favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem(favoriteKey)||'[]'))}catch{}
function setCollection(value){collection=value;for(const id of ['all','progress','favorites'])$(id+'-collection').setAttribute('aria-pressed',id===value);gallery()}
for(const id of ['all','progress','favorites'])$(id+'-collection').addEventListener('click',()=>setCollection(id));
function gallery(){
 let cards=$('cards');cards.replaceChildren();let query=$('gallery-search').value.trim().toLocaleLowerCase();
 let matching=pages.filter(p=>(activeCategory==='All'||p.category===activeCategory||(p.tags||[]).includes(activeCategory))&&(activeDifficulty==='All'||difficulty(p)===activeDifficulty)&&(!query||[p.title,p.category,difficulty(p),...(p.tags||[])].join(' ').toLocaleLowerCase().includes(query)));
 matching=matching.filter(p=>collection==='favorites'?favorites.has(p.id):collection==='progress'?(load(p.id).length>0&&load(p.id).length<p.shapes.length):true);
 $('empty').hidden=matching.length>0;$('gallery-count').textContent=matching.length+' '+(matching.length===1?'picture':'pictures');
 const groups=['Anime Scenic','National Parks','State Parks','Flowers','Animals','Wonders','Wild & Scenic','Urban','Places','Patterns','Cozy','Kids'];
 function groupOf(p){let tags=p.tags||[];if(p.category==='Anime Scenic'||tags.includes('Anime'))return 'Anime Scenic';if(p.category==='State Parks'||tags.includes('State Parks'))return 'State Parks';if(p.category==='National Parks'||tags.includes('National Parks'))return 'National Parks';if(p.category==='Wonders'||tags.includes('Wonders'))return 'Wonders';if(p.category==='Dogs & Cats'||p.category==='Animals'||tags.includes('Animals'))return 'Animals';if(p.category==='Flowers'||tags.includes('Flowers'))return 'Flowers';if(p.category==='Urban')return 'Urban';if(p.category==='Patterns'||p.category==='Cozy'||p.category==='Kids')return p.category;if(p.category==='Nature'||p.category==='Wild & Scenic')return 'Wild & Scenic';return 'Places'}
 let sections=activeCategory==='All'?groups:[activeCategory];
 for(let name of sections){let list=activeCategory==='All'?matching.filter(p=>groupOf(p)===name):matching;if(!list.length)continue;let section=document.createElement('section');section.className='gallery-group';let heading=document.createElement('h3');heading.textContent=name;let count=document.createElement('span');count.textContent=list.length+' '+(list.length===1?'picture':'pictures');heading.append(count);section.append(heading);let grid=document.createElement('div');grid.className='cards';section.append(grid);
 list.forEach(p=>{let b=document.createElement('button');b.className='card';let t=document.createElement('div');t.className='thumb';let count=new Set(load(p.id).filter(i=>Number.isInteger(i)&&i>=0&&i<p.shapes.length)).size;let done=count===p.shapes.length;if(p.detail&&!done){let image=document.createElement('img');image.src=artBase+'previews/'+p.id+'.png';image.alt='';image.loading='lazy';t.append(image)}else{t.append(svg(p,true,true,!done))}b.append(t);let body=document.createElement('div');body.className='card-body';body.innerHTML=`<span class="card-meta">${p.category} · ${difficulty(p)}</span><h3>${p.title}</h3><p>${done?'Completed ✓':count?Math.floor(count/p.shapes.length*100)+'% colored':'Ready to color'} <span aria-hidden="true">→</span></p>`;b.append(body);b.addEventListener('click',()=>openPage(p));let shell=document.createElement('div');shell.className='card-shell';shell.append(b);let fav=document.createElement('button');fav.type='button';fav.className='favorite-btn';const syncFav=()=>{fav.textContent=favorites.has(p.id)?'♥':'♡';fav.setAttribute('aria-pressed',favorites.has(p.id));fav.setAttribute('aria-label',(favorites.has(p.id)?'Remove from favorites: ':'Add to favorites: ')+p.title)};syncFav();fav.onclick=()=>{favorites.has(p.id)?favorites.delete(p.id):favorites.add(p.id);try{localStorage.setItem(favoriteKey,JSON.stringify([...favorites]))}catch{};if(collection==='favorites')gallery();else syncFav()};shell.append(fav);grid.append(shell)});cards.append(section)}
}
$('gallery-search').addEventListener('input',gallery);
const placeLinks=[['artist-point','https://www.nps.gov/places/000/grand-canyon-of-the-yellowstone-artist-point.htm'],['bryce-sunrise-point','https://www.nps.gov/places/sunrise-point.htm'],['mather-point','https://www.nps.gov/places/000/mather-point.htm'],['fire-wave','https://parks.nv.gov/parks/valley-of-fire']];
function openPage(p){viewGeneration++;libraryScroll=window.scrollY;lastFit=lastCenter=null;zoom=1;document.body.classList.add('studio-active');current=p;painted=[...new Set(load(p.id).filter(i=>Number.isInteger(i)&&i>=0&&i<p.shapes.length))];selected=Number(pageSettings(p).selected)||1;if(!p.shapes.some(s=>s.n===selected)||!p.shapes.some((s,i)=>s.n===selected&&!painted.includes(i)))selected=p.shapes.find((s,i)=>!painted.includes(i))?.n||p.shapes[0].n;hintIndex=-1;$('message').textContent='Choose a numbered color or tap Find Next.';$('gallery').hidden=true;$('studio').hidden=false;$('studio').classList.add('turn-page');$('studio-title').textContent=p.title;let place=placeLinks.find(([id])=>p.id.startsWith(id+'-'));$('place-link').hidden=!place;if(place)$('place-link').href=place[1];$('studio-category').textContent=p.category+' / '+difficulty(p);preparePage(p);render();window.scrollTo(0,0);sizeCanvas();document.querySelector('.canvas-wrap').scrollTo(0,0)}
function remaining(n){let used=new Set(painted);return current.shapes.reduce((total,shape,i)=>total+(shape.n===n&&!used.has(i)?1:0),0)}
function updateSwatch(n){let b=$('palette').querySelector(`[data-color="${n}"]`);if(!b)return;let left=remaining(n);b.classList.toggle('done',left===0);b.querySelector('.swatch-count').textContent=left===0?'✓':left;b.setAttribute('aria-label',left===0?`Color ${n}, complete`:`Color ${n}, ${left} ${left===1?'space':'spaces'} left`);b.title=left===0?`Color ${n} complete`:`Color ${n}: ${left} left`}
function render(){refreshStudioControls();let canvas=$('canvas');canvas.replaceChildren(svg(current));let palette=$('palette');const scrollX=palette.scrollLeft,scrollY=palette.scrollTop;palette.replaceChildren();let used=[...new Set(current.shapes.map(s=>s.n))].sort((a,b)=>a-b);used.forEach(n=>{let b=document.createElement('button');b.className='swatch'+(selected===n?' selected':'');b.dataset.color=n;b.style.background=paintColor(current,n);let hex=paintColor(current,n).slice(1),lum=(parseInt(hex.slice(0,2),16)*299+parseInt(hex.slice(2,4),16)*587+parseInt(hex.slice(4,6),16)*114)/1000;b.style.color=lum<135?'#fff':'#292a25';b.textContent=n;let badge=document.createElement('span');badge.className='swatch-count';badge.setAttribute('aria-hidden','true');b.append(badge);b.setAttribute('aria-pressed',selected===n);b.addEventListener('click',()=>{viewGeneration++;selected=n;pageSettings(current).selected=n;rememberStudio();hintIndex=-1;findCursor=-1;let left=remaining(n);$('message').textContent=left===0?'This color is complete. Choose another.':`Color ${n}: ${left} ${left===1?'space':'spaces'} left. Tap a matching space.`;render()});palette.append(b);updateSwatch(n)});palette.scrollLeft=scrollX;palette.scrollTop=scrollY;refreshPaintStatus();drawCallouts();let complete=painted.length===current.shapes.length;let pct=complete?100:Math.floor(painted.length/current.shapes.length*100);$('progress-label').textContent=pct+'% colored';$('progress-bar').style.width=pct+'%';$('finished-actions').hidden=!complete;if(complete)$('message').textContent='Beautiful work! Your picture is complete.'}
function fill(i){
 if(pickingColor){
  viewGeneration++;selected=current.shapes[i].n;
  pickingColor=false;
  pageSettings(current).selected=selected;rememberStudio();
  hintIndex=findCursor=-1;
  render();
  $('message').textContent='Selected color '+selected+'.';
  return;
 }
 if(painted.includes(i))return;
 if(current.shapes[i].n!==selected){$('message').textContent=`That space needs color ${current.shapes[i].n}. Choose it below.`;return}
 const n=current.shapes[i].n;
 const move=groupMove(i), regions=$('canvas').querySelectorAll('.region');
 painted.push(...move);moves.push(move);hintIndex=-1;save();
 refreshStudioControls();
 $('canvas').querySelectorAll('.hinted').forEach(el=>el.classList.remove('hinted'));
 for(const index of move){
  $('canvas').querySelector(`[data-outline="${index}"]`)?.remove();
  const region=regions[index];
  if(!region)continue;
  region.setAttribute('fill',regionPaint(current,n,region.ownerSVGElement));
  region.classList.remove('match');
  region.setAttribute('aria-label',`Region ${index+1}, color ${n}, colored`);
  $('canvas').querySelector(`[data-region-label="${index}"]`)?.remove();
 }
 drawCallouts();
 updateSwatch(n);
 refreshPaintStatus();
 let complete=painted.length===current.shapes.length,pct=complete?100:Math.floor(painted.length/current.shapes.length*100);
 $('progress-label').textContent=pct+'% colored';$('progress-bar').style.width=pct+'%';$('finished-actions').hidden=!complete;
 let left=remaining(n);$('message').textContent=complete?'Beautiful work! Your picture is complete.':left===0?`Color ${n} complete! Tap Next color when ready.`:`Color ${n}: ${left} ${left===1?'space':'spaces'} left.`;
 if(complete&&!showLines&&(current.paintTexture||current.paintTextureUrl))render();
}
let lastFit=null,lastCenter=null,viewGeneration=0,libraryScroll=0;
function viewportPoint(){
 const wrap=document.querySelector('.canvas-wrap'), art=$('canvas').getBoundingClientRect(), frame=wrap.getBoundingClientRect();
 return {x:Math.max(0,Math.min(1,(frame.left+frame.width/2-art.left)/Math.max(1,art.width))),y:Math.max(0,Math.min(1,(frame.top+frame.height/2-art.top)/Math.max(1,art.height)))};
}
function positionPoint(point,x,y){
 const wrap=document.querySelector('.canvas-wrap'),art=$('canvas').getBoundingClientRect();
 wrap.scrollLeft+=art.left+point.x*art.width-x;wrap.scrollTop+=art.top+point.y*art.height-y;
}
function sizeCanvas(preserve=true){
 if(!current||$('studio').hidden)return;
 const wrap=document.querySelector('.canvas-wrap'),travel=$('canvas-travel'),art=$('canvas');
 let w=wrap.clientWidth,h=wrap.clientHeight;if(!w||!h)return;
 const changed=lastFit&&lastFit.page===current.id&&(lastFit.w!==w||lastFit.h!==h);
 const center=preserve!==false&&changed&&zoom>1?(lastCenter||viewportPoint()):null;
 const base=Math.max(1,Math.floor(Math.min(w,h)-6)), side=Math.max(1,Math.round(base*zoom));
 travel.style.width=Math.max(w,side+6)+'px';travel.style.height=Math.max(h,side+6)+'px';
 art.style.width=side+'px';art.style.height=side+'px';
 lastFit={w,h,base,page:current.id};
 $('zoom-status').textContent=Math.round(zoom*100)+'%';
 if(center){const frame=wrap.getBoundingClientRect();positionPoint(center,frame.left+frame.width/2,frame.top+frame.height/2)}
 lastCenter=viewportPoint();drawCallouts();
}
function setZoom(value,clientX,clientY,point){
 const wrap=document.querySelector('.canvas-wrap'),art=$('canvas').getBoundingClientRect(),frame=wrap.getBoundingClientRect();
 clientX=clientX??frame.left+frame.width/2;clientY=clientY??frame.top+frame.height/2;
 point=point||{x:Math.max(0,Math.min(1,(clientX-art.left)/Math.max(1,art.width))),y:Math.max(0,Math.min(1,(clientY-art.top)/Math.max(1,art.height)))};
 viewGeneration++;zoom=Math.max(1,Math.min(12,value));sizeCanvas(false);positionPoint(point,clientX,clientY);lastCenter=viewportPoint();
}
const studioResize=new ResizeObserver(()=>sizeCanvas());studioResize.observe(document.querySelector('.canvas-frame'));
function nextUnfinished(){const colors=[...new Set(current.shapes.map(s=>s.n))].sort((a,b)=>a-b);return colors.find(n=>n>selected&&remaining(n)>0)??colors.find(n=>n!==selected&&remaining(n)>0);}
function refreshPaintStatus(){
 const left=remaining(selected),next=nextUnfinished();
 $('active-paint-chip').style.background=paintColor(current,selected);
 $('active-paint-status').textContent='Color '+selected+' · '+(left?left+' left':'Complete ✓');
 $('next-color').disabled=next===undefined;
 $('next-color').textContent=next===undefined?'All colors done':'Next '+next+' →';
}
$('next-color').addEventListener('click',()=>{const next=nextUnfinished();if(next===undefined)return;const button=$('palette').querySelector('[data-color="'+next+'"]');button?.click();$('palette').querySelector('[data-color="'+next+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'});});
window.addEventListener('resize',sizeCanvas);window.addEventListener('orientationchange',()=>{requestAnimationFrame(()=>requestAnimationFrame(sizeCanvas))});
window.visualViewport?.addEventListener('resize',sizeCanvas);
$('zoom-in').addEventListener('click',()=>setZoom(zoom+0.5));
$('zoom-out').addEventListener('click',()=>setZoom(zoom-0.5));
$('zoom-fit').addEventListener('click',()=>{setZoom(1);let wrap=document.querySelector('.canvas-wrap');wrap.scrollTo(0,0)});
let pinch=null,suppressTapUntil=0;
const touchDistance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
const viewport=document.querySelector('.canvas-wrap');
viewport.addEventListener('scroll',()=>{if(lastFit&&viewport.clientWidth===lastFit.w&&viewport.clientHeight===lastFit.h)lastCenter=viewportPoint();},{passive:true});
viewport.addEventListener('touchstart',event=>{
 if(event.touches.length!==2)return;
 event.preventDefault();
 const [a,b]=event.touches;
 const art=$('canvas').getBoundingClientRect();
 const point={x:((a.clientX+b.clientX)/2-art.left)/art.width,y:((a.clientY+b.clientY)/2-art.top)/art.height};
 pinch={distance:touchDistance(event.touches),zoom,point};
 suppressTapUntil=Date.now()+600;
},{passive:false});
viewport.addEventListener('touchmove',event=>{
 if(!pinch||event.touches.length!==2)return;
 event.preventDefault();
 const [a,b]=event.touches;
 setZoom(pinch.zoom*touchDistance(event.touches)/Math.max(1,pinch.distance),
  (a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,pinch.point);
 suppressTapUntil=Date.now()+600;
},{passive:false});
viewport.addEventListener('touchend',event=>{if(pinch&&event.touches.length<2){pinch=null;suppressTapUntil=Date.now()+500}},{passive:true});
viewport.addEventListener('touchcancel',()=>{pinch=null;suppressTapUntil=Date.now()+500},{passive:true});
$('lines').addEventListener('change',e=>{showLines=e.target.checked;render()});
$('outline-hints').addEventListener('change',e=>{showOutlineHints=e.target.checked;render()});
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{activeCategory=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b)});gallery()}));document.querySelectorAll('[data-difficulty]').forEach(b=>b.addEventListener('click',()=>{activeDifficulty=b.dataset.difficulty;document.querySelectorAll('[data-difficulty]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b)});gallery()}));
$('library').addEventListener('click',()=>{viewGeneration++;$('studio').hidden=true;document.body.classList.remove('studio-active');$('gallery').hidden=false;gallery();refreshBookResume();requestAnimationFrame(()=>window.scrollTo(0,libraryScroll))});
$('hint').addEventListener('click',findNext);
async function finishedSvg(){
 const picture=svg(current,true,showLines);
 const image=picture.querySelector('image');
 const url=image?.getAttribute('href');
 if(url&&!url.startsWith('data:')){
  const response=await fetch(url);
  if(!response.ok)throw new Error('Could not load the finished artwork');
  const blob=await response.blob();
  const dataUrl=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);
   reader.onerror=()=>reject(reader.error);
   reader.readAsDataURL(blob);
  });
  image.setAttribute('href',dataUrl);
 }
 picture.setAttribute('xmlns',NS);
 picture.setAttribute('width','1200');
 picture.setAttribute('height','1200');
 return new XMLSerializer().serializeToString(picture);
}
async function pngBlob(){let blob=new Blob([await finishedSvg()],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob);try{let img=new Image();img.src=url;await img.decode();let canvas=document.createElement('canvas');canvas.width=canvas.height=1200;let ctx=canvas.getContext('2d');ctx.fillStyle='#fffdf8';ctx.fillRect(0,0,1200,1200);ctx.drawImage(img,0,0,1200,1200);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not create image')),'image/png'))}finally{URL.revokeObjectURL(url)}}
function downloadBlob(blob,name){let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
$('download').addEventListener('click',async()=>{try{downloadBlob(await pngBlob(),current.id+'.png');$('message').textContent='Your picture is ready to save.'}catch{$('message').textContent='Could not save the picture. Please try again.'}});
$('share').addEventListener('click',async()=>{try{let blob=await pngBlob(),file=new File([blob],current.id+'.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({title:current.title,files:[file]})}else{downloadBlob(blob,current.id+'.png');$('message').textContent='Image sharing is unavailable here, so we saved a PNG you can share.'}}catch(e){if(e.name!=='AbortError')$('message').textContent='Could not share the picture. Try saving it first.'}});
document.querySelectorAll('[data-filter],[data-difficulty]').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('active')));
const printLabelPositions={'rainbow-falls':{3:[204.25,106.7],4:[201.32,129.12]},'monument-valley-hard':{229:[305.32,216.57]},'red-rock-hard':{216:[100.24,311.28]},'redwoods-hard':{404:[340.64,281.59]},'palo-duro-hard':{237:[381.45,238.84]}};
function printablePicture(page,options={numbers:true,ink:'light'}){
 let picture=document.createElementNS(NS,'svg');picture.setAttribute('viewBox','0 0 400 400');picture.setAttribute('xmlns',NS);picture.setAttribute('preserveAspectRatio','xMidYMid meet');picture.setAttribute('aria-label',page.title+' coloring page');
 let colors={light:'#999999',medium:'#666666',dark:'#222222'};
 page.shapes.forEach((shape,i)=>{let region=document.createElementNS(NS,shape.tag);Object.entries(shape.a).forEach(([key,value])=>region.setAttribute(key,value));region.setAttribute('fill','#fff');region.setAttribute('stroke','#494949');region.setAttribute('stroke-width',page.detail?'0.85':'1.8');region.setAttribute('stroke-linejoin','round');picture.append(region);
 if(options.numbers){let label=document.createElementNS(NS,'text'),pos=printLabelPositions[page.id]?.[i]||labelPositions[page.id]?.[i]||(i===0&&!page.firstLabel?[25,25]:[shape.x,shape.y]);label.setAttribute('x',pos[0]);label.setAttribute('y',pos[1]);label.setAttribute('text-anchor','middle');label.setAttribute('dominant-baseline','central');label.setAttribute('pointer-events','none');label.setAttribute('font-family','Arial, sans-serif');label.setAttribute('font-size',shape.labelSize|| (page.detail?'6.7':'12'));label.setAttribute('font-weight',options.ink==='dark'?'700':'500');label.setAttribute('fill',colors[options.ink]||colors.light);label.setAttribute('paint-order','stroke');label.setAttribute('stroke','#fff');label.setAttribute('stroke-width',page.detail?'0.8':'1.4');label.textContent=shape.n;picture.append(label)}});return picture;
}
function printOptions(){let size=$('print-size').value,width=null,height=null;if(size==='custom'){width=Number($('print-width').value);height=Number($('print-height').value);if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1){$('print-error').textContent='Enter a positive width and height in inches.';return null}}else if(size!=='auto'){width=height=Number(size)}$('print-error').textContent='';return {numbers:$('print-numbers').checked,ink:$('print-ink').value,key:$('print-key').checked,width,height}}
function buildPrintSheet(page,options){
 let sheet=$('print-sheet');sheet.replaceChildren();let art=document.createElement('section');art.className='worksheet-art';art.append(printablePicture(page,options));sheet.append(art);
 if(!options.key)return;
 let reference=document.createElement('section');reference.className='worksheet-reference';let title=document.createElement('h1');title.textContent=page.title+' - reference';reference.append(title);let pic=svg(page,true,false,false,false);pic.setAttribute('xmlns',NS);let views=document.createElement('div');views.className='worksheet-reference-views';let illustration=document.createElement('div');illustration.className='worksheet-reference-picture';illustration.append(pic);let guide=document.createElement('div');guide.className='worksheet-reference-picture';guide.append(printablePicture(page,{numbers:true,ink:'dark'}));views.append(illustration,guide);reference.append(views);
 let keyTitle=document.createElement('h2');keyTitle.textContent='Color key';reference.append(keyTitle);let key=document.createElement('div');key.className='worksheet-colors';
 [...new Set(page.shapes.map(shape=>shape.n))].sort((a,b)=>a-b).forEach(n=>{let item=document.createElement('div');item.className='worksheet-color';let square=document.createElementNS(NS,'svg');square.setAttribute('viewBox','0 0 24 24');square.setAttribute('aria-hidden','true');let box=document.createElementNS(NS,'rect');box.setAttribute('x','1');box.setAttribute('y','1');box.setAttribute('width','22');box.setAttribute('height','22');box.setAttribute('fill',paintColor(page,n));box.setAttribute('stroke','#555');square.append(box);let text=document.createElement('span');text.textContent=n+'  '+paintColor(page,n).toUpperCase();item.append(square,text);key.append(item)});reference.append(key);sheet.append(reference);
}
const printPresets={painting:{numbers:true,ink:'light',key:true,size:'auto'},kids:{numbers:true,ink:'dark',key:true,size:'auto'},coloring:{numbers:false,ink:'light',key:true,size:'auto'},large:{numbers:false,ink:'light',key:true,size:'custom'}};
function showCustomDimensions(){$('custom-size').hidden=$('print-size').value!=='custom'}
$('print-preset').addEventListener('change',()=>{let preset=printPresets[$('print-preset').value];if(!preset)return;$('print-numbers').checked=preset.numbers;$('print-ink').value=preset.ink;$('print-key').checked=preset.key;$('print-size').value=preset.size;showCustomDimensions()});
for(let id of ['print-numbers','print-ink','print-key','print-size','print-width','print-height'])$(id).addEventListener('change',()=>{$('print-preset').value='custom';showCustomDimensions()});
$('print-numbered').addEventListener('click',()=>{$('print-error').textContent='';$('print-dialog').showModal()});$('print-close').addEventListener('click',()=>$('print-dialog').close());
$('print-form').addEventListener('submit',event=>{event.preventDefault();let options=printOptions();if(!options)return;buildPrintSheet(current,options);document.body.classList.add('print-worksheet');$('print-dialog').close();window.print()});
$('export-svg').addEventListener('click',()=>{let options=printOptions();if(!options)return;let picture=printablePicture(current,options);picture.setAttribute('width',(options.width||8)+'in');picture.setAttribute('height',(options.height||8)+'in');downloadBlob(new Blob([new XMLSerializer().serializeToString(picture)],{type:'image/svg+xml;charset=utf-8'}),current.id+'-canvas.svg')});
$('print').addEventListener('click',()=>{document.body.classList.remove('print-worksheet');let target=$('print-area');target.replaceChildren(svg(current,true,showLines));window.print()});
window.addEventListener('afterprint',()=>document.body.classList.remove('print-worksheet'));
pages.push(...shadedPages);
const repairedPages=new Set([
 'wildlife-easy',
 'dog-meadow-medium',
 'cat-window-medium',
 'dogs-flowers-hard',
 'cats-garden-hard',
 'dog-cat-picnic-easy',
 'owl-moonlit-hard',
 'college-campus-easy',
 'indiana-capitol-medium',
 'artist-point-medium',
 'great-wall-medium',
 'anime-fox-spirit-hard',
 'anime-fuji-shrine-hard',
 'anime-kyoto-lanterns-hard',
 'anime-yellowstone-night-hard',
 'anime-cherry-lake-hard',
 'anime-grand-canyon-hard'
]);
for(const page of pages){
 if(repairedPages.has(page.id))page.paintTextureUrl=artBase+'previews/'+page.id+'-shaded.jpg';
}
$('print-numbered').addEventListener('click',()=>$('studio-tools').close(),{capture:true});
$('print').addEventListener('click',()=>$('studio-tools').close(),{capture:true});
setupStudio();
window.coloringReady=true;
