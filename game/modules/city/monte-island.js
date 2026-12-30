// Passage from the municipal parking to the promenade, between the red-roofed
// house and the gable of the shops. Reference/Architecture/cen6.jpg, fitted on the
// four ends of the planted parking medians and the fountain (error 1 m): the oval
// island lies at 58.6,-359.6, its two lamps 5 m apart. It stands 2.5 m further from
// the bays here, so that the parked cars keep their last row. The brick of the
// promenade (boulevard.js courtFloor, its edge v -58.3) takes over on the east side.
import {brickPaving,edging} from './brick-paving.js'
import {GREY,RED} from './fountain-paths.js'
import {addFixture,addPost} from './fixture-lights.js'
import {courtAt} from './sebilj-site.js'
const angle=Math.atan2(5.2,15.96),c=Math.cos(angle),s=Math.sin(angle)
// Frame of monte-parking.js.
const pos=(u,v)=>[19.21+c*u-s*v,-338.41-s*u-c*v]
const local=(x,z)=>[(x-19.21)*c-(z+338.41)*s,-(x-19.21)*s-(z+338.41)*c]
const V=[-.6,5.2,16.2],oval=[46.6,8.3,2.45,2]
// East edge: where the brick of the promenade begins.
const e0=local(...courtAt(50.68,-58.3)),e1=local(...courtAt(76.68,-58.3)),east=v=>e0[0]+(e1[0]-e0[0])*(v-e0[1])/(e1[1]-e0[1])
// The last row of bays ends at u 44.05, v 6.99 (monte-parking.js areas).
const west=v=>v<7?38.45:44.1
const lift=t=>Math.min(1,Math.max(0,t))
const level=(u,v)=>.17+.114*Math.min(lift((v+.6)/3.2),.65+.35*lift((u-west(v))/.65))
export function islandHeight(x,z){
 if(x<50||x>76||z< -376||z> -345)return 0
 const [u,v]=local(x,z)
 if(((u-oval[0])/oval[2])**2+((v-oval[1])/oval[3])**2<1)return level(u,v)+.09
 return u<west(v)||u>east(v)||v<V[0]||v>V[2]?0:level(u,v)
}
// sidewalks.json has a pale 1.8 m strip through this passage (u 37.1 to 46.9, v 4.7
// to 6.6). Its walk height lies just under the new stones, so only the picture goes.
function retireStrip(scene){
 let gone=0
 scene.traverse(o=>{
  if(o.name!=='Footways'||!o.geometry?.attributes?.position)return
  const p=o.geometry.attributes.position,index=o.geometry.index?.array,n=index?.length??p.count,keep=[]
  for(let i=0;i<n;i+=3){
   const t=[0,1,2].map(j=>index?index[i+j]:i+j),x=(p.getX(t[0])+p.getX(t[1])+p.getX(t[2]))/3,z=(p.getZ(t[0])+p.getZ(t[1])+p.getZ(t[2]))/3
   if(x>48&&x<70&&z>-372&&z<-345){const [u,v]=local(x,z);if(u>37&&u<47&&v>4.6&&v<6.7){gone++;continue}}
   keep.push(...t)
  }
  if(keep.length<n)o.geometry.setIndex(keep)
 })
 return gone
}
export function monteIsland(city){
 retireStrip(city.scene)
 const {T,scene,ground,pbr,D}=city,root=new T.Group(),height=(x,z)=>ground(x,z)+level(...local(x,z))
 root.name='Prolaz / ostrvo';scene.add(root)
 const o=pos(0,0),along=pos(1,0),dir=[along[0]-o[0],along[1]-o[1]],right=pos(0,-1),across=[right[0]-o[0],right[1]-o[1]]
 const ring=(k,n=40)=>Array.from({length:n},(_,i)=>{const t=i*2*Math.PI/n;return pos(oval[0]+(oval[2]+k)*Math.cos(t),oval[1]+(oval[3]+k)*Math.sin(t))})
 const ringOf=(list)=>list.map(([u,v])=>pos(u,v))
 // The lane in grey with two red bands along it. Bands are counted to the right of
 // dir, which is towards lower v.
 brickPaving(city,{name:'Prolaz / traka',area:ringOf([[west(0),V[0]],[east(V[0]),V[0]],[east(V[1]),V[1]],[west(0),V[1]]]),height,dir,from:pos(west(0),V[1]),field:GREY,bands:[[.9,1.3,RED],[3.9,4.3,RED]],cell:1.1,parent:root,edge:{width:.12,drop:.2,skip:(x,z)=>{const [u,v]=local(x,z);return u>east(v)-.1||v>V[1]-.1}}})
 const bands=[];for(let u=0;u<11;u+=3.1)bands.push([u+1.2,u+1.65,GREY])
 brickPaving(city,{name:'Prolaz / polje',area:ringOf([[west(0),V[1]],[east(V[1]),V[1]],[east(V[2]),V[2]],[44.1,V[2]],[44.1,7],[west(0),7]]),height,dir:across,from:pos(38.4,0),field:RED,bands,cell:1.1,parent:root,edge:{width:.12,drop:.2,skip:(x,z)=>{const [u,v]=local(x,z);return v<V[1]+.1||u>east(v)-.1}}})
 const kerb=edging(city,{rings:[[ring(.02),ring(-.13)]],height:(x,z)=>height(x,z)+.1,drop:.22});kerb.name='Prolaz / rubnik';root.add(kerb)
 const p=[],uv=[],idx=[],inner=ring(-.12),[mx,mz]=pos(oval[0],oval[1])
 for(const [x,z,h] of [[mx,mz,.17],...ring(-1.2).map(q=>[...q,.14]),...inner.map(q=>[...q,.085])]){p.push(x,height(x,z)+h,z);uv.push(x*.4,z*.4)}
 for(let i=0;i<40;i++){const j=(i+1)%40;idx.push(0,1+i,1+j,1+i,41+i,41+j,1+i,41+j,1+j)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 if(g.attributes.normal.getY(0)<0){for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];g.setIndex(idx);g.computeVertexNormals()}
 const turf=new T.Mesh(g,pbr?.get?.('grass_lawn')||new T.MeshStandardMaterial({color:0x4d6330,roughness:.96}));turf.name='Prolaz / trava';turf.receiveShadow=true;root.add(turf)
 // One clipped round bush, 2.5 m wide: a dark core and small leaves around it.
 const q=[],col=[],ti=[],ink=new T.Color(),y0=height(mx,mz)+.12,N=3600
 const put=(x,y,z,hex,k)=>{q.push(x,y,z);ink.set(hex).multiplyScalar(k);col.push(ink.r,ink.g,ink.b)}
 for(let i=0;i<=8;i++)for(let j=0;j<14;j++){const a=i*Math.PI/8,b=j*2*Math.PI/14;put(mx+1.14*Math.sin(a)*Math.cos(b),y0+.92+.9*Math.cos(a),mz+1.14*Math.sin(a)*Math.sin(b),0x26351a,.8)}
 for(let i=0;i<8;i++)for(let j=0;j<14;j++){const a=i*14+j,b=i*14+(j+1)%14;ti.push(a,b,a+14,b,b+14,a+14)}
 for(let i=0;i<N;i++){
  const t=1-1.85*(i+.5)/N,b=i*2.39996,r=Math.sqrt(Math.max(0,1-t*t)),k=1+.035*Math.sin(i*7.3),n=[r*Math.cos(b),t,r*Math.sin(b)],w=.03+.017*((i*.618)%1)
  const X=mx+1.2*k*n[0],Y=y0+.93+.95*k*n[1],Z=mz+1.2*k*n[2],tilt=.8*Math.sin(i*3.1),e=[-Math.sin(b)*w,tilt*w*.4,Math.cos(b)*w],f=[-n[1]*Math.cos(b)*w+n[0]*w*.6,r*w,-n[1]*Math.sin(b)*w+n[2]*w*.6]
  const at=q.length/3,hex=[0x3a5122,0x476029,0x31451d,0x546c33][i%4],sh=.62+.38*Math.max(0,(t+1)/2)
  put(X-e[0],Y-e[1],Z-e[2],hex,sh*.8);put(X+f[0]*.6,Y+f[1]*.6,Z+f[2]*.6,hex,sh);put(X+e[0],Y+e[1],Z+e[2],hex,sh*.9);put(X-f[0]*.6,Y-f[1]*.6,Z-f[2]*.6,hex,sh*.7)
  ti.push(at,at+1,at+2,at,at+2,at+3)
 }
 const leaves=new T.BufferGeometry();leaves.setAttribute('position',new T.Float32BufferAttribute(q,3));leaves.setAttribute('color',new T.Float32BufferAttribute(col,3));leaves.setIndex(ti);leaves.computeVertexNormals()
 const bush=new T.Mesh(leaves,new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide}));bush.name='Prolaz / grm';bush.castShadow=bush.receiveShadow=true;root.add(bush)
 D.circles.push([mx,mz,1.15])
 // Two dark posts with three white globes.
 const iron=pbr?.get?.('metal_painted',{color:0x2b2e2f})||new T.MeshStandardMaterial({color:0x2b2e2f,roughness:.55}),milk=new T.MeshStandardMaterial({color:0xf1efe6,roughness:.35,emissive:0xfff1d6,emissiveIntensity:.08})
 const post=new T.LatheGeometry([[.13,0],[.13,.12],[.075,.2],[.065,.75],[.085,.78],[.05,.84],[.04,3.1],[.06,3.14],[0,3.2]].map(a=>new T.Vector2(...a)),10),arm=new T.CylinderGeometry(.018,.018,.74,6),globe=new T.SphereGeometry(.17,14,10),cup=new T.CylinderGeometry(.06,.045,.07,8)
 const lamps=[-1,1].map(k=>pos(oval[0]+k*2.05,oval[1])),m=new T.Matrix4(),turn=new T.Matrix4()
 const set=(geometry,material,list,name)=>{const i=new T.InstancedMesh(geometry,material,list.length);for(const [k,a] of list.entries())i.setMatrixAt(k,a);i.name=name;i.castShadow=true;root.add(i);return i}
 const at=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z),posts=[],arms=[],globes=[],cups=[]
 for(const [x,z] of lamps){
  const y=height(x,z)+.1;posts.push(at(x,y,z));D.circles.push([x,z,.14])
  arms.push(at(x,y+3.02,z).multiply(turn.makeRotationY(angle)).multiply(m.makeRotationZ(Math.PI/2)))
  for(const [k,h] of [[-.36,3.22],[0,3.42],[.36,3.22]]){const X=x+c*k,Z=z-s*k;globes.push(at(X,y+h,Z));cups.push(at(X,y+h-.19,Z))}
  addFixture(scene,new T.Vector3(x,y+3.2,z),0xffe2b4,8,1.6);addPost(scene,{x,y:y+3.3,z})
 }
 set(post,iron,posts,'Prolaz / stub');set(arm,iron,arms,'Prolaz / krak');set(cup,iron,cups,'Prolaz / grlo');set(globe,milk,globes,'Prolaz / kugla')
 return root
}
