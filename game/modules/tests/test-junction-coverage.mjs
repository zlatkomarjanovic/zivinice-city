import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {schoolAccess} from './school-access.js'
import {junctionFrame as f} from './school-junction.js'
import {plan,place} from './school-kit.js'
import {unpack} from './engine/tile-worker.js'
import {districtEdits} from './engine/district-edits.js'
import {forTile} from './engine/edit-tile.js'
import {base} from './geo-state.mjs'
const {D,T,ground}=await base()
const scene=new T.Scene()
const campus=schoolAccess({T,D,ground,scene,tex:{},mats:{}})
const dir='../Deliverables/Files/t/7631866ba58bb9ff/'
const roof=(p,x,y)=>{
 const [a,b,h,c,d,i,e,g,j]=p
 const det=(d-g)*(a-e)+(e-c)*(b-g)
 if(!det)return -Infinity
 const s=((d-g)*(x-e)+(e-c)*(y-g))/det,t=((g-b)*(x-e)+(a-e)*(y-g))/det
 if(s<-.000001||t<-.000001||s+t>1.000001)return -Infinity
 return h*s+i*t+j*(1-s-t)
}
function add(rows,m,p){
 if(p.some(([a,b])=>a>=-38&&a<=65&&b>=-48&&b<=47))rows.push([m,p.flat()])
}
const fresh=[]
scene.traverse(o=>{
 if(!o.isMesh)return
 const p=o.geometry.attributes.position
 for(let i=0;i<p.count;i+=3)add(fresh,o.name.split(' · ').at(-1),[i,i+1,i+2].map(k=>[...plan(f,p.getX(k),p.getZ(k)),p.getY(k)]))
})
for(const level of [0,1]){
 const before=[],after=[...fresh],oldSeat=[]
 for(const j of [-7,-6]){
  const file=dir+level+'/-3_'+j+'.zt',bytes=readFileSync(file),t=await unpack(bytes)
  const fixed=await unpack(bytes,{...forTile(districtEdits,t),streetLots:true})
  for(const v of [t,fixed]){
   const p=new Uint16Array(v.vertex),ix=v.wide?new Uint32Array(v.index):new Uint16Array(v.index)
   const read=n=>[...plan(f,v.base[0]+p[n*12]*v.step,v.base[2]+p[n*12+2]*v.step),v.base[1]+p[n*12+1]*v.stepY]
   for(let n=0;n<ix.length;n+=3){
    const m=p[ix[n]*12+3]
    if(ix[n]===ix[n+1]||![121,131,259,260,445,694,695,697,720,703,526,1369].includes(m))continue
    add(v===t?before:after,m,[read(ix[n]),read(ix[n+1]),read(ix[n+2])])
   }
  }
  for(const s of fixed.sets)if(s.proto===151||s.proto===152){
   for(let i=0;i<s.matrix.length;i+=12){
    const [a,b]=plan(f,s.matrix[i+9],s.matrix[i+11])
    if(Math.abs(a+7)<2&&Math.abs(b+5)<1.2)oldSeat.push([a,b])
   }
  }
 }
 function scan(rows){
  const bins=new Map()
  for(const [m,p] of rows){
   for(let i=Math.floor(Math.min(p[0],p[3],p[6]));i<=Math.max(p[0],p[3],p[6]);i++)
   for(let j=Math.floor(Math.min(p[1],p[4],p[7]));j<=Math.max(p[1],p[4],p[7]);j++){
    const k=i*4096+j
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push([m,p])
   }
  }
  let count=0,bad=0,first=[]
  const samples=(x0,z0,x1,z1)=>{
   for(let x=x0;x<x1;x+=.113)for(let z=z0;z<z1;z+=.117){
    let top=-Infinity,kind
    for(const [m,p] of bins.get(Math.floor(x)*4096+Math.floor(z))||[]){
     const y=roof(p,x,z)
     if(y>top){top=y;kind=m}
    }
    count++
    if(kind===undefined||[259,260,703,1369].includes(kind)){
     bad++;if(first.length<3)first.push([x.toFixed(2),z.toFixed(2),kind])
    }
   }
  }
  samples(-2.46,-9.7,2.46,-2.23)
  samples(-8.9,-2.21,9,2.19)
  samples(-4.9,-4.43,5.1,-2.2)
  samples(-1.31,2.17,5.3,5.2)
  samples(5.3,4.39,25.35,7.28)
  return {count,bad,first}
 }
 const a=scan(before),b=scan(after)
 console.log({level,before:a,after:b})
 assert(a.bad>100)
 assert.equal(b.bad,0)
 if(!level)assert(oldSeat.length===2&&oldSeat.every(([,v])=>v> -4.65))
}
