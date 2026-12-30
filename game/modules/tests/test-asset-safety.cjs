// Offline only. From Source run node test-asset-safety.cjs with the same ZV_STAGE,
// ZV_OUT and ZV_FILES as production.cjs. Never import or execute the served code.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const root=path.resolve(process.env.ZV_STAGE||'../Deliverables/Files')
const site=path.resolve(process.env.ZV_OUT|| (fs.existsSync('web-tour/public/world.html')?'web-tour/public':'.venv/site7'))
const pins=JSON.parse(fs.readFileSync(process.env.ZV_STAGE?path.join(root,'public-world.json'):'public-world.json'))
const host=process.env.ZV_FILES||pins.host
assert.match(host,/^(?:https:\/\/zivinice-3d-files\.zlatkomarjanovic-zm\.workers\.dev|http:\/\/(?:127\.0\.0\.1|localhost):\d+)$/)
const sha=b=>createHash('sha256').update(b).digest('hex')
const unzip=b=>z.gunzipSync(b,{maxOutputLength:128*1024*1024})
const types={a:'jpg webp m4a bin wasm js json gz',t:'json gz zt bin',w:'dat gz js webp',
 tour:'html css js dat ttf txt webp png',site:'html css js dat ttf woff2 txt webp png jpg'}
const files=new Map(),counts={},refs=new Set(),tileHashes=new Map()
let bytes=0,models=0
function reference(s){
 assert.equal(typeof s,'string')
 if(s.startsWith(host+'/'))s=s.slice(host.length)
 assert.match(s,/^\/(?:a|w|t|tour)\/[\w./-]+(?:\?v=[a-f0-9]{16})?$/)
 assert(!s.includes('..')&&!s.includes('//'),s)
 const key=s.split('?')[0].slice(1)
 refs.add(key)
 return key
}
function inspect(data,model=false){
 if(!data||typeof data!=='object')return
 for(const [k,v] of Object.entries(data)){
  // All baked models must be self-contained, including extension objects.
  if(/^uri$/i.test(k)||model&&/^(url|src|href)$/i.test(k))throw Error('Unexpected embedded resource '+k)
  if(typeof v==='string'&&(/^(url|src|href)$/i.test(k)||/^\/(?:a|w|tour)\//.test(v)))reference(v)
  if(typeof v==='object')inspect(v,model)
 }
}
function glb(b){
 assert.equal(b.toString('latin1',0,4),'glTF')
 assert.equal(b.readUInt32LE(4),2)
 assert.equal(b.readUInt32LE(8),b.length)
 assert.equal(b.toString('latin1',16,20),'JSON')
 const end=20+b.readUInt32LE(12)
 assert(end<=b.length&&end%4===0)
 const doc=JSON.parse(b.toString('utf8',20,end))
 assert.equal(doc.asset.version,'2.0')
 inspect(doc,true)
 if(end<b.length){
  assert.equal(b.toString('latin1',end+4,end+8),'BIN\0')
  assert.equal(end+8+b.readUInt32LE(end),b.length)
 }
 models++
}
function packed(b){
 const kind=b.toString('latin1',0,4)
 if(kind==='glTF')glb(b)
 if(kind==='ZVP1'||kind==='ZVT1'){
  const end=8+b.readUInt32LE(4)
  assert(end<=b.length)
  inspect(JSON.parse(b.toString('utf8',8,end)),true)
 }
 return kind
}
function media(key,b,ext){
 assert(b.length>0,'empty file')
 const head=b.subarray(0,12).toString('hex')
 assert(!/^(?:4d5a|7f454c46|504b0304)/.test(head),'unexpected executable or ZIP header')
 switch(ext){
  case 'jpg': assert(head.startsWith('ffd8ff')&&b.readUInt16BE(b.length-2)===0xffd9);break
  case 'png': assert(head.startsWith('89504e470d0a1a0a')&&b.toString('latin1',b.length-8,b.length-4)==='IEND');break
  case 'webp':
   assert.equal(b.toString('latin1',0,4),'RIFF')
   assert.equal(b.readUInt32LE(4)+8,b.length)
   assert.match(b.toString('latin1',8,16),/^WEBPVP8[ LX]$/)
   break
  case 'm4a': assert.equal(b.toString('latin1',4,12),'ftypM4A ');break
  case 'woff2': {
   assert.match(key,/^site\/geist-latin(?:-ext)?-wght-normal\.woff2$/)
   assert.equal(b.toString('ascii',0,4),'wOF2')
   assert.equal(b.readUInt32BE(8),b.length)
   assert(b.readUInt16BE(12)>0&&b.readUInt16BE(14)===0)
   assert(b.readUInt32BE(16)<4*1024*1024&&b.readUInt32BE(20)<=b.length-48)
   const digest=key.includes('-ext-')?'e97e0db85896722435b3691a5947a0f8e9699b103a1c62fd007d8b991f7dcb89':'3e202996e48d06daec2a1e70414902897107df770d6330c4c599190fa3fa9831'
   assert.equal(sha(b),digest)
   break
  }
  case 'ttf': assert.equal(b.readUInt32BE(),65536);break
  case 'wasm': assert(head.startsWith('0061736d01000000'));break
  case 'json': inspect(JSON.parse(b));break
  case 'dat':
   if(key.startsWith('tour/flight-models')){
    let i=4+b.readUInt32LE()
    for(const [,size] of JSON.parse(b.toString('utf8',4,i))){
     assert(Number.isSafeInteger(size)&&size>0)
     assert(['GZV1','glTF'].includes(packed(unzip(b.subarray(i,i+size)))))
     i+=size
    }
    assert.equal(i,b.length)
    break
   }
   // Ordinary tour packs and game catalogues are gzip.
  case 'gz': case 'zt': {
   // Walk batches concatenate gzip members. Check each member using its
   // compressed offset, since gunzip alone would concatenate the models.
   if(bundles.has(key)){
    let at=0
    for(const [,start,size] of bundles.get(key)){
     assert.equal(start,at)
     at+=size
     assert(['glTF','ZVP1'].includes(packed(unzip(b.subarray(start,at)))))
    }
    assert.equal(at,b.length)
    break
   }
   const raw=unzip(b),kind=packed(raw)
   if(ext==='zt')assert.equal(kind,'ZVT1')
   if(key.startsWith('t/'))tileHashes.set(key,sha(raw).slice(0,12))
   if(key.startsWith('a/')&&ext==='gz'&&(raw[0]===123||raw[0]===91))inspect(JSON.parse(raw))
   break
  }
  // Raw atlas/mesh buffers and web code have no common magic. Check their
  // content addresses or release pins when supplied, without executing them.
 }
}
function walk(dir,prefix=''){
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const key=prefix+e.name,file=path.join(dir,e.name)
  assert(!e.isSymbolicLink()&&/^[\w.-]+$/.test(e.name)&&!e.name.includes('..'),key)
  if(e.isDirectory()){walk(file,key+'/');continue}
  assert(e.isFile(),key)
  if(key==='_headers'||key==='public-world.json')continue
  const group=key.split('/')[0],ext=path.extname(key).slice(1)
  assert(types[group]?.split(' ').includes(ext),'Unexpected file '+key)
  const b=fs.readFileSync(file),hash=sha(b)
  if(group==='a'||group==='w')assert(key.endsWith('-'+hash.slice(0,16)+'.'+ext),'Content address mismatch '+key)
  try{media(key,b,ext)}catch(err){throw Error(key+': '+err.message,{cause:err})}
  files.set(key,{hash,size:b.length})
  bytes+=b.length
  counts[ext]=(counts[ext]||0)+1
 }
}
function checkPin(key,p){
 const f=files.get(key)
 assert(f,'Missing '+key)
 assert.equal(f.hash,p.sha256,key)
 if(p.bytes!==undefined)assert.equal(f.size,p.bytes,key)
}
const bundles=new Map()
for(const name of fs.readdirSync(path.join(root,'w'),{withFileTypes:true})){
 if(!name.isFile()||!name.name.endsWith('.gz'))continue
 const index=JSON.parse(unzip(fs.readFileSync(path.join(root,'w',name.name))))
 for(const batch of index.kitBundles||[])bundles.set(reference(batch.url),batch.rows)
}
walk(root)
walk(site,'site/')
if(counts.woff2){
 assert.equal(counts.woff2,2)
 checkPin('site/Geist-OFL.txt',{sha256:'6a873c900f584109b13ae0aaf81d6e3cf0a68751a216b03f7b6c68d547057bb4'})
}
for(const p of [pins.world,pins.tileIndex])checkPin(reference(p.url),p)
for(const [name,p] of Object.entries(pins.tour))checkPin('tour/'+name,p)
for(const [name,sha256] of Object.entries(pins.cdn))checkPin('w/'+name,{sha256})
reference(pins.pole)
const world=JSON.parse(unzip(fs.readFileSync(path.join(root,pins.world.url))))
inspect(world)
for(const value of Object.values(world.kit))if(typeof value==='string')glb(unzip(Buffer.from(value,'base64')))
assert.match(world.city.v,/^[a-f0-9]{16}$/)
assert.equal(world.city.base,'/t/'+world.city.v+'/')
assert.equal(pins.tileIndex.url,world.city.base+'city.json')
const city=JSON.parse(fs.readFileSync(path.join(root,pins.tileIndex.url)))
for(const row of [...city.tiles,city.protos,city.lines,city.solid]){
 const key=reference(world.city.base+row.file),f=files.get(key)
 assert.equal(f?.size,row.bytes,key)
 assert.equal(row===city.solid?f.hash.slice(0,12):tileHashes.get(key),row.hash,key)
}
const html=fs.readFileSync(path.join(site,'world.html'),'utf8')
assert(html.includes('window.ZV_HOST='+JSON.stringify(host)),'Wrong file host')
for(const [,url] of html.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)="([^"]+)"/gi)){
 if(url===host)continue
 if(url.startsWith(host+'/'))reference(url)
 else assert(/^\/[\w.-]+$/.test(url)&&files.has('site'+url),'Unexpected page asset '+url)
}
for(const key of refs)assert(files.has(key),'Missing '+key)
assert(models>0&&counts.zt&&counts.m4a&&counts.webp)
console.log({site,root,files:files.size,bytes,models,references:refs.size,counts})
