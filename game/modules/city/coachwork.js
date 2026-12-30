import * as T from 'three'
import {sections} from './coachwork-profiles.js'

// Each row describes the visible face, not a flat ribbon. The hidden side
// of the extrusion sinks into the original panel. Width/rise in millimetres.
const metal=[3,178,186,194],rubber=[2,31,35,40],poly=[2,45,48,50],red=[2,157,23,14],body=[0,255,255,255]
const forms={
 lip:[7,5,poly],clad:[17,12,poly],flare:[12,9,body],
 skirt:[20,26,rubber],step:[23,24,poly],sill:[12,9,poly],rub:[20,12,rubber],
 strip:[19,5,metal],valance:[12,11,rubber],reflect:[13,7,red],
 channel:[3,2,rubber],gutter:[11,13,metal],wiper:[8,11,rubber]
}
const empty=()=>({p:[],n:[],t:[],h:[],c:[],i:[],vertices:0,indices:0})
const profile=[[-1,-.81,-1,.07],[-.88,.52,-.9,.436],[-.55,.94,-.18,.984],[.55,.94,.18,.984],[.88,.52,.9,.436],[1,-.81,1,.07]]
const trim=(kind,model)=>kind==='step'||kind==='skirt'||kind==='rub'&&['e34','passat','jetta'].includes(model)
function streetTrim(rows,model){
 let v=0,i=0
 for(const row of rows){
  const strips=trim(row[0],model)||row[0]==='wiper'?2:1,n=(row.length-2)/3
  v+=strips*n*profile.length;i+=strips*(n-1)*(profile.length-1)*6
 }
 return {p:new Float32Array(v*3),n:new Float64Array(v*3),t:new Uint8Array(v*4),h:new Int16Array(v*4),i:new Uint32Array(i),vertices:0,indices:0}
}
const {min,max,hypot}=Math
function shape(model,hero,shift,withColour=hero){
 const rows=sections[model==='police'?'superb':model]||[]
 const shells={black:hero?empty():streetTrim(rows,model),bright:empty(),paint:empty()}
 if(withColour&&!hero)shells.black.c=[]
 for(const [kind,side,...P] of rows){
  const roof=kind==='gutter'||kind==='wiper'||kind==='channel'
  const rear=kind==='valance'||kind==='reflect'
  // Keep the existing independent rear lamps and quad exhaust of the M4.
  if(hero&&rear)continue
  const A=roof?[0,1,0]:rear?[0,0,1]:[side,0,0]
  const n=P.length/3
  function sweep(width,rise,tint,offset=0,base=0){
   const [k,r,g,b]=tint
   const o=!hero? shells.black:k===3?shells.bright:k===0?shells.paint:shells.black
   const start=o.vertices
   // Flank, crown, return. The base is below the shell. Slightly
   // darkened shoulders keep the chamfers legible under diffuse skies.
   const m=profile.length
   o.vertices+=n*m
   for(let j=0;j<n;j++){
    const prev=max(j-1,0)*3,next=min(n-1,j+1)*3
    const x=P[next]-P[prev],y=P[next+1]-P[prev+1],z=P[next+2]-P[prev+2]
    const B=[A[1]*z-A[2]*y,A[2]*x-A[0]*z,A[0]*y-A[1]*x]
    const mag=hypot(...B)||1
    for(let d=0;d<3;d++)B[d]/=mag
    const taper=j===0||j===n-1?.44:1
    for(let l=0;l<m;l++){
     const [u,v,f,a]=profile[l],vtx=start+j*m+l
     const ao=.54+.46*max(v,0)
     for(let d=0;d<3;d++){
      o.p[vtx*3+d]=(P[3*j+d]+(taper*width*u+offset)*B[d]+(base+taper*rise*v)*A[d])*.001+(d===2?shift:0)
      o.n[vtx*3+d]=f*B[d]+a*A[d]
     }
     const at=vtx*4
     o.t[at]=r;o.t[at+1]=g;o.t[at+2]=b;o.t[at+3]=Math.round(255*ao)
     if(hero)o.h.push(0,0,0,k)
     else o.h[at+3]=k
     if(withColour)o.c.push(ao,ao,ao,1)
     if(l+1<m&&j+1<n){
      const p=o.indices
      o.i[p]=vtx;o.i[p+1]=vtx+m;o.i[p+2]=vtx+1;o.i[p+3]=vtx+1;o.i[p+4]=vtx+m;o.i[p+5]=vtx+m+1
      o.indices+=6
     }
    }
   }
  }
  const [width,rise,material]=forms[kind]
  sweep(width,rise,material)
  if(trim(kind,model))
   sweep(kind==='step'?5:2.5,2.5,metal,width*.3,rise*.89)
  if(kind==='wiper')sweep(2.4,2.3,poly,0,10)
 }
 return shells
}

// Append to the same solid range so the trim dents with the car, without
// changing transparent windows, door pivots, instance attributes or draws.
function merge(g,o){
 if(!g||!o.i.length)return
 const n=g.attributes.position.count
 for(const [key,a] of Object.entries(g.attributes)){
  const arr=new a.array.constructor((n+o.p.length/3)*a.itemSize)
  arr.set(a.array)
  const more=new T.BufferAttribute(arr,a.itemSize,a.normalized)
  const data=({position:o.p,normal:o.n,tone:o.t,hub:o.h,color:o.c})[key]
  const size=key==='position'||key==='normal'?3:4
  if(data&&a.itemSize===size&&(!a.normalized||(key==='tone'&&arr instanceof Uint8Array))){
   arr.set(data,n*size)
  }else if(key==='normal'&&a.itemSize===4&&a.normalized&&arr instanceof Int16Array){
   for(let j=0,k=n*4;j<data.length;j+=3,k+=4){
    arr[k]=Math.round(data[j]*32767)
    arr[k+1]=Math.round(data[j+1]*32767)
    arr[k+2]=Math.round(data[j+2]*32767)
   }
  }else for(let j=0;j<o.p.length/3;j++)for(let l=0;l<a.itemSize;l++){
   if(l>=size||!data)continue
   const v=data[j*size+l]
   more.setComponent(n+j,l,key==='tone'&&a.normalized?v/255:v)
  }
  g.setAttribute(key,more)
 }
 const old=g.index.array,insert=g.groups[0]?.count??old.length
 const idx=new (g.attributes.position.count>65535?Uint32Array:Uint16Array)(old.length+o.i.length)
 idx.set(old.subarray(0,insert))
 for(let j=0;j<o.i.length;j++)idx[insert+j]=o.i[j]+n
 idx.set(old.subarray(insert),insert+o.i.length)
 g.setIndex(new T.BufferAttribute(idx,1))
 if(g.groups.length){
  g.groups[0].count+=o.i.length
  for(let i=1;i<g.groups.length;i++)g.groups[i].start+=o.i.length
 }
 g.boundingBox=null;g.boundingSphere=null
 g.userData.coachwork=o.i.length/3
}
export function finishBody(g,model){
 if(g.userData.coachwork)return
 merge(g,shape(model,false,0,!!g.attributes.color).black)
}
export function finishHero(body,model,shift=0){
 const shells=shape(model,true,shift)
 for(const [kind,name] of Object.entries(model==='e46'?{black:'body_black',bright:'body_chrome',paint:'body_paint'}:{black:'liner',bright:'liner_5',paint:'liner_1'})){
  const target=body.children.find(c=>c.isMesh&&c.name===name)
  if(target&&!target.geometry.userData.coachwork)merge(target.geometry,shells[kind])
 }
}
