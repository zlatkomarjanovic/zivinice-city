// Small software rasteriser for the trees of the kit. prepare-impostors.mjs uses
// it to photograph every variant for the distance; tree-look.mjs uses it to judge
// a tree in seconds without loading the town. Orthographic, z-buffered, alpha
// tested, no light: the result is albedo, normal, openness and depth per sample.
import {readFileSync} from 'node:fs'
import sharp from 'sharp'

export const LEAF=['linden','plane','maple','birch','oak','beech','poplar','willow','walnut','plum','redplum','apple','spruce','pine','thuja','juniper']
export const COLS=4,ROWS=8

// One level of our own GLB (blender/tree_grow.py): plain accessors, one primitive.
export function readTree(path,lod=0){
 const b=readFileSync(path),jl=b.readUInt32LE(12),doc=JSON.parse(b.toString('utf8',20,20+jl)),bin=b.subarray(28+jl)
 const root=doc.nodes.find(n=>n.name==='LOD'+lod),mesh=doc.meshes[doc.nodes[root.children[0]].mesh].primitives[0]
 const read=i=>{
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],n=a.count*{SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]
  const K={5120:Int8Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  const all=new K(bin.buffer.slice(bin.byteOffset+v.byteOffset,bin.byteOffset+v.byteOffset+v.byteLength))
  if(!v.byteStride)return all.subarray(0,n)
  // Normals are stored as bytes with one byte of padding.
  const out=new Float32Array(n),m=n/a.count;for(let i=0;i<a.count;i++)for(let k=0;k<m;k++)out[i*m+k]=all[i*v.byteStride+k]/127
  return out
 }
 const at=mesh.attributes
 return {pos:read(at.POSITION),nor:read(at.NORMAL),uv:read(at.TEXCOORD_0),crown:at._CROWN===undefined?null:read(at._CROWN),wind:at._WIND===undefined?null:read(at._WIND),idx:read(mesh.indices),
  title:doc.scenes[0].extras?.title,materials:doc.materials.map(m=>m.name)}
}
export function bounds(t){
 let r=0,h=0,low=0
 for(let i=0;i<t.pos.length;i+=3){r=Math.max(r,Math.hypot(t.pos[i],t.pos[i+2]));h=Math.max(h,t.pos[i+1]);low=Math.min(low,t.pos[i+1])}
 return {R:r,H:h,low}
}
// Picture in linear light: colours as floats, alpha 0..1, with a box mip chain.
export async function picture(path,srgb=true){
 const {data,info}=await sharp(path).ensureAlpha().raw({depth:'uchar'}).toBuffer({resolveWithObject:true})
 return chain({w:info.width,h:info.height,d:data},srgb)
}
const LIN=new Float32Array(256).map((_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4})
export const toSRGB=c=>Math.round(255*(c<=.0031308?Math.max(0,c)*12.92:1.055*Math.min(1,c)**(1/2.4)-.055))
export function chain(p,srgb=true){
 const levels=[{w:p.w,h:p.h,d:Float32Array.from(p.d,(v,i)=>srgb&&i%4!==3?LIN[v]:v/255)}]
 for(let l=levels[0];l.w>8;){
  const w=l.w>>1,h=l.h>>1,d=new Float32Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let r=0,g=0,b=0,a=0,s=0
   for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){const k=((y*2+j)*l.w+x*2+i)*4,q=l.d[k+3]+1e-4;r+=l.d[k]*q;g+=l.d[k+1]*q;b+=l.d[k+2]*q;a+=l.d[k+3];s+=q}
   const k=(y*w+x)*4;d[k]=r/s;d[k+1]=g/s;d[k+2]=b/s;d[k+3]=a/4
  }
  l={w,h,d};levels.push(l)
 }
 return levels
}
// view: right, up and towards-the-viewer axes, half sizes of the frame, centre.
// leaves, normals: mip chains of the leaf atlas. barks: list of mip chains.
export function raster(t,{right,up,eye,centre,hw,hh,w,h},{leaves,normals,barks},{cut=.5,depthOnly=false}={}){
 const n=w*h,z=new Float32Array(n).fill(-1e9),alb=depthOnly?null:new Float32Array(n*3),nor=depthOnly?null:new Float32Array(n*3),open=depthOnly?null:new Float32Array(n),kind=depthOnly?null:new Uint8Array(n)
 const sx=w/(2*hw),sy=h/(2*hh),V=t.pos.length/3,P=new Float32Array(V*3)
 for(let i=0;i<V;i++){
  const x=t.pos[i*3]-centre[0],y=t.pos[i*3+1]-centre[1],c=t.pos[i*3+2]-centre[2]
  P[i*3]=(x*right[0]+y*right[1]+c*right[2]+hw)*sx
  P[i*3+1]=(hh-(x*up[0]+y*up[1]+c*up[2]))*sy
  P[i*3+2]=x*eye[0]+y*eye[1]+c*eye[2]
 }
 for(let f=0;f<t.idx.length;f+=3){
  const a=t.idx[f],b=t.idx[f+1],c=t.idx[f+2]
  const ax=P[a*3],ay=P[a*3+1],bx=P[b*3],by=P[b*3+1],cx=P[c*3],cy=P[c*3+1]
  const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
  if(Math.abs(area)<1e-6)continue
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)))
  const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)))
  if(x0>x1||y0>y1)continue
  const layer=t.wind?t.wind[a*4+3]:255,leaf=layer===255
  const ua=t.uv[a*2],va=t.uv[a*2+1],ub=t.uv[b*2],vb=t.uv[b*2+1],uc=t.uv[c*2],vc=t.uv[c*2+1]
  const set=leaf?leaves:barks[layer],base=set[0]
  const texels=Math.abs((ub-ua)*(vc-va)-(vb-va)*(uc-ua))*base.w*base.h
  const m=set[Math.max(0,Math.min(set.length-1,Math.round(.5*Math.log2(texels/Math.abs(area)+1e-9))))]
  const nm=leaf&&normals?normals[Math.max(0,Math.min(normals.length-1,Math.round(.5*Math.log2(texels/16/Math.abs(area)*(normals[0].w*4/base.w)**2+1e-9))))]:null
  // Face normal towards the viewer, tangent along +u, for the leaf normal map.
  let T=null,B=null,N=null
  if(leaf&&!depthOnly){
   const e1=[0,1,2].map(k=>t.pos[b*3+k]-t.pos[a*3+k]),e2=[0,1,2].map(k=>t.pos[c*3+k]-t.pos[a*3+k])
   const du1=ub-ua,dv1=vb-va,du2=uc-ua,dv2=vc-va,det=du1*dv2-du2*dv1||1e-9
   T=[0,1,2].map(k=>(e1[k]*dv2-e2[k]*dv1)/det);B=[0,1,2].map(k=>(e2[k]*du1-e1[k]*du2)/det)
   const tl=Math.hypot(...T)||1,bl=Math.hypot(...B)||1;T=T.map(v=>v/tl);B=B.map(v=>-v/bl)
  }
  const inv=1/area
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const px=x+.5,py=y+.5
   const wa=((bx-px)*(cy-py)-(by-py)*(cx-px))*inv,wb=((cx-px)*(ay-py)-(cy-py)*(ax-px))*inv,wc=1-wa-wb
   if(wa<-1e-5||wb<-1e-5||wc<-1e-5)continue
   const i=y*w+x,d=wa*P[a*3+2]+wb*P[b*3+2]+wc*P[c*3+2]
   if(d<=z[i])continue
   let u=wa*ua+wb*ub+wc*uc,v=wa*va+wb*vb+wc*vc
   u-=Math.floor(u);v-=Math.floor(v)
   const q=(Math.min(m.h-1,v*m.h|0)*m.w+Math.min(m.w-1,u*m.w|0))*4
   if(leaf&&m.d[q+3]<cut)continue
   z[i]=d
   if(depthOnly)continue
   alb[i*3]=m.d[q];alb[i*3+1]=m.d[q+1];alb[i*3+2]=m.d[q+2];kind[i]=leaf?255:1+layer
   let nx=wa*t.nor[a*3]+wb*t.nor[b*3]+wc*t.nor[c*3],ny=wa*t.nor[a*3+1]+wb*t.nor[b*3+1]+wc*t.nor[c*3+1],nz=wa*t.nor[a*3+2]+wb*t.nor[b*3+2]+wc*t.nor[c*3+2]
   if(leaf){
    let l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
    if(nm){
     const k=(Math.min(nm.h-1,v*nm.h|0)*nm.w+Math.min(nm.w-1,u*nm.w|0))*4,X=nm.d[k]*2-1,Y=nm.d[k+1]*2-1,Z=Math.max(.2,nm.d[k+2]*2-1)
     nx=nx*Z+T[0]*X+B[0]*Y;ny=ny*Z+T[1]*X+B[1]*Y;nz=nz*Z+T[2]*X+B[2]*Y
     l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
    }
    // A leaf shows the viewer whichever side it has; both sides are lit alike.
    if(nx*eye[0]+ny*eye[1]+nz*eye[2]<0){nx=-nx;ny=-ny;nz=-nz}
    const C=t.crown,cx1=(wa*C[a*4]+wb*C[b*4]+wc*C[c*4])/127,cy1=(wa*C[a*4+1]+wb*C[b*4+1]+wc*C[c*4+1])/127,cz1=(wa*C[a*4+2]+wb*C[b*4+2]+wc*C[c*4+2])/127
    nx=nx*LEAFY+cx1*CROWN;ny=ny*LEAFY+cy1*CROWN;nz=nz*LEAFY+cz1*CROWN
   }
   const l=Math.hypot(nx,ny,nz)||1
   nor[i*3]=nx/l;nor[i*3+1]=ny/l;nor[i*3+2]=nz/l
   open[i]=t.crown?(wa*t.crown[a*4+3]+wb*t.crown[b*4+3]+wc*t.crown[c*4+3])/127:1
  }
 }
 return {z,alb,nor,open,kind,w,h}
}
// The same shares as in canopy.js: the card in the distance and the tree near by
// must answer the sun alike.
export const CROWN=.62,LEAFY=.60
// Axes for looking at the tree from azimuth az (0 = from +z, turning towards +x) and elevation el.
export function look(az,el){
 const eye=[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)],right=[Math.cos(az),0,-Math.sin(az)]
 return {eye,right,up:[eye[1]*right[2]-eye[2]*right[1],eye[2]*right[0]-eye[0]*right[2],eye[0]*right[1]-eye[1]*right[0]]}
}
