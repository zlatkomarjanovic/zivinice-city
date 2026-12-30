// A strip of pictures of one living person: node people/film.mjs <picture.jpg> [--who=] [--id=] scene scene ...
// The camera stands still beside the person, so turning and stepping can be seen.
import {stage,ahead} from './walkabout.mjs'
import {sheet,body} from './sheet.mjs'
const w=stage(),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const SCENES={
 start:[1.6,(a,t,dt,i)=>ahead(a,i<6?0:Math.min(1.35,(i-6)*dt*2.2),dt)],
 stop:[2.2,(a,t,dt,i)=>ahead(a,Math.max(0,1.35-Math.max(0,i-20)*dt*3),dt),1.5],
 turn:[2.6,(a,t,dt,i)=>{if(i>8&&a.turn<Math.PI*.75)a.turn+=2.4*dt}],
 about:[2.2,(a,t,dt,i)=>{if(i>8&&a.turn<Math.PI)a.turn+=3*dt;ahead(a,i<8?1.3:a.turn<3?.55:Math.min(1.3,.5+(i-70)*dt*2),dt)},1.5],
 bend:[2,(a,t,dt)=>{a.turn+=1.1*dt;ahead(a,1.5,dt)},1],
 run:[1.4,(a,t,dt)=>ahead(a,4.4,dt),1],
 burst:[1.8,(a,t,dt,i)=>ahead(a,Math.min(5,i*dt*4.5),dt)],
 flee:[2.4,(a,t,dt)=>{a.scared=t+1;a.scaredOf=[a.x-Math.sin(a.turn)*6+.5,a.z+Math.cos(a.turn)*6];ahead(a,4.1,dt)},1],
 back:[1.8,(a,t,dt)=>{ahead(a,-.75,dt)},.6],
 side:[1.8,(a,t,dt)=>{a.x-=Math.cos(a.turn)*.8*dt;a.z-=Math.sin(a.turn)*.8*dt},.6],
 phone:[2,(a,t,dt)=>{a.manner='phone';ahead(a,1.2,dt)},1.5],
 idle:[16,()=>{}],
 meet:[4,(a,t,dt)=>{a.gazeAt=[a.x-2,a.z-1]},.5]
}
const a=process.argv.slice(2),flag=(k,d)=>a.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3)??d,[file,...names]=a.filter(v=>!v.startsWith('--')),n=+flag('n',10),who=await body(w.doc,flag('who','senad')),rows=[]
for(const name of names){
 const [seconds,move,warm=.6]=SCENES[name],p=w.actor(+flag('id',5),flag('who','senad')),base=+flag('yaw',.9)
 w.run(p,warm,name==='stop'||name==='about'?(a,t,dt)=>ahead(a,1.35,dt):name==='turn'||name==='start'||name==='burst'?null:(a,t,dt)=>move(a,t,dt,0))
 const row=[],every=Math.floor(seconds*60/n);let i0=0
 w.run(p,seconds,(a,t,dt,i)=>move(a,t,dt,i),(q,t,M,dt,i)=>{if(i%every===0&&row.length<n)row.push({who,label:name,bones:M.slice(),yaw:base+wrap(q.a.turn)})})
 rows.push(row)
}
sheet(rows,file,{w:+flag('w',110),h:+flag('h',170)})
