// The whole material table as a chart: every row on a wall of 2 x 2 m with a floor
// in front of it. It answers to the calls of shot.mjs like the game:
//   node shot.mjs materials "http://127.0.0.1:8783/" "0,0,0,0" "3,1,0,0" --settle=4
// A view is page, scene rows (1) or library (0), 0, 0.
// Query: page=<n> 40 rows each, find=<text> rows by name or class, class=<name>,
// town=1 rows of the scene instead of the library, size=1024|512|256, rgba=1 without
// block compression, minute=<0..1439>, atlas=1 the pages of pictures
import * as T from 'three'
import {createSurface,surfaceGeometry,FLAG} from '../surface.js'
import {supports} from '../surface-arrays.js'
import {openMaterials} from '../material-files.js'
const q=new URLSearchParams(location.search),canvas=document.getElementById('world'),boot=document.getElementById('boot'),names=document.getElementById('names')
const load=async f=>{const r=await fetch('mat/'+f);if(!r.ok)throw Error(f+' '+r.status);return new Uint8Array(await r.arrayBuffer())}
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
renderer.toneMapping=T.AgXToneMapping;renderer.setPixelRatio(1);renderer.shadowMap.enabled=true
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,200)
const sun=new T.DirectionalLight(0xfff0dc,4.4),night={value:0};sun.position.set(-15,11,9);scene.add(sun,sun.target)
// A bright sky above a darker ground, for reflections and shade.
{
 const w=64,h=32,d=new Float32Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=y/(h-1),up=t>.5,i=(y*w+x)*4,k=(t-.5)*2;const c=up?[.42+.35*(1-k)**3,.55+.3*(1-k)**3,.8+.15*(1-k)**3]:[.24,.22,.19];d.set([...c.map(v=>v*(up?1.05:.7)),1],i)}
 const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true
 const p=new T.PMREMGenerator(renderer);scene.environment=p.fromEquirectangular(t).texture;scene.background=new T.Color(.42,.46,.5)
}
const COLS=8,ROWS=5,W=2.35,H=3.1,STEP=1/1024
const oct=n=>{const l=Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2]);let x=n[0]/l,y=n[1]/l;if(n[2]<0){const a=x;x=(1-Math.abs(y))*Math.sign(a||1);y=(1-Math.abs(a))*Math.sign(y||1)}return [Math.round(x*32767),Math.round(y*32767)]}
function patches(list){
 const b=new ArrayBuffer(list.length*4*24),u=new Uint16Array(b),s=new Int16Array(b),f=new Float32Array(b),c=new Uint8Array(b),ix=new Uint32Array(list.length*6)
 list.forEach((p,k)=>{
  for(let v=0;v<4;v++){
   const a=v===1||v===2,t=v>1,o=(k*4+v)*24,q=p.o.map((x,i)=>x+(a?p.a[i]:0)+(t?p.b[i]:0))
   u.set([...q.map(x=>Math.round(x/STEP)),p.id],o/2);s.set(oct(p.n),o/2+4);f.set([(a?1:0)*p.uv[0],(t?1:0)*p.uv[1]],o/4+3);c.set([128,128,128,255],o+20)
  }
  ix.set([0,1,2,0,2,3].map(i=>i+k*4),k*6)
 })
 return surfaceGeometry(T,new Uint8Array(b),ix)
}
let lib,surface,meshes=[],chosen=[]
function build(){
 for(const m of meshes){scene.remove(m);m.geometry.dispose()}meshes=[];names.replaceChildren()
 const text=q.get('find'),cls=q.get('class'),page=+(q.get('page')||0)
 let rows=lib.doc.rows.filter(r=>q.get('town')==='1'?r.name.startsWith('town_'):!r.name.startsWith('town_'))
 // Rows whose scan is not in this cook have nothing to show.
 rows=rows.filter(r=>r.layer>=0||['glass','emissive','plain'].includes(r.class))
 if(text)rows=rows.filter(r=>(r.name+' '+r.class+' '+(r.scan||'')).includes(text));if(cls)rows=rows.filter(r=>r.class===cls)
 chosen=rows.slice(page*COLS*ROWS,(page+1)*COLS*ROWS)
 const parts=[[],[],[],[]]
 chosen.forEach((r,k)=>{
  const x=1+k%COLS*W,y=1+(ROWS-1-(k/COLS|0))*H,F=r.flags,cls=F&FLAG.GLASS?2:r.class==='marking'?3:0
  // Rows that take their uv from the mesh get metres or the whole picture.
  const pic=F&FLAG.ATLAS,bay=F&FLAG.INTERIOR&&!(F&FLAG.GLASS),uv=pic||bay?[1,1]:[2,2]
  if(cls===3||cls===2){const under=lib.row(cls===3?'asphalt_worn':'plain_paint');parts[0].push({o:[x,y,1],a:[2,0,0],b:[0,2,0],n:[0,0,1],uv:[2,2],id:under},{o:[x,y,2.2],a:[2,0,0],b:[0,0,-1.2],n:[0,1,0],uv:[2,1.2],id:under})}
  parts[cls].push({o:[x,y,cls>1?1.03:1],a:[2,0,0],b:[0,2,0],n:[0,0,1],uv,id:r.id},{o:[x,y+(cls>1?.03:0),2.2],a:[2,0,0],b:[0,0,-1.2],n:[0,1,0],uv:pic||bay?[1,.6]:[2,1.2],id:r.id})
 })
 parts.forEach((p,k)=>{if(!p.length)return;const m=new T.Mesh(patches(p),surface[['opaque','cutout','glass','decal'][k]]);m.scale.setScalar(STEP);m.frustumCulled=false;m.renderOrder=k;scene.add(m);meshes.push(m)})
 for(const r of chosen){const s=document.createElement('span');s.textContent=r.name;names.append(s)}
 lib.want([...new Set(chosen.map(r=>r.layer).filter((l,i)=>l>=0&&!(chosen[i].flags&FLAG.ATLAS)))].map(l=>[l,0]))
}
function size(){
 renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight
 const w=COLS*W+.6,h=ROWS*H+.2,d=Math.max(h/2/Math.tan(cam.fov*Math.PI/360),w/2/Math.tan(cam.fov*Math.PI/360)/cam.aspect)
 cam.position.set(.8+w/2-.1,h/2+2.4,d+2);cam.lookAt(.8+w/2-.1,h/2+.35,1.4);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const v=new T.Vector3();[...names.children].forEach((s,k)=>{v.set(2+k%COLS*W,1+(ROWS-1-(k/COLS|0))*H-.02,2.3).project(cam);s.style.left=(v.x*.5+.5)*innerWidth+'px';s.style.top=(.5-v.y*.5)*innerHeight+'px'})
}
function light(m){const dark=m<330||m>1230;night.value=dark?1:0;sun.intensity=dark?.05:4.4;scene.environmentIntensity=dark?.04:.8}
function frame(){requestAnimationFrame(frame);lib.step();renderer.render(scene,cam)}
async function start(){
 const t=performance.now(),compressed=supports(renderer)&&q.get('rgba')!=='1'
 lib=await openMaterials({T,renderer,load,size:+(q.get('size')||1024),compressed})
 surface=createSurface({T,arrays:lib.arrays,table:lib.table,layerLine:lib.layerLine,atlas:lib.atlas,light:{night}})
 zv.first=Math.round(performance.now()-t);light(+(q.get('minute')||760))
 if(q.get('atlas')==='1'){boot.hidden=false}
 build();size();renderer.render(scene,cam)
 const e=renderer.getContext().getError();if(e)console.error('GL error '+e)
 requestAnimationFrame(frame)
 for(let k=0;k<600&&chosen.some(r=>r.layer>=0&&!(r.flags&FLAG.ATLAS)&&lib.level(r.layer)>Math.max(0,Math.log2(1024/lib.arrays.albedo.image.width)));k++)await new Promise(r=>setTimeout(r,50))
 zv.loaded=Math.round(performance.now()-t);boot.hidden=true
}
window.zv={T,scene,cam,renderer,get lib(){return lib},moveTo(page,town){q.set('page',page);town?q.set('town','1'):q.delete('town');build();size()},changeTime:light,test:{place(){},pose(){}},page(n){q.set('page',n);q.delete('town');build();size()},show(o){for(const k of ['page','find','class','town'])q.delete(k);for(const [k,v] of Object.entries(o))q.set(k,v);build();size()}}
addEventListener('resize',size)
start().catch(e=>{console.error(e.stack||e);boot.textContent=String(e)})
