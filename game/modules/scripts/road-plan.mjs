// The plan of the town as the modules really build it, seen straight from above: which surface lies
// on top at every quarter of a metre. For road-surface.py (what is already paved) and for pictures
// of the ground without the game.
//   node heavy.mjs node road-plan.mjs             writes .venv/scratch/plan/plan.json, plan.bin
//   .venv/Scripts/python road-plan.py x z size    a picture of one place, or the list of leftovers
// plan.bin: per row two bytes class each, then one byte height over the terrain in cm (128 = level with it), row by row.
import {writeFileSync,mkdirSync,openSync,writeSync,closeSync} from 'node:fs'
import {full} from './road-state.mjs'
import {kerbOf} from './road-surface.js'
globalThis.breathe??=async()=>{}
const {floor,ceil,min,max,abs,hypot,round}=Math
const X0=-1100,Z0=-1500,X1=960,Z1=1180,S=.25,W=(X1-X0)/S,H=(Z1-Z0)/S
const state=await full(),{T,D,scene}=state,land=state.land
const cls=new Uint16Array(W*H),top=new Int16Array(W*H).fill(-32768),names=[''],ids=new Map([['',0]])
const area=[0]
const kind=o=>{
 const m=Array.isArray(o.material)?o.material[0]:o.material,own=Object.entries(state.mats).find(([,v])=>v===m)?.[0]
 return own?'mat:'+own:((o.name||o.parent?.name||'')+'|'+(m?.name||m?.userData?.cityFinish||m?.color?.getHexString?.()||'')).replace(/[-\d.,]+/g,'#').slice(0,44)
}
const HW=(X1-X0)*2+41,HH=(Z1-Z0)*2+41,heights=new Float32Array(HW*HH).fill(NaN),at=(x,z)=>{const i=max(0,min(HW-1,round((x-X0)*2)+20)),j=max(0,min(HH-1,round((z-Z0)*2)+20)),k=j*HW+i;let h=heights[k];if(h!==h)heights[k]=h=land(X0+(i-20)/2,Z0+(j-20)/2);return h}
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),M=new T.Matrix4()
function face(p,q,r,id){
 const ux=q.x-p.x,uy=q.y-p.y,uz=q.z-p.z,vx=r.x-p.x,vy=r.y-p.y,vz=r.z-p.z
 const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=hypot(nx,ny,nz)
 if(l<1e-7||abs(ny)<.8*l)return
 const x0=min(p.x,q.x,r.x),x1=max(p.x,q.x,r.x),z0=min(p.z,q.z,r.z),z1=max(p.z,q.z,r.z)
 if(x1<X0||x0>X1||z1<Z0||z0>Z1)return
 const mx=(p.x+q.x+r.x)/3,mz=(p.z+q.z+r.z)/3,my=(p.y+q.y+r.y)/3
 if(l<400){const h=my-at(mx,mz);if(h>.7||h<-1.2)return}
 const den=ux*vz-uz*vx
 for(let j=max(0,ceil((z0-Z0)/S-.5));j<=min(H-1,floor((z1-Z0)/S-.5));j++)for(let i=max(0,ceil((x0-X0)/S-.5));i<=min(W-1,floor((x1-X0)/S-.5));i++){
  const x=X0+(i+.5)*S-p.x,z=Z0+(j+.5)*S-p.z,s=(x*vz-z*vx)/den,t=(ux*z-uz*x)/den
  if(s<-1e-6||t<-1e-6||s+t>1.000001)continue
  const y=round((p.y+s*uy+t*vy-at(X0+(i+.5)*S,Z0+(j+.5)*S))*100),k=j*W+i
  if(y>60||y<=top[k])continue
  top[k]=y;cls[k]=id
 }
}
let meshes=0
const box=o=>o.geometry.type==='BoxGeometry'&&o.geometry.parameters?.width===1&&o.geometry.parameters?.height===1
scene.traverse(o=>{
 if(!o.isMesh||!o.geometry?.attributes?.position||o.isSkinnedMesh)return
 for(let p=o;p;p=p.parent)if(p.userData?.gone||p.name?.startsWith('field:'))return
 if(o.isInstancedMesh&&(box(o)||o.count>30000||o.name==='Kerbstones'))return
 if(!o.visible&&o.name!=='Footways')return
 const key=kind(o);let id=ids.get(key);if(id===undefined){ids.set(key,id=names.length);names.push(key)}
 const g=o.geometry,p=g.attributes.position,ix=g.index,n=min(ix?ix.count:p.count,g.drawRange.count===Infinity?1e9:o.name==='Footways'?1e9:g.drawRange.count)
 meshes++
 for(let k=0,m=o.isInstancedMesh?o.count:1;k<m;k++){
  if(o.isInstancedMesh){o.getMatrixAt(k,M);M.premultiply(o.matrixWorld)}else M.copy(o.matrixWorld)
  for(let i=0;i+2<n;i+=3){
   a.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(M);b.fromBufferAttribute(p,ix?ix.getX(i+1):i+1).applyMatrix4(M);c.fromBufferAttribute(p,ix?ix.getX(i+2):i+2).applyMatrix4(M)
   face(a,b,c,id)
  }
 }
})
const count=new Float64Array(names.length);for(const k of cls)count[k]++
const out=new URL('.venv/scratch/plan/',import.meta.url);mkdirSync(out,{recursive:true})
const f=openSync(new URL('plan.bin',out),'w'),row=Buffer.alloc(W*3)
for(let j=0;j<H;j++){for(let i=0;i<W;i++){row.writeUInt16LE(cls[j*W+i],i*2);row[2*W+i]=max(0,min(255,(top[j*W+i]===-32768?-128:top[j*W+i])+128))}writeSync(f,row)}
closeSync(f)
const kerb=kerbOf(D.roads),open=new Set(D.openSites)
writeFileSync(new URL('plan.json',out),JSON.stringify({x:X0,z:Z0,s:S,w:W,h:H,names,area:names.map((_,i)=>round(count[i]*S*S)),
 roads:D.roads.map((r,i)=>[r[0],r[1],r[2],r[3]||'',!!r[4],i]),blocks:D.blocks.filter(q=>!open.has(q[1])).map(([p,id])=>[id,p]),
 poles:(D.poles||[]).map(p=>[p.x,p.z,p.name||p.cls]),props:D.props,trees:D.trees.map(t=>t.slice(0,3)),mouths:kerb.mouths,yard:kerb.yard,walkMouths:D.walkMouths||[],
 crossings:(globalThis.__roadkit?.crossings||[]),circles:D.circles?.length}))
console.log(meshes,'meshes',names.length,'classes');console.log(names.map((n,i)=>[n,round(count[i]*S*S)]).sort((a,b)=>b[1]-a[1]).slice(0,90).map(q=>q.join(' ')).join('\n'))
if(state.complaints.length)console.log('complaints',state.complaints)
process.exit(0)
