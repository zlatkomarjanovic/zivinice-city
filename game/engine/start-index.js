// Optional manifest coupling the classic mesh rows to their exact cooked equivalents.
// Reject it before skipping any work if a different geometry file or dump was loaded.
import placement from './street-signs.json' with {type:'json'}
import {hash,text} from './cook/ledger.js'
export function startIndex(first,gone,D,meshes,early=false){
 if(!first||first.version!==1||first.source!==gone.source||gone.version<2||
    typeof first.parts!=='string'||first.parts.length!==D.parts.length||
    first.base!==hash(text(D.parts.map(p=>p.slice(0,3))))||
    !Array.isArray(first.whole)||!first.rest||first.listHash!==hash(text(gone.list)))return null
 const fixed=[]
 for(let i=0;i<first.parts.length;i++)if(first.parts[i]==='t'){
  if(!early&&!meshes[i]?.isMesh)return null
  fixed.push(i)
 }
 const stock=new Map()
 for(const id of gone.list)stock.set(id,(stock.get(id)||0)+1)
 let count=fixed.length
 for(const ids of Object.values(first.rest)){
  if(!Array.isArray(ids))return null
  for(const id of ids){
   const n=stock.get(id)
   if(!n)return null
   stock.set(id,n-1)
   count++
  }
 }
 if(count!==gone.list.length)return null
 const except=new Map()
 const owners=new Set(first.whole.filter(k=>Object.hasOwn(first.rest,k))),omitted=new Set(),apart=new Map()
 return {
  terrain(i,key){
   return early&&first.parts[i]==='t'&&!D.parts[i][2]&&D.parts[i][0]===key&&(key==='forest'||key==='grass')
  },
  drawn(...names){
   if(!names.every(k=>owners.has(k)))return false
   for(const k of names)omitted.add(k)
   return true
  },
  // A mixed module can skip known batches only. Multiplicity matters for instance pools.
  drawnRows(name,ids){
   const all=first.rest[name]
   if(!Array.isArray(all)||!ids.length||except.has(name)||omitted.has(name))return false
   const remain=all.slice()
   for(const id of ids){
    const i=remain.indexOf(id)
    if(i<0)return false
    remain.splice(i,1)
   }
   except.set(name,remain)
   return true
  },
  // A module that keeps some of its meshes out of the scene because the tiles show them. Its other
  // meshes are still looked for, and town.js counts what is left of it apart from real differences.
  leaves(name,why){
   if(!Object.hasOwn(first.rest,name))return false
   apart.set(name,why)
   return true
  },
  take(create){
   const list=[]
   for(const [key,ids] of Object.entries(first.rest))if(!omitted.has(key))for(const id of except.get(key)??ids)list.push(id)
   const replacer=create(list)
   for(const i of fixed)if(meshes[i])replacer.put(meshes[i])
   // Who made an object of the list: {module: number without a partner}, and what stays out on purpose.
   const module=new Map();for(const [key,ids] of Object.entries(first.rest))for(const id of ids)module.set(id,key)
   // Both local scan meshes ship in city 7 only as tiles. Account for the
   // exact IDs, not the hundreds of other meshes with the same Three origin.
   if(module.has('1seqm50.1cssyow')&&module.has('m8sbvp.mkcd5t')){
    for(const id of ['1seqm50.1cssyow','m8sbvp.mkcd5t'])module.set(id,'civic-surface')
    apart.set('civic-surface','detalji BKC-a su samo u pločicama')
   }
   replacer.open=()=>{const by={};for(const [id,n] of replacer.unmatched()){const k=module.get(id)||'?';by[k]=(by[k]||0)+n}return by}
   replacer.apart=apart
   replacer.stats.indexed=fixed.length
   replacer.stats.skipped=gone.list.length-fixed.length-list.length
   return replacer
  }
 }
}
export function savedSigns(city){
 if(!city.tileFacades||!city.facts)return null
 const wish=hash(text(city.D.signWish||[]))
 // The export predates the last junction corrections. Match both the
 // exact town generation and the final ordered requests, or re-plan.
 const signs=city.facts.source===placement.source&&wish===placement.wish?placement:city.facts.signs
 if(!signs||!Array.isArray(signs.list)||signs.wish!==wish)return null
 if(signs.list.some(s=>typeof s?.kind!=='string'||![s.x,s.z,s.yaw].every(Number.isFinite)))return null
 return {list:signs.list,dropped:[],rules:null}
}
