// Every sound is synthesised, so there is nothing to download.
// Version 2 sound engine: a stereo mix with a shared reverb, sound that travels at the speed of sound,
// distance filtering, slow-motion muffling, and layered explosions, guns, jets, sirens and fanfares.
import {clamp,rand,save} from './core.js';
const SPEED=340;
export class Sfx{
  constructor(){this.on=save.sound;this.x=0;this.z=0;this.h=0;this.flat=true;this.last={};}
  start(){if(this.c){if(this.c.state==='suspended')this.c.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{
    const c=this.c=new A();
    // master: slow-motion low-pass, a gentle glue compressor, then a brick-wall limiter
    this.out=c.createGain();this.out.gain.value=this.on?.8:0;this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.lp.Q.value=.5;
    const glue=c.createDynamicsCompressor();glue.threshold.value=-20;glue.knee.value=12;glue.ratio.value=3.2;glue.attack.value=.006;glue.release.value=.22;
    const lim=c.createDynamicsCompressor();lim.threshold.value=-3;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;
    this.bus=c.createGain();this.bus.connect(this.lp).connect(glue).connect(lim).connect(this.out).connect(c.destination);
    // one shared reverb: a synthesised impulse with an early slap and a long valley tail
    const len=c.sampleRate*2.6,ir=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++){const t=i/c.sampleRate;d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4)*(t<.03?.2:1)*(t>.09&&t<.12?2.2:1);}}
    this.verb=c.createConvolver();this.verb.buffer=ir;this.vsend=c.createGain();this.vsend.gain.value=.55;const vlp=c.createBiquadFilter();vlp.type='lowpass';vlp.frequency.value=3200;this.vsend.connect(vlp).connect(this.verb).connect(this.bus);
    const n=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=w*.4+b*4;}
    // pink-ish noise for rumbles
    const pn=this.pb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),pd=pn.getChannelData(0);let b0=0,b1=0,b2=0;for(let i=0;i<pd.length;i++){const w=Math.random()*2-1;b0=.997*b0+w*.029;b1=.985*b1+w*.032;b2=.95*b2+w*.048;pd[i]=(b0+b1+b2+w*.02)*2.2;}
    // engine: two detuned saws for the diesel, plus filtered noise pulsed at the track rate
    const e=this.eng={o:c.createOscillator(),o2:c.createOscillator(),g:c.createGain(),f:c.createBiquadFilter(),n:c.createBufferSource(),nf:c.createBiquadFilter(),ng:c.createGain(),lfo:c.createOscillator(),lg:c.createGain()};
    e.o.type='sawtooth';e.o2.type='square';e.o.frequency.value=38;e.o2.frequency.value=57;e.f.type='lowpass';e.f.frequency.value=170;e.g.gain.value=0;e.o.connect(e.f);e.o2.connect(e.f);e.f.connect(e.g).connect(this.bus);e.o.start();e.o2.start();
    e.n.buffer=n;e.n.loop=true;e.nf.type='bandpass';e.nf.frequency.value=900;e.nf.Q.value=1.4;e.ng.gain.value=0;e.lfo.frequency.value=6;e.lg.gain.value=0;e.lfo.connect(e.lg).connect(e.ng.gain);e.n.connect(e.nf).connect(e.ng).connect(this.bus);e.n.start();e.lfo.start();
    const w=this.amb={s:c.createBufferSource(),f:c.createBiquadFilter(),g:c.createGain()};w.s.buffer=n;w.s.loop=true;w.f.type='bandpass';w.f.frequency.value=380;w.f.Q.value=.6;w.g.gain.value=.05;w.s.connect(w.f).connect(w.g).connect(this.bus);w.s.start();}catch{this.c=null;}}
  mute(v){this.on=v;save.sound=v;if(this.c)this.out.gain.setTargetAtTime(v?.8:0,this.c.currentTime,.05);}
  // Where the listener is. In the side view only x matters.
  listen(x,z,h,flat){this.x=x;this.z=z;this.h=h;this.flat=flat;}
  // Volume, pan, distance and reverb share for a point in the world.
  place(x,z){if(x===undefined)return{v:1,p:0,d:0,w:.18};const dx=x-this.x,dz=this.flat||z===undefined?0:z-this.z,d=Math.hypot(dx,dz);let p;
    if(this.flat)p=clamp(dx/70,-.8,.8);else{const r=-Math.sin(this.h)*dx+Math.cos(this.h)*dz;p=d>.5?clamp(r/Math.max(d,8),-.85,.85):0;}
    return{v:clamp(1.15/(1+d/55),.12,1),p,d,w:clamp(.16+d/160,.16,.75)};}
  gate(k,ms){const n=performance.now();if(n-(this.last[k]||0)<ms)return false;this.last[k]=n;return true;}
  at(x){return this.place(x).v;}
  // One voice: source -> filter -> gain -> pan -> dry + reverb.
  chain(src,s,vol,t,len){const c=this.c,g=c.createGain(),pan=c.createStereoPanner?c.createStereoPanner():null;g.gain.value=0;src.connect(g);let o=g;if(pan){pan.pan.value=s.p;g.connect(pan);o=pan;}o.connect(this.bus);const r=c.createGain();r.gain.value=s.w;o.connect(r).connect(this.vsend);return g;}
  env(g,t,vol,len,att=.004){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0006,t+len);}
  noise(f0,f1,len,vol,type='lowpass',q=.7,delay=0,s,pink){const c=this.c;if(!c||!this.on)return;s=s||{v:1,p:0,w:.2};const t=c.currentTime+delay,src=c.createBufferSource(),f=c.createBiquadFilter();src.buffer=pink?this.pb:this.nb;if(len>.7)src.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+len);src.connect(f);const g=this.chain(f,s);this.env(g,t,vol,len);src.start(t,Math.random()*1.2);src.stop(t+len+.05);}
  tone(f0,f1,len,vol,type='sine',delay=0,s,att=.004){const c=this.c;if(!c||!this.on)return;s=s||{v:1,p:0,w:.2};const t=c.currentTime+delay,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(18,f1),t+len);const g=this.chain(o,s);this.env(g,t,vol,len,att);o.start(t);o.stop(t+len+.05);}
  // A brassy note: detuned saws through a filter that opens and closes.
  brass(f,t0,len,vol,s){const c=this.c;if(!c||!this.on)return;s=s||{v:1,p:0,w:.35};const t=c.currentTime+t0,f1=c.createBiquadFilter();f1.type='lowpass';f1.Q.value=2;f1.frequency.setValueAtTime(f*1.5,t);f1.frequency.linearRampToValueAtTime(f*6,t+.08);f1.frequency.exponentialRampToValueAtTime(f*2.2,t+len);
    const g=this.chain(f1,s);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.05);g.gain.setValueAtTime(vol*.8,t+len*.7);g.gain.exponentialRampToValueAtTime(.0006,t+len+.25);
    for(const dt of[-6,0,7]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(f1);o.start(t);o.stop(t+len+.3);}}
  timp(t0,vol,f=90){this.tone(f,f*.62,1.1,vol,'sine',t0);this.noise(500,80,.25,vol*.5,'lowpass',.7,t0,null,true);}
  cym(t0,vol){this.noise(9000,4000,1.6,vol,'highpass',.4,t0);}
  // The crack arrives later and duller the further away it is.
  boom(x,R,z){if(!this.gate('boom',38))return;const s=this.place(x,z),k=clamp(R/6,.35,1.6),v=s.v*k,dl=Math.min(.55,s.d/SPEED),far=clamp(1-s.d/140,.15,1);
    this.tone(95+R*2,24,.55+R*.09,v*.95,'sine',dl,s);                                   // chest thump
    this.noise(900+2600*far,60,.4+R*.12,v*1.05,'lowpass',.6,dl,s);                      // body
    if(far>.3)this.noise(7000,1800,.09,v*.55*far,'highpass',.5,dl,s);                     // crack
    this.noise(380,38,1.2+R*.3,v*.75,'lowpass',.5,dl+.05,s,true);                         // rumble tail
    if(R>=4)for(let i=0;i<Math.min(6,R*.6|0);i++)this.noise(rand(1500,4200),400,.05,v*.12,'bandpass',4,dl+rand(.25,1.1),s); // falling debris
    if(R>=9){this.tone(48,22,2.4,v*.8,'sine',dl+.08,s);this.noise(160,28,3.2,v*.7,'lowpass',.4,dl+.2,s,true);}}
  shot(x,s=1,z){const q=this.place(x,z),v=q.v*s,far=clamp(1-q.d/140,.2,1);
    this.noise(7600*far+800,1400,.07,v*.75,'highpass',.6,0,q);                           // muzzle crack
    this.noise(2600,110,.38,v*.85,'lowpass',.7,0,q);                                     // blast
    this.tone(160,36,.32,v*.9,'sine',0,q);                                               // thump
    this.noise(600,70,1.1,v*.3,'lowpass',.5,.06,q,true);                                  // echo off the hills
    if(s>=.9){this.tone(1180,760,.07,v*.12,'triangle',.42,q);this.noise(3800,2600,.05,v*.16,'bandpass',6,.45,q);}} // breech
  rocket(x,z){const q=this.place(x,z);this.noise(420,2600,.75,q.v*.32,'bandpass',1.3,0,q);this.noise(2200,300,1.1,q.v*.14,'lowpass',.6,.1,q);}
  mg(x,z){if(!this.gate('mg',55))return;const q=this.place(x,z);this.noise(rand(3400,4600),600,.065,q.v*.24,'lowpass',.8,0,q);this.tone(rand(180,230),70,.05,q.v*.12,'square',0,q);}
  clang(x,z){if(!this.gate('clang',60))return;const q=this.place(x,z),v=q.v;for(const[f,a,l]of[[523,.2,.22],[1307,.12,.16],[2113,.08,.12],[3270,.05,.08]])this.tone(f*rand(.97,1.03),f*.92,l,v*a,'sine',0,q);this.noise(3000,700,.09,v*.3,'bandpass',2,0,q);}
  rubble(v){if(this.gate('rub',110)){this.noise(rand(300,900),90,.5,v*.34,'lowpass',.7,0,null,true);for(let i=0;i<3;i++)if(Math.random()<.5)this.noise(rand(1500,3200),500,.07,v*.12,'bandpass',4,rand(.05,.5));}}
  // A hit on your own hull: a dull slam, then the steel rings.
  hull(v){if(!this.gate('hull',70))return;this.tone(74,30,.4,.8*v,'sine');this.noise(900,90,.22,.6*v,'lowpass');for(const[f,a,l]of[[311,.2,.7],[472,.14,.55],[811,.09,.45],[1490,.05,.3]])this.tone(f*rand(.97,1.03),f*.96,l,a*v,'sine',.01);for(let i=0;i<4;i++)this.noise(rand(2500,5000),900,.04,.1*v,'bandpass',6,rand(.05,.4));}
  // The crew reloading: breech open, empty case on the floor, new round in, breech shut just as the gun is ready.
  breech(T){if(T<.9)return;this.noise(1800,700,.07,.13,'bandpass',4,.22);this.tone(1900,1700,.12,.05,'triangle',.4);this.tone(1500,1380,.1,.04,'triangle',.52);this.noise(900,500,.16,.1,'bandpass',2,T-.55);this.tone(210,130,.09,.17,'square',T-.16);this.tone(820,560,.06,.09,'triangle',T-.1);}
  whizz(x,z){const q=this.place(x,z);this.noise(5200,900,.32,.34,'bandpass',2.4,0,q);this.tone(1700,520,.3,.05,'sawtooth',0,q);}
  warnTone(){if(!this.gate('warn',1500))return;this.tone(880,880,.09,.06,'square');this.tone(660,660,.12,.06,'square',.13);}
  // Turret motor: a hum and gear whine that follow how fast the turret turns.
  traverse(v){const c=this.c;if(!c)return;if(!this.tur){const o=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o2.type='square';f.type='bandpass';f.Q.value=2.2;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g).connect(this.bus);o.start();o2.start();this.tur={o,o2,f,g};}
    const t=c.currentTime,u=this.tur;u.g.gain.setTargetAtTime(v>.04?.02+v*.05:0,t,.05);u.o.frequency.setTargetAtTime(110+v*120,t,.09);u.o2.frequency.setTargetAtTime(331+v*352,t,.09);u.f.frequency.setTargetAtTime(420+v*620,t,.09);}
  // Four big propeller engines, slightly out of step, and the clunk of a bomb leaving the rack.
  prop(on){const c=this.c;if(!c)return;if(!this.prp){const g=c.createGain(),f=c.createBiquadFilter();g.gain.value=0;f.type='lowpass';f.frequency.value=520;f.connect(g).connect(this.bus);for(const[q,t,v]of[[51,'sawtooth',.5],[52.3,'sawtooth',.5],[77.5,'square',.18],[103,'triangle',.4]]){const o=c.createOscillator(),k=c.createGain();o.type=t;o.frequency.value=q;k.gain.value=v;o.connect(k).connect(f);o.start();}this.prp=g;}this.prp.gain.setTargetAtTime(on&&this.on?.16:0,c.currentTime,on?.35:.2);}
  release(){this.tone(150,60,.12,.4,'square');this.noise(900,250,.1,.25,'bandpass',2);}
  glass(v=.5){for(let i=0;i<3+v*4;i++){const f=rand(2600,5200);this.tone(f,f*.96,rand(.08,.22),.05*v+.02,'sine',rand(0,.25));}this.noise(7000,3500,.12,.06*v,'highpass',.7);}
  streak(n){const f=440*Math.pow(1.122,Math.min(9,n*1.5));this.tone(f,f,.1,.13,'triangle');this.tone(f*1.5,f*1.5,.16,.11,'triangle',.08);}
  click(){this.tone(520,390,.05,.12,'triangle');}
  // Shell change: a heavy round sliding home and the breech closing.
  load(){this.noise(2400,900,.18,.12,'bandpass',2.5);this.tone(240,150,.07,.16,'square',.12);this.tone(980,620,.06,.08,'triangle',.15);}
  pickup(){this.tone(440,660,.12,.2,'triangle');this.tone(660,990,.16,.18,'triangle',.1);this.tone(990,1320,.2,.12,'sine',.2);}
  alarm(){this.tone(620,610,.16,.1,'square');this.tone(470,465,.2,.1,'square',.2);}
  // Air raid siren: rises and falls twice.
  siren(){const c=this.c;if(!c||!this.on)return;const t=c.currentTime,o=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter();o.type='sawtooth';o2.type='triangle';f.type='lowpass';f.frequency.value=1400;o.connect(f);o2.connect(f);
    const g=this.chain(f,{v:1,p:0,w:.6});for(const q of[o,o2]){const m=q===o2?1.5:1;q.frequency.setValueAtTime(180*m,t);q.frequency.linearRampToValueAtTime(620*m,t+1.4);q.frequency.linearRampToValueAtTime(440*m,t+2.2);q.frequency.linearRampToValueAtTime(640*m,t+3.4);q.frequency.linearRampToValueAtTime(160*m,t+5);q.start(t);q.stop(t+5.1);}
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.8);g.gain.setValueAtTime(.16,t+4);g.gain.linearRampToValueAtTime(0,t+5);}
  // Radio: two pips and a burst of static.
  radio(){this.noise(3000,2000,.12,.08,'bandpass',1.2);this.tone(1320,1320,.07,.08,'square',.14);this.tone(1760,1760,.07,.08,'square',.24);this.noise(2500,1500,.18,.06,'bandpass',1.5,.32);}
  // A jet pass: the roar swells, the pitch drops as it goes by, and it sweeps across the stereo field.
  jet(x0,z0,x1,z1,len){const c=this.c;if(!c||!this.on)return;const t=c.currentTime,src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),pan=c.createStereoPanner?c.createStereoPanner():null;src.buffer=this.nb;src.loop=true;f.type='bandpass';f.Q.value=.8;
    const a=this.place(x0,z0),b=this.place(x1,z1);f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(2600,t+len*.48);f.frequency.exponentialRampToValueAtTime(260,t+len);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.42,t+len*.48);g.gain.exponentialRampToValueAtTime(.002,t+len);src.connect(f).connect(g);let o=g;if(pan){pan.pan.setValueAtTime(a.p,t);pan.pan.linearRampToValueAtTime(b.p,t+len);g.connect(pan);o=pan;}o.connect(this.bus);const r=c.createGain();r.gain.value=.5;o.connect(r).connect(this.vsend);src.start(t);src.stop(t+len+.1);
    this.tone(220,110,len,.08,'sawtooth',0,{v:1,p:0,w:.5},len*.45);}
  // The wail of a dive bomber coming down.
  dive(x,z,len){const q=this.place(x,z);this.tone(420,980,len,q.v*.16,'sawtooth',0,q,len*.85);this.tone(633,1480,len,q.v*.07,'square',0,q,len*.85);}
  whistle(x,z,len){const q=this.place(x,z);this.tone(2400,700,len,q.v*.09,'sine',0,q,len*.6);}
  checkpoint(){[523,659,784,1047].forEach((f,i)=>{this.tone(f,f,.5,.12,'triangle',i*.09);this.tone(f*2,f*2,.35,.05,'sine',i*.09);});this.cym(.3,.05);}
  reinforce(){this.brass(196,0,.3,.07);this.brass(262,.28,.5,.08);}
  win(){const C=[[262,330,392],[349,440,523],[392,494,587],[523,659,784]];C.forEach((ch,i)=>{for(const f of ch)this.brass(f,i*.42,i===3?1.6:.38,.06);this.timp(i*.42,i===3?.34:.22,i===3?65:98);});this.cym(1.26,.16);this.tone(1047,1047,1.8,.05,'sine',1.26);}
  lose(){[[220,262,330],[196,233,294],[175,208,262],[131,156,196]].forEach((ch,i)=>{for(const f of ch)this.brass(f,i*.55,.6,.05,{v:1,p:0,w:.5});this.timp(i*.55,.2,70);});this.noise(200,40,3,.18,'lowpass',.5,2.2,null,true);}
  engine(v,on){if(!this.c)return;const t=this.c.currentTime,e=this.eng;e.g.gain.setTargetAtTime(on?.05+v*.09:0,t,.12);e.o.frequency.setTargetAtTime(36+v*34,t,.15);e.o2.frequency.setTargetAtTime(54+v*49,t,.15);e.f.frequency.setTargetAtTime(150+v*210,t,.15);
    e.lfo.frequency.setTargetAtTime(4+v*14,t,.2);e.lg.gain.setTargetAtTime(on?v*.05:0,t,.15);e.nf.frequency.setTargetAtTime(600+v*700,t,.2);}
  slow(k){if(!this.c)return;const t=this.c.currentTime;if(this.amb)this.amb.f.frequency.setTargetAtTime(380-250*k,t,.1);this.lp.frequency.setTargetAtTime(20000-18600*clamp(k*1.3),t,.08);}
}
