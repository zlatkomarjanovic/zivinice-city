// Gives the rows of the material table the colours that the classic town shows.
//   node engine/cook/tone.mjs [--raw=<dir>] [--out=<dir>] [--dry] [--list]
//
// In the classic town the colour of roads, slabs, lawns, clay roofs and rendered
// walls is not in their maps. It is worked out by the hooks of surfaces.js and
// daylight.js, and materials.mjs cannot see that: it only knows colour times map.
// Here the same code runs over random places of the town and random texels of the
// map from the dump. Its mean becomes the tint of the row. Grain, relief, cracks and
// wear stay the business of surface.js.
//
// Runs after materials.mjs, on its files: table.bin and materials.json. Tints are
// absolute, so a second run changes nothing. No row gets another number, the tiles
// stay valid.
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {LIN,linear,luminance} from './scan-tools.mjs'
import where from './where.cjs'

// Two more bits of texel 2, only set here. See surface-glsl.js.
export const LOOK={lawn:16384,clay:32768}

// ---- the noises of pbr.js and daylight.js -----------------------------------
const fract=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const step=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const hash=(x,y)=>{let a=fract(x*.1031),b=fract(y*.1031),c=a;const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=d;b+=d;c+=d;return fract((a+b)*c)}
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hash(i,j),hash(i+1,j),f),mix(hash(i,j+1),hash(i+1,j+1),f),g)}
const fbm=(x,y)=>{let a=.5,s=0;for(let i=0;i<4;i++){s+=a*noise(x,y);x=x*2.03+17.1;y=y*2.03+17.1;a*=.5}return s*1.0667}
const mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),mul=(a,b)=>a.map((v,i)=>v*b[i]),scale=(a,k)=>a.map(v=>v*k)
function random(s){return ()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}

// ---- the hooks ----------------------------------------------------------------
// The kind of ground or wall is the last word of the key of daylight.js (daylight15road).
// p: place {x,z}, raw: texel of the map, c: colour so far, t: texel readers of the
// scans that surfaces.js brings along. Dry weather.
const slab=(p,raw,colour,grime)=>{
 const r=mul(raw,[4.1,4.93,6.14]),l=luminance(r);let c=mul(mul(colour,[.93,.89,.81]),mix3([l,l,l],r,.23).map(v=>clamp(v,.21,1.48)))
 if(grime){
  const s=hash(Math.floor((p.x*.944-p.z*.33)/.44),Math.floor((p.x*.33+p.z*.944)/.44))
  c=mul(scale(c,mix(.78,1.03,fbm(p.x*.07+1.7,p.z*.07+1.7))*mix(.94,1.04,s)),mix3([1,1,1],[.9,.86,.78],step(.55,.85,fbm(p.x*.31+4,p.z*.31+4))))
 }
 return c
}
const paved=(p,c)=>scale(c,mix(.89,1.065,noise(p.x*.137,p.z*.137))*mix(.93,1.05,noise(p.x*1.39,p.z*1.39)))
const road=(p,c,again)=>mul(c,mul(again?again.map(v=>clamp(.83+v*1.35,.83,1.22)):Array(3).fill(mix(.89,1.08,noise(p.x*19.7,p.z*19.7))),mix3([.82,.86,.925],[1.075,1,.92],noise(p.x*.089+.75,p.z*.089+.75))))
const tar=(p,raw,c,t)=>{
 const k=noise(p.x*.042,p.z*.042)+.23*noise(p.x*.29,p.z*.29),m=.17+.59*step(.4,.8,k),fresh=t.zvTar()
 c=mul(c,raw.map((v,i)=>mix(1,clamp((fresh[i]*1.38+.023)/(v+.023),.36,2.29),m)))
 c=scale(mul(c,[1.66,1.6,1.5]),mix(.86,1.12,fbm(p.x*.012+5,p.z*.012+5)))
 // Repairs, cracks and oil are drawn by surface.js itself.
 return c
}
const lawn=(p,{dry,bare,tone},t)=>{
 const l=v=>.3*v[0]+.59*v[1]+.11*v[2],L=Math.sqrt(l(t.grass_lawn())*l(t.grass_lawn()))
 let g=mix3([.070,.096,.024],[.115,.126,.038],fbm(p.x*.037+1.3,p.z*.037+1.3))
 g=mix3(g,[.080,.106,.036],step(.55,.8,fbm(p.x*.17+6,p.z*.17+6))*.7)
 g=mix3(g,[.2,.17,.092],step(.62,.85,fbm(p.x*.021+2,p.z*.021+2))*dry*.5)
 let c=scale(g,(L*2.4+.06)*mix(.82,1.15,noise(p.x*1.9,p.z*1.9)))
 c=mix3(c,scale([.2,.15,.1],.5+L*3),step(.7,.88,fbm(p.x*.09+9,p.z*.09+9))*bare*.55)
 return scale(c,tone)
}
// Without the class of the region: that one is a place in the town, not a mean, and
// surface.js works it out (zsClay).
const clay=(p,tone,t)=>{
 const c=mix3(t.roof_tile_red(),scale(t.roof_tile_aged(),1.2),step(.4,.6,noise(p.x*.071+5,p.z*.071+5))*.6)
 return scale(mul(c,[.78,.78,1]),mix(.78,1.08,noise(p.x*.047+2,p.z*.047+2))*mix(.88,1.1,fbm(p.x*.4,p.z*.4))*tone)
}
const wall=(p,k)=>{
 const a=noise(p.x*.043+3.1,p.z*.043+3.1),b=noise(p.x*.067+8.7,p.z*.067+8.7)
 let c=mix3([1.03,.97,.87],[.92,.955,1],step(.3,.7,a));c=mix3(c,[1,.9,.85],step(.62,.8,b)*.7)
 return mix3([1,1,1],scale(c,mix(.92,1.05,fbm(p.x*.19,p.z*.19)*.6+b*.4)),k)
}
const plaster=(c,t)=>mul(c,mix3([1,1,1],mul(t.zvRender(),[2.36,2.38,2.49]).map(v=>clamp(v,.86,1.14)),.5))
const cast=(c,t)=>mul(mul(c,mix3([1,1,1],mul(t.zvAggregate(),[2.05,2.13,2.94]).map(v=>clamp(v,.41,1.51)),.69)),[1.75,1.7,1.6]).map(v=>v+.03)
const lawns={ggrass:{dry:.5,bare:.6,tone:1},gpark:{dry:.35,bare:.4,tone:1.05},gpitch:{dry:.1,bare:.2,tone:1.1},gforest:{dry:.4,bare:1,tone:.62},gsite:{dry:.5,bare:.5,tone:1}}

// The lawn of the church yard (garden.js): greyed a little and, a few steps away, in
// the tone of the open ground around it. Its picture is mixed with a second one.
const isCourt=m=>m.family==='garden:canvas'&&m.map!=null&&m.vertexColors===true&&(m.hooks||[]).some(h=>h.startsWith('fn:'))
const court=c=>{const v=.24*c[0]+.66*c[1]+.1*c[2];return mul(mix3([v*1.06,v,v*.62],c,.5),[1.13,1.05,1.02])}
// Mean colour of a material of the dump where one of these hooks is at work, else
// null. texel(id) reads the map of the dump, t the scans of surfaces.js. paint takes
// the place of colour times map for walls with painted windows.
export function classicLook(m,texel,t,paint=null,n=5000){
 const hooks=(m.hooks||[]).join('/'),kind=/daylight\d+a?(road|paved|homepink|home|stone|pane|lane|base)/.exec(hooks)?.[1]||'',world=/world-(\w+)/.exec(hooks)?.[1]||''
 const at={slab:/\/slab/.test(hooks),tar:/zvTar/.test(hooks),render:/zvRender/.test(hooks),cast:/zvAggregate/.test(hooks),ground:/^(road|paved|granite|path|plaza|square)$/.test(kind),lawn:lawns[world],clay:/^r/.test(world),wall:/^w/.test(world),court:isCourt(m)}
 if(!(at.court||at.slab||at.tar||at.lawn||at.clay||at.wall||at.render||at.cast||at.ground))return null
 const rnd=random(7),sum=[0,0,0],colour=m.color||[1,1,1],read=!paint&&m.map!=null?texel(m.map):()=>[1,1,1]
 for(let i=0;i<n;i++){
  const p={x:rnd()*1600-800,z:rnd()*1600-800},raw=read(rnd)
  let c=paint?[...paint]:mul(colour,raw)
  if(at.slab)c=slab(p,raw,colour,true)
  if(at.court)c=court(c)
  if(at.lawn)c=lawn(p,at.lawn,t)
  else if(at.clay)c=clay(p,world==='rolderTile'?.8:world==='rslateTile'?.7:.95,t)
  else if(at.wall)c=mul(c,wall(p,/^w(ivory|cream|apricot|white|pink|blue|civic|peach|mint|cement|dust)$/.test(world)?.8:1))
  // Flat roofs and parapets share a row. A good quarter of its area lies flat, where
  // surfaces.js lays grey bitumen over the colour.
  if(world==='wflat'&&rnd()<.28)c=mix3(c,scale([.2,.2,.21],.7+.6*fbm(p.x*.6,p.z*.6)),.6)
  if(at.ground)c=paved(p,c)
  if(kind==='road')c=road(p,c,m.map!=null?read(rnd):null)
  if(/^home/.test(kind))c=scale(c,mix(.77,1.09,noise(p.x*7,p.z*.61)*.41+noise(p.x*.327,p.z*.522)*.49+.1*rnd()))
  if(/^(stone|trim|wall)$/.test(kind))c=scale(c,mix(.78,1.1,.37*noise(p.x*4,p.z*.47)+.47*noise(p.x*.71,p.z*.45)+.16*rnd()))
  if(at.tar)c=tar(p,raw,c,t)
  if(at.render)c=plaster(c,t)
  if(at.cast)c=cast(c,t)
  for(let k=0;k<3;k++)sum[k]+=c[k]
 }
 // Some factors lift pale stone above fresh snow, where the tone curve hides it.
 const mean=sum.map(v=>v/n),top=Math.max(...mean),k=Math.min(1,.86/top,.8/luminance(mean))
 return {mean:scale(mean,k),lawn:!!(at.lawn||at.court),clay:!!at.clay}
}

// Roughness of a carriageway in the classic town, else null: the map of the material,
// held in the limits of daylight.js, mixed with the worn tarmac of surfaces.js. A road that
// is too matt loses the sky it mirrors at a flat angle. It was brown by day and a third
// darker in the shade. What it mirrors falls with exp(-6 r), measured in the game at 0.92,
// 0.72 and 0.33, so the mean is taken of that: the smoother places count for more.
export function classicRough(m,texel,t,n=5000){
 const hooks=(m.hooks||[]).join('/'),tar=/zvTar/.test(hooks),road=/daylight\d+a?road/.test(hooks),paved=/daylight\d+a?paved/.test(hooks)
 if(!tar&&!road)return null
 const rnd=random(5),read=m.roughnessMap!=null?texel(m.roughnessMap):()=>[1,1,1];let sum=0
 for(let i=0;i<n;i++){
  const x=rnd()*1600-800,z=rnd()*1600-800;let r=(m.roughness??1)*toMap(read(rnd)[1])
  if(road||paved)r=clamp(r+.095*(noise(x*1.39,z*1.39)-.5),.46,.96)
  if(tar)r=mix(r,toMap(t.zvTarRough()[1]),.17+.59*step(.4,.8,noise(x*.042,z*.042)+.23*noise(x*.29,z*.29)))
  sum+=Math.exp(-6*r)
 }
 // The town shader makes repairs, cracks and grit matt on top of this (zsRoad), about .04.
 return -Math.log(sum/n)/6-.04
}
// The readers below decode sRGB. A map of roughness is plain numbers, so back again.
const toMap=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055

// ---- table ----------------------------------------------------------------------
const PAINTED=1024
export async function tones({raw,out}){
 const {default:sharp}=await import('sharp'),json=f=>JSON.parse(readFileSync(f,'utf8'))
 const scene=json(raw+'/scene.json'),map=json(where.rulesOf(out)),doc=json(out+'/mat/materials.json'),families=json(new URL('../materials/families.json',import.meta.url))
 const pictures=new Map()
 // 256 px keep the spread that the clamps above react to.
 const load=async file=>{if(!pictures.has(file)){const d=await sharp(file).removeAlpha().toColourspace('srgb').resize(256,256,{fit:'fill'}).raw().toBuffer();pictures.set(file,rnd=>{const i=Math.floor(rnd()*65536)*3;return [LIN[d[i]],LIN[d[i+1]],LIN[d[i+2]]]})}return pictures.get(file)}
 const t={},own=random(11)
 for(const [k,f] of Object.entries({zvTar:'Street/zvTar',zvRender:'Street/zvRender',zvAggregate:'Street/zvAggregate',zvTarRough:'Street/zvTar_rough',grass_lawn:'PBR/grass_lawn_col',roof_tile_red:'PBR/roof_tile_red_col',roof_tile_aged:'PBR/roof_tile_aged_col'})){const r=await load('../Assets/'+f+'.jpg');t[k]=()=>r(own)}
 for(const m of scene.materials)if(m.hooks?.length)for(const id of [m.map,m.roughnessMap])if(id!=null&&scene.textures[id]?.file)await load(raw+'/'+scene.textures[id].file)
 const rows=new Map()
 for(const [k,m] of scene.materials.entries()){
  const to=map[k],row=to&&doc.rows[to.id];if(!row||to.cls===2||row.flags&(8|16))continue
  const bay=m.source==='mats'&&families.bays[m.family]
  const look=classicLook(m,id=>pictures.get(raw+'/'+scene.textures[id].file),t,bay?[1,3,5].map(i=>linear(parseInt(bay.tint.slice(i,i+2),16)/255)):null)
  if(!look)continue
  const r=rows.get(to.id)||{id:to.id,row,from:[],sum:[0,0,0],lawn:false,clay:false,rough:[]},rough=classicRough(m,id=>pictures.get(raw+'/'+scene.textures[id].file),t)
  if(rough!=null)r.rough.push(rough)
  r.from.push(m.family);r.sum=r.sum.map((v,i)=>v+look.mean[i]);r.lawn||=look.lawn;r.clay||=look.clay;rows.set(to.id,r)
 }
 const list=[...rows.values()].map(r=>({...r,mean:r.sum.map(v=>v/r.from.length),rough:r.rough.length?r.rough.reduce((a,b)=>a+b)/r.rough.length:null}))
 // These two lie on or beside the ground cover of the town. Other sites have a green of
 // their own in the vertices.
 const field=list.find(r=>r.from.includes('grass'))
 if(field)for(const row of doc.rows)if(row.class==='grass'&&row.scan==='grass_lawn'&&/^town_grass(_2)?$/.test(row.name)&&!rows.has(row.id))list.push({id:row.id,row,from:['next to the lawn'],mean:field.mean,lawn:true})
 return {list,doc}
}
export function apply(table,doc,list){
 const at=id=>((id>>6)*256+(id&63)*4)*4,done=[]
 for(const r of list){
  const o=at(r.id),row=doc.rows[r.id],layer=doc.layers[row.layer],painted=table[o+8]&PAINTED
  const now=layer&&!painted?[0,1,2].map(i=>table[o+i]*layer.mean[i]):[...table.subarray(o,o+3)]
  const tint=layer&&!painted?r.mean.map((v,i)=>Math.min(30,v/Math.max(layer.mean[i],.004))):r.mean.map(v=>Math.min(1,v))
  for(let i=0;i<3;i++)table[o+i]=tint[i]
  // The shader multiplies it with the scan, whose mean is in the list of layers.
  if(r.rough!=null&&layer?.rough)table[o+5]=r.rough/layer.rough
  table[o+8]=table[o+8]|(r.lawn?LOOK.lawn:0)|(r.clay?LOOK.clay:0)
  done.push({name:row.name,class:row.class,from:r.from,before:now,after:r.mean,rough:r.rough})
 }
 return done
}

async function main(){
 process.chdir(fileURLToPath(new URL('../..',import.meta.url)))
 const take=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)||d,has=k=>process.argv.includes('--'+k)
 const raw=take('raw',where.raw),out=take('out',where.city),file=out+'/mat/table.bin'
 if(!existsSync(file)){console.error('No table yet, run materials.mjs first');process.exit(3)}
 const bytes=readFileSync(file),table=new Float32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
 const {list,doc}=await tones({raw,out}),done=apply(table,doc,list),hex=c=>c.map(v=>v.toFixed(3)).join(' ')
 if(has('list'))for(const d of done)console.log(d.name.padEnd(28),d.class.padEnd(9),hex(d.before),'->',hex(d.after),' x',d.after.map((v,i)=>(v/Math.max(d.before[i],1e-4)).toFixed(2)).join(' '),' ',d.from.slice(0,3).join(', '),d.rough!=null?'rough '+d.rough.toFixed(2):'')
 // For a trial in a running page: zv.town.materials.table.
 if(take('json'))writeFileSync(take('json'),JSON.stringify(Object.fromEntries(list.map(r=>{const o=((r.id>>6)*256+(r.id&63)*4)*4;return [r.id,[...table.subarray(o,o+3),table[o+8],table[o+5]].map(v=>+v.toFixed(4))]}))))
 if(!has('dry')){writeFileSync(file+'.tmp',Buffer.from(table.buffer));renameSync(file+'.tmp',file)}
 console.log(done.length+' of '+doc.rows.length+' rows have the colour of the classic town'+(has('dry')?' (nothing written)':''))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
