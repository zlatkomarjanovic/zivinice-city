import assert from 'node:assert/strict'
import {Quaternion} from 'three'
import {rigs} from './people/files.mjs'
import {unpack,poseLibrary,TURNS,WIDTH,UNIT,JOINTS} from './people-pose.js'
import {forgeClips,direction,fitPose} from './forge-motion.js'
import {N,newPose,writeStreet} from './body-rig.js'
import clips from './forge-clips.js'
const [doc]=rigs(),raw=unpack(doc.motion,Int16Array),original=raw.slice(),lib=poseLibrary(doc,raw)
const bank=forgeClips(),base=Math.max(doc.rows.m,doc.rows.f)
for(const key of ['Walk','Formal','Jog','Idle','Fold','Talk','Call','Sit'])assert(bank['Forge'+key],key)
for(const [key,c] of Object.entries(clips)){
 assert.equal(Buffer.from(c.data,'base64').length,(c.count+1)*(3*N+5)*2,key)
 const frames=bank[key].poses
 assert.equal(frames.length,c.count+1)
 if(!c.once)assert.deepEqual(frames.at(-1),frames[0],key+' loop')
 for(let i=0;i<=c.count;i++){
  const p=frames[i]
  assert(p.P.every(Number.isFinite)&&p.curl.every(Number.isFinite))
  for(let j=0;j<N;j++)assert(Math.abs(Math.hypot(...p.Q.subarray(4*j,4*j+4))-1)<.0001,key+' unit quaternion')
  for(let j=0;j<5;j++)assert(Math.abs(direction(key,i/(c.count+1),j).length()-1)<1e-6,key+' direction')
 }
}
// The original motion bank is no longer overwritten. Compare all original joint
// rotations, including hand contacts and feet, against the decoded rig palette.
assert.deepEqual(raw,original)
const q=new Quaternion(),inv=new Quaternion(),out=newPose(),M=new Float64Array(JOINTS*16)
let total=0
for(const [set,rig] of Object.entries(lib.rigs)){
 const sex=set==='f'||set==='g'?'f':'m',offset=sex==='f'?doc.rows.m:0
 for(const [name,clip] of Object.entries(doc.clips[sex])){
  if(name==='News'||name==='SitNews')assert(rig.clips[name].own&&rig.clips[name].start>=base,name+' custom paper animation')
  else assert.equal(rig.clips[name].start,clip.start,name)
  for(let r=clip.start;r<=clip.start+clip.count;r++){
   for(let j=0;j<JOINTS;j++){
    q.fromArray(raw,(offset+r)*TURNS+4*j).normalize().multiply(inv.fromArray(doc.bind[set][j]).invert())
    const g=r*TURNS+4*j
    inv.fromArray(rig.turns,g).normalize()
    assert(Math.abs(q.dot(inv))>.99999,name+' original joint '+j)
   }
  }
 }
 // Driving uses its own rig. Roll was removed from the visitor walk.
 for(const name of ['News','SitNews']){
  const c=rig.clips[name]
  assert(c.own&&c.start>=base&&c.count>32)
  assert.deepEqual(rig.matrices.slice(c.start*WIDTH,(c.start+1)*WIDTH),rig.matrices.slice((c.start+c.count)*WIDTH,(c.start+c.count+1)*WIDTH))
 }
 // Independently retargeted full-body actions per rig. Check every palette
 // row against its source pose, including the lower body and finger curls.
 for(const [key,c] of Object.entries(bank)){
  const clip=rig.clips[key]
  assert(clip.start>=base&&clip.count===c.count)
  let delta=0
  for(let i=0;i<=c.count;i++){
   const o=(clip.start+i)*WIDTH
   writeStreet(rig.body,fitPose(c.poses[i],rig.body,out),rig.bind,M)
   for(let j=0;j<JOINTS;j++)for(let k=0;k<12;k++){
    const g=o+j*12+k
    assert(rig.matrices[g]===Math.round(M[16*j+(k%4)*4+(k>>2)]*UNIT),key+' matrix')
    if(i)delta+=Math.abs(rig.matrices[g]-rig.matrices[g-i*WIDTH])
   }
  }
  assert(delta>clip.count*1000,set+' '+key+' cannot be a static pose')
  total++
 }
}
assert.equal(total,4*Object.keys(clips).length)
console.log(total,'full body actions, original hand contacts, joint orientations and foot poses verified')
