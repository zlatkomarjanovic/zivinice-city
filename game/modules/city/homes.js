// Public footprint positions in metres east/south, with illustrative entry links.
// Houses do not receive personal identifiers, owners, names or addresses.
import {hedgeGeometry,hedgeDress} from './nature-hedge.js'
import {homeHooks} from './homes-hooks.js'
import {softBox,picket,spear,postCap} from './soft-box.js'
export function homes(city,data){
  // Flag 1 says that the base facade already has a door where the walk ends. The dressing skipped
  // those rows, covered that facade all the same and put its door anywhere on the front, so 300
  // walks ended at a blank wall. It gets the end of every walk, the planner the flags as they are.
  homeHooks.rows=data
  homeHooks.data=data&&{...data,links:(data.links||[]).map(r=>r[10]&1?[...r.slice(0,10),r[10]&~1,...r.slice(11)]:r)}
  const {T,D,scene,ground,tex}=city
  // Keep access paths in the collision grid when the render mesh is already in the tiles.
  // The rolling garden pools still participate in the exact replacement pass.
  const inTiles=city.facts?.whole?.includes('homes') && city.leaves?.('homes','kućni prilazi su u pločicama')
  const key=(x,z,span)=>Math.floor(x/span)*2048+Math.floor(z/span)
  const add=(map,id,v)=>{if(!map.has(id))map.set(id,[]);map.get(id).push(v)}
  const routes=new Map(),details=new Map(),tiles=new Map(),paving=[]
  const roadBed=new T.MeshStandardMaterial({
    map:tex.concrete_pavers_02||null,normalMap:tex.concrete_pavers_02_nor||null,
    roughnessMap:tex.concrete_pavers_02_rough||null,normalScale:new T.Vector2(.67,.67),
    vertexColors:true,roughness:.86,envMapIntensity:.25,side:T.DoubleSide
  })
  roadBed.userData.cityFinish='paved'
  const tint=new T.Color()
  const salt=i=>(Math.abs(D.blocks[i][1])*1259)%997
  const mark=(x,z,ex,ez,w)=>{
    const dx=ex-x,dz=ez-z,r=w*.5+.245,entry=[x,z,dx,dz,1/Math.max(dx*dx+dz*dz,.00001),r*r]
    for(let i=Math.floor((Math.min(x,ex)-r)/16);i<=Math.floor((Math.max(x,ex)+r)/16);i++)
      for(let j=Math.floor((Math.min(z,ez)-r)/16);j<=Math.floor((Math.max(z,ez)+r)/16);j++)
        add(routes,i*2048+j,entry)
  }
  const paved=(x,z)=>{
    const list=routes.get(key(x,z,16))
    if(!list)return false
    for(const q of list){
      const u=x-q[0],v=z-q[1],t=Math.max(0,Math.min(1,(u*q[2]+v*q[3])*q[4]))
      if((u-q[2]*t)**2+(v-q[3]*t)**2<=q[5])return true
    }
    return false
  }
  // The doors themselves are planned with the windows (house-openings.js) or belong to the
  // dressing. Here only the ground in front of them is kept free.
  const door=(x,z,angle,garage)=>mark(x,z,x+Math.cos(angle)*.91,z+Math.sin(angle)*.91,garage?2.77:1.66)
  // Four columns for broad driveways. The dark margin and wheel tracks use
  // vertex colors, keeping a single textured material for the whole district.
  const lanes=[-.5,-.33,-.21,.21,.33,.5],weights=[.68,.97,.77,.77,.97,.68]
  const paths=[-.5,-.39,.39,.5],edges=[.66,1,1,.66]
  for(const r of data.links){
    const [i,x,z,angle,step,rx,rz,w,Y,h,flags,gate,left,right]=r
    if(inTiles){
      const ex=x+Math.cos(angle)*step,ez=z+Math.sin(angle)*step
      mark(x,z,ex,ez,w);mark(ex,ez,rx,rz,w)
      if(!(flags&1))door(x,z,angle,!!(flags&4))
      continue
    }
    const id=key(x,z,400),seed=salt(i)
    if(!tiles.has(id))tiles.set(id,{p:[],c:[],uv:[],index:[]})
    const {p,c,uv,index}=tiles.get(id)
    const nx=Math.cos(angle),nz=Math.sin(angle)
    const ex=x+nx*step,ez=z+nz*step
    const L=Math.hypot(rx-ex,rz-ez),ux=(rx-ex)/L,uz=(rz-ez)/L
    mark(x,z,ex,ez,w);mark(ex,ez,rx,rz,w)
    if(!(flags&1))door(x,z,angle,!!(flags&4))
    // Gates and fences beside the drive belong to the plan of the plot (yard-plan.js).
    const car=flags&4,cols=car?lanes:paths,gain=car?weights:edges
    const n=Math.max(1,Math.ceil(L/2.6)),sc=car?3.06:2.34
    tint.setHex([0xd2c4b1,0xb3ada2,0xcac4bd,0xaf9281,0xa59e90,0xaaa9a5][seed%6])
    for(let k=-1;k<=n;k++){
      const u=k<0?x:ex+ux*L*k/n,v=k<0?z:ez+uz*L*k/n
      const tx=k<0?nx:k===0?.5*(nx+ux):ux,tz=k<0?nz:k===0?.5*(nz+uz):uz
      const f=k<0?0:step+L*k/n
      const raise=.133+.043*Math.min(1,(step+L-f)*1.15)
      const off=p.length/3
      for(let j=0;j<cols.length;j++){
        const m=cols[j]*w,a=u+m*tz,b=v-m*tx,g=gain[j]
        p.push(a,ground(a,b)+raise,b);c.push(g*tint.r,g*tint.g,g*tint.b)
        uv.push(m/sc,f/sc)
        if(j>0&&k>=0){
          const t=off+j,q=t-cols.length
          index.push(q-1,t-1,t,q-1,t,q)
        }
      }
    }
  }
  for(const [,x,z,angle] of data.doors)door(x,z,angle,false)
  for(const [x,z,angle,r] of data.gates){
    add(details,key(x,z,48),[null,x,z,angle,null,r*2,.95,.95])
  }
  for(const tile of tiles.values()){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(tile.p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(tile.c,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(tile.uv,2))
    geo.setIndex(tile.index)
    geo.computeVertexNormals();geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,roadBed)
    mesh.name='Residential access';mesh.receiveShadow=true
    scene.add(mesh);paving.push(mesh)
  }
  tiles.clear()
  // Reuse a small rolling set of instances on foot and in vehicles. No
  // per-frame allocations or draws for all the outlying entrance hardware.
  const fixed=new T.MeshStandardMaterial({roughness:.69,envMapIntensity:.36})
  fixed.userData.cityFinish='masonry'
  const pools=[]
  function pool(geo,mat,count,name){
    const mesh=new T.InstancedMesh(geo,mat,count)
    mesh.count=0;mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,tint.setHex(0xffffff));mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    scene.add(mesh);pools.push(mesh);return mesh
  }
  // One pool for each part of a garden wall: every part has its own size, so each keeps a true edge.
  const part=(geo,count)=>pool(geo,fixed,count,'Porches and garden returns')
  const walls=part(softBox(T,1.4,.51,.2),1600),copings=part(softBox(T,1.4,.05,.24),1600),posts=part(softBox(T,.228,1.2,.222),2400),
    caps=part(postCap(T),2400),rails=part(softBox(T,1.4,.05,.06),3200),boards=part(softBox(T,1.4,.1,.068),1600),
    pickets=part(picket(T),6000),spears=part(spear(T),6000),fittings=part(softBox(T,.264,.253,.123),2400)
  // Bent evergreen leaf clusters bound to individual branches. Use the same
  // generated foliage sheet as the parish garden, in a single neighbourhood batch.
  function boxwood(){
    const pos=[],uv=[],index=[],normals=[]
    for(let i=0;i<38;i++){
      const a=i*2.39996,f=(i+.5)/38,y=2*f-1,r=Math.sqrt(1-y*y)
      const axis=new T.Vector3(r*Math.cos(a),y,r*Math.sin(a))
      const side=new T.Vector3(-Math.sin(a),0,Math.cos(a))
      const up=side.clone().cross(axis),k=pos.length/3
      for(let j=0;j<3;j++)for(let s of [-1,1]){
        const p=axis.clone().multiplyScalar(.26+j*.402).addScaledVector(side,s*(.258+.065*j)).addScaledVector(up,.109*(j-1)**2)
        pos.push(...p.toArray());normals.push(...p.normalize().toArray())
        uv.push(s<0?.505:.994,.507+j*.241)
      }
      index.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,k+4,k+3,k+5)
    }
    const g=new T.BufferGeometry()
    for(const [key,a,n] of [['position',pos,3],['uv',uv,2],['normal',normals,3]])g.setAttribute(key,new T.Float32BufferAttribute(a,n))
    g.setIndex(index)
    return g
  }
  const foliage=city.parishAssets?.garden
  // The leaves of the trees also make the hedges (nature-hedge.js); the old sheet stands in.
  let green=null;try{green=hedgeDress(city)}catch(e){console.error('[nature] hedges',e)}
  const topiary=green?pool(hedgeGeometry(T),green.material,2200,'Mixed garden hedges'):pool(foliage?boxwood():new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({
    map:foliage||null,side:T.DoubleSide,alphaTest:.33,roughness:.917}),2200,'Mixed garden hedges')
  if(green)topiary.customDepthMaterial=green.depth
  const mat=new T.Matrix4(),position=new T.Vector3(),quaternion=new T.Quaternion()
  const scale=new T.Vector3(),rotation=new T.Euler()
  let X=0,Z=0,A=0,N=0,M=0
  function put(u,v,y,w,d,h,tone,pitch=0,store=walls){
    if(store.count>=store.instanceMatrix.count)return
    position.set(X+u*M+v*N,y+h*.5,Z-u*N+v*M)
    quaternion.setFromEuler(rotation.set(pitch,A,0,'YXZ'))
    mat.compose(position,quaternion,scale.set(w,h,d))
    store.setMatrixAt(store.count,mat)
    store.setColorAt(store.count++,tint.setHex(tone))
  }
  const paints=[0x4a4340,0x805638,0x495b56,0x64564e,0x414444,0x574d45,0x385160]
  const inset=[0xe2dacf,0xb4afa4,0xbaa58c,0xbbb5ad,0x968676]
  function addOne(item){
    // The fences of the houses are planned round the whole plot now (yard-plan.js). A second one
    // in front of the door stood inside the first.
    if(item[0]!==null)return
    const [i,x,z,angle,,h,left,right]=item,seed=i===null?106:salt(i)
    X=x;Z=z;N=Math.cos(angle);M=Math.sin(angle);A=Math.atan2(N,M)
    const paint=paints[seed%paints.length],frame=inset[seed%inset.length]
    // Open aperture. The short side rails terminate before the nearest obstacle.
    for(const sign of [-1,1]){
      const span=sign===-1?left:right
      if(!span)continue
      const near=sign*(h*.5+.32),mid=near+sign*span*.5
      const grade=u=>ground(X+u*M,Z-u*N)
      const bottom=grade(mid)
      const rise=.84+.07*(seed%5)
      put(mid,0,bottom-.27,span,.199,.51,frame)
      put(mid,0,bottom+.24,span,.24,.05,0x827869,0,copings)
      for(const u of [near,near+span*sign]){
        put(u,0,grade(u)-.24,.228,.222,rise+.34,frame,0,posts)
        put(u,0,grade(u)+rise+.1,.28,.28,.085,0x6d6962,0,caps)
      }
      if(sign===1){
        // Recessed letterbox, weather cap and the gate latch on the post.
        put(near,.137,bottom+rise-.312,.264,.123,.253,paint,0,fittings)
        put(near,.205,bottom+rise-.127,.194,.02,.04,0x24282b,0,fittings)
        put(near-.102,.022,bottom+rise-.56,.05,.099,.235,0x535558,0,fittings)
      }
      if(seed%4!==0&&span>.99){
        const count=Math.floor(span/.68)
        for(let j=0;j<count;j++){
         const u=near+sign*(j+.5)*span/count,v=-.55
         const a=X+u*M+v*N,b=Z-u*N+v*M
         if(paved(a,b))continue
         const g=ground(a,b),r=.42+.1*Math.sin(j*4.2+seed)
         put(u,v,g+.25,.432,.371,r+.13,green?[0xf2f4e4,0xe2e6cf,0xfff8dc,0xd3dbc4][(j+seed)%4]:foliage?[0xb1bf91,0xb8b48f,0xaebd8b,0x98aa83][(j+seed)%4]:0x456421,0,topiary)
         if((j+seed)%3)put(u,v,g+r+.63,.33,.291,r*.81,green?0xf6f5df:foliage?0xb8c6a7:0x446526,0,topiary)
        }
      }
      if(seed%3===0){
        for(let n=0;n<4;n++)put(mid,0,bottom+.31+n*(rise-.28)*.25,span,.068,(rise-.28)*.173,paint,0,boards)
      }else{
        put(mid,0,bottom+rise-.07,span,.062,.051,paint,0,rails)
        put(mid,0,bottom+.312,span,.052,.037,paint,0,rails)
        const count=Math.ceil(span/(seed%2?.21:.173))
        // Iron rods stand in the rails, wooden boards are nailed on in front of them. Both end above.
        for(let n=1;n<count;n++)seed%2?put(near+sign*n*span/count,0,bottom+.292,.046,.046,rise-.29,paint,0,spears):
          put(near+sign*n*span/count,.044,bottom+.3,.105,.024,rise-.29,paint,0,pickets)
      }
    }
  }
  // The dressing builds one cell of 96 m per call, and calls only come while the visitor moves.
  // After a jump somebody who stood still looked at the bare base houses for good. The missing
  // cells now follow by themselves, one at a time, until a call adds nothing more.
  let wait=null,at=null
  const newest=()=>homeHooks.dress?.root?.children.findLast(o=>o.isGroup)
  function dressing(x,z,alt){
    const before=newest()
    homeHooks.dress.tick(x,z,alt)
    at=[x,z,alt]
    if(newest()===before||wait||typeof setTimeout==='undefined')return
    wait=setTimeout(()=>{wait=null;dressing(...at)},30)
    wait?.unref?.()
  }
  let lastX=Infinity,lastZ=Infinity,drawn=false
  function tick(x,z,alt=0,passing=false){
    homeHooks.dress?.gardens?.(x,z)
    if(passing)return
    homeHooks.finish?.(x,z,alt)
    if(homeHooks.dress)dressing(x,z,alt)
    const show=alt<116
    if(show===drawn&&(x-lastX)**2+(z-lastZ)**2<64)return
    drawn=show;lastX=x;lastZ=z
    for(const tile of paving){
      const {center,radius}=tile.geometry.boundingSphere
      tile.visible=(x-center.x)**2+(z-center.z)**2<(radius+Math.min(760,370+alt*.5))**2
    }
    for(const group of pools){group.visible=show;group.count=0}
    if(!show)return
    const cx=Math.floor(x/48),cz=Math.floor(z/48)
    for(let a=cx-3;a<=cx+3;a++)for(let b=cz-3;b<=cz+3;b++){
      const list=details.get(a*2048+b)
      if(!list)continue
      for(const item of list)if((item[1]-x)**2+(item[2]-z)**2<132*132)addOne(item)
    }
    for(const group of pools){
      for(const attribute of [group.instanceMatrix,group.instanceColor]){
        attribute.clearUpdateRanges()
        if(group.count)attribute.addUpdateRange(0,group.count*attribute.itemSize)
        attribute.needsUpdate=true
      }
    }
  }
  return {tick,paved}
}
