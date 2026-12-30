import {streetElevations} from './boulevard-facades.js'
import {addFixture,addPost} from './fixture-lights.js'
import {boulevardStone} from './paving.js'
import {courtStone,tones,flagTile} from './court-paving.js'
import {shopKit} from './shopkit.js'
// Local metres along the measured east frontage of the restaurant.
// Positive s points towards Islamski centar. Positive v points across the walk.
import {poolMaterial} from './pool.js'
import {courtS,courtV,courtOrigin,haremEdge,haremBack,haremLift,inHarem} from './sebilj-site.js'
export const twinLamps=[[-54,-6.6],[-34,-10.4],[-12.5,8.7],[-11,-11.8],[5.5,8.7],[9,-11.8],[23.5,8.6],[29,-11.8],[47,-11.6],[53.6,8.5],[57,-2.6],[76,-.7],[69,-5.7],[108,5.24],[107,-7.2],[131,-9.1],[132,4.9]]
export function boulevard(city) {
  const {T,D,scene,ground,mats}=city
  let sk={ready:()=>false}
  try{sk=shopKit(city)}catch(e){console.error('[centre]',e)}
  const yawOf=side=>Math.atan2(side*Math.sin(Math.atan2(6.78,2.61)),-side*Math.cos(Math.atan2(6.78,2.61)))
  const A=Math.atan2(6.78,2.61), C=Math.cos(A), S=Math.sin(A), PI=Math.PI
  const loc=(s,v)=>[94.635+s*C+v*S,-437.2+s*S-v*C]
  const local=(x,z)=>[(x-94.635)*C+(z+437.2)*S,(x-94.635)*S-(z+437.2)*C]
  const base=(s,v)=>ground(...loc(s,v))+.284
  const path=[[-76,5.25],[-25,5.25],[5,5.25],[16,2],[38,-1.5],[62,-5.8],[88,-6.4],[102,-4.1],[117,-3.9],[139,-5.9]]
  const street='Bulevar Nesiba Malkića'
  D.streets.push([street,path.map(([s,v])=>loc(s,v))])
  const root=new T.Group()
  root.name=street
  scene.add(root)
  let seed=48128
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const shadow=0x3e3832, iron=0x262a2c, steel=0xa6a6a2, paper=0xf3eee1, oak=0x956544
  const ice=0x7b99a6, spruce=0x1e5854
  const batches=new Map(), tmp=new T.Object3D()
  let zone='sjever', ref=0
  function box(s,v,y,w,d,h,col,kind='stone',yaw=0,lean=0,tilt=0){
    if(!(w>0&&d>0&&h>0))throw new Error('Invalid dimension in '+zone)
    const [x,z]=loc(s,v)
    tmp.position.set(x,ref+y+h/2,z)
    tmp.rotation.set(lean,-A-yaw,tilt,'YXZ')
    tmp.scale.set(w,h,d)
    tmp.updateMatrix()
    const key=zone+' '+kind
    if(!batches.has(key))batches.set(key,{kind,list:[]})
    batches.get(key).list.push([tmp.matrix.clone(),col])
  }

  // Paving follows the terrain mesh. Main strip, inlaid border and flanks
  // have independent UVs and the same shared edge vertices.
  const cross=[[-76,-4,.4],[-41,-13.1,-8.9],[-24,-13.7,-9.4],[-15.51,-13.7,-9.4],[-15.5,-13.7,13.2],[7,-13.7,13.9],[17,-13.7,14.8],[35,-13.7,14.8],[51,-13.6,14.8],[60,-13.6,14.4],[80,-14.9,14.4],[87,-14.7,9.4],[120,-13.7,9.4],[139,-12,9.3]]
  function sample(rows,s,k){
    let i=1
    while(i<rows.length-1&&rows[i][0]<s)i++
    const a=rows[i-1],b=rows[i]
    return a[k]+(b[k]-a[k])*(s-a[0])/(b[0]-a[0])
  }
  const paved=(x,z)=>{
    if(x<18||x>166||z< -520||z> -280)return false
    const [s,v]=local(x,z)
    return s>50.68&&s<76.68&&v>=-58.3&&v<=-13||inHarem(s,v)||s>=-76&&s<=139&&v>=sample(cross,s,1)&&v<=sample(cross,s,2)
  }
  const finish=new T.MeshStandardMaterial({...boulevardStone(T,mats),vertexColors:true,roughness:.78})
  finish.customProgramCacheKey=()=>'bulevarJoints2'
  finish.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     #ifdef USE_MAP
      vec2 flagTile=vMapUv*8.;
      vec2 aa=clamp(fwidth(flagTile),.002,.4);
      vec2 borderDist=abs(fract(flagTile+.5)-.5);
      vec2 seam=(1.-smoothstep(vec2(.002),aa+.006,borderDist))*min(vec2(1.),.019/aa);
      float mineral=fract(52.982*fract(dot(floor(flagTile),vec2(.06711,.00584))));
      // Sparse charcoal inlays in the broad paving before the cafe terraces.
      vec2 tile=floor(flagTile);
      float island=(1.-smoothstep(4.,5.,abs(tile.y+6.)))*smoothstep(106.,111.,tile.x)*(1.-smoothstep(161.,166.,tile.x));
      float inlay=step(.928,fract(dot(tile,vec2(.379,.633))+sin(tile.x*.36+tile.y)));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.32,.35,.38),island*inlay);
      diffuseColor.rgb*=mix(vec3(.83,.82,.795),vec3(1.07,1.075,1.08),mineral)*(1.-.36*max(seam.x,seam.y));
     #endif`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     #ifdef USE_MAP
      float pavingPolish=fract(dot(floor(vMapUv*8.),vec2(.4189,.2663)));
      float wheelTrack=exp(-5.*pow(abs(abs(vMapUv.y*3.52+7.)-.66),2.));
      roughnessFactor=clamp(roughnessFactor+.076*(pavingPolish-.5)-.058*wheelTrack,.44,.99);
     #endif`)
  }
  finish.userData.cityFinish='paved'
  const xyz=[],uv=[],tone=[],tri=[]
  // Continuous stone courses from the promenade through the mosque gate.
  const fields={flag:{xyz:[],uv:[],tone:[],tri:[],tile:flagTile}}
  function slabRow(s,l,r,s2,l2,r2,c,field){
    const {xyz:X,uv:U,tone:K,tri:I}=field||{xyz,uv,tone,tri},start=X.length/3
    for(const [p,q] of [[s,l],[s,r],[s2,l2],[s2,r2]]){
      const [x,z]=loc(p,q)
      X.push(x,ground(x,z)+haremLift(p,q),z)
      if(field)U.push(p/field.tile,q/field.tile);else U.push((p+76)/3.52,q/3.52)
      const color=new T.Color(c)
      // Dust, sheltered shop returns and occasional discoloured stone.
      const depth=Math.min(Math.abs(q-sample(cross,p,1)),Math.abs(q-sample(cross,p,2)))
      const cover=q< -16?Math.min(Math.abs(q+26.49),Math.abs(p-87.39),Math.abs(q+52.45)):depth
      const wear=.88+.042*Math.cos(.874*x+.281*z)+.024*Math.sin(2.3*x-1.78*z)-.19*Math.exp(-cover*.87)
      K.push(color.r*wear,color.g*wear,color.b*wear)
    }
    I.push(start,start+2,start+1,start+1,start+2,start+3)
  }
  // Two dark lanes run straight along both sides of the canopy row (Drone01 179 s,
  // Walk01 640 to 690 s). v of their centre lines, 3.1 m wide.
  const west=[[-15.5,-8.6],[54,-8.6],[66,-7.4],[98.1,-7.1]],east=[[-15.5,6.05],[76,6.05],[88,5.2],[98.1,3.21]]
  const limits=s=>{
    const mid=sample([[96,3.21],[114,3.21],[139,1.69]],s,1),left=sample(cross,s,1),right=sample(cross,s,2)
    return [left,(left+mid-1.54)/2,mid-1.54,mid-1.32,mid+1.32,mid+1.54,(right+mid+1.54)/2,right]
  }
  const lanes=s=>{
    const w=sample(west,s,1),e=sample(east,s,1),left=sample(cross,s,1),right=sample(cross,s,2)
    return [left,w-1.78,w-1.56,w+1.56,w+1.78,(w+e)/2,e-1.78,e-1.56,e+1.56,e+1.78,right]
  }
  // The wide flags end at s -15.5. Beyond it only the pavement of the west row goes
  // on, the lane and the grass island are in boulevard-ground.js (Walk01 694 to 710 s).
  const flagsFrom=-15.5
  for(let i=0,n=Math.ceil((flagsFrom+76)/1.1);i<n;i++){
    const s=-76+i*(flagsFrom-.01+76)/n,s2=-76+(i+1)*(flagsFrom-.01+76)/n
    for(let k=0;k<4;k++){
      const at=(q,j)=>sample(cross,q,1)+(sample(cross,q,2)-sample(cross,q,1))*j/4
      slabRow(s,at(s,k),at(s,k+1),s2,at(s2,k),at(s2,k+1),tones.flag,fields.flag)
    }
  }
  // From the canopies to the mosque the walk is warm flags with darker lanes.
  // The setts lie between the west flags and a strip of flags beside the lane.
  const setts={s0:98.1,s1:119.4,v0:-6.4,v1:.2}
  for(let i=0,n=Math.ceil((setts.s0-flagsFrom)/.55);i<n;i++){
    const d=(setts.s0-flagsFrom)/n,s=flagsFrom+i*d,s2=s+d,a=lanes(s),b=lanes(s2)
    ;[tones.flag,tones.edge,tones.lane,tones.edge,tones.flag,tones.flag,tones.edge,tones.lane,tones.edge,tones.flag]
      .forEach((c,k)=>slabRow(s,a[k],a[k+1],s2,b[k],b[k+1],c,fields.flag))
  }
  const knots=[setts.s0,setts.s1,139]
  for(let i=1;i<knots.length;i++){
    const n=Math.ceil((knots[i]-knots[i-1])/.55),d=(knots[i]-knots[i-1])/n
    for(let j=0;j<n;j++){
      const s=knots[i-1]+j*d,s2=s+d,a=limits(s),b=limits(s2)
      const put=(l,r,l2,r2,c,f=fields.flag)=>slabRow(s,l,r,s2,l2,r2,c,f)
      if(i===1){
        put(a[0],setts.v0,b[0],setts.v0,tones.flag)
        for(let k=0;k<4;k++)put(setts.v0+k*1.65,setts.v0+k*1.65+1.65,setts.v0+k*1.65,setts.v0+k*1.65+1.65,tones.flag)
        put(setts.v1,a[2],setts.v1,b[2],tones.flag)
      }else for(const k of [0,1])put(a[k],a[k+1],b[k],b[k+1],tones.flag)
      ;[tones.edge,tones.lane,tones.edge,tones.flag,tones.flag].forEach((t,k)=>put(a[k+2],a[k+3],b[k+2],b[k+3],t))
    }
  }
  // Fill each frontage return with the promenade's actual slab grid.
  // Each column uses the same knot count, including through the angled
  // back wall. No overlapping copper-coloured overlay or change of UVs.
  function courtFloor(outline,back,rows){
    for(let i=1;i<outline.length;i++){
      const lo=outline[i-1][0],hi=outline[i][0],cols=Math.ceil((hi-lo)/.55)
      const start=s=>back(s),end=s=>sample(cross,s,1)
      for(let j=0;j<cols;j++){
        const a=lo+j*(hi-lo)/cols,b=lo+(j+1)*(hi-lo)/cols
        const u=start(a),v=start(b),du=(end(a)-u)/rows,dv=(end(b)-v)/rows
        for(let k=0;k<rows;k++)slabRow(a,u+du*k,u+du*(k+1),b,v+dv*k,v+dv*(k+1),tones.flag,fields.flag)
      }
    }
  }
  // Both courts share world-aligned joints with the walk.
  courtFloor([[50.68],[76.68]],()=>-58.3,92)
  courtFloor(haremEdge,haremBack,59)
  // Exposed ends and the two outer curb faces close off the paved slab.
  function curb(a,b){
    const start=xyz.length/3
    for(const [s,v,h] of [[...a,0],[...b,0],[...a,-.34],[...b,-.34]]){
      const [x,z]=loc(s,v)
      xyz.push(x,base(s,v)+h,z);uv.push((s+v)*.21,h*.4);tone.push(.34,.32,.29)
    }
    tri.push(start,start+1,start+2,start+1,start+3,start+2)
  }
  for(let i=1;i<cross.length;i++){
    const a=cross[i-1],b=cross[i],n=Math.ceil((b[0]-a[0])/5)
    for(let j=0;j<n;j++){
      const s=a[0]+(b[0]-a[0])*j/n,t=s+(b[0]-a[0])/n
      curb([s,sample(cross,s,1)],[t,sample(cross,t,1)])
      curb([t,sample(cross,t,2)],[s,sample(cross,s,2)])
    }
  }
  curb([-76,.4],[-76,-4]);curb([139,-12],[139,9.3])
  function surface(position,uvs,indices){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(position,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    g.setIndex(indices);g.computeVertexNormals()
    return g
  }
  const tiles=surface(xyz,uv,tri)
  tiles.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  const plaza=new T.Mesh(tiles,finish)
  plaza.name='Bulevar · kameni pločnik'
  plaza.receiveShadow=true;root.add(plaza)
  for(const [key,f] of Object.entries(fields)){
    const g=surface(f.xyz,f.uv,f.tri)
    g.setAttribute('color',new T.Float32BufferAttribute(f.tone,3))
    const m=new T.Mesh(g,courtStone(T,key))
    m.name='Bulevar · ploče'
    m.receiveShadow=true;root.add(m)
  }

  // Shared sign atlas. Lettering is typeset in the browser, no photo decals.
  const atlas=document.createElement('canvas')
  atlas.width=1024;atlas.height=2048
  const ink=atlas.getContext('2d'),cards=new Map(),glyphs=[],coords=[],indices=[]
  function mark(s,v,y,w,h,label,bg,fg,turn=0,font='bold 93px Arial'){
    const key=label+bg+fg
    if(!cards.has(key)){
      const n=cards.size
      cards.set(key,n)
      ink.save();ink.translate(0,n*128)
      ink.fillStyle=bg;ink.fillRect(0,0,1024,128)
      ink.textAlign='center';ink.textBaseline='middle'
      if(label==='Bulevar'){
        ink.font='900 62px Arial';ink.fillStyle='#44ddd2';ink.fillText('ĆEVABDŽINICA',294,72,531)
        ink.font='32px Georgia';ink.fillStyle='#fff';ink.fillText('★  ★  ★',784,25)
        ink.font='italic bold 93px Georgia';ink.lineWidth=5;ink.strokeStyle='white'
        ink.strokeText(label,786,79,392);ink.fillStyle='#a64dbe';ink.fillText(label,786,79,392)
      }else{
        ink.fillStyle=fg;ink.font=font;ink.fillText(label,512,71,961)
      }
      ink.restore()
    }
    const id=cards.get(key),n=glyphs.length/3
    for(const [u,t] of [[0,0],[1,0],[0,1],[1,1]]){
      const dx=(.5-u)*w
      const [x,z]=loc(s+Math.cos(turn)*dx,v-Math.sin(turn)*dx)
      glyphs.push(x,ref+y+h*t,z)
      coords.push(.003+.994*u,1-(id*128+125-t*122)/2048)
    }
    indices.push(n,n+1,n+2,n+2,n+1,n+3)
  }
  function table(s,v,y=0,side=0){
    D.circles.push([...loc(s,v),.49])
    if(sk.ready()){
      const [x,z]=loc(s,v)
      if(sk.setting(x,ref+y,z,A+(side?PI/2:0),{style:'rattan',seats:4}))return
    }
    const chair=0xe2d9c7
    box(s,v,y+.704,.72,.79,.058,oak)
    box(s,v,y+.702,.75,.81,.019,shadow,'micro')
    box(s,v,y+.02,.073,.073,.70,iron,'tube')
    box(s,v,y+.01,.43,.46,.046,iron,'micro')
    box(s+.1,v+.16,y+.763,.114,.092,.129,0x936041,'micro')
    box(s+.1,v+.16,y+.884,.09,.04,.059,paper,'micro')
    for(const j of [-1,1]){
      const a=s+j*(side?.045:.66),b=v+j*(side?.66:.045)
      box(a,b,y+.425,.472,.472,.068,chair)
      for(const k of [-1,1])for(const l of [-1,1])box(a+k*.185,b+l*.186,y,.031,.031,.44,steel,'micro')
      for(let i=0;i<4;i++)box(a+(side?0:j*.224),b+(side?j*.224:0),y+.505+i*.089,side?.46:.042,side?.042:.46,.077,chair,'micro')
      for(const k of [-1,1])box(a+(side?k*.216:j*.22),b+(side?j*.22:k*.216),y+.44,.034,.034,.43,chair,'micro')
    }
  }
  function shrub(s,v,scale=1){
    if(sk.ready()){
      const [x,z]=loc(s,v)
      if(random()<.6?sk.cypress(x,ref,z,scale*1.05):sk.shrub(x,ref,z,scale*1.1))return
    }
    box(s,v,0,.53*scale,.52*scale,.56*scale,0x7e553b)
    for(let i=0;i<5;i++)box(s,v,(.07+i*.104)*scale,.553*scale,.556*scale,.023,shadow,'micro')
    box(s,v,.528*scale,.442*scale,.44*scale,.14,shadow)
    box(s,v,.55*scale,.64*scale,.63*scale,1.41*scale,0x2c4d2d,'peak')
    for(let i=0;i<26;i++){
      const r=random(),a=i*2.4
      box(s+Math.sin(a)*(1-r)*.23*scale,v+Math.cos(a)*(1-r)*.24*scale,(.56+r*1.15)*scale,
        (.25-.16*r)*scale,(.24-.13*r)*scale,.34*scale,[0x365834,0x435d35,0x284326][i%3],'leaf',i)
    }
  }
  function rail(s,v,y,width,c=paper){
    box(s,v,y+.87,width,.06,.058,c)
    box(s,v,y+.076,width,.036,.039,c,'micro')
    for(let i=0;i<=16;i++)box(s+(i/16-.5)*width,v,y+.072,.028,.031,.823,c,'micro')
  }
  function windowBay(s,v,y,w,h,side=1,balcony=false){
    const frame=paper
    box(s,v,y,w,.15,h,frame)
    box(s,v+.079*side,y+.09,w-.18,.052,h-.19,ice,'glass')
    for(let k=1;k<3;k++)box(s+(k/3-.5)*w,v+.128*side,y,.054,.042,h,frame,'micro')
    box(s,v+.127*side,y+.7*h,w,.04,.057,frame,'micro')
    box(s,v+.11*side,y-.035,w+.14,.23,.072,0xe5dbca)
    if(balcony){
      box(s,v+.46*side,y-.16,w+.46,1.1,.127,0xebe6de)
      rail(s,v+.93*side,y-.05,w+.42)
      for(const k of [-1,1])box(s+k*(.21+w/2),v+.46*side,y-.037,.088,.96,.9,frame)
    }
  }
  // Two false houses stood here in the middle of the walk (Ćevabdžinica Bulevar and
  // Caffe bar IN on guessed footprints), see canopies in sebilj-site.js.
  // The café canopies and every terrace are in boulevard-terraces.js.
  // Recessed retail bays with projecting box signs, showroom lighting,
  // outlined entrances, fittings and fabric awnings.
  const hex=c=>'#'+c.toString(16).padStart(6,'0')
  const KIND=['grocery','clothes','electro','boutique','market','office','pharmacy','books']
  const LABEL={grocery:'MARKET',clothes:'MODA',electro:'ELEKTRONIKA',boutique:'BUTIK',market:'PREHRANA',office:'USLUGE',pharmacy:'APOTEKA',books:'KNJIŽARA',cafe:'CAFFE'}
  let shopCount=0
  function kitShop(s,v,w,side,col,title,awning,stock,kind){
    const idx=shopCount++
    kind=kind||KIND[(idx*3+stock)%KIND.length]
    const [x,z]=loc(s,v+side*.36),y=base(s,v)
    const label=title?title.replace(/ {2,}/g,'  '):(LABEL[kind]||'')
    // flat grey fascias read as unfinished; tint from the old colour unless it is near-black
    const accent=col===iron?0x2c3436:col
    const ok=sk.frontage({x,y,z,yaw:yawOf(side),w,kind,title:label,accent,
      awning:awning?{reach:1.6}:null,awningColors:[col===iron?0x2d5a8c:col,0xf0ead8],blade:idx%2===0&&w>4,ac:true,
      door:null})
    if(!ok)return false
    // closing band between the shopfront module and the upper wall
    ref=y
    box(s,v+side*.12,3.0,w,.485,.16,0xe2d9c7)
    return true
  }
  function shop(s,v,w,side,col,title='',awning=false,stock=0,kind=''){
    if(sk.ready()&&kitShop(s,v,w,side,col,title,awning,stock,kind))return
    const out=q=>v+q*side, trim=col===iron?steel:paper
    ref=base(s,v)
    box(s,out(.094),-.12,w,.43,3.32,0xe2d9c7)
    box(s,out(.312),.024,w-.17,.17,2.52,0x273942,'glass')
    box(s,out(.435),.02,w,.16,.173,0x675c53)
    box(s,out(.58),2.54,w,.69,.637,col)
    box(s,out(.59),3.173,w,.79,.081,iron)
    if(title)mark(s,out(.941),2.594,w-.156,.477,title,'#'+col.toString(16).padStart(6,'0'),'#f6f0e7',side>0?0:PI)
    const n=Math.max(3,Math.floor(w/1.18)),step=(w-.22)/n
    for(let i=0;i<=n;i++){
      const a=s+(i-n*.5)*step,b=a+step/2
      box(a,out(.553),.07,.079,.147,2.476,trim)
      if(i===n)break
      box(b,out(.568),2.054,step,.108,.067,trim,'micro')
      if(i===1){
        box(b,out(.696),-.079,step+.28,.826,.165,0x988f83)
        box(b+step*.31,out(.735),.873,.046,.066,.586,steel,'micro')
        box(b,out(.64),1.394,.325,.027,.227,paper,'micro')
        box(b,out(.67),1.54,.303,.026,.057,col,'micro')
      }else if(stock===0){
        box(b,out(.58),.278,step-.106,.32,.527,0x5c4f46)
        box(b,out(.591),.809,step-.112,.343,.054,0xc8b89c)
        for(let j=0;j<4;j++)box(b-.36+j*.227,out(.58),.865,.134,.113,.15+random()*.237,[0x986743,0xe8dfca,0x626852,0xac684c][j],'micro')
      }else if(stock===1){
        box(b,out(.512),1.732,step-.056,.106,.045,steel,'micro')
        for(let j=0;j<4;j++){
          const u=b+(j-1.5)*step*.197,cloth=[0xb16159,0xdfccab,0xa5b4b4,0x773241,0x374452][(i+j)%5]
          box(u,out(.56),.78,.203,.19,.804,cloth,'micro',-.21)
          box(u,out(.56),1.542,.037,.029,.206,steel,'micro')
        }
      }else{
        for(let j=0;j<3;j++){
          box(b,out(.543),.35+j*.462,step-.059,.262,.046,oak,'micro')
          for(let k=0;k<6;k++)box(b+step*(k-2.5)*.148,out(.522),.4+j*.462,.125,.164,.161+random()*.138,[0x214457,0xa19065,0x983f37,paper][(i+j+k)%4],'micro')
        }
      }
      box(b,out(.71),2.496,.534,.038,.046,0xffe7b5,'glow')
    }
    if(awning){
      box(s,out(1.376),2.266,w-.11,1.78,.066,col,'stone',0,-.296*side)
      box(s,out(2.21),1.955,w-.094,.058,.16,col)
      box(s,out(2.249),1.963,w-.122,.018,.021,paper,'micro')
      for(const k of [-1,1])box(s+k*(w/2-.146),out(1.28),2.209,.06,1.81,.083,iron,'stone',0,-.297*side)
    }
  }
  // The corner house at s 41 to 51 has its own front, court-north.js.
  for(let i=0;i<4;i++){
    const s=9.4+i*9.06,v=-13.93+.0076*s
    shop(s,v,9.04,1,[iron,0x644e40,0x364646,0x734838,0x1c4550][i],'',i%2===0,i%3)
  }
  shop(4.08,13.46,4.74,-1,0x1d1c20,'NEW SNACK',false,1,'cafe')
  zone='trg'
  shop(94.49,9.32,15.68,-1,0x38383a,'',false,1)
  // Residential towers in the boulevard photographs. Narrow cream and
  // olive returns, pale parapets, exposed corner galleries and blinds.
  function kitGallery(s,v,w,side,levels,c,cap){
    ref=base(s,v)
    const count=Math.max(2,Math.round(w/3.55)),step=w/count,yaw=yawOf(side)
    const ow=Math.min(2.4,step-1.0)
    for(let i=0;i<levels;i++){
      const y=3.16+i*3
      box(s,v+.413*side,y,w,.127,.101,paper)
      for(let j=0;j<count;j++){
        const a=s+(j+.5-count*.5)*step,bal=(j===0||j===count-1&&count>2)&&i>0
        const sill=bal?.12:.76,top=bal?2.42:2.31,pw=(step-ow)/2
        box(a,v+.12*side,y,step,.485,sill,c,'render')
        box(a,v+.12*side,y+top,step,.485,3-top,c,'render')
        for(const k of [-1,1])box(a+k*(ow/2+pw/2),v+.12*side,y+sill,pw,.485,top-sill,c,'render')
        box(a,v+.426*side,y+sill-.064,ow+.18,.238,.067,0xbdb9b0)
        box(a,v+.546*side,y+sill-.075,ow+.18,.032,.035,0x686764,'micro')
        for(const k of [-1,1])box(a+k*(ow/2+.032),v+.375*side,y+sill,.066,.089,top-sill,0xefece2,'micro')
        // dark room behind the opening
        box(a,v-.02*side,y+sill,ow,.06,top-sill,0x2b2622)
        const [x,z]=loc(a,v+side*.36),gy=ref+y
        if(bal){
          sk.upperWindow(x,gy+.05,z,yaw,{balcony:true})
          sk.upperWindow(x,gy+.12,z,yaw,{})
        }else sk.upperWindow(x,gy+sill,z,yaw,{small:ow<1.9})
      }
    }
    box(s,v+.536*side,3.09+levels*3,w+.26,1.677,.52,cap)
    box(s,v+.541*side,3.573+levels*3,w+.3,1.733,.107,iron)
  }
  function gallery(s,v,w,side,levels,c,cap){
    if(sk.ready()&&sk.has('centre_window_plain')){kitGallery(s,v,w,side,levels,c,cap);return}
    ref=base(s,v)
    const count=Math.max(2,Math.round(w/3.55)),step=w/count
    box(s,v+.12*side,3.15,w,.485,levels*3,c)
    for(let i=0;i<levels;i++){
      const y=3.16+i*3
      box(s,v+.413*side,y,w,.127,.101,paper)
      for(let j=0;j<count;j++){
        const a=s+(j+.5-count*.5)*step,balcony=j===0||j===count-1&&count>2
        windowBay(a,v+.469*side,y+(balcony?.26:.76),step*.697,balcony?2.24:1.554,side,balcony)
        if(!balcony&&random()>.51){
          const d=.277+random()*.77
          box(a,v+.61*side,y+2.304-d,step*.69,.05,d,paper)
          for(let k=0;k<d/.096;k++)box(a,v+.64*side,y+2.272-k*.096,step*.685,.02,.021,steel,'micro')
        }
      }
    }
    box(s,v+.536*side,3.09+levels*3,w+.26,1.677,.52,cap)
    box(s,v+.541*side,3.573+levels*3,w+.3,1.733,.107,iron)
  }
  // The three blocks opposite the canopies are in boulevard-blocks.js.
  streetElevations({box,loc,local,base,A,anchor:(name,y)=>{zone=name;ref=y}})
  // Optika, Magnolia and the curtain shop: follow the surveyed U footprint.
  // Walk-bulevar owns the two central glazed openings and the sign atlas.
  ref=base(131.05,9.01)
  for(const [a,b,depth] of [[107.8,125.05,31.98],[125.05,140.09,19.79],[140.09,147,28.76]]){
    const mid=(a+b)/2,d=depth-9.25
    box(mid,9.25+d/2,-.55,b-a,d,6.97,0xe4ded1,'render')
    box(mid,9.25+d/2,6.42,b-a,d,.14,0x585853)
    box(mid,depth-.11,6.52,b-a,.22,.36,paper,'render')
    box(mid,depth,6.85,b-a,.31,.05,steel)
    for(let x=a+1.4;x<b-1;x+=2.98){
      windowBay(x,depth,3.83,1.79,1.56)
    }
  }
  for(const [a,b] of [[107.8,31.98],[125.05,31.98],[140.09,28.76],[147,28.76]]){
    const start=a===125.05||a===140.09?19.79:9.25
    box(a,(b+start)/2,6.52,.19,b-start,.36,paper,'render')
    box(a,(b+start)/2,6.86,.26,b-start,.053,steel)
  }
  box(127.4,8.74,3.14,39.2,1.22,3.68,0xeee9df,'render')
  box(127.4,8.54,6.81,39.42,1.63,.097,0x6d7071)
  box(127.4,7.97,6.53,39.35,.24,.21,0xf1ece2,'render')
  for(const x of [112.45,141.25]){
    for(let j=-1;j<=1;j++)windowBay(x+j*2.64,8.11,3.78,2.31,1.67,-1)
  }
  for(const s of [108,117,126.34,135.97,146.7]){
    box(s,7.93,3.17,.11,.33,3.52,0xddd7ce,'render')
    box(s,7.747,3.18,.062,.084,3.49,steel)
    for(const h of [3.4,4.8,6.38])box(s,7.739,h,.09,.1,.037,iron)
  }
  for(const s of [112.5,121.65,132,141.52]){
    box(s,12,6.56,1.54,1.08,.51,steel)
    for(let i=0;i<6;i++)box(s,11.45,6.62+i*.06,1.34,.032,.032,iron,'micro')
  }
  shop(112.53,9.11,8.89,-1,0x294851,'',false,1)
  shop(121.63,9.04,9.22,-1,0xe8e0d4,'',false,1)
  shop(131.05,9.01,9.58,-1,0x613b36,'',false,1)
  shop(140.56,8.98,9.34,-1,0x69553e,'',false)
  // The upper bays now share the fitted corner wall with the shop returns.

  // Gradski sebilj. The open wrought iron crown is intentionally hollow,
  // including in silhouette when seen from the upper floors.
  const fs=courtS,fv=courtV
  zone='Sebilj'
  ref=base(fs,fv)
  // Block the actual basin and the four interrupted benches. All four
  // lanes between the seats stay open to the taps, above the stepped apron.
  D.circles.push([...courtOrigin,1.19])
  const centreH=ref
  function height(x,z){
    const d=(x-courtOrigin[0])**2+(z-courtOrigin[1])**2
    if(d>3.21**2)return Math.max(D.arcade?.height(x,z)??0,paved(x,z)?haremLift(...local(x,z)):0)
    return centreH-ground(x,z)+(d<=2.57**2?.442:d<=2.86**2?.255:.125)
  }
  const lime=0xebddc5,lip=0xeee5d5
  const ring=(y,r,h,c=lime,kind='disc')=>box(fs,fv,y,2*r,2*r,h,c,kind)
  ring(-.085,3.21,.21)
  ring(.12,2.86,.135)
  ring(.25,2.53,.14)
  ring(.389,2.57,.053,lip)
  ring(.432,1.158,.599)
  ring(1.02,1.183,.093)
  ring(1.113,1.122,.025,0x628880,'water')
  // Fine joints cut the three stone treads into fitted radial pieces.
  for(let i=0;i<32;i++){
    const a=i*PI/16
    for(const [r,w,h] of [[3.035,.346,.125],[2.716,.282,.255],[1.881,1.325,.442]]){
      box(fs+r*Math.cos(a),fv-r*Math.sin(a),h-.003,w,.006,.006,0xa89a82,'micro',a)
    }
  }
  for(let i=0;i<60;i++){
    const a=i*PI/30
    box(fs+1.152*Math.cos(a),fv-1.152*Math.sin(a),1.105,.118,.13,.092,lip,'stone',a)
  }
  ring(1.192,.788,.471,lime,'octagon')
  for(let i=0;i<4;i++){
    const angle=(i+.5)*PI/2
    for(let j=-5;j<=5;j++){
      const a=angle+j*PI/32
      const s=fs+3.286*Math.cos(a),v=fv-3.286*Math.sin(a)
      D.circles.push([...loc(s,v),.182])
      box(s,v,-.058,.35,.341,.561,lime,'stone',PI/2+a)
      box(s,v,.501,.355,.36,.068,lip,'stone',PI/2+a)
    }
    const a=i*PI/2
    box(fs+.861*Math.cos(a),fv-.861*Math.sin(a),1.333,.353,.049,.05,0x896237,'micro',a)
    box(fs+1.014*Math.cos(a),fv-1.014*Math.sin(a),1.257,.058,.059,.099,0x9b794e,'micro')
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4
    box(fs+.617*Math.cos(a),fv-.617*Math.sin(a),1.579,.219,.224,1.636,lime,'stone',a)
  }
  ring(3.004,.802,.243,lime,'octagon')
  ring(3.215,1.245,.237,lime,'octagon')
  ring(3.447,1.277,.072,lip,'octagon')
  ring(3.519,.938,.084,lime,'octagon')
  for(let i=0;i<26;i++){
    const a=i*PI/13
    for(let j=0;j<10;j++){
      const t=(j+.5)*PI/20
      const r=.78*Math.cos(t),h=3.612+.943*Math.sin(t)
      const len=Math.hypot(.78*Math.sin(t),.943*Math.cos(t))*PI/20+.012
      box(fs+r*Math.cos(a),fv-r*Math.sin(a),h-len/2,.031,.033,len,iron,'stone',a,0,Math.atan2(.78*Math.sin(t),.943*Math.cos(t)))
    }
  }
  // Faceted plinth and moulded capitals below the wrought crown.
  for(const [y,r,h,c] of [[.444,1.214,.057,0xb6aa95],[.51,1.18,.042,lip],[.918,1.165,.027,0xc4b8a7],
   [1.159,.824,.058,lip],[1.625,.817,.076,0xc3b59e],[1.706,.799,.044,lip],[3.102,1.001,.114,lip],[3.293,1.301,.044,0xc5b79e]])ring(y,r,h,c,'octagon')
  for(let j=0;j<8;j++){
    const a=j*PI/4,x=fs+.617*Math.cos(a),z=fv-.617*Math.sin(a)
    for(const [y,d,h] of [[1.76,.299,.065],[1.818,.264,.083],[2.841,.257,.063],[2.9,.301,.073],[2.971,.344,.062]])
      box(x,z,y,d,d,h,lip,'stone',a)
    for(const k of [-1,1])box(fs+.728*Math.cos(a+k*.127),fv-.728*Math.sin(a+k*.127),1.94,.024,.031,.871,0xcfc1aa,'micro',a)
  }
  // Horizontal hoops carry the open iron ribs in the reference.
  for(const t of [.21,.64,1.08]){
    const r=.78*Math.cos(t)
    for(let j=0;j<38;j++){
      const a=j*PI/19
      box(fs+r*Math.cos(a),fv-r*Math.sin(a),3.602+.943*Math.sin(t),r*.171,.032,.034,iron,'micro',PI/2+a)
    }
  }
  ring(4.51,.069,.106,iron,'octagon')
  for(let j=0;j<13;j++){
   const a=j*2*PI/13
   for(let i=0;i<12;i++){
    const u=i*PI/6,t=a+.113*Math.cos(u),y=3.789+.097*Math.sin(u)
    const r=.78*Math.sqrt(1-((y-3.612)/.943)**2)
    box(fs+r*Math.cos(t),fv-r*Math.sin(t),y-.027,.059,.016,.016,iron,'micro',t+PI/2,0,-u)
   }
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2
    box(fs+.905*Math.cos(a),fv-.905*Math.sin(a),1.396,.27,.057,.048,0xaa8746,'micro',a)
    const spout=(r,y,w,d,h,c=0xbc944f)=>box(fs+r*Math.cos(a),fv-r*Math.sin(a),y,w,d,h,c,'tube',a)
    spout(.942,1.403,.025,.025,.098)
    box(fs+.942*Math.cos(a),fv-.942*Math.sin(a),1.49,.066,.119,.019,0xa68549,'micro',a)
    spout(1.014,1.224,.078,.078,.058)
    spout(1.014,1.141,.016,.016,.087,0xbad3c9)
  }
  // Split-head scroll lamps and timber benches on hedge beds.
  function lamp(s,v){
    D.circles.push([...loc(s,v),.125])
    ref=base(s,v)
    for(const [y,w,h] of [[-.048,.32,.201],[.141,.241,.45],[.534,.272,.073],[.577,.16,.226],[.75,.109,2.53],[2.83,.178,.123],[3.23,.177,.107]])
      box(s,v,y,w,w,h,iron,'tube')
    // One light for both heads. Lanterns are taller than the small lamps below, so they were
    // left out of the lamp field and the paving between them stayed black.
    {const [x,z]=loc(s,v);addPost(scene,{x,y:ref+3.5,z},5.4,2.1)}
    for(const k of [-1,1]){
      // Round bars in short pieces, so that the bend has no corners.
      for(let j=0;j<30;j++){
        const a=(j+.5)*PI/30
        box(s,v+k*.333*(1-Math.cos(a)),3.064-.312*Math.sin(a),.043,.043,.043,iron,'tube',0,-k*a)
      }
      // Curled returns and collars beneath the two lantern heads (bul7).
      for(let i=0;i<40;i++){
        const j=i*.375,a=.18+j*.241,r=.197-.009*j
        const ch=t=>[v+k*(.41+(r-.009*t)*Math.cos(a+.241*t)),3.037+(r-.009*t)*Math.sin(a+.241*t)]
        const [p,y]=ch(0),[u,z]=ch(.375)
        const length=Math.hypot(u-p,z-y)
        box(s,(p+u)/2,(y+z-length)/2,.023,.023,length+.006,iron,'tube',0,-Math.atan2(u-p,z-y))
      }
      const q=v+k*.671
      box(s,q,3.264,.146,.146,.033,0x8d744e,'tube')
      box(s,q,3.668,.296,.296,.025,0x715d43,'tube')
      box(s,q,3.947,.082,.082,.029,0x997d51,'tube')
      box(s,q,3.03,.068,.068,.293,iron,'tube')
      box(s,q,3.292,.246,.246,.066,iron,'tube')
      box(s,q,3.345,.196,.196,.343,0xffe8c1,'glow')
      for(let j=0;j<4;j++)box(s+.092*Math.cos(j*PI/2),q+.092*Math.sin(j*PI/2),3.317,.022,.022,.401,iron,'micro')
      box(s,q,3.686,.419,.419,.051,iron,'tube')
      box(s,q,3.734,.416,.416,.166,iron,'peak')
      box(s,q,3.89,.043,.043,.095,iron,'tube')
    }
  }
  function garden(s,v,side){
    for(const p of [-1.68,0,1.68])D.circles.push([...loc(s+p,v),.81])
    ref=base(s,v)
    box(s,v,-.076,4.82,1.213,.482,0xab9a83)
    box(s,v,.398,4.97,1.334,.099,0xc2ae8e)
    box(s,v,.489,4.621,1.048,.057,shadow)
    if(s>=40){
      // The centre uses planted shrubs rooted directly in these soil beds.
      for(let i=-3;i<=3;i++)box(s+i*.645,v,.529,.635,.86,.024,i%2?0x473c2b:0x514333)
    }else if(sk.ready()){
      for(let i=0;i<7;i++){
        const [x,z]=loc(s+(i-3)*.72+(random()-.5)*.2,v+(random()-.5)*.3)
        if(i%3===1)sk.cypress(x,ref+.1,z,.85+random()*.2);else sk.shrub(x,ref+.1,z,.75+random()*.25)
      }
    }else for(let i=0;i<62;i++){
      const a=s+4.2*(random()-.5),b=v+.621*(random()-.5)
      box(a,b,.47,.46+random()*.194,.55,.646+random()*.396,[0x41582e,0x456337,0x274c32,0x45613d][i%4],'leaf',i)
    }
    for(const k of [-1,1]){
      box(s+k*1.926,v+side*.953,.289,.076,.587,.082,iron,'micro')
      for(let j=0;j<5;j++)box(s+k*1.637,v+side*(.727+.111*j),.432,.025,.025,.004,0x554d3d,'micro')
      for(let j=-2;j<=2;j++)box(s+j*.943,v+k*.612,-.002,.014,.016,.391,0x736757,'micro')
    }
    for(const k of [-1,1])box(s+k*1.646,v+side*.932,.024,.169,.482,.357,iron)
    for(let j=0;j<5;j++)box(s,v+side*(.727+.111*j),.354,3.864,.096,.077,j%2?oak:0x865431)
  }
  // Twin lantern lamps, the only lamps of the walk. The one at 76, -.7 is solved
  // from Drone01 179 s, the others keep its rhythm (estimate).
  for(const [s,v] of twinLamps){zone=s<40?'sjever':'trg';lamp(s,v)}
  for(const [s,v,side] of [[54.6,10.2,-1],[110,4,-1],[129,-9.79,1]]){
    zone='trg'
    garden(s,v,side)
  }
  // Door hardware, kiosk and projecting fascia details at the two
  // existing Oslobođenja shop fronts. Retain their ray-traced interiors.
  zone='Oslobođenja'
  ref=ground(3,-248)
  for(const [x,z,xx,zz,rx] of [[-5.21,-242.37,11.59,-248.52,false],[11.59,-248.52,7.05,-260.79,true]]){
    const a=Math.atan2(zz-z,xx-x),len=Math.hypot(xx-x,zz-z),d=rx?len*1.5/7:len*.55
    const uv=(u,v)=>local(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a))
    const f=(u,v,y,w,depth,h,c,t='stone',turn=0)=>box(...uv(u,v),y,w,depth,h,c,t,a-A+turn)
    const accent=rx?0x087652:0xbb213a
    f(len/2,.323,3.599,len,.293,.075,0x565755)
    f(len/2,.40,2.735,len,.178,.035,accent)
    f(d,.788,2.713,rx?2.417:2.611,1.175,.085,iron)
    for(let i=-1;i<=1;i++)f(d+.52*i,.92,2.591,.235,.275,.048,0xfff4da,'glow')
    for(const i of [-1,1]){
      f(d+.28*i,.439,.96,.036,.035,.632,steel,'micro')
      for(const k of [0,1])f(d+.28*i,.384,.997+k*.54,.04,.103,.048,iron,'micro')
    }
    if(rx){
      for(const k of [-1,1]){
        f(1.32+k*.137,1,2.868,.025,.128,.719,0x7cffa2,'glow')
        f(1.32+k*.137,1,3.165,.025,.73,.119,0x7cffa2,'glow')
      }
    }
    const p=rx?len-2.27:2.64
    f(p,.84,.141,.79,.552,.125,iron)
    f(p,.84,.237,.084,.124,1.27,steel)
    f(p,.84,.459,.719,.118,1.11,accent)
    f(p,.912,.495,.654,.05,1.03,paper)
    f(p,.944,1.345,.532,.018,.092,accent)
    for(let k=0;k<4;k++)f(p,.948,1.153-k*.143,.523-.066*k,.026,.048,iron,'micro')
  }

  const colorMap=new T.CanvasTexture(atlas)
  colorMap.colorSpace=T.SRGBColorSpace;colorMap.anisotropy=8
  const signs=new T.Mesh(surface(glyphs,coords,indices),new T.MeshStandardMaterial({
    color:0xffffff,map:colorMap,emissive:0xffffff,emissiveMap:colorMap,emissiveIntensity:.21,roughness:.64}))
  signs.name=street+' • natpisi'
  root.add(signs)
  const matte=new T.MeshStandardMaterial({roughness:.794,envMapIntensity:.52})
  const shiny=new T.MeshStandardMaterial({roughness:.17,metalness:.54,envMapIntensity:1.178})
  const cast=new T.MeshStandardMaterial({roughness:.427,metalness:.622})
  const luminous=new T.MeshBasicMaterial({toneMapped:false})
  matte.userData.cityFinish='masonry'
  shiny.userData.cityFinish='shopGlass'
  cast.userData.cityFinish='metal'
  const unit=new T.BoxGeometry()
  // Closed core with small shoots, shared by all fallback shrubs.
  function foliageSpray(){
    const core=new T.IcosahedronGeometry(.46,1)
    const xyz=Array.from(core.attributes.position.array)
    core.dispose()
    for(let i=0;i<42;i++){
      const a=i*2.399963,h=(i+.5)/21-1,r=Math.sqrt(1-h*h)
      const x=Math.cos(a),z=Math.sin(a),len=.57+.085*Math.sin(i*13.6)
      const root=[x*r*.32,h*.32,z*r*.32]
      const tip=[x*r*len,h*len+.105,z*r*len]
      const l=[x*r*.47-z*.088,h*.47+.035,z*r*.47+x*.088]
      const q=[x*r*.47+z*.088,h*.47+.035,z*r*.47-x*.088]
      xyz.push(...root,...l,...tip,...tip,...q,...root,...tip,...l,...root,...root,...q,...tip)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.computeVertexNormals()
    return g
  }
  const shapes={tube:new T.CylinderGeometry(.5,.5,1,18),disc:new T.CylinderGeometry(.5,.5,1,54),octagon:new T.CylinderGeometry(.5,.5,1,8),
    peak:new T.ConeGeometry(.5,1,24),leaf:foliageSpray()}
  const water=poolMaterial(T,scene.userData.surfaceTime||{value:0})
  const carved=new T.MeshStandardMaterial({roughness:.687,envMapIntensity:.48})
  carved.customProgramCacheKey=()=> 'sebiljLimestone1'
  carved.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 grain=cameraPosition-mat3(transpose(viewMatrix))*vViewPosition;
     vec3 q=grain*vec3(47.,87.,47.);
     float cloud=sin(dot(q,vec3(.11,.19,.15))+1.92*cos(q.y*.26+q.z*.33));
     float sand=fract(52.982*fract(dot(floor(q*4.),vec3(.0671,.00584,.0257))));
     diffuseColor.rgb*=1.+cloud*.043+(sand-.5)*.183*(1.-smoothstep(1.7,6.,length(vViewPosition)));
    `)
  }
  shapes.water=shapes.disc
  // Apply metre-scale paint across instanced returns. Box UVs otherwise
  // stretch a single texture across the full length of a commercial block.
  const render=city.pbr?.has('plaster_white')?city.pbr.get('plaster_white',{scale:1.03,normalScale:.68,detail:.9,macro:.7}):matte
  if(render!==matte){
    const prior=render.userData.mtCore||render.onBeforeCompile
    render.customProgramCacheKey=()=> 'promenadeMetricV1'
    render.userData.mtCore=function(shader,r){
      prior.call(this,shader,r)
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        vec3 metricPoint=(instanceMatrix*vec4(position,1.)).xyz;
        vec2 metricUV=abs(normal.y)>.5?metricPoint.xz:vec2(dot(metricPoint.xz,abs(normal.x)>.5?vec2(.933,-.359):vec2(.359,.933)),metricPoint.y);
        #define uv metricUV
        #include <uv_vertex>
        #undef uv
      `)
    }
  }
  if(render!==matte)render.onBeforeCompile=function(shader,r){
    render.userData.mtCore.call(this,shader,r)
    render.userData.mtFinalize?.(shader)
  }
  const layers=[],color=new T.Color()
  for(const [name,{kind,list}] of batches){
    const carvedStone=name.startsWith('Sebilj ')&&(kind==='disc'||kind==='octagon')
    const mesh=new T.InstancedMesh(shapes[kind]||unit,carvedStone?carved:{render,glow:luminous,glass:shiny,tube:cast,water}[kind]||matte,list.length)
    mesh.name=name
    for(let i=0;i<list.length;i++){
      mesh.setMatrixAt(i,list[i][0])
      if(kind==='glow'){
       const p=new T.Vector3().setFromMatrixPosition(list[i][0])
       const tall=list[i][0].elements[5]>.23
       if(i%2===0||tall)addFixture(scene,p,list[i][1],tall?6.53:6,tall?1.67:2.6)
       if(i%2===0&&!tall)addPost(scene,p)
      }
      mesh.setColorAt(i,color.setHex(list[i][1]))
    }
    mesh.castShadow=['render','stone','peak','disc','octagon','tube'].includes(kind)
    mesh.receiveShadow=kind!=='glow'
    mesh.computeBoundingSphere();root.add(mesh)
    layers.push([mesh,mesh.boundingSphere,{micro:32,leaf:59,glow:89,tube:85}[kind]||222])
  }
  try{sk.flush&&sk.flush()}catch(e){console.error('[centre]',e)}
  function tick(x,z,alt=0){
    root.visible=x> -315&&x<495&&z> -816&&z<89&&alt<410
    if(!root.visible)return
    for(const [mesh,b,r] of layers)mesh.visible=(x-b.center.x)**2+(z-b.center.z)**2+alt**2<(r+b.radius)**2
  }
  const place=(name,s,v,toS,toV)=>{
    const [x,z]=loc(s,v),[xx,zz]=loc(toS,toV)
    return [name,x,z,Math.atan2(xx-x,z-zz)]
  }
  const places=[
    place(street,66,6.2,20,6.2),
    place('Ćevabdžinica Bulevar',4.6,-9.95,-2.6,-12.6),
    place('New Snack',1,6.4,4.1,13.4),
    place('Gradski sebilj',fs,fv+8.09,fs,fv),
    place('Salon ljepote Karma',92.56,-9.76,90.56,-14.87),
    place('Merak Exclusive',108.5,-8.51,110.1,-14.71)
  ]
  return {tick,paved,height,places}
}
