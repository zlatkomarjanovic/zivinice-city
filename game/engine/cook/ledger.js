// What one module call changes in the plain data of the town (D). Used by the bake in the page
// (bake.mjs, export.js), by the check bake.mjs --ledger and by the game (sign-plan.js), so all
// of them write and hash a row in the same way. See PLAN-START.md, section 1.
const shape=v=>v.isObject3D||v.isMaterial||v.isTexture||v.isBufferGeometry
// JSON.stringify asks an object for toJSON before the function below sees it, and a mesh then
// writes its whole geometry. So the owner of a list or an object swaps such values first.
const bare=v=>typeof v==='function'?'#function':v&&typeof v==='object'&&shape(v)?'#object':v
const heavy=v=>v&&typeof v==='object'&&typeof v.toJSON==='function'
let left=Infinity
function plain(k,v){
 if(typeof v==='function')return '#function'
 if(!v||typeof v!=='object')return v
 if(left--<=0)throw RangeError('large')
 if(shape(v))return '#object'
 if(v instanceof Map)return {map:Array.from(v,([a,b])=>[bare(a),bare(b)])}
 if(v instanceof Set)return {set:Array.from(v,bare)}
 if(ArrayBuffer.isView(v))return Array.from(v)
 if(Array.isArray(v))return v.some(heavy)?v.map(bare):v
 for(const q in v)if(heavy(v[q])){const o={};for(const p in v)o[p]=bare(v[p]);return o}
 return v
}
// One value as text. limit: more objects than that inside it give '"#large"', for things that
// may hold half the town.
export function text(v,limit=Infinity){
 left=limit
 try{return JSON.stringify(bare(v),plain)??'null'}catch(e){return e instanceof RangeError?'"#large"':'"#opaque"'}
}
export const hash=(t,h=0x811c9dc5)=>{for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),0x01000193);return h>>>0}
// The state of D: every list row by row, everything else as one text.
export const shot=D=>new Map(Object.keys(D).map(k=>{const v=D[k];return [k,Array.isArray(v)?v.map(q=>text(q)):v instanceof Set?Array.from(v,q=>text(q)):text(v)]}))
// The new list from the old one and a difference.
export function apply(a,d){
 if(d.full)return d.full.slice()
 let r=a.slice();for(const [i,t] of d.put)r[i]=t
 if(d.drop.length){const g=new Set(d.drop);r=r.filter((_,i)=>!g.has(i))}
 if(!d.add.length)return r
 // Rows of add come in rising order: one walk, no splice for every row.
 const out=[];let n=0;for(const [i,t] of d.add){while(out.length<i&&n<r.length)out.push(r[n++]);out.push(t)}
 while(n<r.length)out.push(r[n++])
 return out
}
// put: row i has a new text. drop: row i of the old list is gone. add: row i of the new list is new.
export function rows(a,b){
 const d={n:[a.length,b.length],put:[],drop:[],add:[]}
 let off=0;if(b.length>=a.length)for(let i=0;i<a.length;i++)if(a[i]!==b[i])off++
 if(b.length>=a.length&&off<=8+a.length*.1){
  a.forEach((t,i)=>{if(t!==b[i])d.put.push([i,b[i]])});for(let i=a.length;i<b.length;i++)d.add.push([i,b[i]])
 }else{
  const later=new Map();for(const t of b)later.set(t,(later.get(t)||0)+1)
  const used=t=>later.set(t,later.get(t)-1)
  let i=0,j=0
  while(i<a.length||j<b.length){
   if(i<a.length&&j<b.length&&a[i]===b[j]){used(b[j]);i++;j++}
   else if(i<a.length&&!(later.get(a[i])>0))d.drop.push(i++)
   else if(j<b.length){used(b[j]);d.add.push([j,b[j]]);j++}
   else d.drop.push(i++)
  }
 }
 const c=apply(a,d);return c.length===b.length&&c.every((t,i)=>t===b[i])?d:{n:d.n,full:b,put:[],drop:[],add:[]}
}
// {key:{hash,rows}} or {key:{hash,value}} of everything that differs between two shots.
export function changes(a,b){
 const out={}
 for(const k of new Set([...a.keys(),...b.keys()])){
  const x=a.get(k),y=b.get(k),list=Array.isArray(y)&&(x===undefined||Array.isArray(x))
  if(!list){if(x!==y)out[k]={hash:hash(String(Array.isArray(y)?y.join():y)),value:y===undefined?null:y};continue}
  const d=rows(x||[],y);if(!d.full&&!d.put.length&&!d.drop.length&&!d.add.length&&x)continue
  out[k]={hash:hash([...d.drop.map(i=>'-'+x[i]),...d.put.map(q=>'='+q[1]),...d.add.map(q=>'+'+q[1]),...(d.full||[])].join('\n')),rows:d}
 }
 return out
}
// Only the numbers: for what lies between two calls. Its rows are not kept, the private
// parcels are among them.
export const marks=c=>Object.fromEntries(Object.entries(c).map(([k,v])=>[k,v.hash]))

// ---- what the ground answers ---------------------------------------------------------------------
// The same questions in two towns, the one of the cook and the one of the game: how high is the
// floor here, is it paved, can one stand. null and 0 are different answers (resolveFloorStep).
// L: the names app.js hands out (bakeLocals). made: {call:what the module returned}.
const FLOOR=['height','paved','walkable','headroom']
export function spots(L,made,box=[-1100,600,-1400,500]){
 const out=[],seen=new Set(),add=(x,z)=>{x=Math.round(x*100)/100;z=Math.round(z*100)/100;const k=x+','+z;if(Number.isFinite(x+z)&&!seen.has(k)){seen.add(k);out.push([x,z])}}
 const some=(list,n)=>{const s=Math.max(1,list.length/n),r=[];for(let i=0;i<list.length;i+=s)r.push(list[Math.floor(i)]);return r}
 const inside=([x,z])=>x>box[0]&&x<box[1]&&z>box[2]&&z<box[3]
 for(const p of L.D.places||[])for(const [a,b] of [[0,0],[3,0],[-3,0],[0,3],[0,-3]])add(p[1]+a,p[2]+b)
 // Along the walls: one point before the wall and one behind it.
 const walls=[];for(const [p] of L.D.blocks||[])for(let i=1;i<p.length;i++)if(inside(p[i]))walls.push([p[i-1],p[i]])
 for(const [a,b] of some(walls,350)){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(b[1]-a[1])/l,v=(a[0]-b[0])/l;for(const s of [-1.1,1.1])add((a[0]+b[0])/2+u*s,(a[1]+b[1])/2+v*s)}
 // On both sides of a kerb.
 const lanes=[];for(const r of L.D.roads||[])if(r[0]==='road'&&r[2]?.length>1)for(let i=1;i<r[2].length;i++)if(inside(r[2][i]))lanes.push([r[2][i-1],r[2][i],r[1]/2])
 for(const [a,b,w] of some(lanes,200)){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(b[1]-a[1])/l,v=(a[0]-b[0])/l;for(const s of [-w-.35,w-.35,w+.35])add((a[0]+b[0])/2+u*s,(a[1]+b[1])/2+v*s)}
 // A grid of 12 m finds the area of every module that has a floor of its own.
 for(const r of Object.values(made))for(const k of FLOOR)if(typeof r?.[k]==='function'){
  const hits=[]
  try{for(let x=box[0];x<box[1];x+=12)for(let z=box[2];z<box[3];z+=12){const v=r[k](x,z,0);if(v!==null&&v!==undefined&&v!==false&&v!==0)hits.push([x,z])}}catch{continue}
  for(const [x,z] of some(hits,30)){add(x,z);add(x+1.7,z+.6)}
 }
 return out
}
export function ask(points,L,made){
 const out={}
 const put=(name,f)=>{
  if(typeof f!=='function')return
  const said=points.map(([x,z])=>{try{const v=f(x,z,0);return v===undefined?'undefined':typeof v==='number'?String(Math.round(v*1e4)/1e4):text(v,50)}catch(e){return 'error'}})
  const n=new Map();for(const t of said)n.set(t,(n.get(t)||0)+1)
  // Most points lie outside of a module: its usual answer is written once.
  const rest=[...n].sort((a,b)=>b[1]-a[1])[0]?.[0],but={};said.forEach((t,i)=>{if(t!==rest)but[i]=t})
  out[name]={rest,but}
 }
 for(const k of ['floorStep','pavingHeight','bayHeight','haremHeight','blocked','walkable','ground'])put(k,L[k])
 put('land',L.terrainCity?.ground)
 for(const [name,r] of Object.entries(made))for(const k of FLOOR)put(name+'.'+k,r?.[k])
 return out
}

// ---- two towns side by side ------------------------------------------------------------------------
// was, now: {calls,floors} as in calls.json. Returns the differences in words, empty when both
// towns stand on the same data. allowed: [pattern,reason] for differences that are meant.
const SAME=['places','cars','lamps','poles','posts','positions','placements','list','view']
export function compare(was,now,allowed=[]){
 const bad=[],told=[],say=t=>{const why=allowed.find(([p])=>p.test(t));if(why)told.push(t+' (allowed: '+why[1]+')');else bad.push(t)}
 const old=new Map(was.calls.map(c=>[c.name,c])),fresh=new Map(now.calls.map(c=>[c.name,c]))
 for(const name of old.keys())if(!fresh.has(name))say(name+': this call is gone')
 const first=(a,b)=>{const p=[...(a?.put||[]),...(a?.add||[]),...(a?.full||[]).map((t,i)=>[i,t])],q=[...(b?.put||[]),...(b?.add||[]),...(b?.full||[]).map((t,i)=>[i,t])],i=p.findIndex((r,k)=>r[1]!==q[k]?.[1]),k=i<0?p.length:i
  return ` (rows ${a?.n||'none'} to ${b?.n||'none'}${p[k]||q[k]?', first '+String(p[k]?.[1]).slice(0,90)+' / '+String(q[k]?.[1]).slice(0,90):''})`}
 for(const [name,c] of fresh){
  const o=old.get(name);if(!o){say(name+': a new call');continue}
  for(const k of new Set([...Object.keys(o.D||{}),...Object.keys(c.D||{})]))if(o.D?.[k]?.hash!==c.D?.[k]?.hash)say(`${name}: D.${k} differs`+first(o.D?.[k]?.rows,c.D?.[k]?.rows))
  for(const k of new Set([...Object.keys(o.before||{}),...Object.keys(c.before||{})]))if(o.before?.[k]!==c.before?.[k])say(`before ${name}: D.${k} differs`)
  for(const k of SAME){const a=JSON.stringify(o.returns?.[k]),b=JSON.stringify(c.returns?.[k]);if(a!==b)say(`${name}: returns.${k} differs, ${String(a).length} against ${String(b).length} letters`)}
 }
 const p=was.floors?.points||[]
 if(was.floors)for(const k of new Set([...Object.keys(was.floors.said),...Object.keys(now.floors?.said||{})])){
  const a=was.floors.said[k],b=now.floors?.said?.[k];if(!a||!b){say(`${k}: asked in one town only`);continue}
  const wrong=[];p.forEach((q,i)=>{const u=a.but[i]??a.rest,v=b.but[i]??b.rest;if(u!==v)wrong.push(`${q} ${u} / ${v}`)})
  if(wrong.length)say(`${k}: ${wrong.length} of ${p.length} points answer otherwise, ${wrong.slice(0,3).join('; ')}`)
 }
 return {bad,told}
}
