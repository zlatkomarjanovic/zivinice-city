import {flatCells} from './flat-cells.js'
import {lawn} from './grass.js'
import {inSurface} from './alije-roads.js'
import {claimedAt} from './street-building.js'
import * as T from 'three'

const key = (a, b) => a * 65536 + b

// What grows around the viewer. Trees are the business of forest.js; `grove`, the
// billboards of app.js, only stand in when the kit has no trees at all.
export function nature(scene, D, ground, blocked, grassAt) {
  const root = new T.Group(); root.name = 'nature'; scene.add(root)
  const streetCovered = (x, z) => { try { return scene.userData.driveMask?.(x,z)===false || inSurface(x, z) || !!claimedAt(x, z) } catch (e) { return false } }
  // Lawn around a tree wears thin: none on the bark, half of it on the roots.
  const worn = (x, z) => {
    const d = scene.userData.trunkAt?.(x, z)
    if (d === undefined || d > 1.25) return false
    const n = Math.sin(x * 91.7 + z * 57.3) * 43758.5453
    return d < .12 || n - Math.floor(n) > d * .8
  }
  // Height of the lawn, or null on paving: the earth under trees asks (tree-cards.js).
  scene.userData.lawnAt = (x, z) => grassAt(x, z) && !streetCovered(x, z) ? ground(x, z) : null
  const grass = lawn(root, {
    ground, reduced: scene.userData.webBudget, clock: scene.userData.surfaceTime,
    spots: (x, z) => grassAt(x, z) && !blocked(x, z) && !streetCovered(x, z) && !worn(x, z)
  })
  // forest.js hands over the camera once per frame.
  scene.userData.renewDrives = () => { grass.renew(); scene.userData.lawnChanged?.() }
  scene.userData.lawnView = grass.view
  // Hard surfaces and building footprints of the surveyed street register after the
  // first placement, so the lawn is asked again at 3 s and 10 s after load.
  const born = performance.now()
  let rebuilds = 0, last = 0
  return function update(time, x, z, air, altitude = 50) {
    const dt = Math.min(.1, Math.max(0, time - last)), age = performance.now() - born
    last = time
    if ((rebuilds === 0 && age > 3000) || (rebuilds === 1 && age > 10000)) { rebuilds++; grass.renew(); scene.userData.lawnChanged?.() }
    grass.update(x, z, air ? Math.max(0, altitude) : 0, dt)
  }
}
// Index real hard surfaces once. Prevent blade clusters on roads, rails,
// water and paved areas. Triangle coverage also catches irregular forecourts.
export function grassMask(chunks,mats){
 const sheets=new Set(['square','plaza','road','path','rail','water','stripe','pitch','yard','paved','granite'].map(k=>mats[k]))
 const cells=flatCells(9)
 const cell=v=>Math.floor(v/16)
 for(const [mesh] of chunks){
  if(!sheets.has(mesh.material))continue
  const p=mesh.geometry.attributes.position.array
  const idx=mesh.geometry.index?.array
  for(let j=0;j<(idx?idx.length:p.length/3);j+=3){
   const i=(idx?idx[j]:j)*3
   const q=idx?idx[j+1]*3:i+3,r=idx?idx[j+2]*3:i+6
   const a=p[i],b=p[i+2],dx=p[q]-a,dz=p[q+2]-b,sx=p[r]-a,sz=p[r+2]-b
   const den=dx*sz-dz*sx
   if(Math.abs(den)<.0001)continue
   const entry=cells.row([a,b,dx/den,dz/den,sx/den,sz/den,p[i+1],p[q+1]-p[i+1],p[r+1]-p[i+1]])
   const x1=cell(a+Math.max(0,dx,sx)),z1=cell(b+Math.max(0,dz,sz))
   for(let m=cell(a+Math.min(dx,sx,0));m<=x1;m++)for(let n=cell(b+Math.min(dz,sz,0));n<=z1;n++){
    cells.add(key(m,n),entry)
   }
  }
 }
 const {data:e,list,from}=cells.close()
 // The triangles that reach into one square metre, kept for the last places asked:
 // shoes, eyes and lawns ask many times in the same square, and a cell of 16 m is long.
 const kept=Array.from({length:128},()=>({x:NaN,z:NaN,rows:[]}))
 function around(x,z){
  const X=Math.floor(x),Z=Math.floor(z),k=kept[(X&15)<<3|Z&7]
  if(k.x===X&&k.z===Z)return k.rows
  const rows=k.rows,at=cells.find(key(cell(x),cell(z)));k.x=X;k.z=Z;rows.length=0
  if(at<0)return rows
  for(let i=from[at],end=from[at+1];i<end;i++){
   const r=list[i]*9,den=1/(e[r+2]*e[r+5]-e[r+3]*e[r+4]),dx=e[r+2]*den,dz=e[r+3]*den,sx=e[r+4]*den,sz=e[r+5]*den
   // The corners with the margin of 0.015 that exposed() gives.
   const a=e[r]-.015*(dx+sx),b=e[r+1]-.015*(dz+sz),ax=1.045*dx,az=1.045*dz,bx=1.045*sx,bz=1.045*sz
   if(a+Math.max(0,ax,bx)<X-.001||a+Math.min(0,ax,bx)>X+1.001||b+Math.max(0,az,bz)<Z-.001||b+Math.min(0,az,bz)>Z+1.001)continue
   rows.push(r)
  }
  return rows
 }
 const exposed=(x,z)=>{
  const rows=around(x,z)
  for(let i=0;i<rows.length;i++){
   const k=rows[i],X=x-e[k],Z=z-e[k+1],u=X*e[k+5]-Z*e[k+4],v=e[k+2]*Z-e[k+3]*X
   if(u>=-.015&&v>=-.015&&u+v<=1.015)return false
  }
  return true
 }
 // Reuse the street triangle lookup to keep shoes above the rendered
 // surface. Ignore overhead bridge decks when walking below them.
 exposed.surface=(x,z,base)=>{
  const rows=around(x,z)
  let best=base
  for(let i=0;i<rows.length;i++){
   const k=rows[i],X=x-e[k],Z=z-e[k+1],u=X*e[k+5]-Z*e[k+4],v=e[k+2]*Z-e[k+3]*X
   if(u<0||v<0||u+v>1)continue
   const plane=e[k+6]+u*e[k+7]+v*e[k+8]
   if(plane>best&&plane-base<.356)best=plane
  }
  return best
 }
 return exposed
}
