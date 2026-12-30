// The old Blender blocks have one flat painted opening per UV bay. Add
// depth on surviving mapped walls only. All dimensions are estimates.
import {facadeWalls,houseIndex} from './house-openings.js'
const {abs,hypot,min,max,round,floor}=Math
const excluded=new Set([238953781,238964237,835820095,238952407,238956302])
const palettes=[
 [0x884332,0xd6beb0,0x444345],[0x596f79,0xccd1cf,0x384852],
 [0xa77748,0xe4d8c3,0x544c47],[0x767d69,0xd7d5ca,0x4e5951],
 [0x8c726a,0xe3d6c9,0x443c37],[0x777d82,0xc9c8c1,0x374047]]
// Preserve a clear verge outside the carriageway even at corners.
function clearance(roads){
 const cells=new Map(),key=(x,z)=>floor(x/24)*8192+floor(z/24)
 for(const [kind,width,p] of roads){
  if(kind!=='road'&&kind!=='path')continue
  const margin=width/2+(kind==='road'?1.55:.25)
  for(let j=1;j<p.length;j++){
   const [a,b]=p[j-1],[x,z]=p[j],u=x-a,v=z-b,row=[a,b,u,v,1/(u*u+v*v||1),margin*margin]
   for(let i=floor((min(a,x)-margin)/24);i<=floor((max(a,x)+margin)/24);i++)
    for(let k=floor((min(b,z)-margin)/24);k<=floor((max(b,z)+margin)/24);k++){
     const id=i*8192+k
     if(!cells.has(id))cells.set(id,[])
     cells.get(id).push(row)
    }
  }
 }
 return (x,z)=>{
  for(const [a,b,u,v,inv,d] of cells.get(key(x,z))||[]){
   const s=max(0,min(1,((x-a)*u+(z-b)*v)*inv))
   if((x-a-u*s)**2+(z-b-v*s)**2<d)return false
  }
  return true
 }
}
export function blockFrontage({D,T,scene,chunks,mats},openings){
 const at=houseIndex(D),clear=clearance(D.roads),skip=new Set(),solids=[],rails=[]
 for(const w of openings?.walls||[])if(w.dressed||w.second)skip.add(w.house)
 const stats={walls:0,balconies:0,rows:0,clearanceSkipped:0}
 for(const w of facadeWalls(chunks,mats)){
  const {x,z,L,lo,hi,dx,dz}=w,n=round(abs(w.u1-w.u0)),levels=round(w.v1-w.v0),h=(hi-lo)/levels,bay=L/n
  if(w.key==='workshop'||levels<2||n<3||bay<2.4||bay>4.25||h<2.42||h>3.6)continue
  const row=levels<4
  if(row&&L<24)continue
  const nx=-dz,nz=dx,mx=x+dx*L/2,mz=z+dz*L/2
  const house=at(mx-nx*.17,mz-nz*.17)
  if(house<0||skip.has(house)||at(mx+nx*.14,mz+nz*.14)>=0)continue
  const id=D.blocks[house][1]
  if(id<=0||excluded.has(id)||D.retired?.has(id))continue
  const seed=(Math.imul(id,2654435761)>>>0)%257
  const [accent,panel,metal]=palettes[seed%palettes.length]
  const cornice=0xe4e1d8
  function free(s,half,depth){
   for(let j=-half;j<=half+.01;j+=half||1){
    const a=x+dx*(s+j),b=z+dz*(s+j)
    if(at(a-nx*.14,b-nz*.14)!==house)return false
    for(const r of [.15,depth])if(at(a+nx*r,b+nz*r)>=0||!clear(a+nx*r,b+nz*r))return false
   }
   return true
  }
  const box=(s,y,o,a,b,c,color,iron=false)=>{
   const X=x+s*dx+o*nx,Z=z+s*dz+o*nz
   ;(iron?rails:solids).push([dx,dz,X,y,Z,a,b,c,color])
  }
  const pitch=3+seed%3
  for(let j=0;j<n;j++){
   const s=(j+.5)*bay,col=(j+seed)%pitch
   if(!free(s,bay*.44,.19)){stats.clearanceSkipped++;continue}
   if(row){
    // Divide a long terrace into sections without inventing detached parcels.
    if(j>0&&j<n-1&&col===0){
     box(s-bay*.5,(hi+lo)/2,.048,.17,hi-lo,.118,panel)
     box(s-bay*.5,(hi+lo)/2,.123,.078,hi-lo,.082,metal,true)
     for(let k=0;k<levels;k++)box(s-bay*.5,lo+k*h+.45,.124,.102,.052,.108,cornice,true)
     stats.rows++
    }
    continue
   }
   if(col===1&&j>0){
    box(s-bay*.5,(hi+lo+3.2)*.5,.057,.35,hi-lo-3.2,.126,accent)
    box(s-bay*.5-.219,(hi+lo+3.2)*.5,.075,.084,hi-lo-3.2,.16,cornice)
   }
   if(col!==0||n<5||j===0||j===n-1)continue
   const width=min(3.24,bay*.91),out=.86+seed%4*.081
   if(!free(s,width*.5+.09,out+.2)){stats.clearanceSkipped++;continue}
   // Leave the street-level shop canopy alone. The sill behind each
   // railing is an existing window, not a second skin over the facade.
   const first=max(1,Math.ceil(3.2/h))
   for(let k=first;k<levels;k++){
    const y=lo+k*h+.12
    box(s,y,out*.5,width,.16,out+.042,cornice)
    box(s,y+.55,out-.043,width-.082,.81,.082,(k+seed)%4===0?accent:panel)
    box(s,y+1.079,out-.046,width,.052,.09,metal,true)
    for(const sign of [-1,1]){
     const u=s+sign*(width*.5-.043)
     box(u,y+.56,out*.5,.088,.965,out,seed%2?panel:cornice)
     box(u,y+1.079,out*.5,.088,.052,out,metal,true)
     box(u,y+.598,out-.045,.065,1.02,.065,metal,true)
    }
    stats.balconies++
   }
   box(s,hi-.101,out*.5,width+.072,.113,out+.068,cornice)
  }
  stats.walls++
 }
 const cube=new T.BoxGeometry(),m=new T.Matrix4(),tint=new T.Color()
 for(const [list,name] of [[solids,'Block balcony masonry'],[rails,'Block balcony steel']]){
  if(!list.length)continue
  const metal=list===rails,mat=new T.MeshStandardMaterial({roughness:metal?.52:.82,metalness:metal?.66:0})
  mat.name=name
  const item=new T.InstancedMesh(cube,mat,list.length)
  for(const [j,[u,v,x,y,z,a,b,c,color]] of list.entries()){
   item.setMatrixAt(j,m.set(u*a,0,-v*c,x,0,b,0,y,v*a,0,u*c,z,0,0,0,1))
   item.setColorAt(j,tint.setHex(color))
  }
  item.name=name;item.receiveShadow=true;item.castShadow=!metal
  item.computeBoundingSphere();scene.add(item)
 }
 return stats
}
