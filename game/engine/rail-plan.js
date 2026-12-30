import rail from './rail-plan.json' with {type:'json'}
import {hash} from './cook/ledger.js'
import {routeStamp} from './waterway-plan.js'

function valid({tileFacades,D,facts},owner){
 if(!tileFacades||!facts||!rail.source||facts.source!==rail.source||globalThis.bakeStart)return false
 if(new URLSearchParams(globalThis.location?.search).get('relief')==='0')return false
 const ids=facts.rest?.[owner]
 return ids?.length&&hash(JSON.stringify(ids))===rail[owner]&&routeStamp(D)===rail.roads
}
export function railStamp({chunks,mats,D}){
 let h=hash(JSON.stringify(D.railNear))
 for(const [m] of chunks)if(m.material===mats.rail){
  const g=m.geometry,p=g.attributes.position.array
  const bits=new Uint32Array(p.buffer,p.byteOffset,p.length)
  for(const n of bits)h=Math.imul(h^n,16777619)>>>0
  if(g.index)for(const n of g.index.array)h=Math.imul(h^n,16777619)>>>0
 }
 return h
}
export function coveredRail(city){
 return valid(city,'rail')&&rail.count>0&&railStamp(city)===rail.strip&&city.drawn?.('rail')?rail.count:0
}
export function coveredStation(city,worn){
 const owner='station-kit'
 if(!valid(city,owner)||hash(JSON.stringify(worn))!==rail.worn)return false
 // The same kit also produces houses, footbridges and underpasses.
 const ids=city.facts.rest[owner]
 if(!city.facts.whole?.includes(owner)||!Array.isArray(rail.rows)||rail.rows.length!==47)return false
 const rows=rail.rows.map(i=>ids[i])
 return hash(JSON.stringify(rows))===rail.check&&city.drawnRows?.(owner,rows)
}
