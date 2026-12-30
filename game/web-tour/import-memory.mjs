// Read-only inventory: node web-tour/import-memory.mjs <Memories.zip>
// Import only reviewed photos: append a selection JSON filename. Example:
// [{"id":"123456","stop":"Vodotoranj Konjuh","title":"Konjuh","year":1980}]
// Never infer a date from the upload time, or a location from Facebook alt text.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {unzipSync} from 'three/addons/libs/fflate.module.js'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const [, ,archive,selection]=process.argv
assert(archive,'Navedi putanju do izvoza Zivinice-*.zip')
const base=fileURLToPath(new URL('./',import.meta.url)),dir=path.join(base,'memory')
const names=new Set([...fs.readFileSync(path.join(base,'tour.js'),'utf8').matchAll(/^\s*\['([^']+)'\s*,/gm)].map(m=>m[1]))
const bytes=fs.readFileSync(archive)
function extract(file,max){
 const data=unzipSync(bytes,{filter:e=>e.name===file&&e.originalSize>0&&e.originalSize<=max})[file]
 assert(data,'Nedostaje ili je prevelik fajl '+file)
 return Buffer.from(data)
}
const metadata=JSON.parse(extract('Izvori.json',4*1024*1024).toString('utf8').replace(/^\uFEFF/,''))
const byId=new Map(metadata.filter(row=>!row.duplikat&&row.file).map(row=>[String(row.id),row]))
assert(byId.size,'Izvoz ne sadrži jedinstvene fotografije')
if(!selection){
 for(const [id,row] of byId)console.log(id,row.file,row.opis||'')
}else{
 const selected=JSON.parse(fs.readFileSync(selection,'utf8').replace(/^\uFEFF/,''))
 assert(Array.isArray(selected)&&selected.length>0)
 const target=path.join(dir,'points.json')
 const points=JSON.parse(fs.readFileSync(target,'utf8'))
 const seen=new Set()
 const output=[]
 for(const {id,stop,title,year} of selected){
  const row=byId.get(String(id))
  assert(row&&/^Fotografije\/\d+\.(?:jpe?g|png|webp)$/i.test(row.file),'Nepoznata fotografija '+id)
  assert(names.has(stop)&&!seen.has(stop),'Nepoznata ili ponovljena tačka '+stop)
  seen.add(stop)
  assert(Number.isInteger(year)&&year>=1800&&year<=new Date().getFullYear())
  assert(typeof title==='string'&&title.trim().length>0&&title.length<=120)
  const src=new URL(row.src)
  assert(src.protocol==='https:'&&/(^|\.)facebook\.com$/i.test(src.hostname)&&!src.username&&!src.password)
  const raw=extract(row.file,32*1024*1024)
  const hash=b=>createHash('sha256').update(b).digest('hex')
  assert.equal(hash(raw),row.sha256,'Pogrešan SHA-256 za '+id)
  const photo=await sharp(raw,{limitInputPixels:50000000}).rotate().resize({width:2048,height:1536,fit:'inside',withoutEnlargement:true}).webp({quality:89}).toBuffer()
  const file=hash(photo).slice(0,20)+'.webp'
  output.push({file,photo})
  const point={stop,file,title:title.trim(),year,source:src.href}
  const i=points.findIndex(p=>p.stop===stop)
  if(i<0)points.push(point)
  else points[i]=point
 }
 for(const {file,photo} of output)fs.writeFileSync(path.join(dir,file),photo)
 fs.writeFileSync(target+'.tmp',JSON.stringify(points,null,2)+'\n')
 fs.renameSync(target+'.tmp',target)
 console.log(output.length+' fotografija, ukupno '+points.length+' tačaka')
}
