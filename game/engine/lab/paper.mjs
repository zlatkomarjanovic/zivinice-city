// A graphics card made of paper: as much of WebGL 2 and of three's renderer as
// city.js touches, so that the tile manager runs in Node on the real tiles without
// a browser and without waiting for the graphics card. Buffers are kept, every call
// is checked against them, and the draws of a frame can be written down and drawn
// into a plan of the ground (see plan below).
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'

const C={COPY_READ_BUFFER:36662,COPY_WRITE_BUFFER:36663,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,STATIC_DRAW:35044,DYNAMIC_DRAW:35048,VERTEX_ARRAY_BINDING:34229,TRIANGLES:4,CULL_FACE:2884,
 BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,INT:5124,UNSIGNED_INT:5125,FLOAT:5126}
const NAMES=['position','mid','normal','uv','color','instanceMatrix',,,,'instanceColor','instanceOpen']

export function paperRenderer(T,{multi=true}={}){
 const live=new Set(),faults=new Map(),fault=t=>faults.set(t,(faults.get(t)||0)+1)
 const vao=()=>({attr:[],index:null,gone:false}),none=vao()
 let array=null,bound=none,draws=null,lined=false,uniforms=null
 const copy={},target=(t,b)=>{if(t===C.ARRAY_BUFFER)array=b;else if(t===C.ELEMENT_ARRAY_BUFFER)bound.index=b;else copy[t]=b},at=t=>t===C.ARRAY_BUFFER?array:t===C.ELEMENT_ARRAY_BUFFER?bound.index:copy[t]
 const size=t=>t===C.UNSIGNED_INT?4:2
 const note=(type,start,count,many)=>{
  const p=bound.attr[0],i=bound.index
  if(!i||i.gone)return fault('draw without an index buffer')
  if(!p||p.buffer.gone)return fault('draw without vertices')
  if(start+count*size(type)>i.bytes.length)fault('index range outside its buffer')
  if(many!==undefined){const m=bound.attr[5];if(!m||m.buffer.gone)return fault('instances without matrices');if(m.offset+many*64>m.buffer.bytes.length)fault('instances outside their buffer')}
  if(draws&&count)draws.push({position:p.buffer,index:i,type,start,count,many,matrices:bound.attr[5],lined,...uniforms()})
 }
 const gl={...C,
  createBuffer(){const b={bytes:new Uint8Array(0),gone:false};live.add(b);return b},
  deleteBuffer(b){if(!b)return;if(b.gone)fault('buffer deleted twice');b.gone=true;b.bytes=new Uint8Array(0);live.delete(b)},
  bindBuffer:target,
  bufferData(t,d){const b=at(t);if(!b)return fault('data for no buffer');b.bytes=typeof d==='number'?new Uint8Array(d):new Uint8Array(ArrayBuffer.isView(d)?d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength):d.slice(0))},
  bufferSubData(t,o,d,from=0,n=d.length-from){const b=at(t),k=d.BYTES_PER_ELEMENT;if(!b||o+n*k>b.bytes.length)return fault('part written outside its buffer');b.bytes.set(new Uint8Array(d.buffer,d.byteOffset+from*k,n*k),o)},
  getBufferSubData(t,o,d){const b=at(t);if(!b||b.gone||o+d.byteLength>b.bytes.length)return fault('read outside a buffer');new Uint8Array(d.buffer,d.byteOffset,d.byteLength).set(b.bytes.subarray(o,o+d.byteLength))},
  createVertexArray:vao,deleteVertexArray(v){v.gone=true},
  bindVertexArray(v){if(v?.gone)fault('deleted vertex array bound');bound=v||none},
  getParameter:p=>p===C.VERTEX_ARRAY_BINDING?bound===none?null:bound:null,
  enableVertexAttribArray(){},vertexAttribDivisor(){},enable(){},disable(){},
  vertexAttribPointer(l,n,type,normal,stride,offset){bound.attr[l]={buffer:array,stride,offset}},
  drawElements:(m,n,type,start)=>note(type,start,n),drawElementsInstanced:(m,n,type,start,many)=>note(type,start,n,many)
 }
 const ranged={multiDrawElementsWEBGL(m,counts,a,type,starts,b,n){for(let k=0;k<n;k++)note(type,starts[b+k],counts[a+k])}}
 // One program per material. The uniform objects keep the last value they were given.
 let ids=0
 const props=new WeakMap(),program=()=>{
  const map={};for(const k of ['zvTile','zvRise','zvFade','zvBand','zvEye','zvOrigin','modelMatrix','modelViewMatrix','normalMatrix'])map[k]={v:null,setValue(_,v){this.v=v.toArray?v.toArray():v}}
  const attributes={};NAMES.forEach((n,location)=>attributes[n]={location})
  return {id:++ids,isReady:()=>true,getUniforms:()=>({map}),getAttributes:()=>attributes,map}
 }
 let running=null
 uniforms=()=>({tile:running.map.zvTile.v,rise:running.map.zvRise.v,fade:running.map.zvFade.v,band:running.map.zvBand.v})
 const renderer={
  getContext:()=>gl,domElement:new EventTarget(),coordinateSystem:T.WebGLCoordinateSystem,info:{update(){}},
  extensions:{has:n=>n==='WEBGL_multi_draw'&&multi,get:n=>n==='WEBGL_multi_draw'&&multi?ranged:null},
  state:{setPolygonOffset(on){lined=!!on}},
  properties:{get(m){let p=props.get(m);if(!p)props.set(m,p={programs:new Map()});return p}},
  getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,setRenderTarget(){},
  compile(o){o.traverse(x=>{const p=renderer.properties.get(x.material);if(!p.currentProgram){p.currentProgram=program();p.programs.set('',p.currentProgram)}})},
  // The order of three: the culling hook, then the after-draw hook of every visible mesh.
  render(scene,camera){
   camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
   const walk=o=>{if(!o.visible)return;if(o.isLOD)o.update(camera);if(o.isMesh){running=renderer.properties.get(o.material).currentProgram;o.onAfterRender(renderer,scene,camera,o.geometry,o.material,null)}for(const c of o.children)walk(c)}
   walk(scene)
  },
  shadow(scene,camera,lamp){
   lamp.updateMatrixWorld();lamp.matrixWorldInverse.copy(lamp.matrixWorld).invert()
   const walk=o=>{if(!o.visible)return;if(o.isMesh&&o.castShadow&&!(o.isInstancedMesh&&!o.count)){running=renderer.properties.get(o.customDepthMaterial).currentProgram;o.onAfterShadow(renderer,o,camera,lamp,o.geometry,o.customDepthMaterial,null)}for(const c of o.children)walk(c)}
   walk(scene)
  }
 }
 return {renderer,gl,faults,get bytes(){let n=0;for(const b of live)n+=b.bytes.length;return n},get buffers(){return live.size},
  record(f){draws=[];try{f();return draws}finally{draws=null}}}
}

// Files of a cooked town, unzipped here because Node's stream is slow.
export const reader=(folder,unzip=true)=>async path=>{
 let b;try{b=readFileSync(resolve(folder,path))}catch{throw Object.assign(Error('HTTP 404'),{status:404})}
 if(unzip&&b[0]===0x1f&&b[1]===0x8b)b=gunzipSync(b)
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}

// The ground seen from straight above, one byte per square of s metres. The four low
// bits stand for four values of the dissolve noise: 15 means that a pixel there is
// drawn whatever its noise value is, less means a hole for some of them.
const NOISE=[.1,.35,.6,.85]
export function plan(x,z,half,s){
 const n=Math.ceil(2*half/s),cell=new Uint8Array(n*n)
 function triangle(ax,az,bx,bz,cx,cz,bits){
  const x0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-x+half)/s-.5)),x1=Math.min(n-1,Math.floor((Math.max(ax,bx,cx)-x+half)/s-.5)),z0=Math.max(0,Math.ceil((Math.min(az,bz,cz)-z+half)/s-.5)),z1=Math.min(n-1,Math.floor((Math.max(az,bz,cz)-z+half)/s-.5))
  if(x1<x0||z1<z0)return
  const area=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);if(Math.abs(area)<1e-6)return
  const g=Math.sign(area)
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const k=j*n+i;if((cell[k]&bits)===bits)continue
   const u=x-half+(i+.5)*s,v=z-half+(j+.5)*s
   if(g*((bx-ax)*(v-az)-(bz-az)*(u-ax))>=-1e-6&&g*((cx-bx)*(v-bz)-(cz-bz)*(u-bx))>=-1e-6&&g*((ax-cx)*(v-cz)-(az-cz)*(u-cx))>=-1e-6)cell[k]|=bits
  }
 }
 // anchor: the common origin that zvTile counts from.
 function add(draws,anchor){
  for(const d of draws){
   if(d.many!==undefined)continue
   let bits=0;NOISE.forEach((v,k)=>{if(!d.fade||v>=d.fade[0]&&v<1-d.fade[1])bits|=1<<k})
   if(!bits)continue
   const p=new Uint16Array(d.position.bytes.buffer),wide=d.type===C.UNSIGNED_INT,q=wide?new Uint32Array(d.index.bytes.buffer):new Uint16Array(d.index.bytes.buffer),a=d.start/(wide?4:2),[ox,,oz,step]=d.tile
   const X=k=>p[k*12]*step+ox+anchor[0],Z=k=>p[k*12+2]*step+oz+anchor[1]
   for(let k=a;k<a+d.count;k+=3)triangle(X(q[k]),Z(q[k]),X(q[k+1]),Z(q[k+1]),X(q[k+2]),Z(q[k+2]),bits)
  }
 }
 return {n,cell,add,triangle}
}

// Which cells of the town a camera really sees, from a depth picture of w x h pixels.
// The cull of city.js has to have run for this camera. Returns pixels per cell as a map
// from 'tile number * 16 + cell' to a count, glass and signs in front count as well.
// where is one pixel of each cell: x and y in the picture from -1 to 1, metres ahead.
// closed is opaque() of cook/solid.mjs: glass with a painted room and placed windows and
// doors then cover what is behind them, as they do in the game.
export function sight(city,camera,T,closed=[new Set(),[]],w=960,h=540){
 const [rooms,kinds]=closed,depth=new Float32Array(w*h).fill(1e9),id=new Int32Array(w*h).fill(-1),M=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,seen=new Map(),given=new Map(),points=new Map(),o=camera.position,NEAR=.1,cut=new Float64Array(12)
 const project=t=>{
  let S=points.get(t);if(S)return S
  const p=new Uint16Array(t.vb.bytes.buffer),e=t.matrix.elements;S=new Float64Array(p.length/4);points.set(t,S)
  for(let i=0,k=0;i<p.length;i+=12,k+=3)place(S,k,p[i]*e[0]+e[12],p[i+1]*e[5]+e[13],p[i+2]*e[0]+e[14])
  return S
 }
 function place(S,k,X,Y,Z){const q=M[3]*X+M[7]*Y+M[11]*Z+M[15];S[k]=M[0]*X+M[4]*Y+M[8]*Z+M[12];S[k+1]=M[1]*X+M[5]*Y+M[9]*Z+M[13];S[k+2]=q}
 function triangle(S,A,B,C,key,solid){
  const n=(S[A+2]>=NEAR)+(S[B+2]>=NEAR)+(S[C+2]>=NEAR);if(!n)return
  if(n===3)return flat(S,A,B,C,key,solid)
  // A wall beside the eye reaches behind it: cut it at the picture plane.
  let m=0;const E=[A,B,C]
  for(let k=0;k<3;k++){
   const a=E[k],b=E[(k+1)%3],i=S[a+2]>=NEAR,j=S[b+2]>=NEAR
   if(i){cut[m++]=S[a];cut[m++]=S[a+1];cut[m++]=S[a+2]}
   if(i!==j){const f=(NEAR-S[a+2])/(S[b+2]-S[a+2]);cut[m++]=S[a]+(S[b]-S[a])*f;cut[m++]=S[a+1]+(S[b+1]-S[a+1])*f;cut[m++]=NEAR}
  }
  flat(cut,0,3,6,key,solid);if(m===12)flat(cut,0,6,9,key,solid)
 }
 function flat(S,A,B,C,key,solid){
  const X=k=>(S[k]/S[k+2]*.5+.5)*w,Y=k=>(S[k+1]/S[k+2]*.5+.5)*h,ax=X(A),ay=Y(A),bx=X(B),by=Y(B),cx=X(C),cy=Y(C),area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<1e-9)return
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5)),ia=1/S[A+2],ib=1/S[B+2],ic=1/S[C+2]
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const u=i+.5,v=j+.5,wa=((bx-u)*(cy-v)-(by-v)*(cx-u))/area,wb=((cx-u)*(ay-v)-(cy-v)*(ax-u))/area,wc=1-wa-wb;if(wa<0||wb<0||wc<0)continue
   const d=1/(wa*ia+wb*ib+wc*ic),o=j*w+i
   if(solid){if(d<depth[o]){depth[o]=d;id[o]=key}}else if(d<depth[o])seen.set(key,(seen.get(key)||0)+1)
  }
 }
 const three=new Float64Array(9)
 for(const t of city.tiles)if(kinds.length&&t.level===0&&t.shown&&t.sets&&t.here<90)for(const s of t.sets){
  const l=kinds[s.proto],m=s.matrix;if(!l?.length)continue
  for(let r=0;r<s.count*12;r+=12){
   if(Math.hypot(m[r+9]-o.x,m[r+11]-o.z)>90)continue
   for(let k=0;k<l.length;k+=9){for(let c=0;c<9;c+=3){const x=l[k+c],y=l[k+c+1],z=l[k+c+2];place(three,c,m[r]*x+m[r+3]*y+m[r+6]*z+m[r+9],m[r+1]*x+m[r+4]*y+m[r+7]*z+m[r+10],m[r+2]*x+m[r+5]*y+m[r+8]*z+m[r+11])}triangle(three,0,3,6,-2,true)}
  }
 }
 for(const solid of [true,false])city.tiles.forEach((t,n)=>{
  if(!t.shown||!t.mask||!t.list)return
  const S=project(t),q=t.wide===4?new Uint32Array(t.ib.bytes.buffer):new Uint16Array(t.ib.bytes.buffer),p=new Uint16Array(t.vb.bytes.buffer)
  for(const L of t.list)for(let r=L[1];r<L[2];r++){
   const c=t.flag[r*4];if(!(t.mask>>c&1)||t.flag[r*4+1]&&!(t.near>>c&1))continue
   const key=n*16+c,a=t.part[r*2],end=a+t.part[r*2+1];if(solid)given.set(key,(given.get(key)||0)+(end-a)/3)
   for(let k=a;k<end;k+=3)if((L[0]===0||L[0]===2&&rooms.has(p[q[k]*12+3]))===solid)triangle(S,q[k]*3,q[k+1]*3,q[k+2]*3,key,solid)
  }
 })
 const where=new Map();id.forEach((k,o)=>{if(k<0)return;seen.set(k,(seen.get(k)||0)+1);if(!where.has(k))where.set(k,[(o%w+.5)/w*2-1,((o/w|0)+.5)/h*2-1,depth[o]])})
 return {seen,given,where}
}
