// Cooks the material library: scans to block compressed texture arrays, named
// materials and every material of the raw dump to rows of one table, signs and
// canvases to atlas pages.
//   node engine/cook/materials.mjs            everything (waits for nothing)
//   node engine/cook/materials.mjs --library  without the raw dump: library rows only
//   node engine/cook/materials.mjs --raw=<dir>/  another dump, also an unfinished one
//   node engine/cook/materials.mjs --all      also pack scans that nothing uses yet
//   --out=<dir>  another cooked town (engine/cook/where.cjs). Its rules stay with it.
//
// In    engine/materials/scans.json, library.json, families.json
//       ../Assets/PBR/scans/<name>/ (pbr-fetch.mjs), ../Assets/Cooked/raw/scene.json
// Out   <town>/mat/ and the rules of that town: engine/cook/material-map.json for the
//       folder city, <town>/.material-map.json for all others
//
// Files, all described by materials.json. engine/material-files.js reads them.
//   table.bin     f32 RGBA, 256 texels wide. Row id k: x = (k & 63) * 4, y = k >> 6,
//                 four texels as in ENGINE.md. From line table.layerLine on, two
//                 texels per array layer: mean albedo rgb (linear), mean height |
//                 mean roughness, mean occlusion, tile size in metres, 0.
//   tail.bin      mips of 64 px and less of every layer, mid.bin the 128 px mips.
//                 Order: map (albedo, normal, surface), mip from large to small,
//                 layer. One compressedTexSubImage3D per map and mip.
//   lNN.mK.bin    mip K (0 = 1024 px, 1 = 512, 2 = 256) of layer NN: albedo,
//                 normal, surface blocks one after the other.
//   atlas.tail.bin, aNN.mK.bin   the same for the 2048 px atlas pages (BC7 only).
//   noise.bin     RGBA8 pixels of surface-noise.js, so the page need not draw them.
// Formats: albedo BC7 sRGB with height in alpha, normal BC5 (x right, y up along
// +v), surface BC5 at half size (roughness, occlusion). The first row of every
// image is its bottom, so v runs upwards as in the meshes.
//
// Row semantics, see surface-glsl.js:
//   flag 1024   albedo = tint * mix(1, scan / layer mean, contrast)
//   otherwise   albedo = tint * mix(layer mean, scan, contrast), so a bare scan
//               has tint 1 and a bare scan in another tone has target / mean
//   roughness   scan * factor, factor is target / layer mean
//   flag 8      picture on atlas page texel0.a, texel 3 is its place u0 v0 du dv.
//               uv = rect.xy + rect.zw * (flag 8192 ? fract(uv) : clamp(uv, 0, 1))
//   flag 4096   texel 3 is contrast, half width, sill and head of the windows that
//               the shader works out, as shares of one bay
import {readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync,rmSync,renameSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {pathToFileURL} from 'node:url'
import {LIN,linear as lin,encode as srgb,luminance as lum,heal} from './scan-tools.mjs'
import where from './where.cjs'
sharp.concurrency(2);sharp.cache(false)
const N=1024,LEVELS=9,BIG=3,PAGE=2048
const folder=(process.argv.find(a=>a.startsWith('--out='))?.slice(6)||where.city).replace(/[\/\\]*$/,'/'),rulesFile=where.rulesOf(folder)
const scansDir='../Assets/PBR/scans/',out=folder+'mat/',cache='.venv/cook/mat/',tool='.venv/cook/texpack.exe'
export const FLAG={uv:1,world:2,structured:4,atlas:8,glass:16,ground:32,roof:64,wall:128,wood:256,metal:512,painted:1024,double:2048,interior:4096,repeat:8192}
export const hexLinear=h=>[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255))
export const linearHex=c=>'#'+c.map(v=>Math.round(255*Math.min(1,Math.max(0,srgb(v)))).toString(16).padStart(2,'0')).join('')
const json=f=>JSON.parse(readFileSync(f,'utf8'))
// Raw indices are only good for the dump they were counted in.
export const sceneMark=materials=>createHash('sha256').update(materials.map(m=>m.key).join('\n')).digest('hex').slice(0,16)
const sha=(...parts)=>{const h=createHash('sha256');for(const p of parts)h.update(p);return h.digest('hex').slice(0,16)}
const written=new Set()
const save=(name,data)=>{written.add(name);writeFileSync(out+name+'.tmp',data);renameSync(out+name+'.tmp',out+name)}

// ---- one scan to 8 bytes per texel -----------------------------------------
async function plane(file,channels,px){
 let s=sharp(file).toColourspace(channels===1?'b-w':'srgb').removeAlpha()
 const meta=await sharp(file).metadata()
 // Scans that cover twice as much one way are repeated to a square.
 let {width:w,height:h}=meta
 const {data,info}=await s.raw().toBuffer({resolveWithObject:true})
 const c=info.channels;let d=data
 if(c!==channels){const t=Buffer.alloc(w*h*channels);for(let i=0;i<w*h;i++)for(let k=0;k<channels;k++)t[i*channels+k]=d[i*c+(c<channels?0:k)];d=t}
 if(w!==h){
  const n=Math.max(w,h),t=Buffer.alloc(n*n*channels)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=((y%h)*w+x%w)*channels,o=(y*n+x)*channels;for(let k=0;k<channels;k++)t[o+k]=d[i+k]}
  d=t;w=h=n
 }
 if(px.crop){
  // A 20 m scan holds more ground than one layer can show: take a part of it and
  // hide the cut by fading the last eighth into what lies before the start.
  const n=N,b=n>>3,x0=(w-n)>>1,y0=(h-n)>>1,t=Buffer.alloc(n*n*channels),at=(x,y,k)=>d[((y+y0)*w+x+x0)*channels+k],f=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=f((x-n+b)/b),v=f((y-n+b)/b)
   for(let k=0;k<channels;k++)t[(y*n+x)*channels+k]=Math.round((at(x,y,k)*(1-u)+at(x-n,y,k)*u)*(1-v)+(at(x,y-n,k)*(1-u)+at(x-n,y-n,k)*u)*v)
  }
  return t
 }
 if(w!==N)d=await sharp(d,{raw:{width:w,height:h,channels}}).resize(N,N,{fit:'fill',kernel:'lanczos3'}).raw().toBuffer({resolveWithObject:true}).then(r=>{if(r.info.channels===channels)return r.data;const t=Buffer.alloc(N*N*channels);for(let i=0;i<N*N;i++)for(let k=0;k<channels;k++)t[i*channels+k]=r.data[i*r.info.channels+k];return t})
 return d
}
// Slow brightness changes of a photograph return with every tile and give the
// repeat away. A periodic cubic spline over 6 x 6 cells describes them.
function flatten(col,k){
 const G=6,low=new Float64Array(G*G*3),n=new Float64Array(G*G)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const g=(y*G/N|0)*G+(x*G/N|0),i=(y*N+x)*3;n[g]++;for(let c=0;c<3;c++)low[g*3+c]+=LIN[col[i+c]]}
 const mean=[0,0,0];for(let g=0;g<G*G;g++)for(let c=0;c<3;c++){low[g*3+c]/=n[g];mean[c]+=low[g*3+c]/G/G}
 const w=new Float64Array(N*4),j=new Int32Array(N*4)
 for(let x=0;x<N;x++){const p=(x+.5)*G/N-.5,i=Math.floor(p),t=p-i;[(1-t)**3,3*t**3-6*t*t+4,-3*t**3+3*t*t+3*t+1,t**3].forEach((v,q)=>{w[x*4+q]=v/6;j[x*4+q]=(i+q-1+G)%G})}
 const line=new Float64Array(G*3)
 for(let y=0;y<N;y++){
  line.fill(0);for(let q=0;q<4;q++)for(let g=0;g<G*3;g++)line[g]+=w[y*4+q]*low[j[y*4+q]*G*3+g]
  for(let x=0;x<N;x++){
   const i=(y*N+x)*3
   for(let c=0;c<3;c++){
    let s=0;for(let q=0;q<4;q++)s+=w[x*4+q]*line[j[x*4+q]*3+c]
    col[i+c]=Math.min(255,Math.round(255*srgb(LIN[col[i+c]]*(1+k*(Math.min(2,Math.max(.5,mean[c]/Math.max(s,1e-4)))-1)))))
   }
  }
 }
}
const plain=/^(asphalt|plaster|concrete|grass|soil|gravel|terrazzo|metal|bark|rubber|plastic|fabric|stone)$/
async function pack(name,d,dir=scansDir+name+'/'){
 const has=k=>existsSync(dir+k+'.jpg'),px={crop:d.crop}
 const parts=['col','nor','rough','ao','hgt'].filter(has)
 const id=sha('v6'+JSON.stringify([d.heal,d.crop,d.unit,d.origin,d.flatten,d.rough,d.class,d.structured]),readFileSync(tool),...parts.map(k=>readFileSync(dir+k+'.jpg')))
 const file=cache+id+'.bin'
 if(existsSync(file)&&existsSync(cache+id+'.json'))return {file,...json(cache+id+'.json')}
 const col=await plane(dir+'col.jpg',3,px),nor=has('nor')?await plane(dir+'nor.jpg',3,px):null
 const grey=async k=>has(k)?await plane(dir+k+'.jpg',1,px):null
 const rough=await grey('rough'),occ=await grey('ao'),hgt=await grey('hgt')
 if(d.heal)heal(col,rough)
 const k=d.flatten??(plain.test(d.class)&&!d.structured?.6:.25);if(k)flatten(col,k)
 // Height uses the full range between its first and last percent.
 let lo=0,hi=255
 if(hgt){const h=new Uint32Array(256);for(const v of hgt)h[v]++;let s=0;for(lo=0;lo<255&&(s+=h[lo])<N*N*.01;lo++);s=0;for(hi=255;hi>0&&(s+=h[hi])<N*N*.01;hi--);if(hi-lo<6){lo-=20;hi+=20}}
 // A normal map that leans to one side shades a whole wall. Remove the lean.
 let mx=0,my=0;if(nor)for(let i=0;i<N*N;i++){mx+=nor[i*3];my+=nor[i*3+1]}mx=nor?mx/N/N-127.5:0;my=nor?my/N/N-127.5:0
 let rm=0;if(rough){for(const v of rough)rm+=v;rm/=N*N*255}
 const mean=[0,0,0];let hs=0,rs=0,as=0
 const b=Buffer.alloc(N*N*8)
 // A joint lies on the border of the tile, so that units can be told apart by uv.
 // Turning the picture over swaps even and odd rows of a running bond.
 const [cols,lines,shift]=d.unit||[1,1,0],ox=Math.round(((d.origin?.[0]||0)+(shift&&lines%2===0?shift/cols:0))*N),oy=Math.round((d.origin?.[1]||0)*N)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=(N-1-y+oy)%N*N+(x+ox)%N,o=(y*N+x)*8
  for(let c=0;c<3;c++){b[o+c]=col[i*3+c];mean[c]+=LIN[col[i*3+c]]}
  const h=hgt?Math.min(255,Math.max(0,Math.round(255*(hgt[i]-lo)/(hi-lo)))):128;b[o+3]=h;hs+=h
  b[o+4]=nor?Math.min(255,Math.max(0,Math.round(nor[i*3]-mx))):128;b[o+5]=nor?Math.min(255,Math.max(0,Math.round(nor[i*3+1]-my))):128
  // Nearly black roughness maps would lose their steps when a row scales them up.
  let r=rough?rough[i]/255:.8;if(d.rough&&rough)r=d.rough+(r-rm)*Math.min(3,d.rough/Math.max(rm,.05))
  r=Math.min(1,Math.max(.02,r));b[o+6]=Math.round(r*255);rs+=r
  const a=occ?occ[i]:255;b[o+7]=a;as+=a/255
 }
 const stat={mean:mean.map(v=>+(v/N/N).toFixed(5)),rough:+(rs/N/N).toFixed(4),ao:+(as/N/N).toFixed(4),height:+(hs/N/N/255).toFixed(4)}
 const tmp=cache+id+'.raw';writeFileSync(tmp,b);execFileSync(tool,['material',''+N,tmp,file],{stdio:'inherit'});rmSync(tmp)
 writeFileSync(cache+id+'.json',JSON.stringify(stat))
 return {file,...stat}
}
// Byte layout of a texpack material file: per mip albedo, normal, surface.
export const mipBytes=(w,h=w)=>Math.ceil(w/4)*Math.ceil(h/4)*16
export function layout(size=N,levels=LEVELS){
 const mips=[];let at=0
 for(let m=0;m<levels;m++){const w=size>>m,s=Math.max(1,w>>1),a=mipBytes(w),c=mipBytes(s);mips.push({w,s,albedo:[at,a],normal:[at+a,a],surface:[at+2*a,c]});at+=2*a+c}
 return {mips,bytes:at}
}

// ---- rows ------------------------------------------------------------------
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
// Measured surfaces lie between fresh soot and fresh snow. Paint in plain RGB
// primaries does not exist outdoors either, so the strongest colours are eased.
export function plausible(c,{metal=false,free=false}={}){
 let v=c.map(x=>Math.max(0,x));const l=lum(v)
 if(!free){const top=Math.max(...v),low=Math.min(...v),sat=top>1e-4?(top-low)/top:0;if(sat>.86){const k=(sat-.86)*.9;v=v.map(x=>x+(l-x)*k)}}
 const top=Math.max(...v),max=metal?.96:.85;if(top>max)v=v.map(x=>x*max/top)
 const now=lum(v),min=metal?.05:.03;if(now<min){const add=min-now;v=v.map(x=>x+add)}
 return v.map(x=>+x.toFixed(5))
}
export function makeRow(name,r,cls,layer){
 // r: scan, tint (hex or linear), rough, metal, normal, macro, wear, night, contrast, size, unit, flags
 const v={...cls,...r},flags=new Set(v.flags||[]);let bits=0
 // exact: the vertices or the picture hold the colour, the row only passes it on.
 const want=typeof r.tint==='string'?hexLinear(r.tint):r.tint
 let tint=want?r.exact?want:plausible(want,{metal:v.metal>.5,free:r.free}):null
 for(const f of flags)bits|=FLAG[f]||0
 // Asphalt, soil and grass keep the colours of their scan in another tone; the
 // shader only draws cracks and repairs on asphalt that is not painted.
 if(tint&&layer){if(v.bare)tint=tint.map((t,i)=>Math.min(30,t/Math.max(layer.mean[i],.004)));else{bits|=FLAG.painted;tint=tint.map(t=>Math.min(1,t))}}
 if(!(bits&(FLAG.world|FLAG.interior|FLAG.atlas)))bits|=FLAG.uv
 if(bits&FLAG.interior)bits|=FLAG.world
 if(layer?.structured)bits|=FLAG.structured
 // The shader repairs and cracks worn ground. That is for tarmac only.
 const wear=bits&FLAG.ground&&!(bits&(FLAG.structured|FLAG.wood|FLAG.atlas))&&!['asphalt','marking'].includes(r.class)?Math.min(v.wear,.5):v.wear
 const size=r.size||layer?.size||1
 return {name,class:r.class,scan:layer?r.scan:null,layer:layer?layer.index:-1,tint:tint||(layer?[1,1,1]:[.5,.5,.5]),size,rough:layer?clamp(v.rough/Math.max(layer.rough,.05),.15,4):v.rough,metal:v.metal,normal:layer?v.normal:0,flags:bits,macro:v.macro,wear,night:v.night||0,contrast:layer?(tint&&!v.bare?v.contrast:1):0,unit:r.unit||layer?.unit||[0,0,0],frame:r.frame||null}
}
export function rowTexels(r){
 return [...r.tint,r.layer, 1/r.size,r.rough,r.metal,r.normal, r.flags,r.macro,r.wear,r.night, ...(r.frame||[r.contrast,...r.unit])]
}

async function main(){
 const args=process.argv.slice(2),libraryOnly=args.includes('--library'),all=args.includes('--all')
 const other=args.find(a=>a.startsWith('--raw='))?.slice(6),raw=(other||where.raw).replace(/[\/\\]*$/,'/')
 for(const d of [out,cache])mkdirSync(d,{recursive:true})
 const began=performance.now(),say=t=>console.log(((performance.now()-began)/1000).toFixed(1).padStart(6)+' s  '+t)
 const scans=json('engine/materials/scans.json'),library=json('engine/materials/library.json'),index=json(scansDir+'index.json')
 let town=null
 if(!libraryOnly){
  if(!other&&!existsSync(raw+'scene.json')){console.error('No raw dump yet ('+raw+'scene.json). Use --library until it is there.');process.exit(3)}
  town=await import('./material-scene.mjs').then(m=>m.assign({raw,scans,library,say,FLAG}))
 }
 // Which scans the table really needs.
 const used=new Set();const want=r=>{if(r.scan)used.add(r.scan)}
 for(const [name,r] of Object.entries(library.rows))if(all||!town||library.keep?.includes(name)||town.named.has(name))want(r)
 if(town)for(const r of town.rows)want(r)
 const names=[...Object.keys(scans).filter(n=>used.has(n)),...(town?town.images.filter(i=>i.layer).map(i=>i.name):[])]
 const lay=layout(),layers=[],blobs=[]
 for(const name of names){
  const own=town?.images.find(i=>i.name===name),d=own||scans[name]
  const p=await pack(name,d,own?own.dir:undefined)
  layers.push({name,index:layers.length,size:d.crop||d.size,class:d.class,structured:!!d.structured,unit:d.unit||null,mean:p.mean,rough:p.rough,ao:p.ao,height:p.height,licence:own?'own work':index.scans[name].licence,source:own?own.source:d.source,page:own?undefined:index.scans[name].page})
  blobs.push(p.file)
  if(layers.length%20===0)say(layers.length+' of '+names.length+' layers')
 }
 const byName=Object.fromEntries(layers.map(l=>[l.name,l]))
 // Rows: the named library first, then what the town needs beyond it.
 const rows=[]
 for(const [name,r] of Object.entries(library.rows))rows.push(makeRow(name,byName[r.scan]||!r.scan?r:{...r,tint:r.tint||linearHex(index.scans[r.scan].mean)},library.classes[r.class],byName[r.scan]))
 const id=Object.fromEntries(rows.map((r,i)=>[r.name,i]))
 let atlas=null
 if(town){
  atlas=await town.atlas({out,cache,tool,PAGE,sharp,sha,save,execFileSync,mipBytes})
  for(const r of town.rows){id[r.name]=rows.length;rows.push(r.page!==undefined?{...makeRow(r.name,{...r,scan:null},library.classes[r.class],null),layer:r.page,normal:0,frame:r.frame||[0,0,0,0]}:makeRow(r.name,r,library.classes[r.class],byName[r.scan]))}
 }
 if(rows.length>65535)throw Error('Too many rows')
 const lines=Math.ceil(rows.length/64),layerLine=lines,height=lines+Math.max(1,Math.ceil(layers.length/128))
 const table=new Float32Array(256*height*4)
 rows.forEach((r,k)=>table.set(rowTexels(r),((k>>6)*256+(k&63)*4)*4))
 layers.forEach((l,k)=>table.set([...l.mean,l.height,l.rough,l.ao,l.size,0],(layerLine*256+k*2)*4))
 save('table.bin',Buffer.from(table.buffer))
 // Texture files.
 const files={},put=(name,data)=>{save(name,data);files[name]=data.length}
 const tail=[],mid=[]
 const data=blobs.map(()=>null)
 for(let l=0;l<layers.length;l++){
  const b=readFileSync(blobs[l]);if(b.length!==lay.bytes)throw Error('Unexpected size of '+layers[l].name)
  for(let m=0;m<BIG;m++){const s=lay.mips[m];put('l'+String(l).padStart(2,'0')+'.m'+m+'.bin',b.subarray(s.albedo[0],s.surface[0]+s.surface[1]))}
  data[l]=Buffer.from(b.subarray(lay.mips[BIG].albedo[0]))
 }
 const base=lay.mips[BIG].albedo[0]
 for(const map of ['albedo','normal','surface']){
  for(let l=0;l<layers.length;l++){const [o,n]=lay.mips[BIG][map];mid.push(data[l].subarray(o-base,o-base+n))}
  for(let m=BIG+1;m<LEVELS;m++)for(let l=0;l<layers.length;l++){const [o,n]=lay.mips[m][map];tail.push(data[l].subarray(o-base,o-base+n))}
 }
 put('mid.bin',Buffer.concat(mid));put('tail.bin',Buffer.concat(tail))
 let noise=null
 if(existsSync('engine/surface-noise.js')){
  const n=(await import(pathToFileURL('engine/surface-noise.js').href)).noisePixels(512)
  put('noise.bin',Buffer.from(n.data.buffer,n.data.byteOffset,n.data.byteLength));noise={file:'noise.bin',size:n.size,layers:n.layers,format:'rgba8'}
 }
 const doc={version:1,size:N,levels:LEVELS,big:BIG,format:{albedo:'BC7 sRGB, alpha height',normal:'BC5 xy, +y along +v',surface:'BC5 half size, r roughness, g occlusion',origin:'first row is the bottom'},
  table:{file:'table.bin',width:256,height,rows:rows.length,layerLine},flags:FLAG,tail:'tail.bin',mid:'mid.bin',noise,atlas,layers,
  rows:rows.map((r,k)=>({id:k,name:r.name,class:r.class,layer:r.layer,...(r.scan?{scan:r.scan}:{}),tint:r.flags&FLAG.painted||r.layer<0?linearHex(r.tint):undefined,size:+r.size.toFixed(4),rough:+r.rough.toFixed(3),metal:r.metal,normal:r.normal,macro:r.macro,wear:r.wear,night:r.night,contrast:r.contrast,flags:r.flags,...(r.frame?{frame:r.frame}:{unit:r.unit}),...(r.scan?{licence:byName[r.scan]?.licence,source:byName[r.scan]?.source}:{licence:'own work',source:'constant'})}))}
 doc.hash=sha(Buffer.from(table.buffer),...blobs,JSON.stringify(atlas||0))
 save('materials.json',JSON.stringify(doc,null,1))
 // A shorter library must not leave layers and pages of the last one behind.
 for(const f of readdirSync(out))if(/^([al]\d+\.m\d|(atlas\.)?tail|mid|noise)\.bin$/.test(f)&&!written.has(f))rmSync(out+f)
 if(town){
  // Read by tiles.rs: a rule per raw material index. id is the row of the table.
  // uv metres: (uv * repeat + offset) * scale. uv world: the shader projects. uv atlas:
  // 0..1 inside a picture that does not repeat. uv raw: as it is, for those that do.
  const map=town.finish(id);writeFileSync(rulesFile,'{"version":1,"hash":"'+doc.hash+'","scene":"'+sceneMark(town.scene.materials)+'"'+map.map((m,k)=>',\n"'+k+'":'+JSON.stringify(m)).join('')+'\n}\n')
  say(map.length+' scene materials on '+new Set(map.map(m=>m.id)).size+' rows')
 }
 const sum=Object.values(files).reduce((a,b)=>a+b,0)
 say(layers.length+' layers, '+rows.length+' rows, '+(sum/1e6).toFixed(1)+' MB in '+Object.keys(files).length+' files, GPU '+(layers.length*lay.bytes/1048576).toFixed(0)+' MiB at full size, tail '+(files['tail.bin']/1e6).toFixed(2)+' MB, mid '+(files['mid.bin']/1e6).toFixed(2)+' MB')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
