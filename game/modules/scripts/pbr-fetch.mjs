// Fetches the CC0 surface scans and prepares the classic texture sets.
//   node pbr-fetch.mjs            fetch what is missing, rebuild both indexes
//   node pbr-fetch.mjs --check    list entries and what is on disk
//   node pbr-fetch.mjs --only=a,b fetch or rebuild only these names
//
// Two lists, one library:
//   engine/materials/scans.json  every scan of the engine. Each one gets a folder
//     ../Assets/PBR/scans/<name>/ with the untouched maps of the source
//     (col, nor in OpenGL convention, rough, ao, metal, hgt). The cook reads them.
//   pbr-sources.json             the texture sets of the classic renderer, packed as
//     ../Assets/PBR/<key>_{col,nor,arm}.jpg and embedded by pack.cjs. An entry with
//     "scan" is made from the engine library and graded to the mean of the scan it
//     replaces ("grade"), so every wall that was tuned over the old one keeps its
//     brightness while the pattern becomes what the key says.
//
// Source ids: "polyhaven:<asset id>" (https://polyhaven.com) or "ambientcg:<AssetId>"
// (https://ambientcg.com), both CC0 throughout; the licence pages are read once per
// run and the date goes into the index. Downloads land in a folder of their own per
// asset under ../Assets/PBR/_download, are read as data and never executed.
import {readFileSync,writeFileSync,existsSync,mkdirSync,statSync,readdirSync} from 'node:fs'
import {inflateRawSync} from 'node:zlib'
import sharp from 'sharp'
import {LIN,encode,heal} from './engine/cook/scan-tools.mjs'
const dir='../Assets/PBR/',agent={'User-Agent':'pbr-fetch/1.0'}
const scans=JSON.parse(readFileSync('engine/materials/scans.json','utf8'))
const sources=JSON.parse(readFileSync('pbr-sources.json','utf8'))
const check=process.argv.includes('--check'),only=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',')
const wanted=name=>!only||only.includes(name)
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const get=async url=>{
 for(let tries=0;;tries++){
  const r=await fetch(url,{headers:agent})
  if(r.ok)return Buffer.from(await r.arrayBuffer())
  if(tries>2||r.status<429)throw Error(r.status+' '+url)
  await wait(4000*(tries+1))
 }
}
// ambientCG ships zipped JPG sets. Members are read by position from the central
// directory into memory; their names are only compared, never used as paths.
function unzip(buf){
 const out={};let p=buf.lastIndexOf(Buffer.from([0x50,0x4b,5,6]))
 const n=buf.readUInt16LE(p+10);p=buf.readUInt32LE(p+16)
 for(let i=0;i<n;i++){
  const method=buf.readUInt16LE(p+10),size=buf.readUInt32LE(p+20),nameLen=buf.readUInt16LE(p+28),extra=buf.readUInt16LE(p+30),comment=buf.readUInt16LE(p+32),at=buf.readUInt32LE(p+42)
  const name=buf.toString('utf8',p+46,p+46+nameLen)
  const start=at+30+buf.readUInt16LE(at+26)+buf.readUInt16LE(at+28),raw=buf.subarray(start,start+size)
  out[name]=method?inflateRawSync(raw):raw
  p+=46+nameLen+extra+comment
 }
 return out
}
const parts=['col','nor','rough','ao','metal','hgt']
async function fetchScan(name,d){
 const [site,id]=d.source.split(':'),res=d.res||'1k',box=dir+'_download/'+site+'_'+id+'/',out=dir+'scans/'+name+'/'
 mkdirSync(box,{recursive:true});mkdirSync(out,{recursive:true})
 const maps={}
 if(site==='polyhaven'){
  const api=JSON.parse((await get('https://api.polyhaven.com/files/'+id)).toString())
  const pick={col:['Diffuse','diff','col_01','col_1','Color','coll1','col1'],nor:['nor_gl'],rough:['Rough'],ao:['AO'],metal:['Metal'],hgt:['Displacement']}
  for(const k of parts){
   const url=pick[k].map(n=>api[n]?.[res]?.jpg?.url).find(Boolean)
   if(!url||!url.startsWith('https://dl.polyhaven.org/'))continue
   const file=box+k+'.jpg'
   if(!existsSync(file)){await wait(250);writeFileSync(file,await get(url))}
   maps[k]=readFileSync(file)
  }
 }else if(site==='ambientcg'){
  const file=box+id+'_'+res.toUpperCase()+'-JPG.zip'
  if(!existsSync(file)){await wait(900);writeFileSync(file,await get('https://ambientcg.com/get?file='+id+'_'+res.toUpperCase()+'-JPG.zip'))}
  const zip=unzip(readFileSync(file)),find=s=>Object.entries(zip).find(([k])=>k.endsWith('_'+s+'.jpg'))?.[1]
  const pick={col:'Color',nor:'NormalGL',rough:'Roughness',ao:'AmbientOcclusion',metal:'Metalness',hgt:'Displacement'}
  for(const k of parts){const b=find(pick[k]);if(b)maps[k]=b}
 }else if(site==='own')throw Error('drawn by '+id+', run that script')
 else throw Error('unknown source')
 if(!maps.col||!maps.nor)throw Error('missing maps')
 for(const [k,b] of Object.entries(maps))writeFileSync(out+k+'.jpg',b)
}
const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
const srgb=v=>255*encode(v)
// Linear mean colour of an image, the value a tint is normalised by.
export async function meanOf(file){
 const {data,info}=await sharp(file).toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true})
 const m=[0,0,0],n=info.width*info.height
 for(let i=0;i<n;i++)for(let c=0;c<3;c++)m[c]+=LIN[data[i*info.channels+(info.channels<3?0:c)]]
 return m.map(v=>+(v/n).toFixed(5))
}
// Classic set out of a library scan: same three files the old path expects.
async function classic(key,d){
 const s=scans[d.scan];if(!s)throw Error('unknown scan '+d.scan)
 const from=dir+'scans/'+d.scan+'/',px=d.px||1024,to=dir+key
 // A scan that is twice as wide as high is laid out twice.
 const square=async file=>{
  const {width:w,height:h}=await sharp(file).metadata(),n=Math.max(w,h)
  if(w===h)return sharp(file).resize(px,px,{fit:'fill'})
  const part=await sharp(file).resize(Math.round(px*w/n),Math.round(px*h/n),{fit:'fill'}).png().toBuffer()
  return sharp(await sharp({create:{width:px,height:px,channels:3,background:'#808080'}}).composite([{input:part,tile:true,gravity:'northwest'}]).png().toBuffer())
 }
 const plane=async(k,fill)=>existsSync(from+k+'.jpg')?(await square(from+k+'.jpg')).greyscale().raw().toBuffer():Buffer.alloc(px*px,fill)
 const data=await (await square(from+'col.jpg')).toColourspace('srgb').removeAlpha().raw().toBuffer()
 const [ao,ro,me]=await Promise.all([plane('ao',255),plane('rough',200),plane('metal',d.metal?255:0)])
 if(s.heal)heal(data,ro)
 if(d.grade){
  const m=[0,0,0],n=px*px;for(let i=0;i<n;i++)for(let c=0;c<3;c++)m[c]+=LIN[data[i*3+c]]/n
  // A few rounds, because highlights clip when a scan is lifted.
  const goal=Array.isArray(d.grade)?d.grade:m.map(v=>v*d.grade/(.2126*m[0]+.7152*m[1]+.0722*m[2])),g=goal.map((v,c)=>v/m[c])
  for(let round=0;round<4;round++){
   const r=[0,0,0];for(let i=0;i<n;i+=7)for(let c=0;c<3;c++)r[c]+=Math.min(1,LIN[data[i*3+c]]*g[c])
   for(let c=0;c<3;c++)g[c]*=goal[c]/(r[c]/Math.ceil(n/7))
  }
  for(let i=0;i<n;i++)for(let c=0;c<3;c++)data[i*3+c]=Math.min(255,Math.round(srgb(LIN[data[i*3+c]]*g[c])))
 }
 await sharp(data,{raw:{width:px,height:px,channels:3}}).jpeg({quality:88}).toFile(to+'_col.jpg')
 await (await square(from+'nor.jpg')).removeAlpha().jpeg({quality:90,chromaSubsampling:'4:4:4'}).toFile(to+'_nor.jpg')
 const arm=Buffer.alloc(px*px*3)
 for(let i=0;i<px*px;i++){arm[i*3]=ao[i];arm[i*3+1]=ro[i];arm[i*3+2]=me[i]}
 await sharp(arm,{raw:{width:px,height:px,channels:3}}).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toFile(to+'_arm.jpg')
}
async function licences(){
 const day=new Date().toISOString().slice(0,10),out={}
 for(const [site,url] of [['polyhaven','https://polyhaven.com/license'],['ambientcg','https://docs.ambientcg.com/license/']]){
  const text=(await get(url)).toString()
  if(!/CC0/.test(text))throw Error('No CC0 statement on '+url)
  out[site]={licence:'CC0-1.0',page:url,checked:day}
 }
 return out
}
const store=name=>dir+'scans/'+name+'/',complete=name=>existsSync(store(name)+'col.jpg')&&existsSync(store(name)+'nor.jpg')
if(check){
 for(const [k,d] of Object.entries(scans))console.log(k.padEnd(24),d.source.padEnd(40),complete(k)?readdirSync(store(k)).map(f=>f[0]).join(''):'missing')
 for(const [k,d] of Object.entries(sources))console.log('classic',k.padEnd(20),(d.scan?'scan '+d.scan:d.source).padEnd(40),['col','nor','arm'].map(p=>+existsSync(dir+k+'_'+p+'.jpg')).join(''))
}else{
 const book=dir+'scans/index.json',old=existsSync(book)?JSON.parse(readFileSync(book,'utf8')):{scans:{}}
 const missing=Object.entries(scans).filter(([k])=>wanted(k)&&!complete(k))
 const licence=missing.length||!old.licences?await licences():old.licences
 for(const [name,d] of missing)try{await fetchScan(name,d);console.log('fetched',name)}catch(e){console.warn('SKIPPED',name,d.source,e.message)}
 const list={}
 for(const [name,d] of Object.entries(scans)){
  if(!complete(name))continue
  const site=d.source.split(':')[0],file=store(name)+'col.jpg',meta=await sharp(file).metadata(),prior=old.scans[name]
  list[name]={...d,licence:site==='own'?'own work':'CC0-1.0',px:[meta.width,meta.height],maps:parts.filter(k=>existsSync(store(name)+k+'.jpg')),bytes:readdirSync(store(name)).reduce((s,f)=>s+statSync(store(name)+f).size,0),mean:prior?.source===d.source&&prior.mean||await meanOf(file),page:site==='own'?d.source.slice(4):site==='polyhaven'?'https://polyhaven.com/a/'+d.source.split(':')[1]:'https://ambientcg.com/a/'+d.source.split(':')[1]}
 }
 writeFileSync(book,JSON.stringify({version:1,licences:licence,scans:list},null,1))
 console.log(Object.keys(list).length,'scans indexed')
 const index={}
 for(const [key,d] of Object.entries(sources)){
  const files=['col','nor','arm'].map(k=>dir+key+'_'+k+'.jpg')
  if(d.scan&&complete(d.scan)&&(!files.every(existsSync)||only?.includes(key)))try{await classic(key,d);console.log('packed',key)}catch(e){console.warn('SKIPPED',key,e.message)}
  if(!existsSync(files[0]))continue
  const {res,px,grade,scan,...keep}=d
  index[key]={license:'CC0',...keep,mean:await meanOf(files[0])}
 }
 writeFileSync(dir+'index.json',JSON.stringify(index,null,1))
 console.log(Object.keys(index).length,'classic sets indexed')
}
