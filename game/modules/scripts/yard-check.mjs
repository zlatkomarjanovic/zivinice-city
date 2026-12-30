// Fences, gates, poles, signs and yard things of the whole town against streets, footways,
// houses, drives, doors and each other. Without a browser:
//   node yard-check.mjs                  counts of every fault, the first places of each
//   node yard-check.mjs --only=in-house  all places of one kind
// The limits are ours.
import {pathToFileURL} from 'node:url'
import {full} from './geo-state.mjs'
import {kerbs} from './road-surface.js'
const {hypot,floor,ceil,min,max,abs,PI,atan2}=Math
export const FAULTS={
 'in-street':'fence, gate or thing on the asphalt or less than 0.15 m behind its edge',
 'on-footway':'fence or thing on a paved footway',
 'in-house':'fence through a house, or thing inside one',
 'closes-drive':'fence across the drive or the walk of a house',
 'closes-door':'fence or thing in the first metre before a door',
 'fences-cross':'two fences cross',
 'fences-double':'two fences side by side, less than 0.7 m apart over more than 1 m',
 'askew':'front fence more than 6 degrees out of line with its street',
 'floating':'foot more than 0.12 m above the ground at one end',
 'alone':'piece of fence under 4 m that touches neither a house nor another fence',
 'things-meet':'two things of a yard inside each other',
 'on-drive':'thing on the drive or the walk of a house'}
const RADIUS={yard_shed:1.25,yard_pergola:1.4,yard_table_set:.8,yard_clothesline:.5,yard_firewood:.35,yard_barrel:.3,yard_pot:.2,yard_bin:.3}
export const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[u,v]=p[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
const wall=(p,x,z)=>{let d=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[u,v]=p[i],dx=u-a,dz=v-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));d=min(d,hypot(a+dx*t-x,b+dz*t-z))}return d}
export function grid(C=16){
 const m=new Map(),k=(i,j)=>i*8192+j
 return {add(o,x0,z0,x1,z1){for(let i=floor(x0/C);i<=floor(x1/C);i++)for(let j=floor(z0/C);j<=floor(z1/C);j++){const q=k(i,j);if(!m.has(q))m.set(q,[]);m.get(q).push(o)}},
  at:(x,z)=>m.get(k(floor(x/C),floor(z/C)))||[],
  box(x0,z0,x1,z1){const s=new Set();for(let i=floor(x0/C);i<=floor(x1/C);i++)for(let j=floor(z0/C);j<=floor(z1/C);j++)for(const o of m.get(k(i,j))||[])s.add(o);return s}}
}
// lines: {a:[x,z],b:[x,z],ya,yb,gate,front,house}   things: {x,z,name,r,house}
export function yardAudit({D,walks,housing,ground,kerb=kerbs.get(D.roads)},lines,things){
 const rows=[],add=(kind,x,z,what='')=>rows.push({kind,x:+x.toFixed(1),z:+z.toFixed(1),what})
 const houses=grid(),open=new Set(D.openSites)
 D.blocks.forEach(([p,id])=>{if(open.has(id)||p.length<3)return;const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);houses.add({p,id},min(...xs)-1,min(...zs)-1,max(...xs)+1,max(...zs)+1)})
 const housed=(x,z,d=.12)=>houses.at(x,z).find(h=>inPoly(h.p,x,z)&&wall(h.p,x,z)>d)
 const nearHouse=(x,z,d)=>houses.at(x,z).some(h=>wall(h.p,x,z)<d||inPoly(h.p,x,z))
 // Ways to the houses: from the wall to the street.
 const ways=grid(),doors=grid()
 const way=(x,z,X,Z,w,car)=>ways.add({x,z,X,Z,w,car},min(x,X)-w,min(z,Z)-w,max(x,X)+w,max(z,Z)+w)
 for(const [,x,z,a,step,rx,rz,w,,,f] of housing.links){const ex=x+Math.cos(a)*step,ez=z+Math.sin(a)*step;way(x,z,ex,ez,w,f&4);way(ex,ez,rx,rz,w,f&4);doors.add([x+Math.cos(a)*.5,z+Math.sin(a)*.5],x-2,z-2,x+2,z+2)}
 for(const [,x,z,a] of housing.doors)doors.add([x+Math.cos(a)*.5,z+Math.sin(a)*.5],x-2,z-2,x+2,z+2)
 const cross=(a,b,c,d)=>{const u=b[0]-a[0],v=b[1]-a[1],s=d[0]-c[0],t=d[1]-c[1],k=u*t-v*s;if(abs(k)<1e-9)return null;const p=((c[0]-a[0])*t-(c[1]-a[1])*s)/k,q=((c[0]-a[0])*v-(c[1]-a[1])*u)/k;return p>=0&&p<=1&&q>=0&&q<=1?[p,q]:null}
 const all=grid()
 for(const l of lines){l.len=hypot(l.b[0]-l.a[0],l.b[1]-l.a[1]);all.add(l,min(l.a[0],l.b[0])-.7,min(l.a[1],l.b[1])-.7,max(l.a[0],l.b[0])+.7,max(l.a[1],l.b[1])+.7)}
 const toLine=(l,x,z)=>{const dx=l.b[0]-l.a[0],dz=l.b[1]-l.a[1],t=max(0,min(1,((x-l.a[0])*dx+(z-l.a[1])*dz)/(dx*dx+dz*dz||1)));return hypot(l.a[0]+dx*t-x,l.a[1]+dz*t-z)}
 for(const l of lines){
  const {a,b,len}=l,n=max(2,ceil(len/.5)),at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],what=(l.kind||'fence')+' '+(l.house??'')
  let s=0,f=0,h=0;for(let i=0;i<=n;i++){const [x,z]=at(i/n);if(!s&&kerb.gap(x,z)<.15){s=1;add('in-street',x,z,what)}if(!l.gate&&!f&&walks?.paved(x,z)&&walks.height(x,z)>.05){f=1;add('on-footway',x,z,what)}if(!h&&housed(x,z)){h=1;add('in-house',x,z,what)}}
  if(!l.gate){
   for(const w of ways.box(min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]))){
    const dx=w.X-w.x,dz=w.Z-w.z,L=hypot(dx,dz);if(L<.05)continue
    // the middle 70 percent of the way has to be free
    let hit=false;for(const o of [-.35,0,.35]){const c=cross(a,b,[w.x-dz/L*o*w.w,w.z+dx/L*o*w.w],[w.X-dz/L*o*w.w,w.Z+dx/L*o*w.w]);if(c){hit=at(c[0]);break}}
    if(hit){add('closes-drive',...hit,what);break}
   }
   for(const [x,z] of doors.at(...at(.5)))if(toLine(l,x,z)<.45){add('closes-door',x,z,what);break}
  }
  let joined=false
  for(const o of all.box(min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]))){
   if(o===l)continue
   if(toLine(o,...a)<.4||toLine(o,...b)<.4||toLine(l,...o.a)<.4||toLine(l,...o.b)<.4)joined=true
   if(lines.indexOf&&o.no<l.no)continue
   const c=cross(a,b,o.a,o.b);if(c&&min(c[0],1-c[0])*len>.3&&min(c[1],1-c[1])*o.len>.3){add('fences-cross',...at(c[0]),what+' / '+(o.kind||'')+' '+o.house);continue}
   const par=abs((b[0]-a[0])*(o.b[0]-o.a[0])+(b[1]-a[1])*(o.b[1]-o.a[1]))/(len*o.len||1)
   if(par>.94){let m=0;for(let i=0;i<=n;i++)if(toLine(o,...at(i/n))<.7)m++;if(m/(n+1)*len>1)add('fences-double',...at(.5),what+' / '+(o.kind||'')+' '+o.house)}
  }
  if(len<4&&!l.gate&&!joined&&!nearHouse(...a,.9)&&!nearHouse(...b,.9))add('alone',...at(.5),what)
  if(l.front){const e=kerb.gap(a[0],a[1])-kerb.gap(b[0],b[1]);if(kerb.gap(...a)<6&&kerb.gap(...b)<6&&abs(e)>len*.105+.05)add('askew',...at(.5),what)}
  if(l.ya!==undefined&&(l.ya-ground(...a)>.12||l.yb-ground(...b)>.12))add('floating',...a,what)
 }
 const spots=grid()
 things.forEach((t,n)=>{t.no=n;t.r??=RADIUS[t.name]??.3;spots.add(t,t.x-3,t.z-3,t.x+3,t.z+3)})
 for(const t of things){
  const {x,z,r}=t,what=t.name+' '+(t.house??'')
  if(kerb.gap(x,z)<r*.8)add('in-street',x,z,what)
  else if(walks?.paved(x,z)&&walks.height(x,z)>.05)add('on-footway',x,z,what)
  if(housed(x,z,.05))add('in-house',x,z,what)
  for(const w of ways.at(x,z)){const dx=w.X-w.x,dz=w.Z-w.z,L2=dx*dx+dz*dz||1,k=max(0,min(1,((x-w.x)*dx+(z-w.z)*dz)/L2));if(!t.onWay&&hypot(w.x+dx*k-x,w.z+dz*k-z)<w.w*.4+r*.5){add('on-drive',x,z,what);break}}
  for(const o of spots.at(x,z))if(o.no<t.no&&hypot(o.x-x,o.z-z)<(o.r+r)*.72&&!(t.pair||o.pair)){add('things-meet',x,z,what+' / '+o.name);break}
  for(const l of all.at(x,z))if(!l.gate&&toLine(l,x,z)<r*.6){add('things-meet',x,z,what+' / fence');break}
 }
 return rows
}
// What the modules really build, read back from their instances.
export async function yardState(s){
 const {homeHooks}=await import('./homes-hooks.js'),lines=[],things=[],dress=homeHooks.dress
 // The plan knows which panel stands at the street and whose it is.
 const mark=p=>Math.round(p[0]*20)+','+Math.round(p[1]*20),marks=new Map(),plan=s.D.yardPlan
 for(const i of plan?.sites||[])for(const l of plan.yard(i).lines)marks.set(mark(l.a),l)
 for(const c of dress.bake())for(const [name,q] of c.inst){
  if(!/^(fence|gate|yard)_/.test(name))continue
  for(let i=0;i<q.p.length/2;i++){
   const m=q.m.slice(i*16,i*16+16),x=m[12],y=m[13],z=m[14]
   const swing=/^gate_swing/.test(name),L=/hedge/.test(name)?0:/^gate_wicket/.test(name)?1:swing?3.6:/^gate_sliding/.test(name)?4:/^fence/.test(name)?2.5:0,s=swing?-1.8:0
   if(L){const e=k=>[x+m[0]*k,z+m[2]*k],a=e(s),p=marks.get(mark(a));lines.push({kind:name,a,b:e(s+L),ya:y+m[1]*s,yb:y+m[1]*(s+L),gate:/^gate/.test(name),front:!!p?.front,house:p?.house??''})}
   else if(/^yard/.test(name))things.push({x,z,name,pair:/pergola|table_set|vine|_bed_/.test(name)})
  }
 }
 if(dress.gardens)for(const t of dress.gardens.bake()){for(const l of t.mesh.userData.lines||[])lines.push(l);for(const l of t.mesh.userData.things||[])things.push(l)}
 for(const [a,b,house] of globalThis.__oldRails||[])lines.push({kind:'garden',a:[a[0],a[2]],b:[b[0],b[2]],house})
 lines.forEach((l,i)=>{l.no=i})
 return {lines,things}
}
export const tally=rows=>Object.fromEntries(Object.keys(FAULTS).map(k=>[k,rows.filter(r=>r.kind===k).length]))
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const s=await full(),{lines,things}=await yardState(s)
 const rows=yardAudit({D:s.D,walks:s.walks,housing:s.housingData,ground:s.land},lines,things),only=process.argv.find(a=>a.startsWith('--only='))?.slice(7)
 console.log(lines.length+' pieces of fence and gate, '+things.length+' things')
 for(const [k,n] of Object.entries(tally(rows))){if(only&&only!==k)continue;console.log(k.padEnd(15)+String(n).padStart(6)+'  '+FAULTS[k]);const l=rows.filter(r=>r.kind===k);for(let i=0;i<(only?l.length:3)&&i<l.length;i++){const r=l[only?i:floor(i*l.length/3)];console.log('      '+r.x+', '+r.z+'  '+r.what)}}
}
