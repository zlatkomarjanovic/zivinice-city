// The worker side of mason.js: keeps the triangles around the house a car drives at, and works out
// at the hit what the car did to it. Runs inside tile-worker.js.
//   {house,box,tiles:[{key,bytes,edits}],rows}  reads the files, keeps what touches the box
//   {forget}   {inspect,house,box}   {cut,house,cuts,first}   {cut,house,cuts,raise}
import {unpack} from './tile-worker.js'
import {near,wound,group,trianglesOf,notesOf,keyOf} from './wound.js'
import {lay,pack,meet,around} from './tile-cut.js'
import {survey,ruin,seeded,at,inhabited} from '../collapse.js'
import {broken} from '../rooms.js'
const houses=new Map();let rows=null
export const reachOf=c=>{const hull=c.vols.length?around(c.vols):c.box,b=c.box||hull,l=c.line?.box||b;return [0,1,2].map(k=>Math.min(hull[k],b[k],l[k])).concat([3,4,5].map(k=>Math.max(hull[k],b[k],l[k])))}
// ruin() of collapse.js with what the page measured: heights of the ground, free sides, kind of house.
export function raise(tiles,q){
 const s=q.site,tris=trianglesOf(tiles,q.box),house=survey(s,tris,q.y),{a0,d0,na,nd,h}=q.ground
 const ground=(X,Z)=>{const dx=X-s.x,dz=Z-s.z,a=Math.min(na-1.001,Math.max(0,dx*s.nz-dz*s.nx-a0)),d=Math.min(nd-1.001,Math.max(0,dx*s.nx+dz*s.nz-d0)),i=a|0,j=d|0,u=a-i,v=d-j,H=(p,o)=>h[o*na+p];return (H(i,j)*(1-u)+H(i+1,j)*u)*(1-v)+(H(i,j+1)*(1-u)+H(i+1,j+1)*u)*v}
 broken.kind=q.kind;broken.later=q.later?[]:null
 const r=ruin(s,house,q.v,q.level,seeded(q.seed),{shop:q.shop,use:q.guarded||s.area>900&&house.storeys<3&&!q.shop?'office':null,ground,rooms:!inhabited(tris,s,q.y),free:(X,Z)=>q.free[(X-s.x)*s.nz-(Z-s.z)*s.nx<0?0:1]})
 const later=(broken.later||[]).map(([n,v,F])=>[n,v,F.o,F.A,F.D]);broken.kind=broken.later=null
 const box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const t of r.mesh.tri)for(const p of t.p)for(let k=0;k<3;k++){if(p[k]<box[k])box[k]=p[k];if(p[k]>box[k+3])box[k+3]=p[k]}
 const line=q.level>1&&r.line?{box:r.line.box,poly:r.line.poly,y:r.line.y,wall:r.line.wall,roof:r.line.roof}:null
 const x=Math.floor((box[0]+box[3])/256),z=Math.floor((box[2]+box[5])/256),made=[]
 if(r.mesh.count)for(const t of tiles)if(t.i===x&&t.j===z){const o=lay(r.mesh,pack(t.base,t.step,t.stepY,r.mesh.count*3),n=>rows?.[n]);made.push([keyOf(t.level,t.i,t.j),{bytes:o.bytes.slice(),n:o.n}])}
 const {mesh,line:_,...plain}=r
 return {ruin:plain,later,cut:{id:q.id,vols:r.vols,box,line,made}}
}
export function records(tiles,cuts,first){
 first.reach=reachOf(first);const set=group(cuts,first),out=[]
 for(const t of tiles){const here=set.filter(c=>meet(c.reach,t.box,.5));if(here.includes(first))out.push([keyOf(t.level,t.i,t.j),wound(t,here)])}
 return out
}
const moved=o=>{const l=new Set(),go=v=>{if(!v||typeof v!=='object')return;if(ArrayBuffer.isView(v)){if(v.byteLength===v.buffer.byteLength)l.add(v.buffer)}else for(const k of Array.isArray(v)?v:Object.values(v))go(k)};go(o);return [...l]}
let turn=Promise.resolve()
export function mason(m){turn=turn.then(()=>serve(m)).catch(error=>postMessage({mason:m.cut??m.inspect??m.house,error:String(error?.stack||error)}))}
async function serve(m){
 if(m.rows)rows=m.rows
 if(m.forget!==undefined){houses.delete(m.forget);return}
 if(m.inspect!==undefined){const l=notesOf(houses.get(m.house)||[],m.box);postMessage({mason:m.inspect,notes:l},[l.buffer]);return}
 if(m.cut!==undefined){
  const tiles=houses.get(m.house);if(!tiles)throw Error('house gone')
  const t0=performance.now(),r=m.raise?raise(tiles,m.raise):null,first=r?r.cut:m.first,o={mason:m.cut,records:records(tiles,m.cuts,first),...r,ms:0};o.ms=performance.now()-t0
  postMessage(o,moved([o.records,r?.cut.made]));return
 }
 const t0=performance.now(),tiles=[];let size=0
 for(const t of m.tiles){const q=near(await unpack(t.bytes,t.edits),m.box);t.bytes=null;if(q.ranges.length){tiles.push(q);size+=q.size}}
 houses.set(m.house,tiles);postMessage({mason:m.house,size,ms:performance.now()-t0})
}
