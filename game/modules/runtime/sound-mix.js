// The arithmetic of the town's sound: distance, direction, hours, seasons, rooms.
// Pure functions without Web Audio, so that test-sound.mjs can check them in Node.
const {min,max,abs,sin,cos,hypot,PI,exp}=Math
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
// Small seeded generator (mulberry32), for tests and offline mixes.
export const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
// 1 inside the reference distance, then 6 dB less per doubling, silent at `far`.
export function falloff(d,ref,far){return ref/max(ref,d)*(1-smooth(far*.62,far,d))}
// Where a source is for the ears. ear={x,y,z,rx,rz}: position and unit vector to the right.
export function direction(ear,x,y,z){
 const dx=x-ear.x,dy=y-ear.y,dz=z-ear.z,d=hypot(dx,dy,dz)
 const side=d<1e-6?0:(dx*ear.rx+dz*ear.rz)/d
 // Forward is right turned by a quarter to the left: (rz,-rx).
 const front=d<1e-6?1:(dx*ear.rz-dz*ear.rx)/d
 return {d,pan:clamp(side*min(1,d/2.2)*.88,-1,1),front}
}
// Pitch factor for a source that moves with (vx,vz) and ears that move with (ex,ez).
export function doppler(ear,x,z,vx=0,vz=0){
 const dx=x-ear.x,dz=z-ear.z,d=max(.5,hypot(dx,dz)),away=((vx-(ear.vx||0))*dx+(vz-(ear.vz||0))*dz)/d
 return 343/(343+clamp(away,-90,90))
}
// Highest frequency that is left after d metres of air and, with open=0, a wall.
export const muffle=(d,open=1,front=1)=>clamp(19000/(1+d/55),1500,17000)*mix(.09,1,open*open)*(front<0?1+.28*front:1)
// Piecewise linear curve over the day, [[hour,value],...], closed over midnight.
export function hours(h,curve){
 h=(h%24+24)%24
 for(let i=0;i<curve.length;i++){
  const [a,v]=curve[i],[b,w]=curve[(i+1)%curve.length],len=((b-a)%24+24)%24||24,t=((h-a)%24+24)%24
  if(t<len)return mix(v,w,t/len)
 }
 return curve[0][1]
}
// Estimates for a town of this size, not counts.
export const roadHours=[[0,.16],[4,.1],[6,.5],[8,.95],[12,.9],[16,1],[19,.75],[22,.38]]
export const streetHours=[[0,.12],[5,.03],[7,.4],[10,.9],[13,.95],[18,1],[21,.7],[23,.3]]
export const marketHours=[[6,0],[7,.55],[9,1],[12,1],[14,.5],[15,0]]
// Two shifts, 45 minute lessons, the long break after the second one (estimate,
// the timetable of the schools here was not published).
const BREAKS=[[7.6,8,.75],[8.75,8.83,.5],[9.58,9.92,1],[10.67,10.75,.5],[11.5,11.58,.5],[12.33,12.42,.5],[13.1,13.5,.9],[14.25,14.33,.5],[15.08,15.42,1],[16.17,16.25,.5],[17,17.08,.45],[17.83,18.1,.6]]
export function schoolBreak(h){
 let v=0
 for(const [a,b,g] of BREAKS)v=max(v,g*smooth(a-.03,a+.02,h)*(1-smooth(b-.02,b+.05,h)))
 return v
}
// Season of the ear: weather zima is winter, everything else the green half of the year.
export function birds({hour,snow=0,rain=0,fog=0,wind=0}){
 const winter=snow>.35,dry=(1-.85*rain)*(1-.3*fog)*(1-.4*wind)
 const light=smooth(winter?6.9:4.2,winter?7.8:5.4,hour)*(1-smooth(winter?16.1:20,winter?16.9:21,hour))
 const dawn=winter?0:smooth(3.7,4.5,hour)*(1-smooth(6.5,9,hour)),dusk=winter?0:smooth(18.4,19.4,hour)*(1-smooth(20.8,21.5,hour))
 return {
  sparrows:light*dry*(winter?.4:.8),
  chirps:light*dry*(winter?.12:.5),
  tits:light*dry*(winter?.34:.42),
  blackbird:max(dawn,dusk,light*.24)*(winter?0:1)*(1-.5*rain),
  crows:light*(winter?.8:.18)*(1-.5*rain),
  rooks:winter?smooth(15.2,15.9,hour)*(1-smooth(16.5,17.2,hour))+.5*smooth(6.7,7.1,hour)*(1-smooth(7.6,8.3,hour)):0,
  crickets:winter?0:(hour>12?smooth(20,21.6,hour):1-smooth(3.2,4.8,hour))*(1-rain)*(1-.5*fog)*(1-.5*wind)
 }
}
// What a room does to the sound of the street and to the sounds inside it.
export const ROOMS={
 out:    {cut:18000,gain:1,  wet:.012,ir:'street'},
 passage:{cut:9000, gain:.85,wet:.3, ir:'passage'},
 garage: {cut:3200, gain:.6, wet:.42,ir:'garage'},
 hall:   {cut:1100, gain:.34,wet:.34,ir:'hall'},
 church: {cut:850,  gain:.22,wet:.46,ir:'church'},
 // A shop, a café, a flat: windows and an open door let more in than a hall does.
 shop:   {cut:1500, gain:.4, wet:.2, ir:'passage'},
 // The seat of a car: glass and rubber keep the treble out. Seen from behind, the car is no room.
 cabin:  {cut:1250, gain:.46,wet:.006,ir:'street'}
}
// What rain falls on, as it is heard from one place. Every number is a level of one surface of
// sound-weather.js. Nothing here is a filter over one and the same rain: inside a car it drums on
// the sheet above the head, under trees it patters late and soft, a downpipe gurgles at a wall.
//   rain 0..1, room and inside (how far in), seat 1 in the car, driving, speed m/s
//   green 0..1 grass and trees around, walls 0..1 houses within a few steps, roofs 0..1 within
//   a street's width, cars 0..1 a car standing close, canopy metres to a roof above or 0
export function rainMix({rain=0,room='out',inside=1,seat=0,driving=0,speed=0,green=.4,walls=0,roofs=0,cars=0,canopy=0,high=0}){
 const m={asphalt:0,leaves:0,roof:0,car:0,gutter:0,cabin:0,screen:0,window:0,inside:0};if(rain<.02)return m
 const loud=.18+.82*rain**.8,open=1-.75*high,far=1-high
 const indoors=room==='hall'||room==='church'||room==='shop'?clamp(inside):0,cover=room==='garage'?1:room==='passage'?.8:canopy>0&&canopy<9?.75:0
 // The street outside. Inside, the walls of the room (ROOMS) take most of it away as well.
 const street=loud*open*(1-.45*cover)
 m.asphalt=.34*street*(1-.62*green)
 m.leaves=.40*street*green*far
 m.roof=.22*street*roofs*far*(1+.5*cover)
 m.gutter=.16*loud*walls*far*(room==='garage'?.3:1)
 m.car=(driving&&!seat?.15:.17*cars)*loud*far*(1-cover)
 // The sheet above the head in a car, and the drops that the wind of driving throws at the glass.
 if(seat){const dry=1-cover;m.cabin=.44*loud*dry;m.screen=.2*loud*dry*(1+.9*clamp(speed/28));for(const n of ['asphalt','leaves','roof','gutter'])m[n]*=.55;m.car=0}
 // In a building: a dull even roof, soft taps at the panes near the front.
 if(indoors){
  const quiet=room==='church'?.55:room==='hall'?.8:1
  m.inside=.3*loud*quiet*indoors;m.window=(room==='church'?.05:.2)*loud*indoors*(.35+.65*walls)
  for(const n of ['car','gutter'])m[n]*=1-.8*indoors
 }
 return m
}
// The gearbox of a car in traffic. state keeps gear, revolutions and load of this car. The driver
// changes up early when he only rolls along and late when he pulls away, and between two gears
// the engine falls quiet for a moment.
const TOP={petrol:[8.4,15,22.5,30,38,47],diesel:[8,14.5,23,32,42,54],heavy:[4.5,7.5,12,17,23,30]}
export function gearbox(state,v,a,dt,{idle=800,redline=6400,curve='na'}={},heavy=false){
 v=abs(v)
 const top=heavy?TOP.heavy:curve==='diesel'?TOP.diesel:TOP.petrol,at=g=>redline*min(.99,v/top[g]*.98)
 // A fast vehicle entering audible range may be above the shift point in
 // every gear. It is already cruising, so never start it in first.
 if(state.gear==null){
  const g=top.findIndex(t=>v<t*.45)
  state.gear=g<0?top.length-1:g
 }
 if(state.rpm===undefined){state.rpm=max(idle,at(state.gear));state.load=.1;state.shift=0}
 const push=clamp(a/2.6),up=redline*(curve==='diesel'||heavy?.5:.4)*(1+.62*push),down=redline*(curve==='diesel'||heavy?.27:.21)
 state.shift-=dt
 if(state.shift<=0){
  if(state.gear<top.length-1&&at(state.gear)>up&&a>-.4){state.gear++;state.shift=heavy?.75:.42}
  else if(state.gear>0&&at(state.gear)<down){state.gear--;state.shift=.3}
 }
 const moving=v>.35,goal=max(idle,moving?at(state.gear):idle)*(moving&&state.gear===0&&v<2.5?1+.35*push:1),pull=state.shift>0?.02:!moving?.03:clamp(.16+.0045*v+a*.42)
 state.rpm+=(goal-state.rpm)*(1-exp(-dt*(state.shift>0?5:9)));state.load+=(pull-state.load)*(1-exp(-dt*(pull<state.load?14:7)))
 return state
}
// Rows for the two people beds: how many talk and which clip carries that many.
export const crowdClip=n=>n<=4?'talk_few':n<=11?'talk_some':'talk_many'
export const crowdGain=n=>n<=0?0:.58*min(2.1,Math.sqrt(n/2))
// Groups the talking people around the player in cells of nine metres, loudest first.
export function groups(people,x,z,reach=46,most=4){
 const cells=new Map()
 for(const p of people){
  const d2=(p.x-x)**2+(p.z-z)**2
  if(d2>reach*reach||!talks(p))continue
  const k=(p.school?'s':'')+Math.round(p.x/9)+','+Math.round(p.z/9)
  let c=cells.get(k);if(!c)cells.set(k,c={key:k,n:0,x:0,z:0,y:0,seated:0,school:!!p.school,market:0})
  c.n++;c.x+=p.x;c.z+=p.z;c.y+=p.y||0
  if(p.known==='seated'||p.atCafe)c.seated++
  if(p.known==='market'||p.known==='vendor')c.market++
 }
 const list=[...cells.values()]
 for(const c of list){c.x/=c.n;c.z/=c.n;c.y/=c.n;c.near=crowdGain(c.n)*falloff(hypot(c.x-x,c.z-z),3,reach)}
 return list.sort((a,b)=>b.near-a.near).slice(0,most)
}
export const talks=p=>!!(p.speaking||p.listening||p.social||p.partner||p.circle||p.atCafe||p.school||p.known==='seated'||p.known==='market'||p.known==='vendor'||p.known==='group')
// Engine speed of the player's car. The tops of the gears are those of driving.mjs.
const TOPS=[14,23,32,41,50,58,65,80]
export function revs(speed,gear){
 if(gear<0)return clamp(800+abs(speed)*420,800,4200)
 return clamp(abs(speed)/TOPS[clamp(gear||1,1,8)-1]*6300,800,6900)
}
// What the shoe meets. g holds the answers of the game, all optional.
export function floor(g){
 if(g.hall>.3)return 'carpet'
 if(g.church>.3||g.garage)return 'stone'
 if((g.snow||0)>.45&&!g.cover)return 'snow'
 if(g.wood)return 'wood'
 if(g.grass)return 'grass'
 return (g.wet||0)>.45&&!g.cover?'wet':'stone'
}
// Which spoken lines fit now. Shared with the test.
export function suits(line,{hour,weather,month},tag){
 const [a,b]=line.hour||[0,24]
 return (!tag||line.tags.includes(tag))&&(a<=b?hour>=a&&hour<b:hour>=a||hour<b)&&(!line.weather?.length||line.weather.includes(weather))&&(!line.months||line.months.includes(month))
}
