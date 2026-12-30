// The weather of the town: Sunčano, Kiša, Magla, Zima.
//
//   const weather=createWeather(city,{energy,sky,renderer,query,storage})
//   weather.list            [{id,label}], in the order of the buttons
//   weather.current         id of the state in force ('suncano','kisa','magla','zima')
//   weather.mode            'auto' (follows the calendar) or 'manual'
//   weather.set(id)         the player's choice. It stays (localStorage) until auto()
//   weather.set(id,{instant:true,keep:false})   for photographs and tests
//   weather.auto()          the weather of the shared clock (world-clock.js), the same for
//                           everybody. Without a clock the season of the calendar date
//   weather.values          live numbers, blended every frame, all 0 to 1:
//                           rain and flakes fall now, fog, wind and cloud are the air,
//                           snow and wet lie on open ground (they come and go slower)
//   weather.onchange=fn     called with the weather after set(), auto() and hold()
//   weather.listen(fn)      the same for any number of listeners, returns a function
//                           that takes the listener away again
//   weather.hold(key,v)     any of the numbers by hand (the sliders of the menu), null lets go.
//                           What hangs on it follows: rain wets the ground and needs clouds
//   weather.moods           more weathers for the menu, made of a state and held numbers
//   weather.mood(id)        one of them. weather.shown is the id of what is on the buttons
//   weather.goal(key)      the number a value is heading for
//   weather.tick(dt,view)   every frame, view {x,z,alt,cam,inside,time}
//   weather.draw()          after the picture: falling rain and snow on top of it
//
// With a clock and without a choice of the player the weather of the shared world holds
// (overhaul, 25 December 2026). Without a clock the day is sunny.
// THE RULE OF THE SEASON. With the switch on automatic the month decides:
// December to February Zima, March and April Kiša, May to September Sunčano,
// October and November Magla. The hour never changes the weather and the weather
// never changes the hour. Photographs (?photo=1) are Sunčano unless ?weather= says
// otherwise: ?weather=kisa, magla, zima, suncano or auto. The address wins over the
// stored choice and is not stored.
//
// Nothing here compiles a shader: all four states are numbers in shared uniforms.
// scene.userData.weather carries them to modules that do not know this file:
//   {values, uniform:{value:Vector4(rain,fog,snow,wet)}, wind:{value}, haze}
import {createShelter} from './weather-shelter.js'
import {createFall} from './weather-fall.js'
import {yearly} from './sky-year.js'
import {LAYER} from './far-air.js'
import {createHills} from './far-land.js'

const STATES={
 suncano:{label:'Sunčano',rain:0,flakes:0,fog:0,   snow:0,wet:0,  wind:.38,cloud:.12},
 kisa:   {label:'Kiša',   rain:1,flakes:0,fog:.2,  snow:0,wet:.86,wind:.62,cloud:.94},
 magla:  {label:'Magla',  rain:0,flakes:0,fog:.53, snow:0,wet:.12,wind:.08,cloud:.84},
 zima:   {label:'Zima',   rain:0,flakes:1,fog:.20, snow:1,wet:0,  wind:.22,cloud:.88}
}
// Between the four states. They hold numbers, so the next choice lets go of them.
const MOODS={
 oblacno: {label:'Oblačno',    of:'suncano',cloud:.92,wind:.42},
 rosulja: {label:'Slaba kiša', of:'kisa',rain:.3,wet:.5,cloud:.86,fog:.1,wind:.3},
 oluja:   {label:'Oluja',      of:'kisa',rain:1,wet:1,cloud:1,fog:.26,wind:1},
 vedrasnijeg:{label:'Vedro, snijeg',of:'zima',flakes:0,cloud:.2,fog:.03,wind:.2}
}
const KEYS=['rain','flakes','fog','snow','wet','wind','cloud']
// Seconds after which two thirds of a change have happened, coming and going. The
// air turns in about four seconds. Asphalt darkens and dries slower than that.
const PACE={rain:[1.2,.8],flakes:[1.2,.9],fog:[1.5,1.3],wind:[1.2,1.2],cloud:[1.3,1.3],snow:[2.2,2.4],wet:[4.5,8]}
const STORE='zivinice-weather-2'
export const seasonal=(date=new Date())=>['zima','zima','kisa','kisa','suncano','suncano','suncano','suncano','suncano','magla','magla','zima'][date.getMonth()]
// Extinction of the air per metre on the ground, for scene.fog (squared in the shader, so the
// near street stays clear): half of the light is gone at 185 m in Magla, at 98 m with the
// slider at its end and at about 490 m in rain and snowfall. The layer is shallow, see far-air.js.
export const hazeOf=fog=>1e-6+.0085*fog

export function createWeather(city,{energy={},sky=null,renderer=null,query=new URLSearchParams(),clock=null,still=false,storage=globalThis.localStorage,date=()=>new Date()}={}){
 const {T,scene}=city
 const asked=(query.get('weather')||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 let stored=null
 try{stored=storage?.getItem(STORE)}catch{}
 const known=id=>Object.hasOwn(STATES,id||'')
 let mode='manual',current='suncano'
 if(known(asked)){current=asked;mode='manual'}
 else if(asked==='auto'){current=seasonal(date());mode='auto'}
 else if(query.get('photo')==='1')current='suncano'
 else if(stored==='auto'){current=seasonal(date());mode='auto'}
 else if(known(stored))current=stored
 // Nobody asked for rain: a town opened for the first time lies in clear air.
 // On automatic the clock says what falls and what lies, as numbers and not as a state.
 let live=null
 const listen_=()=>{if(clock){live=mode==='auto'?clock.now():null;if(live)current=live.weather.id}}
 if(clock){if(mode==='manual')clock.set({weather:current});listen_()}
 let together=false
 const held=Object.fromEntries(KEYS.map(k=>[k,null])),listeners=new Set()
 let mood=null
 const letGo=()=>{for(const k of KEYS)held[k]=null;mood=null}
 const base=k=>live?live.weather[k]:STATES[current][k]
 function goal(k){
  // Fog switched off in the settings is off for every weather and every hour.
  if(k==='fog'&&scene.userData.airOff?.())return 0
  if(held[k]!==null)return held[k]
  const v=base(k)
  if(held.rain===null&&held.flakes===null)return v
  const rain=held.rain??base('rain'),flakes=held.flakes??base('flakes'),falls=Math.max(rain,flakes)
  if(k==='wet'&&held.rain!==null)return rain>.01?.3+.56*rain:base('rain')>.01?0:v
  if(k==='snow'&&flakes>.01)return Math.max(v,.35+.65*flakes)
  if(k==='cloud'&&falls>.01)return Math.max(v,.62+.32*falls)
  return v
 }
 const falling={}
 const values=Object.fromEntries(KEYS.map(k=>[k,goal(k)]))
 const uniform=energy.weather||{value:new T.Vector4()},wind={value:values.wind}
 const shared=scene.userData.weather={values,uniform,wind,haze:1e-6,ground:1e-6,inside:0,mist:.2}
 const year=scene.userData.year=yearly
 let shelter=null,fall=null,hills=createHills(scene)
 try{if(renderer&&energy.shelter)shelter=createShelter(city,{renderer,energy})}catch(e){console.error('[weather] shelter',e)}
 try{if(renderer)fall=createFall(city,{renderer,energy,shelter,sky})}catch(e){console.error('[weather] fall',e)}

 function publish(){
  uniform.value.set(values.rain,values.fog,values.snow,values.wet)
  wind.value=values.wind
  if(energy.wet)energy.wet.value=values.wet
  if(sky?.material.uniforms.cover)sky.material.uniforms.cover.value=values.cloud
 }
 const weather={
  list:Object.entries(STATES).map(([id,s])=>({id,label:s.label})),
  values,goal,onchange:null,shelter,fall,
  moods:Object.entries(MOODS).map(([id,m])=>({id,label:m.label})),
  get current(){return current},get mode(){return mode},get held(){return {...held}},get shown(){return mood||current},
  get label(){return mood?MOODS[mood].label:live?live.weather.label:STATES[current].label},
  // Is any number held by hand?
  get byHand(){return !mood&&KEYS.some(k=>held[k]!==null)},
  set(id,{instant=false,keep=true}={}){
   if(!known(id)||together)return false
   current=id;mode='manual';letGo()
   if(clock){clock.set({weather:id});live=null}
   if(keep)try{storage?.setItem(STORE,id)}catch{}
   if(instant)weather.settle()
   changed();return true
  },
  auto({instant=false}={}){
   if(together)return
   mode='auto';letGo()
   if(clock){clock.set({weather:null});listen_()}else current=seasonal(date())
   try{storage?.setItem(STORE,'auto')}catch{}
   if(instant)weather.settle()
   changed()
  },
  // A state with some numbers of its own. The air turns to it as slowly as to a state.
  mood(id,{instant=false,keep=true}={}){
   const m=MOODS[id];if(!Object.hasOwn(MOODS,id||'')||!weather.set(m.of,{keep}))return false
   for(const k of KEYS)if(k in m)held[k]=m[k]
   mood=id;if(instant)weather.settle();changed();return true
  },
  // Online everybody stands under the same sky: nothing by hand while this is on.
  world(on){
   if(together===!!on)return
   together=!!on
   if(together&&clock){mode='auto';letGo();clock.free();listen_();changed()}
  },
  get together(){return together},
  hold(key,v){
   if(!(key in held)||together)return
   held[key]=v===null?null:Math.min(1,Math.max(0,+v||0));mood=null
   // A slider answers at once.
   if(v!==null)values[key]=held[key]
   publish();changed()
  },
  listen(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
  settle(){for(const k of KEYS)values[k]=goal(k);publish()},
  tick(dt,view={}){
   const now=clock?.now()
   if(now){
    const was=current;live=mode==='auto'?now:null
    if(live&&(current=live.weather.id)!==was)changed()
    shared.mist=now.weather.mist*(1-.7*Math.min(1,(view.alt||0)/160))
    year(now.leaf,mode==='manual'?values:null)
   }else year(null,values)
   for(const k of KEYS){
    const to=goal(k),d=to-values[k]
    if(!d)continue
    values[k]=Math.abs(d)<.0015?to:values[k]+d*(1-Math.exp(-dt/PACE[k][d>0?0:1]))
   }
   // Halls and the church have their own air. This is the fog at the height of the eye: from
   // above one looks down into the layer.
   shared.inside=view.inside||0
   shared.ground=hazeOf(values.fog)*(1-.96*shared.inside)
   shared.haze=shared.ground*Math.exp(-Math.min(1500,Math.max(0,view.alt||0))/LAYER)
   try{hills?.tick(values,view.time||0)}catch(e){console.error('[weather] hills',e);hills=null}
   publish()
   const lies=Math.max(values.rain,values.flakes,values.snow,values.wet)
   try{if(lies>.002)shelter?.tick(view)}catch(e){console.error('[weather] shelter',e);shelter=null}
   // Rain and snow need a cloud above them.
   const under=held.rain===null&&held.flakes===null?Math.min(1,Math.max(0,(values.cloud-.55)/.2)):1
   Object.assign(falling,values);falling.rain*=under;falling.flakes*=current==='zima'||live?under:1
   try{fall?.tick(dt,view,falling)}catch(e){console.error('[weather] fall',e);fall=null}
  },
  draw(view){try{fall?.draw(view)}catch(e){console.error('[weather] fall',e);fall=null}}
 }
 function changed(){
  try{weather.onchange?.(weather)}catch(e){console.error('[weather]',e)}
  for(const fn of listeners)try{fn(weather)}catch(e){console.error('[weather]',e)}
 }
 publish()
 return weather
}
