// A synthetic dump exercises both sides with no browser or downloaded files.
import * as T from 'three'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {hash,text} from './cook/ledger.js'
import {startIndex,savedSigns} from './start-index.js'
import {createReplacer,identity} from './identity.js'
import {begin,S} from './cook/export.js'
import {extras} from './cook/cook.mjs'
const dir=mkdtempSync(join(tmpdir(),'town-index-')),out=join(dir,'city')
mkdirSync(out)
const files=new Set()
const put=(name,data)=>{files.add(join(dir,name));writeFileSync(join(dir,name),typeof data==='string'?data:JSON.stringify(data))}
try{
 const scene=new T.Scene(),mesh=x=>{
  const o=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
  o.position.x=x;scene.add(o);o.updateMatrixWorld();return o
 }
 const part=mesh(1),lamp=mesh(2),tree=mesh(3),south=mesh(4),window=mesh(5)
 const D={parts:[['wall',24],['model',24,'type'],['door',24]],signWish:[{kind:'stop',x:5,z:8,yaw:.1}],signsUp:[{kind:'stop',x:6,z:9,yaw:.1,cost:.1,moved:1}]}
 const source={hash:'test'},exportParts=[part,null,lamp]
 const objs=[part,tree,south,window].map((o,i)=>({o,id:identity(o),owner:['app.js','garden.js','south.js','windows.js'][i],kind:'static'}))
 const gone={version:2,source:source.hash,list:objs.map(o=>o.id).sort()}
 Object.assign(S,{D,B:{city:{exportParts}},objs:[...objs,{o:lamp,kind:'live'}]})
 const first=begin(source)
 assert.equal(first.parts,'t-l')
 put('start.json',first)
 put('calls.json',{version:1,source:source.hash,calls:[]})
 put('scene.json',{source,treeRow:[],trees:[],liveWhy:[[0,'garden','','live']],skipped:[],lines:[]})
 put('replaced.txt',objs.map(o=>o.id+'\t'+o.owner+'\t').join('\n'))
 put('replaced.json',gone)
 put('geo.bin','')
 put('city/city.json',{source})
 for(const f of ['trees.json','start.json','replaced.json'])files.add(join(out,f))
 extras(dir,out)
 const plan=JSON.parse(readFileSync(join(out,'start.json')))
 assert.equal(plan.calls?.source,undefined)
 for(const broken of [null,{...plan,base:123},{...plan,source:'different'},{...plan,rest:{}},{...plan,parts:'-ll'}]){
  assert.equal(startIndex(broken,gone,D,exportParts),null)
 }
 const grassy={parts:[['grass',24],['model',24,'type'],['door',24]]}
 const baked={...plan,base:hash(text(grassy.parts))}
 assert.equal(startIndex(baked,gone,grassy,[]),null)
 assert.equal(startIndex(plan,gone,grassy,[],true),null)
 const ahead=startIndex(baked,gone,grassy,[],true)
 assert(ahead.terrain(0,'grass'))
 assert(!ahead.terrain(1,'grass'))
 assert(!ahead.terrain(0,'forest'))
 assert(!startIndex(plan,gone,D,[],true).terrain(0,'wall'))
 const mixed=startIndex(plan,gone,D,exportParts)
 const garden=identity(tree)
 assert(!mixed.drawnRows('missing',[garden]))
 assert(!mixed.drawnRows('garden',[garden,garden]))
 assert(mixed.drawnRows('garden',[garden]))
 assert(!mixed.drawnRows('garden',[garden]))
 const trial=mixed.take(createReplacer)
 assert.equal(trial.stats.skipped,1)
 trial.restore()
 const index=startIndex(plan,gone,D,exportParts)
 assert(!index.drawn('windows','house-openings'),'must not skip windows alone')
 assert(!index.drawn('garden'))
 assert(index.drawn('south'))
 scene.remove(south)
 part.position.x=7
 const r=index.take(createReplacer),stats=r.take(scene)
 assert.equal(stats.indexed,1);assert.equal(stats.skipped,1);assert.equal(stats.taken,2);assert.equal(stats.missing,0)
 for(const o of [part,tree,window])assert.equal(o.layers.mask,0)
 assert.equal(lamp.layers.mask,1)
 r.restore()
 for(const o of [lamp,part,tree,window])assert.equal(o.layers.mask,1)
 const city={facts:plan,D,tileFacades:true}
 assert.deepEqual(savedSigns(city).list,D.signsUp)
 D.signWish[0].x+=1
 assert.equal(savedSigns(city),null)
 console.log('PASS optional startup manifest, base row, whole module, mixed module, changed signs and fallback')
}finally{
 for(const f of files)try{unlinkSync(f)}catch(e){if(e.code!=='ENOENT')throw e}
 rmdirSync(out);rmdirSync(dir)
}
