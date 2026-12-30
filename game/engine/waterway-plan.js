import manifest from './waterway-plan.json' with {type:'json'}
import {hash} from './cook/ledger.js'

// The export owns static deck faces and riverbanks. A changed road layout,
// old terrain or different export uses the procedural path.
export function routeStamp(D){
 return hash(JSON.stringify(D.roads))
}
function owns(city,name){
 const {tileFacades,facts,D}=city
 if(!tileFacades||!facts||!manifest.source||facts.source!==manifest.source||globalThis.bakeStart)return false
 if(new URLSearchParams(globalThis.location?.search).get('relief')==='0')return false
 const ids=facts.rest?.[name]
 return ids?.length&&hash(JSON.stringify(ids))===manifest[name]&&routeStamp(D)===manifest.roads
}
export function coveredDecks(city){
 return owns(city,'bridges')&&city.facts.whole?.includes('bridges')&&city.drawn?.('bridges')
}
export function coveredBanks(city,paths){
 if(!owns(city,'rivers')||!city.drawnRows)return null
 let count=0
 for(const {points} of paths)count+=2*(points.length-1+Math.ceil((points.length-1)/54))
 let packed
 try{packed=atob(manifest.samples)}catch{return null}
 if(packed.length*2!==count||hash(packed)!==manifest.check)return null
 const flags=new Uint8Array(count)
 for(let i=0;i<packed.length;i++){
  const pair=packed.charCodeAt(i)
  flags[i*2]=pair&15;flags[i*2+1]=pair>>4
 }
 return city.drawnRows('rivers',city.facts.rest.rivers)?flags:null
}
