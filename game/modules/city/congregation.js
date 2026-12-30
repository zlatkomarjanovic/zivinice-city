import {decode64} from './engine/base64.js'

// Decode the same packed poses for the browser, tests and the offline exporter.
export async function loadParishAssets(T,data,decode){
 const texture=async(bytes,flipY)=>{
  const canvas=await decode(bytes),map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.flipY=flipY;map.anisotropy=4
  return map
 }
 const array=(s,type)=>new type(decode64(s).buffer)
 const floats=(s,type,divisor)=>{
  const data=array(s,type),out=new Float32Array(data.length)
  for(let i=0;i<data.length;i++)out[i]=data[i]/divisor
  return out
 }
 const pieces=data.people.map(async (raw,i)=>{
  const atlas=texture(raw.atlas,false),g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(floats(raw.p,Int16Array,18000),3))
  g.setAttribute('uv',new T.BufferAttribute(floats(raw.u,Uint16Array,65535),2))
  g.setAttribute('color',new T.BufferAttribute(array(raw.c,Uint8Array),3,true))
  g.setIndex(new T.BufferAttribute(array(raw.i,Uint16Array),1))
  g.computeVertexNormals();g.computeBoundingBox()
  // Standing pose of the same vertices, from prepare-standing.mjs. Kept beside the geometry:
  // the people on the street share it and never stand up from a bench.
  if(raw.s){
   const up=new T.BufferGeometry()
   up.setIndex(g.index)
   up.setAttribute('position',new T.BufferAttribute(floats(raw.s,Int16Array,16000),3))
   up.computeVertexNormals()
   const normals=up.attributes.normal.array,packed=new Int8Array(normals.length)
   for(let j=0;j<normals.length;j++)packed[j]=Math.round(normals[j]*127)
   g.standing={position:up.attributes.position,normal:new T.BufferAttribute(packed,3,true)}
  }
  const map=await atlas
  const mat=new T.MeshStandardMaterial({map,alphaTest:.39,roughness:.79,vertexColors:true,side:T.DoubleSide,envMapIntensity:.44})
  mat.name='Odjeća i lice '+(i+1)
  const mesh=new T.Mesh(g,mat)
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
 })
 const [figures,jordan,saints,icons,garden,bark,lawn]=await Promise.all([Promise.all(pieces),texture(data.jordan,true),texture(data.saints,true),texture(data.icons,true),texture(data.garden,true),texture(data.bark,true),texture(data.lawn,true)])
 return {figures,jordan,saints,icons,garden,bark,lawn,tree:data.tree}
}

// Figure, place along the bench, bench from the front. No two of a kind in one row.
export const seats=[
 [0,-2.12,0],[1,-3.07,0],[3,2.89,0],[4,5.48,0],
 [2,1.84,1],[5,4.46,1],[6,-4.55,1],[7,-5.48,1],
 [3,-2.56,2],[6,3.25,2],[1,6,2],
 [4,-1.83,3],[5,-3.91,3],[0,4.74,3],[7,2.34,3],
 [2,-5.42,4],[1,1.89,4],[3,4.38,4],
 [7,-2.38,5],[6,-3.62,5],[4,3.19,5],
 [5,-5.33,6],[0,1.91,6],[2,5.23,6],
 [1,-3.12,7],[3,-5.93,7],[6,3.79,7]
]
// Latecomers by the back wall, on their feet the whole time: figure, u, v, turned.
export const standing=[[2,-4.05,7.55,.06],[7,-4.72,7.75,-.1],[4,3.72,7.6,-.05]]
// A service in short: three minutes, of which people stand for one.
const ROUND=176,RISE=104,SIT=166
const praying=new Set([0,3,5])
import {inTurns} from './engine/in-turns.js'
export function seatPeople(options){return inTurns(null,seatPeopleSteps(options))}
export function* seatPeopleSteps({T,group,figures,F,pews}){
 const clock={value:0},tick=[],tau=Math.PI*2
 const chance=(j,k)=>{const n=Math.sin(j*12.9898+k*78.233)*43758.5453;return n-Math.floor(n)}
 const coats=[[1,1,1],[.46,.61,.75],[.64,.45,.39],[.58,.84,.62],[.34,.36,.46],[.82,.7,.52],[.62,.3,.34],[.45,.55,.42],[.9,.88,.84],[.28,.26,.27],[.7,.58,.72],[.5,.42,.33]]
 const hair=[[1,1,1],[.55,.5,.48],[1.25,1.05,.8],[.8,.62,.5],[1.4,1.38,1.36]]
 const all=[...seats.map(([type,x,r],j)=>({type,x,z:pews[r]-.078,yaw:Math.PI+Math.sign(x)*(.034+.049*Math.sin(3.72*j)),j})),
  ...standing.map(([type,x,z,a],j)=>({type,x,z,yaw:Math.PI+a,j:seats.length+j,always:true}))]
 const books=[],q=new T.Object3D(),mean=(p,test)=>{
  const s=[0,0,0];let n=0
  for(let i=0;i<p.count;i++)if(test(p.getX(i),p.getY(i),p.getZ(i),i)){s[0]+=p.getX(i);s[1]+=p.getY(i);s[2]+=p.getZ(i);n++}
  return s.map(v=>v/Math.max(1,n))
 }
 for(const [type,source] of figures.entries()){
  yield
  const rows=all.filter(p=>p.type===type)
  if(!rows.length)continue
  const base=source.geometry,g=new T.BufferGeometry(),up=base.standing||{position:base.attributes.position,normal:base.attributes.normal}
  for(const k of ['position','normal','uv','color'])g.setAttribute(k,base.attributes[k])
  g.setIndex(base.index);g.setAttribute('upPosition',up.position);g.setAttribute('upNormal',up.normal)
  // Middle of the head and of the right hand in both poses, by the same vertices.
  const p=base.attributes.position,uv=base.attributes.uv,crown=base.boundingBox.max.y,skin=i=>uv.getX(i)<.625&&uv.getY(i)<.625
  const face=[];for(let i=0;i<p.count;i++)if(p.getY(i)>crown-.2&&skin(i))face.push(i)
  const headIn=new Set(face),head=mean(p,(x,y,z,i)=>headIn.has(i)),headUp=mean(up.position,(x,y,z,i)=>headIn.has(i))
  const palm=new Set();for(let i=0;i<p.count;i++)if(skin(i)&&p.getZ(i)>.2&&p.getY(i)>.56&&p.getY(i)<.86&&p.getX(i)<0)palm.add(i)
  const hand=mean(p,(x,y,z,i)=>palm.has(i)),handUp=mean(up.position,(x,y,z,i)=>palm.has(i))
  const coat=new Float32Array(rows.length*3),tint=new Float32Array(rows.length*3),beat=new Float32Array(rows.length*4)
  rows.forEach((row,n)=>{
   const {j}=row,c=coats[(j*5+type*3)%coats.length],h=hair[Math.floor(chance(j,3)*hair.length)],k=.9+.2*chance(j,type)
   coat.set(c.map(v=>Math.min(1.2,v*k)),n*3);tint.set(h,n*3)
   // Phase, how far risen, how much the head looks about, whether pages are turned.
   row.book=!praying.has(type)&&!row.always&&chance(j,9)<.8
   beat.set([j*2.399%tau,row.always?1:0,praying.has(type)?.05:.2,row.book?1:0],n*4)
  })
  const m=source.material.clone();m.name=source.material.name;m.customProgramCacheKey=()=>'naveVisitors2'
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{massTime:clock,headIn:{value:new T.Vector3(...head)},headUp:{value:new T.Vector3(...headUp)},handIn:{value:new T.Vector3(...hand)},handUp:{value:new T.Vector3(...handUp)}})
   s.vertexShader=`attribute vec3 upPosition,upNormal,coat,hairTint;attribute vec4 beat;uniform float massTime;uniform vec3 headIn,headUp,handIn,handUp;varying vec3 vCoat,vHair;
   float headShare,headTurn,headNod;
   void nodding(){
    float t=massTime,f=beat.x;
    headShare=smoothstep(headIn.y-.17,headIn.y-.07,position.y);
    headTurn=beat.z*(smoothstep(.35,.9,sin(t*.093+f*3.))-smoothstep(.45,.95,sin(t*.071+f*5.)))+.02*sin(t*.31+f);
    headNod=.018*sin(t*.23+f*2.)+beat.w*.07;
   }
   vec3 turned(vec3 v){
    float a=headTurn*headShare,b=headNod*headShare;
    v=vec3(cos(a)*v.x+sin(a)*v.z,v.y,cos(a)*v.z-sin(a)*v.x);
    return vec3(v.x,cos(b)*v.y-sin(b)*v.z,cos(b)*v.z+sin(b)*v.y);
   }
   `+s.vertexShader.replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    nodding();vCoat=coat;vHair=hairTint;
    objectNormal=turned(normalize(mix(objectNormal,upNormal,beat.y)));
   `).replace('#include <begin_vertex>',`
    float risen=beat.y,sway=sin(3.14159*risen);
    vec3 transformed=mix(position,upPosition+vec3(0.,0.,.27),risen);
    // Leaning forward while getting up.
    transformed.z+=.13*sway*smoothstep(.45,1.15,position.y);
    vec3 pivot=mix(headIn,headUp+vec3(0.,0.,.27),risen)-vec3(0.,.1,.0)+vec3(0.,0.,.13*sway);
    transformed=pivot+turned(transformed-pivot);
    float breath=sin(massTime*(1.35+.2*sin(beat.x*7.))+beat.x*4.);
    float chest=smoothstep(.62,.82,position.y)*(1.-smoothstep(headIn.y-.24,headIn.y-.12,position.y));
    transformed+=vec3(0.,.0022,.0042)*breath*chest;
    transformed.x+=.006*sin(massTime*.17+beat.x)*smoothstep(.5,1.3,position.y);
    // The right hand lifts a page across about twice a minute.
    float page=fract(massTime*.036+beat.x),lift=beat.w*sin(3.14159*smoothstep(0.,.05,page)*(1.-smoothstep(.0499,.05,page)));
    transformed+=lift*vec3(.11,.05,.0)*(1.-smoothstep(.03,.2,distance(position,handIn)));
   `)
   s.fragmentShader='varying vec3 vCoat,vHair;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    if(vMapUv.y>.625&&vMapUv.x<.375)diffuseColor.rgb*=vCoat;
    if(vMapUv.y<.375&&vMapUv.x>.625)diffuseColor.rgb*=vHair;
   `).replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    vec3 wn=inverseTransformDirection(normal,viewMatrix);
    float wrap=.46+.38*wn.y+.24*wn.x;
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.55,.408,.28)*wrap;
   `)
  }
  for(const [name,array,size] of [['coat',coat,3],['hairTint',tint,3],['beat',beat,4]])g.setAttribute(name,new T.InstancedBufferAttribute(array,size))
  const set=new T.InstancedMesh(g,m,rows.length);set.name='Vjernik '+(type+1)
  rows.forEach((row,n)=>{
   q.position.set(row.x,F,row.always?row.z+.27:row.z);q.rotation.set(0,row.yaw,0);q.scale.set(.985+.06*chance(row.j,1),.975+.05*chance(row.j,2),1);q.updateMatrix();set.setMatrixAt(n,q.matrix)
   if(row.book)books.push({matrix:q.matrix.clone(),hand,handUp,set,n,phase:beat[n*4]})
   // Some get up at once, some take their time, and two stay seated.
   if(!row.always&&row.j%13!==7)tick.push({g,n,delay:chance(row.j,5)*2.6,pace:1.1+chance(row.j,6)*.9})
  })
  // Floor and walls already carry soft contact shade. The roof keeps the sun off the rest.
  set.castShadow=false;set.receiveShadow=true;set.computeBoundingSphere();set.boundingSphere.radius+=.6;group.add(set)
 }
 // Open hymn books. The last strip of the page is the one that turns.
 if(books.length){
  const pos=[],col=[],idx=[],turn=[]
  const sheet=(x,X,y,Y,c,leaf=0)=>{const k=pos.length/3;for(const [a,b,z] of [[x,y,-.085],[X,Y,-.085],[X,Y,.085],[x,y,.085]]){pos.push(a,b,z);col.push(...c);turn.push(leaf)}idx.push(k,k+2,k+1,k,k+3,k+2)}
  sheet(-.128,0,.012,-.004,[.16,.05,.06]);sheet(0,.128,-.004,.012,[.16,.05,.06])
  sheet(-.12,0,.03,.012,[.86,.82,.72]);sheet(0,.12,.012,.03,[.86,.82,.72]);sheet(.002,.118,.013,.031,[.9,.86,.77],1)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('leaf',new T.Float32BufferAttribute(turn,1));g.setIndex(idx);g.computeVertexNormals()
  const beat=new T.InstancedBufferAttribute(new Float32Array(books.length*2),2),lift=new T.InstancedBufferAttribute(new Float32Array(books.length*3),3);g.setAttribute('bookBeat',beat);g.setAttribute('bookUp',lift)
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});m.customProgramCacheKey=()=>'naveBooks'
  m.onBeforeCompile=s=>{s.uniforms.massTime=clock;s.vertexShader='attribute float leaf;attribute vec2 bookBeat;attribute vec3 bookUp;uniform float massTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float page=fract(massTime*.036+bookBeat.x),a=leaf*3.0*smoothstep(0.,.05,page)*step(page,.985);
   transformed.xy=vec2(cos(a)*position.x-sin(a)*(position.y-.012),.012+sin(a)*position.x+cos(a)*(position.y-.012));
   // Tilted toward the reader, then carried along when he stands.
   transformed.yz=vec2(.88*transformed.y-.47*transformed.z,.88*transformed.z+.47*transformed.y);
   transformed+=bookUp*bookBeat.y;`)}
  const set=new T.InstancedMesh(g,m,books.length);set.name='Pjesmarice';set.receiveShadow=true;set.castShadow=false
  books.forEach((b,i)=>{
   set.setMatrixAt(i,b.matrix.clone().multiply(new T.Matrix4().makeTranslation(0,b.hand[1]+.035,b.hand[2]+.03)))
   beat.setXY(i,b.phase,0);lift.setXYZ(i,0,b.handUp[1]-b.hand[1],b.handUp[2]+.27-b.hand[2])
   const t=tick.find(t=>t.g===b.set.geometry&&t.n===b.n);if(t)t.book=[beat,i]
  })
  set.computeBoundingSphere();set.boundingSphere.radius+=.8;group.add(set)
 }
 return (u,v,now)=>{
  group.visible=Math.abs(u)<9.6&&Math.abs(v)<13.65
  if(!group.visible)return
  const t=now*.001;clock.value=t%5400
  const s=t%ROUND
  for(const row of tick){
   const x=Math.min(1,Math.max(0,(s-RISE-row.delay)/row.pace))-Math.min(1,Math.max(0,(s-SIT-row.delay*.7)/row.pace)),y=x*x*(3-2*x)
   const beat=row.g.attributes.beat
   if(Math.abs(beat.getY(row.n)-y)<1e-4)continue
   beat.setY(row.n,y);beat.needsUpdate=true
   if(row.book){row.book[0].setY(row.book[1],y);row.book[0].needsUpdate=true}
  }
 }
}
