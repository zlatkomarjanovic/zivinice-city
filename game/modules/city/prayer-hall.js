import {coatHall,motes} from './hall-finish.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {mosqueWing} from './mosque-wing.js'
import {portico} from './portico.js'
import {fittings} from './square-kit.js'
import {angle,local,site} from './mosque-shell.js'
import {mosqueBody,finishes,minaret} from './mosque-body.js'
import {mosqueFront} from './mosque-front.js'
const y=7.856,level=3.89,abs=Math.abs
// Keep one physical route. The car, map, and pedestrian path planners retain the
// original footprint. Only a walking player uses the stairs and the upper floor.
const railZ=0,run=.25,rise=.18,treads=21,loftHeight=treads*rise
const landing=-1.2,footZ=landing-treads*run
// Looking inward along +v the visitor's left is +u.
const stairX=v=>6.84-.117*(v-landing)**2
const deckEnd=8.49,drop=.16,tread=.28,bridge=loftHeight-4*drop
const bridgeFloor=u=>loftHeight-drop*Math.max(0,Math.min(4,1+Math.floor((u-deckEnd)/tread)))
// Both glazed links descend into the round entrance at the foot of each shaft.
function minaretFloor(x,v){
 const u=abs(x)
 if(u<7.54)return null
 if(u<10)return abs(v-.95)<.39?bridgeFloor(u):null
 if(u<13.85&&abs(v)<1.46)return bridge
 const r=Math.hypot(u-minaret.u,v)
 if(r>2.02)return null
 if(r>1.35||r<.74||u<minaret.u&&abs(v)<.37)return bridge
 return null
}
// prior is the last floor height relative to the building datum, without
// eye height or jumping. The two floors overlap in plan.
// The room in the frame of the building, h metres above its floor: in the air the eye decides.
const VAULT={r:8.586,h:15.042,spring:2.743}
export const underVault=(u,v,h)=>{const r=Math.hypot(u,v);return r<8.5&&h>-.05&&h<VAULT.spring+VAULT.h*Math.sqrt(1-(r/VAULT.r)**2)-.12}
// Is the room drawn? On foot (h undefined) in it and before its door. From the air the vault,
// which has only an inner face, let the lamps, the bands and the gallery show through the
// roof: there only for a camera inside it, or low before the open door.
export const roomDrawn=(u,v,alt,h)=>h===undefined?alt<14&&(minaretFloor(u,v)!==null||Math.hypot(u,v)<9.6||v< -5.5&&v> -45&&abs(u)<12):underVault(u,v,h)||v< -5.5&&v> -26&&abs(u)<6&&h<3.6
export function hallRoute(x,z,prior=level){
 if(x<80||x>128||z< -325||z> -287)return null
 const [u,v]=local(x,z)
 if(prior<=level+2.5&&abs(u)<.888&&v>=-13.46&&v< -7.94)return level
 const d=u*u+v*v
 const side=abs(u-stairX(Math.max(footZ,Math.min(landing,v))))
 if(v>=footZ&&v<landing&&side<1.02){
  const height=rise*Math.min(treads,1+Math.floor((v-footZ)/run))
  if(prior<level+.5&&height>=2.52)return level
  if(side>.62)return false
  return level+height
 }
 if(prior>level+2.5){
  const passage=minaretFloor(u,v)
  if(passage!==null)return level+passage
  if(abs(u)>=7.54&&abs(u)<18.6&&abs(v)<3.2)return false
 }
 if(prior>level+2.5&&d<9.51**2){
  const wing=abs(u)>6.03&&v<1.98&&abs(u)<7.66
  if(d>7.96**2||v>railZ-.29&&!wing)return false
  return level+loftHeight
 }
 // Short minbar flight ends at the speaker platform beside the mihrab.
 if(abs(u+3.72)<.79&&v>=3.94&&v<7.45){
  if(abs(u+3.72)>.31||v>6.62)return false
  return level+.036+.185*Math.min(8,1+Math.floor((v-3.94)/.322))
 }
 if(d<8.24**2&&v<7.69){
  if(((u-4.52)**2+(v-6.13)**2<1.16)||(abs(abs(u)-3.43)<.49&&abs(v+2.85)<.49))return false
  if(Math.abs(u)<1.38&&v>7.15)return false
  return level
 }
 if(d<9.51**2||abs(u)<1.33&&v>=-13.46&&v< -7.94)return false
 if(v>=-25.3&&v< -13.46){
  const width=v< -22.1?7.53:5.26
  if(abs(u)>width)return abs(u)<7.98?false:null
  if(v> -18.58&&abs(u)>4.91)return false
  if((abs(u)-4.98)**2+Math.min((v+19.45)**2,(v+15.08)**2)<.51**2)return false
  if(v< -18.58&&abs(abs(u)-.41)<.209)return false
  if(v>=-18.58&&v< -13.88)return level
  if(v>=-13.88)return abs(u)<.9?level:false
  const step=1+Math.floor((v+25.3)/.32)
  return step>=21?level:.11+step*.18
 }
 if(v> -13.46&&v< -9.2&&abs(u)<8.25)return false
 return null
}
export function prayerHall(city){
 const {T,scene,ground}=city
 const material=finishes(city),body=mosqueBody(city,material),forecourt=mosqueFront(city,material)
 const wing=mosqueWing(city,material)
 const f=fittings(T,scene,'Islamski centar · namaz',115.63,y+level,-305.72,angle)
 const {glow,bulb,mesh}=f
 const cream=0xf0ede0,green=0x95b19a,jade=0x547a67,wood=0x825233,brass=0xc9a75c,warm=0xffe6b0
 const finish=(c,shape)=>c===brass?'brass':c===wood?'timber':shape
 const box=(x,h,z,w,t,d,c,...r)=>f.part(finish(c,'box'),x,h,z,w,t,d,c,...r)
 const post=(x,h,z,w,t,d,c,...r)=>f.part(c===brass?'brassPost':'post',x,h,z,w,t,d,c,...r)
 const metal=(x,h,z,w,t,d,c,...r)=>f.part(c===brass?'brass':'metal',x,h,z,w,t,d,c,...r)
 // Rotate a metric torus before translating. The general-purpose fitting
 // scales the short axis of its profile, leaving the suspension rods detached.
 const rings=new Map()
 function hoop(x,y,z,r,t,color,lit=false){
  const key=lit?'lamp':color
  if(!rings.has(key))rings.set(key,[])
  const arc=new T.TorusGeometry(r,t,8,r>4?128:80).rotateX(Math.PI/2).translate(x,y,z)
  rings.get(key).push(arc)
 }
 // Woven runner, 1.25 m between successive prayer rows. Mip levels filter the pile.
 const rug=document.createElement('canvas');rug.width=rug.height=512
 const ctx=rug.getContext('2d')
 ctx.fillStyle='#862133';ctx.fillRect(0,0,512,512)
 for(let j=0;j<64;j++)for(let i=0;i<64;i++){
  ctx.fillStyle=(j+i)%2?'#691726':'#a3333a'
  ctx.fillRect(i*8,j*8,3,3)
  if(j%3===0&&i%3===0){ctx.fillStyle='#ce8064';ctx.fillRect(i*8,j*8,2,2)}
 }
 for(const [h,col] of [[56,'#e6c07a'],[51,'#71222b'],[45,'#dfb770'],[38,'#521827']]){
  ctx.fillStyle=col;ctx.fillRect(0,256-h/2,512,h)
 }
 for(let i=0;i<16;i++){
  ctx.save();ctx.translate(16+32*i,256);ctx.rotate(Math.PI*.25)
  for(const [r,col] of [[10,'#d2b076'],[7,'#8b3b2d'],[3,'#fbe0ad']]){
   ctx.fillStyle=col;ctx.fillRect(-r,-r,2*r,2*r)
  }
  ctx.restore()
 }
 const map=new T.CanvasTexture(rug);map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(14,14);map.anisotropy=8
 const carpet=new T.MeshStandardMaterial({map,roughness:.99,envMapIntensity:.16,emissiveMap:map,emissive:0x927370})
 const radius=8.723
 mesh(new T.CircleGeometry(radius+.025,128).rotateX(-Math.PI/2),carpet,0,.006,0)
 mesh(new T.CylinderGeometry(radius,radius,.144,96),new T.MeshStandardMaterial({color:wood}),0,-.074,0)
 const glazing=new T.MeshStandardMaterial({color:0x98c6cb,roughness:.16,metalness:.13,
  transparent:true,opacity:.196,side:T.DoubleSide,depthWrite:false,envMapIntensity:.79})
 glazing.forceSinglePass=true
 const windowGeo=new T.PlaneGeometry(.862,1.378)
 const porch=portico(city,y,level)
 box(0,-.11,-10.95,2.62,.122,5.42,0xb6a490)
 box(0,2.19,-10.95,2.61,.14,5.42,cream)
 for(const k of [-1,1]){
  box(k*1.22,0,-11.03,.105,2.22,5.38,cream)
  for(let j=0;j<3;j++){
   const z=-9.17-j*1.814
   box(k*1.147,.091,z,.049,.88,1.793,wood)
   box(k*1.139,.996,z,.064,.033,1.81,brass)
   box(k*1.139,1.13,z,.071,.78,1.59,jade)
   glow(k*1.088,1.24,z,.037,.58,1.41,0xffefc9)
   for(let i=-3;i<=3;i++)box(k*1.056,1.226,z+i*.183,.037,.615,.017,wood)
  }
  box(k*1.23,0,-13.4,.17,2.207,.19,wood)
  box(k*1.013,.006,-13.11,.095,2.16,1.02,wood)
  metal(k*.942,.71,-12.72,.044,.47,.041,brass)
  post(k*3.43,.01,-2.85,.321,3.62,.321,cream)
  for(const h of [.012,.184,.292,3.245,3.461])post(k*3.43,h,-2.85,.456,.12,.456,h===.184||h===3.461?brass:green)
 }
 // Return balustrades protect the two side passages to the minarets.
 for(const k of [-1,1]){
  for(const y of [3.61,3.82,4.68,4.75]){
   const c=y===4.68?brass:jade
   metal(5.74*k,y,1.14,.086,.068,2.32,c)
   metal(6.95*k,y,2.28,2.46,.068,.086,c)
  }
  for(let i=1;i<=12;i++){
   const r=i%4?.028:.071,c=i%4?brass:jade
   metal(k*5.74,3.78,i*.19,r,.97,r,c)
   metal(k*(5.74+i*.2),3.78,2.28,r,.97,r,c)
  }
  const z=.95
  // The leaves lie open against the reveals on both sides of the portal.
  for(const s of [-1,1]){
   box(k*7.954,3.78,z+s*.617,.19,2.12,.104,green)
   box(k*8.23,3.79,z+s*.599,.586,2.07,.069,wood)
   for(const h of [3.93,4.81])box(k*8.23,h,z+s*.56,.45,h<4?.72:.94,.023,jade)
   metal(k*8.42,4.64,z+s*.52,.042,.213,.049,brass)
   box(k*8.78,3.105,z+s*.721,1.83,2.66,.24,cream)
  }
  box(k*8.65,5.72,z,1.6,.55,1.63,cream)
  box(k*7.951,5.737,z,.191,.136,1.31,green)
  metal(k*7.837,5.741,z,.043,.032,1.33,brass)
  box(k*8.15,3.57,z,2*(deckEnd-8.15),.208,1.28,wood)
  for(let i=0;i<4;i++){
   const u=deckEnd+(i+.5)*tread,h=bridgeFloor(u)
   box(k*u,h-.208,z,tread,.208,1.28,wood)
   metal(k*(u+tread/2-.02),h-.004,z,.034,.009,1.28,brass)
  }
  const j=deckEnd+4*tread
  box(k*(j+14)/2,bridge-.18,0,14-j,.18,3.57,cream)
  box(k*11.45,5.31,0,3.89,.061,3.66,cream)
  for(const s of [-1,1]){
   box(k*11.48,bridge,s*1.779,3.83,.48,.077,jade)
   box(k*11.48,4.328,s*1.779,3.83,1,.077,cream)
   for(let i=0;i<=5;i++)metal(k*(9.645+i*.746),bridge+.45,s*1.75,.053,.77,.061,brass)
   box(k*11.48,bridge+1.145,s*1.76,3.83,.074,.085,wood)
  }
  for(const u of [10.12,12.44])glow(k*u,5.258,0,.48,.05,.21,warm)
  const x=k*minaret.u
  post(x,bridge-.196,0,4.83,.19,4.83,cream)
  post(x,5.297,0,4.97,.083,4.97,cream)
  // Return an open doorway through the 2.28 m shaft. The central landing
  // stays walkable in both directions and ends at the maintenance lattice.
  for(let i=0;i<28;i++){
   const a=.55+(2*Math.PI-1.1)*(i+.5)/28
   box(x-k*1.08*Math.cos(a),bridge-.01,1.08*Math.sin(a),.211,2.175,.135,green,k*(a-Math.PI/2))
  }
  for(const side of [-1,1])box(x-k*.949,bridge,side*.595,.194,2.159,.12,wood)
  for(const h of [bridge-.026,bridge+2.13])metal(x-k*.97,h,0,.1,.034,1.23,brass)
  glow(x,5.197,0,.36,.085,.36,warm)
 }
 // The upper edge of the stair opening needs its own guard at the entrance.
 const start=stairX(footZ)
 for(const h of [3.82,4.71])box(start,h,footZ,1.76,.077,.078,wood)
 for(let i=-5;i<=5;i++)metal(start+i*.166,3.82,footZ,.037,.91,.031,brass)
 // Follow the drum. The high edge of every reveal is below both minaret bridges.
 const tau=Math.PI*2
 const panes=new T.InstancedMesh(windowGeo,glazing,32)
 f.root.add(panes)
 let count=0
 for(let j=0;j<64;j++){
  const a=(j+.5)*tau/64,s=Math.sin(a),c=Math.cos(a)
  const band=(r,h,t,d,col,fn=box)=>fn(r*s,h,r*c,2*r*Math.tan(Math.PI/64)+.008,t,d,col,a)
  if(c<0&&Math.abs(s)<.112){
   band(8.806,2.198,.297,.431,cream)
  }else{
   band(8.83,-.15,.605,.37,0xd6c6a9)
   band(8.594,.026,.121,.117,wood)
   band(8.607,.359,.049,.102,brass,metal)
   if(Math.abs(c)<.7072){
    band(9.027,.339,.094,.91,cream)
    band(9.027,1.782,.102,.91,cream)
    panes.setMatrixAt(count++,new T.Matrix4().makeRotationY(a).setPosition(8.716*s,1.099,8.716*c))
    for(let k=0;k<2;k++){
     const t=a-k*tau/128
     box(8.677*Math.sin(t),.408,8.677*Math.cos(t),k?.064:.036,1.431,k?.2:.081,k?jade:wood,t)
    }
    for(const h of [.486,1.449,1.742])band(8.601,h,.033,.05,brass,metal)
    for(const k of [-1,1])metal(8.572*s,1.468,8.572*c,.033,.34,.036,jade,a,0,k*.815)
   }else band(8.852,.41,1.483,.457,cream)
   band(8.826,1.821,.553,.436,cream)
  }
  band(8.746,2.311,.232,.366,jade)
  band(8.621,2.32,.053,.189,brass,metal)
  band(8.63,2.534,.28,.253,cream)
  band(8.54,2.774,.044,.175,brass,metal)
 }
 // Chord balcony with a curved back.
 const loft=new T.Shape()
 const theta=Math.asin(2.28/8.48)
 loft.absarc(0,0,8.48,-theta,Math.PI+theta,false)
 loft.lineTo(-5.74,-2.28);loft.lineTo(-5.74,0);loft.lineTo(5.74,0);loft.lineTo(5.74,-2.28)
 loft.closePath()
 const aperture=new T.Path()
 for(const k of [-1,1])for(let j=0;j<=treads;j++){
  const v=footZ+run*(k<0?j:treads-j)
  aperture[k<0&&!j?'moveTo':'lineTo'](stairX(v)+k*.85,-v)
 }
 aperture.closePath()
 loft.holes.push(aperture)
 const deck=new T.ExtrudeGeometry(loft,{depth:.229,bevelEnabled:false,curveSegments:42})
 mesh(deck.rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:cream}),0,3.551,0)
 // Register the upper runner to the same prayer rows as the circular carpet.
 const runner=new T.ShapeGeometry(loft,42).rotateX(-Math.PI/2)
 const {position,uv}=runner.attributes
 for(let i=0;i<position.count;i++){
  uv.setXY(i,.5+position.getX(i)/(2*8.748),.5-position.getZ(i)/(2*8.748))
 }
 mesh(runner,carpet,0,loftHeight+.006,0)
 // Guard ends at the two newel posts. No sill crosses the landing.
 for(let j=-6;j<=6;j++){
  const x=j*.956
  box(x,3.777,railZ,.084,.98,.085,jade)
  for(const h of [3.817,4.623])metal(x,h,railZ,.104,.062,.104,brass)
  post(x,4.763,railZ,.089,.065,.089,brass)
  if(j===6)continue
  for(const h of [3.817,4.689,4.755])metal(x+.478,h,railZ,.958,.066,.071,jade)
  for(const k of [-1,1]){
   metal(x+.478+k*.337,3.844,railZ,.023,.837,.023,brass)
   for(const offset of [0,Math.PI/4]){
    const t=k*.23,s=Math.sin(offset),c=Math.cos(offset)
    metal(x+.478+t*c,4.038+t*s,railZ,.025,.461,.025,brass,0,0,offset)
    metal(x+.478-t*s,4.257+t*c,railZ,.46,.024,.025,brass,0,0,offset)
   }
   metal(x+.478,4.202+k*.361,railZ,.032,.123,.032,brass)
  }
 }
 for(const h of [3.554,3.717])box(0,h,railZ+.022,11.49,.049,.081,wood)
 for(let j=-14;j<=14;j++)box(j*.39,3.606,railZ+.042,.117,.117,.052,jade,0,0,Math.PI/4)
 // Follow the drum with horizontal nosings. Mitre the edges on the
 // same arc as the walkable strip and open onto the end of the gallery.
 const flight=[]
 for(let i=0;i<treads;i++){
  const v=footZ+i*run,z=v+run,h=(i+1)*rise
  const a=stairX(v),b=stairX(z),mid=(a+b)/2
  const shape=new T.Shape()
  shape.moveTo(a-.838,-v);shape.lineTo(a+.838,-v)
  shape.lineTo(b+.838,-z);shape.lineTo(b-.838,-z);shape.closePath()
  flight.push(new T.ExtrudeGeometry(shape,{depth:rise,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,h-rise,0))
  box(a,h-.023,v-.008,1.69,.023,.019,wood)
  metal(a,h-.018,v-.019,1.67,.009,.005,brass)
  for(const k of [-1,1]){
   const u=mid+k*.84
   post(u,h,v+run/2,i%5?.034:.072,.904,i%5?.034:.072,i%5?brass:wood)
   if(i%5===0)post(u,h+.782,v+run/2,.087,.07,.087,brass)
   post(u,h-.09,v+.07,.027,.925,.027,brass)
   const span=Math.hypot(b-a,run)
   for(const off of [.91,-.12])
    box(u,h+off-.043,v+run/2,off<0?.15:.101,off<0?.232:.086,Math.hypot(span,rise)+.012,wood,
        Math.atan2(b-a,run),-Math.atan2(rise,span))
  }
 }
 for(let i=0;i<treads;i++){
  const v=footZ+i*run,a=stairX(v),b=stairX(v+run)
  for(const k of [-1,1]){
   const x=(a+b)*.5+k*.87
   metal(x,3.78,v+run*.5,.041,.941,.041,brass)
   box(x,4.69,v+run*.5,.079,.086,Math.hypot(b-a,run)+.024,wood,Math.atan2(b-a,run))
  }
 }
 const steps=mesh(mergeGeometries(flight),new T.MeshStandardMaterial({color:wood}),0,0,0)
 steps.name='Curved stair / timber'
 // Match the elliptical rise of the copper outer shell with a plaster lining.
 const {r:vaultR,h:vaultH,spring}=VAULT
 const lime=new T.MeshStandardMaterial({color:0xf6efdc,roughness:.96,side:T.BackSide})
 const vault=new T.SphereGeometry(vaultR,96,42,0,tau,0,Math.PI/2)
 vault.scale(1,vaultH/vaultR,1)
 // Cut two aligned sectors from the inner vault at the gallery door jambs.
 const keep=[],positions=vault.attributes.position,indices=vault.index.array
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  const v=(positions.getZ(a)+positions.getZ(b)+positions.getZ(c))/3
  const h=spring+(positions.getY(a)+positions.getY(b)+positions.getY(c))/3
  if(v>0&&v<1.67&&h>3.5&&h<5.98)continue
  keep.push(a,b,c)
 }
 vault.setIndex(keep)
 mesh(vault,lime,0,spring,0)
 const domeY=r=>spring+vaultH*Math.sqrt(Math.max(0,1-(r/vaultR)**2))
 for(const r of [1.131,1.47,4.51,4.693,7.352,7.55,8.33,8.514])
  if(r<8.3)hoop(0,domeY(r)-.072,0,r-.067,.063,r>7?jade:brass)
  else for(const start of [.205,Math.PI]) {
   const end=start===Math.PI?Math.PI*2:Math.PI-.205
   const ring=new T.TorusGeometry(r-.067,.063,8,64,end-start).rotateX(Math.PI/2).rotateY(-start).translate(0,domeY(r)-.072,0)
   if(!rings.has(jade))rings.set(jade,[])
   rings.get(jade).push(ring)
  }
 for(let j=0;j<24;j++){
  const a=j*tau/24
  for(let i=0;i<24;i++){
   const t=.113+i*.0607,q=t+.0607
   const x=(vaultR-.055)*Math.sin(t),y=spring+(vaultH-.068)*Math.cos(t)
   const X=(vaultR-.055)*Math.sin(q),Y=spring+(vaultH-.068)*Math.cos(q)
   const L=Math.hypot(y-Y,X-x),r=(x+X)*.5
   if((j===6||j===18)&&Y<6.06)continue
   metal(r*Math.sin(a),(y+Y-L)*.5,r*Math.cos(a),.046,L+.008,.037,j%3?0xb6ae87:jade,a,-Math.atan2(X-x,y-Y))
  }
 }
 // Short chord against the circular qibla wall.
 box(0,0,8.037,5.382,6.015,.412,cream)
 for(const k of [-1,1]){
  box(k*1.733,0,7.793,1.426,1.05,.263,0xddc9a5)
  box(k*1.733,1.04,7.723,1.426,.066,.183,brass)
  box(k*1.286,0,7.658,.268,4.23,.49,green)
  glow(k*1.118,.031,7.388,.098,4.237,.085,warm)
  const x=k*2.96
  box(x,1,7.379,1.614,5.067,.238,0xb0c9bd)
  for(const h of [1.15,4.14]){
   box(x,h,7.196,1.377,1.68,.224,cream)
   for(const a of [-1,1])box(x+a*.314,h+.072,7.038,.567,1.5,.097,0x495a60)
   box(x,h-.029,7.019,1.554,.091,.61,cream)
  }
  for(let j=0;j<15;j++)for(const a of [-1,1])box(x+a*.773,1.153+j*.339,7.212,.084,.084,.049,brass,0,0,Math.PI/4)
  for(const a of [0,.7854]){
   box(x,2.978,7.115,.95,.95,.064,brass,0,0,a)
   box(x,3.056,7.045,.794,.794,.062,jade,0,0,a)
   box(x,3.163,6.978,.58,.58,.062,cream,0,0,a)
  }
  for(let i=0;i<11;i++)box(x-.49+i*.093,1.19,6.831,.074,.17+(i%4)*.043,.17,[wood,jade,brass][i%3])
 }
 box(0,0,7.812,2.24,4.19,.191,jade)
 for(let i=-10;i<=10;i++){
  const a=i*.127
  box(.95*Math.sin(a),0,7.312+.384*Math.cos(a),.137,3.43,.062,0x92aa8e,.52*a)
 }
 for(let j=0;j<16;j++){
  const w=2.88*Math.pow(1-j/16,1.4)
  box(0,4.26+j*.116,7.671,w,.121,.28,green)
 }
 glow(0,4.144,7.388,2.317,.127,.088,warm)
 for(let i=0;i<22;i++){
  const a=i*Math.PI/21
  box(.996*Math.cos(a),3.18+.801*Math.sin(a),7.350,.169,.184,.106,cream,0,0,a)
 }
 box(0,4.52,7.395,1.77,.46,.092,0x244534)
 for(let i=-8;i<=8;i++)metal(i*.098,4.67,7.319,.096,.096,.079,brass,0,0,.7854)
 // Raised minbar with a level speaking bay and a four-post canopy.
 for(let j=0;j<7;j++){
  const v=4.101+j*.322,h=.185*(j+1)
  box(-3.72,0,v,1.02,h,.322,wood)
  box(-3.72,h,v,1.08,.036,.33,green)
  for(const k of [-1,1]){
   const x=-3.72+k*.492
   post(x,h,v,.054,.866,.054,wood)
   for(const a of [-1,1])metal(x,h+.37,v+.161,.032,.34,.024,brass,0,a*.815)
  }
 }
 box(-3.72,0,6.654,1.09,1.48,.92,wood)
 box(-3.72,1.48,6.654,1.1,.036,.92,jade)
 for(const k of [-1,1]){
  const x=-3.72+k*.492
  box(x,1.57,5.147,.082,.076,2.56,wood,0,-.521)
  box(x,1.117,5.147,.048,.052,2.56,brass,0,-.521)
  for(const z of [6.236,7.056]){
   post(x,1.49,z,.082,2.37,.082,wood)
   for(const h of [1.52,2.25,3.61])post(x,h,z,.116,.093,.116,brass)
  }
  box(x,2.23,6.65,.082,.079,.89,wood)
  for(let i=1;i<6;i++)post(x,1.5,6.236+i*.136,.026,.73,.026,brass)
 }
 box(-3.72,1.51,7.056,.95,.8,.07,jade)
 box(-3.72,3.76,6.65,1.26,.124,1.09,wood)
 box(-3.72,3.87,6.65,1.29,.04,1.12,brass)
 for(let i=0;i<18;i++){
  const w=1-i/19
  box(-3.72,3.91+i*.041,6.65,1.19*w,.042,1.04*w,jade)
 }
 post(-3.72,4.64,6.65,.06,.19,.06,brass)
 post(4.52,.03,6.13,1.42,.73,1.42,jade);post(4.52,.75,6.13,1.5,.083,1.5,brass)
 // Nested suspended rings, continuously lit. No new per-fragment light list.
 for(let i=0;i<4;i++){
  const r=.83+i*.487,h=4.57+i*.735
  hoop(0,h,.07,r,.042,0xffefca,true)
  hoop(0,h+.073,.07,r,.024,brass)
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3
   post(r*Math.sin(a),h,.07+r*Math.cos(a),.016,domeY(r)-h-.065,.016,brass)
  }
 }
 for(let j=0;j<2;j++)bulb(0,2.126,-9.69-j*2.394,.271,.071,.271,warm)
 for(const [key,list] of rings){
  const m=key==='lamp'?new T.MeshBasicMaterial({color:new T.Color(2.78,2.22,1.43),toneMapped:false}):
   new T.MeshStandardMaterial({color:key,metalness:.58,roughness:.36})
  const ring=mesh(mergeGeometries(list),m,0,0,0)
  ring.name=key==='lamp'?'Luster · rasvjeta':'Obruči · '+key
 }
 const root=f.finish()
 // Plaster grain, marble variations, corner contact and window spill,
 // expressed in metres in the same frame as the aperture.
 const surfaces=new Set()
 const daylight={value:1},sun={value:new T.Vector3(0,1,0)}
 const beamTint={value:new T.Vector3(1,.88,.66)}
 const shaftCode=`
  uniform float icDay;
  uniform vec3 icSun,icTint;
  // Project toward the active side of the drum. Apply the reveal twice,
  // so the exterior jambs also occlude low or very oblique sunlight.
  float icBeam(vec3 p,vec3 ray, float soft){
   float aa=max(dot(ray.xz,ray.xz),.001);
   float b=dot(p.xz,ray.xz);
   float t=(sqrt(max(0.,b*b+aa*(75.864-dot(p.xz,p.xz))))-b)/aa;
   vec3 q=p+ray*t;
   float slope=ray.y-.72*ray.z;
   float st=clamp((.72*(6.45+p.z)-p.y)/(abs(slope)<.001?.001:slope),0.,max(0.,t));
   vec3 sc=p+st*ray;
   if(abs(sc.x+6.84-.117*(sc.z+1.2)*(sc.z+1.2))<.85&&sc.z>=-6.45&&sc.z< -1.2&&abs(sc.y-(6.45+sc.z)*.72)<.21)return 0.;
   float outerT=(sqrt(max(0.,b*b+aa*(89.87-dot(p.xz,p.xz))))-b)/aa;
   float clear=min(min(q.y-.43,1.77-p.y-outerT*ray.y),6.1-abs(q.z));
   float spoke=abs(fract(atan(q.z,q.x)*20.3718+.5)-.5)*.427;
   clear=min(clear,min(spoke-.022,abs(q.y-1.45)-.028));
   // Both pillars carrying the gallery block the moving light on the rug.
   vec2 rel=vec2(p.x,p.z+2.85);
   vec2 d=clamp((vec2(-3.43,3.43)*ray.x-dot(rel,ray.xz))/aa,0.,max(0.,t));
   vec2 X=p.x+ray.x*d-vec2(-3.43,3.43);
   vec2 Z=rel.y+ray.z*d;
   vec2 edge=sqrt(X*X+Z*Z)-.161;
   clear=min(clear,min(edge.x,edge.y));
   return smoothstep(-soft,soft,clear)*step(0.,t)*step(.002,aa);
  }
 `
 root.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=false
  o.receiveShadow=false
  if(o.material===glazing||!o.material.isMeshStandardMaterial||surfaces.has(o.material))return
  const mat=coatHall(city,o,carpet,lime)
  const coat=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=> 'hallLight4'+cache
  mat.onBeforeCompile=(shader,renderer)=>{
   coat.call(mat,shader,renderer)
   shader.uniforms.icDay=daylight
   shader.uniforms.icTint=beamTint
   shader.uniforms.icSun=sun
   shader.fragmentShader=shaftCode+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 icDelta=streetPoint-vec3(115.63,11.746,-305.72);
    vec3 ic=vec3(dot(icDelta.xz,vec2(.418135,-.908387)),icDelta.y,dot(icDelta.xz,vec2(.908387,.418135)));
    vec3 icWorldNormal=inverseTransformDirection(normal,viewMatrix);
    vec3 icNormal=vec3(dot(icWorldNormal.xz,vec2(.418135,-.908387)),icWorldNormal.y,dot(icWorldNormal.xz,vec2(.908387,.418135)));
    float edgeDist=max(0.,8.6-length(ic.xz));
    float wallAO=.58+.42*smoothstep(.0,.82,edgeDist);
    float columnDist=length(vec2(abs(ic.x)-3.43,ic.z+2.85));
    wallAO*=1.-.49*(1.-smoothstep(.19,.66,columnDist))*(1.-smoothstep(.04,.5,ic.y));
    wallAO*=1.-.29*smoothstep(-.48,.91,max(-ic.z,min(2.28-ic.z,abs(ic.x)-5.74)))*(1.-smoothstep(3.43,3.72,ic.y));
    float footAO=ic.y<.024?1.:.65+.35*smoothstep(.0,.52,ic.y);
    float stage=1.-smoothstep(0.,.61,max(abs(ic.x+3.72)-.544,abs(ic.z-5.535)-1.64));
    float lightWell=exp(-abs(ic.z-7.341)*.8-abs(abs(ic.x)-1.1)*1.68)*.56;
    float shaft=exp(-abs(8.46-length(ic.xz))*.59)*(1.-smoothstep(3.72,5.9,abs(ic.z)));
    float daylightBeam=icDay*smoothstep(.035,.105,icSun.y);
    daylightBeam*=1.-smoothstep(1.76,2.08,min(cameraPosition.y-11.746,ic.y));
    float weather=patchNoise((ic.xz+ic.y)*9.2);
    vec3 baseIll=vec3(.35,.281,.198)+vec3(.25,.295,.37)*icDay;
    vec3 lit=baseIll+vec3(.46,.389,.261)*(1.-smoothstep(1.,6.,length(ic.xz)))+lightWell*vec3(1.22,.83,.38)+shaft*icDay*vec3(.52,.606,.69);
    lit*=.88+.12*icNormal.y+.13*max(0.,dot(icNormal,-normalize(ic+vec3(0.,-5.,.001))));
    float fleck=.942+.08*weather+.059*patchNoise((ic.zx-ic.y)*2.);
    vec3 cl=diffuseColor.rgb*lit*wallAO*footAO*fleck*(1.-.42*stage*(1.-smoothstep(.0,.07,ic.y)));
    #ifdef USE_AOMAP
     cl*=mix(1.,texture2D(aoMap,vAoMapUv).r,.62);
     cl+=.42*metalnessFactor*reflectedLight.indirectSpecular;
    #endif
    if(daylightBeam>.001&&ic.z>-8.55){
     vec3 eye=cameraPosition-vec3(115.63,11.746,-305.72);
     eye=vec3(dot(eye.xz,vec2(.418135,-.908387)),eye.y,dot(eye.xz,vec2(.908387,.418135)));
     vec3 ray=ic-eye;
     float beam=icBeam(ic,icSun,.034)*max(0.,dot(icNormal,icSun));
     float dust=0.;
     if(length(eye.xz)<8.68&&min(ic.y,eye.y)<1.88){
      float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      for(int k=0;k<16;k++){
       vec3 q=eye+ray*((float(k)+offset)*.0625);
       dust+=icBeam(q,icSun,.181);
      }
     }
     float phase=.76+1.83*pow(max(0.,dot(normalize(ray),icSun)),4.);
     cl+=daylightBeam*icTint*(diffuseColor.rgb*beam*2.89+.009*dust*min(length(ray),13.)*phase);
    }
    outgoingLight=mix(outgoingLight,cl,.81*smoothstep(-8.7,-8.16,ic.z));
    #include <opaque_fragment>`)
  }
  surfaces.add(mat)
 })
 const dust=motes(city,root,shaftCode,daylight,sun,beamTint)
 surfaces.delete(carpet)
 // Is the eye of a camera in the air within the room? World coordinates.
 const within=(x,z,eye)=>underVault(...local(x,z),eye-y-level)
 // eye: height of the camera in free flight. The room counts at every height below its
 // vault then, not up to some metres above the street, and never above the roof.
 function inside(x,z,eye){
  if(eye!==undefined&&!within(x,z,eye)&&eye>y+level+2.6)return 0
  if(eye===undefined&&minaretFloor(...local(x,z))!==null)return 1
  const h=eye!==undefined&&within(x,z,eye)?level:hallRoute(x,z)
  if(!h)return 0
  return Math.max(0,Math.min(1,(local(x,z)[1]+13.78)*.58))
 }
 let before=performance.now()
 function tick(x,z,night,alt=0,eye){
  wing.tick(x,z);forecourt.tick(x,z)
  const dist=Math.hypot(x-103,z+313)
  const now=performance.now(),step=Math.min(.1,(now-before)*.001);before=now
  porch.userData.gates(...local(x,z),step,alt)
  porch.visible=dist<339
  if(porch.visible)porch.userData.detail(dist*dist)
  // The hall is a full circle, the copper shell on the street side is slimmer than
  // that. Only one of them is shown: the hall for whoever stands in it or before
  // its door, the shell for everybody else, from every street and from the air.
  const [lu,lv]=local(x,z)
  root.visible=roomDrawn(lu,lv,alt,eye===undefined?undefined:eye-y-level)
  body.tick(x,z,night,root.visible)
  if(!root.visible)return
  dust.visible=night<.98&&Math.hypot(x-115.63,z+305.72)<8.7
  daylight.value=1.-night
  const state=scene.userData.lightState
  if(state)beamTint.value.fromArray(state,6).multiplyScalar(Math.min(1,state[9]/3.4)*state[21])
  const d=scene.userData.sunDirection
  if(d)sun.value.set(d.x*Math.cos(angle)-d.z*Math.sin(angle),d.y,d.x*Math.sin(angle)+d.z*Math.cos(angle)).normalize()
  for(const m of surfaces){
   m.emissive.setRGB(.14+.18*night,.117+.136*night,.085+.086*night)
   m.emissiveIntensity=.82
  }
 }
 return {inside,tick,pass:hallRoute,paved:wing.paved,height(x,z,prior){const h=hallRoute(x,z,prior);return h?y+h-ground(x,z):wing.height(x,z)},
  places:[['Islamski centar · ulaz',...site(4.6,-33.4),Math.PI-angle-.17,.269],
  ['Islamski centar · mihrab',...site(0,-4.61),Math.PI-angle,.146]]}
}
