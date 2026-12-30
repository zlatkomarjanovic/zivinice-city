// Every kind of building opens into rooms of its own, with material rows that exist.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mesher} from './engine/tile-cut.js'
import {uses,furniture,room,frame,finish,seeded,text} from './rooms.js'
import {lists,plans,SIZE} from './room-sets.js'
import {KINDS} from './room-kinds.js'
import {site,survey,ruin} from './collapse.js'
const rows=new Set(JSON.parse(readFileSync(new URL('../Assets/Cooked/city/mat/materials.json',import.meta.url))).rows.map(r=>r.name))
const known=m=>{for(const t of m.tri){assert(rows.has(t.mid),'no material '+t.mid);assert(t.p.flat().every(Number.isFinite))}}
const F=frame({x:0,y:0,z:0,nx:0,nz:1})
for(const n of Object.keys(furniture)){const m=mesher();furniture[n](m,F,seeded(n));assert(m.count>10,n);known(m)
 let a=0,d=0,front=0;for(const t of m.tri)for(const p of t.p){a=Math.max(a,Math.abs(p[0]));d=Math.min(d,p[2]);front=Math.max(front,p[2])}
 if(SIZE[n]&&n!=='plant'){assert(a<=SIZE[n][0]+.12,n+' width '+a);assert(-d<=SIZE[n][1]+.16,n+' depth '+d)}
 console.log(n.padEnd(12),m.count)}
const m=mesher();text(m,F,'ČĆŠŽĐ dom zdravlja 0-24',0,0,0,.1);assert(m.count>80);known(m)
for(const k of KINDS){assert(uses[k],k);for(const f of uses[k])for(const u of f)assert(finish(u,seeded('x')).floor,u)}
for(const [k,p] of Object.entries(plans)){
 const q=[[0,0],[13,0],[13,10],[0,10]],s=site([q],6,.1,0,1),h={...survey(s,[],0),eaves:6.4,top:8,storeys:2,storey:3.2}
 const t=performance.now(),r=ruin(s,h,24,3,seeded(k),{use:k});known(r.mesh);console.log(k.padEnd(12),r.mesh.count,(performance.now()-t).toFixed(1)+' ms');assert(r.inner?.rooms>=2,k);assert(r.mesh.count<90000,k)
}
console.log('rooms of every kind ok')
// The kind named by app.js right before ruin() decides, without a change in impacts.js.
{
 const {uses,broken}=await import('./rooms.js'),{plans}=await import('./room-sets.js'),plain=uses.house
 for(const k of ['school','health','bank'])if(plans[k]){broken.kind=k;for(const n of ['house','block','office','shop'])assert.equal(uses[n],plans[k],k+' '+n)}
 broken.kind='home';assert.notEqual(uses.block,plans.home);broken.kind=null;assert.equal(uses.house,plain)
 console.log('kind named before the wall breaks ok')
}
