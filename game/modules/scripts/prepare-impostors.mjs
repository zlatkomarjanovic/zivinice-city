// Leaf atlas, bark layers and the pictures of every tree for the distance.
//
//   blender -b -P blender/tree_sprays.py -- .venv/trees/sprays   (leaf sprays)
//   python blender/tree_bark.py .venv/trees/pack                 (bark layers)
//   python blender/tree_species.py                               (tree_*.glb)
//   node prepare-impostors.mjs [atlas] [cards] [pack]            (this file)
//
// Result: ../Assets/Kit/tree_atlas.glb. A GLB because the kit already loads
// those; its materials carry the pictures, its scene extras the table of cards.
// Every mip is a picture of its own: thinned leaves would vanish in a plain
// chain, so each level is rescaled until as much of it passes the alpha test as
// in the first one.
import {existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {LEAF,COLS,ROWS,readTree,bounds,chain,picture,raster,look,toSRGB} from './tree-raster.mjs'

const WORK='.venv/trees/',PACK=process.env.TREE_PACK||WORK+'pack/',KIT=process.env.TREE_KIT||'../Assets/Kit/',CUT=.5
const TILE=512,NTILE=256
const stages=process.argv.slice(2),doing=s=>!stages.length||stages.includes(s)
mkdirSync(PACK,{recursive:true})
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4

// -------------------------------------------------------------- mip chains
// Halves a premultiplied float picture {w,h,d: rgba, rgb already times alpha}.
function half({w,h,d}){
 const W=Math.max(1,w>>1),H=Math.max(1,h>>1),o=new Float32Array(W*H*4)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<4;k++){
  const x1=Math.min(w-1,x*2+1),y1=Math.min(h-1,y*2+1)
  o[(y*W+x)*4+k]=(d[(y*2*w+x*2)*4+k]+d[(y*2*w+x1)*4+k]+d[(y1*w+x*2)*4+k]+d[(y1*w+x1)*4+k])/4
 }
 return {w:W,h:H,d:o}
}
const covered=(l,s)=>{let n=0;for(let i=3;i<l.d.length;i+=4)if(l.d[i]*s>=CUT)n++;return n/(l.w*l.h)}
// Straight colours again, with the alpha factor that keeps the coverage and
// with the holes filled from the coarser levels, so no dark rim is filtered in.
function finish(levels,wanted=covered(levels[0],1)){
 let under=null
 for(let k=levels.length-1;k>=0;k--){
  const l=levels[k],o=new Float32Array(l.d.length)
  let lo=.2,hi=6
  if(k)for(let i=0;i<18;i++){const m=(lo+hi)/2;covered(l,m)>wanted?hi=m:lo=m}
  const s=k&&wanted>0?(lo+hi)/2:1
  for(let y=0;y<l.h;y++)for(let x=0;x<l.w;x++){
   const i=(y*l.w+x)*4,a=l.d[i+3]
   const u=under?(Math.min(under.h-1,y>>1)*under.w+Math.min(under.w-1,x>>1))*4:0
   const t=Math.min(1,a*8)
   for(let c=0;c<3;c++)o[i+c]=(a>1e-5?l.d[i+c]/a:0)*(under?t:1)+(under?under.d[u+c]*(1-t):0)
   o[i+3]=Math.min(1,a*s)
  }
  under=l.out={w:l.w,h:l.h,d:o}
 }
 return levels.map(l=>l.out)
}
const bytes=(l,srgb=true)=>{
 const b=Buffer.alloc(l.w*l.h*4)
 // Alpha never falls to zero: a WebP writer may drop the colour under it.
 for(let i=0;i<b.length;i+=4){for(let c=0;c<3;c++)b[i+c]=srgb?toSRGB(l.d[i+c]):Math.round(255*Math.min(1,Math.max(0,l.d[i+c])));b[i+3]=Math.max(1,Math.round(l.d[i+3]*255))}
 return b
}
const png=(l,file,srgb=true)=>sharp(bytes(l,srgb),{raw:{width:l.w,height:l.h,channels:4}}).png({compressionLevel:4}).toFile(file)
function paste(to,l,x,y){for(let r=0;r<l.h;r++)to.d.set(l.d.subarray(r*l.w*4,(r+1)*l.w*4),((y+r)*to.w+x)*4)}
const blank=(w,h)=>({w,h,d:new Float32Array(w*h*4)})

// --------------------------------------------------------------- leaf atlas
// Warm olive as in the owner's footage; the scans of single leaves are a touch green.
const TONE={linden:[.95,1,.84],plane:[1,.95,.88],maple:[1.06,.95,.86],birch:[1,.95,.80],oak:[1.04,.94,.88],beech:[1.04,.94,.88],poplar:[1,.94,.86],willow:[.96,.92,.86],walnut:[1,.93,.82],plum:[1.04,.93,.86],apple:[.98,.94,.92],spruce:[1.22,1.20,1.10],pine:[1.16,1.12,1.06],thuja:[1.02,.94,.82]}
// Fresh green that leans to yellow, as the lit planes and lindens of the walk video
// (28 September 2024): red a little below green, hardly any blue.
const WARM=[1.03,1.03,.98]
async function atlas(){
 const cols=[],nor=blank(COLS*NTILE,ROWS*NTILE)
 for(let k=0;TILE>>k;k++)cols.push(blank(COLS*(TILE>>k),ROWS*(TILE>>k)))
 for(let i=0;i<LEAF.length*2;i++){
  const name=LEAF[i>>1],tone=(TONE[name]||[1,1,1]).map((v,c)=>v*WARM[c]),cx=i%COLS,cy=i/COLS|0
  const read=async(tag)=>{
   const {data,info}=await sharp(WORK+`sprays/${name}_${i&1}_${tag}.png`).ensureAlpha().toColourspace('rgb16').raw({depth:'ushort'}).toBuffer({resolveWithObject:true})
   const u=new Uint16Array(data.buffer,data.byteOffset,data.length/2),l=blank(info.width,info.height)
   for(let p=0;p<u.length;p+=4){
    const a=u[p+3]/65535
    for(let c=0;c<3;c++)l.d[p+c]=(tag==='col'?lin(u[p+c]/65535)*tone[c]:u[p+c]/65535)*a
    l.d[p+3]=a
   }
   return l
  }
  let l=await read('col')
  while(l.w>TILE)l=half(l)
  const levels=[l];while(l.w>1)levels.push(l=half(l))
  finish(levels).forEach((o,k)=>paste(cols[k],o,cx*o.w,cy*o.h))
  let n=await read('nor')
  while(n.w>NTILE)n=half(n)
  const ns=[n];for(let k=0;k<5;k++)ns.push(half(ns.at(-1)))
  const o=finish(ns)[0]
  for(let p=0;p<o.d.length;p+=4){
   // Where there is no leaf the filled value is a mean and may have shrunk.
   const v=[0,1,2].map(c=>o.d[p+c]*2-1),q=1/(Math.hypot(...v)||1);for(let c=0;c<3;c++)o.d[p+c]=v[c]*q*.5+.5
   o.d[p+3]=1
  }
  paste(nor,o,cx*NTILE,cy*NTILE)
 }
 for(const [k,l] of cols.entries())await png(l,PACK+`leaf_col_${k}.png`)
 await png(nor,PACK+'leaf_nor.png',false)
 console.log('leaf atlas',cols[0].w+'x'+cols[0].h,cols.length,'levels')
}

// -------------------------------------------------------------------- cards
// Winter has a sheet of its own in the same places: the wood without its leaves. Red: how much
// of the pixel limbs and twigs cover, green: how bright the bark is, blue: how far it looks up.
const EVERGREEN=/cypress|juniper|pine|spruce|thuja/
const woodOf=t=>{const idx=[];for(let f=0;f<t.idx.length;f+=3)if(t.wind[t.idx[f]*4+3]!==255)idx.push(t.idx[f],t.idx[f+1],t.idx[f+2]);return {...t,idx}}
export const AZ=8,EL=[.06,.55,1.1],DENSITY=[1,.72,.55],SS=3,GAP=3
const EDGES=[[12,184],[9.4,150],[7,124],[4.4,88],[0,60]]
async function cards(){
 const leaves=chain(await flat(PACK+'leaf_col_0.png')),normals=await picture(PACK+'leaf_nor.png',false)
 const barks=[];for(let i=0;existsSync(PACK+`bark_${i}_col.png`);i++)barks.push(await opaque(PACK+`bark_${i}_col.png`))
 const names=readdirSync(KIT).filter(f=>/^tree_\w+\.glb$/.test(f)&&f!=='tree_atlas.glb').map(f=>f.slice(0,-4))
 const strips=[],table={}
 for(const name of names){
  const t=readTree(KIT+name+'.glb'),wood=EVERGREEN.test(name)?null:woodOf(t),b=bounds(t),px=EDGES.find(([h])=>b.H>=h)[1]
  const rows=[]
  for(const [e,el] of EL.entries()){
   const ppm=px/b.H*DENSITY[e]
   const w=Math.ceil((2*b.R*ppm+2*GAP)/8)*8,h=Math.ceil(((b.H*Math.cos(el)+2*b.R*Math.sin(el))*ppm+2*GAP)/8)*8
   const strip={name,e,w:w*AZ,h,col:blank(w*AZ,h),nor:blank(w*AZ,h)}
   for(let a=0;a<AZ;a++){
    const frame={...look(a/AZ*Math.PI*2,el),centre:[0,b.H/2,0],hw:w/ppm/2,hh:h/ppm/2,w:w*SS,h:h*SS}
    const {alb,nor,open,kind}=raster(t,frame,{leaves,normals,barks})
    if(wood){
     const g=raster(wood,frame,{leaves,normals,barks});strip.bare||=new Uint8Array(strip.w*h*3)
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let n=0,l=0,u=0,leaf=0
      for(let j=0;j<SS;j++)for(let i=0;i<SS;i++){const s=(y*SS+j)*w*SS+x*SS+i;if(kind[s]===255)leaf++;if(!g.kind[s])continue;n++;l+=g.alb[s*3]*.3+g.alb[s*3+1]*.6+g.alb[s*3+2]*.1;u+=g.nor[s*3+1]}
      const q=SS*SS,o=(y*strip.w+a*w+x)*3
      // Beside the modelled wood the last shoots: a thin veil where the leaves were.
      strip.bare[o]=Math.round(255*Math.min(1,n/q+(1-n/q)*leaf/q*.15));strip.bare[o+1]=n?Math.round(255*Math.min(1,l/n*2)):36;strip.bare[o+2]=n?Math.round(127.5+127.5*u/n):150
     }
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     let n=0,c=[0,0,0],m=[0,0,0],o=0
     for(let j=0;j<SS;j++)for(let i=0;i<SS;i++){
      const s=(y*SS+j)*w*SS+x*SS+i
      if(!kind[s])continue
      n++;o+=open[s];for(let k=0;k<3;k++){c[k]+=alb[s*3+k];m[k]+=nor[s*3+k]}
     }
     const i=(y*strip.w+a*w+x)*4,q=SS*SS
     // Premultiplied, as half() wants it. The normal rides along with the same weight.
     for(let k=0;k<3;k++){strip.col.d[i+k]=c[k]/q;strip.nor.d[i+k]=(m[k]*.5+n*.5)/q}
     strip.col.d[i+3]=n/q;strip.nor.d[i+3]=n/q
     ;(strip.sky||=new Float32Array(strip.w*h))[y*strip.w+a*w+x]=o/q
    }
   }
   strips.push(strip);rows.push({w,h,hw:w/ppm/2,hh:h/ppm/2,strip})
  }
  // How open to the sky the middle of what one sees of this crown is.
  const seen=[],{col,sky}=rows[0].strip;for(let i=0;i<sky.length;i++)if(col.d[i*4+3]>.5)seen.push(sky[i]/col.d[i*4+3])
  table[name]={R:b.R,H:b.H,O:seen.sort((a,b)=>a-b)[seen.length>>1]||.1,rows};process.stdout.write(name.slice(5)+' ')
 }
 // Shelves, tallest first.
 const W=4096;let x=0,y=0,shelf=0
 for(const s of [...strips].sort((a,b)=>b.h-a.h||b.w-a.w)){
  if(x+s.w>W){x=0;y+=shelf;shelf=0}
  s.x=x;s.y=y;x+=s.w;shelf=Math.max(shelf,s.h)
 }
 const H=Math.ceil((y+shelf)/64)*64
 const LEVELS=5,col=Array.from({length:LEVELS},(_,k)=>blank(W>>k,H>>k)),nor=blank(W,H)
 for(const s of strips){
  const f=s.w/AZ
  for(let a=0;a<AZ;a++){
   const cut=(src)=>{const l=blank(f,s.h);for(let r=0;r<s.h;r++)l.d.set(src.d.subarray((r*s.w+a*f)*4,(r*s.w+a*f+f)*4),r*f*4);return l}
   const levels=[cut(s.col)];while(levels.length<LEVELS)levels.push(half(levels.at(-1)))
   finish(levels).forEach((o,k)=>{if(o.w===f>>k&&o.h===s.h>>k)paste(col[k],o,s.x+a*f>>k,s.y>>k)})
   const ns=[cut(s.nor)];while(ns.length<6)ns.push(half(ns.at(-1)))
   const o=finish(ns)[0]
   for(let r=0;r<s.h;r++)for(let c=0;c<f;c++){
    const p=(r*f+c)*4,v=[0,1,2].map(k=>o.d[p+k]*2-1),q=1/(Math.hypot(...v)||1);for(let k=0;k<3;k++)o.d[p+k]=v[k]*q*.5+.5
    const n=s.nor.d[(r*s.w+a*f+c)*4+3];o.d[p+3]=n>.01?s.sky[r*s.w+a*f+c]/n:.5
   }
   paste(nor,o,s.x+a*f,s.y)
  }
 }
 for(const [k,l] of col.entries())await png(l,PACK+`card_col_${k}.png`)
 const bare=Buffer.alloc(W*H*3);for(const s of strips)if(s.bare)for(let r=0;r<s.h;r++)bare.set(s.bare.subarray(r*s.w*3,(r+1)*s.w*3),((s.y+r)*W+s.x)*3)
 await sharp(bare,{raw:{width:W,height:H,channels:3}}).png({compressionLevel:4}).toFile(PACK+'card_bare.png')
 await png(nor,PACK+'card_nor.png',false)
 const out={az:AZ,el:EL,w:W,h:H,trees:Object.fromEntries(Object.entries(table).map(([n,t])=>[n,{R:+t.R.toFixed(3),H:+t.H.toFixed(3),O:+t.O.toFixed(3),rows:t.rows.map(r=>[r.strip.x,r.strip.y,r.w,r.h,+r.hw.toFixed(3),+r.hh.toFixed(3)])}]))}
 writeFileSync(PACK+'cards.json',JSON.stringify(out))
 console.log('\ncards',names.length,'trees',W+'x'+H)
}
async function flat(file){const {data,info}=await sharp(file).raw().toBuffer({resolveWithObject:true});return {w:info.width,h:info.height,d:data}}
async function opaque(file){const p=await flat(file);for(let i=3;i<p.d.length;i+=4)p.d[i]=255;return chain(p)}

// --------------------------------------------------------------------- pack
async function pack(){
 const images=[],add=async(name,file,opts,resize)=>{
  let s=sharp(file);if(resize)s=s.resize(...resize)
  images.push([name,await s.webp({effort:5,exact:true,...opts}).toBuffer()])
 }
 for(let k=0;existsSync(PACK+`leaf_col_${k}.png`);k++)await add('leafcol'+k,PACK+`leaf_col_${k}.png`,k<4?{quality:84,alphaQuality:92}:{lossless:true})
 // Second size of the normals: for visitors with little graphics memory.
 await add('leafnor0',PACK+'leaf_nor.png',{quality:88});await add('leafnor1',PACK+'leaf_nor.png',{quality:88},[COLS*NTILE/2,ROWS*NTILE/2])
 for(let k=0;existsSync(PACK+`card_col_${k}.png`);k++)await add('cardcol'+k,PACK+`card_col_${k}.png`,k<3?{quality:86,alphaQuality:92}:{lossless:true})
 const c=JSON.parse(readFileSync(PACK+'cards.json'))
 for(const k of [0,1])await add('cardnor'+k,PACK+'card_nor.png',{quality:88,alphaQuality:85},[c.w/2>>k,c.h/2>>k,{kernel:'cubic'}])
 if(existsSync(PACK+'card_bare.png'))for(const k of [0,1])await add('cardbare'+k,PACK+'card_bare.png',{quality:88},[c.w/2>>k,c.h/2>>k,{kernel:'cubic'}])
 for(let i=0;existsSync(PACK+`bark_${i}_col.png`);i++){
  await add('barkcol'+i,PACK+`bark_${i}_col.png`,{quality:82,alphaQuality:80})
  await add('barknor'+i,PACK+`bark_${i}_nor.png`,{quality:86},[512,512])
 }
 // One tiny quad per picture; the kit loader hands the materials over by name.
 const parts=[],views=[];let at=0
 const put=(b,extra={})=>{views.push({buffer:0,byteOffset:at,byteLength:b.length,...extra});parts.push(b);at+=b.length;const p=-at&3;if(p){parts.push(Buffer.alloc(p));at+=p}return views.length-1}
 const pos=put(Buffer.from(new Float32Array([0,0,0,.01,0,0,0,.01,0]).buffer),{target:34962}),uv=put(Buffer.from(new Float32Array([0,0,1,0,0,1]).buffer),{target:34962})
 const doc={asset:{version:'2.0',generator:'Zivinice prepare-impostors'},extensionsUsed:['EXT_texture_webp'],extensionsRequired:['EXT_texture_webp'],scene:0,
  scenes:[{nodes:[0],extras:{title:'Lišće, kora i kartice drveća',group:'Drveće',status:'estimated',cards:c}}],
  nodes:[{name:'LOD0',children:images.map((_,i)=>i+1)},...images.map(([name],i)=>({name,mesh:i}))],
  meshes:images.map(([name],i)=>({name,primitives:[{attributes:{POSITION:0,TEXCOORD_0:1},material:i}]})),
  accessors:[{bufferView:pos,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[.01,.01,0]},{bufferView:uv,componentType:5126,count:3,type:'VEC2'}],
  materials:images.map(([name],i)=>({name:'treeatlas_'+name,pbrMetallicRoughness:{baseColorTexture:{index:i},metallicFactor:0}})),
  textures:images.map((_,i)=>({extensions:{EXT_texture_webp:{source:i}}})),
  images:images.map(([name,b])=>({name,mimeType:'image/webp',bufferView:put(b)})),bufferViews:views,buffers:[{}]}
 doc.buffers[0].byteLength=at
 let js=Buffer.from(JSON.stringify(doc));js=Buffer.concat([js,Buffer.alloc(-js.length&3,32)])
 const head=Buffer.alloc(20);head.writeUInt32LE(0x46546C67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+js.length+at,8);head.writeUInt32LE(js.length,12);head.writeUInt32LE(0x4E4F534A,16)
 const mid=Buffer.alloc(8);mid.writeUInt32LE(at,0);mid.writeUInt32LE(0x004E4942,4)
 const file=(process.env.TREE_OUT||KIT)+'tree_atlas.glb'
 writeFileSync(file,Buffer.concat([head,js,mid,...parts]))
 const sum=p=>images.filter(([n])=>n.startsWith(p)).reduce((s,[,b])=>s+b.length,0)/1e6
 console.log(file,(at/1e6).toFixed(1)+' MB','leaf',(sum('leaf')).toFixed(1),'card',sum('card').toFixed(1),'bark',sum('bark').toFixed(1))
}
if(doing('atlas'))await atlas()
if(doing('cards'))await cards()
if(doing('pack'))await pack()
