// Apply after pack.cjs --world, before production.cjs --stage-cdn.
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const at=process.env.ZV_STAGE?require('node:path').resolve(process.env.ZV_STAGE):'../Deliverables/Files',base=at
const list=process.env.ZV_STAGE?at+'/public-world.json':'public-world.json',pins=JSON.parse(fs.readFileSync(list,'utf8'))
const world=JSON.parse(z.gunzipSync(fs.readFileSync(base+pins.world.url)))
function write(dir,name,b){
 const sha256=hash(b),url='/'+dir+'/'+name+'-'+sha256.slice(0,16)+'.gz'
 if(!fs.existsSync(base+url))fs.writeFileSync(base+url,b)
 assert.equal(hash(fs.readFileSync(base+url)),sha256)
 return {url,bytes:b.length,sha256}
}
let rows=[],chunks=[],bytes=0,n=0
world.kitBundles=[]
function flush(){
 if(!bytes)return
 const data=Buffer.concat(chunks),group=write('a','walk',data)
 for(const [key,start,len] of rows){
  const file=world.packed.kit[key]||world.kit[key]
  assert(data.subarray(start,start+len).equals(fs.readFileSync(base+file.url)))
  n++
 }
 world.kitBundles.push({...group,rows})
 rows=[];chunks=[];bytes=0
}
for(const key of Object.keys(world.kit)){
 const item=world.packed?.kit?.[key]||world.kit[key]
 if(!item?.url||item.bytes>2500000)continue
 const b=fs.readFileSync(base+item.url)
 assert.equal(b.length,item.bytes)
 if(bytes+b.length>3800000)flush()
 rows.push([key,bytes,b.length]);chunks.push(b);bytes+=b.length
}
flush()
if(process.argv[2]){
 const list=JSON.parse(fs.readFileSync(process.argv[2]))
 assert(list.programs.length&&list.lines.length)
 for(const p of list.programs)p.m=4
 require('./engine/program-age.cjs').mark(list)
 world.programs=write('a','programs',z.gzipSync(JSON.stringify(list),{level:9}))
}
pins.world=write('w','world',z.gzipSync(JSON.stringify(world),{level:9}))
fs.writeFileSync(list,JSON.stringify(pins,null,1)+'\n')
console.log(n,'models in',world.kitBundles.length,'lossless batches')
