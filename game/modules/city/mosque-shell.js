// Bake a physical opening into the near GLB copy only. Preserve UVs and normals,
// including triangles that span the entire aperture. No transparent sorting or
// fragment discard. The library and other materials using kit data stay intact.
export const angle=.354+Math.PI/4, c=Math.cos(angle),s=Math.sin(angle)
export const site=(u,v)=>[115.63+c*u+s*v,-305.72-s*u+c*v]
export const local=(x,z)=>[c*(x-115.63)-s*(z+305.72),s*(x-115.63)+c*(z+305.72)]
// Convex cut confined to the inside of the drum. In particular keep the
// edges of the bridges to both minarets and the outer copper skin intact.
const drum=Array.from({length:32},(_,i)=>{
 const a=i*Math.PI/16,x=Math.sin(a),z=Math.cos(a)
 return p=>8.765-p[0]*x-p[2]*z
})
const gate=[-1.26,1.26,3.86,6.028,-20,-6.4]
const lights=[-9.58,9.58,4.28,5.73,-6.76,6.76]
// Remove the old stair, seven caps and the ring in front of the main drum.
const stair=[-8.32,8.32,-1.15,10.61,-22,-9.91]
export function aperture(T,g){
 const a=g.attributes,index=g.index?.array
 if(!index||!a.uv)return g
 const coords=a.position
 const points=new Array(coords.count)
 for(let i=0;i<coords.count;i++){
  let x=coords.getX(i),z=coords.getZ(i)
  points[i]=[c*x-s*z,coords.getY(i),s*x+c*z]
 }
 const attrs=['position','normal','uv']
 const out=[],extra=[]
 function vertex(i){
  return [...points[i],...attrs.flatMap(k=>Array.from(a[k].array.subarray(i*a[k].itemSize,(i+1)*a[k].itemSize))),i]
 }
 function clip(poly,rect,radial=false){
  const pieces=[]
  for(let i=0;i<(radial?34:6);i++){
   const ax=i>>1,sign=i%2?-1:1
   const gap=radial?(i===0?p=>p[1]-3.881:i===1?p=>10.17-p[1]:drum[i-2]):p=>sign*(p[ax]-rect[i])
   const inside=[],outside=[]
   let v=poly.at(-1),d=gap(v)
   for(const w of poly){
    const e=gap(w)
    if((d<0)!==(e<0)){
     const m=v.map((x,j)=>x+(w[j]-x)*d/(d-e));m[11]=-1
     inside.push(m);outside.push(m)
    }
    ;(e<0?outside:inside).push(w);v=w;d=e
   }
   if(outside.length>=3)pieces.push(outside)
   if(inside.length<3)break
   poly=inside
  }
  return pieces
 }
 function id(p){
  if(p[11]<0){p[11]=points.length+extra.length;extra.push(p)}
  return p[11]
 }
 let changed=false
 for(let i=0;i<index.length;i+=3){
  const j=index[i],k=index[i+1],l=index[i+2],p=points[j],q=points[k],r=points[l]
  const intersects=b=>![0,1,2].some(d=>Math.min(p[d],q[d],r[d])>=b[2*d+1]||Math.max(p[d],q[d],r[d])<=b[2*d])
  const door=intersects(gate),room=intersects([-8.81,8.81,3.881,10.17,-8.81,8.81])&&(!drum.some(gap=>gap(p)<=0&&gap(q)<=0&&gap(r)<=0)),landing=intersects(stair),windowBay=intersects(lights)
  if(!door&&!room&&!landing&&!windowBay){out.push(j,k,l);continue}
  changed=true
  let polygons=[[vertex(j),vertex(k),vertex(l)]]
  if(room)polygons=polygons.flatMap(t=>clip(t,null,true))
  if(door)polygons=polygons.flatMap(t=>clip(t,gate))
  if(windowBay)polygons=polygons.flatMap(t=>clip(t,lights))
  if(landing)polygons=polygons.flatMap(t=>clip(t,stair))
  for(const t of polygons)for(let j=2;j<t.length;j++)out.push(id(t[0]),id(t[j-1]),id(t[j]))
 }
 if(!changed)return g
 const result=new T.BufferGeometry()
 let pos=3
 for(const key of attrs){
  const n=a[key].itemSize
  const v=new Float32Array((points.length+extra.length)*n)
  v.set(a[key].array)
  extra.forEach((p,i)=>v.set(p.slice(pos,pos+n),(points.length+i)*n))
  result.setAttribute(key,new T.BufferAttribute(v,n));pos+=n
 }
 result.setIndex(out)
 return result
}
export function openMosque(city){
 const model=city.scene.getObjectByName('landmark_islamski_centar')
 const lod=model?.children.find(o=>o.isLOD)
 if(!lod)return false
 for(const sign of model.children[1].children)if(sign.position.x< -16&&sign.position.z< -6)sign.visible=false
 const {T}=city
 for(const {object} of lod.levels)object.traverse(m=>{
  if(!m.isMesh)return
  const old=m.material
  // The contiguous roof over the retail wing replaces both baked LOD caps.
  if(old.name==='roof_tile_red'||old.name==='metal_galvanized'){m.visible=false;return}
  if(old.name==='metal_painted'&&[0x5c9783,0x3e7461].includes(old.color.getHex())){
   const seam=old.color.getHex()===0x3e7461
   const finish=new T.MeshStandardMaterial({color:seam?0x30594f:0x749c80,metalness:seam?.39:.22,roughness:.57,
    normalMap:old.normalMap,normalScale:new T.Vector2(.22,.22)})
   finish.customProgramCacheKey=()=> 'patina4'
   finish.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 oxide;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\noxide=position;')
    shader.fragmentShader='varying vec3 oxide;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     // Blender orbit splat median green at 9..21 m, normalized by .554.
     // Restrict the fixed contribution to contact tones beneath the saddle.
     float h=clamp((oxide.y-9.)*.5,0.,6.);
     float profile[7]=float[7](.913,.962,.976,.995,1.,.95,.436);
     int k=min(int(h),5);
     float saddle=1.-smoothstep(.5,2.1,abs(dot(oxide.xz,vec2(.90839,.4181))));
     diffuseColor.rgb*=mix(1.,mix(profile[k],profile[k+1],fract(h)),.45*saddle);
     float ang=atan(oxide.z,oxide.x);
     float run=.5+.27*sin(83.*ang)+.14*cos(227.*ang)+.08*sin(459.*ang);
     float rear=smoothstep(-4.,3.,dot(oxide.xz,vec2(.90839,.4181)));
     float stain=.5+.5*sin(11.*ang+sin(47.*ang)+oxide.y*.7+sin(oxide.y*2.+39.*ang));
     float streak=1.-smoothstep(6.9,8.5+run*6.+rear*(5.8+7.*stain),oxide.y);
     float seams=fract(ang*8.9126768);
     float runoff=1.-smoothstep(.016,.14,abs(seams-.5));
     float deposit=streak*(.48+.31*run+.21*runoff);
     diffuseColor.rgb*=mix(vec3(1.13,1.08,.97),vec3(.095,.14,.145),deposit);
     diffuseColor.rgb*=.91+.16*stain+.1*run;
     diffuseColor.rgb*=1.-.25*runoff*(1.-smoothstep(15.,21.,oxide.y));
    `)
   }
   m.material=finish
  }
  if(old.name==='concrete_weathered'&&old.color.getHex()===0xd9d6ce&&city.pbr?.has(old.name)){
   m.material=city.pbr.get(old.name,{color:0xe3dfd6,scale:1.87,normalScale:.52,detail:.8,macro:1.23,side:old.side})
  }
  if(old.name==='glass'||old.name==='glass_dark'){
   if(city.pbr?.has(old.name)){
    m.material=city.pbr.get(old.name,{color:old.name==='glass'?0x56727b:0x203643,roughness:.135,metalness:.51,envMapIntensity:1.58,opacity:old.name==='glass'?.68:.91,side:old.side})
   }else{
   m.material=old.clone()
   m.material.color.setHex(old.name==='glass'?0x42677a:0x234659)
   m.material.roughness=.18
   m.material.metalness=.32
   m.material.envMapIntensity=1.28
   }
  }
  m.geometry=aperture(T,m.geometry)
  if(old.name?.split('|')[0]==='leaf_litter')m.visible=false
 })
 return true
}
