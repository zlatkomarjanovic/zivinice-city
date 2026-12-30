// The files of the public game, for the file host (see WEB-RELEASE.md).
//   node pack.cjs --world
// lays them out in ../Deliverables/Files: /a (named after their content), /t/<version> (the
// baked town), /tour (the released scroll tour) and /w (what the page needs to know), and
// writes the pins to public-world.json. Nothing is sent anywhere.
// ZV_STAGE=.venv/trial/ lays a trial out there, on top of the present Files, and touches neither
// Files nor public-world.json. bundle-walk.cjs and production.cjs know the same variable.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),{createHash}=require('node:crypto')
const HOST='https://zivinice-3d-files.zlatkomarjanovic-zm.workers.dev'
const local='../Deliverables/Local/a/',town=require('./engine/cook/where.cjs').city,trial=process.env.ZV_STAGE,out=trial||'../Deliverables/Files/',tour='.venv/live-old/tour/'
const NAME=/\/a\/([a-z0-9_.-]+-[0-9a-f]{16}\.[a-z0-9]+)/g
const sha=b=>createHash('sha256').update(b).digest('hex')
const walk=(dir,at='')=>fs.readdirSync(dir+at,{withFileTypes:true}).flatMap(e=>e.name[0]==='.'?[]:e.isDirectory()?walk(dir,at+e.name+'/'):[at+e.name])
// A second name for the same bytes, so the layout takes no room on the disk.
const link=(from,to)=>{fs.mkdirSync(path.dirname(to),{recursive:true});fs.rmSync(to,{force:true});try{fs.linkSync(from,to)}catch{fs.copyFileSync(from,to)}}
module.exports=function({payload,split,cooked,poleArt}){
 // Not public: the owner's drone pictures, the parcels and the notes. The interior of the
 // private house is only in the program and leaves it with __PRIVATE_HOME__=false.
 const {orbit,flight,lines,...open}=payload,city=cooked(),pole=poleArt()
 if(!city)throw Error('The baked town is not complete')
 // The materials and rooms are the same from one bake to the next, 312 of 314 MB in the last
 // two. Named after their content they stay in the browser and lie on the host only once.
 // engine/town.js looks here first.
 const files={},shared=[]
 for(const f of walk(town))if(/^(mat|rooms)\//.test(f)){
  const ext=path.extname(f),name='town-'+path.basename(f,ext).toLowerCase()+'-'+sha(fs.readFileSync(town+f)).slice(0,16)+ext
  files[f]='/a/'+name;shared.push([f,name])
 }
 const world=split({...open,flight:[],city:{...city,base:'/t/'+city.v+'/',files}})
 const text=JSON.stringify(world)
 if(/zivinice\.review\.device|Predsoblje|Radionica|orbit|MapReview/.test(text))throw Error('Private content in the public files')
 const names=new Set([...text.matchAll(NAME)].map(m=>m[1]).filter(n=>!n.startsWith('town-')));if(pole)names.add(pole.slice(3))
 for(const f of fs.readdirSync('.'))if(f.endsWith('.js')&&fs.statSync(f).isFile())for(const m of fs.readFileSync(f,'utf8').matchAll(NAME))names.add(m[1])
 // The people travel packed in one file that names theirs.
 for(const n of [...names])if(n.endsWith('.gz'))for(const m of z.gunzipSync(fs.readFileSync(local+n)).toString('latin1').matchAll(NAME))names.add(m[1])
 // Stage beside the last release so active sessions keep their versioned tiles.
 if(fs.existsSync(out))throw Error('Move the previous Files folder aside before staging')
 const prior=trial?'../Deliverables/Files/':'../Deliverables/Files-previous/',before=trial?'public-world.json':prior+'public-world.json'
 if(fs.existsSync(before)){
  const prev=JSON.parse(fs.readFileSync(before,'utf8'))
  const old=JSON.parse(z.gunzipSync(fs.readFileSync(prior+prev.world.url)))
  const root='t/'+old.city.v+'/'
  if(!/^[a-f0-9]{16}$/.test(old.city.v))throw Error('Bad previous tile id')
  for(const f of walk(prior+root))link(prior+root+f,out+root+f)
  // Only what the last release asks for. Files of older ones would add up to the limit of 20,000.
  const page=['/w/'+path.basename(prev.world.url),...Object.keys(prev.cdn||{}).map(f=>'/w/'+f)],held=new Set(prev.pole?[prev.pole.slice(3)]:[])
  const read=b=>{for(const m of b.toString('latin1').matchAll(NAME))held.add(m[1])}
  for(const f of page){link(prior+f,out+f);const b=fs.readFileSync(prior+f);read(/\.(gz|dat)$/.test(f)?z.gunzipSync(b):b)}
  for(const n of [...held])if(n.endsWith('.gz')&&fs.existsSync(prior+'a/'+n))read(z.gunzipSync(fs.readFileSync(prior+'a/'+n)))
  // Models that travel in one batch and their single files are both named in the world file.
  for(const n of held)if(fs.existsSync(prior+'a/'+n))link(prior+'a/'+n,out+'a/'+n);else console.warn('Not in the last release either: '+n)
 }
 for(const n of names)link(local+n,out+'a/'+n)
 for(const [f,n] of shared)link(town+f,out+'a/'+n)
 const tiles=walk(town).filter(f=>!files[f]);for(const f of tiles)link(town+f,out+'t/'+city.v+'/'+f)
 const kept=JSON.parse(fs.existsSync('public-world.json')?fs.readFileSync('public-world.json','utf8'):'{}').tour||{}
 if(fs.existsSync(tour))for(const f of walk(tour))if(!['world.html','igra/index.html'].includes(f)){const b=fs.readFileSync(tour+f);kept[f]={bytes:b.length,sha256:sha(b)}}
 for(const f in kept)link(tour+f,out+'tour/'+f)
 // Small lists the program imports from ../Assets, which is not in Git.
 fs.mkdirSync('public-data',{recursive:true})
 for(const f of ['Street/road-overrides.json','Street/road-scraps.json','Street/road-lines.json','Sound/voices.json'])fs.copyFileSync('../Assets/'+f,'public-data/'+path.basename(f))
 const packed=z.gzipSync(text,{level:9}),url='/w/world-'+sha(packed).slice(0,16)+'.gz'
 fs.mkdirSync(out+'w',{recursive:true});fs.writeFileSync(out+url,packed)
 const always=['a','t','w','tour'].map(d=>'/'+d+'/*\n  Cache-Control: public, max-age=31536000, immutable\n').join('')
 // The raw pictures for the card shrink by half on the way (atlas pages to 14 percent), but
 // Cloudflare only compresses the types of its list. Serialized binary data is one of them.
 const packable=['a','t'].map(d=>'/'+d+'/*.bin\n  Content-Type: application/x-protobuf\n').join('')
 fs.writeFileSync(out+'_headers','/*\n  Access-Control-Allow-Origin: *\n  X-Content-Type-Options: nosniff\n  X-Robots-Tag: noindex\n'+always+packable)
 fs.writeFileSync(trial?out+'public-world.json':'public-world.json',JSON.stringify({host:HOST,world:{url,bytes:packed.length,sha256:sha(packed)},pole,tour:kept},null,1)+'\n')
 const all=walk(out),big=all.map(f=>[fs.statSync(out+f).size,f]).sort((a,b)=>b[0]-a[0])
 if(big[0][0]>25*1024*1024)throw Error('Too large for the file host: '+big[0]);if(all.length>20000)throw Error('Too many files')
 console.log(all.length,'files',(big.reduce((n,b)=>n+b[0],0)/1e6).toFixed(0)+' MB, largest',(big[0][0]/1e6).toFixed(1)+' MB',big[0][1])
}
