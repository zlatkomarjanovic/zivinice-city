// Islamic Center, court and wing as built in code: measured sizes, room for the
// hall inside, free ways, ground contact, closed skins and collision.
//   node test-mosque.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {bodyMeshes,mosqueBody,shellAt,front,rear,arch,caps,minaret,arcade,arcadeLine,panels,footprint,columns} from './mosque-body.js'
import {mosqueFront,beds,round,awning} from './mosque-front.js'
import {rowMeshes,mosqueRows,pavilion,turrets,wing,main,house,porchPosts,drum} from './mosque-rows.js'
import {haremCars} from './mosque-wing.js'
import {prayerHall,hallRoute,roomDrawn,underVault} from './prayer-hall.js'
import {portico} from './portico.js'
import {site,local} from './mosque-shell.js'

const D=JSON.parse(readFileSync('../Assets/Street/world.json','utf8'))
const ground=(x,z)=>{const u=x/20+210,v=z/20+210,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=r=>(1-a)*D.grid[r][i]+a*D.grid[r][i+1];return (1-b)*at(j)+b*at(j+1)}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
const c=Math.cos(.354),s=Math.sin(.354),world=(u,v)=>[115.63+c*u+s*v,-305.72-s*u+c*v],street=(x,z)=>[c*(x-115.63)-s*(z+305.72),s*(x-115.63)+c*(z+305.72)]
const near=(a,b,e,text)=>assert(Math.abs(a-b)<=e,text+': '+a+' instead of '+b)

// 1. Sizes read from the references.
near(shellAt(front,0,0)[0],7.47,.01,'front shell half width');near(shellAt(front,0,1)[1],19.82,.01,'front shell top')
near(shellAt(rear,Math.PI,1)[1],22.3,.01,'rear shell top');near(arch.outer.a-arch.inner.a,.73,.01,'white band')
assert(shellAt(front,Math.PI/2,0)[2]<arcade.v,'the shell stands behind the shops')
assert.equal(caps.length,7);assert(caps.every(([u,v])=>v<0),'caps stand over the entrance side');assert(caps[0][3]>caps[1][3],'middle cap is larger')
// Two straight sides, one round corner: the first bow was 4 m shorter there.
{const P=arcadeLine(),m=P.map(p=>Math.hypot(p.u+.75*p.n[0],p.v+.75*p.n[1]));assert(Math.max(...m)>17.9,'corner reaches out');const front=P.filter(p=>p.n[1]>.999&&p.u<10.5);assert(Math.max(...front.map(p=>p.v))-Math.min(...front.map(p=>p.v))<1e-9)}
for(let i=2;i<panels.cuts.length-2;i++){const l=panels.cuts[i+1]-panels.cuts[i];assert(l>2.7&&l<3.7,'panel '+l)}

// 2. Finite, unit normals, faces that agree with their normals.
const y=(u,v)=>ground(...world(u,v))-7.856,body=bodyMeshes(T,y),rows=rowMeshes(T)
let total=0
for(const [name,M] of Object.entries({...body,...rows}))for(const [key,b] of M.bags){
 total+=b.i.length/3
 let wrong=0,flat=0
 for(const a of [b.p,b.n,b.t,b.c])assert(a.every(Number.isFinite),name+' '+key)
 for(let i=0;i<b.i.length;i+=3){
  const [p,q,r]=[0,1,2].map(k=>b.p.slice(b.i[i+k]*3,b.i[i+k]*3+3)),e=q.map((v,k)=>v-p[k]),f=r.map((v,k)=>v-p[k]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n)
  if(l<1e-9){flat++;continue}
  if([0,1,2].reduce((a,k)=>a+n[k]*[0,1,2].reduce((t,m)=>t+b.n[b.i[i+m]*3+k],0),0)<0)wrong++
 }
 assert(wrong<=b.i.length/3*.01,`${name} ${key}: ${wrong} of ${b.i.length/3} faces look the wrong way`)
}
assert(total<112000,'triangles '+total)

// 3. The hall inside: the way in keeps its head room, nothing enters the vault.
const scene=new T.Scene(),city={T,D,scene,ground,mats:{},tex:{},chunks:[]}
const old=new T.Group();old.name='landmark_islamski_centar';scene.add(old)
const circles=D.circles.length,built=mosqueBody(city)
assert(!old.visible&&old.userData.replaced,'first model is retired')
const place=mosqueFront(city),row=mosqueRows(city,{low:6.7,top:8.98,court:y(-24.3,-22.1)+.284}),porch=portico(city,7.856,3.89)
scene.updateMatrixWorld(true)
const solid=[built.body,built.low,row.group],cast=new T.Raycaster(),up=new T.Vector3(0,1,0)
const inner=o=>!/dark|curtain/.test(o.name)
const ray=(x,h,z,d,far,list=solid)=>{cast.set(new T.Vector3(x,h+7.856,z),d);cast.far=far;return cast.intersectObjects(list,true).filter(q=>inner(q.object))}
let samples=0
for(let i=0;i<=360;i++){const v=-25.29+i*.05,u=v<-18.5?-1.42:0,[x,z]=site(u,v),h=hallRoute(x,z);assert(h,'route '+v);const q=ray(x,h+.09,z,up,1.83);assert.equal(q.length,0,'head room at '+u+', '+v+' '+q[0]?.object.name);samples++}
for(const r of [0,3,5.25,7.55,8.2])for(let i=0;i<24;i++){
 const u=r*Math.cos(i*Math.PI/12),v=r*Math.sin(i*Math.PI/12),[x,z]=site(u,v),q=ray(x,3.98,z,up,2.743+15.042*Math.sqrt(1-(r/8.586)**2)-.1)
 assert.equal(q.length,0,'inside the vault '+u.toFixed(1)+', '+v.toFixed(1)+' '+q[0]?.object.name);samples++
}
// Nothing of the galleries reaches through the wall of the hall, from inside.
for(const h of [3.5,4.5,5.9,7,8.6,9.4])for(let i=0;i<72;i++){
 const a=i*Math.PI/36,[x,z]=site(0,0),[p,q]=site(Math.sin(a),Math.cos(a)),far=Math.min(8.7,8.6*Math.sqrt(1-Math.max(0,(h+.01-3.89-2.743)/15.042)**2)-.05)
 cast.set(new T.Vector3(x,h+7.856,z),new T.Vector3(p-x,0,q-z).normalize());cast.far=far
 const r=cast.intersectObjects([built.body,built.low],true);assert.equal(r.length,0,'in the hall at '+h+' '+i*5+' '+r[0]?.object.name+' '+r[0]?.distance);samples++
}
built.tick(...site(0,-3),0,true);assert(!built.shell.visible);built.tick(...world(20,20),0,false);assert(built.shell.visible)
// From the street no ray may reach the hall, there is no door on this side.
for(const u of [-10,-5,0,5,10,12.4])assert(!hallRoute(...world(u,11)),'closed towards the street')

// 4. Collision follows the new outline.
const inside=(p,r)=>{let q=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])q=!q;return q}
const block=id=>D.blocks.find(([,q])=>q===id)[0],hit=(u,v,id)=>inside(world(u,v),block(id))
assert(hit(5,12,198669875)&&!hit(5,12.7,198669875),'shop windows are the wall');assert(hit(11.6,11,198669875),'corner is built');assert(!hit(12.6,12.6,198669875),'round corner is free')
assert(hit(0,-12.5,198669875)&&hit(-24,13,198669875))
assert(!hit(...house(6,1),198669896)&&hit(...house(6,2.6),198669896),'porch can be entered');assert(hit(...house(14.5,.6),198669896))
assert(!hit(-52.4,13.6,944704831)&&hit(-48,9,944704831)&&hit(-40,14,944704831),'round bank corner')
const free=(u,v,r=.3)=>{const [x,z]=world(u,v);return !D.circles.some(([a,b,q])=>Math.hypot(a-x,b-z)<q+r)&&!D.blocks.some(([p])=>inside([x,z],p))}
for(let u=-11;u<13;u+=.5)assert(free(u,13.75-(u>11?1.2:0),.2)||awningNear(u),'walk under the shops at '+u)
function awningNear(u){return columns().some(q=>{const p=panels.P.reduce((a,b)=>Math.abs(b.s-q)<Math.abs(a.s-q)?b:a);return Math.abs(p.u-u)<1})||[3.05,5.5,8.6,11.5].some(a=>Math.abs(a-u)<1.25)}
// The way from the gate to the stairs passes the pavilion.
for(let i=0;i<=20;i++){const a=[-49,-12],b=[-21,-15.5],t=i/20;assert(free(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.45),'court way '+i)}
for(const [x,z] of haremCars){const [u,v]=street(x,z);assert(Math.hypot(u-pavilion.u,v-pavilion.v)>6,'car beside the pavilion');assert(!D.circles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+1))}

// 5. Nothing floats: feet of posts, beds and stones reach the ground.
const low=(g,key)=>{const o=g.children.find(q=>q.name.endsWith(' · '+key)),p=o.geometry.attributes.position,out=[];for(let i=0;i<p.count;i++)out.push([p.getX(i),p.getY(i),p.getZ(i)]);return out}
const foot=(list,u,v,r)=>Math.min(...list.filter(p=>Math.hypot(p[0]-u,p[2]-v)<r).map(p=>p[1]))-y(u,v)
for(const u of [1.8,6.1,10.3])assert(Math.abs(foot(low(place.group,'greenpaint'),u,awning.front,.2))<.16,'awning post '+u)
for(const [u,v] of [beds[0][0],beds[1][2],[round.u,round.v+round.r]])assert(foot(low(place.group,'split'),u,v,.4)<.05,'stone bed')
for(const [u,v] of turrets)assert(foot(low(row.group,'salmon'),u,v,1.3)<0,'tower foot')
for(const [u,v] of porchPosts)assert(foot(low({children:row.group.children.filter(o=>o.name.startsWith('Harem'))},'white'),u,v,.25)<.15,'porch post')
assert(D.circles.length>circles)
// The roofs of the wing meet at one eave and end at the minaret gallery.
assert(wing.east-wing.end<0&&Math.abs((wing.step+wing.east)/2-wing.apex[0])<.05,'apex in the middle')
near(main.b-main.a,11.3,.01,'court house front');near(drum.r,5.05,.01,'round bank corner');near(minaret.u,15.55,.001,'minarets stay');assert(porch.children.length)
for(let i=0;i<8;i++)assert.equal(street(...world(i,-i)).map(v=>v.toFixed(6))+'',[i,-i].map(v=>v.toFixed(6))+'');assert(Math.hypot(...local(...site(3,4)))-5<1e-9)
assert(footprint().every(p=>p.every(Number.isFinite)))
console.log('PASS mosque body, court and wing:',total,'triangles,',samples,'clearance rays,',D.circles.length-circles,'posts and stones')

// The room is the same on foot and in free flight, and nothing of it hangs in the sky.
assert(roomDrawn(0,0,1.8));assert(roomDrawn(0,-20,1.8));assert(!roomDrawn(20,0,1.8))
for(const h of [1.7,6,12,17])assert(roomDrawn(0,0,h+4,h),'inside at '+h+' m')
assert(roomDrawn(0,-15,5,1.7),'before the open door')
for(const [u,v,h] of [[0,0,19],[0,-15,9],[0,-35,2],[8,0,12],[0,-40,10],[15,0,3]])assert(!roomDrawn(u,v,h+4,h),'from outside '+[u,v,h])
assert(!underVault(8.55,0,1)&&underVault(0,0,17.5))
console.log('PASS prayer room on foot and from the air')
{
 const full=new T.Scene(),hall=prayerHall({...city,D:JSON.parse(readFileSync('../Assets/Street/world.json')),scene:full})
 full.updateMatrixWorld(true)
 hall.tick(...site(8,.95),0)
 const active=full.children.filter(o=>o.visible)
 for(const k of [-1,1]){
  let prior=7.67
  for(let i=0;i<=184;i++){
   const x=6.36+Math.min(i,184-i)*.1,u=x*k,v=.95*Math.max(0,Math.min(1,(12-x)*.5)),p=site(u,v)
   const h=hall.pass(...p,prior)
   assert(h&&Math.abs(h-prior)<.17,'minaret step '+[u,v,prior,h])
   assert(hall.inside(...p)>0,'gallery camera '+[u,v])
   prior=h
  }
  for(const [u,u2,eye,v,v2] of [[7,10,9.01,.95,.95],[10,12,8.7,.95,0],[12,15.65,8.7,0,0]]){
   const [x,z]=site(k*u,v),[X,Z]=site(k*u2,v2),d=new T.Vector3(X-x,0,Z-z),length=d.length()
   const ray=new T.Raycaster(new T.Vector3(x,7.856+eye,z),d.normalize(),0,length)
   const hit=ray.intersectObjects(active,true)[0]
   assert(!hit,'closed door '+hit?.object.name)
  }
 }
 console.log('PASS both minaret entrances, floor continuity and unobstructed sight lines')
}
