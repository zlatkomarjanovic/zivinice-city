// The proof after a cook: does the streamed game find every object that the tiles replace?
//   node engine/test-replace-tiles.mjs [--max=0] [--fresh] [--port=8771]
// Works on the open copy of the game (look-host.mjs) in the tiles mode, with town.report().replaced.
// Walks over all places first, because some modules add their objects when somebody comes near.
// What is missing is printed by module, with name and place: such an object was changed after
// the cook, so the old form is drawn from the tiles and the new one on top of it. Right after a
// cook of the same source the number has to be 0. The second list is the other half of the same
// fault: static objects that stand in the scene and that no tile knows (engine/cook/live-list.mjs
// --mode=tiles gives them with triangles and draw calls).
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {owners,ask}=await import('./cook/owners.mjs')
const flag=(n,d='')=>{const a=process.argv.find(v=>v.startsWith('--'+n+'='));return a?a.slice(n.length+3):process.argv.includes('--'+n)?'1':d}
// What the game does not build at all while the tiles are shown: it cannot be found and stands
// nowhere twice. Checked in the page as well: nothing with such a name may be drawn.
const LEFT=[['street-building.js',/^cell:/,'nivoi zgrada se ne prave uz tilove (street-building-build.js, city.tileFacades)']]
const options={mode:'tiles',port:+flag('port','8771'),fresh:!!flag('fresh')}
const state=await ask(`(async()=>{
 const {scene,test}=zv,town=zv.city?.town;if(!town)return {error:'the streamed town did not start'}
 const was=test.pose?.(),wait=ms=>new Promise(r=>setTimeout(r,ms)),first={...town.report().replaced}
 const spots=${JSON.stringify([[-128,-708],[114,-367],[396,-563],[-346,-775],[134,-288],[-592,-1045],[122,-17],[-458,744],[24,-361],[69,-516],[-122,-688],[-717,-1272],[4,288],[296,-340],[-150,-830],[595,524],[472,-20],[-46,-463],[-113,-192],[80,-460]])}
 for(const [x,z] of spots){test.place({x,z,yaw:0,pitch:0});await wait(700);town.replace(scene)}
 if(was)test.place(was)
 const left=${JSON.stringify(LEFT.map(q=>q[1].source))}.map(s=>{const re=new RegExp(s);let n=0;scene.traverseVisible(o=>{if(o.isMesh&&re.test(o.name)&&!o.userData.cooked)n++});return n})
 return {first,now:{...town.report().replaced},missing:town.replacer.unmatched(),left}
})()`,options)
if(state.error)throw Error(state.error)
const {byId}=owners(),by=new Map(),out=LEFT.map(()=>0);let lost=0
for(const [id,n] of state.missing){
 const q=byId.get(id)||{module:'?',called:id}
 const k=LEFT.findIndex(([m,re],i)=>q.module===m&&re.test(q.called.split('|')[1]||'')&&!state.left[i]);if(k>=0){out[k]+=n;continue}
 lost+=n
 const [kind,names,,vertices,,place]=q.called.split('|');if(!by.has(q.module))by.set(q.module,[])
 by.get(q.module).push({n,name:(names||'bez imena').replaceAll('<',' < '),kind,vertices:+vertices||0,place:place?place.split(',').map(v=>Math.round(v/10)):null})
}
console.log(`u tilovima ${state.now.listed} objekata, nadjeno ${state.now.taken}, bez para ${lost} (na pocetku ${state.first.missing}), modula ${by.size}`)
LEFT.forEach(([m,,why],i)=>console.log(state.left[i]?`GRESKA: ${m} crta ${state.left[i]} takvih objekata preko tilova`:`namjerno izostavljeno ${out[i]}: ${m}, ${why}`))
for(const [m,l] of [...by].sort((a,b)=>b[1].length-a[1].length)){
 console.log(String(l.reduce((s,q)=>s+q.n,0)).padStart(6),m)
 for(const q of l.sort((a,b)=>b.vertices-a.vertices).slice(0,+flag('top','4')))console.log('         ',q.name.slice(0,90),q.place?`x ${q.place[0]} z ${q.place[2]}`:'skup',q.vertices+' tacaka',q.n>1?'x'+q.n:'')
}
mkdirSync('.venv/replace',{recursive:true});writeFileSync('.venv/replace/tiles-missing.json',JSON.stringify({...state,modules:Object.fromEntries(by)},null,1))
const max=+flag('max','0');console.log(lost<=max?'PASS':'FAIL',`${lost} objekata iz tilova nema u sceni (dozvoljeno ${max}); svi: .venv/replace/tiles-missing.json`)
process.exit(lost<=max?0:1)
