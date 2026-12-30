import {inTurns} from './engine/in-turns.js'
import {firSteps} from './fir.js'
import {shafts} from './church-light.js'
import {christmasTrim} from './christmas.js'
import {seatPeopleSteps} from './congregation.js'
// Optional seasonal dressing. All dimensions are in the local nave frame.
export function mass(options){return inTurns(null,massSteps(options))}
export function* massSteps({T,inside,block,beam,ball,rod,pews,F,assets,christmas,parishSun,parishSunFlux,outside}){
 const layer=name=>{const g=new T.Group();g.name=name;inside.add(g);return g}
 const people=layer('Vjernici'),season=layer('Božić'),light=layer('Dnevna svjetlost')
 const update=yield* seatPeopleSteps({T,group:people,figures:assets.figures,F,pews})
 yield
 const finish=yield* firSteps({T,season,block,beam,ball,rod,tree:assets.tree,F})
 yield
 season.visible=christmas
 if(christmas)christmasTrim({T,season,outside,block,beam,ball,rod,F})
 const air=shafts({T,layer:light,assets})
 Object.assign(air,{parishSun,parishSunFlux})
 function tick(u,v,now,alt,night){
  update(u,v,now)
  light.visible=Math.abs(u)<10&&Math.abs(v)<9.42&&alt<14&&parishSunFlux.value>.004
  if(light.visible)air.shaftTime.value=now*.001
 }
 return {tick,finish}
}
