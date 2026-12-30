// Lamps, power poles, signs, traffic lights and street furniture that a car knocks over.
//   const posts=breakPoles({T,scene,ground,lamps,relight,walls,baked,controllers})
//   posts.find(x,z)          what stands here, for the outline of a car
//   posts.hit(e)             {kind,absorb} when it breaks, null when it holds
//   posts.step(dt)  posts.restore()
// A post breaks at its foot and falls like a rod: the angle grows by 1.5 g/L sin(angle),
// so a long pole starts slowly and hits hard. It falls the way it was pushed, or a little to
// the side when a house stands there. Kinds and shares are estimates, not measurements.
import {block} from './engine/tile-cut.js'
import {within} from './collapse.js'
import {goodOf,give} from './crash-props.js'
const {min,max,hypot,sin,cos,PI}=Math
// Mass in kg, joules that break the foot, height, radius around the foot for the car.
export const KINDS={
 power:{kg:900,joule:1.05e5,height:9,r:.52,rod:true},timber:{kg:270,joule:6e4,height:8.6,r:.5,rod:true},lamp:{kg:130,joule:2.6e4,height:7,r:.54,rod:true},signal:{kg:170,joule:3.2e4,height:7,r:.54,rod:true},
 sign:{kg:14,joule:1100,height:2.9,r:.48,rod:true},plate:{kg:12,joule:1000,height:2.8,r:.48,rod:true}
}
export const kindOf=name=>/pole_timber/.test(name)?'timber':/pole_/.test(name)?'power':/sign_/.test(name)?'sign':'lamp'
export function fallStep(f,dt){
 // f {a,w,end,L,done}
 const n=Math.ceil(dt/.008),h=dt/n
 for(let k=0;k<n&&!f.done;k++){
  f.w+=1.5*9.81/f.L*sin(max(.02,f.a))*h;f.a+=f.w*h
  if(f.a>=f.end&&f.w>0){f.a=f.end;f.thud=(f.thud||0)||f.w;f.w*=-.24;if(-f.w<.16){f.w=0;f.done=true}}
 }
 return f
}
export function breakPoles({T,scene,ground,lamps,relight,walls=()=>null,baked=[],controllers=[]}){
 const own=new Map(),key=(x,z)=>Math.floor(x/4)*8192+Math.floor(z/4),down=[],fallen=new Map()
 const add=p=>{const k=key(p.x,p.z);if(!own.has(k))own.set(k,[]);own.get(k).push(p)}
 for(const l of lamps?.poles||[])if(Math.abs(l.x)<1e6)add({x:l.x,z:l.z,kind:'lamp',lamp:l})
 for(const [x,z,kind] of baked)add({x,z,kind:/signal/.test(kind)?'signal':/plate|street/.test(kind)?'plate':'sign',baked:true})
 const spot=(x,z)=>Math.round(x*20)+','+Math.round(z*20)
 // Called for 21 points of the car in every small step: no allocation here.
 function find(x,z){
  const i0=Math.floor((x-.86)/4),i1=Math.floor((x+.86)/4),j0=Math.floor((z-.86)/4),j1=Math.floor((z+.86)/4)
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=own.get(i*8192+j);if(l)for(let k=0;k<l.length;k++){const p=l[k];if(!p.down&&!p.lamp?.fallen){const r=KINDS[p.kind].r;if((p.x-x)**2+(p.z-z)**2<r*r)return p}}}
  // Street furniture of the tiles, then the traffic signs, which sign-plan.js puts up itself.
  const s=scene.userData.town?.standing?.(x,z,.86)||scene.userData.signs?.standing(x,z,.48);if(!s)return null
  // Benches, bins and bollards fly as one piece, see crash-props.js.
  if(goodOf(s.name))return null
  s.kind??=kindOf(s.name);const r=KINDS[s.kind].r;if((s.x-x)**2+(s.z-z)**2>=r*r||fallen.size&&fallen.has(spot(s.x,s.z)))return null
  return s
 }
 // The free direction nearest to the push, and how far a pole can lean there.
 function course(p,nx,nz,L){
  let best=null
  for(const w of [0,.35,-.35,.7,-.7]){
   const c=cos(w),s=sin(w),x=nx*c-nz*s,z=nx*s+nz*c;let free=L
   for(let t=.6;t<L;t+=.5){const X=p.x+x*t,Z=p.z+z*t;if((walls(X,Z)||[]).some(q=>q.length>2&&within(q,X,Z)&&big(q))){free=t;break}}
   if(!best||free>best.free+.8)best={x,z,free};if(free>=L)break
  }
  return best
 }
 const sizes=new WeakMap(),big=q=>{let v=sizes.get(q);if(v===undefined){let s=0;for(let i=0,j=q.length-1;i<q.length;j=i++)s+=q[j][0]*q[i][1]-q[i][0]*q[j][1];sizes.set(q,v=Math.abs(s)/2)}return v>12}
 function hit({x,z,nx,nz,speed,mass=1790}){
  const p=find(x,z);if(!p)return null
  const k=KINDS[p.kind],cost=give(k,mass,speed);if(cost.holds)return null
  const n=hypot(nx,nz)||1,L=k.height,way=course(p,nx/n,nz/n,L),g=ground(p.x,p.z),far=ground(p.x+way.x*L*.9,p.z+way.z*L*.9)
  const flat=PI/2-Math.atan2(far-g,L*.9)-(p.kind==='lamp'||p.kind==='signal'?.03:.012)
  const f={p,kind:p.kind,x:p.x,z:p.z,y:g,axis:[way.z,0,-way.x],dir:[way.x,way.z],L,a:.03,w:min(3.4,speed*.5/L+.15),end:way.free<L?max(.35,Math.asin(min(1,way.free/L))-.04):flat,slide:0,slip:min(1.2,L<4?speed*.045:speed*.012),done:false,moves:[]}
  p.down=true;fallen.set(spot(p.x,p.z),f);down.push(f)
  if(p.lamp){p.lamp.fallen=true;f.lamp=p.lamp;f.original=p.lamp.M.clone()}
  else if(p.kind==='lamp'){const l=(lamps?.poles||[]).find(l=>!l.fallen&&Math.abs(l.M.elements[12]-p.x)<.12&&Math.abs(l.M.elements[14]-p.z)<.12);if(l){l.fallen=true;f.lamp=l;f.original=l.M.clone()}}
  if(f.lamp)relight?.()
  if(p.baked)pluck(f)
  if(p.kind==='power'||p.kind==='timber')wires(f)
  return {kind:p.kind,absorb:cost.absorb,fall:f}
 }
 // A post that is part of the triangles of a tile is cut out and becomes a thing of its own.
 function pluck(f){
  const town=scene.userData.town,c={x:f.x,y:f.y,z:f.z,nx:0,nz:1},vols=[]
  let arm=null
  if(f.kind==='signal')for(const r of controllers){
   const near=r.nodes.some(o=>o.position&&hypot(o.position.x-f.x,o.position.z-f.z)<1);if(!near)continue
   let far=0,to=null;for(const o of r.nodes){const d=hypot(o.position.x-f.x,o.position.z-f.z);if(d>far){far=d;to=o.position}}
   if(to&&far>1)arm={x:(to.x-f.x)/far,z:(to.z-f.z)/far,l:far+.6}
   for(let k=0;k<r.nodes.length;k++){
    const o=r.nodes[k];if(!o.isObject3D)continue
    // The lamp keeps its place in the list of the junction, but nothing lights it any more.
    r.nodes[k]={material:null,visible:false,position:o.position}
    const m=o.material;o.material=m.clone?.()||m;o.material.emissive?.setHex?.(0);o.material.color?.multiplyScalar?.(.35);o.visible=true
    f.moves.push({o,r,k,m,p:o.position.clone(),q:o.quaternion.clone()})
   }
   break
  }
  if(!town?.carve)return
  vols.push(block(c,-.17,.17,.02,9,-.17,.17))
  if(f.kind==='signal'){
   vols.push(block(c,-.42,-.17,.02,8.2,-.42,.42),block(c,.17,.42,.02,8.2,-.42,.42),block(c,-.17,.17,.02,8.2,.17,.42),block(c,-.17,.17,.02,8.2,-.42,-.17))
   // across = dx*nz-dz*nx runs along the arm when the frame looks to its side
   if(arm)vols.push(block({x:f.x,y:f.y,z:f.z,nx:-arm.z,nz:arm.x},.42,arm.l,4.6,8.4,-.75,.75))
  }else for(const [a,b,d,e] of [[-.74,-.17,-.74,.74],[.17,.74,-.74,.74],[-.17,.17,.17,.74],[-.17,.17,-.74,-.17]])vols.push(block(c,a,b,f.kind==='plate'?1.7:.75,4.2,d,e))
  f.id='post '+spot(f.x,f.z)
  town.carve(f.id,{vols,rows:false,take(list,at){if(list.length&&!f.gone){f.thing=town.loose(f.id,{list,...at},1);f.thing.n=1;pose(f)}}})
 }
 const turn=new T.Matrix4(),home=new T.Matrix4(),axis=new T.Vector3(),q=new T.Quaternion(),twelve=[]
 function pose(f){
  const town=scene.userData.town,sx=f.dir[0]*f.slide,sz=f.dir[1]*f.slide
  axis.set(...f.axis);turn.makeRotationAxis(axis,f.a)
  if(f.lamp){const o=f.original.elements;f.lamp.M.copy(turn).multiply(f.original).setPosition(o[12]+sx,o[13],o[14]+sz);lamps.invalidate?.()}
  const e=turn.elements
  if(f.thing){home.makeTranslation(-f.x,-f.y,-f.z);turn.setPosition(f.x+sx,f.y,f.z+sz).multiply(home);f.thing.matrix.set(turn.elements);f.thing.flush();turn.makeRotationAxis(axis,f.a)}
  else if(!f.p.baked){twelve.length=0;twelve.push(e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],sx,0,sz);(f.kind==='sign'&&scene.userData.signs?.standing(f.x,f.z,.1)?scene.userData.signs:town)?.tip?.(f.x,f.z,twelve.slice())}
  q.setFromAxisAngle(axis,f.a)
  for(const m of f.moves){m.o.position.set(m.p.x-f.x,m.p.y-f.y,m.p.z-f.z).applyQuaternion(q);m.o.position.x+=f.x+sx;m.o.position.y+=f.y;m.o.position.z+=f.z+sz;m.o.quaternion.copy(q).multiply(m.q)}
  if(f.cables)for(const c of f.cables)hang(f,c)
 }
 // The cables of a power pole come down with it. A span is a run of short lines in one of
 // the merged meshes; its other end stays where it is.
 let cableMeshes=null
 function wires(f){
  if(!cableMeshes){cableMeshes=[];for(const o of scene.children)if(o.name==='Električni vodovi'&&o.isLineSegments)cableMeshes.push(o)}
  f.cables=[]
  for(const mesh of cableMeshes){
   const s=mesh.geometry.boundingSphere;if(s&&hypot(s.center.x-f.x,s.center.z-f.z)>s.radius+2)continue
   const p=mesh.geometry.attributes.position.array,n=p.length/3
   for(let i=0;i<n;i+=2){
    const joined=(a,b)=>Math.abs(p[a*3]-p[b*3])+Math.abs(p[a*3+1]-p[b*3+1])+Math.abs(p[a*3+2]-p[b*3+2])<.002
    if(i&&joined(i-1,i))continue
    let e=i+1;while(e+1<n&&joined(e,e+1))e+=2
    const near=v=>hypot(p[v*3]-f.x,p[v*3+2]-f.z)<1.1&&p[v*3+1]-f.y>4.5
    if(near(i)||near(e))f.cables.push({mesh,i,e,head:near(i),was:p.slice(i*3,(e+1)*3),shape:p.slice(i*3,(e+1)*3)})
    i=e-1
   }
  }
 }
 const v=new T.Vector3()
 function hang(f,c){
  const p=c.mesh.geometry.attributes.position.array,h=c.shape,n=h.length/3,end=c.head?0:n-1
  v.set(h[end*3]-f.x,h[end*3+1]-f.y,h[end*3+2]-f.z).applyAxisAngle(axis,f.a);const dx=v.x+f.x+f.dir[0]*f.slide-h[end*3],dy=v.y+f.y-h[end*3+1],dz=v.z+f.z+f.dir[1]*f.slide-h[end*3+2]
  const loose=sin(min(f.a,PI/2))
  for(let k=0;k<n;k++){
   const t=(c.head?1-k/(n-1):k/(n-1)),b=(c.i+k)*3,x=h[k*3]+dx*t,z=h[k*3+2]+dz*t,y=h[k*3+1]+dy*t-loose*4*t*(1-t)*2.2
   p[b]=x;p[b+2]=z;p[b+1]=max(y,ground(x,z)+.16)
  }
  c.mesh.geometry.attributes.position.needsUpdate=true
 }
 function step(dt,x,z){
  let busy=false
  for(const f of down){
   if(f.done)continue
   busy=true;const before=f.thud;fallStep(f,dt);f.slide+=(f.slip-f.slide)*min(1,dt*5);pose(f)
   if(!before&&f.thud){const L=f.L*.6;landed?.(f.x+f.dir[0]*L,f.z+f.dir[1]*L,f)}
   scene.userData.town?.shade?.([f.x-f.L-1,f.y-1,f.z-f.L-1,f.x+f.L+1,f.y+f.L+1,f.z+f.L+1])
   if(f.lamp)lamps(x,z)
  }
  return busy
 }
 let landed=null
 function raise(list){
  const town=scene.userData.town;let light=false
  for(const f of list){
   f.gone=true;f.p.down=false;fallen.delete(spot(f.p.x,f.p.z))
   if(f.lamp){f.lamp.fallen=false;f.lamp.M.copy(f.original);light=true}
   if(f.id){town?.mend?.(f.id);f.thing?.dispose()}
   for(const m of f.moves){m.o.position.copy(m.p);m.o.quaternion.copy(m.q);if(m.o.material!==m.m)m.o.material.dispose?.();m.o.material=m.m;m.r.nodes[m.k]=m.o;m.r.lit=false}
   for(const c of f.cables||[]){c.mesh.geometry.attributes.position.array.set(c.was,c.i*3);c.mesh.geometry.attributes.position.needsUpdate=true}
  }
  if(light){lamps.invalidate?.();relight?.()}
 }
 function restore(){
  if(!down.length)return
  raise(down.reverse());scene.userData.town?.tip?.();scene.userData.signs?.tip();down.length=0;fallen.clear()
 }
 // Only what fell near this place stands again, the last one first.
 function mend(x,z,r=2.5){
  const list=down.filter(f=>hypot(f.x-x,f.z-z)<r).reverse();if(!list.length)return
  raise(list);for(const f of list){down.splice(down.indexOf(f),1);if(!f.lamp&&!f.p.baked){scene.userData.town?.tip?.(f.x,f.z);scene.userData.signs?.tip(f.x,f.z)}}
 }
 return {find,hit,step,restore,mend,down,set landed(f){landed=f},
  // The small square a post occupies in the map of solid things opens when it lies.
  open(x,z){for(let k=0;k<down.length;k++){const f=down[k];if((f.x-x)**2+(f.z-z)**2<1)return true}return false}}
}

