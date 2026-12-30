// What is new in the town, for the people who talk about it: who came in, and the season.
//   const town=townNews(); town.newcomer() -> {name,at} or null
import {worldEvents} from './world-events.js'
import {clock} from './world-clock.js'
export function townNews({events=worldEvents(),now=()=>events.now?events.now()/1000:Date.now()/1000}={}){
 let joined=null
 const off=events.on('joined',data=>{if(data?.name)joined={name:String(data.name).replace(/[<>{}\[\]|]/g,'').slice(0,18),at:now()}})
 return {
  newcomer(){return joined&&now()-joined.at<600?joined:null},
  season:when=>{let s='';try{s=clock.now().season}catch{}return when==='winter'?'winter':s==='winter'&&when==='warm'?'autumn':s||'summer'},
  stop(){off?.()}}
}
