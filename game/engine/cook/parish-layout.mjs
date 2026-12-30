// Generate with node engine/cook/parish-layout.mjs --write after a city bake.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {base} from '../../geo-state.mjs'
import {houseParts,yardParts} from '../../parish-house.js'
import {garageParts} from '../../parish-garage.js'
import {shellParts,towerParts} from '../../church-shell.js'
import {batch,finishOf} from '../../church-parts.js'
import {identity} from '../identity.js'
import {hash,text} from './ledger.js'
import where from './where.cjs'

const {T,ground,scope}=await base()
assert(scope.setRelief(scope.reliefData))
const facts=JSON.parse(readFileSync(where.city+'start.json'))
const {source,rest}=facts,ids=rest['church-parts']
const x=-722.44,z=-1272.56,y=ground(x,z),a=-.327,c=Math.cos(a),s=Math.sin(a)
const terrain=(u,v)=>ground(x+u*c-v*s,z+u*s+v*c)-y
const model=new T.Group()
model.name='Crkva sv. Ivana Krstitelja';model.position.set(x,y,z);model.rotation.y=-a
const material=new T.MeshStandardMaterial(),placed=[],outputs={}
const mat=finishOf({T,pbr:{get:name=>new T.MeshStandardMaterial({name})}})
for(const [name,prefix,make] of [['','Ljuska',shellParts],['Zvonik','Zvonik',towerParts],['Župni dvor','Dvor',houseParts],['Župno dvorište','Dvorište',yardParts]]){
 const layer=name?new T.Group():model
 if(name){layer.name=name;model.add(layer)}
 const b=batch(T,key=>key==='portal'||key==='lining'?material:mat(key))
 Object.assign(outputs,make({b,T,terrain}))
 if(make===houseParts)garageParts({b,terrain})
 const meshes=b.finish(layer,prefix+' · ')
 model.updateMatrixWorld(true)
 for(const m of meshes)placed.push([m.name,identity(m)])
}
const actual=placed.map(m=>m[1]).sort()
console.log('static',actual.length,'tile rows',ids.length,'different',placed.filter(q=>!ids.includes(q[1])).slice(0,5))
assert.deepEqual(actual,ids.slice().sort())
const doc=JSON.stringify({source,rows:hash(text(ids)),...outputs})+'\n'
const path=new URL('../parish-layout.json',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(path,doc)
else assert.equal(readFileSync(path,'utf8'),doc)