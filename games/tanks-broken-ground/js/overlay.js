// Markers drawn over the behind-the-tank and cockpit views: aim, warnings, enemy tags and radar.
import {clamp,save} from './core.js';
import {wrap} from './chase.js';
import {WEAPONS} from './weapons.js';
const F='"Saira Semi Condensed",sans-serif',RED='#ff4a24',DARK='rgba(20,16,12,.6)',GREEN='#7dffb0',TEAL='#6fe3ff';
// The damage picture: your tank from above. Up is where you are looking. hull and gun are angles clockwise from up.
const tone=k=>k>.5?`rgb(${Math.round(110+(1-k)*2*125)},${Math.round(178-(1-k)*2*4)},${Math.round(84-(1-k)*2*40)})`:`rgb(${Math.round(235-(.5-k)*2*20)},${Math.round(60+k*2*114)},${Math.round(30+k*2*14)})`;
export function miniTank(h2,p,X,Y,R,small,hull,gun,time){const Z=p.zones||[1,1,1,1,1],f=p.zf||[0,0,0,0,0],s=R/50,hp=Math.max(0,p.hp/p.max),F2='"Saira Semi Condensed",sans-serif';
  h2.save();h2.translate(X,Y);h2.fillStyle='rgba(24,21,17,.62)';h2.beginPath();h2.arc(0,0,R,0,7);h2.fill();h2.lineWidth=2;h2.strokeStyle='rgba(239,236,226,.3)';h2.stroke();
  // Armor left, as a ring; it glows green while a repair goes in
  h2.lineWidth=4;h2.strokeStyle=tone(hp);if(hp<.3)h2.globalAlpha=.55+.45*Math.sin(time*9);h2.beginPath();h2.arc(0,0,R-1,-1.571,-1.571+6.283*hp);h2.stroke();h2.globalAlpha=1;
  if(p.fixT>0){h2.globalAlpha=Math.min(1,p.fixT);h2.strokeStyle='#7dffb0';h2.lineWidth=3;h2.beginPath();h2.arc(0,0,R+4+(1.6-p.fixT)*5,0,7);h2.stroke();h2.globalAlpha=1;}
  h2.save();h2.rotate(hull);h2.scale(s,s);h2.lineJoin='round';const part=(i,pts)=>{h2.beginPath();pts.forEach(([a,b],k)=>k?h2.lineTo(a,b):h2.moveTo(a,b));h2.closePath();h2.fillStyle=tone(Z[i]);h2.fill();if(f[i]>0){h2.fillStyle=`rgba(255,255,255,${f[i]*.85})`;h2.fill();}h2.strokeStyle='rgba(20,16,12,.85)';h2.lineWidth=1.6;h2.stroke();};
  part(3,[[-19,-23],[-12,-23],[-12,26],[-19,26]]);part(1,[[19,-23],[12,-23],[12,26],[19,26]]);h2.strokeStyle='rgba(20,16,12,.55)';h2.lineWidth=1;h2.beginPath();for(let y=-19;y<25;y+=5){h2.moveTo(-19,y);h2.lineTo(-12,y);h2.moveTo(12,y);h2.lineTo(19,y);}h2.stroke();
  part(0,[[-12,-3],[-12,-23],[-6,-29],[6,-29],[12,-23],[12,-3]]);part(2,[[-12,-3],[12,-3],[12,26],[-12,26]]);h2.strokeStyle='rgba(20,16,12,.6)';h2.beginPath();for(const y of[15,18.5,22]){h2.moveTo(-7,y);h2.lineTo(7,y);}h2.stroke();
  // The front of the tank
  h2.fillStyle='#fff';h2.strokeStyle='rgba(20,16,12,.85)';h2.lineWidth=2;h2.beginPath();h2.moveTo(0,-43);h2.lineTo(7,-32.5);h2.lineTo(-7,-32.5);h2.closePath();h2.stroke();h2.fill();
  // Cracks and holes where a plate is badly hurt
  h2.strokeStyle='rgba(15,11,8,.9)';h2.lineWidth=1.6;for(const[i,x,y]of[[0,3,-19],[1,15.5,2],[2,-4,10],[3,-15.5,-4]])if(Z[i]<.55){h2.beginPath();h2.moveTo(x-4,y-5);h2.lineTo(x,y);h2.lineTo(x-2,y+5);h2.moveTo(x,y);h2.lineTo(x+4,y+2);h2.stroke();if(Z[i]<.28){h2.fillStyle='#14100c';h2.beginPath();h2.arc(x,y,3,0,7);h2.fill();}}h2.restore();
  h2.save();h2.rotate(gun);h2.scale(s,s);h2.fillStyle=tone(Z[4]);h2.strokeStyle='rgba(20,16,12,.9)';h2.lineWidth=1.8;h2.beginPath();h2.rect(-2,-30+(p.recoil||0)*6,4,24);h2.stroke();h2.fill();h2.beginPath();h2.moveTo(-8,8);h2.lineTo(-9,-3);h2.lineTo(-5,-9);h2.lineTo(5,-9);h2.lineTo(9,-3);h2.lineTo(8,8);h2.closePath();h2.fill();if(f[4]>0){h2.fillStyle=`rgba(255,255,255,${f[4]*.85})`;h2.fill();}h2.stroke();h2.restore();
  if(p.fixT>0){const k=Math.min(1,p.fixT);h2.fillStyle=`rgba(125,255,176,${k})`;const q=R*.62;h2.fillRect(q-2.5,-q-8,5,16);h2.fillRect(q-8,-q-2.5,16,5);}h2.restore();}
export function overlay3({g,h2,W,H,pt,label:text,cam,ter,top,lift,small,busy,mini,hud=[]}){
  const p=g.player,c=g.ctl,eye=save.cockpit;h2.lineCap=h2.lineJoin='round';h2.textAlign='center';let world=false,label=(t,x,y,s,...a)=>{
    // Names and numbers out on the field are left out where they would run under a button or a panel.
    if(world){const w=String(t).length*s*.26,al=h2.textAlign,l=al==='left'?x:al==='right'?x-w*2:x-w;if(hud.some(r=>l<r[2]&&l+w*2>r[0]&&y-s<r[3]&&y+3>r[1]))return;}text(t,x,y,s,...a);};
  const field=v=>{world=v;if(!v)return h2.restore();h2.save();h2.beginPath();h2.rect(0,0,W,H);for(const r of hud){h2.moveTo(r[0],r[1]);h2.lineTo(r[0],r[3]);h2.lineTo(r[2],r[3]);h2.lineTo(r[2],r[1]);h2.closePath();}h2.clip('evenodd');};
  // A circle lying on the ground
  const loop=(x,y,z,R,flat)=>{h2.beginPath();for(let i=0;i<=28;i++){const a=i/28*6.2832,X=x+Math.cos(a)*R,Z=z+Math.sin(a)*R,q=pt(X,flat?y:Math.max(y-1.5,Math.min(y+2.5,ter.at(X,Z)))+.15,Z);if(q[2])return false;i?h2.lineTo(q[0],q[1]):h2.moveTo(q[0],q[1]);}return true;};
  const line=(a,b)=>{if(a[2]||b[2])return;h2.beginPath();h2.moveTo(a[0],a[1]);h2.lineTo(b[0],b[1]);h2.stroke();};
  const tick=(x,y,s)=>{for(const[col,w]of[[DARK,5],['#9db09a',2.4]]){h2.strokeStyle=col;h2.lineWidth=w;h2.beginPath();h2.moveTo(x-s,y);h2.lineTo(x-s*.3,y+s*.7);h2.lineTo(x+s,y-s*.8);h2.stroke();}};
  // Where the last hit came from
  if(p.from&&!p.dead){const a=Math.atan2(p.from.z-p.z,p.from.x-p.x)-g.heading-Math.PI/2,Q=Math.min(W,H)*.2,cy=(top+H-lift)/2;h2.globalAlpha=Math.min(1,p.from.t);h2.strokeStyle=RED;h2.lineWidth=7;h2.beginPath();h2.arc(W/2,cy,Q,a-.28,a+.28);h2.stroke();h2.globalAlpha=1;}
  for(const t of g.tracers){const k=t.l/.07,at=k=>pt(t.x0+(t.x1-t.x0)*k,t.y0+(t.y1-t.y0)*k,t.z0+(t.z1-t.z0)*k);h2.strokeStyle='rgba(255,214,150,.9)';h2.lineWidth=1.8;line(at(k*.6+.04),at(Math.min(1,k*.6+.4)));}
  for(const r of g.rings){const k=1-Math.pow(1-r.l/r.T,2.2);h2.strokeStyle=r.c;for(const[lw,s]of[[9,.25],[3,1]]){h2.globalAlpha=(1-r.l/r.T)*s;h2.lineWidth=lw;if(loop(r.x,r.y+.5,r.z||0,r.R*k,true))h2.stroke();}h2.globalAlpha=1;}
  for(const b of g.bolts){const k=1-b.l/b.T,q=b.p.map(a=>pt(...a));if(q.every(a=>a[2]))continue;for(const[lw,a,col]of[[b.w*4,.18,b.c],[b.w*1.8,.45,b.c],[b.w*.7,1,'#fff']]){h2.globalAlpha=a*k;h2.lineWidth=lw;h2.strokeStyle=col;h2.beginPath();let pen=false;for(const a of q){if(a[2]){pen=false;continue;}pen?h2.lineTo(a[0],a[1]):h2.moveTo(a[0],a[1]);pen=true;}h2.stroke();}h2.globalAlpha=1;}
  // Where enemy shells will land
  for(const m of g.marks){const k=clamp(m.l/m.T);h2.strokeStyle=RED;h2.fillStyle=RED;h2.lineWidth=2.5;h2.globalAlpha=.95;if(loop(m.x,m.y,m.z,m.R))h2.stroke();h2.globalAlpha=.3;if(loop(m.x,m.y,m.z,m.R*(1-k)))h2.fill();h2.globalAlpha=1;}
  // The sight: a fixed reticle where you look, and the gun's own circle where the shell would really go.
  if(g.state==='play'&&!p.dead&&c.gun){const z=g.sight(),[x,y]=pt(z[0]+z[3]*300,z[1]+z[4]*300,z[2]+z[5]*300),hot=c.lock||c.over,ready=g.reload<=0,thru=hot?g.through():null,col=thru===null?hot?RED:'#fff':['#ff4a30','#ffc23c','#7be06a'][thru],k=c.gun,m=pt(k.x,k.y,k.z);
    if(c.zoom){// Scope glass
      const r=Math.min(W,H)*(eye?.46:.47),v=h2.createRadialGradient(x,y,r*.92,x,y,Math.max(W,H)*.75);v.addColorStop(0,'rgba(10,9,7,0)');v.addColorStop(.25,'rgba(10,9,7,.5)');v.addColorStop(1,'rgba(10,9,7,.86)');if(!eye){h2.fillStyle=v;h2.fillRect(0,0,W,H);}h2.strokeStyle='rgba(20,16,12,.75)';h2.lineWidth=1.5;h2.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1]]){h2.moveTo(x+a*30,y+b*30);h2.lineTo(x+a*r*.9,y+b*r*.9);}for(let i=1;i<5;i++){h2.moveTo(x-7,y+30+i*r*.13);h2.lineTo(x+7,y+30+i*r*.13);}h2.stroke();}
    if(!m[2]){const f=cam.fov*Math.PI/360,d=Math.hypot(k.x-cam.position.x,k.y-cam.position.y,k.z-cam.position.z),R=Math.max(7,Math.min(H*.3,c.disp*k.d/d/Math.tan(f)*H/2));
      for(const[s,lw]of[[DARK,4.5],[k.u?RED:'#fff',2]]){h2.strokeStyle=s;h2.lineWidth=lw;h2.setLineDash([R*.785,R*.785]);h2.lineDashOffset=R*.39;h2.beginPath();h2.arc(m[0],m[1],R,0,6.2832);h2.stroke();}h2.setLineDash([]);
      if(!ready){h2.lineWidth=3;h2.strokeStyle='#ffb43c';h2.beginPath();h2.arc(m[0],m[1],R+6,-1.571,-1.571+6.283*(1-clamp(g.reload/g.reloadMax)));h2.stroke();}
      // Something solid stands between the gun and what you are looking at
      if(c.off<.03&&k.hit&&!k.u&&k.d<c.ar-9&&hot){h2.strokeStyle=RED;h2.lineWidth=3;h2.beginPath();h2.moveTo(m[0]-6,m[1]-6);h2.lineTo(m[0]+6,m[1]+6);h2.moveTo(m[0]+6,m[1]-6);h2.lineTo(m[0]-6,m[1]+6);h2.stroke();}}
    for(const[s,lw]of[[DARK,4.5],[col,2]]){h2.strokeStyle=s;h2.lineWidth=lw;h2.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1]]){h2.moveTo(x+a*7,y+b*7);h2.lineTo(x+a*17,y+b*17);}h2.stroke();}h2.fillStyle=col;h2.beginPath();h2.arc(x,y,2,0,7);h2.fill();
    h2.textAlign='left';if(!c.lock)label(Math.round(c.ar)+' m',x+24,y+30,14,'#fff',F);if(!ready)label(g.reload.toFixed(1)+' s',x+24,y+47,14,'#ffb43c',F);else if(thru!==null)label(['Too thick here','May bounce','Goes through'][thru],x+24,y+47,14,col,F);if(c.zoom)label('x'+[1,2.5,5][c.zoom],x+24,y-20,14,'#fff',F);h2.textAlign='center';
    if(g.hitT>0){h2.globalAlpha=Math.min(1,g.hitT*6);h2.strokeStyle=g.hitKill?RED:'#fff';h2.lineWidth=3;h2.beginPath();for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]]){h2.moveTo(x+a*10,y+b*10);h2.lineTo(x+a*19,y+b*19);}h2.stroke();h2.globalAlpha=1;}}
  // Enemy tags
  // Out of view, only the nearest five get a marker at the edge, so they never pile up.
  const left=[],right=[],y1=H-lift-24,off=q=>q[2]||q[0]<-4||q[0]>W+4,edge=new Set(g.marksFor().filter(u=>!u.pier&&off(pt(u.x,u.y+u.ht+1,u.z))).sort((a,b)=>(b===c.lock)-(a===c.lock)||Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,small?4:5));field(true);
  for(const u of g.marksFor()){const q=pt(u.x,u.y+u.ht+1,u.z),dist=Math.hypot(u.x-p.x,u.z-p.z),lock=u===c.lock;
    if(q[2]||q[0]<-4||q[0]>W+4){if(!edge.has(u))continue;const s=wrap(Math.atan2(u.z-p.z,u.x-p.x)-g.heading)<0?1:-1,list=s>0?left:right,y0=top+(s>0?mini[2]*2+34+(g.broken?24:0):small?(W<H?250:128):168),X=s>0?(eye?26:14):W-(eye?26:14);let Y=clamp(q[2]?H*.45:q[1],y0,y1);const full=()=>list.some(a=>Math.abs(a-Y)<22);for(let k=0;k<90&&full();k++)Y=Y+6>y1?y0:Y+6;if(full())continue;list.push(Y);h2.fillStyle=RED;h2.strokeStyle=DARK;h2.lineWidth=3;h2.beginPath();h2.moveTo(X-s*7,Y);h2.lineTo(X+s*5,Y-8);h2.lineTo(X+s*5,Y+8);h2.closePath();h2.stroke();h2.fill();h2.textAlign=s>0?'left':'right';label(Math.round(dist)+' m',X+s*11,Y+5,14,'#fff',F);h2.textAlign='center';continue;}
    const[x,y]=q;if(u.type!=='boss'&&!lock&&!u.pier){const s=5;h2.fillStyle=RED;h2.strokeStyle=DARK;h2.lineWidth=2.5;h2.beginPath();h2.moveTo(x-s,y-s-4);h2.lineTo(x+s,y-s-4);h2.lineTo(x,y-1);h2.closePath();h2.stroke();h2.fill();}
    if(u.pier&&!lock){if(dist<105&&!c.lock)label('Pier',x,y,14,'#fff',F);continue;}
    if(lock){const R=(u.hl||2)+.6,f=cam.position,d=Math.hypot(u.x-f.x,u.y-f.y,u.z-f.z),e=pt(u.x,u.y-.3,u.z),b=pt(u.x,u.y+u.ht+.5,u.z),h=Math.max(22,e[1]-b[1]),w=Math.max(h*Math.min(1.7,R*2/(u.ht+.8)),30),l=x-w/2,r=x+w/2,t=(e[1]+b[1])/2-h/2,o=t+h,k=Math.min(12,w*.25);for(const[col,lw]of[[DARK,5],[RED,2.5]]){h2.strokeStyle=col;h2.lineWidth=lw;h2.beginPath();for(const[X,Y,sx,sy]of[[l,t,1,1],[r,t,-1,1],[l,o,1,-1],[r,o,-1,-1]]){h2.moveTo(X+sx*k,Y);h2.lineTo(X,Y);h2.lineTo(X,Y+sy*k);}h2.stroke();}label((u.pier?'Bridge pier  ':'')+Math.round(dist)+' m',x,o+18,15,'#fff',F);}
    if(!u.pier&&u.type!=='boss'&&(u.hp<u.max||u.goal||lock||u===c.over)){const w=u.type==='drone'?20:42,Y=y-(lock?14:16);if(lock||u===c.over)label(u.name,x,Y-7,14,'#fff',F);h2.fillStyle=DARK;h2.fillRect(x-w/2-1,Y-1,w+2,6);h2.fillStyle=u.goal?RED:'#fff';h2.fillRect(x-w/2,Y,w*clamp(u.hp/u.max),4);}
    if(u.type==='boss')[['Cannon',u.cannon,u.cMax,-36],['Radio',u.rackHp,u.rMax,36]].forEach(([n,v,m,o])=>{if(v<=0)return;h2.fillStyle=DARK;h2.fillRect(x+o-29,y-15,58,6);h2.fillStyle=RED;h2.fillRect(x+o-28,y-14,56*v/m,4);label(n,x+o,y-20,14,'#fff',F);});}
  // On their way but not in sight yet: an open marker where the sound of engines comes from
  {const L=g.units.filter(u=>u.foe&&!u.dead&&!u.air&&u.inb!==undefined&&!u.seen).map(u=>[u,Math.hypot(u.x-p.x,u.z-p.z)]).filter(a=>a[1]<200).sort((a,b)=>a[1]-b[1]).slice(0,small?2:3);h2.globalAlpha=.6+.3*Math.sin(g.time*5);
    for(const[u,d]of L){const q=pt(u.x,u.y+u.ht+1.5,u.z);if(q[2]||q[0]<30||q[0]>W-30||q[1]<top+20||q[1]>H-lift-30)continue;for(const[s,w]of[[DARK,4.5],[RED,2]]){h2.strokeStyle=s;h2.lineWidth=w;h2.beginPath();h2.moveTo(q[0]-6,q[1]-9);h2.lineTo(q[0]+6,q[1]-9);h2.lineTo(q[0],q[1]-1);h2.closePath();h2.stroke();}label(Math.round(d)+' m',q[0],q[1]-15,13,'#fff',F);}h2.globalAlpha=1;}
  // Infantry: a small tick over enemies your side has seen, and a white cross over a man waiting for the medics
  for(const m of g.men||[]){const d=Math.hypot(m.x-p.x,m.z-p.z),hurt=!m.foe&&m.st==='down';if(m.dead||!(m.foe?m.seen&&d<95:hurt&&d<70))continue;const q=pt(m.x,m.y+(hurt?1.1:2.1),m.z);if(q[2]||q[0]<0||q[0]>W)continue;if(hurt){h2.fillStyle=DARK;h2.fillRect(q[0]-7,q[1]-7,14,14);h2.fillStyle='#fff';h2.fillRect(q[0]-1.5,q[1]-5,3,10);h2.fillRect(q[0]-5,q[1]-1.5,10,3);}
    else{h2.fillStyle=RED;h2.strokeStyle=DARK;h2.lineWidth=2;h2.beginPath();h2.moveTo(q[0]-3.5,q[1]-5);h2.lineTo(q[0]+3.5,q[1]-5);h2.lineTo(q[0],q[1]);h2.closePath();h2.stroke();h2.fill();}}
  for(const m of g.men||[])if(m.medic===1&&m.st==='care'&&!m.dead&&Math.hypot(m.x-p.x,m.z-p.z)<75){const q=pt(m.x,m.y+2.6,m.z);if(!q[2])label('Medic treating a rifleman',q[0],q[1],14,'#bff0c8',F);}
  for(const c of g.crates){const q=pt(c.x,c.y+7,c.z);if(!q[2])label('Supply',q[0],q[1],14,'#d8f0c0',F);}
  // Friendly tanks: a blue marker, a call sign and their armor
  for(const u of g.units){if(!u.ally||u.dead)continue;const q=pt(u.x,u.y+u.ht+1,u.z);if(q[2]||q[0]<-4||q[0]>W+4)continue;const[x,y]=q;h2.fillStyle=TEAL;h2.strokeStyle=DARK;h2.lineWidth=2.5;h2.beginPath();h2.moveTo(x-5,y-9);h2.lineTo(x+5,y-9);h2.lineTo(x,y-3);h2.closePath();h2.stroke();h2.fill();
    if(Math.hypot(u.x-p.x,u.z-p.z)<70)label(u.name,x,y-14,13,TEAL,F);if(u.hp<u.max){h2.fillStyle=DARK;h2.fillRect(x-17,y-31,34,5);h2.fillStyle=TEAL;h2.fillRect(x-16,y-30,32*clamp(u.hp/u.max),3);}}
  // Bombers overhead
  for(const r of g.raids||[])for(const q of r.planes){if(q.dead)continue;const s=pt(q.x,q.y+3.5,q.z);if(s[2]||s[0]<0||s[0]>W)continue;label(r.foe?'Bomber':'Allied bomber',s[0],s[1],13,r.foe?RED:TEAL,F);if(q.hp<q.max){h2.fillStyle=DARK;h2.fillRect(s[0]-17,s[1]+4,34,5);h2.fillStyle=r.foe?RED:TEAL;h2.fillRect(s[0]-16,s[1]+5,32*clamp(q.hp/q.max),3);}}
  // The next checkpoint: a small tag that fades when it nears the sight or an enemy, a thin ring once you are close,
  // and an arrow at the edge of the view when it is out of sight.
  const cp=g.cp;if(cp&&g.state==='play'&&!p.dead){const d=Math.round(Math.hypot(cp.x-p.x,cp.z-p.z));
    if(d<34){h2.strokeStyle=GREEN;h2.globalAlpha=.5;h2.lineWidth=1.5;h2.setLineDash([7,7]);if(loop(cp.x,cp.y,cp.z,9))h2.stroke();h2.setLineDash([]);h2.globalAlpha=1;}
    const q=pt(cp.x,cp.y+8.5,cp.z),[sx,sy]=c.gun?(z=>pt(z[0]+z[3]*300,z[1]+z[4]*300,z[2]+z[5]*300))(g.sight()):[W/2,H/2];
    if(!q[2]&&q[0]>40&&q[0]<W-40&&q[1]>top+20&&q[1]<H-lift-20){let near=Math.hypot(q[0]-sx,q[1]-sy);for(const u of g.units)if(u.foe&&!u.dead){const e=pt(u.x,u.y+u.ht,u.z);if(!e[2])near=Math.min(near,Math.hypot(q[0]-e[0],q[1]-e[1])*1.3);}
      h2.globalAlpha=clamp((near-30)/90,.18,.85);h2.fillStyle=GREEN;h2.strokeStyle=DARK;h2.lineWidth=2.5;h2.beginPath();h2.moveTo(q[0],q[1]-6);h2.lineTo(q[0]+5,q[1]);h2.lineTo(q[0],q[1]+6);h2.lineTo(q[0]-5,q[1]);h2.closePath();h2.stroke();h2.fill();label(cp.name+', '+d+' m',q[0],q[1]-11,13,GREEN,F);h2.globalAlpha=1;}
    else{const dx=cp.x-p.x,dz=cp.z-p.z,co=Math.cos(g.heading),si=Math.sin(g.heading),f=dx*co+dz*si,r=dz*co-dx*si,l=Math.hypot(f,r)||1,X=W/2+r/l*W*.36,Y=clamp((top+H-lift)/2-f/l*(H-top-lift)*.38,top+40,H-lift-40);
      h2.globalAlpha=.8;h2.save();h2.translate(X,Y);h2.rotate(Math.atan2(-f,r)+Math.PI/2);h2.fillStyle=GREEN;h2.strokeStyle=DARK;h2.lineWidth=2.5;h2.beginPath();h2.moveTo(0,-11);h2.lineTo(8,5);h2.lineTo(0,1);h2.lineTo(-8,5);h2.closePath();h2.stroke();h2.fill();h2.restore();label(cp.name+', '+d+' m',X,Y+21,13,GREEN,F);h2.globalAlpha=1;}}
  // Checkpoints behind you carry a tick
  for(const c of g.cps||[])if(c.done&&Math.hypot(c.x-p.x,c.z-p.z)<110){const q=pt(c.x,c.y+8.5,c.z);if(q[2])continue;h2.globalAlpha=.7;tick(q[0],q[1],7);h2.globalAlpha=1;}
  // Streaks, repairs and pay float up from where they happened, but step aside for the sight.
  {const z=c.gun?g.sight():null,s=z?pt(z[0]+z[3]*300,z[1]+z[4]*300,z[2]+z[5]*300):[W/2,H/2];const used=[];for(const f of g.floats.slice().reverse()){const q=pt(f.x,f.y+f.l*2.4,f.z);if(q[2])continue;let Y=q[1];if(Math.abs(q[0]-s[0])<50+String(f.t).length*4.5*f.s&&Math.abs(Y-s[1]-4)<62)Y=s[1]-70;for(let k=0;k<8&&used.some(a=>Math.abs(a[0]-q[0])<80&&Math.abs(a[1]-Y)<21);k++)Y-=11;used.push([q[0],Y]);h2.globalAlpha=clamp((1.5-f.l)*2);label(String(f.t),q[0],Y,16*f.s,f.c,F);h2.globalAlpha=1;}}
  field(false);
  if(g.state==='play'&&!(busy&&small)&&mini[2]>9)miniTank(h2,p,...mini,p.h-g.heading,p.gy-g.heading,g.time);
  // Radar: up is where you are looking. The first-battle tip sits in its place on a phone.
  if(busy&&small)return;
  const R=small?41:58,X=W-R-(eye?(small?20:46):12),Y=top+R+(small?16:20)+(eye?(small?14:26):0),S=R/105;h2.fillStyle='rgba(24,21,17,.62)';h2.beginPath();h2.arc(X,Y,R,0,7);h2.fill();h2.strokeStyle='rgba(239,236,226,.85)';h2.lineWidth=2;h2.stroke();h2.lineWidth=1;h2.strokeStyle='rgba(239,236,226,.28)';h2.beginPath();h2.arc(X,Y,R*.5,0,7);h2.stroke();
  h2.fillStyle='rgba(239,236,226,.16)';h2.beginPath();h2.moveTo(X,Y);h2.arc(X,Y,R,-1.571-.42,-1.571+.42);h2.fill();const co=Math.cos(g.heading),si=Math.sin(g.heading),to=(x,z)=>{const dx=x-p.x,dz=z-p.z;let a=(dz*co-dx*si)*S,b=-(dx*co+dz*si)*S;const l=Math.hypot(a,b),m=R-5;if(l>m){a*=m/l;b*=m/l;}return[X+a,Y+b];};
  h2.fillStyle='rgba(239,236,226,.4)';for(const s of g.world.list){if(s.health<.25)continue;const x=s.x+s.nx/2,z=s.z+s.nz/2;if(Math.hypot(x-p.x,z-p.z)>98)continue;const[a,b]=to(x,z);h2.fillRect(a-2,b-2,4,4);}
  for(const q of g.crates){const[a,b]=to(q.x,q.z);h2.fillStyle='#b9e08a';h2.fillRect(a-2.5,b-2.5,5,5);}
  for(const m of g.men||[])if(!m.dead&&(!m.foe||m.seen)&&Math.hypot(m.x-p.x,m.z-p.z)<98){const[a,b]=to(m.x,m.z);h2.fillStyle=m.foe?RED:TEAL;h2.beginPath();h2.arc(a,b,1.7,0,7);h2.fill();}
  for(const u of g.units)if(u.ally&&!u.dead){const[a,b]=to(u.x,u.z);h2.fillStyle=TEAL;h2.beginPath();h2.arc(a,b,3.2,0,7);h2.fill();}
  for(const r of g.raids||[])for(const q of r.planes)if(!q.dead){const[a,b]=to(q.x,q.z);h2.fillStyle=r.foe?RED:TEAL;h2.fillRect(a-3,b-1,6,2);h2.fillRect(a-1,b-3,2,6);}
  for(const c of g.cps||[])if(c.done&&Math.hypot(c.x-p.x,c.z-p.z)<100){const[a,b]=to(c.x,c.z);tick(a,b,4);}
  if(g.cp){const[a,b]=to(g.cp.x,g.cp.z);h2.fillStyle=GREEN;h2.strokeStyle=DARK;h2.lineWidth=2;h2.beginPath();h2.moveTo(a,b-6);h2.lineTo(a+6,b);h2.lineTo(a,b+6);h2.lineTo(a-6,b);h2.closePath();h2.stroke();h2.fill();}
  // Engines you can hear but not see yet: an open ring that pulses, held at the edge while they are still beyond it
  for(const u of g.units)if(u.foe&&!u.dead&&u.inb!==undefined&&!u.seen){const[a,b]=to(u.x,u.z);h2.globalAlpha=.65+.35*Math.sin(g.time*6);h2.strokeStyle=RED;h2.lineWidth=2;h2.beginPath();h2.arc(a,b,3.4,0,7);h2.stroke();h2.globalAlpha=1;}
  for(const u of g.marksFor()){const[a,b]=to(u.x,u.z);h2.fillStyle=u.pier?'#fff':RED;h2.beginPath();h2.arc(a,b,u.type==='boss'?6:u.goal||u.pier?4:3,0,7);h2.fill();if(u===c.lock){h2.strokeStyle='#fff';h2.lineWidth=1.5;h2.beginPath();h2.arc(a,b,6,0,7);h2.stroke();}}
  // Speed and cruise setting under the radar
  const v=(p.vx*Math.cos(p.h)+p.vz*Math.sin(p.h))*3.6;label(Math.abs(Math.round(v))+' km/h'+(v<-1?' R':c.cruise>0?' · C'+c.cruise:''),X,Y+R+17,14,'#fff',F);
  h2.strokeStyle='#fff';h2.lineWidth=2;h2.beginPath();h2.moveTo(X,Y);h2.lineTo(X+Math.sin(p.gy-g.heading)*R*.42,Y-Math.cos(p.gy-g.heading)*R*.42);h2.stroke();
  h2.save();h2.translate(X,Y);h2.rotate(p.h-g.heading);h2.fillStyle='#fff';h2.beginPath();h2.moveTo(0,-6);h2.lineTo(4,5);h2.lineTo(-4,5);h2.fill();h2.restore();}

// The briefing: the way in as a dashed line on the ground, numbered checkpoints, known guns and the objective.
export function planView({g,h2,W,H,pt,label,ter}){const T=g.tour;if(!T)return;const s=T.S[T.i],p=g.player,map=s.kind==='map',k=map?1:.75,pts=[p,...g.cps];h2.lineJoin=h2.lineCap='round';h2.textAlign='center';
  const line=[];for(let i=1;i<pts.length;i++)for(let j=0;j<=16;j++){const u=j/16,x=pts[i-1].x+(pts[i].x-pts[i-1].x)*u,z=pts[i-1].z+(pts[i].z-pts[i-1].z)*u;line.push(pt(x,Math.max(ter.at(x,z),g.map.water?.y??-99)+.8,z));}
  for(const[c,w]of[[DARK,6],[GREEN,2.5]]){h2.strokeStyle=c;h2.lineWidth=w;h2.setLineDash([12,10]);h2.lineDashOffset=-performance.now()*.02;h2.beginPath();let pen=false;for(const q of line){if(q[2]){pen=false;continue;}pen?h2.lineTo(q[0],q[1]):h2.moveTo(q[0],q[1]);pen=true;}h2.globalAlpha=k;h2.stroke();}h2.setLineDash([]);h2.globalAlpha=1;
  const used=[],tag=(o,h,t,c,n)=>{const q=pt(o.x,(o.y??ter.at(o.x,o.z))+h,o.z);if(q[2]||q[0]<0||q[0]>W||q[1]<20||q[1]>H-20)return;h2.fillStyle=c;h2.strokeStyle=DARK;h2.lineWidth=3;h2.beginPath();h2.arc(q[0],q[1],n?12:7,0,7);h2.stroke();h2.fill();if(n){h2.font='700 15px '+F;h2.fillStyle='#14201a';h2.fillText(n,q[0],q[1]+5);}
    if(!t)return;let y=q[1]-18;const w=t.length*7;for(let i=0;i<6&&used.some(b=>Math.abs(b[0]-q[0])<(b[2]+w)/2&&Math.abs(b[1]-y)<17);i++)y=i%2?q[1]-18-i*9:q[1]+30+i*9;used.push([q[0],y,w]);label(t,Math.max(w/2+8,Math.min(W-w/2-8,q[0])),y,16,c,F);};
  tag(p,4,'You',TEAL);g.cps.forEach((c,i)=>tag(c,5,map||s.cp===i||s.kind==='far'?c.name:'',GREEN,i+1));for(const u of g.units)if(u.foe&&!u.wait)tag(u,u.ht+1,map?u.type==='launcher'?'Rockets':'Gun':'',RED);
  if(s.mark){const G=g.goalAt,q=pt(G.x,ter.at(G.x,G.z)+14,G.z);if(!q[2]){h2.strokeStyle='#ffd34a';h2.lineWidth=3;const r=16+Math.sin(performance.now()*.005)*3;h2.beginPath();h2.arc(q[0],q[1],r,0,7);h2.stroke();h2.beginPath();h2.arc(q[0],q[1],4,0,7);h2.fillStyle='#ffd34a';h2.fill();}}}
