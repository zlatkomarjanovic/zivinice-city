import {addFixture} from './fixture-lights.js'
import {roomFrame,roomMesher,roomMeshes,windowRoom,kindsIn,FOOD,lampAt} from './room-window.js'
import {bag,awning as sew,geometry,weave} from './cloth.js'
// Placement layer for the shop_, cafe_ and centre_ kit assets authored in
// blender/shop_parts.py, shop_interiors.py, cafe_furniture.py and
// centre_upper.py. Callers describe a frontage or a terrace in world metres;
// this module tiles the 3 m bays, furnishes the interior behind the glass,
// adds fascia, blade signs, awnings, lamps and air conditioners, and sets the
// cafe tables, chairs and parasols. Everything is instanced through
// city.kit.field so distance LOD and culling apply. If the kit is not built
// the functions return false and the caller keeps its older geometry.
const {PI,sin,cos,atan2,hypot,floor,round,max,min,abs}=Math

const KINDS={
 grocery:{bay:'pvc',door:'door_pvc',int:'shop_int_grocery',lamp:0xfff0d2},
 market:{bay:'alu',door:'door_alu',int:'shop_int_grocery',lamp:0xfff0d2},
 clothes:{bay:'alu',door:'door_alu',int:'shop_int_clothes',lamp:0xffe6c0},
 boutique:{bay:'pvc',door:'door_pvc',int:'shop_int_clothes',lamp:0xffe2bb},
 cafe:{bay:'glass',door:'glass',int:'shop_int_cafe',lamp:0xffc27a},
 pharmacy:{bay:'alu',door:'door_alu',int:'shop_int_pharmacy',lamp:0xe6f4ff},
 electro:{bay:'alu',door:'door_alu',int:'shop_int_electro',lamp:0xdcecff},
 books:{bay:'pvc',door:'door_pvc',int:'shop_int_books',lamp:0xffe3b8},
 office:{bay:'alu',door:'door_alu',int:'shop_int_office',lamp:0xe4efff},
 hatch:{bay:'hatch',door:'door_alu',int:'shop_int_grocery',lamp:0xfff0d2},
 closed:{bay:'shutter',door:'shutter',int:null,lamp:0xffffff}
}
const FAR={cafe_chair_rattan:110,cafe_chair_alu:110,cafe_chair_wood:110,cafe_table_square:110,cafe_table_round:110,cafe_menu_board:70,
 shop_ac_unit:90,shop_wall_lamp:60,shop_blade_bracket:80,shop_awning_arm:80,centre_cypress_pot:130,centre_shrub_ball:120,cafe_planter_trough:120,
 centre_balcony:170,centre_window_blind:150,centre_window_plain:150,centre_window_curtain:150,centre_window_small:150,
 cafe_parasol_green:160,cafe_parasol_red:160,cafe_parasol_cream:160}
const NOSHADOW=/^(shop_int_|shop_ac|shop_wall|shop_blade|shop_awning|cafe_menu|centre_window|cafe_planter|cafe_chair)/

const done=new WeakSet()
// Kit glazing named glass_shop is authored with alpha. Make it a real blended
// pane so interiors show through it.
function clearGlass(kit,T){
 if(!kit||done.has(kit))return
 done.add(kit)
 for(const name of kit.names()){
  if(!/^(shop|centre)_/.test(name))continue
  kit.get(name).traverse(o=>{
   const list=Array.isArray(o.material)?o.material:[o.material]
   for(const m of list)if(m&&m.name==='glass_shop'){
    m.transparent=true;m.depthWrite=false;m.side=T.FrontSide
    m.userData.cityFinish='shopGlass';m.needsUpdate=true
   }
  })
 }
}
export function shopKit(city){
 const {T,scene,kit,D}=city
 const root=new T.Group()
 root.name='Izlozi i terase · kit'
 scene.add(root)
 const rows=new Map()
 let displays=null
 clearGlass(kit,T)
 const ready=()=>!!kit&&kit.has('shop_bay_alu')&&kit.has('cafe_table_square')
 const has=n=>!!kit&&kit.has(n)
 function put(name,x,y,z,yaw=0,scale=1){
  if(!has(name))return false
  if(!rows.has(name))rows.set(name,[])
  rows.get(name).push([x,y,z,yaw,scale])
  return true
 }
 let seed=90210
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pick=a=>a[floor(rand()*a.length)]

 // --- sign atlas -------------------------------------------------------
 const atlas=document.createElement('canvas')
 atlas.width=2048;atlas.height=2048
 const ink=atlas.getContext('2d'),cards=new Map()
 function card(label,bg,fg,font='bold 78px Arial'){
  const key=label+'|'+bg+'|'+fg+'|'+font
  if(cards.has(key))return cards.get(key)
  const n=cards.size
  if(n>=32)return cards.get(cards.keys().next().value)
  const col=n%2,row=floor(n/2)
  ink.save();ink.translate(col*1024,row*128)
  ink.fillStyle=bg;ink.fillRect(0,0,1024,128)
  ink.fillStyle=fg;ink.font=font;ink.textAlign='center';ink.textBaseline='middle'
  const lines=String(label).split('\n')
  if(lines.length>1){
   ink.font=font.replace(/\d+px/,'46px')
   lines.forEach((l,i)=>ink.fillText(l,512,36+i*52,980))
  }else ink.fillText(label,512,68,980)
  ink.restore()
  const uv=[col*.5+.002,1-(row*128+126)/2048,col*.5+.498,1-(row*128+2)/2048]
  cards.set(key,uv)
  return uv
 }
 const face={p:[],uv:[],i:[],c:[]},body={p:[],c:[],i:[]},cloth=bag()
 const col=new T.Color()
 function quad(buf,a,b,c,d,hex,uv){
  const k=buf.p.length/3
  buf.p.push(...a,...b,...c,...d)
  col.setHex(hex)
  for(let i=0;i<4;i++)buf.c.push(col.r,col.g,col.b)
  if(uv)buf.uv.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3])
  buf.i.push(k,k+1,k+2,k,k+2,k+3)
 }
 // oriented box in the frame (origin, tangent t, outward f): u along t, d outward, h up
 function obox(o,t,f,u0,u1,d0,d1,h0,h1,hex){
  const P=(u,d,h)=>[o[0]+t[0]*u+f[0]*d,o[1]+h,o[2]+t[1]*u+f[1]*d]
  quad(body,P(u0,d1,h0),P(u1,d1,h0),P(u1,d1,h1),P(u0,d1,h1),hex)
  quad(body,P(u1,d0,h0),P(u0,d0,h0),P(u0,d0,h1),P(u1,d0,h1),hex)
  quad(body,P(u0,d0,h0),P(u0,d1,h0),P(u0,d1,h1),P(u0,d0,h1),hex)
  quad(body,P(u1,d1,h0),P(u1,d0,h0),P(u1,d0,h1),P(u1,d1,h1),hex)
  quad(body,P(u0,d1,h1),P(u1,d1,h1),P(u1,d0,h1),P(u0,d0,h1),hex)
  quad(body,P(u0,d0,h0),P(u1,d0,h0),P(u1,d1,h0),P(u0,d1,h0),hex)
 }
 function textFace(o,t,f,u0,u1,d,h0,h1,uv,flip=false){
  const P=(u,h)=>[o[0]+t[0]*u+f[0]*d,o[1]+h,o[2]+t[1]*u+f[1]*d]
  const k=face.p.length/3
  face.p.push(...P(u0,h0),...P(u1,h0),...P(u1,h1),...P(u0,h1))
  for(let i=0;i<4;i++)face.c.push(1,1,1)
  if(flip)face.uv.push(uv[2],uv[1],uv[0],uv[1],uv[0],uv[3],uv[2],uv[3])
  else face.uv.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3])
  face.i.push(k,k+1,k+2,k,k+2,k+3)
 }

 // frame helper: facade plane centre (x,z), outward yaw (front faces (sin yaw, cos yaw))
 const frameOf=(x,y,z,yaw)=>({o:[x,y,z],f:[sin(yaw),cos(yaw)],t:[cos(yaw),-sin(yaw)]})

 // --- awnings ----------------------------------------------------------
 function awning(fr,w,{reach=1.5,top=2.62,drop=.5,colors=[0x2f6b4a,0xf0ead8],band=.3,center=0}={}){
  const {o,t,f}=fr
  const P=(u,d,h)=>[o[0]+t[0]*u+f[0]*d,o[1]+h,o[2]+t[1]*u+f[1]*d]
  sew(cloth,P,{w,reach,top,drop,colors,band,center})
  for(const s of [-1,1])put('shop_awning_arm',o[0]+t[0]*(center+s*(w/2-.15))+f[0]*.04,o[1]+top-.08,o[2]+t[1]*(center+s*(w/2-.15))+f[1]*.04,atan2(f[0],f[1]))
 }

 // --- frontage ---------------------------------------------------------
 // x,z,y: world position of the centre of the facade plane at ground level.
 // yaw: outward direction, front faces (sin yaw, cos yaw). w: frontage width.
 function frontage({x,y,z,yaw,w,kind='grocery',title='',accent=0x33403f,text='#f6f0e7',awning:aw=null,awningColors,door=null,blade=false,lamps=true,ac=false,sub=''}){
  if(!ready())return false
  // Old frontage data sometimes calls a takeaway a cafe. The cafe kit has a
  // bar full of bottles. Give a named kitchen one continuous fitted interior.
  const trade=kind==='closed'?null:kindsIn(title)[0]||kind
  const kitchen=FOOD.has(trade)&&trade!=='cafe'
  const display=kitchen||trade==='textile'||trade==='optic'||trade==='jewel'
  const K=kitchen||trade==='cafe'?KINDS.cafe:KINDS[trade]||KINDS[kind]||KINDS.grocery
  const fr=frameOf(x,y,z,yaw),{o,t,f}=fr
  const n=max(1,floor(w/3+.001)),rest=w-3*n
  const at=(u,d=0,h=0)=>[o[0]+t[0]*u+f[0]*d,o[1]+h,o[2]+t[1]*u+f[1]*d]
  const doorIndex=door===null?(n>1?floor(n/2):0):door
  for(let i=0;i<n;i++){
   const u=-w/2+rest/2+1.5+i*3
   const [bx,by,bz]=at(u)
   let name='shop_bay_'+(i===doorIndex?K.door:K.bay)
   if(!has(name))name='shop_bay_'+K.bay
   if(!has(name))name='shop_bay_alu'
   put(name,bx,by,bz,yaw)
   if(K.int&&!display){
    const [ix,iy,iz]=at(u,-.3)
    put(K.int,ix,iy,iz,yaw)
   }
  }
  if(display){
   const F=roomFrame(...at(0,-.3),...f),half=w/2
   const door=doorIndex>=0&&doorIndex<n?{a:1.5*(n-1)-3*doorIndex,w:1}:null
   const sources=windowRoom(displays??=roomMesher(),F,{kind:trade,a0:-half,a1:half,D:2.9,H:2.75,door,name:title,seed:title+':'+x+':'+z})
   for(const l of sources)addFixture(scene,lampAt(F,l),l.hex,l.radius,l.power)
  }
  // plaster piers for the remainder so the frontage keeps its exact length
  const piers=[]
  if(rest>.05)for(const s of [-1,1])piers.push([s*(w/2-rest/4),rest/2])
  for(const [u,pw] of piers)obox(o,t,f,u-pw/2,u+pw/2,-.34,0,0,3,0xe2d9c7)
  // fascia over the full width, with the sign card
  const fh=.5,fz=2.93
  obox(o,t,f,-w/2,w/2,.0,.13,fz,fz+fh,accent)
  obox(o,t,f,-w/2-.04,w/2+.04,-.01,.15,fz+fh,fz+fh+.045,0xd9d3c6)
  if(title){
   const uv=card(title,'#'+accent.toString(16).padStart(6,'0'),text,title.length>26?'bold 58px Arial':'bold 78px Arial')
   textFace(o,t,f,-w/2+.12,w/2-.12,.135,fz+.04,fz+fh-.04,uv)
  }
  if(aw)awning(fr,aw.width||min(w-.3,n*3-.3),{reach:aw.reach||1.5,top:aw.top||2.55,drop:aw.drop||.5,colors:awningColors||[accent,0xf0ead8],center:0})
  if(blade){
   const u=w/2-.14
   const [bx,by,bz]=at(u,0,2.9)
   put('shop_blade_bracket',bx,by,bz,yaw)
   const bo=at(u,.46,2.34)
   const bg=blade.bg||'#'+accent.toString(16).padStart(6,'0')
   const uv=card(blade.label||title||'',bg,text,'bold 70px Arial')
   obox(bo,t,f,-.012,.012,-.29,.29,0,.62,0x24282a)
   for(const s of [-1,1]){
    const Q=(d,h)=>[bo[0]+t[0]*s*.0135+f[0]*d,bo[1]+h+.03,bo[2]+t[1]*s*.0135+f[1]*d]
    const d0=s>0?.26:-.26,d1=-d0,k=face.p.length/3
    face.p.push(...Q(d0,.03),...Q(d1,.03),...Q(d1,.57),...Q(d0,.57))
    for(let i=0;i<4;i++)face.c.push(1,1,1)
    face.uv.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3])
    face.i.push(k,k+1,k+2,k,k+2,k+3)
   }
  }
  if(lamps&&K.int)for(const s of [-1,1]){
   const [lx,ly,lz]=at(s*(w/2-.07),0,2.15)
   put('shop_wall_lamp',lx,ly,lz,yaw)
  }
  if(ac&&w>5){
   const [ax,ay,az]=at(w/2-.7,0,3.35)
   put('shop_ac_unit',ax,ay,az,yaw)
  }
  // warm interior light for the night pass
  if(K.int){
   if(!display){
    const [lx,ly,lz]=K===KINDS.cafe?at(0,-2.2,1.8):at(0,-1.0,2.3)
    addFixture(scene,{x:lx,y:ly,z:lz},K.lamp,min(7,w*.55+2.5),.85)
   }
   // What falls through the window onto the pavement in front of it.
   const [ox,oy,oz]=at(0,.55,1.9)
   addFixture(scene,{x:ox,y:oy,z:oz},K.lamp,min(6.5,w*.5+2.4),.80)
  }
  return true
 }

 // --- cafe terraces -----------------------------------------------------
 const CHAIR={rattan:'cafe_chair_rattan',alu:'cafe_chair_alu',wood:'cafe_chair_wood'}
 // One table with its chairs. seats 2 or 4. style: rattan, alu, wood.
 function setting(x,y,z,yaw=0,{style='rattan',seats=4,round:rnd=false,jitter=1}={}){
  if(!has('cafe_table_square'))return false
  const ty=yaw+(rand()-.5)*.25*jitter
  put(rnd&&has('cafe_table_round')?'cafe_table_round':'cafe_table_square',x,y,z,ty)
  const chair=CHAIR[style]||CHAIR.rattan
  const dirs=seats>=4?[0,1,2,3]:[0,2]
  for(const k of dirs){
   const a=yaw+k*PI/2+(rand()-.5)*.35*jitter
   const r=(rnd?.62:.6)+rand()*.14*jitter
   const cx=x+sin(a)*r,cz=z+cos(a)*r
   // seat faces the table
   put(chair,cx,y,cz,atan2(x-cx,z-cz)+(rand()-.5)*.2*jitter)
  }
  return true
 }
 const PARASOL={green:'cafe_parasol_green',red:'cafe_parasol_red',cream:'cafe_parasol_cream'}
 const parasol=(x,y,z,colour='green',yaw=0)=>put(PARASOL[colour]||PARASOL.green,x,y,z,yaw)
 const planter=(x,y,z,yaw=0)=>put('cafe_planter_trough',x,y,z,yaw)
 const nursery=(x,z)=>.92+.16*(.5+.5*Math.sin(x*11.31+z*3.94))
 const cypress=(x,y,z,s=1)=>put('centre_cypress_pot',x,y,z,rand()*6.28,s*nursery(x,z))
 const shrub=(x,y,z,s=1)=>put('centre_shrub_ball',x,y,z,rand()*6.28,s*nursery(x,z))
 const board=(x,y,z,yaw)=>put('cafe_menu_board',x,y,z,yaw)

 // --- upper floors ------------------------------------------------------
 const WINDOWS=['centre_window_blind','centre_window_plain','centre_window_curtain','centre_window_plain']
 function upperWindow(x,y,z,yaw,{small=false,balcony=false}={}){
  if(balcony)return put('centre_balcony',x,y,z,yaw)
  return put(small?'centre_window_small':WINDOWS[floor(rand()*WINDOWS.length)],x,y,z,yaw)
 }

 // --- build -------------------------------------------------------------
 let built=false
 function flush(){
  if(built)return
  built=true
  if(displays){root.add(roomMeshes(city,displays,'Izlozi lokala'));displays=null}
  for(const [name,list] of rows){
   // Chairs, tables and parasols in small cells: whoever stands at one sees its full level.
   const seat=/^cafe_(chair|table|parasol)/.test(name)
   try{
    const entry=kit.field(name,list,{cell:seat?24:48,near:seat?[36,72]:[32,64],far:FAR[name]||(name.startsWith('shop_int_')?60:name.startsWith('shop_bay')?190:260),castShadow:!NOSHADOW.test(name),shadowFar:60,parent:root})
    root.add(entry.group)
   }catch(e){console.warn('[centre] kit field failed',name,e)}
  }
  const geo=(buf,uv)=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(buf.p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(buf.c,3))
   if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(buf.uv,2))
   g.setIndex(buf.i);g.computeVertexNormals();g.computeBoundingSphere()
   return g
  }
  if(body.p.length){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.05})
   m.userData.cityFinish='masonry'
   const mesh=new T.Mesh(geo(body),m);mesh.name='Fascije';mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
  }
  if(face.p.length){
   const map=new T.CanvasTexture(atlas)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
   const m=new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.42,roughness:.5,side:T.DoubleSide})
   const mesh=new T.Mesh(geo(face,true),m);mesh.name='Natpisi';mesh.receiveShadow=true;root.add(mesh)
  }
  if(cloth.p.length){
   const mesh=new T.Mesh(geometry(T,cloth),weave(city));mesh.name='Tende';mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
  }
 }
 return {ready,has,put,frontage,setting,parasol,planter,cypress,shrub,board,upperWindow,awning:(fr,w,o)=>awning(fr,w,o),frameOf,flush,rand,pick,root}
}
