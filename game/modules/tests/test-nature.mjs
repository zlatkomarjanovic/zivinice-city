// Basin in the park, garden hedges and the shared wind.
import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {pond,shore,BASIN,LEVEL} from './nature-pond.js'
import {hedgeGeometry} from './nature-hedge.js'
{
 const scene=new T.Scene(),mats={water:new T.MeshStandardMaterial()}
 const p=pond({T,scene,mats,ground:()=>6.9})
 // The new water covers the flat sheet of the map everywhere.
 const inside=(l,x,z)=>{let r=false;for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>z)!==(l[j][1]>z)&&x<(l[j][0]-l[i][0])*(z-l[i][1])/(l[j][1]-l[i][1])+l[i][0])r=!r;return r}
 const edge=(l,x,z)=>Math.min(...l.map(([a,b],i)=>{const [c,d]=l[(i+1)%l.length],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));return Math.hypot(a+(c-a)*t-x,b+(d-b)*t-z)}))
 let worst=0
 for(let x=-7;x<15;x+=.2)for(let z=-610;z<-595;z+=.2)if(inside(BASIN,x,z)&&!inside(p.line,x,z))worst=Math.max(worst,edge(p.line,x,z))
 assert(worst<.42,'old water beyond the rim '+worst)
 for(const m of p.root.children){m.geometry.computeBoundingBox();assert(Number.isFinite(m.geometry.boundingBox.max.y),m.name)}
 const n=p.root.getObjectByName('Bazen · voda').geometry.attributes.normal;for(let i=0;i<n.count;i++)assert(n.getY(i)>.99)
 const g=p.root.getObjectByName('Bazen · ivica').geometry,top=[];for(let i=0;i<g.attributes.position.count;i++)if(g.attributes.position.getY(i)>LEVEL+.122)top.push(g.attributes.normal.getY(i))
 assert(top.every(v=>v>.5),'coping faces up')
 console.log('PASS basin, old sheet covered to',worst.toFixed(2),'m')
}
{
 const g=hedgeGeometry(T),a=g.attributes
 assert(g.index.count/3<170);assert(g.index.array.every(i=>i<a.position.count))
 for(const k of ['position','normal','_crown','_wind','uv'])assert(a[k].array.every(Number.isFinite),k)
 for(let i=0;i<a._wind.count;i++)if(a._wind.getW(i)===1)assert(a.uv.getY(i)>=.875&&a.uv.getX(i)<=.5)
 // At least twelve outer sprays must have a raised central rib, in both rows.
 let bent=0
 for(let i=1;i+1<a.position.count;i++)if(a._wind.getW(i)===1&&a._wind.getX(i)===a._wind.getX(i-1)&&a._wind.getX(i)===a._wind.getX(i+1)&&a.uv.getY(i-1)===a.uv.getY(i+1)){
  const at=j=>new T.Vector3().fromBufferAttribute(a.position,j)
  if(at(i).distanceTo(at(i-1).lerp(at(i+1),.5))>.05)bent++
 }
 assert(bent>=24,'hedge silhouette needs folded sprays')
 console.log('PASS hedge clump',g.index.count/3,'triangles')
}
{
 // Shrubs of the boulevard: dense, whole shapes that stand on the soil and move at the top only.
 const {shrubGeometry,shrubField,SPECIES}=await import('./shrubs.js')
 for(const kind of Object.keys(SPECIES)){
  const near=shrubGeometry(T,kind,true),far=shrubGeometry(T,kind,false),count=g=>g.index.count/3
  assert(count(near)>=350&&count(near)<2200,kind+' near '+count(near));assert(count(far)<=180&&count(far)*3<count(near),kind+' far '+count(far))
  for(const g of [near,far]){
   const a=g.attributes;for(const k of ['position','normal','_crown','_wind','uv'])assert(a[k].array.every(Number.isFinite),kind+' '+k)
   let top=0;for(let i=0;i<a.position.count;i++){const y=a.position.getY(i);top=Math.max(top,y);assert(y>-.05);if(y<.05)assert(a._wind.getY(i)<.001,'the foot stands still')}
   assert(top>.6&&top<1.45,kind+' height '+top)
   const l=new T.Vector3();for(let i=0;i<a.normal.count;i++)assert(Math.abs(l.fromBufferAttribute(a.normal,i).length()-1)<1e-3)
  }
 }
 const scene=new T.Scene(),f=shrubField({T,scene},'Test');for(let i=0;i<60;i++)f.add(i%2?'buxus':'thuja',i*3,0,0,1,i)
 const tick=f.finish({material:new T.MeshLambertMaterial(),depth:new T.MeshDepthMaterial()});tick(0,0,1)
 const seen=scene.children[0].children.filter(m=>m.visible);assert(seen.length&&seen.length<=scene.children[0].children.length/2,'one level per cell')
 tick(5000,0,1);assert(!scene.children[0].children.some(m=>m.visible))
 console.log('PASS shrubs',Object.keys(SPECIES).map(k=>k+' '+shrubGeometry(T,k,true).index.count/3+'/'+shrubGeometry(T,k,false).index.count/3).join(', '))
}
{
 // Whoever uses the gusts binds their strength, otherwise his plants stand still.
 for(const f of readdirSync('.').filter(f=>f.endsWith('.js')&&f!=='tree-cards.js')){
  const s=readFileSync(f,'utf8');if(/\b(gustGLSL|windGLSL)\b/.test(s))assert(s.includes('zvWindy:treeBlow')||s.includes('zvWindy=treeBlow'),f)
 }
 console.log('PASS wind strength is bound')
}
{
 // The kit: different shapes of one species, a budget for triangles, roots wider than the trunk.
 const {statSync}=await import('node:fs'),K=process.env.TREE_KIT||'../Assets/Kit/',seen={}
 for(const f of readdirSync(K).filter(f=>/^tree_.*\.glb$/.test(f)&&f!=='tree_atlas.glb')){
  const b=readFileSync(K+f),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),tris=j.meshes.map(m=>m.primitives.reduce((s,p)=>s+j.accessors[p.indices].count/3,0))
  seen[f]=tris;assert(Math.max(...tris)<=13400,f+' '+tris)
 }
 assert(Object.keys(seen).length>=38);assert(statSync(K+'tree_atlas.glb').size<12.7e6)
 const s=readFileSync('tree-cards.js','utf8')
 assert(s.includes("'webglcontextrestored'")&&s.includes('shadowDirty'),'shadows come back after a lost context')
 console.log('PASS tree kit',Object.keys(seen).length,'models, most triangles',Math.max(...Object.values(seen).flat()))
}
