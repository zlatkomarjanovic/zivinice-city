// Street front compression on both cooked mesh levels and on the walkable map.
// Keep the back wall fixed. Adjacent gardens and back lanes are very close.
import {limexDelta} from './highway.js'
import {insets} from './lot-insets.js'
import {inside,edgeDistance} from './street-building-geo.js'
const lots=[
 [238952195,-78.97,-525.41,-59.3,-472.48,10,10,14.8],
 [238952194,-78.97,-525.41,-59.3,-472.48,37.7,10,14.1],
 [238964230,175.44,-187.99,133.76,-184.68,18,6.25,14],
 [944704791,-156.29,-393.34,-241.87,-409.57,23.2,8.1,13]
].map(([id,x,z,u,v,mid,r,end])=>{
 const l=Math.hypot(u-x,v-z),c=(u-x)/l,s=(v-z)/l
 return {id,x,z,c,s,mid,r,end}
})
// Extend the same local affine transform to the eaves and joinery. The
// far edge stays put, so no house is pushed into the next property.
for(const [id,x,z,u,v,lo,hi,r,delta] of insets){
 lots.push({id,x,z,c:v,s:-u,mid:0,r:r+1.12,end:hi,start:lo,delta})
}
function shift(q,x,z,owned=false){
 const a=x-q.x,b=z-q.z,h=b*q.c-a*q.s
 if(q.delta){
  if(!owned&&(h<q.start-1.32||h>q.end+1.32||Math.abs(a*q.c+b*q.s)>q.r))return 0
  return q.delta*(q.end-h)/(q.end-q.start)
 }
 if(h<1.5||h>=q.end||Math.abs(a*q.c+b*q.s-q.mid)>q.r)return 0
 return Math.min(2.24,2.24*(q.end-h)/(q.end-3))
}
export function refitMap(D,homes){
 const byId=new Map(D.blocks.map((b,i)=>[b[1],i]))
 for(const q of lots){
  const index=byId.get(q.id),lot=D.blocks[index]
  if(!lot||lot.refitted)continue
  lot.refitted=true
  // The base triangle soup still uses this footprint. Retain it until
  // the replacement builder has removed the original windows and eaves.
  lot.beforeRefit=lot[0].map(([x,z])=>[x,z])
  if(homes)for(const group of [homes.doors,homes.links])for(const a of group){
   if(a[0]!==index)continue
   const d=shift(q,a[1],a[2])
   a[1]-=d*q.s;a[2]+=d*q.c
  }
  for(const p of lot[0]){
   const d=shift(q,...p)
   p[0]-=d*q.s;p[1]+=d*q.c
  }
 }
}
// Fit the raw walls, joinery and eaves before baking both mesh levels.
// Testing complete faces against their old footprint protects adjacent houses.
const walls=new Set(['ivory','apricot','cream','pink','blue','white','firedBrick'])
const trim=new Set(['tile','rust','flat','glass','metal','sand','wood','vitrine','joinery','orangeTile','olderTile','slateTile',
 'trim','stone','silver','charcoal','bark'])
// neighborhood.py extends its corner plaster by 10 cm in both axes.
// Porch roofs extend 1.62 m and balcony balustrades up to 1.55 m.
const OVERHANG=1.65
export function fitBaseShells(D){
 const cells=new Map(),byId=new Map(lots.map(q=>[q.id,q]))
 const cell=x=>Math.floor(x/16)
 for(const b of D.blocks){
  const ring=b.beforeRefit||b[0],q=b.beforeRefit&&byId.get(b[1])
  if(!ring?.length)continue
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
  for(let i=cell(Math.min(...xs)-OVERHANG);i<=cell(Math.max(...xs)+OVERHANG);i++)
   for(let j=cell(Math.min(...zs)-OVERHANG);j<=cell(Math.max(...zs)+OVERHANG);j++){
    const key=i*4096+j
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push({ring,q})
   }
 }
 // A neighbouring house without an inset still owns its own detail.
 for(const [key,list] of cells)if(!list.some(site=>site.q))cells.delete(key)
 return (P,name)=>{
  const wall=walls.has(name)||/^stucco[0-9]+$/.test(name)
  if(!cells.size||!wall&&!trim.has(name))return
  const reach=wall?.16:OVERHANG
  for(let i=0;i<P.length;i+=9){
   const x=(P[i]+P[i+3]+P[i+6])/3,z=(P[i+2]+P[i+5]+P[i+8])/3
   const list=cells.get(cell(x)*4096+cell(z))
   if(!list)continue
   let owner,best=Infinity
   candidates:for(const {ring,q} of list){
    const d=inside(ring,x,z)?0:edgeDistance(ring,x,z)
    if(d>=best||d>reach)continue
    for(let k=i;k<i+9;k+=3){
     const u=P[k],v=P[k+2]
     if(!inside(ring,u,v)&&edgeDistance(ring,u,v)>reach)continue candidates
    }
    owner=q;best=d
   }
   if(owner)for(let k=i;k<i+9;k+=3){
    // Once a face has an owner all three corners need the same affine fit.
    const d=shift(owner,P[k],P[k+2],true)
    P[k]-=d*owner.s;P[k+2]+=d*owner.c
   }
  }
 }
}
const skin=new Set([68,163,164,167,170,172,183,360,362,367,384,385,386,387,388,389,390,391,392,393,794,1028,1029,1030,1034,1694,1695,356,358,361,366,368,371,383,394,427,575,1399,1409,1410,1412,1437,1439,1659,1660,1661,1662,1663,1693,1696,1697])
export function refitLots(tile){
 const X=tile.i*128+64,Z=tile.j*128+64
 const near=lots.filter(q=>Math.abs(X-q.x-q.c*q.mid)<98&&Math.abs(Z-q.z-q.s*q.mid)<98)
 const limex=Math.abs(X+139)<140&&Math.abs(Z+863)<140
 if(!near.length&&!limex)return
 const p=new Uint16Array(tile.vertex),{base,step}=tile
 for(let i=0;i<p.length&&near.length;i+=12){
  if(!skin.has(p[i+3]))continue
  const x=base[0]+p[i]*step,z=base[2]+p[i+2]*step
  for(const q of near){
   const d=shift(q,x,z)
   if(!d)continue
   p[i]=Math.min(65535,Math.max(0,p[i]-Math.round(d*q.s/step)))
   p[i+2]=Math.min(65535,Math.max(0,p[i+2]+Math.round(d*q.c/step)))
   break
  }
 }
 for(const {proto,matrix:a,first,bound} of tile.sets||[]){
  // The terrain was lowered but the original kerbs, gates and street
  // furniture retained the old bank's height. Transform both endpoints
  // of each fence panel, so adjoining panels meet even on the gradient.
  const kerb=proto>=8&&proto<=10,fence=proto>=60&&proto<=65
  const anchor=limex&&(kerb||fence||proto===49||proto>=66&&proto<=69||proto>=130&&proto<=150||proto>=170&&proto<=181)
  if(!anchor&&(proto<70||proto>129))continue
  for(let i=0;i<a.length;i+=12){
   const x=a[i+9],z=a[i+11]
   // Retire garden furniture placed across Limex's paved customer apron.
   if(limex&&x>-174&&x<-142&&z>-880&&z< -869&&a[i+10]>7.45&&a[i+10]<8&&[63,132,133,140,144].includes(proto)){
    a.fill(0,i,i+9)
    continue
   }
   if(anchor){
    // Cover the old western trench as well as the new forecourt. Use
    // limexDelta's bounds so its two sides cannot disagree with the terrain.
    if(z> -850||z< -940||x< -240||x> -100)continue
    let dy=limexDelta(x,z)
    if(kerb||fence){
     const width=fence?2.5:1,at=k=>limexDelta(x+k*a[i],z+k*a[i+2])
     const firstHeight=at(kerb?-.5:0),lastHeight=at(kerb?.5:width)
     dy=kerb?(firstHeight+lastHeight)*.5:firstHeight
     a[i+1]+=(lastHeight-firstHeight)/width
    }
    a[i+10]+=dy
    if(first&&bound&&dy){
     let g=0
     while(first[g+1]<=i/12)g++
     bound[g*7+1]=Math.min(bound[g*7+1],a[i+10]-2)
     bound[g*7+4]=Math.max(bound[g*7+4],a[i+10]+2)
    }
    continue
   }
   if(proto<70||proto>129)continue
   for(const q of near){
    const d=shift(q,x,z)
    if(!d)continue
    a[i+9]-=d*q.s;a[i+11]+=d*q.c
    if(bound&&first){
     let g=0
     while(first[g+1]<=i/12)g++
     for(const k of [0,2]){
      const j=7*g+k
      bound[j]=Math.min(bound[j],a[i+9+k]-1)
      bound[j+3]=Math.max(bound[j+3],a[i+9+k]+1)
     }
    }
    break
   }
  }
 }
}
