// Metres relative to the exported height field. The spur descends to the
// level crossing and climbs out to the bridge deck. Preserve the riverbed.
import {relief} from './relief.js'
const {sin,cos,hypot,abs,min,max,floor,atan2}=Math
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
// Meadow between the station and the Oskova. Drone.mp4 1:16 shows the pier of the footbridge
// standing about 3.2 m clear of it, the elevation model had 1.8 m. Changes of the 20 m grid
// points [x,z], on the triangles of the terrain, and zero along the middle of the river.
const MEADOW={'-100,280':-1.8,'-100,300':-1.2,'-120,280':.42,'-120,300':.6}
export function stationMeadow(x,z){
 if(x<=-140||x>=-80||z<=260||z>=320)return 0
 const i=Math.floor(x/20)*20,j=Math.floor(z/20)*20,a=(x-i)/20,b=(z-j)/20,d=(u,v)=>MEADOW[u+','+v]||0
 const p=d(i,j),q=d(i+20,j+20)
 if(a>=b){const r=d(i+20,j);return p+a*(r-p)+b*(q-r)}
 const r=d(i,j+20);return p+b*(r-p)+a*(q-r)
}
export function oskova(x,z){
 const land=relief(x,z)
 if(x>-364)return land+stationMeadow(x,z)
 if(x< -663||x> -364||z< -820||z> -548)return land
 const y=z+685+(x+503)*.28
 return land+(1.89*ease((x+618)/109)*ease((-364-x)/122)-.59*ease((x+661)/36)*ease((-561-x)/53))*ease((113-abs(y))/72)
}
// Preserve original indices so that bridges, map pins and all geometry
// keep referring to the exact same road after a regulatory change.
export function connections(D,network){
 const lanes=D.roads.slice()
 for(const [index,sections] of Object.entries(network.splits)){
  const [k,w,p,n,b]=lanes[index],base=network.rules[index]
  for(const [j,[start,end,dir]] of sections.entries()){
   const id=j===0?+index:lanes.length
   lanes[id]=[k,w,p.slice(start,end+1),n,b]
   // The same signed two-lane street continues across both split nodes.
   network.rules[id]={...base,dir:n==='Alije Izetbegovića'&&base.way===30986678?1:dir}
  }
 }
 // West arm past the police office. The east arm keeps its own rule.
 for(const [i,[kind,,path,name]] of lanes.entries()){
  if(kind==='road'&&name==='Oslobođenja'&&path.some(([x,z])=>hypot(x+83.75,z+204.38)<.2)){
   network.rules[i]={...network.rules[i],dir:path.at(-1)[0]>path[0][0]?1:-1}
  }
 }
 // Virtual speed checks are game mechanics. They do not identify real police.
 network.checks=[]
 for(const [id,x,z] of [[320,569,427],[64,-351,-934],[320,448,-110],[320,599,720]]){
  const [,w,p]=lanes[id]
  let best=Infinity,site
  for(let j=1;j<p.length;j++){
   const [a,b]=p[j-1],dx=p[j][0]-a,dz=p[j][1]-b
   const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
   const X=a+dx*t,Z=b+dz*t,d=hypot(X-x,Z-z)
   if(d<best){best=d;site=[X,Z,atan2(dx,-dz),w,network.rules[id].limit]}
  }
  if(site)network.checks.push(site)
 }
 return lanes
}
export function police(lanes,network,ui=id=>document.getElementById(id),storage=null){
 const key=(x,z)=>floor(x/50)*2048+floor(z/50),tiles=new Map()
 for(const [id,[k,w,p,,bridge]] of lanes.entries()){
  const rule=network.rules[id]
  if(k!=='road'||!rule)continue
  for(let j=1;j<p.length;j++){
   const [x,z]=p[j-1],[u,v]=p[j],L=hypot(u-x,v-z)
   if(L<.03)continue
   const section={x,z,dx:(u-x)/L,dz:(v-z)/L,L,w,rule,bridge}
   for(let a=floor((min(u,x)-7)/50);a<=floor((max(u,x)+7)/50);a++)
    for(let b=floor((min(z,v)-7)/50);b<=floor((max(z,v)+7)/50);b++){
     const id=a*2048+b
     if(!tiles.has(id))tiles.set(id,[])
     tiles.get(id).push(section)
    }
  }
 }
 const note=ui('streetNote'),badge=ui('speedSign'),score=ui('licence'),status=ui('patrol')
 let title='',points=0,total=0,notice='',timeout=0,wrong=0,ready=0
 const seen=new Set(),keyBest='zv.radari.1'
 let records={},shot=null,count=0
 try{const prev=JSON.parse(storage?.getItem(keyBest)||'{}');if(prev&&typeof prev==='object'&&!Array.isArray(prev))records=prev}catch{}
 const bestAt=i=>Math.max(0,Number(records[i])||0)
 function snap(row,kmh,target){
  const index=network.checks.indexOf(row),previous=bestAt(index)
  if(kmh>previous){records[index]=kmh;try{storage?.setItem(keyBest,JSON.stringify(records))}catch{}}
  shot={id:++count,index,kmh,target,best:bestAt(index),previous,x:row[0],z:row[1]}
 }
 function penalty(message,fine,cost){
  points-=cost;total+=fine;timeout=4.8
  notice=message+'  ·  '+fine+' KM  /  −'+cost+' REP'
 }
 function incident(e){
  if(e.kind==='pedestrian'&&ready<=0){penalty('Kontakt s pješakom',120,8);ready=2.5}
 }
 // A short message in the same place, without a fine.
 function say(message){notice=message;timeout=2.6}
 function reset(){
  points=total=timeout=wrong=ready=0;notice='';seen.clear()
 }
 function tick(dt,x,z,yaw,driving,speed,dialogue=''){
  timeout-=dt;ready-=dt
  let text=driving?'':dialogue
  if(driving){
   let near=null,best=1e5
   const fx=sin(yaw),fz=-cos(yaw)
   for(const item of tiles.get(key(x,z))||[]){
    const {x:a,z:b,dx,dz,L,w}=item
    const t=max(0,min(L,(x-a)*dx+(z-b)*dz))
    const distance=hypot(x-a-dx*t,z-b-dz*t),dot=fx*dx+fz*dz
    const rank=distance+1.9*(1-abs(dot))
    if(distance<w*.5+.46&&rank<best){best=rank;near={...item,dot}}
   }
   const kmh=Math.round(abs(speed)*3.6),limit=near?.rule.limit
   let warning=near?.rule.dir?'Jednosmjerna':''
   if(near?.rule.dir&&near.dot*near.rule.dir*speed< -2.1){
    wrong+=dt;warning='Pogrešan smjer'
    if(wrong>=2&&wrong-dt<2)penalty('Pogrešan smjer',40,2)
   }else wrong=0
   for(const row of network.checks){
    const [a,b,q,w,target]=row
    const advance=(x-a)*sin(q)-(z-b)*cos(q),lateral=(x-a)*cos(q)+(z-b)*sin(q)
    if(abs(advance)>98||abs(lateral)>17){seen.delete(row);continue}
    if(abs(lateral)>w*.5+.7||abs(cos(yaw-q))<.74||limit!==target)continue
    if(abs(advance)<78&&!wrong){warning='Radar';if(timeout<=0)text='Radar · '+target+' km/h · Rekord '+bestAt(network.checks.indexOf(row))+' km/h'}
    if(abs(advance)<6&&!seen.has(row)){
     seen.add(row)
     if(kmh>target+3){
      const band=min(4,1+floor((kmh-target-4)/10))
      snap(row,kmh,target)
      penalty('Radar '+(shot.index+1)+' · '+kmh+' / '+target+' km/h · '+(kmh>shot.previous?'Novi rekord':'Rekord '+shot.best),band*30,band)
     }
    }
   }
   const update=(el,s)=>{if(el.textContent!==s)el.textContent=s}
   update(badge,limit?String(limit):'');badge.hidden=!limit
   badge.classList.toggle('over',kmh>limit+3)
   update(score,points+' REP');update(status,warning||(total?total+' KM':title))
  }
  if(timeout>0)text=notice
  if(note.textContent!==text)note.textContent=text
  note.hidden=!text.trim()
 }
 return {tick,reset,incident,say,get sites(){return network.checks.map(([x,z],i)=>[x,z,bestAt(i)])},get shot(){return shot},get best(){return Math.max(0,...network.checks.map((_,i)=>bestAt(i)))},get car(){return title},set car(name){title=name},get record(){return {points,total}}}
}
