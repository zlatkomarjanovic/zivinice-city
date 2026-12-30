// The laid ground of the gardens: walks from the gate to the door and terraces behind the houses, by
// tiles of 80 m. Where they lie says yard-plan.js, the things that stand there are parts of the kit.
export function gardenTiles(city,{gardenSites,cent,plan}){
 const {T,ground,scene,pbr}=city,size=80,sites=new Map(),live=new Map(),key=(i,j)=>i*4096+j
 for(const i of gardenSites){const [x,z]=cent[i],k=key(Math.floor(x/size),Math.floor(z/size));if(!sites.has(k))sites.set(k,[]);sites.get(k).push(i)}
 const finish=pbr?.get?.('paver_grey',{scale:1.0003})||new T.MeshStandardMaterial({roughness:.88})
 finish.vertexColors=true
 const tones={path:[[.86,.84,.8],[.95,.94,.9],[.8,.74,.68]],terrace:[[.94,.86,.78],[.88,.87,.84],[.82,.7,.62]]}
 function build(ids){
  const pos=[],uv=[],rgb=[],index=[];let plots=0
  for(const i of ids){
   const slabs=plan.yard(i).slabs;if(slabs.length)plots++
   for(const {pts:[a,b,c,d],mat} of slabs){
    // Cut into pieces under 1.2 m, so that the slab follows the ground, with an edge around it.
    const tone=tones[mat][i%3],nu=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.2)),nv=Math.max(1,Math.ceil(Math.hypot(d[0]-a[0],d[1]-a[1])/1.2)),base=pos.length/3
    const P=(u,v)=>{const x=(a[0]*(1-u)+b[0]*u)*(1-v)+(d[0]*(1-u)+c[0]*u)*v,z=(a[1]*(1-u)+b[1]*u)*(1-v)+(d[1]*(1-u)+c[1]*u)*v;return [x,ground(x,z)+.075,z]}
    const add=(p,k)=>{pos.push(...p);uv.push(p[0],p[2]);rgb.push(tone[0]*k,tone[1]*k,tone[2]*k);return pos.length/3-1}
    for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++)add(P(u/nu,v/nv),.92+.08*Math.sin(u*2.3+v*1.7+i))
    const up=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])<0
    const tri=(p,q,r)=>up?index.push(p,q,r):index.push(p,r,q)
    for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){const m=base+v*(nu+1)+u;tri(m,m+1,m+nu+2);tri(m,m+nu+2,m+nu+1)}
    const rim=[];for(let u=0;u<nu;u++)rim.push([u/nu,0]);for(let v=0;v<nv;v++)rim.push([1,v/nv]);for(let u=nu;u>0;u--)rim.push([u/nu,1]);for(let v=nv;v>0;v--)rim.push([0,v/nv])
    const top=rim.map(q=>add(P(...q),.7)),low=rim.map(q=>{const p=P(...q);p[1]-=.16;return add(p,.6)})
    for(let k=0;k<rim.length;k++){const n=(k+1)%rim.length;tri(top[k],low[k],low[n]);tri(top[k],low[n],top[n])}
   }
  }
  if(!index.length)return null
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,finish);mesh.receiveShadow=true;mesh.userData.plots=plots;mesh.name='Residential garden tile';scene.add(mesh)
  return mesh
 }
 let previousX=Infinity,previousZ=Infinity
 // For engine/cook: every tile once in a fixed order, released when the next is asked for.
 tick.bake=function*(){
  for(const t of live.values())if(t.mesh){scene.remove(t.mesh);t.mesh.geometry.dispose()}
  live.clear();previousX=Infinity
  for(const k of [...sites.keys()].sort((a,b)=>a-b)){const mesh=build(sites.get(k));if(!mesh)continue;yield {key:k,mesh};scene.remove(mesh);mesh.geometry.dispose()}
 }
 return tick
 function tick(x,z){
  if((x-previousX)**2+(z-previousZ)**2<14**2)return
  let best=null,dist=Infinity
  const ix=Math.floor(x/size),iz=Math.floor(z/size)
  for(const [k,t] of live)if((t.x-x)**2+(t.z-z)**2>300**2){if(t.mesh){scene.remove(t.mesh);t.mesh.geometry.dispose()}live.delete(k)}
  for(let i=ix-3;i<=ix+3;i++)for(let j=iz-3;j<=iz+3;j++){
   const k=key(i,j);if(!sites.has(k)||live.has(k))continue
   const a=(i+.5)*size,b=(j+.5)*size,d=(a-x)**2+(b-z)**2
   if(d<dist&&d<215**2){best={x:a,z:b,k};dist=d}
  }
  if(!best){previousX=x;previousZ=z;return}
  previousX=previousZ=Infinity
  best.mesh=build(sites.get(best.k));live.set(best.k,best)
 }
}
