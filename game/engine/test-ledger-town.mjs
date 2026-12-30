// The book of the cook (bake.mjs, bakePart) with the real modules of the town, in Node: no
// browser, stand-ins for the kit, canvas and materials (geo-state.mjs).
//
//   node heavy.mjs node engine/test-ledger-town.mjs --save=.venv/ledger-a.json
//        what every module changes in D when it draws everything, written like calls.json
//   node heavy.mjs node engine/test-ledger-town.mjs --drawn=windows,south,corridor --against=.venv/ledger-a.json
//        the same town as the streamed game builds it: these modules are told that the tiles
//        show them. Every row of D, every floor and every returned place has to be the same.
//   --drawn=all   every module that asks city.drawn
//
// This is the check of PLAN-START.md, section 3, before there is a new cook. It covers the calls
// from bridges to parkCafe and urban. bake.mjs --ledger does the same in the whole game.
import {readFileSync,writeFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import * as ledger from './cook/ledger.js'
const flag=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)
process.chdir(new URL('..',import.meta.url).pathname.replace(/^\/(\w:)/,'$1').replaceAll('%20',' '))
// The two pieces are taken out of bake.mjs, so this test runs what the cook runs.
const bake=readFileSync('engine/cook/bake.mjs','utf8'),cut=(a,b)=>{const i=bake.indexOf(a),j=bake.indexOf(b,i);if(i<0||j<0)throw Error('bake.mjs no longer has '+a);return bake.slice(i,j)}
const calls=new Function(cut('const calls={','let wrapped=0')+';return calls')()
globalThis.bakeLedger=ledger
new Function(cut(' // What every module call does to the plain data.',' // The check: the tiles are on'))()
// The replay ends at the line of motorPool, which has to stay as it is.
delete calls.motorPool
globalThis.startApp=text=>{for(const [name,call] of Object.entries(calls))if(text.split(call).length===2)text=text.replace(call,()=>`bakePart('${name}',()=>${call})`);return text}
const drawn=flag('drawn'),asked=new Map()
if(drawn){const set=new Set(drawn.split(','));globalThis.startCity={tileFacades:true,facts:null,drawn:o=>{const yes=drawn==='all'||set.has(o);asked.set(o,yes);return yes}}}
registerHooks({load(url,context,next){
 const r=next(url,context);if(!/\/geo-state\.mjs$/.test(url))return r
 let s=String(r.source)
 const put=(a,b)=>{if(!s.includes(a))throw Error('geo-state.mjs no longer has '+a);s=s.replace(a,()=>b)}
 if(s.includes("section('const span=bridges('"))put("section('const span=bridges('","section('const span='")
 put("readFileSync(join(SOURCE,'app.js'),'utf8')","globalThis.startApp(readFileSync(join(SOURCE,'app.js'),'utf8'))")
 put("historicHotel:false}","historicHotel:false,...(globalThis.startCity||{})}")
 put("wrap('urban',urban,'urban.js')(world.terrainCity||city,s.network,world.walks,blocked,s.housingData)","bakePart('urban',()=>wrap('urban',urban,'urban.js')(world.terrainCity||city,s.network,world.walks,blocked,s.housingData))")
 // app.js hands the town over at useCarKit(kit).
 put("const want=['span'","globalThis.bakeTown=city;const want=['span'")
 return {...r,source:s}
}})
const {full}=await import('../geo-state.mjs')
let seed=0x5eed;Math.random=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const began=performance.now(),s=await full({})
globalThis.bakeLocals={D:s.D,terrainCity:s.terrainCity,ground:s.ground,lamps:s.lamps}
const reference=flag('against')&&JSON.parse(readFileSync(flag('against'),'utf8'))
bakeAsk(reference?.floors.points)
let meshes=0,vertices=0;s.scene.traverse(o=>{if(o.isMesh){meshes++;vertices+=o.geometry?.attributes?.position?.count||0}})
const doc={version:1,source:'node',calls:bakeCalls,facts:bakeFacts,floors:bakeFloors},said=JSON.stringify(doc)
console.log(`${bakeCalls.length} calls, ${bakeCalls.reduce((n,c)=>n+c.ms,0)} ms, town ${((performance.now()-began)/1e3).toFixed(1)} s, ${meshes} meshes with ${(vertices/1e6).toFixed(2)} M vertices, the book has ${(said.length/1e6).toFixed(1)} MB`)
if(s.complaints.length)console.log('complaints of the replay: '+s.complaints.length+'\n  '+s.complaints.slice(0,6).join('\n  '))
if(flag('save')){writeFileSync(flag('save'),said);for(const c of bakeCalls.slice().sort((a,b)=>b.ms-a.ms).slice(0,12))console.log('  '+c.name.padEnd(16),String(c.ms).padStart(6)+' ms',Object.entries(c.D).map(([k,v])=>k+(v.rows?` +${v.rows.add.length} -${v.rows.drop.length} =${v.rows.put.length}${v.rows.full?' full':''}`:'')).join(', ').slice(0,200))}
if(reference){
 for(const [o,yes] of asked)console.log('  '+(yes?'left out: ':'drawn: ')+o)
 const {bad}=ledger.compare(reference,doc)
 for(const t of bad.slice(0,40))console.log('  DIFFERENT '+t)
 console.log(bad.length?bad.length+' differences':'the same data, '+bakeCalls.length+' calls and '+bakeFloors.points.length+' places')
 process.exit(bad.length?1:0)
}
process.exit(0)
