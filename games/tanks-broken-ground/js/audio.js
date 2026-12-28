// Sound. Everything you hear in a battle is a real recording from ../sounds/ (sources in sounds/SOURCES.md).
// Only the made-up shells still use synthesised sound, through noise() and tone().
// The mix is in stereo with a shared reverb; sound arrives late and duller from far away, and slow motion muffles it.
import {clamp,rand,pick,save} from './core.js';
const SPEED=340,DIR=new URL('../sounds/',import.meta.url);
// Takes of each sound. A different one plays each time.
const TAKES={gun:4,far:4,boom:3,mid:3,dirt:4,crash:2,mg:4,rifle:2,hull:2,clang:3,rico:3,glass:2};
const ONE=['pistol','whizz','whistle','bolt1','bolt2','slide','case','case2','click','ammo','army','army2','cheer','static','bazooka','p51','p47','siren','weld'];
const LOOPS=['idle','drive','track','prop','stuka','wind','turret'];
const FILES=[...LOOPS,...Object.entries(TAKES).flatMap(([k,n])=>Array.from({length:n},(_,i)=>k+(i+1))),...ONE];
const PASS={p51:3.7,p47:4.6};       // seconds into the recording when the plane is overhead
const VOICES=26;                    // most recordings playing at once, and most of one kind, so that a long burst can't crowd out a cannon
const CAP={mg:6,far:4,mid:5,dirt:4,static:2,rifle:4,pistol:3,clang:3,rico:3,whistle:3,glass:3};
// Game code opens a gate by name and then calls noise(). These names have a recording, which plays instead.
const CUES={rifle:(S,s)=>S.play('rifle',{s,v:.5}),pist:(S,s)=>S.play('pistol',{s,v:.5}),flak:(S,s)=>S.play('mid',{s,v:.3,rate:rand(1.2,1.5)}),weld:(S,s)=>S.play('weld',{s,v:.22,rate:rand(.9,1.2)})};
export class Sfx{
  constructor(){this.on=save.sound;this.x=0;this.z=0;this.h=0;this.flat=true;this.last={};this.raw={};this.buf={};this.turn={};this.busy=0;this.of={};this.fetch();}
  // Download early, a few at a time, so that everything is ready before the first battle.
  fetch(){const q=[...FILES],next=async()=>{while(q.length){const n=q.shift();try{const r=await fetch(new URL(n+'.mp3',DIR));if(r.ok){this.raw[n]=await r.arrayBuffer();if(this.c)await this.decode(n);}}catch{}}};this.ready=Promise.all([1,2,3,4,5].map(next));}
  // Some browsers have only the callback form of decodeAudioData.
  async decode(n){const r=this.raw[n];if(!r)return;delete this.raw[n];try{const b=await new Promise((y,z)=>{const p=this.c.decodeAudioData(r,y,z);p?.catch?.(z);});if(LOOPS.includes(n)){this.buf[n]=this.seamless(b);this.loops();}else{
    // MP3 files start with a little silence. Skip it so that a shot is heard when it is fired.
    const d=b.getChannelData(0);let i=0;while(i<d.length&&Math.abs(d[i])<.01)i++;b.t0=Math.max(0,i/b.sampleRate-.002);this.buf[n]=b;}}catch{}}
  // Cut off the padded ends of a loop and blend its tail into its head.
  seamless(b){const d=b.getChannelData(0),R=b.sampleRate,e=R*.06|0,f=R*.15|0,n=d.length-2*e-f,o=this.c.createBuffer(1,n,R),q=o.getChannelData(0);for(let i=0;i<n;i++)q[i]=d[e+i];for(let i=0;i<f;i++){const k=i/f*Math.PI/2;q[i]=d[e+i]*Math.sin(k)+d[e+n+i]*Math.cos(k);}return o;}
  // Loops run all the time at zero volume and are turned up when needed.
  loops(){this.lp_=this.lp_||{};for(const n of LOOPS)if(this.buf[n]&&!this.lp_[n]){const c=this.c,s=c.createBufferSource(),g=c.createGain();s.buffer=this.buf[n];s.loop=true;g.gain.value=0;s.connect(g).connect(this.bus);s.start(0,Math.random()*s.buffer.duration);this.lp_[n]={s,g};}}
  hold(n,v,rate=1,k=.15){const l=this.lp_?.[n];if(!l)return;const t=this.c.currentTime;l.g.gain.setTargetAtTime(v,t,k);l.s.playbackRate.setTargetAtTime(rate,t,k);}
  start(){if(this.c){if(this.c.state==='suspended')this.c.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{
    const c=this.c=new A();
    // master: slow-motion low-pass, a gentle glue compressor, then a brick-wall limiter
    this.out=c.createGain();this.out.gain.value=this.on?.8:0;this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.lp.Q.value=.5;
    const glue=c.createDynamicsCompressor();glue.threshold.value=-13;glue.knee.value=12;glue.ratio.value=2.5;glue.attack.value=.006;glue.release.value=.22;
    const lim=c.createDynamicsCompressor();lim.threshold.value=-3;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;
    this.bus=c.createGain();this.bus.connect(this.lp).connect(glue).connect(lim).connect(this.out).connect(c.destination);
    // one shared reverb: an impulse with an early slap and a long valley tail
    const len=c.sampleRate*2.6,ir=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++){const t=i/c.sampleRate;d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4)*(t<.03?.2:1)*(t>.09&&t<.12?2.2:1);}}
    this.verb=c.createConvolver();this.verb.buffer=ir;this.vsend=c.createGain();this.vsend.gain.value=.55;const vlp=c.createBiquadFilter();vlp.type='lowpass';vlp.frequency.value=3200;this.vsend.connect(vlp).connect(this.verb).connect(this.bus);
    const n=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=w*.4+b*4;}
    // softer noise for the made-up shells
    const pn=this.pb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),pd=pn.getChannelData(0);let b0=0,b1=0,b2=0;for(let i=0;i<pd.length;i++){const w=Math.random()*2-1;b0=.997*b0+w*.029;b1=.985*b1+w*.032;b2=.95*b2+w*.048;pd[i]=(b0+b1+b2+w*.02)*2.2;}
    for(const n of FILES)this.decode(n);}catch{this.c=null;}}
  mute(v){this.on=v;save.sound=v;if(this.c)this.out.gain.setTargetAtTime(v?.8:0,this.c.currentTime,.05);}
  // Where the listener is. In the side view only x matters.
  listen(x,z,h,flat){this.x=x;this.z=z;this.h=h;this.flat=flat;}
  // Volume, pan, distance and reverb share for a point in the world.
  place(x,z){if(x===undefined)return{v:1,p:0,d:0,w:.18};const dx=x-this.x,dz=this.flat||z===undefined?0:z-this.z,d=Math.hypot(dx,dz);let p;
    if(this.flat)p=clamp(dx/70,-.8,.8);else{const r=-Math.sin(this.h)*dx+Math.cos(this.h)*dz;p=d>.5?clamp(r/Math.max(d,8),-.85,.85):0;}
    return{v:clamp(1.15/(1+d/55),.12,1),p,d,w:clamp(.16+d/160,.16,.75)};}
  gate(k,ms){const n=performance.now();if(n-(this.last[k]||0)<ms)return false;this.last[k]=n;this.cue=CUES[k]||null;return true;}
  at(x){return this.place(x).v;}
  // One voice: source -> filter -> gain -> pan -> dry + reverb.
  chain(src,s,vol,t,len){const c=this.c,g=c.createGain(),pan=c.createStereoPanner?c.createStereoPanner():null;g.gain.value=0;src.connect(g);this.pan=pan;let o=g;if(pan){pan.pan.value=s.p;g.connect(pan);o=pan;}o.connect(this.bus);const r=c.createGain();r.gain.value=s.w;o.connect(r).connect(this.vsend);return g;}
  env(g,t,vol,len,att=.004){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0006,t+len);}
  noise(f0,f1,len,vol,type='lowpass',q=.7,delay=0,s,pink){const c=this.c;const cue=this.cue;this.cue=null;if(!c||!this.on)return;if(cue)return cue(this,s);s=s||{v:1,p:0,w:.2};const t=c.currentTime+delay,src=c.createBufferSource(),f=c.createBiquadFilter();src.buffer=pink?this.pb:this.nb;if(len>.7)src.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+len);src.connect(f);const g=this.chain(f,s);this.env(g,t,vol,len);src.start(t,Math.random()*1.2);src.stop(t+len+.05);}
  tone(f0,f1,len,vol,type='sine',delay=0,s,att=.004){const c=this.c;if(!c||!this.on)return;s=s||{v:1,p:0,w:.2};const t=c.currentTime+delay,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(18,f1),t+len);const g=this.chain(o,s);this.env(g,t,vol,len,att);o.start(t);o.stop(t+len+.05);}
  // Play a recording. s: where it is (from place), v: volume, rate: pitch and speed, d: delay, from: seconds to skip,
  // len: stop after this long. The least important sounds are left out when too many play.
  play(n,{s,v=1,rate=1,d=0,from=0,len,fade=0,must}={}){const c=this.c;if(!c||!this.on||this.busy>=(must?VOICES+8:v*(s?.v??1)<.15?VOICES*.6:VOICES))return;const K=n;if((this.of[K]||0)>=(CAP[K]||8))return;
    if(TAKES[n]){const k=this.turn[n]=((this.turn[n]??Math.random()*9|0)+1+(Math.random()*(TAKES[n]-1)|0))%TAKES[n];n+=k+1;}
    const b=this.buf[n];if(!b)return;s=s||{v:1,p:0,d:0,w:.1};const t=c.currentTime+d,src=c.createBufferSource(),off=(b.t0||0)+from;src.buffer=b;src.playbackRate.value=rate;
    let o=src;const dist=s.d||0;if(dist>18){const f=c.createBiquadFilter();f.type='lowpass';f.Q.value=.3;f.frequency.value=Math.max(900,15000/(1+dist/28));src.connect(f);o=f;}
    const g=this.chain(o,{p:s.p,w:s.w*.4});g.gain.setValueAtTime(fade?0:s.v*v,t);if(fade)g.gain.linearRampToValueAtTime(s.v*v,t+fade);const T=len||(b.duration-off)/rate;if(len)g.gain.setTargetAtTime(0,t+Math.max(0,len-.12),.05);
    this.busy++;this.of[K]=(this.of[K]||0)+1;src.onended=()=>{this.busy--;this.of[K]--;g.disconnect();};src.start(t,Math.min(off,b.duration-.01));src.stop(t+T+.1);return src;}
  late(s){return Math.min(1.1,(s.d||0)/SPEED);}
  // An explosion of radius R. Far ones are a separate recording of guns over the horizon.
  boom(x,R,z){if(!this.gate('boom',38))return;const s=this.place(x,z),d=this.late(s),k=clamp(R/5,.4,1.35);
    if(s.d>95)return this.play('far',{s,v:k*1.5,d,rate:rand(.9,1.1)});
    this.play(R>=3.4?'boom':'mid',{s,v:k*1.2,d,rate:clamp(1.22-R*.035,.7,1.15)*rand(.94,1.06),must:R>=3.4});
    if(R>=9)this.play('boom',{s,v:.8,d:d+.12,rate:.55,must:true});
    if(R>=3&&s.d<60)this.play('dirt',{s,v:.45*k,d:d+rand(.35,.6),rate:rand(.85,1.05)});}
  // A tank gun. s: 1.15 for your own, less for the others.
  shot(x,s=1,z){const q=this.place(x,z),d=this.late(q);if(q.d>75)return this.play('far',{s:q,v:s*1.5,d,rate:rand(1,1.2)});this.play('gun',{s:q,v:s*1.25,d,rate:rand(.94,1.05)*(s>1?.95:1.08),must:s>=.7});}
  rocket(x,z){const q=this.place(x,z);this.play('bazooka',{s:q,v:.8,d:this.late(q),rate:rand(.95,1.1)});}
  mg(x,z){if(!this.gate('mg',85))return;const q=this.place(x,z);this.play('mg',{s:q,v:.55,d:this.late(q),rate:rand(.97,1.04),len:.36});}
  // A shell on somebody else's armor.
  clang(x,z){if(!this.gate('clang',60))return;const q=this.place(x,z);this.play('clang',{s:q,v:.75,d:this.late(q),rate:rand(.75,.95)});}
  rico(x,z){const q=this.place(x,z);this.play('rico',{s:q,v:.8,d:this.late(q),rate:rand(.8,1)});}
  // A shell that buries itself without going off, or something heavy landing.
  thud(x,z,v=.6){if(!this.gate('thud',70))return;const q=this.place(x,z);this.play('mid',{s:q,v:v*.6,rate:rand(1.3,1.6),len:.5});this.play('dirt',{s:q,v,rate:rand(.9,1.1)});}
  rubble(v){if(!this.gate('rub',110))return;if(v>=.9&&this.gate('crash',1100))this.play('crash',{v:.75*v,rate:rand(.85,1.05)});else this.play('dirt',{v:.6*v,rate:rand(.75,1.05)});}
  // A hit on your own hull, heard from inside.
  hull(v){if(!this.gate('hull',70))return;this.play('hull',{v:clamp(v,.4,1.2),rate:rand(.85,1),must:true});}
  // The crew reloading: breech open, empty case on the floor, new round in, breech shut just as the gun is ready.
  breech(T){if(T<.9)return;this.play('bolt1',{v:.3,d:.24,rate:.85});this.play(pick(['case','case2']),{v:.28,d:.5,rate:rand(.75,.9)});this.play('slide',{v:.35,d:Math.max(.6,T-.62),rate:.8});this.play('bolt2',{v:.42,d:T-.14,rate:.8});}
  whizz(x,z){this.play('whizz',{s:this.place(x,z),v:.9,rate:rand(.95,1.15)});}
  // Low armor: the hull groans.
  warnTone(){if(this.gate('warn',4200))this.play('hull',{v:.16,rate:.45});}
  // Turret motor: follows how fast the turret turns.
  traverse(v){this.hold('turret',v>.04&&this.on?.05+v*.1:0,.7+v*.5,.07);}
  // Four big propeller engines, and the clunk of a bomb leaving the rack.
  prop(on){this.hold('prop',on&&this.on?.75:0,.95,on?.35:.2);}
  release(){this.play('bolt1',{v:.7,rate:.7});}
  glass(v=.5){this.play('glass',{v:.25+.45*v,rate:rand(.85,1.15)});}
  streak(){this.play('case2',{v:.3,d:.15});}
  click(){this.play('click',{v:.4,rate:rand(.95,1.05)});}
  // Shell change: a heavy round sliding home and the breech closing.
  load(){this.play('slide',{v:.45,rate:.9});this.play('bolt2',{v:.45,d:.3,rate:.85});}
  pickup(){this.play('ammo',{v:.7});}
  // More of them coming: the radio, and guns opening up over the hill.
  alarm(){this.radio();this.play('far',{v:.5,d:.5});this.play('far',{v:.35,d:1.3,rate:1.1});}
  siren(){this.play('siren',{s:{v:1,p:0,d:0,w:.6},v:1.1});}
  radio(){this.play('static',{v:.32,rate:rand(.95,1.1)});this.play('static',{v:.2,d:.42,rate:1.15,len:.25});}
  // A fighter coming over: overhead just before halfway, sweeping from one side to the other.
  jet(x0,z0,x1,z1,len){const n=pick(['p51','p47']),b=this.buf[n];if(!b)return;const mid=len*.48,skip=Math.max(0,PASS[n]-mid),src=this.play(n,{s:{v:1,p:0,d:0,w:.4},v:.95,from:skip,d:Math.max(0,mid-PASS[n]),len:Math.min(len+1.5,b.duration-skip-.1),fade:.3,must:true}),p=this.pan;if(!src||!p)return;const t=this.c.currentTime;p.pan.setValueAtTime(this.place(x0,z0).p,t);p.pan.linearRampToValueAtTime(this.place(x1,z1).p,t+len);}
  // An engine under load coming down at you.
  dive(x,z,len){const s=this.place(x,z),src=this.play('stuka',{s:{...s,d:0},v:.9,fade:len*.7,len});if(!src)return;const t=this.c.currentTime;src.loop=true;src.playbackRate.setValueAtTime(1.05,t);src.playbackRate.linearRampToValueAtTime(1.7,t+len);}
  // A falling bomb or shell. The recording ends as it lands.
  whistle(x,z,len){const T=Math.min(3.2,len);this.play('whistle',{s:this.place(x,z),v:.8,from:3.25-T,d:len-T,fade:.15,len:T});}
  // An officer's whistle: go.
  checkpoint(){this.play('army',{v:.5});}
  reinforce(){this.radio();this.play('army2',{v:.28,d:.6});}
  win(){this.play('army2',{v:.4});this.play('cheer',{v:.9,d:.7,must:true});this.play('cheer',{v:.6,d:2.1,rate:.94,must:true});}
  lose(){this.play('far',{v:1,d:.3,rate:.8,must:true});this.play('far',{v:.8,d:1.7,rate:.75,must:true});this.play('far',{v:.6,d:3.4,rate:.7,must:true});}
  // Your own tank: the engine at idle and under load, and the tracks. Behind it, wind and the battle beyond the hills.
  engine(v,on){if(!this.c)return;v=clamp(v,0,1.2);const k=on&&this.on?1:0;this.hold('idle',k*.3*(1-Math.min(1,v*1.6)),.95+v*.4,.18);this.hold('drive',k*Math.min(1,v*1.8)*(.22+v*.12),.78+v*.38,.22);this.hold('track',k*Math.min(1,v*1.4)*.26,.65+v*.5,.2);this.hold('wind',k*.12,1,1);
    const t=this.c.currentTime;if(k&&t>(this.next||0)){if(this.next)this.play('far',{s:{v:1,p:rand(-.8,.8),d:rand(90,200),w:.9},v:rand(.12,.3),rate:rand(.75,1.05)});this.next=t+rand(4,13);}}
  slow(k){if(!this.c)return;this.lp.frequency.setTargetAtTime(20000-18600*clamp(k*1.3),this.c.currentTime,.08);}
}
