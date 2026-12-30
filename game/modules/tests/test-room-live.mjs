// The rooms while the visitor walks, with a town of straw: made near, taken away far, doors, hours.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {roomsLive,openAt} from './room-live.js'
const D=JSON.parse(readFileSync(new URL('../Assets/Street/world.json',import.meta.url)))
const src=readFileSync(new URL('./fuel.js',import.meta.url),'utf8'),part=src.slice(src.indexOf('const vivo='),src.indexOf('// Remove only generic')),mall=/origin=(\[[^\]]+\]),angle=(-?[\d.]+)/.exec(readFileSync(new URL('./bingo-levels.js',import.meta.url),'utf8'))
const stations=new Function('mallOrigin','mallAngle',part.replace('export ','')+';return sites')(JSON.parse(mall[1]),+mall[2])
const l=Math.hypot(14.4,38.2),health={x:66.4,z:-68.5,c:-14.4/l,s:38.2/l,l}
const scene=new T.Scene(),cuts=new Map();let live=0
scene.userData.town={carve:(id,c)=>cuts.set(id,c),mend:id=>cuts.delete(id),loose(name,m,most){live++;return {matrix:new Float32Array(most*16),n:0,flush(){},dispose(){live--}}}}
const p={x:0,z:0,yaw:0,driving:false,air:false,alt:0,speed:0};let hour=12
const acts={all:[],spawn(o){const act={a:{...o},mode:'go',body:{down:false}};act.a.act=act;this.all.push(act);return act},release(a){this.all=this.all.filter(q=>q.a!==a);a.act=null},set(act,m){act.mode=m},speak(){return null},play(act,n,then){act.then=then}}
const inside=roomsLive({T,scene,blocks:D.blocks,ground:()=>0,stations,health,player:()=>p,game:()=>({acts}),hour:()=>hour})
const run=(s,dt=.05)=>{for(let t=0;t<s;t+=dt)inside.tick(dt)}
const st=inside.sites.find(s=>s.site.station===4786179738),W=(s,a,d)=>[s.site.x+a*s.site.nz+d*s.site.nx,s.site.z-a*s.site.nx+d*s.site.nz],go=(s,a,d)=>{[p.x,p.z]=W(s,a,d)}
const poly=[]
for(const k of ['key','hint','fuel','wake','seats'])assert(!(k in inside),k+' was a mechanic of the old game')
go(st,0,-12);run(4);assert(st.ready,'made while the visitor comes');assert(cuts.has(st.cut));assert(live>10)
assert(inside.open(poly,...W(st,0,-.5))&&inside.open(poly,...W(st,0,1.5)),'the door leads in');assert(!inside.open(poly,...W(st,3,-.2)),'no way through the glass')
assert.equal(inside.value(...W(st,0,3)),1);assert.equal(inside.height(...W(st,0,-3)),null);assert(inside.height(...W(st,0,3))>.1)
p.driving=true;assert(!inside.open(poly,...W(st,0,1.5)),'not with the car');p.driving=false
go(st,0,-1.5);run(1);assert(st.swing>.9,'the door opens');go(st,0,2);run(1);assert.equal(inside.inside,st.site.id)
// far away everything is gone
p.x=-3000;p.z=2500;run(2);assert.equal(live,0);assert.equal(cuts.size,0);assert.equal(acts.all.length,0)
// hours
assert(openAt('cafe',12)&&!openAt('cafe',3)&&openAt('station',3))
const cafe=inside.sites.find(s=>s.site.kind==='cafe');go(cafe,0,-2);run(3);assert(cafe.ready&&cafe.clerk)
const clerk=cafe.clerk
assert(clerk.venue&&cafe.guests.every(q=>q.venue))
hour=2;run(1);assert(clerk.a.hidden&&!clerk.a.act);assert(!inside.open(poly,...W(cafe,0,1)))
// shut while somebody is in: the way out stays free, back in it does not
hour=12;go(cafe,0,1);run(1);hour=2;run(.5);assert(inside.open(poly,...W(cafe,0,.5)))
go(cafe,0,0);run(.8);assert(inside.open(poly,...W(cafe,0,-.6)))
assert(cafe.swing>.95,'glass doors must stay visibly open for a visitor pausing on the threshold')
go(cafe,0,-2.5);run(.5);assert(!inside.open(poly,...W(cafe,0,-.3)));assert(cafe.swing<.1)
console.log('rooms: made near, doors, hours, gone far away');process.exit(0)
