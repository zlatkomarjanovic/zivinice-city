import {thinLeaves} from './foliage.js'
import {gustGLSL,treeBlow} from './tree-cards.js'

// Local metre frame. The outline follows the hedges and walls of the drone film: the west
// side leans out to -30.6 (until December 2026 it was a straight line at -23), the north side
// follows the street, the garage closes the north-east corner.
const lot=[[-16.4,-17.5],[-21.8,-13.6],[-24.8,-11.6],[-30.9,-5],[-27.6,9.5],[-24.6,26.6],[-22.6,45],[-6,57],[4,61],[34,64],[38.5,64],[37.4,16],[37.1,-12.9],[35.2,-14.5],[24.3,-14.5],[23.6,-22.7],[14,-21.9],[-1,-19.7],[-14.6,-17.7]]
// Index crossing edges once for the hundreds of thousands of turf probes.
const strips=[]
for(let i=0,j=lot.length-1;i<lot.length;j=i++){
 const [a,b]=lot[i],[x,y]=lot[j]
 for(let k=Math.floor(Math.min(b,y));k<Math.max(b,y);k++)
  (strips[k+23]??=[]).push(a,b,x,y)
}
export const inLot=(u,v)=>{
 const edges=strips[Math.floor(v)+23]
 if(!edges)return false
 let c=false
 for(let i=0;i<edges.length;i+=4){
  const a=edges[i],b=edges[i+1],x=edges[i+2],y=edges[i+3]
  if(b>v!==y>v&&u<(x-a)*(v-b)/(y-b)+a)c=!c
 }
 return c
}
// Thin wire fence behind the hedges, concrete posts and rails toward the south and east.
// The foot gate in the north-west corner stays open, and so does the drive in the south.
export const fences=[]
for(let i=0;i<lot.length-1;i++)if(![8,13,14].includes(i))fences.push([...lot[i],...lot[i+1],i<6||i>13?'wire':'concrete'])
// Broadleaved trees drawn here, close to the paths. u, v, height.
const grove=[[19.4,-17.3,6.2],[-4.6,36.4,9],[-6.1,41.6,10],[-3.7,47.4,9.4],[-5.4,52.6,8.6],[-14.8,47.4,7],[-9.8,50.4,6.6],
 [5.2,43.2,5.6],[4.3,33,5.2],[-3.9,31.9,4.9],[9.2,52.6,7.4],[13.4,57.6,7.2],[-.4,57.4,8],[6.6,64.2,7]]
// The other trees come from the city's own forest: u, v, height, kind.
export const trees=[[12.35,3.9,9.6,'cypress'],[7.4,25.4,10.5,'birch'],[9.5,30.2,9.5,'birch'],[13.3,29.3,11,'birch'],[16.8,27.4,10,'birch'],
 [22.9,30.6,8.8,'spruce'],[-29.8,3.3,9.5,'linden'],[22.6,43.3,3.6,'plum'],[23.2,48.6,3.4,'plum'],[23.3,53.8,3.7,'plum'],[23.4,59.3,3.5,'plum']]
let sow=90210
const vary=()=>((sow=Math.imul(sow,1664525)+1013904223>>>0)/4294967296)
function row(points,gap,h,spread=.5){
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[x,y]=points[i],n=Math.max(1,Math.round(Math.hypot(x-a,y-b)/gap))
  for(let j=0;j<n;j++)trees.push([a+(x-a)*j/n+(vary()-.5)*.16,b+(y-b)*j/n+(vary()-.5)*.16,h+spread*(vary()-.5),'thuja'])
 }
}
// One clipped thuja every two metres along the street, closer together on the west side.
row([[-13.6,-16.9],[-1,-18.9],[14,-21.1],[22.6,-21.9]],1.95,2.6);row([[-17.3,-16],[-21.6,-12.8],[-24.4,-10.8],[-30,-4.9]],2.05,2.55)
row([[-29.8,-3.4],[-26.9,9.5],[-23.9,26.6],[-21.9,44.6]],1.45,2.1,.4);row([[25.4,28.8],[31.4,29.9]],.88,2.2,.3)
// Shrubs around the paving: 0 green, 1 burgundy barberry, 2 yellow green, u, v, height, colour.
const shrubs=[[-12.8,-9.4,1.5,1],[-13.1,-7.2,1.15,2],[-12.5,-5.1,1.35,1],[-13,-3.6,1.1,2],[-13.4,-1.4,1.3,1],[-14.2,1.2,1,0],[-14.2,6.9,1.5,0],
 [-8.5,-13,1.55,1],[-6.6,-13.6,1.2,2],[-5,-13.5,1.4,1],[-3.1,-12.9,1.35,2],[-1.6,-13.3,1.05,1],[5,-14,1.6,1],[6.3,-12.9,1.25,2],[8.5,-13.1,1.65,1],[10.4,-12.6,1.2,2],
 [13.1,-5.9,1.5,1],[12.6,-7.4,1.25,2],[14.2,-4.6,1.4,1],[13.6,-9.6,1.9,2],[13.2,-1.6,1.3,0],[13.4,.8,1.35,1],[-9.8,-12.8,1.25,0],[13.3,7.4,1.5,2],[14.2,9.6,1.3,2],
 [-2.6,25.4,1.7,0],[-3.9,24.2,2,0],[-8,24.1,1.5,0],[-11.9,18.5,1.4,0],[-9.6,18.1,1.5,0],[-15.6,11.6,1.3,0],[-15.6,14.6,1.2,0],[22.2,-4.7,.75,0],[14.7,43.9,.8,0],[20.4,24.9,1.6,0]]
// The beds are old and grown together: a lower neighbour leans into every coloured shrub,
// always on the side away from the paving.
for(const [u,v,h,c] of shrubs.filter(s=>s[3]&&s[1]<8)){
 const side=Math.abs(v)>Math.abs(u),s=.45+.35*vary(),t=(vary()-.5)*1.5
 shrubs.push([u+(side?t:Math.sign(u)*s),v+(side?Math.sign(v)*s:t),h*(.62+.5*vary()),vary()<.45?c:vary()<.5?0:3-c])
}
const tints=[[.9,.95,.85],[.8,.17,.42],[1.5,1.32,.5]]
export const trunks=grove
export function garden(o){const run=gardenSteps(o);for(;;){const r=run.next();if(r.done)return r.value}}
export function* gardenSteps({T,court,block,beam,groundAt,bare,assets,tex,orchard,joints=[],pots=[],level=0}){
 const {garden:map,bark,lawn}=assets
 lawn.wrapS=lawn.wrapT=T.RepeatWrapping
 bark.wrapS=bark.wrapT=T.RepeatWrapping
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 const up=V(0,1,0),tau=Math.PI*2
 let seed=58356
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const polar=(a,r,h)=>V(r*Math.sin(a),h,r*Math.cos(a))
 const buffer=()=>({p:[],c:[],u:[],i:[],n:[]})
 const geo=b=>{
  const g=new T.BufferGeometry()
  for(const [name,src,size] of [['position',b.p,3],['uv',b.u,2],['color',b.c,3]])
   g.setAttribute(name,new T.Float32BufferAttribute(src,size))
  g.setIndex(b.i)
  if(b.n.length)g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
  else g.computeVertexNormals()
  return g
 }
 const leaf=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.32,roughness:.76,envMapIntensity:.42})
 const barkMat=new T.MeshStandardMaterial({map:bark,bumpMap:bark,bumpScale:.047,vertexColors:true,roughness:.89})
 const wind={value:0}
 function breeze(mat,low){
  mat.customProgramCacheKey=()=>low?'grassWind2':'leafWind2'
  mat.onBeforeCompile=s=>{
   s.uniforms.gardenTime=wind;s.uniforms.zvWindy=treeBlow
   s.vertexShader='uniform float gardenTime;\n'+gustGLSL+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 spot=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    float ripple=zvGust(spot,gardenTime)*(1.4*sin(spot.x*1.81+spot.z*.74+gardenTime*1.92)+.8*sin(spot.z*2.1-gardenTime*2.4)+.5);
    ${low?`float tip=clamp(position.y,0.,1.);
      transformed.x+=ripple*.074*tip;
      transformed.y-=smoothstep(10.,16.,distance(spot,cameraPosition))*1.18;`:
     'transformed.x+=.0037*position.y*ripple+.012*smoothstep(.55,.98,uv.y)*ripple;'}
   `)
   thinLeaves(T,s,low)
  }
 }
 breeze(leaf,false)
 // Bend each spray around its stem. Normals follow the canopy volume.
 function spray(b,origin,dir,width,kind,shade){
  const axis=dir.clone().normalize(),right=axis.clone().cross(V(rand()-.5,rand()-.5,rand()-.5)).normalize()
  if(kind>=2)right.crossVectors(axis,up).normalize()
  const n=right.clone().cross(axis).normalize(),k=b.p.length/3
  const u0=kind%2*.5+.004,v0=kind<2?.506:.078
  for(let j=0;j<=2;j++)for(let i=0;i<=2;i++){
   const x=i*.5-.5,y=j*.5
   const p=origin.clone().addScaledVector(dir,y).addScaledVector(right,x*width)
    .addScaledVector(n,width*(x*x*.29+.086*Math.sin(y*Math.PI)))
   b.p.push(...p.toArray())
   const normal=axis.clone().addScaledVector(right,x*.84).addScaledVector(up,.67).normalize()
   b.n.push(...normal.toArray())
   b.u.push(u0+i*.246,v0+y*(kind<2?.489:.413))
   const c=shade*(.4+y*.57)
   if(kind===3)b.c.push(.92*c,1.03*c,.98*c)
   else if(kind===1)b.c.push(.79*c,.92*c,.83*c)
   else b.c.push(.64*c,.8*c,.69*c)
   if(i<2&&j<2){const a=k+j*3+i;b.i.push(a,a+1,a+4,a,a+4,a+3)}
  }
 }
 // Sweep tapered rings through root buttresses, trunk, limbs and forks.
 function branch(b,path,radii,steps){
  let t=rand(),right=V(1,0,0)
  for(let j=0;j<path.length;j++){
   const p=path[j],axis=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(0,j-1)]).normalize()
   right.addScaledVector(axis,-axis.dot(right)).normalize()
   const other=axis.clone().cross(right),k=b.p.length/3
   if(j)t+=path[j-1].distanceTo(p)*.85
   for(let i=0;i<=steps;i++){
    const a=tau*i/steps,r=radii[j]*(1+.07*Math.cos(5*a+j*.25))
    const pt=p.clone().addScaledVector(right,r*Math.cos(a)).addScaledVector(other,r*Math.sin(a))
    b.p.push(...pt.toArray());b.u.push(i/steps,t)
    const c=.34+.49*Math.min(1,Math.max(0,p.y*3))
    b.c.push(c,c,c)
    const a0=k+i-steps-1
    if(j&&i<steps)b.i.push(a0,a0+1,k+i,k+i,a0+1,k+i+1)
   }
  }
 }
 function* tree(){
  const wood=buffer(),leaves=buffer(),spread=.84+.36*rand()
  const centre=t=>V(.13*Math.sin(t*2),t,.14*Math.sin(t))
  branch(wood,[V(0,-.12,0),V(0,.16,0),centre(.87),centre(2.3),centre(3.8),centre(5.4),centre(6.95)],[.318,.224,.158,.139,.105,.069,.017],12)
  for(let j=0;j<7;j++){
   const a=j*2.4
   branch(wood,[V(0,.32,0),polar(a,.24,.067),polar(a,.65,-.068)],[.13,.092,.018],6)
  }
  for(let j=0;j<21;j++){
   if(!(j&3))yield
   const t=j/21,a=j*2.4+rand()*.35,h=2.04+t*4.25
   const r=(1.39+rand()*.82)*spread*Math.sqrt(1-t*.86)
   const root=centre(h),knee=root.clone().add(polar(a-.24,r*.39,.69+rand()*.39))
   const end=root.clone().add(polar(a,r,1.24+rand()*.89))
   branch(wood,[root,knee,end],[.089-t*.042,.045,.012],7)
   for(let f=-1;f<=1;f++){
    const base=knee.clone().lerp(end,.38+rand()*.31)
    const fork=base.clone().add(polar(a+f*1.13,.51+rand()*.53,.41+rand()*.51))
    branch(wood,[base,fork],[.032,.006],5)
    for(let i=0;i<6;i++){
     const origin=base.clone().lerp(fork,.2+rand()*.79)
     const dir=polar(a+rand()*tau,.51+rand()*.47,.12+rand()*.88)
     spray(leaves,origin,dir,.92+rand()*.47,0,.55+.37*t+.43*rand())
    }
   }
  }
  return [geo(wood),geo(leaves)]
 }
 const near=[],grass=[]
 function batch(g,m,rows,name,detailed=false){
  const o=new T.InstancedMesh(g,m,rows.length),dummy=new T.Object3D()
  o.name=name
  for(const [i,[x,z,h,y=groundAt(x,z),tint=[1,1,1]]] of rows.entries()){
   const width=detailed&&g===turf?2.12*h:h
   dummy.position.set(x,y,z);dummy.scale.set(width*(.89+.22*rand()),h,width)
   dummy.rotation.y=rand()*tau
   dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)
   o.setColorAt(i,new T.Color().setRGB(tint[0]*(.78+.23*rand()),tint[1]*(.78+.22*rand()),tint[2]*(.81+.18*rand())))
  }
  o.castShadow=!detailed;o.receiveShadow=true
  court.add(o);near.push(o)
  return o
 }
 for(let k=0;k<4;k++){
  const rows=(orchard||grove).filter((_,i)=>i%4===k).map(([x,z,h])=>[x,z,h/8.77])
  yield
  const [wood,leaves]=yield* tree(),s=seed
  batch(wood,barkMat,rows,'Lipa · deblo')
  seed=s
  batch(leaves,leaf,rows,'Lipa · krošnja')
 }
 if(orchard)return now=>{wind.value=now*.001}
 const bush=buffer()
 for(let i=0;i<112;i++){
  const a=i*2.4,y=rand(),d=.256*Math.sqrt(1-y)
  spray(bush,polar(a,d*.78,y*.59),polar(a,d*.86,.31+rand()*.14),.348,1,.72+rand()*.5)
 }
 const boxes=geo(bush)
 batch(boxes,leaf,shrubs.map(([u,v,h,c])=>[u,v,h,groundAt(u,v)-.02,tints[c]]),'Šimšir')
 yield
 const planters=[]
 // White fluted boxes stand on the coping of the terrace walls.
 for(const [u,v,turned] of pots){
  const y=level+.15,p=(x,h,z,w,t,d,c)=>block(court,c,...(turned?[u+z,h,v+x,d,t,w]:[u+x,h,v+z,w,t,d]),'lacquer')
  p(0,y,0,.78,.34,.36,0xdfe0dc);p(0,y+.3,0,.84,.055,.42,0xe8e8e4);p(0,y+.345,0,.7,.02,.28,0x4a3c2e)
  for(let j=0;j<7;j++)for(const s of [-1,1])p(-.33+j*.11,y+.03,s*.187,.05,.26,.018,0xeeeeea)
  for(const k of [-1,0,1])planters.push(turned?[u,v+k*.24,.42+rand()*.3,y+.34]:[u+k*.24,v,.42+rand()*.3,y+.34])
 }
 batch(boxes,leaf,planters,'Žardinjere')
 // A continuous lawn under the close grass. Do not cover the paving or street.
 const sod=buffer(),shade=[...grove.map(([x,z,h])=>[x,z,h*.31]),...shrubs.map(([x,z,h])=>[x,z,h*.51])]
 const safe=(u,v)=>inLot(u,v)&&!bare(u,v)
 const tuft=buffer(),clover=buffer()
 // Use a diffuse model for the high-count grass. The directional lobe still
 // receives the current light colour and shadow, like the shrubs above it.
 const low=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.29})
 breeze(low,true)
 for(let i=0;i<3;i++)spray(tuft,V(0,-.073,0),polar(i*2.1,.26,.82),1.82,2,1.04)
 for(let i=0;i<3;i++)spray(clover,V(0,-.02,0),polar(i*2.1,.36,.96),1.32,3,1.24)
 // Thin tapered blades break the silhouette between textured tufts.
 for(let j=0;j<8;j++){
  const a=j*2.4,r=.33+rand()*.99,t=.41+rand()*.76,k=tuft.p.length/3
  for(const [side,y] of [[-1,-.1],[1,-.1],[-.52,.45],[.52,.45],[0,1]]){
   const p=polar(a,r+.3*y*y,t*y).add(polar(a+1.57,.009*side,0))
   tuft.p.push(...p.toArray());tuft.u.push(.245,.102);tuft.n.push(0,1,0)
   tuft.c.push(.48+y*.21,.6+y*.34,.46+y*.21)
  }
  tuft.i.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
 }
 const turf=geo(tuft),flowers=geo(clover)
 const tiles=new Map()
 for(let z=-23;z<=63;z++)for(let x=-31;x<39;x++){
  if(x===-31)yield
  // Whole cells, so the lawn ends under the hedges and never in front of them.
  if(![[.5,.5],[0,0],[1,0],[0,1],[1,1]].some(([a,b])=>inLot(x+a,z+b)))continue
  const k=sod.p.length/3
  for(const [u,v] of [[x,z],[x,z+1],[x+1,z+1],[x+1,z]]){
   sod.p.push(u,groundAt(u,v)+.026,v);sod.u.push(u*.49,v*.49)
   let ao=1
   for(const [a,b,r] of shade){
    const d=((u-a)**2+(v-b)**2)/(r*r)
    if(d<1.9)ao*=1-.48*Math.exp(-2.15*d)
   }
   const s=ao*(1.01+.043*Math.sin(u*1.1)+.066*Math.sin(u*.72+v*.26)+.071*rand())
   sod.c.push(.932*s,1.012*s,.924*s)
  }
  sod.i.push(k,k+1,k+2,k+2,k+3,k)
  if(!safe(x+.5,z+.5)&&!safe(x,z))continue
  const tx=Math.floor(x/8),tz=Math.floor(z/8),id=tx*100+tz
  if(!tiles.has(id))tiles.set(id,{x:tx*8+4,z:tz*8+4,sprigs:[],flowers:[]})
  const tile=tiles.get(id)
  for(let j=0;j<17;j++){
   const u=x+rand(),v=z+rand()
   if(!safe(u,v)||!safe(u-.13,v-.13)||!safe(u+.13,v+.13))continue
   const h=.039+.029*rand()+.009*Math.sin(u*.52+v*.63)
   tile.sprigs.push([u,v,h,groundAt(u,v)+.023])
   if(rand()<.034)tile.flowers.push([u,v,h*1.26,groundAt(u,v)+.023])
  }
 }
 // Creased leaves settle into the short turf beneath tree crowns.
 // One indexed batch keeps this small detail independent of grass culling.
 const litter=buffer()
 for(const [u,v,h] of grove)for(let j=0;j<26;j++){
  if(!j)yield
  const a=rand()*tau,r=.29+Math.pow(rand(),.64)*h*.31
  const x=u+r*Math.sin(a),z=v+r*Math.cos(a)
  if(!safe(x,z)||!safe(x-.12,z-.12)||!safe(x+.12,z+.12))continue
  const yaw=rand()*tau,dx=Math.cos(yaw),dz=Math.sin(yaw),length=.067+rand()*.063
  const k=litter.p.length/3,tone=.45+rand()*.41
  for(const [along,across,bend] of [[0,0,.05],[.28,.32,.115],[.39,0,.02],[.28,-.32,.108],[.69,.26,.061],[.71,0,.018],[.69,-.26,.107],[1,0,.156]]){
   const px=x+(along*dx-across*dz)*length,pz=z+(across*dx+along*dz)*length
   litter.p.push(px,groundAt(px,pz)+.043+bend*length,pz)
   const t=tone*(.79+along*.21-.08*Math.abs(across))
   litter.c.push(.38*t,.227*t,.056*t);litter.u.push(along,across)
  }
  for(const index of [0,1,2,2,3,0,1,4,2,4,5,2,2,5,3,5,6,3,4,7,5,5,7,6])litter.i.push(k+index)
 }
 const floorLeaves=new T.Mesh(geo(litter),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 floorLeaves.name='Listovi ispod lipa'
 floorLeaves.receiveShadow=true;court.add(floorLeaves)
 const ground=new T.Mesh(geo(sod),new T.MeshStandardMaterial({vertexColors:true,map:lawn,
  color:0xd2afb6,roughness:1,normalMap:tex.grass_ground_nor||null,normalScale:new T.Vector2(.51,.51)}))
 ground.material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float value=dot(diffuseColor.rgb,vec3(.24,.66,.1));
   diffuseColor.rgb=mix(vec3(value)*vec3(1.06,1.,.62),diffuseColor.rgb,.5);
   // Mix two broad, non-aligned meadow patterns to break the tiled grass.
   float wav=sin(dot(vMapUv,vec2(.54,.32)))+sin(dot(vMapUv,vec2(-1.14,1.56)));
    vec3 secondGrass=texture2D(map,mat2(.615,.411,-.411,.615)*vMapUv+.187).rgb;
    diffuseColor.rgb*=clamp(.83+secondGrass*1.21,.89,1.175);
   diffuseColor.rgb*=1.+vec3(.112,.061,.059)*wav;
   // From the air the lawn takes the tone of the open ground, or its edge would show.
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.26,1.05,1.6),smoothstep(24.,62.,length(vViewPosition)));
  `)
 }
 ground.receiveShadow=true;ground.name='Travnjak';court.add(ground)
 // Merge the small clover patches. Only nearby turf cells draw fine blades.
 yield
 const cover=[]
 for(const tile of tiles.values()){
  yield
  if(tile.sprigs.length)grass.push([batch(turf,low,tile.sprigs,'Trava',true),tile.x,tile.z])
  cover.push(...tile.flowers)
 }
 const daisies=batch(flowers,low,cover,'Djetelina',true)
 // Weeds in the open joints of the terraces.
 const weeds=batch(turf,low,joints.map(([u,v])=>[u,v,.035+.05*rand()*rand(),level-.02]),'Trava u fugama',true)
 for(const [x,z,a,b,kind] of fences){
  const n=Math.ceil(Math.hypot(x-a,z-b)/2.49)
  const p=(j,h)=>{const u=x+(a-x)*j/n,v=z+(b-z)*j/n;return [u,groundAt(u,v)+h,v]}
  for(let j=0;j<=n;j++){
   const [u,y,v]=p(j,0)
   if(kind==='wire'){
    block(court,0x8f9494,u,y-.05,v,.045,1.4,.045,'brass')
    if(j)for(const h of [.1,.38,.66,.94,1.22])beam(court,0x8a908e,p(j-1,h),p(j,h),.009,'brass')
    if(j)for(let t=1;t<12;t++)beam(court,0x8a908e,p(j-t/12,.1),p(j-t/12,1.22),.006,'brass')
    continue
   }
   block(court,0xaaa89f,u,y-.04,v,.164,1.297,.164,'concrete')
   block(court,0xc9c5b9,u,y+1.257,v,.197,.06,.197,'stone')
   if(!j)continue
   beam(court,0xb9b3a4,p(j-1,.099),p(j,.099),.176,'concrete')
   for(const h of [.25,1.12])beam(court,0x535f55,p(j-1,h),p(j,h),.035,'brass')
   for(let t=1;t<15;t++)beam(court,0x4e5a51,p(j-t/15,.209),p(j-t/15,1.147),.016,'brass')
  }
 }
 return (x,z,alt,now)=>{
  wind.value=now*.001
  const visible=alt<155&&Math.hypot(x-6,z-19)<265
  for(const m of near)m.visible=visible
  const close=visible&&alt<20&&!(Math.abs(x)<9.56&&Math.abs(z)<8.7)
  for(const [m,u,v] of grass)m.visible=close&&((x-u)**2+(z-v)**2<22*22)
  daisies.visible=floorLeaves.visible=weeds.visible=close
 }
}
