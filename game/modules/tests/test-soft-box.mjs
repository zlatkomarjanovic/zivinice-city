import assert from 'node:assert/strict'
import * as T from 'three'
import {soften,softBox,kerbStone,softFaces,worthIt,roundBar,picket,spear,postCap} from './soft-box.js'
const cross=(a,b,c)=>new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a))
// Closed, looking outwards, normals on the side of the face.
function check(g,{closed=true}={}){
 const p=g.attributes.position,n=g.attributes.normal,ix=g.index.array,v=k=>new T.Vector3().fromBufferAttribute(p,k),edges=new Map(),key=k=>v(k).toArray().map(q=>Math.round(q*1e5)).join()
 let volume=0
 for(let i=0;i<ix.length;i+=3){
  const [a,b,c]=[0,1,2].map(k=>v(ix[i+k])),w=cross(a,b,c);assert(w.length()>1e-10,'no empty triangle')
  volume+=a.dot(new T.Vector3().crossVectors(b,c))/6
  for(let k=0;k<3;k++){const m=new T.Vector3().fromBufferAttribute(n,ix[i+k]);assert(Math.abs(m.length()-1)<1e-5);assert(m.dot(w)>-1e-9,'normal and face agree')
   const e=[key(ix[i+k]),key(ix[i+(k+1)%3])];edges.set(e.join('>'),(edges.get(e.join('>'))||0)+1)}
 }
 if(closed)for(const e of edges.keys())assert(edges.has(e.split('>').reverse().join('>')),'closed surface')
 return volume
}
for(const s of [[1,1,1],[.05,.05,2],[3,.5,.2],[.02,.6,.09]]){
 const g=softBox(T,...s);assert.equal(g.attributes.position.count,24);assert.equal(g.index.count,132)
 const v=check(g);assert(v>.75&&v<1);g.computeBoundingBox();assert.deepEqual(g.boundingBox.max.toArray(),[.5,.5,.5])
}
assert.equal(softBox(T,1,.1,.1),softBox(T,1.05,.1,.1),'neighbours in size share a geometry')
for(let k=0;k<4;k++)for(const along of ['x','z']){const g=kerbStone(T,{variant:k,along});assert.equal(g.index.count/3,38);const v=check(g,{closed:false});assert(v>.0105&&v<.0125,'volume without the open underside '+v)
 g.computeBoundingBox();const {min,max}=g.boundingBox;assert(Math.abs(max[along]-min[along]-1)<1e-6);assert(max.y<=.0576&&min.y>=-.0576)}
// Polygons of the kits: same shape, open faces are left out and their edges stay sharp.
for(const open of [[],['y-'],['x-','x+']]){
 let v=0,area=0;for(const {p,n} of softFaces(1,.4,.2,.016,open)){const a=new T.Vector3(...p[0]);for(let i=2;i<p.length;i++){const b=new T.Vector3(...p[i-1]),c=new T.Vector3(...p[i]),w=cross(a,b,c);assert(w.dot(new T.Vector3(...n[0]).add(new T.Vector3(...n[i])))>0);v+=a.dot(new T.Vector3().crossVectors(b,c))/6;area+=w.length()/2}}
 if(!open.length)assert(v>.077&&v<.08);assert.equal(softFaces(1,.4,.2,.016,open).length,[26,17,8][open.length])
}
// soften: every box is still there, at its place, with its colour.
const root=new T.Group();root.position.set(5,0,2);root.rotation.y=.4
const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),60),o=new T.Object3D(),want=new Map()
const col=new T.Color(),sizes=[[.05,1.2,.05],[4,3,.2],[1.6,.04,.1],[.3,.004,.3],[2,.5,.2]]
for(let i=0;i<60;i++){o.position.set(i,i<50?.6:9,0);o.scale.set(...sizes[i%5]);o.rotation.y=i*.1;o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.setRGB(i/60,0,0));want.set(Math.round(i),o.matrix.clone())}
const tiles=new Float32Array(120).map((_,i)=>i>>1);m.geometry.setAttribute('surfaceTile',new T.InstancedBufferAttribute(tiles,2))
root.add(m);const t=soften(T,root,{ground:()=>0})
assert.equal(t.boxes,60);assert.equal(t.soft,30,'three of five kinds, the ten on the roof stay');assert.equal(m.count+t.soft,60)
const M=new T.Matrix4(),seen=new Set()
for(const q of [m,...m.children]){assert.equal(q.material,m.material);for(let i=0;i<q.count;i++){q.getMatrixAt(i,M);const k=Math.round(M.elements[12]);seen.add(k);assert(M.elements.every((v,j)=>Math.abs(v-want.get(k).elements[j])<1e-5));q.getColorAt(i,col);assert(Math.abs(col.r-k/60)<1e-6);assert.equal(q.geometry.attributes.surfaceTile.getX(i),k)}}
assert.equal(seen.size,60);assert(m.children.every(c=>c.parent===m&&c.geometry.type!=='BoxGeometry'))
assert.equal(soften(T,root,{ground:()=>0}).soft,0,'a second call finds nothing more')
assert(!worthIt(3,2.5,.2)&&!worthIt(.3,.3,.004)&&worthIt(.04,.04,1));check(roundBar(T,0))
for(const part of [picket,spear,postCap]){const g=part(T);check(g,{closed:false});g.computeBoundingBox();for(const k of ['x','y','z'])assert(g.boundingBox.max[k]<=.5001&&g.boundingBox.min[k]>=-.5001);console.log(part.name,g.index.count/3,'triangles')}
console.log('soft boxes: ok',t)
