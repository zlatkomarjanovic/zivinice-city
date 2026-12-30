// The rules of the cook: what drives or stands for a season only never gets into the tiles.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {sift,verdict} from './cook/rules.mjs'
import {RULES,follows} from './cook/export.js'
import {stays,marked,STAYS} from './live-rules.js'
import {createReplacer,identity} from './identity.js'
import * as T from 'three'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
let n=0;const ok=(name,f)=>{f();n++;console.log('ok   '+name)}
ok('parked cars, player car and Christmas stay live',()=>{
 for(const [o,t] of [['parked-lod.js','Parked cars'],['engine/branches.js','Parked cars'],['engine/branches.js','Parked shadows'],['player-car.js','M3 anthracite metallic < Player car'],['christmas.js','Jaslice < Bozic'],['weapon-arms.js',''],['street-game.js','Task marker'],['district-kit.js','BKC wear < BKC'],['prayer-hall.js','Obruči < Islamski centar · namaz'],['district-kit.js','Park wear near < Park']])assert.equal(verdict(o,t)?.[2],'live',o)
})
ok('ground that fades into the one below stays live, a tile knows no fading',()=>{
 for(const [o,t] of [['roadkit.js','Kolovoz: bankina'],['konjuh-park.js','Park Konjuh · worn < Park iza hotela Konjuh · staze i tlo'],['konjuh-park.js','Park Konjuh · paver < Park iza hotela Konjuh · staze i tlo']])assert.equal(verdict(o,t)?.[2],'live',t)
})
ok('houses, gardens and streets stay in the tiles',()=>{
 for(const [o,t] of [['homes-dress.js','Dressed paint'],['district-kit.js','BKC render < BKC'],['home-gardens.js','Residential garden tile'],['roadkit.js','Kolovoz: patch'],['app.js','']])assert.equal(verdict(o,t),null,o)
})
ok('a dump is sifted, a second run changes nothing',()=>{
 const scene={source:{hash:'x'},meshes:[{owner:'app',name:'',path:'1'},{owner:'christmas',name:'Jaslice',path:'2'}],sets:[{owner:'engine/branches',name:'Parked cars',path:'3'},{owner:'engine/branches',name:'Parked cars',path:'3'}],live:['9'],liveWhy:[['9','rail','a','moves']]}
 const words=['a.1\tapp.js\tmesh||m|3|0|1,1,1','b.1\tchristmas.js\tmesh|Jaslice|m|3|0|1,1,1','c.1\tengine/branches.js\tset|Parked cars|m|3|0|']
 const r=sift(scene,{source:'x',list:['a.1','b.1','c.1']},words)
 assert.deepEqual([r.scene.meshes.length,r.scene.sets.length,r.gone.list,r.scene.live],[1,0,['a.1'],['9','2','3']])
 assert.equal(sift(r.scene,r.gone,r.words).dropped.length,0)
})
ok('signs that follow the night only while they are drawn are found',()=>{
 assert.ok(follows({onBeforeRender:()=>f(night())}));assert.ok(!follows({onBeforeRender:()=>mirror()}));assert.ok(!follows({}))
 assert.match(readFileSync('engine/cook/bake.mjs','utf8'),/district-wear\.webp/)
})
ok('the bake looks through the wrapper of scene.add',()=>{
 assert.match(readFileSync('engine/branches.js','utf8'),/scene\[k\]=function/)
 assert.match(readFileSync('engine/cook/bake.mjs','utf8'),/const shared=\/\^\(node_modules\|engine\\\\\/branches/)
 assert.ok(RULES.length>10)
})
ok('every anchor of the bake is in app.js once',()=>{
 const bake=readFileSync('engine/cook/bake.mjs','utf8'),app=readFileSync('app.js','utf8').replaceAll('\r\n','\n')
 const list=[...bake.slice(bake.indexOf('const seams=['),bake.indexOf('let app=')).matchAll(/^ \[("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'),/gm)].map(m=>eval(m[1]))
 assert.equal(list.length,5);for(const a of list)assert.equal(app.split(a).length,2,a)
})
// One small town: a garage marked live=true only because there was no cook, a door with a
// reason, a season group known by its name, and an object of the first cook under another name.
const small=()=>{
 const scene=new T.Scene(),box=(name,x)=>{const o=new T.Mesh(new T.BoxGeometry(1+x/10,1,1),new T.MeshBasicMaterial());o.name=name;o.position.x=x;scene.add(o);return o}
 const garage=box('Garaža',1),door=box('Ulaz',2),wall=box('Zid',3),old=box('Terasa',4)
 garage.userData.live=true;door.userData.live='vrata';old.userData.tiled=true
 const yard=new T.Group();yard.name='Vrtovi po godišnjem dobu';yard.userData.live=true;scene.add(yard);const leaves=box('Lišće',5);yard.add(leaves)
 scene.updateMatrixWorld(true);return {scene,garage,door,wall,old,leaves}
}
ok('live=true keeps only what has a reason, a text always does',()=>{
 const s=small()
 assert.equal(stays(s.garage),'');assert.ok(marked(s.garage))
 assert.equal(stays(s.door),'vrata');assert.equal(stays(s.leaves),'godišnje doba');assert.equal(stays(s.wall),'')
 assert.ok(STAYS.every(([re,why])=>re instanceof RegExp&&why))
})
ok('a new cook hides the garage, the old one leaves it alone',()=>{
 // The same rule as engine/town.js replace().
 for(const version of [undefined,2]){
  const s=small(),old=!(version>=2),live=old?marked:stays
  const gone=createReplacer([s.garage,s.wall].map(o=>identity(o)))
  gone.take(s.scene,{keep:o=>!!live(o),also:old?o=>!!o.userData.tiled:null})
  assert.equal(s.wall.visible&&!s.wall.userData.cooked,false)
  assert.equal(!!s.garage.userData.cooked,!old,'garage '+version)
  assert.equal(!!s.old.userData.cooked,old,'tiled '+version)
  for(const k of ['door','leaves'])assert.ok(!s[k].userData.cooked,k)
 }
 assert.match(readFileSync('engine/town.js','utf8'),/old:!\(replaced\.version>=2\),[^]*const old=town\.old,live=old\?marked:stays/)
 assert.match(readFileSync('engine/cook/export.js','utf8'),/version:2/)
})
console.log(n+' of '+n+' passed')
