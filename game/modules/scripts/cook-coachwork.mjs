// Local visual comparisons, relative to Reference. Walk01/t1385.jpg
// shows black door mouldings and a dark rear bumper strip on a light
// hatch. t1408.jpg shows a newer silver hatch with clean flanks, small
// rear reflectors and a darker valance. t1364.jpg shows glass and a
// painted shoulder picking up the sky beside Bingo. Use these for trim
// families only. Fleet/exec-033593b8*.png is a synthetic M4 style sheet,
// not a measured vehicle. All dimensions below come from the meshes.
// Run once when source bodies change. Collect section curves from an
// orthographic depth raster of each packed body, in metres, without tyres.
// The browser needs neither a raycaster nor external assets for the trim.
import {readFileSync,writeFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {fleetGeometry} from './fleet.js'
import {bake} from './m4.js'
const {abs,min,max,round,cos,sin,hypot,PI}=Math
async function load(id){
 const b=readFileSync('../Assets/Kit/car_'+id+'.glb')
 return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')).scene
}
// Grid contains only projected triangle lists. The query hits the actual
// triangle, including the panel camber, rather than the nearest grid point.
function project(geos,axis,sign){
 const a=axis===0?2:0,b=axis===1?2:1,grid=new Map()
 for(const g of geos){
  const {position:p,hub:h}=g.attributes,ix=g.index.array
  for(let i=0;i<ix.length;i+=3){
   const v=ix[i],w=ix[i+1],k=ix[i+2]
   if(h&&h.getY(v)>10)continue
   const points=p.array,stride=p.itemSize
   const X=points[v*stride+a],Y=points[v*stride+b],D=sign*points[v*stride+axis]
   const X1=points[w*stride+a],Y1=points[w*stride+b],D1=sign*points[w*stride+axis]
   const X2=points[k*stride+a],Y2=points[k*stride+b],D2=sign*points[k*stride+axis]
   const den=(X1-X)*(Y2-Y)-(Y1-Y)*(X2-X)
   if(abs(den)<1e-10)continue
   const t={X,Y,D,dx:X1-X,dy:Y1-Y,ex:X2-X,ey:Y2-Y,d1:D1-D,d2:D2-D,inv:1/den,kind:h?h.getW(v)%10:g.userData.trimKind}
   for(let s=Math.floor(min(X,X1,X2)*12),e=Math.floor(max(X,X1,X2)*12);s<=e;s++)
    for(let j=Math.floor(min(Y,Y1,Y2)*12),end=Math.floor(max(Y,Y1,Y2)*12);j<=end;j++){
     const key=s*1024+j
     if(!grid.has(key))grid.set(key,[])
     grid.get(key).push(t)
    }
  }
 }
 return (x,y)=>{
  const list=grid.get(Math.floor(x*12)*1024+Math.floor(y*12))
  if(!list)return null
  let depth=-Infinity,kind
  for(const t of list){
   const q=x-t.X,r=y-t.Y,u=(t.ey*q-t.ex*r)*t.inv,v=(t.dx*r-t.dy*q)*t.inv
   if(u<0||v<0||u+v>1)continue
   const d=t.D+u*t.d1+v*t.d2
   if(d>depth){depth=d;kind=t.kind}
  }
  return depth===-Infinity?null:{depth,kind}
 }
}
const profiles={}
const suv=new Set(['x1','x6','q5','q7','q8','tiguan','tucson','duster'])
const classic=new Set(['zastava','fiat126','jetta','e34','golf2','golf4','felicia','punto','clio','astra','passat'])
const sport=new Set(['bmw4','e46','m4','italia','huracan'])
const heavy=new Set(['van','truck','bus','scania'])
function assemble(model,geos,wheels){
 const lines=profiles[model]=[],isTruck=heavy.has(model),isSUV=suv.has(model),isSport=sport.has(model)
 const sorted=wheels.filter(q=>q.x>0).sort((a,b)=>a.z-b.z),first=sorted[0],last=sorted.at(-1)
 const W=(first.x+last.x)*.5,R=(first.y+last.y)*.5
 // Sweep is clipped at discontinuities. Do not string trim through voids.
 function trace(kind,side,n,get,step,least=3){
  let ps=[]
  const send=()=>{if(ps.length>=least)lines.push([kind,side,...ps.flat().map(k=>round(k*1000))]);ps=[]}
  for(let j=0;j<=n;j++){
   const p=get(j/n),q=ps.at(-1)
   if(!p||q&&hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])>step)send()
   if(p)ps.push(p)
  }
  send()
 }
 for(const sign of [-1,1]){
  const ray=project(geos,0,sign)
  for(const {x,y:r,z} of sorted){
   trace(isSUV?'clad':isSport?'flare':'lip',sign,26,t=>{
    const a=PI*(t*1.17-.085),s=sin(a),c=cos(a)
    for(let dr=.015;dr<.155;dr+=.005){
     const zz=z+c*(r+dr),yy=r+s*(r+dr),hit=ray(zz,yy)
     if(hit&&hit.depth>x+.025&&hit.kind!==1&&hit.kind!==4&&hit.kind!==5){
      const v=ray(zz+.009*c,yy+.009*s)
      if(v&&abs(v.depth-hit.depth)<.022)return [sign*v.depth,yy+.009*s,zz+.009*c]
     }
    }
   },max(.088,r*.271),5)
  }
  const start=first.z+first.y+.15,end=last.z-last.y-.15
  if(!isTruck){
   let rocker=.092
   for(;rocker<.54;rocker+=.006)if(ray((start+end)/2,rocker)?.depth>W+.007)break
   rocker+=.034
   trace(isSport?'skirt':isSUV?'step':'sill',sign,15,t=>{
    const z=start+(end-start)*t,y=rocker+.015*(t-.5)**2,h=ray(z,y)
    if(h&&h.depth>=W*.96&&h.kind!==1)return [sign*h.depth,y,z]
   },(end-start)/15+.009)
   if(classic.has(model)){
    trace('rub',sign,16,t=>{
     const y=R*1.81+.028*t,z=start+(end-start)*t,h=ray(z,y)
     if(h&&h.depth>=W&&h.kind!==1)return [sign*h.depth,y,z]
    },(end-start)/16+.005)
   }
  }else{
   trace('strip',sign,24,t=>{
    const z=start+(end-start)*t,y=R*1.93,h=ray(z,y)
    if(h&&h.depth>W*.9&&h.kind!==1)return [sign*h.depth,y,z]
   },(end-start)/24+.01)
  }
 }
 const rear=project(geos,2,1)
 let base=.122
 const at=W*.51
 for(;base<1.2;base+=.008)if(rear(at,base)?.depth>last.z+R+.18)break
 if(base<1.2){
  const y=base+.071
  trace('valance',1,22,t=>{
   const x=(t-.5)*W*1.84,yy=y+.043*(t-.5)**2,h=rear(x,yy)
   if(h&&h.depth>last.z+R+.12&&[0,2,3].includes(h.kind))return [x,yy,h.depth]
  },W*.134,4)
  for(const sign of [-1,1]){
   trace('reflect',1,6,t=>{
    const x=sign*(.698+t*.205)*W,y=base+(isTruck?.134:.136)+.024*t,h=rear(x,y)
    if(h&&h.depth>last.z+R+.12&&[0,2,3].includes(h.kind))return [x,y,h.depth]
   },.055,5)
  }
 }
 const top=project(geos,1,1)
 if(!isTruck){
  for(const sign of [-1,1]){
   trace('channel',1,17,t=>{
    const x=sign*W*(.59-.09*t),z=first.z-.32+(isSport?1.25:1.04)*t,h=top(x,z)
    if(h&&h.depth>R*1.72&&h.kind===0)return [x,h.depth,z]
   },.082,5)
   if(isSUV&&model!=='x6'&&model!=='q8'){
    trace('gutter',1,18,t=>{
     const x=sign*W*.687,z=-.31+(last.z+.25)*t,h=top(x,z)
     if(h&&h.depth>1.31&&h.kind===0)return [x,h.depth,z]
    },.13,6)
   }
  }
  for(const side of [-1,1]){
   trace('wiper',1,12,t=>{
    const x=W*(side<0?-.84+.78*t:-.017+.78*t)
    for(let z=first.z+.008;z<.25;z+=.008){
     const h=top(x,z)
     if(h?.kind!==1||h.depth<.61)continue
     const u=z+.055+.065*(1-t),k=top(x,u)
     if(k?.kind===1)return [x,k.depth,u]
    }
   },.12,7)
  }
 }
 console.log(model,lines.map(a=>a[0]).join(' '),lines.reduce((sum,row)=>sum+(row.length-2)/3,0))
}
const scene=await load('fleet')
scene.traverse(o=>{
 if(!o.isMesh||!o.name.endsWith('_0'))return
 const g=fleetGeometry(o),h=g.attributes.hub,byWheel=new Map()
 for(let i=0;i<h.count;i++)if(h.getY(i)>10)byWheel.set(h.getZ(i)+','+h.getX(i),{x:h.getX(i)/1000,y:h.getY(i)/1000,z:h.getZ(i)/1000})
 assemble(o.name.slice(0,-2),[g],[...byWheel.values()])
})
const m4=(await load('m4')).getObjectByName('LOD0')
const geos=bake(m4).map(m=>{
 m.geometry.userData.trimKind=m.material.name==='car_paint'?0:m.material.name==='glass_car'?1:2
 return m.geometry
})
assemble('m4',geos,['wheel_FR','wheel_RR'].map(n=>m4.getObjectByName(n).position))
writeFileSync('coachwork-profiles.js','// Body sections in millimetres. Generated by cook-coachwork.mjs.\nexport const sections={\n'+Object.entries(profiles).map(([id,p])=>' '+id+':'+JSON.stringify(p)).join(',\n')+'\n}\n')
