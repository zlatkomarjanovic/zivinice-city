import {TINT,ROAD,LANTERN,STRIP,ROOM} from './lamp-town.js'

// Which lamps the town has, as records for lamp-town.js. Colour and strength of the single
// streets are an estimate: no list of the luminaires of Živinice was at hand. The centre has
// the new double heads with neutral diodes, side streets a mix of the older sodium lamps and
// warm diodes that took their place, always the same kind along one street.
const hash=v=>{const s=Math.sin(v*127.1+311.7)*43758.5453;return s-Math.floor(s)}
const word=t=>{let h=7;for(const c of t||'')h=(h*31+c.charCodeAt(0))%9973;return h}
export function lampKind(street,x,z){
 // Without a name: blocks of 260 m share one kind.
 const k=hash(street?word(street):Math.round(x/260)*17+Math.round(z/260)*131)
 return k<.40?'sodium':k<.80?'warm':'neutral'
}
const at=(e,x,y,z=0)=>[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]
const scaled=(c,k)=>[c[0]*k,c[1]*k,c[2]*k]
// Light on the ground below the lamp, 1 is about 10 lux.
export const BRIGHT={road:1.9,walk:1.15,sodium:1.75,lantern:.95}
export function headsOf(pole){
 const e=pole.M.elements,[px,,pz]=at(e,0,0),[ax,,az]=at(e,1,0),l=Math.hypot(ax-px,az-pz)||1,dx=(ax-px)/l,dz=(az-pz)/l,out=[]
 // Local x points over the road.
 const head=(X,Y,side,bright,tint)=>{
  const [x,y,z]=at(e,X,Y),h=y-pole.foot
  out.push({x,y,z,h,kind:ROAD,extra:h/64,ax:dx*side,az:dz*side,reach:h*4.1,rgb:scaled(TINT[tint],bright*h*h*(.92+.16*hash(px*3.1+pz))),tint,pole})
 }
 if(pole.modern){head(-1.38,6.93,-1,BRIGHT.walk,'neutral');head(1.25,8.19,1,BRIGHT.road,'neutral')}
 else{let kind=pole.kind||lampKind(pole.street,px,pz);if(pole.kit&&kind==='sodium')kind='warm' // the model of roadkit.js is a diode head
  head(1.74,7.40,1,kind==='sodium'?BRIGHT.sodium:BRIGHT.road*.92,kind)}
 return out
}
export function lantern(p,h,power,tint='warm'){
 const high=Math.max(2.4,Math.min(h,6.5))
 return {x:p.x,y:p.y,z:p.z,h:high,kind:LANTERN,extra:high/64,ax:0,az:0,reach:Math.min(26,high*4.6),rgb:scaled(TINT[tint],BRIGHT.lantern*power*high*high),tint}
}
// The lamps of addFixture. minimum above 0: burns by day, so it hangs in a room or a garage.
export function room(f){
 return {x:f.x,y:f.y,z:f.z,h:3,kind:ROOM,extra:Math.min(.98,f.minimum||0),ax:0,az:0,reach:f.radius,rgb:[f.r*1.76,f.g*1.76,f.b*1.76],inside:f.minimum>0}
}
// Shop fronts: the mapped shop has a place to look at it from and the direction. The first
// wall that way is its window.
export function shopFronts(shops,walls,ground){
 const out=[]
 for(const row of shops||[]){
  const [,kind,X,Z,a,b,angle]=row
  if(![a,b,angle].every(Number.isFinite)||/school|kindergarten|place_of_worship|townhall|clinic|hospital|police|bus_station|parking/.test(kind||''))continue
  const dx=Math.sin(angle),dz=-Math.cos(angle);let best=26,hit=null
  walls.near(a,b,27,(ax,az,bx,bz,roof,id)=>{
   const ex=bx-ax,ez=bz-az,d=dx*ez-dz*ex;if(Math.abs(d)<1e-6)return
   const t=(ax*ez-az*ex)/d,s=(ax*dz-az*dx)/d
   if(t>.4&&t<best&&s>0&&s<1){best=t;hit=[ax+a,az+b,bx+a,bz+b,s]}
  })
  if(!hit)continue
  const [x0,z0,x1,z1,s]=hit,l=Math.hypot(x1-x0,z1-z0);if(l<2.2)continue
  let nx=(z1-z0)/l,nz=-(x1-x0)/l;if(nx*dx+nz*dz>0){nx=-nx;nz=-nz}
  const wide=Math.min(3.1,l/2-.35),m=Math.max(wide+.3,Math.min(l-wide-.3,s*l))/l,x=x0+(x1-x0)*m+nx*.08,z=z0+(z1-z0)*m+nz*.08
  if(out.some(q=>(q.x-x)**2+(q.z-z)**2<27))continue
  const k=hash(X*.37+Z*1.3),tint=k<.45?'neutral':k<.8?'warm':'cool',area=wide*4.2
  out.push({x,y:ground(x+nx*1.2,z+nz*1.2)+1.62,z,h:1.6,kind:STRIP,extra:Math.min(.99,area/10),ax:nx,az:nz,wide:Math.max(.5,wide-.9),reach:15,rgb:scaled(TINT[tint],(1.25+1.5*hash(k*91))*area*3.14),tint,closes:20+3*hash(k*37),shop:true})
 }
 return out
}
