// The town has one static material library and one vertex format. Convert
// each fitted SCULTA node into that same layout on the tile worker. No
// GLTFLoader, hundreds of Object3Ds or per-house materials on the render thread.
import {octEncode} from './format.js'
export const residentialScenes=new WeakMap()
// The streamed city owns the exact transforms of existing fences. Pass only
// the moving leaves to the nearby instancer, keeping the original pillars.
export const gateViews=new WeakMap()
export function gateBatch(scene,name){
 const length=name==='House part gate_swing'?3.6:name==='House part gate_wicket'?1:name==='House part gate_sliding'?4:0
 if(!length)return
 const view=gateViews.get(scene)
 if(!view)return
 const rows=[],processed=new Map()
 view.byName.set(name,rows)
 view.revision++
 if(!view.visible)return
 return (m,i)=>{
  let seen=processed.get(m)
  if(!seen)processed.set(m,seen=new Set())
  if(seen.has(i))return true
  const a=m[i],b=m[i+2],s=Math.hypot(a,b),w=length*s
  if(w<.66||w>7)return false
  seen.add(i)
  const start=length===3.6?-1.8:0
  rows.push({x:m[i+9]+a*start,z:m[i+11]+b*start,y:m[i+10]+.03+m[i+1]*start,
   c:a/s,s:-b/s,dy:m[i+1]*length,w,existing:true})
  return true
 }
}
// The fitted catalogue stores the original stable part codes. The rows of
// the live town change after every export, even for identical geometry.
const houseRows={337:'glass_house',352:'light_amber',401:'town_metal_painted',
 403:'town_concrete_weathered',409:'town_roof_tile_aged',410:'town_roof_tile_red',
 411:'town_plaster_white',415:'town_brick_red',485:'town_wood_natural'}
export function bindHouseRows(data,rows){
 if(!data)return null
 const names=new Map(rows.map(r=>[r.name,r.id])),lookup={}
 for(const [code,name] of Object.entries(houseRows)){
  const id=names.get(name)
  if(!Number.isInteger(id))return null
  lookup[code]=id
 }
 for(const group of Object.values(data.addresses))group.houseRows=lookup
 return data
}
const stride=27
export function prepareLibrary(data){
 const {models,library}=data
 // Compact templates once, before cloning the subset needed by each worker.
 for(const shape of library){
  shape[0]=Int32Array.from(shape[0])
  shape[1]=Int16Array.from(shape[1])
  shape[2]=Uint16Array.from(shape[2])
 }
 for(const model of models){
  const subset={},a=model.parts
  for(let i=0;i<a.length;i+=stride)subset[a[i]]=library[a[i]]
  model.shapes=subset
  model.parts=Int32Array.from(a)
 }
 for(const tile of Object.values(data.addresses))for(const site of tile.sites)site.model=models[site.id]
 return data
}
export function doorstep(scene,x,z,ground){
 const data=residentialScenes.get(scene)
 if(!data)return 0
 const sites=data.addresses[Math.floor(x/128)+'_'+Math.floor(z/128)]?.sites
 if(!sites)return 0
 for(const p of sites){
  const a=x-p.x,b=z-p.z,m=p.model,d=(a*p.c+b*p.s-p.d*.5)*m.d/p.d
  if(d<0||d>m.porch+.60)continue
  const u=(-a*p.s+b*p.c)*m.w/p.w-m.entry
  const span=p.id%10===1?1.44:1.06+.055*(Math.floor(p.id/10)%5%3)
  if(Math.abs(u)<=span)return p.y+(d<=m.porch?.44:d<=m.porch+.3?.292:.144)-ground(x,z)
 }
 return 0
}
export function atHouse(data,x,z){
 if(!data)return false
 const sites=data.addresses[Math.floor(x/128)+'_'+Math.floor(z/128)]?.sites
 if(!sites)return false
 return sites.some(q=>{
  const a=x-q.x,b=z-q.z
  return Math.abs(-q.s*a+q.c*b)<q.w*.5+.7&&Math.abs(q.c*a+q.s*b)<q.d*.5+.7
 })
}
// Leave the previous tile untouched when there is no exact source match.
export function swapHouses(decoded,group){
 const {head,vertex,index,wide}=decoded
 if(!group||head.level!==0||head.verts!==group.verts||head.tris!==group.tris)return decoded
 let nv=head.verts,ni=head.tris*3
 for(const {model} of group.sites){
  const {parts:a,shapes}=model
  for(let k=0;k<a.length;k+=stride){
   const p=shapes[a[k]]
   nv+=p[0].length/3;ni+=p[2].length
  }
 }
 const buffer=new ArrayBuffer(nv*24),out=new Uint16Array(buffer),f=new Float32Array(buffer),bytes=new Uint8Array(buffer)
 out.set(new Uint16Array(vertex))
 const indices=nv>65535?new Uint32Array(ni):new Uint16Array(ni)
 indices.set(wide?new Uint32Array(index):new Uint16Array(index))
 let v=head.verts,q=head.tris*3
 const parts=head.parts.slice(),{base,step}=head,sy=head.stepY||step,round=Math.round,abs=Math.abs
 for(const site of group.sites){
  const {model,c,s,x,z,y,runs}=site,{parts:a,shapes}=model
  const sw=site.w/model.w,sd=site.d/model.d
  // Mirror the winding too: the measured frontage runs from right to left.
  for(const [start,len] of runs){
   if((start+len)*3>head.tris*3)return decoded
   for(let j=start*3;j<(start+len)*3;j+=3)indices[j+1]=indices[j+2]=indices[j]
  }
  const cell=((Math.floor(z/32)&3)*4+(Math.floor(x/32)&3)),box=[x-14,y-(site.foot||1),z-14,x+14,y+15,z+14]
  let range
  for(let i=0;i<a.length;i+=stride){
   const [p,n,ix]=shapes[a[i]],mat=a[i+1],detail=a[i+2],k=i+6
   const cls=mat===337?2:0,small=detail===2?1:0,cast=cls||small?0:1
   if(!range||cls!==range.cls||range.small!==small){
    range={i0:q,ni:0,v0:v,nv:0,cast,small,cls,cell,box}
    parts.push(range)
   }
   const start=v
   for(let j=0;j<p.length;j+=3){
    const X=p[j]*1e-5,Y=p[j+1]*1e-5,Z=p[j+2]*1e-5
    const A=sw*(a[k]*X+a[k+1]*Y+a[k+2]*Z+a[k+3])*1e-5
    let H=(a[k+7]*X+a[k+8]*Y+a[k+9]*Z+a[k+10])*1e-5
    const B=sd*(a[k+14]*X+a[k+15]*Y+a[k+16]*Z+a[k+17])*1e-5
    if(H<.001&&mat===403)H=-(site.foot||.85)
    const xx=round((x-s*A+c*B-base[0])/step),yy=round((y+H-base[1])/sy),zz=round((z+c*A+s*B-base[2])/step)
    if((xx|yy|zz)>>>16)return decoded
    const o=v*12
    out[o]=xx;out[o+1]=yy;out[o+2]=zz;out[o+3]=group.houseRows?.[mat]??mat
    const nx=n[j],ny=n[j+1],nz=n[j+2]
    const u=(a[k+4]*nx+a[k+5]*ny+a[k+6]*nz)/sw
    const h=a[k+11]*nx+a[k+12]*ny+a[k+13]*nz
    const b=(a[k+18]*nx+a[k+19]*ny+a[k+20]*nz)/sd
    const normal=octEncode(-s*u+c*b,h,c*u+s*b)
    out[o+4]=normal[0];out[o+5]=normal[1]
    const roof=(mat===409||mat===410)&&abs(h)>Math.max(abs(u),abs(b))*.48&&Math.hypot(u,b)>abs(h)*.1
    f[v*6+3]=abs(u)>abs(b)?B:A
    f[v*6+4]=roof?-H*Math.hypot(u,h,b)/Math.max(1,Math.hypot(u,b)):abs(h)>Math.max(abs(u),abs(b))?B:-H
    bytes[o*2+20]=a[i+3];bytes[o*2+21]=a[i+4];bytes[o*2+22]=a[i+5]
    bytes[o*2+23]=mat===337?210:h< -Math.max(abs(u),abs(b))?88:round(Math.min(248,119+Math.max(0,H)*24))
    v++
   }
   if(cls&&!group.noRooms){
    // Local glass coordinates in metres. The dominant horizontal span
    // distinguishes the side elevations from the gables. One stable seed per
    // pane keeps the same room behind both halves of the sash at every angle.
    let low,high
    // Use positions instead of normals at the tiny side faces of the pane.
    let minA=Infinity,maxA=-Infinity,minB=Infinity,maxB=-Infinity
    for(let h=start*12;h<v*12;h+=12){
     const rx=out[h]*step+base[0]-x,rz=out[h+2]*step+base[2]-z
     const u=-s*rx+c*rz,b=c*rx+s*rz
     minA=Math.min(minA,u);maxA=Math.max(maxA,u);minB=Math.min(minB,b);maxB=Math.max(maxB,b)
     const y0=out[h+1]*sy
     if(h===start*12)low=high=y0
     else{low=Math.min(low,y0);high=Math.max(high,y0)}
    }
    const side=maxB-minB>maxA-minA,width=side?maxB-minB:maxA-minA,height=high-low
    if(width>.4&&height>.55){
     const seed=round(83*x+53*z+i*17.19)&255
     for(let h=start;h<v;h++){
      const o=h*12,rx=out[o]*step+base[0]-x,rz=out[o+2]*step+base[2]-z
      const u=-s*rx+c*rz,b=c*rx+s*rz
      const U=side?(minA+maxA>0?b-minB:maxB-b):(minB+maxB>0?maxA-u:u-minA)
      // The offset identifies fitted room apertures in the shared glass shader.
      f[h*6+3]=U-1024;f[h*6+4]=out[o+1]*sy-low
      bytes[o*2+20]=round(width*25.5);bytes[o*2+21]=round(height*25.5);bytes[o*2+22]=seed
     }
    }
   }
   for(let j=0;j<ix.length;j+=3){
    indices[q++]=start+ix[j];indices[q++]=start+ix[j+2];indices[q++]=start+ix[j+1]
   }
   range.ni+=ix.length;range.nv+=v-start
  }
 }
 return {...decoded,head:{...head,parts,verts:nv,tris:ni/3},vertex:buffer,index:indices.buffer,wide:indices.BYTES_PER_ELEMENT===4,changed:group}
}
export function retireParts(sets,group){
 if(!group)return
 for(const site of group.sites)for(const [proto,row] of site.rows){
  const set=sets.find(s=>s.proto===proto)
  if(set&&row<set.count)set.matrix.fill(0,row*12,row*12+9)
 }
}
