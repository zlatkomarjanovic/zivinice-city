// Rebuild the sparse BC7 overlays after changing artwork.
// node game/engine/cook/sign-patches.mjs <raw> <city> <texpack> [art directory]
// texpack is compiled from texpack.rs. No compiler or private bake is needed
// for ordinary builds, which merge these blocks into the public zone packs.
import {readFileSync,writeFileSync,readdirSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {bleed} from './atlas-bleed.mjs'

const [raw,city,tool,art='game/art']=process.argv.slice(2)
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const scene=read(join(raw,'scene.json')),rows=read(join(city,'.material-map.json'))
const doc=read(join(city,'mat/materials.json')),A=doc.atlas
const files=readdirSync(join(art,'signs')).filter(x=>/^\d+\.png$/.test(x)).sort()
const out=join(art,'atlas'),pages=new Map(),slots=new Set(),manifest={library:doc.hash,files:{},sources:{}}
const hash=data=>createHash('sha256').update(data).digest('hex')
assert(files.length&&A.size===2048&&A.big===3)
mkdirSync(out,{recursive:true})
for(const file of files){
 const id=parseInt(file),tex=scene.textures[id],src=join(art,'signs',file)
 assert(tex?.srgb,'Sign must be a colour map: '+file)
 const bytes=readFileSync(src),image=await sharp(bytes).metadata()
 assert(image.width===tex.w&&image.height===tex.h,'Sign dimensions differ: '+file)
 let found=false
 for(const [i,m] of scene.materials.entries()){
  if(m.map!==id)continue
  const row=doc.rows[rows[i]?.id]
  if(!(row?.flags&8))continue
  // The material row describes the whole image, but the resident atlas only
  // contains the part used by geometry. Recover that crop in source pixels.
  const [u,v,du,dv]=row.frame.map(n=>n*A.size)
  const left=u,top=A.size-v-Math.max(0,dv),width=du,height=Math.abs(dv)
  const match=A.pictures.filter(p=>p.page===row.layer&&p.for.includes(m.family)&&
    p.x>=left-1&&p.y>=top-1&&p.x+p.w<=left+width+1&&p.y+p.h<=top+height+1)
  if(!match.length)continue
  const distance=p=>Math.hypot(p.x-left,p.y-top)
  const p=match.sort((a,b)=>distance(a)-distance(b))[0],key=[p.page,p.x,p.y].join('/')
  found=true
  if(slots.has(key))continue
  slots.add(key)
  const crop={left:Math.round((p.x-left)*tex.w/width),top:Math.round((p.y-top)*tex.h/height),
   width:Math.round(p.w*tex.w/width),height:Math.round(p.h*tex.h/height)}
  assert(crop.left>=0&&crop.top>=0&&crop.left+crop.width<=tex.w&&crop.top+crop.height<=tex.h,file+' invalid crop')
  if(!pages.has(p.page))pages.set(p.page,[])
  pages.get(p.page).push({...p,crop,src,opacity:m.transparent?m.opacity:1})
 }
 if(!found)console.warn(file+' has no matching sign in this atlas')
 else manifest.sources[file]=hash(bytes)
}
assert(pages.size,'No atlas slots matched')
const tmp=mkdtempSync(join(tmpdir(),'zv-signs-'))
const tails=[]
function pack(name,list){
 if(!list.length)return
 const bytes=gzipSync(Buffer.concat(list.map(v=>v.data)),{level:9})
 const file='signs-'+hash(bytes).slice(0,16)+'.dat'
 manifest.files[name]={file,rects:list.map(v=>v.rect)}
 writeFileSync(join(out,file),bytes)
}
try{
 for(const [page,pictures] of pages){
  const side=A.size,pixels=Buffer.alloc(side*side*4)
  for(const p of pictures){
   const rgba=await sharp(p.src).extract(p.crop).resize(p.w,p.h,{fit:'fill'}).toColourspace('srgb').ensureAlpha().raw().toBuffer()
   bleed(rgba,p.w,p.h)
   const wrap=(x,n)=>p.repeat?(x%n+n)%n:Math.max(0,Math.min(n-1,x))
   for(let y=-8;y<p.h+8;y++)for(let x=-8;x<p.w+8;x++){
    const ix=4*(wrap(y,p.h)*p.w+wrap(x,p.w)),o=4*((side-1-p.y-y)*side+p.x+x)
    pixels.writeUInt32LE(rgba.readUInt32LE(ix),o)
    if(p.opacity<1)pixels[o+3]=Math.round(pixels[o+3]*p.opacity)
   }
  }
  const input=join(tmp,'source.rgba'),output=join(tmp,'page.bin')
  writeFileSync(input,pixels)
  execFileSync(resolve(tool),['image',String(side),String(side),input,output],{windowsHide:true})
  const bytes=readFileSync(output)
  const full=[],half=[]
  let offset=0
  for(let mip=0;mip<A.levels;mip++){
   const span=side>>mip,block=4<<mip,stride=span*4
   for(const p of pictures){
    // Include only complete BC7 blocks inside this sign and its own gutter.
    const x=Math.ceil((p.x-8)/block),y=Math.ceil((side-p.y-p.h-8)/block)
    const w=Math.floor((p.x+p.w+8)/block)-x,h=Math.floor((side-p.y+8)/block)-y
    if(w<1||h<1)continue
    const data=Buffer.alloc(w*h*16)
    for(let r=0;r<h;r++){
     const start=offset+(y+r)*stride+x*16
     bytes.copy(data,r*w*16,start,start+w*16)
    }
    const group=mip>=A.big?tails:mip?half:full
    group.push({rect:[page,mip,x,y,w,h],data})
   }
   offset+=span*span
  }
  pack(page+'-0',full)
  pack(page+'-1',half)
 }
 pack('tail',tails)
 writeFileSync(join(out,'index.json'),JSON.stringify(manifest,null,1)+'\n')
 console.log({signs:files.length,slots:slots.size,pages:pages.size,files:Object.keys(manifest.files).length})
}finally{rmSync(tmp,{recursive:true,force:true})}
