import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {roadEdges} from './roadedges.js'
import {streetCut,cutSurface} from './highway.js'
import {bridges} from './bridges.js'
import {m18Ways,sidewalks,trimShoulders} from './sidewalks.js'
import {prepareBingo,bingoCross} from './bingo-cross.js'

const load=k=>JSON.parse(readFileSync('../Assets/Street/'+k+'.json','utf8'))
const D=load('world'),data=load('sidewalks')
const ways=m18Ways(D)
assert.deepEqual(ways.map(q=>D.roads.indexOf(q)),[0,320,67,66,65,64,229,230])
prepareBingo(data,D)
const after=trimShoulders(D,data)
function ground(x,z){
 const u=x/20+210,v=z/20+210,i=u|0,j=v|0,a=u-i,b=v-j,G=D.grid
 return streetCut(x,z)+(G[j][i]*(1-a)+G[j][i+1]*a)*(1-b)+(G[j+1][i]*(1-a)+G[j+1][i+1]*a)*b
}
const scene=new T.Scene(),chunks=[],mats={road:{},stripe:{},path:{},metal:{},rail:{}}
const bin=readFileSync('../Assets/Street/mesh.bin')
const overlay=JSON.parse(readFileSync('../Assets/Street/roadedges.json'))
let off=0
for(const [k,count,type] of D.parts){
 if(!type&&mats[k]){
  const pos=new Float32Array(count*3)
  for(let i=0;i<count;i++)for(let j=0;j<3;j++)pos[3*i+j]=bin.readInt32LE((i+off)*16+4*j)*.001
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));roadEdges(T,g,overlay[off]);cutSurface(g,T,['path','road','stripe'].includes(k))
  chunks.push([{material:mats[k],geometry:g}])
 }
 off+=count
}
const span=bridges({T,D,scene,ground,chunks,mats,tex:{}})
const city={D,T,scene,chunks,ground:span.land,tex:{},mats}
const walk=sidewalks(city,span,load('walk'),data)
const cross=bingoCross(city)
// The original Blender triangles are independent of the route height map.
for(const [mesh] of chunks){
 if(mesh.material!==mats.path)continue
 const {index,attributes:{position:p}}=mesh.geometry
 for(let j=0;j<(index?index.count:p.count);j+=3){
  const i=index?index.getX(j):j,x=p.getX(i),z=p.getZ(i)
  if(Math.hypot(x-375,z+268)<44)assert.fail('visible tiled shoulder at '+[x,z])
 }
}
const original=sidewalks({...city,chunks:[],D:{roads:[]},scene:new T.Scene()},{},load('walk'),data)
assert(after.points.every(Number.isFinite))
const referenced=new Set(after.tri)
assert(after.edge.every(i=>referenced.has(i<0?-i-1:i)))
// road-surface.py already ends the footways before the shoulder of the M-18, so that trimShoulders()
// finds little or nothing to cut. What counts is that no footway is left there (failures below).
assert(after.tri.length<=data.tri.length)
assert(walk.hidden>0)
for(const p of [[-620,-1038.4],[-548,-1007.45],[-615,-1050.17],[-543.6,-1019.25]])assert(!cross.isFootway(...p))
for(const p of [[-579,-1068],[-592.4,-1078],[-573,-980],[-586.2,-989]])assert(cross.isFootway(...p))
const paths=[291,406].map(i=>D.roads[i])
function mapped(x,z){
 return paths.some(([kind,w,p])=>kind==='path'&&p.slice(1).some(([X,Z],i)=>{
  const [a,b]=p[i],u=X-a,v=Z-b
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  return Math.hypot(x-a-t*u,z-b-t*v)<w/2+.025
 }))
}
let removed=0,samples=0,preserved=0
const failures=[]
for(const [kind,width,path,,bridge] of ways){
 if(bridge)continue
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[X,Z]=path[i]
  const len=Math.hypot(X-x,Z-z),u=(X-x)/len,v=(Z-z)/len
  for(let s=.25;s<len;s+=.5){
   for(const side of [-5.5,-4.79,-4.13,4.13,4.79,5.5]){
    const a=x+u*s-v*side,b=z+v*s+u*side
    samples++
    if(walk.height(a,b)>.155&&walk.height(a,b)<.17&&mapped(a,b))preserved++
    else if(walk.height(a,b)>.155||cross.isFootway(a,b))failures.push([a,b,walk.height(a,b)])
    if(original.height(a,b)>.155&&walk.height(a,b)<.155)removed++
   }
  }
 }
}
console.log({removed,samples,preserved,fail:failures.length,first:failures.slice(0,6),last:failures.slice(-3),before:data.tri.length/3,after:after.tri.length/3})
assert(removed+failures.length<=samples&&preserved>0)
assert.equal(failures.length,0)
