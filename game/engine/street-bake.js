// Source snapshots live in street-bake-data.js. Regenerate with node engine/cook/bake-streets.mjs.
import {streets} from './street-bake-data.js'

function bytes(text){
 const raw=atob(text),b=new Uint8Array(raw.length)
 for(let i=0;i<b.length;i++)b[i]=raw.charCodeAt(i)
 return b
}

// Fingerprint only the values the clearance and collision calculations read.
function signature(){
 let a=0x174b3491,b=0x4df4fcab
 const f=new Float64Array(1),ints=new Uint32Array(f.buffer)
 function number(v){
  f[0]=v
  a=Math.imul(a^ints[0],16777619)
  b=Math.imul(b^ints[1],1597334677)
  b^=a>>>9
 }
 function points(list){
  number(list.length)
  for(let i=0;i<list.length;i++){number(list[i][0]);number(list[i][1])}
 }
 function flat(list){
  number(list.length)
  for(let i=0;i<list.length;i++)number(list[i])
 }
 return {number,points,flat,end:()=>a+'.'+b}
}
export function layoutKey(D,walks,links){
 if(!walks?.road||!walks?.tri||!links)return ''
 const {number,points,flat,end}=signature()
 for(const road of D.roads)if(road[0]==='road'){number(road[1]);number(+!!road[4]);points(road[2])}
 flat(walks.points);flat(walks.tri);flat(walks.road.yard||[])
 for(const f of walks.road.fills||[])flat(f)
 for(const n of walks.road.nips||[])flat(n)
 points(D.trees||[]);points(D.props||[])
 flat(D.openSites||[])
 for(const [p,id] of D.blocks){number(id);points(p)}
 number(links.length)
 for(const l of links)for(let j=1;j<=6;j++)number(l[j])
 return end()
}

export function replayStreet(D,walks,links){
 if(!streets.layout||streets.layout!==layoutKey(D,walks,links))return null
 const cuts=bytes(streets.cuts)
 if(cuts.length!==links.length*2)return null
 for(const [kind,i,x,z] of streets.props){
  const p=(kind?D.props:D.trees)[i]
  p[0]=x;p[1]=z
 }
 for(let i=0;i<links.length;i++){
  const t=cuts[2*i]|cuts[2*i+1]<<8
  if(!t)continue
  const l=links[i],x=l[1]+Math.cos(l[3])*l[4],z=l[2]+Math.sin(l[3])*l[4],u=(t-1)/4096
  l[5]=Math.round((x+(l[5]-x)*u)*1000)/1000
  l[6]=Math.round((z+(l[6]-z)*u)*1000)/1000
 }
 return streets.stepped.map(row=>row.slice())
}

// One compact rectangle for every original footprint. Recheck its four cell
// boundaries, as hand-built landmarks can replace or split any base polygon.
export function solidIndex(blocks,open,extra=[]){
 const cells=new Map(),data=bytes(streets.cells||'')
 function add(p,id,n){
  if(open.has(id)||!p.length)return
  let a=data[n]-128,b=data[n+1]-128,c=a+(data[n+2]>>4),d=b+(data[n+2]&15)
  let edges=0
  if(n+2<data.length){
   const x=40*a+1,z=40*b+1,X=40*c-1,Z=40*d-1
   for(let i=0;i<p.length;i++){
    const u=p[i][0],v=p[i][1]
    if(u<x||u>=X+40||v<z||v>=Z+40){edges=0;break}
    if(u<x+40)edges|=1
    if(v<z+40)edges|=2
    if(u>=X)edges|=4
    if(v>=Z)edges|=8
   }
  }
  if(edges!==15){
   a=b=Infinity;c=d=-Infinity
   for(let i=0;i<p.length;i++){
    const x=p[i][0],z=p[i][1]
    a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)
   }
   a=Math.floor((a-1)/40);b=Math.floor((b-1)/40)
   c=Math.floor((c+1)/40);d=Math.floor((d+1)/40)
  }
  for(let i=a;i<=c;i++)for(let j=b;j<=d;j++){
   const key=i*10000+j,group=cells.get(key)
   if(group)group.push(p)
   else cells.set(key,[p])
  }
 }
 for(let i=0;i<blocks.length;i++)add(blocks[i][0],blocks[i][1],3*i)
 for(const [p,id] of extra)add(p,id,data.length)
 return cells
}

// A turn's swept footprint is sampled at fixed distances. Keep those sample
// indices and reconstruct metres against the graph, without lossy quantization.
export function laneKey(lanes,moves){
 const {number,flat,end}=signature()
 for(const list of [lanes,moves]){
  number(list.length)
  for(const r of list){
   number(r.from?.id??-1);number(r.to?.id??-1);number(+!!r.free);number(r.w||0)
   number(r.join||0);number(r.len);flat(r.x);flat(r.z);flat(r.half)
  }
 }
 return end()
}
export function replayTurns(lanes,moves){
 if(streets.count!==moves.length||streets.laneKey!==laneKey(lanes,moves))return false
 const b=bytes(streets.turns)
 if(b.length!==moves.length+lanes.length+streets.pairs*5)return false
 let k=0
 for(const a of moves){
  const count=b[k++],local=a.junction.moves
  for(let n=0;n<count;n++){
   const o=local[b[k++]]
   a.conflicts.set(o,{a0:b[k++]*a.h,a1:b[k++]*a.h,b0:b[k++]*o.h,b1:b[k++]*o.h})
  }
 }
 for(const l of lanes){
  l.beside=new Set()
  const steps=b[k++]
  let u=l.len
  for(let i=0;i<steps;i++)u-=.5
  l.stop=Math.max(u,Math.min(l.len,1))
 }
 for(const [a,o] of streets.beside)lanes[a].beside.add(lanes[o])
 return true
}
