// Validate the live LODs as well as the raw ID report. Geometry produced by
// makeLevel (including its unmerged shop signs) must exist only in tiles.
import {ask,owners} from './cook/owners.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {byId}=owners()
const report=JSON.parse(readFileSync('.venv/replace/tiles-missing.json'))
const audit=await ask(`(()=>{
 const {scene,city}=zv
 let cells=0,roots=0,active=[]
 scene.traverse(o=>{
  if(o.userData.street&&o.name.startsWith('Zgrada · '))roots++
  if(o.isLOD&&o.name.startsWith('Ulica ćelija '))cells++
  if(!o.isMesh||o.userData.cooked)return
  for(let a=o.parent;a;a=a.parent)if(a.isLOD&&(a.name.startsWith('Ulica ćelija ')||a.parent?.name.startsWith('Zgrada · '))){
   active.push(o.name);break
  }
 })
 return {facades:city.tileFacades,roots,cells,active:active.slice(0,5),missing:city.town.replacer.unmatched()}
})()`,{mode:'tiles',port:8771})
const unresolved=[],counts={cells:0,signs:0,buildings:0}
for(const [id,n] of audit.missing){
 const row=byId.get(id),name=row?.called.split('|')[1]||''
 assert(report.missing.some(([k])=>k===id))
 if(row?.module!=='street-building.js')unresolved.push(id)
 else if(name.startsWith('cell:'))counts.cells+=n
 else if(/^signs<Ulica ćelija /.test(name))counts.signs+=n
 else if(/<Zgrada · /.test(name))counts.buildings+=n
 else unresolved.push(name)
}
const {missing,...rest}=audit
console.log(rest,counts,'unresolved',unresolved.length)
assert(audit.facades && audit.roots>0)
assert.deepEqual(audit.active,[])
assert.deepEqual(unresolved,[])
