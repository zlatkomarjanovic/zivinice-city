// Building kit of Ulica Alije Izetbegovića: the geometry batch of school-kit.js with the finishes of
// this street, one sign atlas per place, furnished shops behind real glass, awnings, rails and lamps.
//
//   const K=area(city,face([x,z],[x,z]),'BH Pošta')   s runs from the first to the second point as seen
//                                                     by somebody in front of the wall, t points at him
//   K.shop(F,{u,U,y,Y},{kind:'bakery',...})           shop window with door, frame and a furnished room
//   K.board(F,u,U,y,Y,{text,bg,fg,lit})               sign on a wall
//   K.done()                                          builds the meshes, returns the group
//
// Walking heights of steps, terraces and ramps are registered with deck() and read by alije.js.
import {kit as base,turned,finishOf as baseFinish,place,plan,inside,runs} from './school-kit.js'
import {addFixture,addPost} from './fixture-lights.js'
import {cover} from './alije-roads.js'
export {turned,place,plan,inside,runs}
const {hypot,cos,sin,PI,ceil,round,max,min,abs,floor,atan2}=Math
export const face=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),f=turned(a[0],a[1],atan2(a[1]-b[1],b[0]-a[0]));f.l=l;return f}

// Colours are read from Street View of September 2025 and the drone film, set against white frames in the same light.
const finishes={
 brick:['brick_red',{color:'#8b5947'}],brickOld:['brick_red',{color:'#9a6a52'}],
 render:['plaster_weathered',{color:'#d8d4ca'}],renderClean:['plaster_painted',{color:'#e2ded4'}],creamWall:['plaster_painted',{color:'#ddd3bb'}],
 ochreWall:['plaster_painted',{color:'#c99a55'}],ochrePanel:['plaster_painted',{color:'#b9823f'}],orangeWall:['plaster_painted',{color:'#d79b45'}],groove:['plaster_painted',{color:'#8f6428'}],
 whiteWall:['plaster_painted',{color:'#e6e5e0'}],greyWall:['plaster_painted',{color:'#a9a9a6'}],darkWall:['plaster_painted',{color:'#4d4e51'}],blueWall:['plaster_painted',{color:'#9db3c4'}],
 greenWall:['plaster_painted',{color:'#a3bf7f'}],greenLow:['plaster_painted',{color:'#6f8d55'}],roseWall:['plaster_painted',{color:'#cf9b86'}],
 rawBand:['concrete_weathered',{color:'#8d887e'}],stoneBase:['concrete_weathered',{color:'#8b867c'}],panel:['concrete_weathered',{color:'#a7a49c'}],
 moulding:['plaster_white',{color:'#e4decf'}],surround:['plaster_white',{color:'#e9e6dc'}],
 redTin:['metal_painted',{color:'#8f2f25',roughness:.6}],redTinRib:['metal_painted',{color:'#9a372b',roughness:.6}],
 darkTin:['metal_painted',{color:'#38383b',roughness:.6}],darkTinRib:['metal_painted',{color:'#424246',roughness:.6}],brownTin:['metal_painted',{color:'#4a332a',roughness:.6}],brownTinRib:['metal_painted',{color:'#553b31',roughness:.6}],
 greyTin:['metal_painted',{color:'#8b8a84',roughness:.7}],greyTinRib:['metal_painted',{color:'#96958f',roughness:.7}],
 clay:['roof_tile_red',{color:'#a65a3e'}],clayOld:['roof_tile_red',{color:'#8a5440'}],
 gold:['metal_painted',{color:'#b8913d',roughness:.34}],goldDark:['metal_painted',{color:'#6e5524',roughness:.4}],
 granite:['tile_porcelain',{color:'#3a3b3f',roughness:.28}],starRed:['concrete',{color:'#7d221d'}],starEdge:['concrete',{color:'#d2a62c'}],
 brownTile:['tile_porcelain',{color:'#7b4334'}],greyTile:['tile_porcelain',{color:'#8c8a86'}],lightTile:['tile_porcelain',{color:'#cbc6bb'}],
 paverGrey:['paver_grey',{color:'#8b8781'}],paverRed:['paver_grey',{color:'#8a5a4c'}],paverDark:['paver_grey',{color:'#6a6763'}],
 alu:['aluminium',{color:0xb9bdc0}],aluDark:['aluminium',{color:0x3c4043}],aluWhite:['pvc_white',{color:0xe8e9e6}],timber:['wood_painted',{color:'#5b3a26'}],oak:['wood_natural',{color:'#9a6f45'}],
 railBrown:['metal_painted',{color:'#a2512a'}],railRed:['metal_painted',{color:'#a02b25'}],railDark:['metal_painted',{color:'#2f3134'}],railGreen:['metal_painted',{color:'#2c5b3c'}],
 signRed:['metal_painted',{color:'#b3202a'}],signWhite:['metal_painted',{color:'#e6e6e2'}],signBlue:['metal_painted',{color:'#1f4f94'}],signYellow:['metal_painted',{color:'#e0a91f'}],signDark:['metal_painted',{color:'#26272a'}],
 shopWall:['plaster_white',{color:'#e6e1d6'}],shopTint:['plaster_painted',{color:'#c9b79a'}],shopCeil:['plaster_white',{color:'#dedbd2'}],shelf:['wood_painted',{color:'#d9d4c8'}],shelfDark:['wood_painted',{color:'#54402f'}],counter:['wood_natural',{color:'#b58a5a'}],
 gRed:['paint',{color:0xb02a2a,roughness:.5}],gBlue:['paint',{color:0x2f62a8,roughness:.5}],gYellow:['paint',{color:0xdcae35,roughness:.5}],gWhite:['paint',{color:0xe4e4df,roughness:.55}],gGreen:['paint',{color:0x3f8a4e,roughness:.5}],
 gBrown:['paint',{color:0x9a6330,roughness:.8}],gTan:['paint',{color:0xc99a5b,roughness:.8}],gDark:['paint',{color:0x26282c,roughness:.5}],gPink:['paint',{color:0xd98aa5,roughness:.6}],gOrange:['paint',{color:0xd9742c,roughness:.5}],gTeal:['paint',{color:0x58a5a8,roughness:.5}],
 glow:['emissive_warm',{}],glowCool:['emissive_cool',{}],glassDark:['glass_dark',{}],skylight:['plastic',{color:0xdfe5e6}],
 canvasRed:['fabric_awning',{color:'#a8242b'}],canvasWhite:['fabric_awning',{color:'#e8e4d8'}],canvasBlue:['fabric_awning',{color:'#23407a'}],canvasGreen:['fabric_awning',{color:'#245c3c'}],canvasBrown:['fabric_awning',{color:'#6a4731'}],canvasBeige:['fabric_awning',{color:'#cdbd9c'}],canvasDark:['fabric_awning',{color:'#33353a'}],
 bark:['wood_planks',{color:'#6d5845'}],soil:['soil_field',{color:'#4b3a2c'}],mulch:['earth',{color:'#5a4736'}],flowerRed:['paint',{color:0xb52a3a,roughness:.9}],flowerPink:['paint',{color:0xd77f9c,roughness:.9}],
 rubberRed:['rubber',{color:0x8a3a30}],court:['asphalt_worn',{color:'#4d7f8c'}],stainless:['steel',{}],yellowLine:['paint',{color:0xd9b13a,roughness:.9}],whiteLine:['paint',{color:0xd9d8cf,roughness:.9}],
 asphaltOld:['asphalt_patched',{color:'#6b6966'}],asphaltPatch:['asphalt_worn',{color:'#4a4948'}],concreteYard:['concrete_weathered',{color:'#9b968c'}]
}
export function finishOf(city){
 const old=baseFinish(city),own=new Map()
 return key=>{
  const row=finishes[key];if(!row)return old(key)
  const [name,opts]=row
  if(city.pbr?.get)return city.pbr.get(name,opts)
  if(!own.has(key)){const m=new city.T.MeshStandardMaterial({color:opts.color??0x808080});m.name=key;own.set(key,m)}
  return own.get(key)
 }
}

// ---- walking heights ------------------------------------------------------------------------------
// deck(name,[outline,lift]) with lift in metres above the ground or a function of x,z.
const decks=new Map()
export function deck(name,rows){decks.set(name,rows.map(([p,lift])=>({p,lift,x0:min(...p.map(q=>q[0])),x1:max(...p.map(q=>q[0])),z0:min(...p.map(q=>q[1])),z1:max(...p.map(q=>q[1]))})))}
export function deckAt(x,z){
 let h=0
 for(const rows of decks.values())for(const d of rows)if(x>=d.x0&&x<=d.x1&&z>=d.z0&&z<=d.z1&&inside(d.p,x,z))h=max(h,typeof d.lift==='function'?d.lift(x,z):d.lift)
 return h
}

// ---- signs ------------------------------------------------------------------------------------------
// All boards of a place share one canvas of 1024 x 1024 points.
class Boards{
 constructor(city,name){this.city=city;this.name=name;this.rows=[]}
 add(spec,p,out){this.rows.push({spec,p,out});return this.rows.length-1}
 build(root){
  if(!this.rows.length||typeof document==='undefined')return
  const {T,scene}=this.city,S=1024,canvas=document.createElement('canvas');canvas.width=canvas.height=S
  const g=canvas.getContext('2d'),size=r=>{const [a,b,,d]=r.p;return [hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2])]}
  // Equal boards are painted once.
  const cards=new Map();for(const r of this.rows){const [w,h]=size(r),id=r.spec.paint?r.spec:JSON.stringify([r.spec,round(w*20),round(h*20)]);if(!cards.has(id))cards.set(id,{spec:r.spec,w,h});r.card=cards.get(id)}
  const list=[...cards.values()]
  let density=190,fits=false
  for(let pass=0;pass<30&&!fits;pass++,density*=.9){
   for(const c of list){const k=density*(c.spec.fine||1);c.pw=max(24,min(S-4,round(c.w*k)));c.ph=max(16,min(S-4,round(c.pw*c.h/c.w)))}
   let x=2,y=2,row=0;fits=true
   for(const c of [...list].sort((a,b)=>b.ph-a.ph)){
    if(x+c.pw+2>S){x=2;y+=row+3;row=0}
    if(y+c.ph+2>S){fits=false;break}
    c.x=x;c.y=y;x+=c.pw+3;row=max(row,c.ph)
   }
  }
  for(const c of list){g.save();g.beginPath();g.rect(c.x,c.y,c.pw,c.ph);g.clip();g.translate(c.x,c.y);paint(g,c.pw,c.ph,c.spec);g.restore()}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const sets={lit:[],dull:[],film:[]};for(const r of this.rows)sets[r.spec.film?'film':r.spec.lit?'lit':'dull'].push(r)
  for(const [kind,rows] of Object.entries(sets)){
   if(!rows.length)continue
   const p=[],n=[],uv=[],ix=[]
   for(const r of rows){
    const c=r.card,k=p.length/3,e=.6
    const u0=(c.x+e)/S,u1=(c.x+c.pw-e)/S,v0=1-(c.y+c.ph-e)/S,v1=1-(c.y+e)/S,[A,B,,D]=r.p
    // shape: a board that is not a rectangle, points from 0 to 1 across and up.
    const shape=r.spec.shape||[[0,0],[1,0],[1,1],[0,1]]
    for(const [a,b] of shape){p.push(...A.map((v,j)=>v+(B[j]-v)*a+(D[j]-v)*b));n.push(...r.out);uv.push(u0+(u1-u0)*a,v0+(v1-v0)*b)}
    for(let i=1;i<shape.length-1;i++)ix.push(k,k+i,k+i+1)
   }
   const geo=new T.BufferGeometry()
   for(const [id,v,s] of [['position',p,3],['normal',n,3],['uv',uv,2]])geo.setAttribute(id,new T.Float32BufferAttribute(v,s));geo.setIndex(ix)
   const m=new T.MeshStandardMaterial(kind==='lit'?{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:0,roughness:.45}:kind==='film'?{map,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}:{map,roughness:.6})
   m.name='natpisi '+kind
   const mesh=new T.Mesh(geo,m);mesh.name=this.name+' · natpisi'+(kind==='lit'?' svijetli':kind==='film'?' na zidu':'');mesh.receiveShadow=true
   // Boxes with tubes inside follow the street lamps: emissive by night, plain print by day.
   if(kind==='lit')mesh.onBeforeRender=()=>{m.emissiveIntensity=.95*Math.min(1,scene.userData.lightState?.[17]||0)}
   root.add(mesh)
  }
 }
}
function paint(g,w,h,s){
 if(s.bg){g.fillStyle=s.bg;g.fillRect(0,0,w,h)}
 if(s.paint){s.paint(g,w,h);return}
 if(s.rim){g.strokeStyle=s.rim;g.lineWidth=max(2,h*.05);g.strokeRect(g.lineWidth/2,g.lineWidth/2,w-g.lineWidth,h-g.lineWidth)}
 const lines=String(s.text||'').split('\n'),rows=lines.map((t,i)=>({t,k:i&&s.small?s.small:1})),sum=rows.reduce((a,r)=>a+r.k,0)
 let y=h*.08
 for(const r of rows){
  const band=h*.84*r.k/sum;let size=band*(s.fill||.86)
  const family=s.font||'"Arial Black","Segoe UI",Arial,sans-serif',weight=s.weight||'700'
  for(let i=0;i<24;i++){g.font=`${s.italic?'italic ':''}${weight} ${size}px ${family}`;if(g.measureText(r.t).width<=w*.92)break;size*=.93}
  g.textBaseline='middle';g.textAlign=s.align||'center';g.fillStyle=s.fg||'#222'
  g.fillText(r.t,s.align==='left'?w*.05:w/2,y+band/2+size*.04);y+=band
 }
}

// ---- place -------------------------------------------------------------------------------------------
export function area(city,f,name){
 const K=base(city,f),{T,scene}=city,signs=new Boards(city,name),fields=new Map()
 let seed=Math.imul(round(f.x*13.7)+31,2654435761)>>>0
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),pick=a=>a[floor(rnd()*a.length)]
 const world=q=>{const [x,z]=K.at(q[0],q[2]);return [x,q[1],z]},dir=v=>[v[0]*f.c+v[2]*f.s,v[1],-v[0]*f.s+v[2]*f.c]
 const neg=v=>v.map(c=>-c)
 // A wall face without a wall: W(u,y,o), u to the right of the viewer, o towards him.
 const plane=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l];return {W:(u,h,o=0)=>[a[0]+d[0]*u-d[1]*o,h,a[1]+d[1]*u+d[0]*o],l,d,out:[-d[1],0,d[0]],key:'renderClean'}}
 // The four walls of a room behind a face, all with W, d and out.
 const shift=(F,o)=>({...F,W:(u,h,q=0)=>F.W(u,h,o+q)})
 const leftOf=(F,u,o)=>({l:9,key:F.key,d:[-F.out[0],-F.out[2]],out:[F.d[0],0,F.d[1]],W:(v,h,q=0)=>F.W(u+q,h,o-v)})
 const rightOf=(F,u,o)=>({l:9,key:F.key,d:[F.out[0],F.out[2]],out:[-F.d[0],0,-F.d[1]],W:(v,h,q=0)=>F.W(u-q,h,o+v)})
 // Plain box in the axes of a face, without broken edges.
 function slab(F,key,u,U,y,Y,o,O,skip=''){
  const {W}=F,d=[F.d[0],0,F.d[1]],q=[['f',F.out,[W(u,y,O),W(U,y,O),W(U,Y,O),W(u,Y,O)]],['r',neg(F.out),[W(u,y,o),W(U,y,o),W(U,Y,o),W(u,Y,o)]],
   ['d',d,[W(U,y,o),W(U,y,O),W(U,Y,O),W(U,Y,o)]],['a',neg(d),[W(u,y,o),W(u,y,O),W(u,Y,O),W(u,Y,o)]],['t',[0,1,0],[W(u,Y,o),W(U,Y,o),W(U,Y,O),W(u,Y,O)]],['b',[0,-1,0],[W(u,y,o),W(U,y,o),W(U,y,O),W(u,y,O)]]]
  for(const [id,out,pts] of q)if(!skip.includes(id))K.poly(key,pts,out)
 }
 const quad=(F,key,u,U,y,Y,o,back=false)=>K.poly(key,[F.W(u,y,o),F.W(U,y,o),F.W(U,Y,o),F.W(u,Y,o)],back?neg(F.out):F.out)
 const floorQuad=(F,key,u,U,o,O,y,down=false)=>K.poly(key,[F.W(u,y,o),F.W(U,y,o),F.W(U,y,O),F.W(u,y,O)],[0,down?-1:1,0])
 // Sign on a face. The board itself is a shallow box, the print lies just before it.
 function board(F,u,U,y,Y,spec,{o=0,thick=.09,edge='signDark'}={}){
  if(thick)slab(F,edge,u,U,y,Y,o,o+thick,'r')
  signs.add(spec,[F.W(u,y,o+thick+.006),F.W(U,y,o+thick+.006),F.W(U,Y,o+thick+.006),F.W(u,Y,o+thick+.006)].map(world),dir(F.out))
 }
 function lamp(p,{hex=0xffe2b8,radius=7,power=2.2,floor=0,post=0}={}){
  const [x,y,z]=world(p);addFixture(scene,{x,y,z},hex,radius,power,floor);if(post)addPost(scene,{x,y,z},post)
 }
 function wallLamp(F,u,y,opt={}){slab(F,'railDark',u-.06,u+.06,y,y+.22,0,.12);slab(F,'glow',u-.045,u+.045,y-.05,y,.02,.11);lamp(F.W(u,y-.1,.35),opt)}

 // ---- goods ----
 // Shelf on a face: boards from y, tiers high, filled with boxes in the colours of keys.
 function rack(F,u,U,y,{tiers=5,step=.36,deep=.34,o=0,wood='shelf',keys=['gWhite','gBlue','gRed'],w=[.12,.3],h=[.4,.85],gap=.02,fill=.9,back=true}={}){
  if(back)quad(F,wood,u,U,y,y+tiers*step+.1,o+.01)
  slab(F,wood,u,u+.03,y,y+tiers*step+.1,o,o+deep,'rb');slab(F,wood,U-.03,U,y,y+tiers*step+.1,o,o+deep,'rb')
  for(let i=0;i<tiers;i++){
   const Y=y+.06+i*step;slab(F,wood,u,U,Y-.025,Y,o,o+deep,'rad')
   for(let v=u+.05;v<U-.08;){
    const W=min(U-.05-v,w[0]+(w[1]-w[0])*rnd()),H=step*(h[0]+(h[1]-h[0])*rnd())*.92
    if(W>.05&&rnd()<fill)slab(F,pick(keys),v,v+W-gap,Y,Y+H,o+.04,o+deep-.05-rnd()*.05,'rb')
    v+=W
   }
  }
 }
 // Clothes on a rail: thin coloured panels hung from a bar.
 function rail(F,u,U,y,o,keys){
  slab(F,'steel',u,U,y+1.5,y+1.53,o-.015,o+.015);for(const v of [u,U-.03])slab(F,'steel',v,v+.03,y,y+1.53,o-.015,o+.015)
  for(let v=u+.08;v<U-.1;v+=.075){const l=.55+rnd()*.45;slab(F,pick(keys),v,v+.045,y+1.47-l,y+1.47,o-.21,o+.21,'t')}
 }
 function table(F,u,o,y,w=.7,key='counter',h=.74){slab(F,key,u-w/2,u+w/2,y+h-.04,y+h,o-w/2,o+w/2);slab(F,'aluDark',u-.03,u+.03,y,y+h-.04,o-.03,o+.03,'tb');slab(F,'aluDark',u-.2,u+.2,y,y+.03,o-.2,o+.2,'b')}
 function chair(F,u,o,y,key='gDark',to=1){slab(F,key,u-.2,u+.2,y+.42,y+.47,o-.2,o+.2);slab(F,key,u-.2,u+.2,y+.47,y+.9,o-to*.2-.02,o-to*.2+.02);for(const a of [-.17,.17])for(const b of [-.17,.17])slab(F,'aluDark',u+a-.015,u+a+.015,y,y+.42,o+b-.015,o+b+.015,'tb')}
 // What stands in a shop. S: F (face of the shop front), u,U,y,Y, front and back offsets, L R B walls.
 const goods={
  bakery(S){
   const {F,u,U,y,B,L,R}=S,w=U-u
   rack(B,u+.1,U-.1,y+.55,{tiers:4,step:.42,wood:'shelfDark',keys:['gBrown','gTan','gTan','gBrown','gBrown'],w:[.22,.42],h:[.3,.5],gap:.05})
   const o=S.back+1.35;slab(F,'counter',u+.2,U-1,y,y+.9,o,o+.6);slab(F,'glass',u+.2,U-1,y+.9,y+1.3,o+.1,o+.58);slab(F,'aluDark',u+.18,U-.98,y+1.3,y+1.33,o+.05,o+.6)
   for(let v=u+.35;v<U-1.2;v+=.32)slab(F,pick(['gTan','gBrown','gYellow']),v,v+.24,y+.91,y+1.02,o+.16,o+.48,'b')
   slab(F,'gDark',u+.35,u+.75,y+1.33,y+1.6,o+.15,o+.45)
   if(w>5){table(F,U-.7,S.front-.9,y,.6);chair(F,U-.7,S.front-1.4,y,'timber',1)}
   signs.add({bg:'#2b2320',fg:'#f3e3c0',text:'BUREK   KIFLE\nPITA   SOMUN   KROFNE',small:.8},[B.W(u+w*.2,y+2.3,.05),B.W(U-w*.2,y+2.3,.05),B.W(U-w*.2,y+2.75,.05),B.W(u+w*.2,y+2.75,.05)].map(world),dir(B.out))
  },
  pharmacy(S){
   const {F,u,U,y,B,L,R,deep}=S,keys=['gWhite','gWhite','gTeal','gGreen','gBlue','gWhite','gPink']
   rack(B,u+.1,U-.1,y+.2,{tiers:6,step:.34,keys,w:[.1,.2]});rack(L,.5,deep-.4,y+.1,{tiers:6,step:.34,keys,w:[.1,.2]});rack(R,.4,deep-.5,y+.1,{tiers:6,step:.34,keys,w:[.1,.2]})
   const o=S.back+1.2;slab(F,'gWhite',u+.7,U-.7,y,y+1,o,o+.55);slab(F,'gGreen',u+.7,U-.7,y+.42,y+.56,o+.55,o+.56,'r');slab(F,'gDark',u+1,u+1.4,y+1,y+1.3,o+.15,o+.2)
   slab(F,'glass',U-1.9,U-1.2,y+1,y+1.5,o+.2,o+.23)
  },
  phones(S){
   const {F,u,U,y,B,L,R,deep}=S
   rack(B,u+.2,U-.2,y+.8,{tiers:3,step:.42,wood:'gWhite',keys:['gDark','gRed','gDark','gBlue'],w:[.1,.16],h:[.5,.6],gap:.05});quad(B,'gRed',u+.2,U-.2,y+2.2,y+2.75,.02)
   rack(L,.5,deep-.4,y+.9,{tiers:3,step:.42,wood:'gWhite',keys:['gDark','gWhite'],w:[.09,.13],h:[.5,.62],gap:.06})
   const o=S.back+1.2;slab(F,'gWhite',u+.6,U-.6,y,y+1,o,o+.5);for(let v=u+.9;v<U-1;v+=1.1)slab(F,'gDark',v,v+.45,y+1.02,y+1.32,o+.1,o+.13)
   const m=S.front-1.1;slab(F,'gWhite',(u+U)/2-.8,(u+U)/2+.8,y+.8,y+.88,m-.3,m+.3);slab(F,'aluDark',(u+U)/2-.7,(u+U)/2+.7,y,y+.8,m-.05,m+.05);for(let k=-3;k<4;k++)slab(F,'gDark',(u+U)/2+k*.2-.04,(u+U)/2+k*.2+.04,y+.88,y+.98,m-.03,m-.01)
  },
  baby(S){
   const {F,u,U,y,B,L,R,deep}=S,soft=['gPink','gBlue','gWhite','gYellow','gTeal','gWhite']
   rack(B,u+.1,U-.1,y+.1,{tiers:5,step:.44,keys:soft,w:[.2,.45]});rail(L,.5,deep-.6,y,.35,soft)
   rack(R,.4,deep-.6,y+.1,{tiers:5,step:.42,keys:['gRed','gYellow','gBlue','gGreen','gOrange'],w:[.15,.35]})
   // Two prams behind the glass.
   for(const [v,k] of [[u+.9,'gDark'],[U-1.1,'gTeal']]){const o=S.front-.8;slab(F,k,v-.35,v+.35,y+.55,y+.85,o-.22,o+.22);slab(F,k,v+.05,v+.35,y+.85,y+1.12,o-.22,o+.22);K.bar('steel',F.W(v-.3,y+.12,o),F.W(v+.55,y+1.05,o),.03);for(const a of [-.3,.3])for(const b of [-.2,.2])K.tube('gDark',[F.W(v+a,y+.13,o+b-.02),F.W(v+a,y+.13,o+b+.02)],.13,12)}
  },
  clothes(S){
   const {F,u,U,y,B,L,deep}=S,keys=['gDark','gBlue','gWhite','gRed','gTan','gDark','gPink']
   rack(B,u+.1,(u+U)/2,y+.3,{tiers:5,step:.38,keys,w:[.3,.38],h:[.35,.6],gap:.06});rail(shift(F,S.back+1.1),(u+U)/2+.2,U-.3,y,0,keys);rail(L,.6,deep-.6,y,.35,keys)
   for(const v of [u+.7,U-.7])figure(F,v,y+.12,S.front-.55,pick(keys),pick(keys))
  },
  shoes(S){
   const {F,u,U,y,B,L,R,deep}=S,keys=['gDark','gBrown','gTan','gDark','gRed','gWhite']
   for(const [G,a,b] of [[B,u+.1,U-.1],[L,.4,deep-.4],[R,.4,deep-.4]])rack(G,a,b,y+.15,{tiers:7,step:.28,keys,w:[.13,.16],h:[.3,.45],gap:.05})
   slab(F,'canvasRed',(u+U)/2-.7,(u+U)/2+.7,y+.05,y+.44,S.front-2,S.front-1.6);for(let v=u+.3;v<U-.4;v+=.3)slab(F,pick(keys),v,v+.1,y+.5,y+.6,S.front-.5,S.front-.24);slab(F,'shelf',u+.1,U-.1,y+.44,y+.5,S.front-.6,S.front-.15)
  },
  books(S){
   const {F,u,U,y,B,L,R,deep}=S,keys=['gRed','gBlue','gYellow','gGreen','gWhite','gBrown','gDark','gOrange']
   for(const [G,a,b] of [[B,u+.1,U-.1],[L,.4,deep-.4],[R,.4,deep-.4]])rack(G,a,b,y+.05,{tiers:6,step:.36,wood:'shelfDark',keys,w:[.03,.07],h:[.6,.85],gap:.004})
   const m=S.front-.7;slab(F,'shelf',u+.3,U-.3,y+.6,y+.64,m-.3,m+.3);for(let v=u+.4;v<U-.6;v+=.34)slab(F,pick(keys),v,v+.22,y+.64,y+.7,m-.2,m+.12)
  },
  paint(S){
   const {F,u,U,y,B,L,deep}=S,keys=['gWhite','gBlue','gYellow','gRed','gGreen','gOrange']
   rack(B,u+.1,U-.1,y+.1,{tiers:5,step:.42,keys,w:[.24,.3],h:[.6,.75],gap:.05});rack(L,.4,deep-.4,y+.1,{tiers:5,step:.42,keys,w:[.2,.28],h:[.5,.7],gap:.05})
   for(let k=0;k<6;k++){const v=u+.5+k*.42;if(v<U-.4)K.tube(pick(keys),[F.W(v,y,S.front-.6),F.W(v,y+.36,S.front-.6)],.16,12)}
   for(let k=0;k<7;k++)slab(F,pick(['canvasBeige','canvasRed','gTeal','canvasBrown']),U-.5-k*.13,U-.4-k*.13,y+.1,y+1.5,S.front-1.9,S.front-1.78)
  },
  optics(S){
   const {F,u,U,y,B,L,R,deep}=S
   for(const [G,a,b] of [[B,u+.2,U-.2],[L,.5,deep-.4],[R,.4,deep-.5]]){quad(G,'gWhite',a,b,y+.7,y+2.2,.02);for(let h=0;h<6;h++)for(let v=a+.1;v<b-.15;v+=.2)slab(G,pick(['gDark','gBrown','gDark','gTeal']),v,v+.13,y+.85+h*.22,y+.89+h*.22,.03,.07)}
   table(F,(u+U)/2,S.back+1.4,y,.8,'gWhite');chair(F,(u+U)/2,S.back+2.1,y,'gTeal',-1)
  },
  office(S){
   const {F,u,U,y,B,L,deep}=S,m=(u+U)/2
   slab(F,'counter',m-.8,m+.8,y+.7,y+.75,S.back+1,S.back+1.8);for(const v of [m-.75,m+.7])slab(F,'gWhite',v,v+.05,y,y+.7,S.back+1.05,S.back+1.75);slab(F,'gDark',m-.28,m+.28,y+.82,y+1.18,S.back+1.3,S.back+1.33);chair(F,m,S.back+.7,y,'gDark',1);chair(F,m-.5,S.back+2.4,y,'gBlue',-1);chair(F,m+.5,S.back+2.4,y,'gBlue',-1)
   rack(B,u+.2,U-.2,y+.1,{tiers:5,step:.38,keys:['gBlue','gWhite','gDark','gRed'],w:[.06,.09],h:[.78,.84],gap:.006})
  },
  cafe(S){
   const {F,u,U,y,B,deep}=S,o=S.back+1.1,keys=['gGreen','gBrown','gWhite','gYellow','gDark']
   rack(B,u+.3,U-.3,y+1,{tiers:4,step:.36,wood:'shelfDark',keys,w:[.08,.1],h:[.65,.85],gap:.02});slab(F,'shelfDark',u+.6,U-.6,y,y+1.05,o,o+.5);slab(F,'counter',u+.5,U-.5,y+1.05,y+1.1,o-.05,o+.6);slab(F,'steel',U-1.7,U-1.1,y+1.1,y+1.5,o+.05,o+.42)
   for(let v=u+1;v<U-.8;v+=.8){K.tube('gDark',[F.W(v,y+.02,o+.95),F.W(v,y+.74,o+.95)],.02,8);K.tube('canvasBrown',[F.W(v,y+.74,o+.95),F.W(v,y+.8,o+.95)],.17,12)}
   for(let v=u+1.1;v<U-.7;v+=1.9){table(F,v,S.front-1.1,y,.65,'counter');chair(F,v-.62,S.front-1.1,y,'timber',1);chair(F,v+.62,S.front-1.1,y,'timber',-1)}
  },
  grocery(S){
   const {F,u,U,y,B,L,R,deep}=S,keys=['gRed','gYellow','gBlue','gGreen','gOrange','gWhite','gBrown']
   for(const [G,a,b] of [[B,u+.1,U-.1],[L,.3,deep-.4],[R,.4,deep-.3]])rack(G,a,b,y+.05,{tiers:6,step:.35,keys,w:[.08,.24]})
   if(U-u>4)for(const s of [-1,1])rack(shift(F,S.back+deep*.5),(u+U)/2-1.2,(u+U)/2+1.2,y+.05,{tiers:4,step:.34,keys,w:[.1,.22],o:s>0?0:-.4})
  },
  hair(S){
   const {F,u,U,y,L,B,deep}=S
   for(let v=.7;v<deep-.6;v+=1.4){quad(L,'glassDark',v,v+.8,y+.9,y+2,.03);slab(L,'gWhite',v-.05,v+.85,y+.78,y+.84,0,.35);slab(F,'gDark',u+.75,u+1.3,y+.45,y+.55,S.front-v-.7,S.front-v-.15);slab(F,'gDark',u+1.25,u+1.35,y+.55,y+1.15,S.front-v-.7,S.front-v-.15)}
   rack(B,u+.2,U-.2,y+.9,{tiers:3,step:.34,keys:['gPink','gWhite','gDark'],w:[.07,.1]})
  },
  flowers(S){
   const {F,u,U,y,B}=S
   for(let i=0;i<14;i++){const v=u+.4+(U-u-.8)*rnd(),o=S.front-.4-rnd()*1.6,h=.3+rnd()*.5;K.tube(pick(['gTeal','gWhite','gBrown']),[F.W(v,y,o),F.W(v,y+h*.6,o)],.13,10);for(let k=0;k<7;k++)slab(F,k%3?pick(['flowerRed','flowerPink','gYellow','gWhite']):'plasticGreen',v-.16+rnd()*.24,v-.06+rnd()*.24,y+h*.6+rnd()*.22,y+h*.6+.3+rnd()*.18,o-.12+rnd()*.14,o+.06+rnd()*.1)}
   rack(B,u+.2,U-.2,y+.4,{tiers:4,step:.45,keys:['flowerRed','plasticGreen','flowerPink','gWhite'],w:[.2,.3]})
  },
  bank(S){goods.office(S);const {F,u,U,y}=S;slab(F,'gBlue',U-1.2,U-.5,y,y+1.7,S.back+.1,S.back+.6)},
  empty(S){const {F,u,U,y,B}=S;slab(F,'gTan',u+.6,u+1.3,y,y+.5,S.back+.3,S.back+.8);slab(F,'gTan',u+.8,u+1.4,y+.5,y+.9,S.back+.35,S.back+.75);K.bar('shelfDark',B.W(U-1,y,.9),B.W(U-.9,y+2.2,.05),.05,.05);K.bar('shelfDark',B.W(U-.55,y,.9),B.W(U-.65,y+2.2,.05),.05,.05);for(let k=1;k<7;k++)K.bar('shelfDark',B.W(U-1+.015*k,y+.31*k,.9-.12*k),B.W(U-.55-.015*k,y+.31*k,.9-.12*k),.03)}
 }
 // Shop figure without a face, for windows with clothes.
 function figure(F,u,y,o,a,b){
  K.ball('gWhite',...F.W(u,y+1.62,o),.1,{n:10,m:6,sy:1.25});K.tube('gWhite',[F.W(u,y+1.44,o),F.W(u,y+1.55,o)],.045,8)
  slab(F,a,u-.2,u+.2,y+.86,y+1.44,o-.11,o+.11);for(const k of [-1,1]){slab(F,a,u+k*.24-.05,u+k*.24+.05,y+.8,y+1.4,o-.06,o+.06);slab(F,b,u+k*.1-.08,u+k*.1+.08,y,y+.86,o-.09,o+.09)}
  K.tube('steel',[F.W(u,y-.02,o),F.W(u,y+.01,o)],.2,12)
 }
 const tones={bakery:['shopTint','brownTile',0xffdca6,'glow'],cafe:['shopTint','oak',0xffcf92,'glow'],pharmacy:['shopWall','lightTile',0xf0f6ff,'glowCool'],phones:['shopWall','greyTile',0xf3f7ff,'glowCool'],baby:['shopWall','lightTile',0xfff0dc,'glow'],optics:['shopWall','lightTile',0xf3f7ff,'glowCool'],office:['shopWall','greyTile',0xf5f3ea,'glowCool'],bank:['shopWall','greyTile',0xf3f7ff,'glowCool'],hair:['shopWall','lightTile',0xfff0dc,'glow'],empty:['greyWall','greyTile',0,'']}
 // Shop front in the opening q of the face F, with the room behind it.
 // porch: the door stands that much deeper than the windows, a small lobby open to the street.
 function shop(F,q,{kind='grocery',depth=4.2,recess=.22,porch=0,frame='alu',reveal=F.key,door='centre',leaf=1,riser=.42,riserKey=frame,mull=1.5,over=.55,light=true,power=2.4,wallKey,floorKey,blinds=0,opening=true}={}){
  const [wk,fk,hex,glow]=tones[kind]||['shopWall','lightTile',0xffecd0,'glow'],{u,U,y,Y}=q,w=U-u,a=-recess,y0=q.floor??y,wide=(leaf>1?1.7:1)*1
  K.ringFaces(F,reveal,[[u,y],[U,y],[U,Y],[u,Y]],0,a)
  const du=door===false?null:typeof door==='number'?u+door:door==='left'?u+.12:door==='right'?U-.12-wide:u+w/2-wide/2,dU=du===null?null:du+wide
  const top=Y-(Y-y>2.75?over:0),b=.055,frameBox=(m,M,h,H,o=a,d=.07)=>slab(F,frame,m,M,h,H,o-d,o)
  // outer frame, transom, bulkhead
  frameBox(u,U,Y-b,Y);frameBox(u,u+b,y,Y-b);frameBox(U-b,U,y,Y-b)
  const parts=du===null?[[u+b,U-b]]:[[u+b,du],[dU,U-b]].filter(([m,M])=>M-m>.08)
  for(const [m,M] of parts){
   if(riser)slab(F,riserKey,m,M,y,y+riser,a-.12,a+.01)
   const n=max(1,round((M-m)/mull)),low=y+riser
   for(let i=1;i<n;i++)frameBox(m+(M-m)*i/n-b/2,m+(M-m)*i/n+b/2,low,Y-b)
   if(top<Y-.1)frameBox(m,M,top-b/2,top+b/2)
   frameBox(m,M,low,low+b)
   quad(F,'glass',m,M,low,Y-b,a-.035)
  }
  if(du!==null){
   const o=a-porch
   if(porch){
    // lobby: glass cheeks, soffit with a spot, paved floor
    for(const [m,s] of [[du,1],[dU,-1]]){const G=s>0?leftOf(F,m,a):rightOf(F,m,o);quad(G,'glass',0,porch,y+riser,Y-b,.0);quad(G,'glass',0,porch,y+riser,Y-b,-.01,true);if(riser)slab(G,riserKey,0,porch,y,y+riser,-.05,0);slab(G,frame,0,porch,Y-b,Y,-.05,0);slab(G,frame,0,.05,y,Y-b,-.05,0);slab(G,frame,porch-.05,porch,y,Y-b,-.05,0)}
    floorQuad(F,floorKey||fk,du,dU,o,a,y0+.004);floorQuad(F,'shopCeil',du,dU,o,a,Y-.02,true);slab(F,'glow',du+wide/2-.09,du+wide/2+.09,Y-.05,Y-.02,a-porch/2-.09,a-porch/2+.09)
   }
   const h=min(Y-b,y+2.15)
   frameBox(du,dU,Y-b,Y,o);if(h<Y-b-.1){frameBox(du,dU,h,h+b,o);quad(F,'glass',du,dU,h+b,Y-b,o-.035)}
   frameBox(du,du+b,y,Y-b,o);frameBox(dU-b,dU,y,Y-b,o)
   const leaves=leaf>1?[[du+b,(du+dU)/2-.006],[(du+dU)/2+.006,dU-b]]:[[du+b,dU-b]]
   leaves.forEach(([m,M],i)=>{
    const f=.075;for(const [c,d,e,g] of [[m,m+f,y+.012,h],[M-f,M,y+.012,h],[m+f,M-f,h-f,h],[m+f,M-f,y+.012,y+.2]])slab(F,frame,c,d,e,g,o-.06,o-.012)
    quad(F,'glass',m+f,M-f,y+.2,h-f,o-.04)
    const hu=leaf>1?(i?m+.13:M-.13):M-.14;K.tube('stainless',[F.W(hu,y+.75,o+.045),F.W(hu,y+1.35,o+.045)],.014,8);for(const k of [.8,1.3])K.tube('stainless',[F.W(hu,y+k,o-.012),F.W(hu,y+k,o+.045)],.009,8)
   })
   slab(F,'step',du,dU,y0-.02,y+.012,o-.07,o+.01)
  }
  // the room
  const front=a-.08,back=front-depth,ceil_=Y+.12,deep=depth,wall=wallKey||wk
  K.fine(()=>{
   floorQuad(F,floorKey||fk,u,U,back,front,y0+.002);floorQuad(F,'shopCeil',u,U,back,front,ceil_,true)
   const B=shift(F,back),L=leftOf(F,u,front),R=rightOf(F,U,back),up=(m,M,h,H)=>quad(F,'shopCeil',m,M,h,H,front,true)
   quad(B,wall,u,U,y0,ceil_,0);quad(L,wall,0,deep,y0,ceil_,0);quad(R,wall,0,deep,y0,ceil_,0);up(u,U,Y,ceil_)
   if(hex&&light){
    for(let v=u+min(1.1,w/2);v<U-.3;v+=2.2)for(const d of [1.1,depth-1.1])slab(F,glow,v-.3,v+.3,ceil_-.05,ceil_-.02,front-d-.09,front-d+.09,'t')
    const n=max(1,round(w/5));for(let i=0;i<n;i++)lamp(F.W(u+w*(i+.5)/n,ceil_-.35,front-depth*.45),{hex,radius:max(5,depth+1.5),power,floor:.34})
   }
   goods[kind]?.({F,u:u+.05,U:U-.05,y:y0,Y,front,back,deep,B,L,R})
  })
  if(opening&&du!==null)signs.add({bg:'#f4f3ee',fg:'#2a3a55',text:'OTVORENO\n08-20',small:.8},[F.W(du+.2,y+1.55,a-porch-.036),F.W(du+.44,y+1.55,a-porch-.036),F.W(du+.44,y+1.69,a-porch-.036),F.W(du+.2,y+1.69,a-porch-.036)].map(world),dir(F.out))
 }
 // Striped awning with a valance, folding arms and an underside.
 function awning(F,u,U,y,{reach=1.3,drop=.42,keys=['canvasRed','canvasWhite'],band=.28,o=.06}={}){
  const n=max(1,round((U-u)/band)),q=[0,1,2].map((_,i)=>F.out[i]*drop+(i===1?reach:0))
  slab(F,'alu',u-.03,U+.03,y,y+.12,0,o+.05)
  for(let i=0;i<n;i++){
   const a=u+(U-u)*i/n,b=u+(U-u)*(i+1)/n,k=keys[i%keys.length]
   K.poly(k,[F.W(a,y+.05,o),F.W(b,y+.05,o),F.W(b,y+.05-drop,o+reach),F.W(a,y+.05-drop,o+reach)],q)
   K.poly(k,[F.W(a,y+.04,o),F.W(b,y+.04,o),F.W(b,y+.04-drop,o+reach),F.W(a,y+.04-drop,o+reach)],neg(q))
   for(const s of [1,-1])K.poly(k,[F.W(a,y+.05-drop,o+reach+s*.004),F.W(b,y+.05-drop,o+reach+s*.004),F.W(b-.02,y-.17-drop,o+reach+s*.004),F.W((a+b)/2,y-.2-drop,o+reach+s*.004),F.W(a+.02,y-.17-drop,o+reach+s*.004)],s>0?F.out:neg(F.out))
  }
  K.bar('alu',F.W(u,y+.03-drop,o+reach),F.W(U,y+.03-drop,o+reach),.05)
  for(const v of [u+.12,U-.12])K.bar('alu',F.W(v,y-.35,o),F.W(v,y+.01-drop,o+reach),.028)
 }
 // Outdoor unit of an air conditioner on two brackets.
 function ac(F,u,y,o=0){
  slab(F,'machine',u-.4,u+.4,y,y+.55,o+.12,o+.4);K.fine(()=>{const c=F.W(u-.08,y+.28,o+.405),n=[F.d[0],0,F.d[1]],ring=r=>Array.from({length:16},(_,i)=>{const m=i/16*2*PI;return [c[0]+n[0]*r*cos(m),c[1]+r*sin(m),c[2]+n[2]*r*cos(m)]});K.poly('gDark',ring(.21),F.out);for(let k=1;k<4;k++)slab(F,'machine',u-.28,u+.12,y+.13+k*.075,y+.142+k*.075,o+.405,o+.412);slab(F,'machine',u-.09,u-.07,y+.08,y+.48,o+.405,o+.413)
   for(const v of [u-.3,u+.3])slab(F,'steel',v-.015,v+.015,y-.03,y,o,o+.4);K.tube('gWhite',[F.W(u+.42,y+.1,o+.25),F.W(u+.5,y+.1,o+.04),F.W(u+.5,y+.75,o+.03)],.018,6)})
 }
 // Steps from the ground y0 up to y1 in front of a face, open on three sides.
 function steps(F,u,U,y0,y1,{tread=.32,o=0,key='step',sides=true}={}){
  const n=max(1,round((y1-y0)/.16)),h=(y1-y0)/n
  for(let i=0;i<n;i++){const O=o+(n-i)*tread,e=sides?(n-1-i)*0:0;slab(F,key,u-e,U+e,y0+i*h-(i?0:.25),y0+(i+1)*h,o,O,'rb')}
  return {n,run:n*tread}
 }
 // Hand rail along points [s,y,t] at foot level.
 function guard(pts,key='railDark',{h=1,bars=0,r=.022,every=1.5,mid=1}={}){
  for(let i=0;i<pts.length-1;i++){
   const a=pts[i],b=pts[i+1],l=hypot(b[0]-a[0],b[2]-a[2]),n=max(1,round(l/every)),P=(k,H)=>a.map((v,j)=>v+(b[j]-v)*k+(j===1?H:0))
   K.tube(key,[P(0,h),P(1,h)],r,8,false);for(let m=1;m<=mid;m++)K.tube(key,[P(0,h*m/(mid+1)),P(1,h*m/(mid+1))],r*.7,8,false)
   for(let k=0;k<=n;k++)if(k||!i)K.tube(key,[P(k/n,-.05),P(k/n,h)],r,8,false)
   if(bars)K.fine(()=>{const m=ceil(l/bars);for(let k=1;k<m;k++)K.tube(key,[P(k/m,.12),P(k/m,h)],.008,6,false)})
  }
 }
 // Tree bed: ring of stones with a clean inner edge and soil a little below the top.
 function bed(s,t,r=.75,{key='kerb',high=.22,soil='mulch'}={}){
  const y=K.g(s,t),n=28,R=r+.12
  for(let i=0;i<n;i++){
   const a=2*PI*i/n+.012,b=2*PI*(i+1)/n-.012,P=(q,h,m)=>[s+q*cos(m),y+h,t+q*sin(m)],m=(a+b)/2,o=[cos(m),0,sin(m)]
   K.poly(key,[P(r,high,a),P(R,high,a),P(R,high,b),P(r,high,b)],[0,1,0]);K.poly(key,[P(R,-.1,a),P(R,-.1,b),P(R,high,b),P(R,high,a)],o);K.poly(key,[P(r,0,a),P(r,0,b),P(r,high,b),P(r,high,a)],neg(o))
  }
  K.poly(soil,K.ring(s,t,r+.02,n).map(([a,b])=>[a,y+high-.07,b]),[0,1,0])
 }
 // Models of the shared kit, collected per name: put(name,s,t,yaw in the axes of the place,scale,lift)
 const heading=a=>atan2(f.s,f.c)+a
 function put(model,s,t,yaw=0,scale=1,lift=0){
  const [x,z]=K.at(s,t);if(!fields.has(model))fields.set(model,[]);fields.get(model).push([x,city.ground(x,z)+lift,z,heading(yaw),scale]);return [x,z]
 }
 // Hard ground: drawn here, and no lawn grows through it.
 function ground(key,outline,level=.12,opt={}){cover(outline.map(p=>K.at(...p)));K.pave(key,outline,level,{step:3,...opt})}
 function solid(outline){city.D.blocks.push([outline.map(p=>K.at(...p)),0])}
 function done({street=true,far={}}={}){
  const root=new T.Group(),detail=new T.Group();root.name=name;root.add(detail);scene.add(root)
  K.finish(root,detail,finishOf(city),name);signs.build(root)
  root.traverse(o=>{if(o.isMesh)o.userData.street=street})
  if(city.kit)for(const [model,rows] of fields){
   if(!city.kit.has(model)){console.warn('[alije] model '+model);continue}
   const tree=model.startsWith('tree_');root.add(city.kit.field(model,rows,{near:tree?[60,150]:[30,80],far:far[model]||(tree?520:220),placed:true}).group)
  }
  return root
 }
 return Object.assign(K,{f,rnd,pick,plane,shift,leftOf,rightOf,slab,quad,floorQuad,board,signs,lamp,wallLamp,rack,rail,table,chair,figure,shop,awning,ac,steps,guard,bed,put,lay:ground,solid,done,world,dir})
}
