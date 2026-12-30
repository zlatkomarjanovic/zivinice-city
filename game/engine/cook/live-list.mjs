// What does the game still draw itself, next to the tiles? With triangles and draw calls per module.
//   node engine/cook/live-list.mjs                 the working copy: what the next cook would leave live
//   node engine/cook/live-list.mjs --mode=tiles    the streamed town: what is really drawn twice or live now
//   --all  also what a rule of the cook keeps live (vehicles, people, plants, water)   --fresh  build first
//   --json=.venv/replace/live.json   every row
// Asks the shared copy on port 8771, starts nothing. MARKED means userData.live of a module: right for doors,
// things of a season and things that move, wrong for a thing that stands still. "mirno" stands still:
// neither its place nor its geometry nor its material changed in 5 seconds and between day and night.
import {writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {owners,ask} from './owners.mjs'
import {RULES} from './export.js'
import {STAYS} from '../live-rules.js'
const flag=(n,d='')=>{const a=process.argv.find(v=>v.startsWith('--'+n+'='));return a?a.slice(n.length+3):process.argv.includes('--'+n)?'1':d}
const mode=flag('mode','near')
const code=`(async()=>{
 const {scene,T}=zv,list=[],town=zv.city?.town,own=o=>{for(let p=o;p;p=p.parent)if(p===town?.city?.root)return true;return false},s=new T.Sphere(),v=new T.Vector3()
 scene.updateMatrixWorld(true)
 const mats=o=>[].concat(o.material).filter(Boolean)
 const sig=o=>{const g=o.geometry,p=g?.attributes?.position;return [o.matrixWorld.elements.map(v=>Math.round(v*1e3)).join(),g?.id,p?.version,g?.drawRange.count,o.isInstancedMesh?o.count+'/'+o.instanceMatrix.version:'',mats(o).map(m=>[m.id,m.color?.getHex?.(),m.emissive?.getHex?.(),Math.round((m.emissiveIntensity||0)*100),Math.round(m.opacity*100),m.map?.id].join()).join(';')].join('|')}
 scene.traverse(o=>{
  if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite)||o.userData.cooked!==undefined||own(o))return
  const g=o.geometry,n=g?.index?g.index.count:g?.attributes?.position?.count||0,m=mats(o);if(!g||!n||o.isInstancedMesh&&!o.count)return
  const names=[];let live=false,said='',tiled=false,gone=false,on=true,far=false
  for(let p=o;p&&p!==scene;p=p.parent){if(p.name)names.push(p.name);live||=!!p.userData.live;if(typeof p.userData.live==='string')said||=p.userData.live;tiled||=!!p.userData.tiled;gone||=!!(p.userData.retired||p.userData.replaced);on&&=p.visible;if(p.parent?.isLOD&&p.parent.levels.findIndex(l=>l.object===p)>0)far=true}
  if(o.isInstancedMesh){o.computeBoundingSphere();s.copy(o.boundingSphere)}else{if(!g.boundingSphere)g.computeBoundingSphere();s.copy(g.boundingSphere)}
  s.applyMatrix4(o.matrixWorld)
  list.push({o,sig:sig(o),r:{names,live,said,tiled,gone,on,far,tris:Math.round(Math.min(n,g.drawRange.count)/3)*(o.isInstancedMesh?o.count:1),calls:Array.isArray(o.material)?Math.max(1,g.groups.length):1,x:Math.round(s.center.x),z:Math.round(s.center.z),y:Math.round(s.center.y),size:Math.round(s.radius),
   kind:o.isSkinnedMesh?'ljudi':o.isPoints||o.isSprite?'efekat':o.isLine||o.isLineSegments?'linija':m.some(m=>m.isShaderMaterial||m.blending===T.AdditiveBlending||m.colorWrite===false)?'vlastiti shader':g.isInstancedBufferGeometry?'vlastite instance':m.some(m=>/^water$/.test(m.userData?.matsKey||''))?'voda':'',
   glass:m.some(m=>m.transparent&&m.opacity<.99),night:Object.hasOwn(o,'onBeforeRender')}})})
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),was=zv.city?.minutes
 await wait(5000);for(const q of list)q.r.moves=q.sig!==sig(q.o)
 zv.changeTime(1380,true);await wait(1200);for(const q of list)q.r.dark=!q.r.moves&&q.sig!==sig(q.o)
 zv.changeTime(780,true);await wait(300)
 return {rows:list.map(q=>q.r),calls:zv.renderer.info.render.calls,town:town?.report?.()?.replaced||null}
})()`
const made=owners(),{rows,calls,town}=await ask(code,{mode,fresh:!!flag('fresh'),port:+flag('port','8771')})
for(const r of rows){
 r.module=made.module(r.names);const all=r.names.join(' < ')
 const rule=RULES.find(([w,n,kind])=>kind!=='skip'&&(!w||w.test(r.module))&&(!n||n.test(all)))
 r.reason=!r.live?'':r.said||r.names.map(n=>STAYS.find(s=>s[0].test(n))?.[1]).find(Boolean)||''
 r.why=r.live?'OZNACENO':r.gone?'povuceno':r.kind||(rule?rule[3]:'')||(r.moves?'krece se':'')||'STATICNO'
}
const sum=l=>[l.length,l.reduce((s,r)=>s+r.calls,0),l.reduce((s,r)=>s+r.tris,0)],n=v=>String(v).padStart(9)
const table=(title,l,by)=>{
 if(!l.length)return
 const [c,d,t]=sum(l);console.log(`\n${title}: ${c} objekata, ${d} crtanja, ${t} trouglova\n   objekata  crtanja trouglova`)
 const m=new Map();for(const r of l){const k=by(r);(m.get(k)||m.set(k,[]).get(k)).push(r)}
 for(const [k,l] of [...m].sort((a,b)=>sum(b[1])[2]-sum(a[1])[2]).slice(0,+flag('top','90'))){const q=l[0];console.log(n(l.length)+n(sum(l)[1])+n(sum(l)[2]),k,`(${q.x},${q.z})`)}
}
const what=r=>`${r.module||'?'}  ${(r.names.at(-1)||'bez imena').slice(0,60)}${r.names.length>1?' > '+r.names[0].slice(0,40):''}  ${r.moves?'krece se':r.dark?'noc/dan':'mirno'}${r.tiled?' tiled':''}${r.glass?' providno':''}${r.on?'':' nevidljivo'}`
console.log(`${mode}: ${rows.length} objekata izvan tilova, ${calls} crtanja u zadnjoj slici`+(town?`, zamijenjeno ${town.taken} od ${town.listed}, bez para ${town.missing}`:''))
table('OZNACENO userData.live bez razloga, a mirno: '+(mode==='tiles'?'uz stari Koch crta se zivo':'novi Koch ga uzima u tilove'),rows.filter(r=>r.why==='OZNACENO'&&!r.reason&&!r.moves),what)
table('OZNACENO bez razloga, a krece se: ostaje zivo',rows.filter(r=>r.why==='OZNACENO'&&!r.reason&&r.moves),what)
table('OZNACENO s razlogom: ostaje zivo',rows.filter(r=>r.why==='OZNACENO'&&r.reason),r=>r.reason+'  '+what(r))
if(mode==='tiles')table('STATICNO, a nije u tilovima (promijenjeno poslije kuhanja: dupli prikaz)',rows.filter(r=>r.why==='STATICNO'&&r.on),what)
else console.log('\nSTATICNO (ide u tilove):',sum(rows.filter(r=>r.why==='STATICNO')).join(' / '),'objekata / crtanja / trouglova')
if(flag('all'))table('zivo po pravilu kuhanja',rows.filter(r=>!['OZNACENO','STATICNO','povuceno'].includes(r.why)),r=>r.why+'  '+(r.module||'?'))
const file=flag('json','.venv/replace/live-'+mode+'.json');mkdirSync(dirname(file),{recursive:true});writeFileSync(file,JSON.stringify(rows));console.log('\nsvi redovi:',file)
