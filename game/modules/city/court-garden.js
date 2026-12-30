import {fountainBeds} from './fountain-beds.js'
import {thinLeaves} from './foliage.js'
import {plantMounds} from './mounds.js'
import {shrubField} from './shrubs.js'
import {courtAt} from './sebilj-site.js'
const {sin,cos,sqrt,PI}=Math

// Small, folded leaf blades on tapering sprays. Vary the branch spread and
// crown outline by height. No billboard planes turn with the camera.
function shrub(T,style,close){
 let seed=7783+style*215
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const p=[],rgb=[],ix=[],up=new T.Vector3(0,1,0)
 const palette=[0x38542e,0x527039,0x759044,0x809245,0x4a6838,0x607d43,0x344c2a]
 function vertex(a,c,k){
  p.push(a.x,a.y,a.z);rgb.push(c.r*k,c.g*k,c.b*k)
 }
 function leaf(a,t,l,w,bend,c,k){
  const base=p.length/3
  const side=new T.Vector3(-sin(t),0,cos(t)).multiplyScalar(w)
  const stem=new T.Vector3(cos(t)*l,bend,sin(t)*l)
  const mid=a.clone().addScaledVector(stem,.47)
  const b=a.clone().add(stem)
  vertex(a,c,k*.54);vertex(mid.clone().add(side),c,k*.75)
  vertex(b,c,k*1.15);vertex(mid.clone().sub(side),c,k*.88)
  if(close){
   vertex(mid.addScaledVector(up,w*.51),c,k*1.04)
   for(let i=0;i<4;i++)ix.push(base+i,base+(i+1)%4,base+4)
  }else ix.push(base,base+1,base+2,base,base+2,base+3)
 }
 const woody=new T.Color(0x705239)
 const tall=style===1,grass=style===2
 const branches=grass?84:close?116:49
 for(let i=0;i<branches;i++){
  const t=i*2.39996+rnd()*.29,m=(i+.5)/branches,r=.89+.18*rnd()
  if(grass){
   const a=new T.Vector3(.112*sqrt(m)*cos(t),0,.112*sqrt(m)*sin(t))
   leaf(a,t,.142*m,.007+.009*rnd(),(.37-.149*m)*r,new T.Color(i%4?0x91a354:0xc3ae63),.69+.54*rnd())
   continue
  }
  const reach=r*(tall?.349*Math.pow(1-m,.61):.424*sqrt(1-(m-.38)**2*1.94))
  const h=.074+(tall?1.63:.819)*m*r
  const end=new T.Vector3(reach*cos(t),h,reach*sin(t))
  const start=new T.Vector3(.032*cos(t),h*.34,.032*sin(t))
  if(close){
   const j=p.length/3
   vertex(start,woody,.43);vertex(start.add(new T.Vector3(-.015*sin(t),0,.015*cos(t))),woody,.62)
   vertex(end,woody,.85);ix.push(j,j+1,j+2)
  }
  const count=close?11:6
  for(let j=0;j<count;j++){
   const f=(j+rnd())/count,dir=t+j*2.39996
   const a=end.clone().lerp(start,.58*(1-f))
   const s=(.65+.57*rnd())*(close?1:1.41)
   const hue=new T.Color(palette[Math.floor(rnd()*palette.length)])
   if(tall)hue.lerp(new T.Color(0x224738),.38)
   leaf(a,dir,(tall?.063:.094)*s,(tall?.021:.034)*s,(tall?.13:.077)*s*(rnd()+.34),hue,(.37+.73*f)*(.68+.39*m))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

export function livingBeds(city){
 const {T,scene,D,ground}=city,rows=[[],[],[]]
 const plant=(style,x,y,z,size,rotation,near=20)=>rows[style].push([x,y,z,size,rotation,near])
 fountainBeds(city,plant)
 for(const bed of [...(D.campusBeds||[]),...(D.arcadeBeds||[]),...(D.parkGrasses||[])])plant(...bed,9)
 for(const [s,v] of [[54.6,10.2],[110,4],[129,-9.79],[116.75,-8.64],[133.93,3.96]]){
  const y=ground(...courtAt(s,v))+(s===116.75||s===133.93?.852:.823)
  for(let j=-2;j<=2;j++){
   const [x,z]=courtAt(s+j*.903,v+.051*sin(j*13+s))
   plant(j===0&&s!==116.75&&s!==133.93?1:0,x,y,z,.87+.15*cos(j*8+s),s+j)
  }
  for(let j=0;j<14;j++){
   const [x,z]=courtAt(s-2.04+j*.313,v+(j%2?-.382:.372))
   plant(2,x,y,z,.76+.24*sin(j+s),j*2.31)
  }
 }
 for(const [x,y,z,w] of D.courtBeds||[]){
  plant(0,x,y,z,w,x+z)
  for(let j=0;j<6;j++)plant(2,x+.321*cos(j*PI/3),y,z+.321*sin(j*PI/3),.72,j*2.1)
 }
 // Leaves of the tree pictures in real shapes (shrubs.js). What stands below is for a kit without them.
 const field=shrubField(city,'Bulevar · grmlje')
 rows.forEach((list,style)=>{for(const [x,y,z,s,t] of list){
  const v=Math.abs(sin(x*7.31+z*3.17)*913.7)%1
  if(style===1)field.add('thuja',x,y,z,s*1.86,t)
  else if(style===2)field.add('sedge',x,y,z,s*.50,t)
  else{const kind=v<.5?'buxus':v<.68?'laurel':v<.86?'spirea':'barberry';field.add(kind,x,y,z,s*(kind==='laurel'?1.05:.94),t,kind==='spirea'?.92:1.04)}
 }})
 const leafy=field.finish(),mounds=leafy&&plantMounds(city);if(leafy)return (x,z,alt)=>{leafy(x,z,alt);mounds?.(x,z,alt)}
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.782,side:T.DoubleSide,envMapIntensity:.37})
 mat.customProgramCacheKey=()=> 'courtyardLeaves2'
 mat.onBeforeCompile=shader=>{
  thinLeaves(T,shader,false)
  shader.uniforms.bedTime=scene.userData.surfaceTime||{value:0}
  shader.vertexShader='uniform float bedTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float leafPhase=instanceMatrix[3].x*.68+instanceMatrix[3].z*.08;
   float gust=sin(bedTime*1.63+leafPhase)+.34*sin(bedTime*3.77+position.y*3.7+leafPhase);
   transformed.xz+=vec2(.009,.004)*gust*max(0.,position.y);
  `)
 }
 // Shared mesh per species and detail tier. Repack only at a distance
 // transition. The high geometry never draws on the other side of the square.
 const stages=rows.map((list,style)=>{
  const matrix=list.map(([x,y,z,s,t])=>new T.Matrix4().makeRotationY(t).scale(new T.Vector3(s,s,s)).setPosition(x,y,z))
  const tiers=(style===2?[false]:[true,false]).map(close=>{
   const mesh=new T.InstancedMesh(shrub(T,style,close),mat,list.length)
   mesh.name='Bulevar · '+['Šimšir','Tuja','Šaš'][style]+(close?' · blizu':'')
   mesh.receiveShadow=true;mesh.castShadow=close
   mesh.visible=false;mesh.count=0;scene.add(mesh);return mesh
  })
  const prev=new Int8Array(list.length).fill(-1)
  return (x,z,alt)=>{
   let changed=false
   for(let i=0;i<list.length;i++){
    const [a,,b]=list[i],d=(x-a)**2+(z-b)**2+alt*alt
    const level=style===2?(d<39**2?0:-1):d<(list[i][5]+(prev[i]===0?4:0))**2?0:d<136**2?1:-1
    if(prev[i]!==level){prev[i]=level;changed=true}
   }
   if(!changed)return
   for(const o of tiers)o.count=0
   for(let i=0;i<list.length;i++)if(prev[i]>=0){
    const o=tiers[prev[i]]
    o.setMatrixAt(o.count++,matrix[i])
   }
   for(const o of tiers){
    o.visible=o.count>0
    if(o.visible){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()}
   }
  }
 })
 return (x,z,h=0)=>{for(const stage of stages)stage(x,z,h)}
}