// What is heard where and when. One function turns the state of the town into beds,
// tracks and shots of the engine. All rules of place, hour and weather are here.
//
// state (everything but ear and hour is optional and has a quiet fallback):
//   ear{x,y,z,rx,rz,vx,vz} hour month alt air
//   weather{rain,flakes,fog,snow,wet,wind,cloud} weatherId green(0..1)
//   room, inside        name out of ROOMS and how far one is in it, 0..1
//   people[] traffic[]  life.walkers and life.traffic as they are, horn {x,z}
//   {x,z,vx,vz} of the traffic
//   car{x,z,speed,gear,slip,drifting,handbrake,impact,...} driving pushed
//   walk{moving,run,grounded} floor
//   meet{x,z,car}       the car meet: middle and the drifting car
//   trains[] gates[]    of station.js, when it gives them out
//   solid(x,z)          true inside a building
//   walls roofs         0..1 houses within a few steps, and within a street's width
//   canopy              metres to a roof above the ears, 0 for none
//   friends[]           cars of the other players {id,x,z,vx,vz,model,bus}
// Lightning and its thunder come from sound-storm.js, called by sound-game.js.
import {STEPS} from './sound-engine.js'
import {SPECS} from './car-specs.js'
import {passing,passingRate,engineOf} from './engine-sound.js'
import {SURFACES} from './sound-weather.js'
import {clamp,mix,smooth,falloff,rainMix,gearbox,hours,roadHours,streetHours,marketHours,schoolBreak,birds,groups,crowdClip,crowdGain,revs,suits} from './sound-mix.js'
const {hypot,min,max,abs,sin,cos,PI,exp}=Math
export const MARKET=[117,91],SCHOOLS=[[-433,-748],[170,-60],[200,-69]],CENTRE=[62,-215]
const OWN=['rubber','paver','spray','stream','squeal','rear','scrub','slush','turbo','grind','stones','brush','crunch']
const HEAVY=/bus|truck|kamion|autobus/i
const RAIN_LAYERS=SURFACES.flatMap(n=>[0,1].map(h=>({
 n,h,id:'rain/'+n+'/'+h,bus:['cabin','screen','window','inside'].includes(n)?'own':'world'
})))
export function createScene(engine,{rng=Math.random,voices=null}={}){
 const wait={},at=(lo,hi)=>lo+(hi-lo)*rng()
 let rainActive=false,draining=false
 const cars=[],scores=new Float64Array(7)
 let clock=0,siren=null,engineRevs=0,load=0,lastSpeed=0,air2=0,crashes=null,lastLoad=0,popAt=-9,lit=-9,boost=0,gust=.5,gustGoal=.5,gustAt=0,wasDriving=null,wasInside=null,stride=0,foot=0,lastHit=0,honked=new Map(),blown=[],chat=null,steps=new Map(),lastBell=0,lastFall=null,lastPart={},hushed=0,hitAt=-9,trainHere=false,rev=null,lastHorn=null,lastGear=null,popping=0,lastDrop=0,uneven=0,runs=new Map()
 // True once per waiting time. The first turn comes after a random part of it.
 const due=(name,lo,hi)=>{
  if(wait[name]===undefined){wait[name]=clock+at(lo*.25,hi*.6);return false}
  if(clock<wait[name])return false
  wait[name]=clock+at(lo,hi);return true
 }
 const around=(e,lo,hi,y)=>{const a=rng()*2*PI,d=at(lo,hi);return {x:e.x+sin(a)*d,z:e.z+cos(a)*d,y}}
 // The gait supplies contact timing. Keep the response of each shoe distinct.
 const LOUD={stone:.95,wet:.85,wood:1.1,grass:.6,gravel:.8,snow:.7,carpet:.4}
 function step(g,x,z,y,level,run,player=false,impact=0){
  const surface={carpet:'grass',tile:'stone'}[g]||(LOUD[g]?g:'stone')
  const name=(run?'run_':'walk_')+surface
  let part=rng()*STEPS.length|0;if(part===lastPart[name])part=(part+1+(rng()*(STEPS.length-2)|0))%STEPS.length;lastPart[name]=part
  const atFoot={x,z,y,ref:player?4:1.6,far:player?20:11,bus:player?'own':'world',grace:.055}
  const weight=level*(LOUD[g]||.9)*at(.9,1.06),rate=at(.96,1.04)*(1-.14*impact)
  // Recorded sole texture over the timed contact. A sprint leaves less
  // time for the heel to roll. Don't start a late sample after lift-off.
  const clip='step_'+surface,n=player&&g!=='carpet'&&engine.files?.[clip]?.cuts?.length
  let texture=false
  if(n){
   let take=rng()*n|0
   if(take===lastPart[clip])take=(take+1)%n
   lastPart[clip]=take
   texture=engine.shot(clip,{...atFoot,part:take,level:weight*(run?.32:.53),rate:rate*(run?1.18:1),cut:run?2700:4500,grace:0})
  }
  engine.shot(name,{...atFoot,part,level:weight*(texture?(run?.9:.76):1),rate,cut:g==='carpet'?900:undefined})
  if(impact>0)engine.shot(name,{...atFoot,part:(part+3)%STEPS.length,level:weight*.52,rate:rate*1.04,delay:.04+.034*impact})
 }
 // The player's own car: engine by revolutions and load, tyres by surface and slip, air by speed,
 // metal by what the crash took. c is the car of car-physics.js; one that knows only its speed
 // and gear gets the rest estimated.
 function drive(dt,s){
  const c=s.car
  if(!c||!s.driving){
   if(!engineRevs&&!draining)return
   engine.motor.stop()
   draining=!!engine.motor.sources
   for(const n of OWN)if(engine.beds.has(n)){engine.bed(n,{level:0,tau:.12});draining=true}
   engineRevs=0;load=lastSpeed=lastHit=lastLoad=boost=popping=lastDrop=0;crashes=lastGear=null;lit=-9
   return
  }
  air2+=dt
  const spec=c.spec||SPECS.m4,own=engineOf(s.model||c.model||'',spec,c.id||0),kind=own.kind,v=abs(c.speed||0),known=c.rpm!==undefined,idle=spec.idle||800,red=spec.redline||6500
  const wet=clamp(s.weather?.wet||0),snow=clamp(s.weather?.snow||0),e=s.ear,here={x:c.x,z:c.z,y:e.y-.4,bus:'own',ref:12,far:170},seat=s.seat?1:0
  // Turning the key. A car whose driver was just sent out runs already.
  if(!engineRevs){
   engineRevs=idle*.3;crashes=c.crashes||0
   if(c.warm){lit=air2-9;engineRevs=idle}
   else{lit=air2+(kind==='hd'?1.05:.78);engine.shot(kind==='hd'?'starter2':'starter',{...here,level:.7,rate:.96+.08*rng()})}
   c.warm=false
  }
  const change=dt>0?(v-lastSpeed)/dt:0;lastSpeed=v
  const since=air2-lit,fire=since>0
  let goal=known?max(idle*.9,c.rpm):revs(v,c.gear)
  // It catches with a short rise and then settles.
  if(since<1.1)goal=max(goal,idle*(1+.75*exp(-max(0,since)*3.2)))
  if(!fire)goal=idle*.28
  // At rest it is never quite even.
  const calm=clamp(1.6-goal/idle);goal*=1+calm*(.011*sin(air2*5.3)+.008*sin(air2*13.7)+.006*sin(air2*31))
  engineRevs+=(goal-engineRevs)*(1-exp(-dt*(known?26:7)))
  const want=known?clamp(c.shifting?.04:(c.load??c.throttle??0)):clamp((s.pushed?.55:0)+change/9)
  load+=(want-load)*(1-exp(-dt*(want<load?22:12)))
  const rev=clamp(engineRevs/red)
  // Closed throttle in gear leaves a darker exhaust note on deceleration.
  const overrun=known&&c.gear&&!c.shifting&&!c.airborne?smooth(.24,.66,rev)*smooth(2,9,v)*(1-smooth(.02,.24,load)):0
  const loud=(.2+.22*rev+.065*overrun+.34*load*(.55+.45*rev))*(kind==='hd'||kind==='tdi'?.9:kind==='v8'||kind==='v10'?1.12:1)
  // Intake opens with the throttle. The upper harmonics are rolled off at the red line.
  const intake=1450-450*overrun+1750*rev+2300*load*(1-.32*rev*rev)
  // Unburnt gas after a lift: in a live engine it goes off in its own pipe, else as a sound beside it.
  popping*=exp(-dt*(c.shifting?6:1.9))
  engine.motor.play(kind,max(120,engineRevs),load,fire?loud*(seat?.95:1):0,intake,{seat,tune:own.tune,seed:own.seed,pop:want<.2&&rev>.3?clamp(popping):0})
  // Boost of a turbo is heard as air, and when the throttle shuts it leaves with a hiss.
  const b=c.boost||0,turbo=spec.curve==='turbo'||spec.curve==='diesel';boost+=(b-boost)*(1-exp(-dt*9))
  if(turbo)engine.bed('turbo',{sound:'turbo',level:.12*boost*boost*(.35+.65*load)*rev*(seat?.7:1),rate:.55+.6*boost*(.5+.5*rev),cut:2600,bus:'own',tau:.05})
  else if(engine.beds.has('turbo')){boost=0;engine.bed('turbo',{level:0,tau:.05})}
  if(lastLoad-want>.45&&air2-popAt>.45){
   popAt=air2
   if(spec.curve==='turbo'&&boost>.45)engine.shot('blowoff',{...here,level:.3*boost*(seat?.6:1),rate:.92+.16*rng()})
   if((spec.crackle||0)*clamp((rev-.42)*2.6)>rng()*.75){
    popping=(spec.crackle||0)*(.5+.5*rng())
    if(!engine.motor.live){const n=rng();engine.shot(n<.34?'crackle1':n<.67?'crackle2':'crackle3',{...here,level:(c.shifting?.22:.34)*(spec.crackle||0)*(.6+.4*rng()),rate:.9+.2*rng()})}
   }
  }
  lastLoad+=(want-lastLoad)*(1-exp(-dt*9))
  // The lever goes into the next gear: two dull knocks, softer in a car with many gears.
  if(known&&c.gear!==lastGear){if(lastGear!==null&&fire)engine.shot(rng()<.5?'clunk1':'clunk2',{...here,level:((spec.gears||5)>6?.1:.24)*(seat?1.25:.8)*(kind==='hd'?1.6:1),rate:(kind==='hd'?.8:1)*(.94+.12*rng())});lastGear=c.gear}
  // Tyres: what they roll on, by speed. In the air they fall silent.
  const lifts=c.airborne??(c.airLift>.006),loads=c.load4
  const frontOn=!lifts&&(!loads||loads[0]+loads[1]>60),rearOn=!lifts&&(!loads||loads[2]+loads[3]>60)
  const down=frontOn||rearOn?1:0,roll=min(1.25,(v/27)**1.25)*down*(1-.4*snow),loose=clamp(c.soft||0)*min(1,(v/11)**.8)*down,on=c.surface||'asphalt',hard=on==='asphalt'||on==='paver'||on===undefined
  engine.bed('rubber',{sound:'road/asphalt',level:(hard&&on!=='paver'?.52:.2)*roll*(seat?.62:.8),rate:.82+v/110,cut:min(3800,900+v*70)*(seat?.42:1),bus:'own',tau:.12})
  engine.bed('paver',{sound:'road/paver',level:on==='paver'?.62*min(1,(v/16)**1.1)*down*(seat?.75:.8):0,rate:clamp(v/10,.3,2.1),cut:min(3000,800+v*80)*(seat?.5:1),bus:'own',tau:.1})
  engine.bed('spray',{sound:'road/wet',level:.42*wet*(1-snow)*min(1,(v/20)**1.35)*down*(hard?1:.4)*(seat?.42:.85),rate:.8+v/90,cut:(2200+v*55)*(seat?.45:1),bus:'own',tau:.14})
  // Loose ground: stones against the wheel arches, or the soft brush of grass and earth.
  engine.bed('stones',{sound:'road/gravel',level:on==='gravel'?.5*max(loose,.7*min(1,v/14)*down)*(seat?.8:.9):0,rate:.62+v/45,cut:(2600+v*60)*(seat?.55:1),bus:'own',tau:.09})
  engine.bed('brush',{sound:'road/grass',level:on==='grass'?.55*max(loose,.5*min(1,v/14)*down)*(seat?.8:.9):0,rate:.7+v/45,cut:(1300+v*30)*(seat?.6:1),bus:'own',tau:.12})
  engine.bed('crunch',{sound:'road/snow',level:.5*snow*min(1,v/12)*down*(seat?.7:.85),rate:.62+v/55,cut:(1500+v*25)*(seat?.6:1),bus:'own',tau:.12})
  // The air: nothing in town, more than the engine at a hundred and fifty. It never stands still.
  uneven+=((rng()*2-1)*.9-uneven)*(1-exp(-dt*5))
  const flow=clamp((v-9)/46,0,1.15)**2
  engine.bed('stream',{sound:'pink',level:.64*flow*(1+.28*uneven)*(seat?.7:.62),cut:(480+v*26)*(seat?.62:1),low:90,bus:'own',tau:.16})
  // Rubber. Before it cries it scrubs: a rough low rubbing. Then it squeals, front and rear apart
  // when the physics tell them apart, and on wet, snow and gravel it hardly does.
  const slide=c.squeal!==undefined?clamp(c.squeal):(c.drifting||c.handbrake||abs(c.slip||0)>.24)&&v>3.5?clamp(abs(c.slip||0)*2.4+(c.handbrake?.35:0)):0
  const front=!frontOn?0:c.squealF!==undefined?clamp(c.squealF):slide,back=!rearOn?0:c.squealR!==undefined?clamp(c.squealR):slide*clamp(abs(c.slip||0)*3+(c.handbrake?.5:0)+(c.spin||0)*.6),dry=(1-.85*snow)*(1-.6*wet)*(hard?1:.08)
  const wander=.03*sin(air2*2.3)+.025*sin(air2*5.9+1)+.02*sin(air2*11.7+2)
  engine.bed('squeal',{sound:'squeal',level:.3*clamp(front-.12,0,1)**1.25*dry*(seat?.62:1),rate:.9+.05*front+.004*min(30,v)+wander,cut:3900*(seat?.6:1),bus:'own',tau:.06})
  engine.bed('rear',{sound:'squeal',level:.3*clamp(back-.12,0,1)**1.25*dry*(seat?.62:1),rate:.79+.07*back-.8*wander,cut:3500*(seat?.6:1),bus:'own',tau:.06})
  const rub=max(front,back,down*.7*clamp(c.spin||0))
  engine.bed('scrub',{sound:'road/scrub',level:.55*rub**.6*(1-.45*rub)*(hard?1:.6)*(1-.5*snow)*down*(seat?.8:1),rate:.7+.02*v+.25*(c.spin||0),cut:2300,bus:'own',tau:.06})
  engine.bed('slush',{sound:'road/wet',level:.3*rub*max(snow*.6,wet),rate:.75,cut:2100,bus:'own',tau:.1})
  engine.bed('grind',{sound:'grind',level:.8*clamp(c.scrape||0),rate:.75+v/40,cut:5200,bus:'own',tau:.03})
  // A kerb, a hole, or the ground after a jump.
  const drop=c.landing||0;if(drop>lastDrop+.8&&drop>1.2)engine.shot(drop>4?'thump2':'thump1',{...here,level:clamp(.12+drop/9,.15,.95)*(seat?1.15:.9),rate:at(.9,1.08)});lastDrop=drop
  // A crash as loud and as rich as the speed it took away.
  if(c.crashes!==undefined){
   if(c.crashes!==crashes){
    const hit=c.crash||0;crashes=c.crashes
    if(hit>.9&&(air2-hitAt>.16||hit>lastHit*1.3)){
     hitAt=air2;lastHit=hit;const one=rng()<.5,level=clamp(.16+hit/13,.18,1.15),o={...here,level,rate:.9+.2*rng()}
     if(hit<4.5)engine.shot(one?'bump1':'bump2',o);else if(hit<11)engine.shot(one?'crash1':'crash2',o);else engine.shot(one?'smash1':'smash2',o)
    }
   }
  }else{
   const hit=max(c.smash||0,(c.impact||0)/14)
   if(hit>.16&&hit>lastHit*1.25&&air2-hitAt>.25){hitAt=air2;engine.shot('crash1',{...here,level:clamp(hit*1.5,.2,1),rate:at(.8,1)})}
   lastHit=hit
  }
 }
 function tick(dt,s){
  clock+=dt
  const e=s.ear,h=s.hour,w=s.weather||{},rain=w.rain||0,snow=w.snow||0,wet=w.wet||0,wind=w.wind??.3,fog=w.fog||0
  const outside=s.room==='out'||!s.room?1:s.room==='cabin'?.4:1-(s.inside??1),high=clamp((s.alt||0)/120)
  const rainRoom=s.rainRoom||s.room||'out',covered=rainRoom==='garage'||rainRoom==='passage'
  const town=mix(.25,1,exp(-hypot(e.x-CENTRE[0],e.z-CENTRE[1])/900)),busy=hours(h,roadHours),people=s.people||[],traffic=s.traffic||[],wanted=[]
  engine.listen(e,s.solid);engine.space(s.room||'out',s.inside??1)
  // A talk with somebody: the street steps back and comes again after the last word.
  if(s.talking!==hushed){hushed=s.talking;engine.hush?.(hushed||0)}
  // The wind never stands still: a new strength every few seconds, slowly reached.
  if(clock>gustAt){gustAt=clock+at(2.5,8);gustGoal=rng()**1.6}
  gust+=(gustGoal-gust)*(1-exp(-dt*.45))
  const blow=clamp(wind*(.76+.3*gust)+high*.55),leaves=(snow>.35?.1:1)*(s.green??.4)
  const cover=covered?.35:1
  // Wind is low and near, and it is heard in the leaves. No wide hiss that comes and goes: that
  // is what surf sounds like, and there is no sea here. test-sound.mjs measures it.
  engine.bed('wind',{sound:'brown',level:(.16+.7*blow)*blow*cover*(1-.3*rain),cut:140+330*blow,tau:.9})
  engine.bed('air',{sound:'pink',level:.11*smooth(.52,1,blow)*cover+.055*high*blow,cut:490+390*blow,low:170,tau:1.1})
  engine.bed('leaves',{sound:'road/rustle',level:.075*leaves*smooth(.4,.88,blow)*(1-high)*(1-.6*rain),rate:.86+.3*blow,cut:1700,tau:.6})
  // Rain by what it falls on around the ears: rainMix in sound-mix.js. Every surface has a drizzle
  // and a downpour, mixed by how hard it rains.
  if(rain>=.02||rainActive){
   const fall=rainMix({rain,room:rainRoom,inside:s.inside??1,seat:s.seat?1:0,driving:s.driving||s.rideSpeed!==undefined?1:0,speed:abs(s.rideSpeed??s.car?.speed??0),green:s.green??.4,walls:s.walls||0,roofs:s.roofs||0,cars:s.standing||0,canopy:s.canopy||0,high}),pour=smooth(.2,.9,rain)
   rainActive=false
   for(const {id,n,h,bus} of RAIN_LAYERS){
    const level=fall[n]*Math.sqrt(h?pour:1-pour)
    if(level<.0004&&!engine.beds.has(id))continue
    engine.bed(id,{sound:id,level,cut:s.room==='cabin'&&n==='cabin'?1500:9000,rate:h?1:.97,bus,tau:.6})
    rainActive=true
   }
  }
  for(const f of s.water||[]){
   if((f.x-e.x)**2+(f.z-e.z)**2+(f.y-e.y)**2>=f.far**2)continue
   const park=f.key==='park'
   wanted.push({...f,sound:park?'basin':'spout',level:f.level*(1-.47*rain),cut:park?3950:5200})
  }
  // Roads one does not see: a low even breath, brighter on wet asphalt.
  let near=0;for(const c of traffic)if((c.x-e.x)**2+(c.z-e.z)**2<160**2&&!c.off)near+=min(1,hypot(c.vx||0,c.vz||0)/8)
  const hum=busy*town*(.55+.45*clamp(near/8))*(1-.45*snow)*(1-.4*fog)*(1-.75*high)
  engine.bed('roads',{sound:'brown',level:.34*hum,cut:300+160*wet,low:45,tau:1.6})
  engine.bed('tyres',{sound:'road/asphalt',level:.065*wet*hum*clamp(near/3),cut:1200+700*wet,low:300,tau:1.6})
  engine.bed('garage',{sound:'garage',level:s.room==='garage'?.42*(s.inside??1):0,bus:'own'})
  engine.bed('hall',{sound:'pink',level:s.room==='hall'||s.room==='church'?.07*(s.inside??1):s.room==='shop'?.035*(s.inside??1):0,cut:520,bus:'own'})
  // Birds and crickets.
  const b=birds({hour:h,snow,rain,fog,wind}),quiet=(1-high*.8)*(covered?.3:1),trees=mix(.45,1,s.green??.4)
  engine.bed('sparrows',{sound:'sparrows',level:.3*b.sparrows*trees*quiet*(.4+.6*(.5+.5*sin(clock*.071)*sin(clock*.0231+1))),tau:2})
  engine.bed('crickets',{sound:'crickets',level:.12*b.crickets*trees*quiet,tau:2})
  engine.bed('rooks',{sound:'rooks',level:.16*b.rooks*quiet,cut:4200,tau:3})
  if(outside>.3&&quiet>.3){
   for(const [name,p,lo,hi,level,far] of [['chirps',b.chirps,3,11,.8,46],['tits',b.tits,6,20,.7,50],['blackbird',b.blackbird,6,17,.9,80],['crows',b.crows,14,48,.75,150]])
    if(p>.04&&due(name,lo/p,hi/p))engine.shot(name,{...around(e,name==='crows'?35:9,name==='crows'?110:32,e.y+(name==='crows'?22:5)),level:level*trees,ref:name==='crows'?14:6,far,rate:at(.95,1.05)})
   if(due('dog',h>21||h<6?40:80,h>21||h<6?150:320))engine.shot('dogs',{...around(e,60,150,1),level:.7,ref:15,far:210,rate:at(.86,1.08),cut:3000})
  }
  // People who talk: wordless murmur where they stand, louder the more they are.
  const talk=groups(people,e.x,e.z)
  for(const g of talk){
   const level=crowdGain(g.n)*(h>=22||h<6?.7:1)*(1-.3*rain)
   wanted.push({key:'m'+g.key,sound:g.school?'school':g.market>g.n/2?'market':crowdClip(g.n),x:g.x,y:(g.y||0)+1.5,z:g.z,level,ref:2.6,far:48,rate:.97+.06*((abs(g.x*7.1+g.z*3.3)|0)%10)/10})
   if(g.seated>1&&due('cups',6/min(4,g.seated/2),20/min(4,g.seated/2)))engine.shot('cups',{x:g.x+at(-1.5,1.5),z:g.z+at(-1.5,1.5),y:(g.y||0)+.8,level:.55*at(.4,1),ref:2,far:26,rate:at(.94,1.07)})
  }
  const stalls=hours(h,marketHours)*(1-.4*rain)
  if(stalls>.02)wanted.push({key:'pijaca',sound:'market',x:MARKET[0],y:1.6,z:MARKET[1],level:.38*stalls,ref:9,far:95})
  const yard=schoolBreak(h)*(1-.8*rain)
  if(yard>.02)SCHOOLS.forEach(([x,z],i)=>wanted.push({key:'skola'+i,sound:'school',x,y:1.4,z,level:.75*yard,ref:12,far:170,rate:1+i*.03}))
  // The street as a whole, for a square full of people farther off.
  let crowd=0;for(const p of people)if((p.x-e.x)**2+(p.z-e.z)**2<60**2)crowd++
  engine.bed('street',{sound:'talk_many',level:.11*smooth(8,40,crowd)*hours(h,streetHours)*cover*(1-high),cut:2050,tau:1.5})
  // Cars near by: rubber and engine of each, by speed, gear and load, with Doppler. The nearest
  // engines run live, the rest are loops of the same engine.
  // Parked vehicles do not take a slot from a passing engine. Keep seven
  // candidates in order without sorting and allocating pairs for the fleet.
  let count=0
  for(const list of [traffic,s.friends||[]])for(const c of list){
   if(c.off||c.disabled||c.gone)continue
   const d2=(c.x-e.x)**2+(c.z-e.z)**2
   if(d2>=105*105)continue
   const score=Math.sqrt(d2)-2*hypot(c.vx||0,c.vz||0)
   if(count===7&&score>=scores[6])continue
   let i=min(count,6)
   while(i>0&&score<scores[i-1]){scores[i]=scores[i-1];cars[i]=cars[i-1];i--}
   cars[i]=c;scores[i]=score;count=min(count+1,7)
  }
  cars.length=count
  for(const c of cars){
   const v=hypot(c.vx||0,c.vz||0),id=c.id??c.key??Math.round(c.x),name=c.look?.name||c.look?.model||c.model||c.name||'',heavy=!!c.bus||HEAVY.test(name),spec=SPECS[c.look?.model||c.model]||SPECS[name],own=engineOf(c.look?.model||c.model||name,spec,typeof id==='number'?id:0,heavy)
   let box=runs.get(id);if(!box)runs.set(id,box={v});box.seen=clock
   // The strength of the pull from the car itself, or from how its speed changes.
   box.a=mix(box.a||0,clamp((v-box.v)/max(dt,.02),-6,6),.25);box.v=v
   gearbox(box,v,c.a!==undefined?mix(box.a,c.a,.5):box.a,dt,spec||{idle:heavy?600:800,redline:heavy?2500:own.kind==='tdi'?4600:6300,curve:own.kind==='tdi'?'diesel':'na'},heavy)
   const y=(c.renderY??e.y-1.6)+.5,place={x:c.x,y,z:c.z,vx:c.vx,vz:c.vz},pull=box.load
   if(v>.6)wanted.push({key:'t'+id,sound:'road/asphalt',...place,level:min(.95,(v/17)**1.45)*(1-.5*snow)*(heavy?1.3:1),ref:4,far:120,rate:.85+v/75,cut:980+v*60})
   if(v>2&&wet>.15&&snow<.4)wanted.push({key:'w'+id,sound:'road/wet',...place,level:min(1.3,(v/15)**1.4)*.8*wet*(heavy?1.5:1),ref:3.4,far:95,rate:.8+v/70,cut:1900+v*110})
   if(!c.off)wanted.push({key:'e'+id,sound:passing(own.kind),motor:{...own,rpm:box.rpm,load:box.load},...place,level:(heavy?.66:.36)*(.55+.5*pull+.25*clamp(box.rpm/(spec?.redline||(heavy?2500:6300)))),ref:3.2,far:heavy?120:80,rate:passingRate(own.kind,box.rpm),cut:heavy?1900:1500+2300*pull})
   // The driver behind somebody who blocks the road loses patience.
   if(s.horn===undefined&&!c.off&&(c.still||0)>5&&(c.cause==='player'||c.lead?.cause==='player')&&clock-(honked.get('any')||-99)>7&&clock-(honked.get(id)||-99)>14){honked.set('any',clock);honked.set(id,clock);horn(c,1)}
  }
  // The traffic itself says when somebody sounds the horn, then people and ears agree.
  // At most three in a minute and a half: a player who stands in the road is not blown at without end.
  if(s.horn&&s.horn!==lastHorn){lastHorn=s.horn;while(blown.length&&clock-blown[0]>90)blown.shift();if(blown.length<3){blown.push(clock);horn({...s.horn,id:Math.round(s.horn.x)},1)}}
  function horn(c,level){const k=rng();engine.shot(k<.4?'tone':k<.65?'tone2':k<.8?'tone3':'horn',{x:c.x,z:c.z,y:(c.renderY??e.y-1.6)+.7,vx:c.vx,vz:c.vz,level:.8*level,ref:7,far:190,rate:.93+.13*((abs(+c.id||0)*7)%10)/10})}
  // Now and then a horn, more seldom at night, from a car that is really there.
  if(near>1&&due('horn',55/max(.25,busy),190/max(.25,busy))){const list=traffic.filter(c=>!c.off&&hypot(c.x-e.x,c.z-e.z)>18&&hypot(c.x-e.x,c.z-e.z)<170);if(list.length)horn(list[rng()*list.length|0],.8)}
  // Very seldom a siren goes by some streets away. It has no car in the game, so it stays behind houses.
  if(!siren&&due('siren',480,1260)){const a=rng()*2*PI,off=at(130,240)*(rng()<.5?1:-1),v=at(15,21);siren={x:e.x-sin(a)*420+cos(a)*off,z:e.z+cos(a)*420+sin(a)*off,vx:sin(a)*v,vz:-cos(a)*v,left:840/v}}
  if(siren){siren.x+=siren.vx*dt;siren.z+=siren.vz*dt;siren.left-=dt;wanted.push({key:'siren',sound:'siren',x:siren.x,y:3,z:siren.z,vx:siren.vx,vz:siren.vz,level:.62*min(1,siren.left/6),ref:26,far:430,cut:2600});if(siren.left<=0)siren=null}
  // The car of the player. The game calls drive itself in every picture (sound.js).
  if(!s.live)drive(dt,s)
  if(wasDriving!==null&&wasDriving!==!!s.driving)engine.shot('doors',{x:e.x,z:e.z,y:e.y-.5,level:.75,ref:2,far:30,part:s.driving?2:0,rate:.82,bus:'own'})
  wasDriving=!!s.driving
  const indoors=(s.room==='hall'||s.room==='church')&&(s.inside??1)>.35
  if(wasInside!==null&&wasInside!==indoors&&!s.air)engine.shot('doors',{x:e.x,z:e.z,y:e.y-.5,level:.4,part:2,rate:.7,ref:2,far:30,bus:'own',cut:2200})
  wasInside=indoors
  // Steps: the player's by the way walked, others only close by.
  const walk=s.walk
  if(walk&&!s.driving&&!s.air&&walk.grounded!==false){
   stride+=walk.moved||0
   // The feet of the figure say when they touch the ground. In first person the way does:
   // 0.76 m a step at a walk, near two metres at a run, as people really do.
   const v=(walk.moved||0)/max(dt,1e-3),len=walk.run?clamp(.62+.24*v,1.2,1.95):clamp(.42+.21*v,.5,.86)
   if((walk.moved||0)<.0005*dt)stride=min(stride,len*.6)
   const fell=walk.fall!==undefined?lastFall!==null&&walk.fall!==lastFall&&(walk.moved||0)>.0005*dt:stride>=len
   if(walk.fall!==undefined)lastFall=walk.fall
   const landing=smooth(1.9,8,walk.landed||0)
   if(fell||landing>0){
    stride=walk.fall!==undefined||landing?0:stride%len;foot=walk.foot??foot^1
    const side=foot?.135:-.135,force=landing?.54+.32*landing:(walk.run?.56:.38)*(.62+.38*smooth(.08,1.7,v))
    step(s.floor||'stone',(walk.x??e.x)+side*e.rx,(walk.z??e.z)+side*e.rz,walk.y??e.y-1.6,force,walk.run||landing>0,true,landing)
   }
  }else{lastFall=walk?.fall??null;stride=0}
  const walkers=[];for(const p of people)if(p.distanceWalked!==undefined){const d=hypot(p.x-e.x,p.z-e.z);if(d<9)walkers.push([d,p])}
  for(const [,p] of walkers.sort((a,b)=>a[0]-b[0]).slice(0,3)){
   const way=p.distanceWalked
   const id=p.id,n=Math.floor(way/.7),old=steps.get(id);steps.set(id,n)
   if(old!==undefined&&n>old&&n-old<3)step(snow>.45&&!covered?'snow':wet>.45&&!covered?'wet':'stone',p.x,p.z,(p.y??e.y-1.7),.15)
  }
  if(steps.size>400)steps.clear()
  if(runs.size>60)for(const [k,q] of runs)if(clock-q.seen>4)runs.delete(k)
  // The car meet at Bingo: the blue Golf circles, at night the others idle and rev.
  if(s.meet){
   const m=s.meet,d=hypot(m.x-e.x,m.z-e.z),k=m.car
   if(d<230){
    if(k&&!k.disabled){const v=hypot(k.vx||0,k.vz||0);if(v>.4){
     wanted.push({key:'drift',sound:'engine/i4old/4/1',motor:{kind:'i4old',tune:1.03,seed:5,rpm:4300+900*sin(clock*1.7)+500*sin(clock*4.1),load:.62+.38*sin(clock*2.9)},x:k.x,y:(m.y??e.y)-1,z:k.z,vx:k.vx,vz:k.vz,level:.95,ref:6,far:230,rate:1.12+.2*sin(clock*1.7)+.1*sin(clock*4.1),cut:4600})
     wanted.push({key:'skid',sound:'squeal',x:k.x,y:(m.y??e.y)-1.4,z:k.z,vx:k.vx,vz:k.vz,level:.5*(1-.7*max(snow,wet))*(.75+.25*sin(clock*2.3)),ref:5,far:170,cut:4600})}}
    const night=h>=20||h<1.5?1:0
    if(night){
     wanted.push({key:'meet',sound:'engine/i6/0/0',x:m.x,y:e.y-1,z:m.z,level:.32,ref:6,far:150,cut:1400})
     wanted.push({key:'meetTalk',sound:'talk_some',x:m.x+3,y:e.y,z:m.z+2,level:.75*(1-.6*rain),ref:5,far:75})
     if(due('rev',5,19))rev={t:0,x:m.x+at(-6,6),z:m.z+at(-6,6),peak:at(1.5,2.9)}
    }
   }
  }
  if(rev){rev.t+=dt;const q=rev.t/1.5;if(q>=1)rev=null;else wanted.push({key:'rev',sound:'engine/i6t/3/1',motor:{kind:'i6t',tune:1,seed:9,rpm:850+1900*rev.peak*sin(PI*q)**1.4,load:q<.45?.95:.02},x:rev.x,y:e.y-1,z:rev.z,level:.6*sin(PI*min(1,q*1.15))**.6||0,ref:6,far:200,rate:.4+.62*rev.peak*sin(PI*q)**1.4,cut:4800})}
  // Trains and the bell of the crossings, when the station tells where they are.
  let nearest=null
  for(const t of s.trains||[])for(const a of t.cars||[])if(a.active){const d=hypot(a.x-e.x,a.z-e.z);if(!nearest||d<nearest[0])nearest=[d,a]}
  if(nearest){const a=nearest[1];wanted.push({key:'train',sound:'train',x:a.x,y:(a.y??e.y)+1,z:a.z,level:.95,ref:11,far:380,rate:.95});if(!trainHere&&nearest[0]<330){trainHere=true;engine.shot('trainhorn',{x:a.x,z:a.z,y:4,level:.9,ref:22,far:600})}}else trainHere=false
  if(clock-lastBell>.52)for(const g of s.gates||[])if(g.warning&&hypot(g.x-e.x,g.z-e.z)<160){lastBell=clock;engine.shot('bell',{x:g.x,z:g.z,y:e.y+1.5,level:.42,ref:6,far:160})}
  engine.follow(wanted)
  // Spoken Bosnian lines, as soon as their files exist. One talk at a time.
  if(voices?.ready&&!s.driving&&!s.air&&!s.talking&&due('line',7,20))voices.chatter(s,rng)
  return wanted
 }
 return {tick,drive,due,get siren(){return siren},callSiren(){wait.siren=clock},
  // Thunder of a bolt of sound-storm.js. 'cook': its samples are made while its sound is on the way.
  bolt(b,what,s){
   const e=s?.ear;if(!e)return null
   const name=b.name??='thunder/'+Math.round(max(200,b.d)/50)*50+'/'+(b.ground?1:0)+'/'+b.seed+'/'+Math.round(b.power*10)/10
   if(what==='cook'){engine.sound(name);return name}
   const q=hypot(b.x-e.x,b.z-e.z)||1
   return engine.shot(name,{x:e.x+(b.x-e.x)/q*170,z:e.z+(b.z-e.z)/q*170,y:e.y+60,level:1.15,ref:400,far:4000})
  },get clock(){return clock}}
}
