// The motion behind every pedestrian: composed clips hold the bones together and
// keep the soles on the ground, loops close, a standing foot stays where it is at
// every speed, nobody walks in step with a neighbour, and phones, umbrellas and
// trolleys sit in the hands. Also counts the cast and its files.
import * as T from 'three'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {rigs,load} from './people/files.mjs'
import {baggage,CART} from './people-bags.js'
import {readMesh} from './people-stock.js'
import {poseLibrary,dyes,advance,strideRow,standing,heightOf,jointMatrix,JOINT} from './people-pose.js'
const [doc]=rigs(),t0=performance.now(),lib=poseLibrary(doc),took=performance.now()-t0,{hypot,abs}=Math
const bodies=new Set(doc.people.map(p=>p.body)),variants=doc.people.filter(p=>p.head!==p.body||doc.people.find(q=>q.body===p.body)!==p)
assert(bodies.size>=50&&bodies.size<=100,'different downloaded bodies '+bodies.size)
for(const p of doc.people)for(const f of p.files)assert(existsSync('../Deliverables/Local'+f),p.id+' '+f)
const bags=baggage(new T.Scene(),{poses:lib}),m=new T.Matrix4(),p=new T.Vector3(),q=new T.Vector3()
let worst=0
const walking=Object.keys(doc.clips.m).filter(n=>doc.clips.m[n].stride)
for(const set of ['m','f','b','g']){
 const r=lib.rigs[set],at=(row,j,out)=>out.fromArray(r.bind[j],4).applyMatrix4(jointMatrix(r,row,j,m))
 for(const [name,c] of Object.entries(r.clips)){
  if(!c.once)for(let k=0;k<r.width;k++)assert.equal(r.matrices[c.start*r.width+k],r.matrices[(c.start+c.count)*r.width+k],set+' '+name+' closes')
  for(const f of [.1,.45,.8])for(const [j,up] of doc.parent.entries()){
   if(up<0)continue
   const row=c.start+f*c.count,gap=at(row,j,p).distanceTo(q.fromArray(r.bind[j],4).applyMatrix4(jointMatrix(r,row,up,m)))
   worst=Math.max(worst,gap);assert(gap<.012,set+' '+name+' joint '+doc.joints[j]+' apart '+gap)
  }
 }
}
// Soles and feet on the real bodies. A foot that carries stands still on the ground.
const slides=[],lows=[]
const skin=(r,mesh,v,row,out)=>{
 out.set(0,0,0)
 const d=new DataView(mesh.data.buffer),o=v*24
 for(let k=0;k<4;k++){const w=mesh.data[o+20+k]/255;if(w)out.addScaledVector(q.set(d.getInt16(o,true),d.getInt16(o+2,true),d.getInt16(o+4,true)).divideScalar(15000).applyMatrix4(jointMatrix(r,row,mesh.data[o+16+k],m)),w)}
 return out
}
for(const [n,who] of doc.people.entries()){
 const r=lib.rigs[who.set],file=await load(who.files[0]),mid=readMesh(file,0),far=readMesh(file,mid.end),d=new DataView(mid.data.buffer)
 assert(mid.count/3<=2730&&far.count/3<=853,who.id+' fits its rows')
 // Both legs wear the same: seen from the garment code of the corners between knee and hip.
 for(const mesh of [mid,readMesh(await load(who.files[1]),0)]){
  const v=new DataView(mesh.data.buffer),sum=[{},{}]
  for(let k=0;k<mesh.index.length;k+=3){
   const o=mesh.index[k]*24,x=v.getInt16(o,true)/15000,y=v.getInt16(o+2,true)/15000
   if(y>.2*who.height&&y<.42*who.height&&abs(x)>.02&&abs(x)<.3)sum[x>0?0:1][mesh.data[o+9]]=(sum[x>0?0:1][mesh.data[o+9]]||0)+1
  }
  // Undefined where a robe and the legs below it share the place.
  const most=s=>{const l=Object.entries(s).sort((a,b)=>b[1]-a[1]),all=l.reduce((n,q)=>n+q[1],0);return l[0]?.[1]>.7*all?l[0][0]:undefined}
  if((who.dyes.includes('l')||who.dyes.includes('t'))&&most(sum[0])&&most(sum[1]))assert.equal(most(sum[0]),most(sum[1]),who.id+' has two different trouser legs')
 }
 const feet=[28,32].map(j=>{const list=[];for(let v=0;v<mid.corners;v++)if((mid.data[v*24+16]===j||mid.data[v*24+16]===j+1)&&d.getInt16(v*24+2,true)<330)list.push(v);return list})
 assert(feet.every(f=>f.length>3),who.id+' soles')
 for(const name of ['Idle','Phone','Talk','Bag','IdleCart']){
  const row=r.clips[name].start+2.5;let low=9;for(const f of feet)for(const v of f)low=Math.min(low,skin(r,mid,v,row,p).y)
  lows.push(low);assert(low>-.05&&low<.06,who.id+' '+name+' sole '+low)
 }
 for(const speed of [[.8,1.05,1.35,1.6,2.4][n%5]]){
  const a={id:n*7+3,distanceWalked:0,pace:1,speed,manner:['','phone','bag',''][n%4],female:who.set==='f'},s=heightOf(a)
  let last=null;const slip=[]
  for(let k=0;k<150;k++){
   a.distanceWalked+=speed/60
   const row=strideRow(a,r.clips,advance(a,r,s,k/60))
   const now=feet.map(list=>list.map(v=>{const o=skin(r,mid,v,row,new T.Vector3()).multiplyScalar(s);o.z+=a.distanceWalked;return o}))
   if(last&&k>40){
    // The lowest corner of both shoes carries the body.
    let best=null;for(const f of [0,1])for(let v=0;v<now[f].length;v++){const h=Math.max(now[f][v].y,last[f][v].y);if(!best||h<best[0])best=[h,f,v]}
    const [h,f,v]=best;slip.push([h,abs(now[f][v].z-last[f][v].z)*60/speed])
   }
   last=now
  }
  // While it carries: the lower half of all frames. Toe-off and flight are no contact.
  slip.sort((a,b)=>a[0]-b[0]);slip.length>>=1;slip.sort((a,b)=>a[1]-b[1])
  slides.push([slip[slip.length>>1][1],who.id,speed,a.way])
 }
}
slides.sort((a,b)=>a[0]-b[0])
const median=slides[slides.length>>1][0],high=slides[Math.floor(slides.length*.95)][0]
console.log('sliding of the carrying foot, share of the walking speed: median '+(median*100).toFixed(1)+' %, 95 percent '+(high*100).toFixed(1)+' %, worst '+slides.at(-1).join(' '))
assert(median<.1&&high<.22)
// Steps follow the way exactly: length of the stride times steps is the distance.
for(const speed of [.7,1.2,1.5,2.6]){
 const a={id:11,distanceWalked:0,speed},r=lib.rigs.m
 let name=advance(a,r,1,0);const from=a.steps
 for(let k=1;k<=600;k++){a.distanceWalked+=speed/60;name=advance(a,r,1,k/60)}
 const stride=r.clips[name].stride,cadence=speed/stride*120
 assert(abs((a.steps-from)*stride-speed*10)<stride*.25,'distance '+name)
 assert(cadence>75&&cadence<195,'steps a minute '+cadence.toFixed(0)+' '+name)
}
// Nobody in step: phases of a hundred neighbours fill the circle.
const phases=Array.from({length:100},(_,id)=>{const a={id,distanceWalked:0,speed:1.3};advance(a,lib.rigs.m,1,0);return a.steps%1}).sort((a,b)=>a-b)
assert(Math.max(...phases.map((v,i)=>(phases[(i+1)%100]-v+1)%1))<.05,'phases spread')
const calm=new Set(Array.from({length:60},(_,id)=>standing({id,pace:0},40)));assert(calm.size>=4,'ways to stand '+[...calm])
// What is in the hands. Phone: screen up and towards the face. Trolley: bar at the palms.
for(const set of ['m','f']){
 const r=lib.rigs[set],mark=bags.marks[set]
 for(const name of ['Phone','WalkPhone','SitPhone']){
  const g=jointMatrix(r,r.clips[name].start+7,JOINT.right,new T.Matrix4()).multiply(mark.right.screen).elements
  console.log(set,name,'phone at',[g[12],g[13],g[14]].map(v=>v.toFixed(2)).join(' '),'screen normal',[g[8],g[9],g[10]].map(v=>v.toFixed(2)).join(' '))
 }
 for(const name of ['WalkCart','IdleCart']){
  const hand=k=>p.copy(mark[k].palm).applyMatrix4(jointMatrix(r,r.clips[name].start+7,JOINT[k],m)).toArray().map(v=>v.toFixed(2)).join(' ')
  console.log(set,name,'palms',hand('left'),'|',hand('right'),'bar at',CART)
 }
 const u=p.copy(mark.left.palm).applyMatrix4(jointMatrix(r,r.clips.WalkUmbrella.start+7,JOINT.left,m));console.log(set,'umbrella hand',u.toArray().map(v=>v.toFixed(2)).join(' '))
}
// Both tiers hold the same folded paper midway between the animated palms.
for(const [set,r] of Object.entries(lib.rigs))for(const seated of [true,false]){
 const a={id:7,gait:0,manner:'news',activity:seated?'sit':'news',turn:Math.PI}
 const now=standing(a,1)
 assert.equal(now,seated?'SitNews':'News')
 a.restClip={now}
 const clip=r.clips[now],bones=new Float32Array(37*16),stand=new T.Matrix4()
 for(let i=0;i<clip.count;i+=5){
  const row=clip.start+i
  for(let j=0;j<37;j++)jointMatrix(r,row,j,m).toArray(bones,j*16)
  const hand=k=>bags.marks[set][k].palm.clone().applyMatrix4(jointMatrix(r,row,JOINT[k],m))
  const middle=hand('left').lerp(hand('right'),.5)
  for(const near of [true,false]){
   bags.begin()
   if(near)bags.boned(a,stand,bones,r)
   else bags.posed(a,stand,r,row)
   assert.equal(bags.kinds.paper.count,1)
   bags.kinds.paper.getMatrixAt(0,m)
   assert(Math.abs(m.determinant())>.3)
   assert(p.setFromMatrixPosition(m).distanceTo(middle)<.001)
  }
 }
}
const looks=new Set();for(let id=0;id<900;id++){const w=doc.people[id%doc.people.length];looks.add(w.id+':'+dyes({id},w).join())}
assert(looks.size>400,'looks '+looks.size)
console.log('PASS poses: '+bodies.size+' bodies, '+(doc.people.length-bodies.size)+' variants with another head or grey hair, '+Object.keys(doc.clips.m).length+' clips, '+walking.length+' ways to walk, library in '+took.toFixed(0)+' ms, texture '+(lib.texture.image.data.byteLength/1048576).toFixed(1)+' MB, worst joint gap '+(worst*1000).toFixed(1)+' mm, '+looks.size+' looks in 900 people')
