// The lamps of the town in one picture: cells find every lamp, houses keep the light out,
// the living part holds cars and bodies.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lampField,wallMap,wallSeen,turnOf,rayOf,pool,TINT,W,SIDE,CELL,LAMPS,LISTS,WALLS,LIVE,ROWS,BINS,PLACES,ROAD,LANTERN,lampGLSL} from './lamp-town.js'
import {headsOf,lantern,shopFronts,BRIGHT} from './lamp-sources.js'
import {liveLights} from './lamp-live.js'
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
// ---- cells. Two streets with poles every 28 m, a square with lanterns, the town around.
const flat={elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
const pole=(x,z,modern=false,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return {foot:14,modern,street:'A',M:{elements:[c,0,-s,0,0,1,0,0,s,0,c,0,x,14,z,1]}}}
const lamps=[]
for(let i=0;i<60;i++)lamps.push(...headsOf(pole(-840+i*28,-6,true)),...headsOf(pole(-826+i*28,7,false,1)))
for(let i=0;i<6;i++)lamps.push(lantern({x:100+i*9,y:17.6,z:120},3.6,1))
for(let i=0;i<2400;i++)lamps.push(...headsOf(pole((rnd()-.5)*7600,400+rnd()*3400)))
const field=lampField(lamps),{data}=field
assert.equal(field.count,lamps.length);assert(field.used<(WALLS-LISTS)*W,'lists fit '+field.used)
const at=(x,z)=>{const k=((Math.floor(z/CELL)+SIDE/2)*SIDE+Math.floor(x/CELL)+SIDE/2)*4,out=[];for(let i=0;i<data[k+1];i++){const j=(LAMPS*W+data[data[k]*4+i]*3)*4;out.push(j)}return out}
const e=(l,x,z)=>{const d2=(l.x-x)**2+(l.z-z)**2+l.h*l.h,q=d2/(l.reach*l.reach);return q<1?l.rgb[1]*(1-q*q)**2/d2:0}
let worst=0
for(let n=0;n<20000;n++){
 const [x,z]=n%2?[(rnd()-.5)*1700,(rnd()-.5)*60]:[80+rnd()*80,95+rnd()*50]
 const found=at(x,z).reduce((s,j)=>s+e({x:data[j],z:data[j+2],h:data[j+7]%1*64,reach:data[j+3],rgb:[0,data[j+5]]},x,z),0),all=lamps.reduce((s,l)=>s+e(l,x,z),0)
 worst=Math.max(worst,Math.abs(found-all))
}
assert(worst<.01,'a lamp is lost: '+worst)
assert.equal(at(-3000,-3000).length,0,'dark where no lamp stands')
// ---- the light of a road lamp: brightest near the lamp, wide along the road, short to the
// houses, no jump anywhere, nothing left at its end.
assert(pool(0,0)===1&&pool(1.5,0)>pool(0,1.5)&&pool(0,1)>4*pool(0,-1)&&pool(2.5,0)===0)
for(let u=0;u<2.6;u+=.02)for(let v=-1.4;v<2.4;v+=.1)assert(Math.abs(pool(u,v)-pool(u+.02,v))<.03)
// Head over the lane, axis towards the road, light below the lamp as wanted.
{const [walk,road]=headsOf(pole(0,0,true));assert(walk.ax===-1&&road.ax===1&&road.x>1&&Math.abs(road.rgb[1]/TINT.neutral[1]/road.h**2/BRIGHT.road-1)<.09)}
// ---- houses. A wall 6 m east of the lamp, 5 m high, 20 m long. The lamp hangs at 8 m.
for(let k=0;k<400;k++){const a=rnd()*4,[x,z]=rayOf(a);assert(Math.abs(turnOf(x*3,z*3)-a)<1e-9)}
const map=wallMap();map.add([[6,-10],[14,-10],[14,10],[6,10]],5);map.add([[-30,4],[-12,4],[-12,20],[-30,20]],9)
const see=map.around(0,8,0,30)
const to=(x,y,z)=>wallSeen(see,0,x,y-8,z)
assert(to(4,0,0)>.99&&to(5.9,2,3)>.99,'in front of the wall')
assert(to(20,0,0)<.01,'behind the house it is dark');assert(to(32,0,0)<.05&&to(41,0,0)>.9&&to(13,4.9,0)>.4,'the roof itself is lit')
assert(to(4,0,16)>.95&&to(-6,0,-9)>.99&&to(-14,0,5)<.4,'beside the houses the light goes on')
// Against a real ray through the same houses.
{const houses=[[6,-10,14,10,5],[-30,4,-12,20,9]];let bad=0,n=0
 for(let k=0;k<6000;k++){
  const x=(rnd()-.5)*50,z=(rnd()-.5)*50,y=0;let free=1,edge=false
  for(const [a,b,c,d,top] of houses){
   if(x>a-1.2&&x<c+1.2&&z>b-1.2&&z<d+1.2){edge=true;break}
   for(let i=1;i<200;i++){const t=i/200,px=x*t,pz=z*t,py=8+(y-8)*t;const inside=(m)=>px>a-m&&px<c+m&&pz>b-m&&pz<d+m;if(inside(0)&&py<top-.4){free=0;break}if(inside(.8)&&py<top+.6)edge=true}
  }
  if(edge&&free)continue
  n++;if(Math.abs(to(x,y,z)-free)>.5)bad++
 }
 assert(bad/n<.03,'wrong shadows: '+bad+' of '+n)}
assert.equal(map.around(400,8,400,30),null)
// Under a canopy the lamp does not see its own roof as a wall, in a room it does.
assert.equal(map.around(10,4,0,3),null);assert(wallSeen(map.around(10,4,0,20,true),0,8,-3,0)<.05)
// ---- shops: the light hangs on the wall that the viewer of the shop looks at.
{const s=shopFronts([['Pekara','bakery',7,0,0,0,Math.PI/2]],map,()=>0);assert(s.length===1&&Math.abs(s[0].x-5.92)<.01&&s[0].ax===-1&&s[0].wide>.4)}
// ---- the living part
{const people=Array.from({length:30},(_,i)=>({x:3+i*.8,z:4,y:0})),scene={userData:{rolling:[{id:2,x:10,z:-8,yaw:Math.PI/2,renderY:0,width:.9,length:2.2,v:8,a:0},{id:3,x:30,z:-8,yaw:Math.PI/2,renderY:0,width:.9,length:2.2,v:0,a:-2}],crowd:{shown:people},kerbCars:[[5,9,0]]}}
 const live=liveLights({scene,data,trees:[[8,8,6]]}),s=live.update(0,0,Math.PI/2,{drive:true,x:0,y:0,z:-8,yaw:Math.PI/2,brake:1},1)
 assert.equal(s.lights,6);assert(s.bodies>30&&s.bodies<127)
 const cell=(row,x,z)=>{const u=Math.floor(x/8)-s.corner.x,v=Math.floor(z/8)-s.corner.z,k=((LIVE+row)*W+v*32+u)*4,out=[];for(let i=0;i<12;i++){const id=data[k+Math.floor(i/3)]>>7*(i%3)&127;if(!id)break;out.push(id)}return out}
 assert(cell(0,20,-8).includes(1)&&!cell(0,-20,-8).includes(1),'the beam lies ahead of the car')
 assert(cell(0,-6,-8).includes(2),'tail lamps behind it');assert(cell(1,12,4).length>2)
 const brake=(LIVE+2)*W*4+3*2*4+4,rest=(LIVE+2)*W*4+3*4*4+4;assert(data[brake]>5*data[rest],'brake lamps are brighter')
 assert.equal(live.update(0,0,0,null,0).lights,0)}
assert(ROWS*W*4===data.length&&PLACES>3600&&LIVE===256)
// All of it lives in the one sampler that the town shader has left for lamps.
assert.equal((lampGLSL.match(/uniform\s+(highp\s+)?sampler/g)||[]).length,1)
// Clothes: the season is read by the crowd between frames, never while bodies are handed out.
const cast=readFileSync(new URL('people-cast.js',import.meta.url),'utf8')
assert(!/season\(scene\)/.test(cast.slice(cast.indexOf('function bodyOf'),cast.indexOf('function describe'))),'the season must not turn inside a frame')
assert(/near\?\.state!==2\|\|q&&q\.spec!==spec/.test(readFileSync(new URL('street-people.js',import.meta.url),'utf8')),'a body without near files is not drawn')
console.log('PASS '+field.count+' lamps, longest list '+field.longest+', '+field.used+' list texels, error '+worst.toFixed(4))
