// Applies the rules of export.js to a finished dump, so that a rule that was added after
// the bake needs no new bake: what is live now leaves the dump and the list of replaced
// objects, and stands in the game as its module builds it.
//   node engine/cook/rules.mjs [--raw=<dir>] [--dry]
// Materials, textures and geometries keep their numbers, so a material table and an
// atlas that exist already stay valid. A second run changes nothing.
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {RULES} from './export.js'
import where from './where.cjs'

// House parts and gardens are in the dump although their pools are skipped: their own bake
// functions put them there. So only live rules count, and those for objects without a real owner.
export const verdict=(owner,names,rules=RULES)=>{const r=rules.find(([w,n])=>(!w||w.test(owner))&&(!n||n.test(names)));return r&&(r[2]==='live'||owner==='engine/branches.js')?r:null}
// Rows of replaced.txt: identity, owner, "kind|names|materials|...", names joined by "<".
export function sift(scene,gone,words,rules=RULES){
 const out={...scene},dropped=[]
 for(const k of ['meshes','sets'])out[k]=scene[k].filter(o=>{const r=verdict(o.owner+'.js',o.name,rules);if(r)dropped.push([o.path,o.owner,o.name,r[3]]);return !r})
 const left=words.filter(w=>{const [,owner,text='']=w.split('\t');return !verdict(owner,(text.split('|')[1]||'').replaceAll('<',' < '),rules)})
 const list=left.map(w=>w.split('\t')[0]).sort()
 // An object with several materials is several rows of the dump but one path.
 const paths=[...new Map(dropped.map(d=>[d[0],d])).values()]
 out.live=[...scene.live,...paths.map(d=>d[0])];out.liveWhy=[...scene.liveWhy,...paths]
 return {scene:out,gone:{...gone,list},words:left,dropped}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.chdir(fileURLToPath(new URL('../..',import.meta.url)))
 const raw=process.argv.find(a=>a.startsWith('--raw='))?.slice(6)||where.raw,read=f=>readFileSync(raw+'/'+f,'utf8')
 const scene=JSON.parse(read('scene.json')),gone=JSON.parse(read('replaced.json')),words=read('replaced.txt').split('\n').filter(Boolean)
 if(gone.source!==scene.source.hash||words.length!==gone.list.length)throw Error('replaced.json, replaced.txt and scene.json do not belong together')
 const r=sift(scene,gone,words),by=new Map()
 for(const [,o,n,w] of r.dropped){const k=[o,n.slice(0,60),w].join(' | ');by.set(k,(by.get(k)||0)+1)}
 for(const [k,n] of by)console.log(String(n).padStart(5),k)
 console.log(`${r.dropped.length} rows of the dump and ${gone.list.length-r.gone.list.length} of ${gone.list.length} replaced objects are live now`)
 if(r.dropped.length&&!process.argv.includes('--dry')){
  const put=(f,t)=>{writeFileSync(raw+'/'+f+'.part',t);renameSync(raw+'/'+f+'.part',raw+'/'+f)}
  put('replaced.txt',r.words.join('\n'));put('replaced.json',JSON.stringify(r.gone));put('scene.json',JSON.stringify(r.scene))
 }
}
