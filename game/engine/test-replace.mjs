// Does the game find every object that the tiles replace? Opens a build in a private
// browser, takes the listed objects out of the scene and reports what is left.
//   node engine/test-replace.mjs [preview] [--city=city-2] [--list=replaced.json of a dump] [--shots]
// Needs a page of its own with the classic town (about 15 GB). The same question to the open copy of the
// game, with the tiles on: node engine/test-replace-tiles.mjs
// Fails when more than one in a hundred listed objects is not found: each of them would
// be drawn twice. A module that changed after the cook shows up here, right after a new cook
// the number has to be 0. What stays is printed by name, so a static thing that the cook forgot
// is noticed too, with its place and size in .venv/replace/left.json. With --shots three views before and after go to .venv/shots/replace/.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import esbuild from 'esbuild'
import where from './cook/where.cjs'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {open}=await import('../chrome.mjs')
const flag=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),shots=process.argv.includes('--shots')
const preview=process.argv.slice(2).find(a=>!a.startsWith('--'))||'lead'
const list=JSON.parse(readFileSync(flag('list')||where.raw+'replaced.json','utf8')).list
const code=esbuild.buildSync({entryPoints:['engine/identity.js'],bundle:true,write:false,format:'iife',globalName:'ident'}).outputFiles[0].text.replace(/^("use strict";\s*)?var ident ?=/,'globalThis.ident=')
const views=[[-127.77,-707.86,-.2],[114,-367,2.65],[396.5,-562.8,-.03]]
const page=await open({name:'replace',lead:preview==='lead',timeout:1500})
try{
 await page.send('Page.navigate',{url:`http://127.0.0.1:8770/${preview}?at=${views[0].join(',')},0&time=13:00&traffic=0&engine=classic`})
 const began=Date.now()
 for(;;await page.sleep(1000)){
  if(await page.run("!!globalThis.zv&&document.getElementById('boot').hidden").catch(()=>false))break
  if(Date.now()-began>600e3)throw Error('The game was not ready\n'+page.messages.join('\n'))
 }
 console.log('ready after '+((Date.now()-began)/1e3).toFixed(0)+' s');await page.sleep(6000)
 const shoot=async tag=>{
  if(!shots)return
  mkdirSync('.venv/shots/replace',{recursive:true})
  for(const [k,[x,z,yaw]] of views.entries()){
   await page.run(`zv.test.place({x:${x},z:${z},yaw:${yaw},pitch:0})`).catch(e=>console.log('place: '+e.message.slice(0,160)));await page.sleep(5000)
   const r=await page.send('Page.captureScreenshot',{format:'jpeg',quality:82});writeFileSync(`.venv/shots/replace/${tag}${k}.jpg`,Buffer.from(r.data,'base64'))
  }
 }
 await shoot('a')
 await page.run(code+'\n;0')
 const result=await page.run(`(()=>{
  const {scene,city}=zv,kit=city.kit,t0=performance.now()
  const gone=ident.createReplacer(${JSON.stringify(list)}),before=zv.renderer.info.render.calls
  for(const f of kit?.fields||[])if(!/^tree_/.test(f.name)){f.update=()=>{};f.group.visible=false}
  scene.traverse(o=>{if(o.name==='Dressed houses'||o.name==='Residential garden tile')o.visible=false})
  const stats={...gone.take(scene)},ms=performance.now()-t0
  const t1=performance.now();gone.take(scene);const again=performance.now()-t1
  const left={},stay=[],shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};let on=0,all=0
  const empty=o=>{const g=o.geometry;return !!g&&(o.isInstancedMesh&&!o.count||!Math.min(g.drawRange.count,g.index?g.index.count:g.attributes.position?.count??0))}
  scene.traverse(o=>{if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite)||o.userData.cooked!==undefined||empty(o))return
   all++;const v=shown(o);if(v)on++
   const names=[];for(let p=o;p&&p!==scene;p=p.parent)if(p.name)names.push(p.name)
   const k=(v?'on  ':'off ')+(names.at(-1)||'(no name)').replace(/[0-9.,-]+/g,'#').slice(0,60)+' | '+[].concat(o.material).map(m=>m?.name||m?.type).join('+').slice(0,50);left[k]=(left[k]||0)+1
   if(v)stay.push([ident.describe(o),ident.identity(o),o.isInstancedMesh?o.count:1,[].concat(o.material).map(m=>m?.color?.getHexString?.()||'').join('+')])})
  globalThis.gone=gone
  return {stats,ms,again,left,on,all,before,stay,unmatched:gone.unmatched()}
 })()`)
 await page.sleep(1500)
 const {left,stay,unmatched,...rest}=result
 console.log(JSON.stringify(rest));console.log('draw calls',result.before,'to',await page.run('zv.renderer.info.render.calls'))
 for(const [k,n] of Object.entries(left).sort((a,b)=>b[1]-a[1]).slice(0,70))console.log(String(n).padStart(6),k)
 mkdirSync('.venv/replace',{recursive:true});writeFileSync('.venv/replace/left.json',JSON.stringify(result,null,1))
 await shoot('b')
 for(const m of page.messages.slice(0,12))console.log('page:',m.slice(0,240))
 const lost=result.stats.missing/list.length
 console.log(lost<.01?'PASS':'FAIL',`${result.stats.missing} of ${list.length} listed objects not found (${(lost*100).toFixed(1)} %)`)
 await page.close();process.exit(lost<.01?0:1)
}catch(error){console.error(error);await page.close();process.exit(1)}
