// Puts the street people together for the game.
//   node prepare-walkers.mjs
// Order of the whole chain (sources in ../Reference/Incoming/people, see CREDITS.md):
//   blender/people_convert.py   FBX of Microsoft Rocketbox (MIT) to plain arrays
//   people/motion.py            66 recordings to one table of rotations
//   people/bake.py              bodies, clothes and far pictures, one set of files each
//   prepare-walkers.mjs         this file: ../Assets/Street/rigs.json, the only file the
//                               page loads at the start. It has the list, the motion and
//                               the addresses of the files that come on demand.
// Until 24 December 2026 this file built 34 MakeHuman figures (85 MB, all loaded at the
// start). That version and its result are in ../Archive/people-20261224.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs'
import {poseLibrary} from './people-pose.js'
import {readMesh} from './people-stock.js'
const {store}=createRequire(import.meta.url)('./asset-store.cjs')
const dir='../Assets/People/',doc=JSON.parse(readFileSync(dir+'people.json'))
doc.motion=readFileSync(dir+'motion.bin').toString('base64')
const poses=poseLibrary(doc),round=v=>+v.toFixed(4)
// Height of what touches a chair: corners of hips and thighs below the hips, in the
// seated pose. The fifth percentile, so that a hem does not lift the whole body.
function seatOf(p){
 const {matrices,clips,width}=poses.rigs[p.set],mesh=readMesh(new Uint8Array(readFileSync(dir+p.id+'-near.bin')),0),v=new DataView(mesh.data.buffer),low=[]
 const row=(clips.Sit.start+3)*width
 for(let i=0;i<mesh.corners;i++){
  const o=i*24,q=[0,2,4].map(k=>v.getInt16(o+k,true)/15000);let x=0,y=0,z=0,own=0
  for(let k=0;k<4;k++){
   const j=mesh.data[o+16+k],w=mesh.data[o+20+k]/255;if(!w)continue
   if(j===0||j===1||j===26||j===30)own+=w
   const a=row+j*12,r=n=>(matrices[a+n]*q[0]+matrices[a+n+1]*q[1]+matrices[a+n+2]*q[2]+matrices[a+n+3])/8191*w
   x+=r(0);y+=r(4);z+=r(8)
  }
  if(own>.8&&z>-.12&&z<.16&&Math.abs(x)<.2)low.push(y)
 }
 low.sort((a,b)=>a-b)
 // Belts with tools and long coats hang lower than what one sits on.
 const hip=(matrices[row+3]*0+[0,1,2].reduce((n,k)=>n+matrices[row+4+k]*poses.rigs[p.set].bind[0][4+k],0)+matrices[row+7])/8191
 return round(Math.min(hip-.085,Math.max(hip-.135,low[Math.floor(low.length*.05)]??0)))
}
let bytes=0,far=0
for(const p of doc.people){
 for(const f of ['.bin','-near.bin','.webp','-n.webp'])if(!existsSync(dir+p.id+f))throw Error('Missing '+p.id+f+': run people/bake.py '+p.id)
 p.files=[['.bin',''],['-near.bin','-near'],['.webp','-colour'],['-n.webp','-normal']].map(([f,n])=>{const d=readFileSync(dir+p.id+f);bytes+=d.length;if(!n)far+=d.length;return store('people-'+p.id+n,d).url})
 p.seat=seatOf(p)
}
doc.kind='people'
const text=JSON.stringify([doc]),file='../Assets/Street/rigs.json'
writeFileSync(file+'.tmp',text);renameSync(file+'.tmp',file)
console.log(doc.people.length+' people, '+new Set(doc.people.map(p=>p.body)).size+' bodies, at the start '+(text.length/1e6).toFixed(1)+' MB, on demand '+(far/1e6).toFixed(1)+' MB small and '+((bytes-far)/1e6).toFixed(1)+' MB near')
console.log('seats '+doc.people.map(p=>p.seat).join(' '))
