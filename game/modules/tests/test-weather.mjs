// Weather states, season rule, blending, control interplay and the shader hooks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createWeather,seasonal,hazeOf} from './weather.js'
import {lieOf} from './daylight.js'
const box=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m}}
const make=(query='',date=new Date(2026,11,24),storage=box())=>{
 const scene=new T.Scene(),energy={wet:{value:0}},sky={material:{uniforms:{cover:{value:0}}}}
 return {w:createWeather({T,scene},{energy,sky,query:new URLSearchParams(query),storage,date:()=>date}),scene,energy,sky,storage}
}
// The rule of the season for all twelve months.
assert.deepEqual([...Array(12)].map((_,m)=>seasonal(new Date(2026,m,15))),['zima','zima','kisa','kisa',...Array(5).fill('suncano'),'magla','magla','zima'])
let a=make()
assert.deepEqual(a.w.list.map(s=>s.id),['suncano','kisa','magla','zima'])
assert.equal(a.w.current,'suncano');assert.equal(a.w.mode,'manual')
assert.equal(make('weather=auto').w.current,'zima')
// The address wins and is not stored, photographs are sunny.
assert.equal(make('weather=Kiša').w.current,'kisa')
assert.equal(make('weather=magla').storage.m.size,0)
assert.equal(make('photo=1').w.current,'suncano')
// A choice stays until auto().
a.w.set('kisa');assert.equal(a.storage.m.get('zivinice-weather-2'),'kisa')
assert.equal(make('',new Date(2026,6,1),a.storage).w.current,'kisa')
assert.equal(a.w.set('snijeg'),false)
a.w.auto();assert.equal(a.storage.m.get('zivinice-weather-2'),'auto');assert.equal(a.w.current,'zima')
assert.equal(make('',new Date(2026,6,1),a.storage).w.mode,'auto')
// Every change is smooth and the air has turned after six seconds.
for(const from of a.w.list)for(const to of a.w.list){
 const {w,scene,energy,sky}=make('weather='+from.id);w.set(to.id,{keep:false})
 let last={...w.values}
 for(let i=0;i<360;i++){
  w.tick(1/60,{x:0,z:0,alt:0,inside:0})
  for(const k in last){assert(Number.isFinite(w.values[k])&&w.values[k]>=0&&w.values[k]<=1);assert(Math.abs(w.values[k]-last[k])<.03,k)}
  last={...w.values}
 }
 for(const k of ['rain','flakes','fog','wind','cloud'])assert(Math.abs(w.values[k]-w.goal(k))<.03,`${from.id} to ${to.id} ${k}`)
 assert.equal(energy.wet.value,w.values.wet);assert.equal(sky.material.uniforms.cover.value,w.values.cloud)
 assert.equal(scene.userData.weather.uniform.value.x,w.values.rain)
}
// The sliders hold one value, the next choice lets go. Listeners hear all of it.
let heard=0;const off=a.w.listen(()=>heard++)
a.w.hold('wet',.7);assert.equal(a.energy.wet.value,.7);a.w.tick(5,{});assert.equal(a.energy.wet.value,.7)
a.w.set('suncano');assert.equal(a.w.goal('wet'),0);assert.equal(heard,2);off();a.w.auto();assert.equal(heard,2)
// Every number can be held. What hangs on it follows, and the four moods let go of nothing else.
{
 const {w}=make('weather=suncano');w.hold('rain',.6);assert(Math.abs(w.goal('wet')-.636)<1e-9);assert(w.goal('cloud')>.8);assert(w.byHand)
 w.hold('rain',0);assert.equal(w.goal('wet'),0);assert.equal(w.goal('cloud'),.12);w.hold('flakes',.5);assert(w.goal('snow')>.6);w.hold('snow',.1);assert.equal(w.goal('snow'),.1)
 w.set('kisa');w.hold('rain',0);assert.equal(w.goal('wet'),0,'the ground dries when the rain is turned off');w.set('kisa');assert.equal(w.goal('rain'),1);assert(!w.byHand)
 assert.deepEqual(w.moods.map(m=>m.id),['oblacno','rosulja','oluja','vedrasnijeg'])
 for(const {id} of w.moods){assert(w.mood(id,{keep:false}));assert.equal(w.shown,id);assert(!w.byHand);w.settle();for(const k in w.values)assert(w.values[k]>=0&&w.values[k]<=1)}
 assert(w.values.snow===1&&w.values.flakes===0&&w.values.cloud<.3);assert.equal(w.mood('grad'),false);w.hold('wind',.5);assert.equal(w.shown,'zima');w.set('suncano');assert.equal(w.goal('wind'),.38)
}
// With the shared clock: its weather without a choice, and nothing by hand while online.
{
 const {createClock}=await import('./world-clock.js')
 const scene=new T.Scene(),clock=createClock({time:()=>Date.UTC(2027,3,2,10)}),w=createWeather({T,scene},{clock,storage:box()})
 assert.equal(w.mode,'manual');assert.equal(w.current,'suncano');w.auto();assert.equal(w.current,clock.now().weather.id);w.tick(.1,{});assert(scene.userData.weather.mist>=0)
 assert(w.set('kisa'));assert.equal(clock.now().weather.id,'kisa');assert(!clock.shared)
 w.world(true);assert(clock.shared);assert.equal(w.mode,'auto');assert.equal(w.set('zima'),false);w.world(false);assert(w.set('zima'))
 const still=createWeather({T,scene},{clock:createClock(),still:true,storage:box()});assert.equal(still.current,'suncano')
}
// Indoors there is no fog, from high above one looks through it.
const f=make('weather=magla').w,air=f=>f.scene.userData.weather.haze,m=make('weather=magla')
m.w.tick(.1,{inside:0,alt:0});const thick=hazeOf(m.w.goal('fog'));assert.equal(air(m),thick);m.w.tick(.1,{inside:1,alt:0});assert(air(m)<thick*.05);m.w.tick(.1,{inside:0,alt:900});assert(air(m)<thick*.2)
assert(f)
// One layer of fog for streets, hills and sky. No step anywhere from the foot of a hill to the
// open sky above it, and the hills come out of the fog gradually.
{
 const {seenThrough,layFog,LAYER}=await import('./far-air.js'),eye=45,d=hazeOf(m.w.goal('fog'))*Math.exp(-eye/LAYER)
 assert(T.ShaderChunk.fog_fragment.includes('zvAirTo'));assert.equal(layFog(),false,'laid once')
 assert(T.ShaderChunk.fog_vertex.includes('viewMatrix[1]')&&T.ShaderChunk.fog_pars_fragment.includes('varying float vFogRise'))
 let last=seenThrough(d,6000,-eye);assert(last<.001,'the foot of a hill is in the fog')
 for(let up=-eye;up<=420;up+=5){const s=seenThrough(d,6000,up);assert(s>=last-1e-9&&s-last<.05,'no edge at '+up);last=s}
 assert(last>.15,'a high ridge shows');assert(seenThrough(d,260,-20)>.7,'the minarets show')
 // From high above one looks down through the layer and still sees the town.
 const top=hazeOf(m.w.goal('fog'))*Math.exp(-600/LAYER);assert(seenThrough(top,600,-600)>.9)
 // The street itself: clear at 40 m, gone at 500.
 const street=hazeOf(m.w.goal('fog'));assert(seenThrough(street,40,0)>.95&&seenThrough(street,500,0)<.02)
 const {createHills,hillShader}=await import('./far-land.js'),scene=new T.Scene(),h=createHills(scene);h.tick(m.w.values,0)
 const mesh=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({uniforms:{density:{value:0},fogTint:{value:new T.Color()},floorY:{value:0},key:{value:new T.Vector3()},sunE:{value:new T.Vector3()},skyE:{value:new T.Vector3()}}}));mesh.name='Copernicus | outer terrain';scene.add(mesh)
 const u=mesh.material.uniforms;(await import('./sky-year.js')).yearly({turn:.5,bare:0,bloom:0,dry:.3});h.tick(m.w.values,1);assert.equal(mesh.material.name,'Hills');assert.equal(mesh.material.uniforms,u,'fields.js writes on into these');assert.equal(u.year.value.x,.5)
 for(const s of Object.values(hillShader)){assert.equal(s.split('{').length,s.split('}').length);assert.equal(s.split('(').length,s.split(')').length)}
}
// Surfaces know what the weather does to them.
const lie=(key,name)=>lieOf(key,Object.assign(new T.MeshStandardMaterial(),{name})).value
// The basin of the park fountain has no name, snow must not lie on it.
assert.equal(lieOf('scene',new T.MeshPhysicalMaterial({ior:1.333})).value,4)
assert.equal(lieOf('scene',new T.MeshPhysicalMaterial()).value,0)
assert.deepEqual([lie('road'),lie('scene','pbr_asphalt'),lie('path'),lie('scene','pbr_paver'),lie('grass'),lie('scene','lawn_blades'),lie('scene','pbr_plaster'),lie('water')],[2,2,1,1,3,3,0,4])
// Four states are numbers: the weather itself builds no materials and asks for no recompile.
for(const file of ['weather.js','weather-shelter.js','weather-fall.js','far-air.js','far-land.js','hud-weather.js','daylight.js','atmosphere.js','night.js']){
 const src=readFileSync(new URL(file,import.meta.url),'utf8')
 assert(!src.includes(String.fromCharCode(0x2014)),file)
 if(file==='weather.js')assert(!/needsUpdate|defines/.test(src))
}
// Winter finds its lines in the shaders of tree-cards.js. When this fails, that file
// changed and weather-trees.js needs the new text.
{
 const {bareLeaves,bareCards,bareShade,EVERGREEN}=await import('./weather-trees.js')
 const src=readFileSync(new URL('tree-cards.js',import.meta.url),'utf8'),tree=()=>({vertexShader:src,fragmentShader:src+'\nvoid main(){}',uniforms:{}})
 const names=['tree_maple_a','tree_spruce_a','tree_thuja_b']
 assert.deepEqual(names.map(n=>EVERGREEN.test(n)),[false,true,true])
 const a=tree(),b=tree(),c=tree();assert(bareLeaves(a));assert(a.fragmentShader.includes('zvTwigs(vMapUv')&&a.fragmentShader.includes('zvBare>.5'))
 assert(bareCards(b,names));assert(b.vertexShader.includes('zvKind==1||zvKind==2'))
 const d={userData:{},onBeforeCompile(){}};bareShade(d,{value:0},names);d.onBeforeCompile(c);assert(c.fragmentShader.includes('uniform vec4 zvWeather'))
}
// Rain takes light from the day, once per frame from the same base and not at night.
{
 const src=readFileSync(new URL('night.js',import.meta.url),'utf8'),line=/s\[12\]=(.+)/.exec(src)?.[1]
 assert(line&&src.includes('eye=s[12]'))
 const gain=(rain,night)=>new Function('eye','weather','s','return '+line)(1.72,{values:{rain}},Object.assign([],{16:night}))
 assert.equal(gain(0,0),1.72);assert.equal(gain(1,1),1.72);assert(gain(1,0)<1.4&&gain(1,0)>1.2)
}
// The clouds take sunlight of their own height: lit while the street is in shade.
console.log('PASS four states, season rule, blending, stored choice, sliders, indoor air, surface classes')
