// Checks of the surface shader that need no graphics card:
//   node engine/test-surface.mjs
// The picture, the number of samplers after linking and the cost are checked in
// the lab (engine/surface-lab), see the end of this file for the commands.
import {readFileSync,existsSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import * as T from 'three'
import {createSurface,surfaceGeometry,samplers,FLAG} from './surface.js'
import {noisePixels} from './surface-noise.js'
import {decodeBC7,decodeBC5,materialArrays} from './surface-arrays.js'
import {coverUniforms} from './cover.js'
import where from './cook/where.cjs'
let bad=0,n=0
const ok=(what,pass,note='')=>{n++;if(!pass)bad++;console.log((pass?'ok   ':'FAIL ')+what+(note!==''?'  '+note:''))}

// ---- noise -----------------------------------------------------------------
{
 const t=performance.now(),a=noisePixels(256),ms=performance.now()-t,b=noisePixels(256),hash=x=>createHash('sha1').update(x.data).digest('hex')
 ok('noise is the same every time',hash(a)===hash(b),Math.round(ms)+' ms at 256')
 const share=c=>{let k=0;for(let i=0;i<256*256;i++)if(a.data[i*4+c]>178)k++;return k/65536}
 ok('a threshold of .7 selects 30 percent of each weather channel',[0,1,2,3].every(c=>Math.abs(share(c)-.3)<.02),[0,1,2,3].map(c=>share(c).toFixed(3)).join(' '))
 // Opposite edges must meet: the step across the border is like any other step.
 const step=(x0,x1)=>{let s=0;for(let y=0;y<256;y++)s+=Math.abs(a.data[(y*256+x0)*4]-a.data[(y*256+x1)*4]);return s/256}
 ok('noise tiles',step(255,0)<step(100,101)*2+2,step(255,0).toFixed(1)+' against '+step(100,101).toFixed(1))
}
// ---- block decoders against the packer --------------------------------------
const tool=resolve('.venv/cook/texpack.exe')
if(existsSync(tool)){
 mkdirSync('.venv/surface',{recursive:true});const N=64,raw=new Uint8Array(N*N*8),f='.venv/surface/test.raw',g='.venv/surface/test.bin'
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(y*N+x)*8,w=Math.sin(x*.21)*Math.cos(y*.17);raw.set([120+80*w,110+60*w,90+50*w,128+100*Math.sin(x*.1+y*.13),128+50*Math.cos(x*.2),128+50*Math.sin(y*.2),150+60*w,200+30*w].map(Math.round),o)}
 writeFileSync(f,raw);execFileSync(tool,['material',''+N,resolve(f),resolve(g)]);const bin=new Uint8Array(readFileSync(g))
 const psnr=(d,map)=>{let e=0,k=0;for(let i=0;i<N*N;i++)for(const [c,s]of map){e+=(d[i*4+c]-raw[i*8+s])**2;k++}return 10*Math.log10(255**2/(e/k))}
 const p=psnr(decodeBC7(bin.subarray(0,N*N),N,N),[[0,0],[1,1],[2,2],[3,3]]),q=psnr(decodeBC5(bin.subarray(N*N,2*N*N),N,N),[[0,4],[1,5]])
 ok('BC7 decoder reads what texpack writes',p>32,p.toFixed(1)+' dB');ok('BC5 decoder reads what texpack writes',q>36,q.toFixed(1)+' dB')
 const a=materialArrays(T,[bin,bin,bin],N,true),b=materialArrays(T,[bin,bin,bin],N,false)
 const need=(w,h)=>Math.max(1,w+3>>2)*Math.max(1,h+3>>2)*48
 ok('array textures have complete mip chains',[a.albedo,a.normal,a.surface].every(t=>t.mipmaps.every(m=>m.data.length===need(m.width,m.height)))&&a.albedo.mipmaps.length===5,a.albedo.mipmaps.map(m=>m.width).join(' '))
 ok('the way out without BPTC holds RGBA8 of 512 or less',b.albedo.image.data.length===N*N*4*3&&b.normal.image.width<=512)
}else console.log('skip block decoders: '+tool+' is missing')

// ---- assembled shaders -------------------------------------------------------
const table=new T.DataTexture(new Float32Array(1024),256,1,T.RGBAFormat,T.FloatType),noise=new T.DataArrayTexture(new Uint8Array(12),1,1,3)
const surface=createSurface({T,arrays:{noise},table}),lean=createSurface({T,arrays:{noise},table,profile:'phone'})
const compile=m=>{const s={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader};m.onBeforeCompile(s);return s}
for(const name of ['opaque','cutout','glass','decal']){
 const m=surface[name],s=compile(m),text=s.vertexShader+s.fragmentShader
 ok(name+' keeps the places where daylight.js attaches',s.vertexShader.includes('#include <project_vertex>')&&['color_fragment','lights_fragment_end','lights_fragment_begin'].every(k=>s.fragmentShader.includes('#include <'+k+'>')))
 ok(name+' has no undefined value in its text',!/undefined|NaN|\[object/.test(text))
 // Samplers of this file, as declared in the fragment shader.
 const own=[...s.fragmentShader.matchAll(/uniform\s+(?:\w+\s+)?sampler\w+\s+(zs\w+)/g)].map(x=>x[1]),listed=name==='glass'?samplers.glass:samplers.surface
 const total=own.length+samplers.sun.length+samplers.three.length+samplers.daylight.length
 ok(name+' uses at most 14 fragment samplers',own.sort().join()===[...listed].sort().join()&&total<=14,total+': '+[...samplers.sun,...samplers.three,...samplers.daylight,...own].join(' '))
 const names=[...new Set([...text.matchAll(/uniform\s+(?:highp\s+)?\w+\s+((?:zs)\w+(?:\s*(?:\[\d+\])?\s*,\s*zs\w+)*)/g)].flatMap(x=>x[1].split(',').map(v=>v.trim().replace(/\[.*/,''))))]
 ok(name+' gives a value for every uniform',names.every(k=>k in s.uniforms),names.filter(k=>!(k in s.uniforms)).join())
 ok(name+' leaves the uniforms of city.js alone',Object.keys(coverUniforms).every(k=>s.uniforms[k]===coverUniforms[k])&&!('zvFade' in s.uniforms))
 let depth=0;for(const c of s.fragmentShader)depth+=c==='{'?1:c==='}'?-1:0;ok(name+' has balanced braces',depth===0)
}
{
 const flats=[...compile(surface.opaque).vertexShader.matchAll(/^\s*(?:flat )?varying \w+ zs\w+/gm)].length
 ok('own varyings stay at nine vectors or fewer',flats<=9,flats)
 const keys=['opaque','cutout','glass','decal'].map(k=>surface[k].customProgramCacheKey());ok('one fixed key per class',new Set(keys).size===4&&keys.join()===['opaque','cutout','glass','decal'].map(k=>lean[k].customProgramCacheKey()).join(),keys.join(', '))
 ok('the low profile is a define, so three keeps its program apart','ZS_LEAN' in lean.opaque.defines&&!('ZS_LEAN' in surface.opaque.defines))
 const v=surface.variant('opaque',{ZV_DISSOLVE:''});ok('variant() keeps the hooks and the class defines',v.onBeforeCompile===surface.opaque.onBeforeCompile&&'ZV_DISSOLVE' in v.defines&&'ZS_DECAL' in surface.variant('decal').defines)
 ok('panes write depth and keep the alpha of the frame',surface.glass.depthWrite&&surface.glass.blendSrcAlpha===T.ZeroFactor&&surface.decal.blendDstAlpha===T.OneFactor)
 ok('a lamp uniform that is no number leaves the rooms lit',createSurface({T,table:null,light:{lamp:{value:null}}}).uniforms.zsLamp.value===1&&createSurface({T,table:null,light:{lamp:{value:.5}}}).uniforms.zsLamp.value===.5)
 // The later passes read two things from the alpha of the frame, see resolve.glsl.
 const day=readFileSync('daylight.js','utf8'),body=compile(surface.opaque).fragmentShader
 ok('daylight.js announces its view of the sky and hides it from the ambient term once',day.includes('#define ZV_SKYVIS')&&body.includes('#ifdef ZV_SKYVIS'))
 ok('the share of sky light in the alpha survives on dry ground',body.includes('if(zsPool>.02)gl_FragColor.a=')&&day.includes("replace('#include <opaque_fragment>',`#include <opaque_fragment>")&&body.includes('#include <opaque_fragment>'))
 let threw=false;try{surface.opaque.onBeforeCompile({uniforms:{},vertexShader:'',fragmentShader:''})}catch{threw=true}ok('a renamed chunk of three stops the build of a shader',threw)
 const d={uniforms:{},vertexShader:T.ShaderLib.depth.vertexShader,fragmentShader:T.ShaderLib.depth.fragmentShader};surface.depth.cutout.onBeforeCompile(d);ok('cutouts cast shadows with holes',d.fragmentShader.includes('discard')&&d.fragmentShader.includes('zsAtlas'))
}
// ---- partly loaded scans ------------------------------------------------------
// The text of zsFloor runs here as JavaScript against the rule of a sampler with
// 16 fold anisotropy. An empty mip is black, and one was the whole fault on 23
// December 2026: roads, lawns and every shadow of the first streamed town.
{
 const text=compile(surface.opaque).fragmentShader,body=/void zsFloor\(float size,inout vec2 dx,inout vec2 dy\)\{([\s\S]*?)\n\}/.exec(text)[1]
 const js=body.replace(/\/\/.*/g,'').replace(/\bfloat /g,'let ').replace(/return;/g,'return [dx,dy];').replace(/(d[xy])\*=([^;]+);/g,'$1=mul($1,$2);')+';return [dx,dy]'
 const floor_=Function('size','dx','dy','zsMean','dot','vec2','mul','floor','exp2','abs','sqrt','max','min','ceil',js),v=(x,y)=>({x,y})
 const run=(low,size,dx,dy)=>floor_(size,dx,dy,{a:low+.4},(a,b)=>a.x*b.x+a.y*b.y,v,(a,k)=>v(a.x*k,a.y*k),Math.floor,x=>2**x,Math.abs,Math.sqrt,Math.max,Math.min,Math.ceil)
 const lod=(size,[a,b])=>{const e=a.x**2+a.y**2+b.x**2+b.y**2,d=Math.abs(a.x*b.y-a.y*b.x),wide=Math.sqrt((e+Math.sqrt(Math.max(e*e-4*d*d,0)))/2),thin=d/wide,k=Math.min(16,Math.max(1,Math.ceil(wide/Math.max(thin,1e-12))));return Math.log2(wide/k*size)}
 let seed=7,least=9,same=true;const r=()=>(seed=seed*16807%2147483647)/2147483647,g=()=>v((r()-.5)*2**(-r()*16),(r()-.5)*2**(-r()*16))
 for(let k=0;k<40000;k++){
  const low=1+k%4,size=k&4?1024:512;let a=g(),b=g();if(k%9===0)b=v(a.x*1.001,a.y*.999)
  least=Math.min(least,lod(size,run(low,size,a,b))-low);const u=run(0,size,a,b);same&&=u[0]===a&&u[1]===b
 }
 ok('no sample falls on a mip that is not loaded, at any angle',least>=0,'closest '+least.toFixed(3)+' of a level')
 ok('nor does a mesh whose coordinates stand still',[1,2,3].every(low=>lod(1024,run(low,1024,v(0,0),v(0,0)))>=low))
 ok('complete scans keep their own gradients',same)
 const at=[...text.matchAll(/textureGrad\(zsSurface,([^)]*)\)/g)].map(m=>m[1])
 ok('the map of half size has a limit of its own',at.length===3&&at.every(a=>a==='p,rx,ry')&&text.includes('zsFloor(float(textureSize(zsSurface,0).x),rx,ry)'),at.length+' places')
 ok('a mesh without a mapping is projected from the world',text.includes('zsM=zsOwn?zsUV:zsQ;')&&/zsOwn=.*>1e-11/.test(text))
}
// ---- questions about flags -----------------------------------------------------
// Until 23 December 2026 the macro had no brackets around b. ZS(a|b) was always true:
// no road had a crack or a repair, and every wall had the grain of brushed metal.
{
 const text=compile(surface.opaque).fragmentShader,macro=/#define ZS\(b\) (.*)/.exec(text)[1],asked=[...new Set([...text.matchAll(/ZS\(([\d|]+)\)/g)].map(x=>x[1]))]
 const ask=(b,zsF)=>Function('zsF','return '+macro.replace(/\bb\b/g,()=>b))(zsF)
 ok('a question about flags is false where none of them is set',asked.length>10&&asked.every(b=>!ask(b,0)&&!ask(b,131071&~Function('return '+b)())&&ask(b,131071)),asked.filter(b=>b.includes('|')).join(' '))
}
// ---- colours of the classic town ------------------------------------------------
{
 const {classicLook,classicRough,apply,LOOK}=await import('./cook/tone.mjs'),grey=()=>[.1,.1,.1],scans=Object.fromEntries(['zvTar','zvRender','zvAggregate','grass_lawn','roof_tile_red','roof_tile_aged'].map(k=>[k,grey]))
 ok('tone.mjs sets the flags that the shader reads',LOOK.lawn===FLAG.LAWN&&LOOK.clay===FLAG.CLAY)
 const road=classicLook({hooks:['daylight9aroad','scans3','zvTar'],color:[1,1,1],map:0},()=>grey,scans),plain=classicLook({hooks:['daylight9abase'],color:[1,1,1]},()=>grey,scans)
 ok('tarmac turns warm and lighter, plain materials stay',plain===null&&road.mean[0]>road.mean[2]*1.1&&road.mean[0]>.12,road.mean.map(v=>v.toFixed(3)).join(' '))
 const rows=new Float32Array(1024),doc={rows:[{name:'a',class:'paving',layer:0}],layers:[{mean:[.5,.5,.5]}]};rows.set([1,1,1,0]);rows[8]=33
 apply(rows,doc,[{id:0,from:[],mean:[.25,.2,.1],lawn:true}]);const once=[...rows];apply(rows,doc,[{id:0,from:[],mean:[.25,.2,.1],lawn:true}])
 const yard=classicLook({hooks:['fn:1','daylight15base'],family:'garden:canvas',map:0,vertexColors:true,color:[1,1,1]},()=>grey,scans)
 ok('the lawn of the church yard counts as a lawn',yard?.lawn===true&&classicLook({hooks:['daylight15base'],family:'garden:canvas',map:0,vertexColors:true,color:[1,1,1]},()=>grey,scans)===null)
 const now=classicLook({hooks:['daylight15road','scans3','zvTar'],color:[1,1,1],map:0},()=>grey,scans),worn=classicRough({hooks:['daylight15road','scans3','zvTar'],roughness:1,roughnessMap:0},()=>()=>[.55,.55,.55],{zvTarRough:()=>[.39,.39,.39]})
 ok('today\'s key of daylight.js counts as a road, worn tarmac is less matt than the scan',now.mean.every((v,i)=>v===road.mean[i])&&/'daylight\d+'\+kind/.test(readFileSync('daylight.js','utf8'))&&worn>.62&&worn<.73&&classicRough({hooks:['daylight15base']},()=>grey,scans)===null,worn.toFixed(3))
 const mat=new Float32Array(1024);mat[5]=.988;apply(mat,{rows:[{name:'r',class:'asphalt',layer:0}],layers:[{mean:[.5,.5,.5],rough:.9}]},[{id:0,from:[],mean:[.1,.1,.1],rough:.72}])
 ok('the row carries the roughness of the classic road',Math.abs(mat[5]*.9-.72)<1e-6)
 ok('a second run of tone.mjs changes nothing',once.every((v,i)=>v===rows[i])&&Math.abs(rows[0]-.5)<1e-6&&rows[8]===(33|LOOK.lawn))
}
// ---- vertex layout ------------------------------------------------------------
{
 const b=new ArrayBuffer(24),u=new Uint16Array(b),g=(u.set([256,512,768,41]),new Int16Array(b).set([0,32767],4),new Float32Array(b).set([1.5,2.5],3),new Uint8Array(b).set([128,64,255,200],20),surfaceGeometry(T,new Uint8Array(b),new Uint32Array(3)))
 ok('surfaceGeometry reads the 24 bytes of a tile vertex',g.attributes.position.getY(0)===512&&g.attributes.mid.getX(0)===41&&g.attributes.uv.getY(0)===2.5&&Math.abs(g.attributes.normal.getY(0)-1)<1e-4&&Math.abs(g.attributes.color.getW(0)-200/255)<1e-6)
}
// ---- contracts with the other files ---------------------------------------------
if(existsSync('engine/cook/materials.mjs')){
 const m=(await import('./cook/materials.mjs')).FLAG,same={uv:'UV',world:'WORLD',structured:'STRUCTURED',atlas:'ATLAS',glass:'GLASS',ground:'GROUND',roof:'ROOF',wall:'FACADE',wood:'WOOD',metal:'METAL',painted:'PAINTED',double:'TWO_SIDED',interior:'INTERIOR',repeat:'REPEAT'}
 ok('flags agree with materials.mjs',Object.entries(same).every(([a,b])=>m[a]===FLAG[b]),Object.entries(same).filter(([a,b])=>m[a]!==FLAG[b]).join())
}
const city=existsSync('engine/city.js')?readFileSync('engine/city.js','utf8'):'';if(city)ok('city.js binds every attribute',['position','mid','normal','uv','color'].every(a=>city.includes("set('"+a+"'")))
const roomFile=where.city+'rooms/rooms.json'
if(existsSync(roomFile)){
 const r=JSON.parse(readFileSync(roomFile,'utf8')),bytes=readFileSync(roomFile.replace('.json','.bin')).length;let each=0;for(let w=r.size;w>=4;w>>=1)each+=w*w
 ok('at least 12 rooms, in groups of one use',r.rooms.length>=12&&r.rooms.every((x,k)=>!k||x.use===r.rooms[k-1].use||!r.rooms.slice(0,k).some(q=>q.use===x.use)),r.rooms.length+' rooms');ok('rooms.bin holds every mip of every room',bytes===each*r.rooms.length,(bytes/1e6).toFixed(1)+' MB')
}
const mine=['surface.js','surface-glsl.js','surface-noise.js','surface-arrays.js','surface-rooms.py','surface-rooms-pack.py','test-surface.mjs','surface-lab/lab.js','surface-lab/scene.js','surface-lab/serve.mjs','surface-lab/cook.py','surface-lab/index.html']
// ---- against the classic town, 25 December 2026 -----------------
{
 const glsl=readFileSync('engine/surface-glsl.js','utf8'),families=JSON.parse(readFileSync('engine/materials/families.json','utf8'))
 ok('road paint is worn at its edges, not away',/k=wear\*\.17\+\.03/.test(glsl))
 // Rain and snow go by the use of a place (surface-weather.js), not by the material.
 {
  const {lieKind,lieRows,LIE_BIT}=await import('./surface-weather.js')
  const want={town_paved_3:2,town_road:3,asphalt_main:3,town_grass_lawn:1,soil_field:1,soil_path:2,asphalt_footway:2,town_stripe_2:0,road_paint_white:0,grass_paver:1,town_yard:2,cobble_small:2,gravel:1}
  ok('every ground material knows its use',Object.entries(want).every(([k,v])=>lieKind(k)===v),Object.keys(want).filter(k=>lieKind(k)!==want[k]).join(' '))
  const cells=new Float32Array(64),doc={rows:[{id:0,name:'town_road',layer:0},{id:1,name:'town_stripe',layer:0},{id:2,name:'town_plain_x',layer:0}],layers:[{name:'asphalt_worn'}]}
  cells[8]=33;cells[24]=1057;cells[40]=1;lieRows(doc,cells);const once=[...cells];lieRows(doc,cells)
  ok('the use lies in free bits and a second run changes nothing',cells[8]===33+3*LIE_BIT&&cells[24]===1057&&cells[40]===1&&once.every((v,i)=>v===cells[i])&&131071+15*131072+3*LIE_BIT<8388608)
  const body=compile(surface.opaque).fragmentShader,decal=compile(surface.decal).fragmentShader
  ok('the town coats itself, the coat of daylight.js stays off',['opaque','cutout','decal'].every(k=>surface[k].userData.weather===4)&&body.includes('zsSnowCoat(c,')&&readFileSync('daylight.js','utf8').includes('zvLie!=4.'))
  ok('paint on the ground vanishes below snow',/#ifdef ZS_DECAL\n  alpha\*=1\.-cover;/.test(decal))
 }
 ok('a lawn has no mirror sheen',/LAWN\}\)\)\{material\.specularColor\*=\.2/.test(glsl))
 // The whole part of the half width names the front (zsBay): bands, rail.
 ok('painted fronts keep their bands and rails',families.bays.blue.front===2&&families.bays.pink.front===2&&families.bays.white.front===1&&Object.values(families.bays).every(b=>b.window[0]<1)&&/b\.window\[0\]\+\(b\.front\|\|0\)/.test(readFileSync('engine/cook/material-scene.mjs','utf8')))
}
ok('no em dash in these files',mine.every(f=>!readFileSync('engine/'+f,'utf8').includes(String.fromCharCode(8212))))
console.log(n-bad+' of '+n+' passed');process.exitCode=bad?1:0
// Lab: .venv/Scripts/python.exe engine/surface-lab/cook.py (once, two minutes), node engine/surface-lab/serve.mjs, then
//   node shot.mjs surface "http://127.0.0.1:8782/" --print="zv.check()"     samplers, link times and cost of all variants
//   node shot.mjs surface "http://127.0.0.1:8782/?compare=1" "1000,0"       four variants side by side, view 0
