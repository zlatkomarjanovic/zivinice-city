// Index verified portable files. Never include absolute source paths.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const root=process.argv[2]||'models'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const art=new Map(readdirSync('game/art/signs').filter(n=>n.endsWith('.png')).map(n=>[sha(readFileSync('game/art/signs/'+n)),parseInt(n)]))
const files=[]
function scan(folder=''){
 for(const entry of readdirSync(join(root,folder),{withFileTypes:true})){
  const path=folder+entry.name
  if(entry.isDirectory()){scan(path+'/');continue}
  if(!path.endsWith('.glb'))continue
  const data=readFileSync(join(root,path)),end=20+data.readUInt32LE(12)
  if(data.length>=100*1024*1024)throw Error('Split '+path)
  const g=JSON.parse(data.toString('utf8',20,end))
  const meta=JSON.stringify(g)
  if(/Bosanska A|predsoblje|kućni prag|private.home|\b[A-Z]:[\\/]|file:\/\/|\/Users\//i.test(meta))throw Error('Review '+path)
  const signs=new Set()
  for(const image of g.images||[]){
   const view=g.bufferViews[image.bufferView]
   const off=end+8+(view.byteOffset||0)
   const id=art.get(sha(data.subarray(off,off+view.byteLength)))
   if(id)signs.add(id)
  }
  files.push({path,bytes:data.length,sha256:sha(data),meshes:g.meshes.length,images:g.images?.length||0,
   clips:g.animations?.map(c=>c.name),requires:g.extensionsRequired,
   art:signs.size?[...signs].sort((a,b)=>a-b):undefined})
 }
}
scan()
files.sort((a,b)=>a.path<b.path?-1:1)
const refs=new Set(files.flatMap(f=>f.art||[]))
const bytes=files.reduce((a,b)=>a+b.bytes,0)
writeFileSync(join(root,'catalog.json'),JSON.stringify({version:1,units:'metres',up:'Y',bytes,files},null,1)+'\n')
console.log({models:files.length,bytes,signs:refs.size,unmatched:[...art.values()].filter(n=>!refs.has(n))})
