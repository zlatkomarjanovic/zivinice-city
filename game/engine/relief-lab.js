import {daylight} from '../daylight.js'
import * as T from 'three'
import {createSurface} from './surface.js'
import {openMaterials} from './material-files.js'
import {reliefRows} from './relief.js'
import {cutStone,masonry} from './masonry.js'
async function run(){
 const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,alpha:true})
 renderer.setSize(512,320)
 document.body.append(renderer.domElement)
 const gl=renderer.getContext(),errors=[]
 renderer.debug.onShaderError=(gl,p,v,f)=>{errors.push([gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join(' '))}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1.6,.01,60)
 const sun=new T.DirectionalLight(0xffedd8,3)
 sun.position.set(-2,1,1);scene.add(sun,new T.HemisphereLight(0xddeeff,0x997755,.8))
 const load=async file=>new Uint8Array(await (await fetch('/mat/'+file)).arrayBuffer())
 const lib=await openMaterials({T,renderer,load})
 const count=reliefRows(lib.doc,lib.table.image.data),cells=lib.table.image.data
 // Mask only the four relief bits. The snow and rain field must stay constant.
 const reliefMask=15*131072
 const rows=['brick_red','paver_slab','asphalt_worn'].map(n=>lib.doc.rows.find(r=>r.scan===n&&(cells[16*r.id+8]&reliefMask)!==0))
 lib.want(rows.map(r=>[r.layer,0]))
 for(let i=0;i<200&&lib.busy();i++){lib.step(5e6);await new Promise(r=>setTimeout(r,10))}
 function plane(i,x,y,z,rot){
  const g=new T.PlaneGeometry(5,4),uv=g.attributes.uv
  for(let j=0;j<4;j++)uv.setXY(j,uv.getX(j)*5,uv.getY(j)*4)
  for(const [k,a,size] of [['mid',[rows[i].id],1],['normal',[0,0],2],['color',[.5,.5,.5,1],4]])g.setAttribute(k,new T.Float32BufferAttribute(Array(4).fill(a).flat(),size))
  const m=new T.Mesh(g);m.position.set(x,y,z);m.rotation.x=rot;scene.add(m);return m
 }
 const planes=[plane(0,0,2,0,0),plane(1,-1.5,0,2,-Math.PI/2),plane(2,3.5,0,2,-Math.PI/2)]
 const blocks=new T.InstancedMesh(cutStone(T,.48,.31,.35),masonry(T,0xb5ac9c),7)
 for(let i=0;i<7;i++)blocks.setMatrixAt(i,new T.Matrix4().makeTranslation(i*.49-1.47,.155,.46))
 scene.add(blocks)
 cam.position.set(1.47,.64,1.36);cam.lookAt(0,.22,.25)
 const buffer=()=>{renderer.render(scene,cam);let b=new Uint8Array(512*320*4);gl.readPixels(0,0,512,320,gl.RGBA,gl.UNSIGNED_BYTE,b);return b}
 const results=[]
 const sky=daylight({T,scene,D:{grid:Array.from({length:421},()=>new Array(421).fill(0)),blocks:[]},mats:{},tex:{},skipDistrict:true},new Uint8Array(768*384*6*4))
 sky.light(blocks.material,'stone')
 for(const profile of ['phone','standard','high']){
  const s=createSurface({T,...lib,profile})
  sky.light(s.opaque,'opaque')
  for(const p of planes)p.material=s.opaque
  const original=rows.map(r=>cells[16*r.id+8])
  rows.forEach(r=>cells[16*r.id+8]&=~reliefMask)
  lib.table.needsUpdate=true
  let flat=buffer()
  rows.forEach((r,i)=>cells[16*r.id+8]=original[i])
  lib.table.needsUpdate=true
  let raised=buffer(),delta=0
  for(let j=0;j<flat.length;j+=4)if(Math.abs(flat[j]-raised[j])>2)delta++
  results.push([profile,delta])
 }
 // Hold UVs fixed and switch the horizon test off. Only direct light changes.
 const before=buffer(),mat=planes[0].material,hook=mat.onBeforeCompile
 mat.onBeforeCompile=(s,r)=>{hook.call(mat,s,r);s.fragmentShader=s.fragmentShader.replace('zvVisibility=1.-.84','zvVisibility=1.-.0')}
 mat.defines.QA_NO_SHADE=1;mat.needsUpdate=true
 const noShade=buffer()
 let brighter=0
 for(let j=0;j<before.length;j+=4)if(noShade[j]-before[j]>2)brighter++
 for(const p of planes)p.visible=false
 renderer.setClearColor(0,0)
 const cut=buffer(),stone=blocks.material,old=stone.onBeforeCompile
 stone.onBeforeCompile=(s,r)=>{old.call(stone,s,r);s.fragmentShader=s.fragmentShader.replace('#define ZV_BOUNDED','')}
 stone.defines.QA_NO_EDGE=1;stone.needsUpdate=true
 const uncut=buffer()
 let clipped=0
 for(let j=3;j<cut.length;j+=4)if(cut[j]===0&&uncut[j]>0)clipped++
 const info={count,results,brighter,clipped,errors,gl:gl.getError()}
 info.pass=info.count>0&&results[0][1]===0&&results.slice(1).every(([,changed])=>changed>0)&&brighter>0&&clipped>0&&!errors.length&&!info.gl
 const img=new ImageData(512,320)
 for(let j=0;j<320;j++)img.data.set(before.subarray(j*2048,(j+1)*2048),(319-j)*2048)
 const pic=document.createElement('canvas');pic.width=512;pic.height=320
 pic.getContext('2d').putImageData(img,0,0);renderer.domElement.replaceWith(pic)
 document.querySelector('pre').textContent=JSON.stringify(info)
}
run().catch(e=>document.querySelector('pre').textContent=e.stack)
