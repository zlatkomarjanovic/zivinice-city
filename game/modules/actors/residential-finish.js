// Details for the same sites in the baked and the classic worlds. No second wall skin.
// A compact stream identifies actual window openings, yard clearances and gates.
import {residentialScenes,atHouse,gateViews} from './engine/house-parts.js'
import {blockFrontage} from './block-frontage.js'
import {homeHooks} from './homes-hooks.js'
import {entranceParts} from './sculta-doors.js'
import {residentialFile} from './residential-data.js'
import {inflate} from './engine/gzip.js'
const {floor,cos,sin,min,max,hypot,PI,ceil}=Math
const key=(i,j)=>i*2048+j
const bay=36,step=14
export function indexResidences(bytes){
 if(bytes.byteLength%step)throw Error('Incomplete residential anchors')
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const xyz=i=>((view.getUint16(i,true)+bytes[i+2]*65536)-500000)*.01
 const next=new Int32Array(bytes.byteLength/step),cells=new Map()
 for(let i=0;i<bytes.byteLength;i+=step){
  if(bytes[i]>7||bytes[i+1]>=20)throw Error('Unknown residential anchor')
  const k=key(floor(xyz(i+2)/bay),floor(xyz(i+5)/bay))
  next[i/step]=cells.get(k)??-1;cells.set(k,i)
 }
 return (X,Z,r,emit)=>{
  for(let a=floor((X-r)/bay);a<=floor((X+r)/bay);a++)for(let b=floor((Z-r)/bay);b<=floor((Z+r)/bay);b++){
   for(let i=cells.get(key(a,b))??-1;i>=0;i=next[i/step]){
    const x=xyz(i+2),z=xyz(i+5)
    if((x-X)**2+(z-Z)**2<=r*r)emit(bytes[i],bytes[i+1],x,z,view.getInt16(i+8,true)*.01,view.getInt16(i+10,true)*PI/32768,view.getUint16(i+12,true)*.01)
   }
  }
 }
}
const stone=[0xdacdbb,0xb89e86,0xd8d7ce,0xb6b4ae,0xccb88e]
const steel=[0x32434a,0x484339,0x315044,0x5e3329,0x434850]
const petals=[0xc33640,0xf2d6c6,0xb44574,0xf2bc64,0x9573b0]
const carpentry=[0x935336,0x653e31,0xb77e54,0x736252]
export function scultaFrame(T,style,garage=false){
 const positions=[],colors=[],uv=[],t=new T.Color()
 for(const part of entranceParts[style]){
  const c=part.kind==='stone'?stone[style%5]:part.kind==='light'?0xffedc7:steel[style%5]
  t.setHex(c)
  const span=garage&&part.p.some(p=>p[0]<0)&&part.p.some(p=>p[0]>0)
  for(const n of part.i){
   const [u,y,z]=part.p[n]
   const x=!garage?u:span?u*(1.38/.68):u+.70*Math.sign(u)
   positions.push(x,y,z);colors.push(t.r,t.g,t.b);uv.push(x+z,y+z)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 return g
}
// Folded leaves with a raised midrib, tapered tips and a non-uniform crown.
// One two-sided cluster costs 16 triangles even at the closest distance.
function sprig(T){
 const p=[],uv=[]
 for(let j=0;j<4;j++){
  const angle=j*2.4,r=.48+.038*sin(3*j),dy=.19*sin(j*1.73)
  const add=(u,h,v)=>{p.push(u*cos(angle)-v*sin(angle),h+dy*u,u*sin(angle)+v*cos(angle));uv.push(u*2,.5+v*2)}
  add(0,-.38,0);add(.21,-.02,.167);add(.23,.139,0)
  add(.21,-.02,.167);add(r,.29+dy*.7,0);add(.23,.139,0)
  add(.23,.139,0);add(r,.29+dy*.7,0);add(.21,-.02,-.167)
  add(0,-.38,0);add(.23,.139,0);add(.21,-.02,-.167)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals();return g
}
export function streetDetails({T,scene,ground,pbr,reduced},scan){
 const root=new T.Group()
 root.name='Kućni pragovi i bašte';root.userData.live=true
 scene.add(root)
 const M=new T.Matrix4(),color=new T.Color(),groups=new Map()
 const cube=new T.BoxGeometry(),leaf=sprig(T),stem=new T.CylinderGeometry(.5,.5,1,8)
 const material=(name,scale,roughness)=>pbr.get(name,{scale,roughness,color:0xe9e5df})
 const metal=material('metal_painted',1.0076,.55),rock=material('concrete',1.0077,.88),timber=material('wood_natural',1.0078,.73)
 const green=new T.MeshStandardMaterial({roughness:.84,side:T.DoubleSide})
 const finish=material('plaster_white',1.0079,.68);finish.vertexColors=true
 const pool=(id,geo,mat,limit)=>{
  const o=new T.InstancedMesh(geo,mat,limit)
  o.name='Stambeni detalji '+id;o.count=0;o.frustumCulled=false;o.castShadow=!reduced&&id!=='leaf';o.receiveShadow=true
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.setColorAt(0,color.setHex(0xffffff));o.instanceColor.setUsage(T.DynamicDrawUsage)
  root.add(o);groups.set(id,o);return o
 }
 const bar=pool('metal',cube,metal,reduced?1450:3650),slab=pool('stone',cube,rock,1000),wood=pool('wood',cube,timber,1300),plants=pool('leaf',leaf,green,reduced?850:2100),round=pool('pots',stem,rock,390)
 // Keep the door hardware out of the fence budget. These parts use the
 // existing metal material, and only produce a draw near a garage or window.
 const flashing=pool('flashing',cube,metal,reduced?680:1900)
 // Isolate the masonry budget from door and gate hardware.
 const masonry=pool('coping',cube,rock,reduced?630:1660)
 const panels=pool('gate',cube,metal,1900),gates=[]
 const view={byName:new Map(),revision:0,visible:true}
 gateViews.set(scene,view)
 const detail=pool('joinery',cube,timber,reduced?820:2200)
 const push=(mesh,c)=>{
  const i=mesh.count
  if(i>=mesh.instanceMatrix.count)return
  mesh.setMatrixAt(i,M);mesh.setColorAt(i,color.setHex(c));mesh.count++
 }
 let X,Y,Z,C,S
 const draw=(m,x,y,z,w,h,d,c,dy=0)=>{
  M.set(C*w,0,S*d,X+C*x+S*z,dy,h,0,Y+y,-S*w,0,C*d,Z-S*x+C*z,0,0,0,1)
  push(m,c)
 }
 const finishTone=i=>i===4?0xb8b4ad:i===2?0xe0d6ca:0xe5e6e4
 const absCell=(x,z)=>Math.abs(Math.floor(x*31+z*17))%5
 const plant=(u,v,w,c)=>{
  for(let k=0;k<4;k++){
   const a=k*2.4
   draw(plants,u+.06*sin(a),v+.035*k,w+.054*cos(a),.14,.16,.16,[0x4e6b29,0x61792e,0x35572b,0x537532][k])
  }
  for(let k=0;k<3;k++)draw(plants,u+.07*sin(4*k),v+.15+k*.025,w+.061*cos(4*k),.065,.069,.067,c)
 }
 function render(type,id,x,z,y,yaw,w){
  // Fences and gates of a plot come from its one plan (yard-plan.js). These older runs stood inside them
  // and crossed the paving of the market.
  if(type>3&&type<7)return
  if((type<3||type===7)&&atHouse(residentialScenes.get(scene),x,z))return
  X=x;Z=z;C=cos(yaw);S=sin(yaw);Y=type<3||type===7?y:ground(X,Z)
  const near=(x-prevX)**2+(z-prevZ)**2<(reduced?19:33)**2
  const trim=absCell(X,Z)
  const tone=id%5,form=floor(id/5),ink=steel[tone],oak=carpentry[form],paint=stone[tone]
  // Walk01 t868, t1655 and t1800: slim white jambs, folded drip edges,
  // and dark rubber reveals around the pale street-side window frames.
  // Narrow sashes can be 1.20 or 1.40, so avoid spanning their top.
  if(near&&(type===2||type===7)){
   const h=w<1?1.2:1.4,finish=trim===3?0x756359:trim===4?0xa9a598:0xedeae0
   for(const side of [-1,1]){
    draw(flashing,side*(w*.5+.028),h*.5,.034,.056,h,.08,finish)
    draw(flashing,side*(w*.5+.009),h*.5,-.042,.016,h,.081,0x484540)
    draw(flashing,side*(w*.5+.069),h*.5,.019,.022,h,.053,paint)
   }
   if(w>=1){
    draw(flashing,0,h+.032,.046,w+.162,.064,.096,finish)
    draw(flashing,0,h+.005,.104,w+.165,.025,.024,ink)
   }
  }
  if(type===7){
   if(!near)return
   draw(slab,0,-.042,.084,w+.128,.076,.211,paint)
   draw(bar,0,-.071,.19,w+.12,.024,.018,ink)
   for(const side of [-1,1]){
    draw(bar,side*(w*.5-.073),-.114,.054,.047,.082,.121,ink)
   }
   return
  }
  if(type<=1){
   const code=type===1?20+id:id
   const frame=groups.get(code)||pool(code,scultaFrame(T,id,type===1),finish,24)
   // A 2.5 m garage opening needs wider coverage at the lintel but
   // the same physical jamb widths as an entry door.
   draw(frame,0,0,.003,type?1:.94,.97,1,0xffffff)
   if(type){
    const edge=trim%2?0xaeb2ac:ink
    for(const side of [-1,1]){
     draw(flashing,side*1.253,1.047,.024,.027,2.094,.099,edge)
     draw(flashing,side*1.263,.168,.092,.081,.336,.092,0x696967)
     draw(flashing,side*1.263,.335,.092,.083,.024,.094,edge)
    }
    draw(flashing,0,2.232,.075,2.904,.053,.198,ink)
    draw(flashing,0,2.206,.174,2.906,.044,.019,edge)
    draw(flashing,0,.015,.024,2.47,.034,.063,0x393936)
    if(near){
     // Flush grated channel on the existing concrete apron, not in the street.
     draw(flashing,0,-.014,.577,2.626,.012,.166,0x383937)
     for(const dz of [-.072,.072])draw(flashing,0,-.005,.577+dz,2.637,.014,.015,edge)
     for(let j=-15;j<=15;j++)draw(flashing,j*.086,-.002,.577,.031,.015,.13,0x868781)
     draw(flashing,1.372,1.425,.137,.096,.188,.077,ink)
     draw(flashing,1.372,1.454,.177,.07,.056,.015,0xcfc6ae)
     for(let j=0;j<3;j++)draw(flashing,1.372,1.416-.029*j,.177,.069,.012,.016,0x86837a)
    }
   }
   if(!type){
    if(near){
     // Alternate between a drip edge, timber courses, stone quoins,
     // painted transom trim and a bronze inset surround.
     if(trim===0){
      draw(bar,0,2.285,.071,1.36,.042,.148,ink)
      draw(bar,0,2.26,.146,1.35,.052,.022,ink)
     }else if(trim===1||trim===2){
      const n=trim===1?9:5
      for(const side of [-1,1])for(let i=0;i<n;i++)
       draw(trim===1?detail:slab,.653*side,.11+(i+.5)*1.92/n,.095,.082,1.92/n-.021,.063,trim===1?oak:paint)
     }else{
      for(const side of [-1,1])draw(bar,side*.574,1.09,.127,.018,2.14,.027,trim===3?ink:0xae8556)
      for(let i=0;i<3;i++)draw(detail,0,2.19+i*.041,.134,1.24,.021,.031,oak)
     }
    }
    // A continuous stone threshold, drip groove and a shallow return
    // on both reveals. All dimensions stay inside the entrance frame.
    if(near){
     draw(masonry,0,-.041,.087,1.14,.073,.213,paint)
     for(const dir of [-1,1]){
      draw(masonry,.587*dir,.149,.036,.093,.31,.118,paint)
      draw(masonry,.587*dir,.318,.047,.108,.028,.143,0xb1afa2)
     }
     const h=2.216
     draw(masonry,0,h,.102,1.268,.075,.208,paint)
     draw(bar,0,h-.036,.212,1.272,.019,.026,ink)
    }
    // Shallow rubber tread mat on the cast entry step.
    draw(bar,0,-.006,.41,.87,.028,.48,0x433c35)
    if(near)for(let j=0;j<6;j++)draw(bar,0,.012,.24+j*.065,.83,.009,.015,0x62564c)
   }
  }else if(type===2){
   if(near&&(trim===1||trim===4)){
    for(const side of [-1,1]){
     draw(detail,side*(w/2+.11),.494,.126,.081,.988,.101,oak)
     for(let j=0;j<2;j++)draw(bar,side*(w/2+.11),.199+j*.611,.183,.084,.041,.03,ink)
    }
   }
   // Head box and open roller shutter on the street windows. The
   // lower rail follows the opening width instead of covering the pane.
   if(near&&w>=1&&trim%2===0){
    draw(masonry,0,1.336,.104,w+.052,.119,.148,finishTone(trim))
    const count=2+tone
    for(let j=0;j<count;j++)draw(masonry,0,1.255-.049*j,.119,w-.031,.045,.043,finishTone(trim))
    draw(bar,0,1.26-.049*count,.117,w-.026,.036,.058,ink)
   }
   // Sill has a drip bead. Four treatments share the exposed reveal.
   draw(slab,0,-.05,.10,w+.12,.085,.27,paint)
   draw(bar,0,-.087,.229,w+.11,.031,.019,ink)
   if(form===0||form===2){
    const l=w*.73
    draw(wood,0,.065,.14,l,.14,.19,form===0?oak:ink)
    draw(slab,0,.138,.14,l+.04,.03,.21,paint)
    draw(wood,0,.155,.14,l-.035,.018,.16,0x45362a)
    for(let j=0;j<3;j++)plant((j-1)*l*.31,.18,.14,petals[(tone+(id%2?j:0))%5])
   }
   if(form!==0){
    // Safety rail, under-sill brackets and a lower kick rail.
    const h=form===1?.33:form===2?.18:.47
    for(const side of [-1,1]){
     draw(bar,side*w*.46,h*.5,.28,.031,h+.16,.034,ink)
     draw(bar,side*w*.46,-.066,.13,.042,.043,.35,ink)
    }
    for(const v of [.023,h])draw(bar,0,v,.28,w,.034,.035,ink)
    if(near&&form!==2){const n=ceil(w/.17);for(let k=1;k<n;k++)draw(bar,w*.91*(k/n-.5),h*.5,.28,.016,h,.018,ink)}
   }
  }else if(type===3){
   // The planner reserves at least 1.1 x .8 m of clear space.
   const pick=trim
   if(near){
    for(let i=-1;i<=1;i++)draw(slab,i*.345,-.027,0,.338,.092,.754,0x99988a+pick*0x050402)
    if(pick===0||pick===3){
     for(const x of [-.46,.46])draw(detail,x,.82,-.344,.045,1.75,.046,oak)
     for(let k=0;k<6;k++){
      draw(detail,0,.851+.143*k,-.344,.96,.034,.03,oak)
      plant(.318*sin(k*1.4),.82+.131*k,-.282,petals[(tone+k)%5])
     }
    }
   }
   if(pick===1){
    // A tapered water butt with a cover, bands and a brass tap.
    draw(round,-.09,.47,0,.55,.916,.55,0x485f57)
    for(const h of [.084,.26,.698,.92])draw(round,-.09,h,0,.568,.034,.568,ink)
    draw(round,-.09,.945,0,.58,.048,.58,0x374742)
    draw(bar,-.09,.218,.299,.05,.05,.127,0xc09254)
    draw(bar,-.09,.193,.349,.05,.09,.048,0xbf9561)
    draw(round,.326,.17,.114,.23,.32,.23,0xa96342)
    plant(.326,.335,.114,petals[tone])
    return
   }
   if(pick===2){
    for(const side of [-1,1]){
     draw(detail,side*.47,.17,0,.057,.33,.694,oak)
     draw(detail,0,.17,side*.33,.946,.33,.052,oak)
    }
    draw(slab,0,.305,0,.88,.047,.58,0x493829)
    for(let k=0;k<4;k++){
     const x=-.339+k*.222
     draw(detail,x,.71,.048,.018,.824,.018,0x97845c)
     plant(x,.36,.038,0x984923)
     if(near)plant(x,.64+.09*cos(k),.057,0xb44425)
    }
    return
   }
   if(form===0){
    for(const a of [-1,1])for(const b of [-1,1])draw(wood,a*.39,.33,b*.2,.055,.77,.055,oak)
    for(let j=-1;j<=1;j++)draw(wood,0,.72,j*.18,1,.047,.17,oak)
    for(const u of [-.28,.02,.31]){draw(round,u,.81,0,.18,.18,.18,0xb0613c);plant(u,.91,0,petals[tone])}
   }else if(form===1){
    for(const v of [-.18,0,.18])draw(wood,0,.41,v,.98,.051,.16,oak)
    for(const u of [-.37,.37]){
     draw(bar,u,.22,.16,.074,.49,.08,ink);draw(bar,u,.4,-.2,.065,.95,.07,ink)
    }
    for(const v of [.61,.76])draw(wood,0,v,-.2,.96,.134,.046,oak)
   }else if(form===2){
    draw(slab,0,.135,0,.99,.34,.73,paint)
    draw(wood,0,.306,0,.9,.028,.64,0x564133)
    for(const b of [-1,1])for(let j=-1;j<=1;j++)plant(j*.3,.35,b*.145,petals[(tone+j+5)%5])
   }else{
    draw(wood,0,.13,0,.98,.115,.68,oak)
    for(const a of [-1,1])draw(wood,a*.465,.4,0,.055,.92,.63,oak)
    for(let j=0;j<5;j++)for(let i=0;i<4;i++){
     M.set(C*.176,-S*.61,0,X+C*(i-1.5)*.203,0,0,.13,Y+.254+j*.134,-S*.176,-C*.61,0,Z-S*(i-1.5)*.203,0,0,0,1)
     push(round,carpentry[(i+j)%4])
    }
   }
  }else{
   // Capstones and letter boxes flank each opening. Keep the drive clear.
   if(type!==4){
    gates.push({x:X,z:Z,c:C,s:S,y:Y,w,ink,paint,dy:ground(X+C*w,Z-S*w)-Y,tone,existing:type===5})
    if(type===5)return
    for(const u of [0,w]){
     const base=ground(X+C*u,Z-S*u)-Y
     draw(slab,u,base+.568,0,.218,1.24,.218,paint)
     draw(slab,u,base+1.21,0,.26,.06,.26,0xc7bfac)
     draw(bar,u,base+1.25,0,.225,.028,.225,ink)
     if(!u){
      draw(bar,u,base+.945,.141,.224,.245,.092,ink)
      draw(bar,u,base+1.004,.194,.166,.024,.021,0x24252a)
      draw(bar,u,base+.876,.194,.074,.036,.013,0xccc8b9)
     }
     if(near)for(const h of [.31,.91])draw(round,u+(u?-.113:.113),base+h,.014,.046,.124,.046,0xaab0aa)
    }
    return
   }
   const n=ceil(w/2.35),height=.96+.09*form
   if(bar.count+(n+1)*4>=bar.instanceMatrix.count)return
   for(let j=0;j<=n;j++){
    const u=w*j/n,base=ground(X+C*u,Z-S*u)-Y
    draw(bar,u,base+height*.46,0,.079,height+.15,.079,ink)
    if(near){
     draw(masonry,u,base+.115,0,.139,.274,.161,paint)
     draw(masonry,u,base+.258,0,.154,.036,.173,0xb3afa0)
     draw(bar,u,base+height+.018,0,.102,.038,.099,ink)
    }
    if(!j)continue
    const last=w*(j-1)/n,other=ground(X+C*last,Z-S*last)-Y,dy=base-other
    for(const v of [.17,height-.07])draw(bar,(last+u)*.5,(base+other)*.5+v,0,w/n,.048,.046,ink,dy)
    draw(slab,(last+u)*.5,(base+other)*.5+.016,0,w/n,.227,.12,paint,dy)
    // Segment the coping and continue its slope through each join.
    if(near){
     const sections=ceil((u-last)/.78),width=(u-last)/sections
     for(let k=0;k<sections;k++){
      const f=(k+.5)/sections
      draw(masonry,last+(u-last)*f,other+dy*f+.143,0,width-.012,.042,.158,0xb8b5a9,dy/sections)
     }
    }
    if((tone===2||tone===4)&&near){
     for(let k=0;k<6;k++)draw(detail,(last+u)*.5,(base+other)*.5+.21+k*(height-.34)/5,0,w/n-.056,.112,.024,oak,dy)
    }else if(near&&bar.count+12+4*(n-j)<bar.instanceMatrix.count){
     const count=ceil((w/n)/.19)
     for(let k=1;k<count;k++)draw(bar,last+w/n*k/count,other+dy*k/count+height*.5+.056,0,.024,height-.2,.025,ink)
    }
   }
  }
 }
 // Sliding leaves stay on the boundary. Their nested sections draw back to
 // the posts on approach, without sweeping over the pavement or the drive.
 let lastGateX=Infinity,lastGateZ=Infinity,revision=-1
 function updateGates(x,z){
  if(!root.visible||(revision===view.revision&&(x-lastGateX)**2+(z-lastGateZ)**2<.0025))return
  revision=view.revision
  lastGateX=x;lastGateZ=z;panels.count=0
  const emit=gate=>{
   const {w,dy,ink=steel[1],tone=0,existing}=gate
   X=gate.x;Z=gate.z;C=gate.c;S=gate.s;Y=gate.y
   const dist=hypot(x-X-C*w/2,z-Z+S*w/2)
   const t=min(1,max(0,(dist-(w>2?5:1.55))/(w>2?6:2.55)))
   const edge=existing?.205:.113,H=existing?1.34:1
   const width=w/2-edge-.006,span=width*t*t*(3-2*t)
   if(span<.012)return
   for(const dir of [-1,1]){
    const from=dir>0?edge:w-edge,u=from+dir*span*.5,base=u*dy/w
    for(const h of [.186,H+.012])draw(panels,u,base+h,0,span,.047,.048,ink,dy*span/w)
    // Each slat travels with the leading stile. The others slide behind
    // the masonry cassette instead of compressing and shimmering together.
    const n=ceil(width/.123)
    for(let k=0;k<=n;k++){
     const travel=span-k*width/n
     if(travel<-.017)break
     const a=from+dir*travel
     draw(panels,a,dy*a/w+H*.5+.095,0,k===0?.057:tone%2?.054:.032,H-.141,.035,ink)
    }
    if(span>.124)draw(panels,from+dir*(span-.054),(from+dir*span)*dy/w+.837,.042,.095,.024,.041,0xc5b89c)
   }
  }
  for(const gate of gates)emit(gate)
  for(const items of view.byName.values())for(const item of items)emit(item)
  panels.visible=panels.count>0
  for(const a of [panels.instanceMatrix,panels.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,panels.count*a.itemSize);a.needsUpdate=true}
 }
 let prevX=Infinity,prevZ=Infinity
 function redraw(x,z,alt){
  view.visible=root.visible=alt<72
  if(!root.visible||(x-prevX)**2+(z-prevZ)**2<16)return
  prevX=x;prevZ=z
  gates.length=0;lastGateX=Infinity
  for(const o of groups.values())o.count=0
  scan(x,z,reduced?40:61,render)
  updateGates(x,z)
  for(const o of groups.values()){
   o.visible=o.count>0
   if(!o.visible)continue
   for(const a of [o.instanceMatrix,o.instanceColor]){
    a.clearUpdateRanges();a.addUpdateRange(0,o.count*a.itemSize);a.needsUpdate=true
   }
  }
 }
 redraw.gates=updateGates
 redraw.root=root
 return redraw
}
export function residentialFinish(city){
 // These details stream around the player. Baking the same instances
 // into static geometry would duplicate them when the player arrives.
 if(globalThis.bakeStart){blockFrontage(city,homeHooks.openings);return}
 if(typeof window==='undefined'||typeof fetch!=='function')return
 const readIndex=()=>fetch(globalThis.ZV_EXTRA?.[residentialFile]||'/'+residentialFile,{priority:'auto',signal:AbortSignal.timeout(12000)}).then(async r=>{
   if(!r.ok)throw Error('HTTP '+r.status)
   const data=await inflate(await r.arrayBuffer())
   return indexResidences(new Uint8Array(data))
  })
 // Start the independent index while other streets are built. Attach meshes only after replacement.
 let ahead=city.tileFacades?readIndex():null
 ahead?.catch(()=>{})
 let pending=false,draw=null,latest=null,failures=0,retryAt=0,loading
 homeHooks.finish=(x,z,alt)=>{
  if(draw)return draw(x,z,alt)
  latest=[x,z,alt]
  if(pending||alt>=72||failures>=3||performance.now()<retryAt)return
  pending=true
  const request=ahead||readIndex()
  ahead=null
  loading=request.then(index=>{
   draw=streetDetails(city,index)
   draw(...latest)
  }).catch(e=>{
   pending=false
   retryAt=performance.now()+5000*++failures
   console.warn('[residential]',e.message)
  })
 }
 return Object.assign((x,z)=>draw?.gates(x,z),{
  async prime(x,z,alt=0){
   homeHooks.finish(x,z,0)
   await loading
   if(!draw)return
   // Register the instanced material variants even if the first view is too high.
   // Keep the ordinary altitude threshold for drawing and gate interactions.
   draw(x,z,alt)
   city.scene.userData.frontageWarm=draw.root
  }
 })
}
