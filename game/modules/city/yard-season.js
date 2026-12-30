// What grows in the gardens in this season. The tiles of the town hold the raked rows and the bare
// vines, which are there all year. Plants and leaves are drawn live near the player from the world
// clock, so the whole town turns with the year without a new bake.
//   spring  bare rows, then young plants
//   summer  tomato, corn, beans, potato, onion, cabbage, growing until the middle of the season
//   autumn  the same until the frost, then only cabbage and leek
//   winter  bare earth, cabbage and leek in about a quarter of the rows
// Places come from yard-spots-data.js, written by yard-spots.mjs from the plan that is baked.
import {yardBeds,yardVines} from './yard-spots-data.js'
const {floor,hypot,sin,cos,min,max}=Math
const NAMES=['cabbage','tomato','onion','potato','corn','beans'],CELL=48,FAR=100,NEAR=24
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),clamp=v=>max(0,min(1,v))
// crop 0 to 5, own 0 to 1: the row's own number. Returns [model, size] or null for bare earth.
export function growth(crop,{season,progress:p=.5},own=.5){
 const late=own*.12
 if(season==='spring')return p<.18+late?null:['yard_crop_sprout',.6+.9*clamp((p-.18-late)/.8)]
 if(season==='summer')return ['yard_crop_'+NAMES[crop],.5+.5*clamp(p/.45)]
 const stays=crop===0?'yard_crop_cabbage':crop===2?'yard_crop_leek':null
 if(season==='winter')return stays&&own<.75?[stays,.95]:null
 if(stays)return [stays,1]
 return p<(crop===3?.12:.4)+late?['yard_crop_'+NAMES[crop],1]:null
}
export const vineLeaf=({season,progress:p=.5,leaf})=>season==='summer'||season==='spring'&&p>.4||season==='autumn'&&(leaf?.bare??0)<.35
export function seasonYards({T,scene,ground,kit,clock}){
 const cells=new Map(),put=(x,z,o)=>{const k=floor(x/CELL)*4096+floor(z/CELL);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o)}
 const read=(b,i)=>({x:(b[i]|b[i+1]<<8)/8-4000,z:(b[i+2]|b[i+3]<<8)/8-3000,yaw:(b[i+4]|b[i+5]<<8)/65535*2*Math.PI})
 const b=bytes(yardBeds),v=bytes(yardVines)
 for(let i=0;i<b.length;i+=10){
  const q=read(b,i),m=b[i+6]>>4,n=b[i+6]&15,crops=b[i+7]|b[i+8]<<8|b[i+9]<<16,s=sin(q.yaw),c=cos(q.yaw)
  // The same places as in yard-plan.js: u along the house, v away from the street.
  for(let a=0;a<n;a++)for(let e=0;e<m;e++){const u=(e-(m-1)/2)*3.1,w=(a-(n-1)/2)*1.15,x=q.x-c*u+s*w,z=q.z+s*u+c*w,f=sin(x*12.9898+z*78.233)*43758.5453;put(x,z,{x,z,yaw:q.yaw,crop:crops>>a*3&7,own:f-floor(f)})}
 }
 for(let i=0;i<v.length;i+=6){const q=read(v,i);put(q.x,q.z,{...q,vine:true})}
 const root=new T.Group();root.name='Vrtovi po godišnjem dobu';root.userData.live=true;scene.add(root)
 const pools=new Map(),M=new T.Matrix4(),P=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),S=new T.Vector3(),UP=new T.Vector3(0,1,0),gold=new T.Color(0xb9962f)
 function pool(name,lod,need){
  const k=name+'|'+lod;let l=pools.get(k)
  if(!l){l=kit.meshes(name,lod).map(part=>({part,mesh:null,cap:0,own:part.material.color?.clone()}));pools.set(k,l)}
  for(const e of l)if(need>e.cap){
   if(e.mesh){root.remove(e.mesh);e.mesh.dispose()}
   e.cap=max(32,e.cap*2,need);e.mesh=new T.InstancedMesh(e.part.geometry,e.part.material,e.cap);e.mesh.name=name;e.mesh.frustumCulled=false;e.mesh.receiveShadow=true
   e.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(e.mesh)
  }
  return l
 }
 let lx=1e9,lz=1e9,was=''
 function tick(x,z,alt=0){
  root.visible=alt<70;if(!root.visible)return
  const now=clock.now(),state=now.season+floor((now.progress??.5)*40)
  if(state===was&&hypot(x-lx,z-lz)<6)return
  lx=x;lz=z;was=state
  const want=new Map(),leaves=vineLeaf(now),r=Math.ceil(FAR/CELL),I=floor(x/CELL),J=floor(z/CELL)
  for(let i=I-r;i<=I+r;i++)for(let j=J-r;j<=J+r;j++)for(const o of cells.get(i*4096+j)||[]){
   const d=hypot(o.x-x,o.z-z);if(d>FAR)continue
   const g=o.vine?leaves&&['yard_vine_leaf',1]:growth(o.crop,now,o.own);if(!g||!kit.has(g[0]))continue
   const k=g[0]+'|'+(d<NEAR?0:1);if(!want.has(k))want.set(k,[]);want.get(k).push(o,g[1])
  }
  for(const [k,l] of pools)if(!want.has(k))for(const e of l)if(e.mesh)e.mesh.visible=false
  for(const [k,l] of want){
   const [name,lod]=k.split('|'),n=l.length/2
   for(const e of pool(name,+lod,n)){
    for(let i=0;i<n;i++){
     const o=l[i*2],s=l[i*2+1];o.y??=ground(o.x,o.z)-.02
     // Young plants are lower, their rows as long as ever.
     M.compose(V.set(o.x,o.y+(1-s)*.1,o.z),Q.setFromAxisAngle(UP,o.yaw),S.set(1,s,1));e.mesh.setMatrixAt(i,P.multiplyMatrices(M,e.part.matrix))
    }
    e.mesh.count=n;e.mesh.visible=true;e.mesh.instanceMatrix.needsUpdate=true
    // Leaves turn with the trees. These tints belong to the garden plants alone.
    if(e.own&&/vine_leaf|corn|beans/.test(name)&&e.own.g>e.own.r)e.part.material.color.copy(e.own).lerp(gold,.75*(now.season==='autumn'?now.leaf?.turn??0:0))
   }
  }
 }
 return {tick,root}
}
