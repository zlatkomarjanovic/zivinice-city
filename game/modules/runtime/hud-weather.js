// The page "Okolina" of the menu: hour, part of the day, season, weather and every number of the
// air. The page in index.html has the clock, four weathers, four seasons and the sliders for
// clouds and wet ground with handlers of their own in app.js and ui.js. They stay. This file
// adds what was missing and puts all of it in one order:
//   hour, parts of the day, does the clock run / season / weather / sliders / back to the shared world
//
//   const page=weatherPage(document,window,()=>world)   world.city.weather is weather.js
//   page.paint()                                        shows what is in force
import {clock} from './world-clock.js'
// Minutes of the clock. Dawn and dusk move with the season.
export const HOURS=[['zora','Zora',c=>c.dawn+12],['jutro','Jutro',()=>9*60],['podne','Podne',()=>12*60+45],['popodne','Popodne',()=>16*60],['suton','Zalazak',c=>c.dusk-14],['noc','Noć',()=>22*60],['ponoc','Ponoć',()=>0]]
export const SLIDERS=[
 ['cloud','clouds','Oblaci',''],
 ['rain','rainFall','Kiša','Kiša sama kvasi tlo i navlači oblake.'],
 ['flakes','snowFall','Snijeg koji pada',''],
 ['snow','snowLies','Snijeg na tlu',''],
 ['fog','fogDense','Magla',''],
 ['wind','windForce','Vjetar','Nosi oblake, krošnje, kišu i pahulje.'],
 ['wet','rain','Mokre površine','']
]
export function weatherPage(doc,win,getWorld){
 const $=id=>doc.getElementById(id),make=(tag,name,text)=>{const e=doc.createElement(tag);if(name)e.className=name;if(text)e.textContent=text;return e}
 const weather=()=>getWorld()?.city?.weather,slider=$('daytime'),box=slider?.closest('fieldset')
 if(!box)return {paint(){}}
 const rowOf=e=>e.closest('.row')
 const button=(text,f)=>{const b=make('button','',text);b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{f();paint()};return b}
 // ---- the hour. The slider of the page knows how to set it (app.js) --------------------
 const go=minutes=>{slider.value=String(((Math.round(minutes)%1440)+1440)%1440);slider.dispatchEvent(new win.Event('input',{bubbles:true}))}
 // app.js lets the day go on from every hour that is set. A clock that stands goes on standing.
 let still=false
 const hold=()=>clock.set({hours:+slider.value/60})
 slider.addEventListener('input',()=>win.setTimeout(()=>{if(still)hold();paint()}))
 const quick=$('weather'),times=[]
 for(const id of ['sunset','night'])$(id).hidden=true
 for(const [id,label,at] of HOURS){const b=button(label,()=>go(at(clock.now())));b.id='time-'+id;b.minutes=()=>at(clock.now());times.push(b);quick.append(b)}
 rowOf(quick).querySelector('b').textContent='Dio dana'
 const run=make('div','row'),runs=button('Sat stoji',()=>{still=!still;still?hold():clock.jump(+slider.value/60)});runs.id='clockStill';runs.classList.add('toggle')
 {const words=make('div');words.append(make('b','','Zaustavi sat'),make('small','','Jedan dan u gradu traje dvadeset minuta.'));run.append(words,runs)}
 rowOf(quick).after(run)
 // ---- season directly below the hour, then the weather -----------------------------------
 const season=rowOf(box.querySelector('[data-season]')),kinds=rowOf($('weatherSunny'));run.after(season);season.after(kinds)
 const more=make('div','row'),pick=make('div','pick');pick.setAttribute('role','group');pick.setAttribute('aria-label','Još vremena')
 {const words=make('div');words.append(make('b','','Između'));more.append(words,pick)}
 kinds.after(more)
 const moods=[['oblacno','Oblačno'],['rosulja','Slaba kiša'],['oluja','Oluja'],['vedrasnijeg','Vedro, snijeg']].map(([id,label])=>{const b=button(label,()=>weather()?.mood(id));b.id='mood-'+id;b.dataset.mood=id;pick.append(b);return b})
 const auto=rowOf($('weatherAuto'));more.after(auto)
 // ---- every number of the air ----------------------------------------------------------
 let last=auto
 const lines=SLIDERS.map(([key,id,label,hint])=>{
  let r=$(id),row
  if(r)row=rowOf(r)
  else{
   row=make('label','row');const words=make('span');words.append(make('b','',label));r=make('input');Object.assign(r,{type:'range',min:0,max:100,step:1,id});row.append(words,r)
   r.addEventListener('input',()=>{weather()?.hold(key,r.valueAsNumber/100);paint()})
  }
  if(hint&&!row.querySelector('small'))row.firstElementChild.append(make('small','',hint))
  const o=make('output');o.setAttribute('for',id);row.append(o);last.after(row);last=row
  r.addEventListener('input',()=>{o.textContent=r.value+'%'})
  return {key,r,o}
 })
 const pools=rowOf($('water'));if(pools)last.after(pools)
 const shared=rowOf($('worldTime'));box.append(shared)
 let heard=null
 function paint(){
  const w=weather();if(w&&heard!==w){heard=w;w.listen(paint)}
  const now=+slider.value,c=clock.now(),night=now<c.dawn-45||now>=c.dusk+45
  for(const b of times){const d=Math.abs(b.minutes()-now),near=Math.min(d,1440-d);b.setAttribute('aria-pressed',String(near<=8||b.id==='time-noc'&&night&&near<100))}
  // The shared time lets go of everything.
  if(clock.shared)still=false
  runs.setAttribute('aria-pressed',String(still));runs.textContent=still?'Sat stoji':'Sat teče'
  if(!w)return
  for(const b of moods)b.setAttribute('aria-pressed',String(w.shown===b.dataset.mood))
  // A mood stands on one of the four states, but only one button is lit.
  if(w.moods.some(m=>m.id===w.shown))for(const id of ['weatherSunny','weatherRain','weatherFog','weatherWinter'])$(id).setAttribute('aria-pressed','false')
  for(const {key,r,o} of lines){const v=Math.round(w.goal(key)*100);if(doc.activeElement!==r||+r.value!==v)r.value=String(v);o.textContent=v+'%'}
 }
 return {paint}
}
