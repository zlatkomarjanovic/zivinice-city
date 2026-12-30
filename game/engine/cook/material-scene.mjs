// Gives every material of the raw dump a row of the material table: which scan
// its surface has, in which colour, how the mesh maps it and which pictures go to
// the atlas. The rules by name are data, see engine/materials/families.json. The
// colour always comes from the dump. Used by materials.mjs.
import {readFileSync,writeFileSync,existsSync,rmSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {LIN,linear,encode,luminance as lum} from './scan-tools.mjs'
import {finishOf} from '../../pbr.js'
const json=f=>JSON.parse(readFileSync(f,'utf8'))
const r5=v=>+v.toFixed(5),hue=c=>{const t=Math.max(...c),l=Math.min(...c),d=t-l;if(d<1e-6)return[0,0,t];const h=t===c[0]?(c[1]-c[2])/d%6:t===c[1]?(c[2]-c[0])/d+2:(c[0]-c[1])/d+4;return[(h*60+360)%360,d/t,t]}

// ---- what the meshes say about a material -------------------------------------
// Names and places of everything that carries it, the size of one unit of uv in
// metres, how much of it stands upright and whether single triangles reach beyond
// one repeat of the picture.
function survey(scene,bin){
 const about=scene.materials.map(()=>({names:new Set(),owners:new Set(),uses:0,tris:0,area:0,upright:0,du:[],dv:[],spread:false,uv:false,box:[1,1,0,0],tone:[0,0,0],weigh:0,hues:[1,1,1,0,0,0]}))
 const f32=(o,n)=>new Float32Array(bin.buffer,bin.byteOffset+o,n)
 const aligned=(o,n)=>o%4?new Float32Array(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+n*4)):f32(o,n)
 const index=e=>{if(!e)return null;const [o,n,s]=e;return s===4?new Uint32Array(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+n*4)):s===2?new Uint16Array(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+n*2)):new Uint8Array(bin.buffer,bin.byteOffset+o,n)}
 const seen=new Map()
 const visit=(part,m,label,owner,times=1)=>{
  const g=scene.geos[part.geo];if(!g)return
  const ix=index(g.index),count=ix?ix.length:g.pos[1]
  const groups=part.groups||[[0,count,part.mat]]
  for(const [start,n,k] of groups){
   const a=about[k];if(!a)continue
   if(label)a.names.add(label);if(owner)a.owners.add(owner)
   a.uses+=times;a.tris+=n/3*times
   // A shape that comes again and again has told everything the first time.
   const key=k+'/'+part.geo+'/'+start,before=seen.get(key)||0;if(before>=2)continue;seen.set(key,before+1)
   const P=aligned(g.pos[0],g.pos[1]*3),U=g.uv?aligned(g.uv[0],g.uv[1]*2):null,C=scene.materials[k].vertexColors&&g.col?aligned(g.col[0],g.col[1]*3):null
   const picture=scene.materials[k],pictured=U&&(picture.map??picture.alphaMap??picture.emissiveMap)!=null
   const step=pictured?1:Math.max(1,Math.floor(n/3/160)),R=picture.repeat||[1,1],O=picture.offset||[0,0]
   for(let t=start;t+2<start+n;t+=3*step){
    const v=[0,1,2].map(i=>ix?ix[t+i]:t+i),p=v.map(i=>{const x=P[i*3],y=P[i*3+1],z=P[i*3+2];return m?[m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z]:[x,y,z]})
    const e=p[1].map((c,i)=>c-p[0][i]),f=p[2].map((c,i)=>c-p[0][i]),N=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],s=Math.hypot(...N)
    if(!(s>1e-9))continue
    a.area+=s*.5*step;if(Math.abs(N[1]/s)<.5)a.upright+=s*.5*step
    if(C){a.weigh+=s;for(let c=0;c<3;c++){const w=(C[v[0]*3+c]+C[v[1]*3+c]+C[v[2]*3+c])/3;a.tone[c]+=w*s;a.hues[c]=Math.min(a.hues[c],w);a.hues[c+3]=Math.max(a.hues[c+3],w)}}
    if(!U)continue
    a.uv=true
    const q=v.map(i=>[U[i*2]*R[0]+O[0],U[i*2+1]*R[1]+O[1]])
    if(pictured&&!a.spread)for(const c of [0,1]){
     const lo=Math.min(q[0][c],q[1][c],q[2][c]),hi=Math.max(q[0][c],q[1][c],q[2][c]),whole=Math.floor(lo+.004)
     if(hi-whole>1.02)a.spread=true;a.box[c]=Math.min(a.box[c],lo-whole);a.box[c+2]=Math.max(a.box[c+2],hi-whole)
    }
    if(a.du.length<1200){
     const a1=q[1][0]-q[0][0],b1=q[1][1]-q[0][1],a2=q[2][0]-q[0][0],b2=q[2][1]-q[0][1],d=a1*b2-a2*b1
     if(Math.abs(d)>1e-10){
      const du=Math.hypot(...e.map((c,i)=>(c*b2-f[i]*b1)/d)),dv=Math.hypot(...e.map((c,i)=>(f[i]*a1-c*a2)/d))
      a.du.push([du,s]);a.dv.push([dv,s])
     }
    }
   }
  }
 }
 const label=o=>[o.name,...String(o.path||'').split('/').slice(-3)].filter(Boolean).join(' ').replace(/\d{3,}/g,'')
 for(const o of scene.meshes)visit(o,o.m,label(o),o.owner)
 for(const o of scene.sets){const n=o.count,M=o.matrices?aligned(Array.isArray(o.matrices)?o.matrices[0]:o.matrices,16):null;visit(o,M,label(o),o.owner,n)}
 for(const k of scene.kit||[])for(const [i,l] of k.levels.entries())for(const p of l)visit(p,p.m,i?'':k.name,'kit')
 // Houses and whatever else the dump holds: anything with a shape and a material.
 const known=new Set(['meshes','sets','kit','geos','materials','textures','logic','fields','lines','trees'])
 const walk=(o,name,depth)=>{
  if(!o||typeof o!=='object'||depth>7)return
  if(Array.isArray(o)){if(o.length&&typeof o[0]==='number')return;for(const x of o)walk(x,name,depth+1);return}
  const here=o.name||name
  if(typeof o.geo==='number'&&(typeof o.mat==='number'||Array.isArray(o.groups)))visit(o,Array.isArray(o.m)?o.m:null,label({name:here,path:o.path}),o.owner||name)
  for(const [k,x] of Object.entries(o))if(k!=='groups'&&k!=='m')walk(x,here,depth+1)
 }
 for(const [k,o] of Object.entries(scene))if(!known.has(k))walk(o,k,0)
 // The middle value by area, and whether most of the surface agrees with it.
 const middle=list=>{
  if(!list.length)return null
  const s=[...list].sort((a,b)=>a[0]-b[0]),all=s.reduce((n,v)=>n+v[1],0);let n=0,m=s[0][0];for(const v of s){n+=v[1];if(n>=all/2){m=v[0];break}}
  return {m,same:s.reduce((k,v)=>k+(v[0]>m/1.25&&v[0]<m*1.25?v[1]:0),0)/all}
 }
 for(const a of about){a.tone=a.weigh?a.tone.map(v=>v/a.weigh):null;a.u=middle(a.du);a.v=middle(a.dv);delete a.du;delete a.dv}
 return about
}

// ---- pictures ------------------------------------------------------------------
const PAD=8
async function look(file){
 // Mean colour and how the alpha is used.
 const {data,info}=await sharp(file).ensureAlpha().resize(96,96,{fit:'fill'}).raw().toBuffer({resolveWithObject:true})
 let clear=0,half=0,w=0;const mean=[0,0,0]
 for(let i=0;i<info.width*info.height;i++){const a=data[i*4+3]/255;if(a<.06)clear++;else if(a<.94)half++;w+=a;for(let c=0;c<3;c++)mean[c]+=LIN[data[i*4+c]]*a}
 const n=info.width*info.height
 return {mean:mean.map(v=>v/Math.max(w,1e-3)),clear:clear/n,half:half/n}
}
// Colour under transparent texels spreads from the opaque ones, else black or
// white fringes appear in the small mips.
function bleed(p,w,h){
 let open=false;for(let i=3;i<p.length;i+=4)if(p[i]<8){open=true;break}
 if(!open)return
 const levels=[{w,h,d:Float32Array.from({length:w*h*4},(_,i)=>i%4===3?p[i]/255:p[i]*p[i-i%4+3]/255)}]
 for(let l=levels[0];l.w>1||l.h>1;){
  const W=Math.max(1,l.w>>1),H=Math.max(1,l.h>>1),d=new Float32Array(W*H*4)
  for(let y=0;y<l.h;y++)for(let x=0;x<l.w;x++){const o=(Math.min(H-1,y>>1)*W+Math.min(W-1,x>>1))*4,i=(y*l.w+x)*4;for(let c=0;c<4;c++)d[o+c]+=l.d[i+c]}
  for(let i=0;i<d.length;i+=4)if(d[i+3]>1)for(let c=0;c<4;c++)d[i+c]/=d[i+3]
  for(let i=3;i<d.length;i+=4)d[i]=Math.min(1,d[i])
  levels.push(l={w:W,h:H,d})
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(p[i+3]>=128)continue
  for(let k=1;k<levels.length;k++){const l=levels[k],o=(Math.min(l.h-1,y>>k)*l.w+Math.min(l.w-1,x>>k))*4;if(l.d[o+3]>.02){for(let c=0;c<3;c++)p[i+c]=Math.min(255,Math.round(l.d[o+c]/l.d[o+3]));break}}
 }
}
// Skyline packing, highest pictures first.
function place(list,PAGE){
 const pages=[]
 for(const it of [...list].sort((a,b)=>b.ch-a.ch||b.cw-a.cw||(a.key<b.key?-1:1))){
  let best=null
  for(const [n,p] of pages.entries()){
   for(let i=0;i<p.length;i++){
    let x=p[i].x,y=0,left=it.cw,j=i
    if(x+it.cw>PAGE)break
    while(left>0){y=Math.max(y,p[j].y);left-=p[j].w;j++}
    if(y+it.ch>PAGE)continue
    if(!best||n===best.n&&(y<best.y||y===best.y&&x<best.x))best={n,x,y}
   }
   if(best)break
  }
  if(!best){pages.push([{x:0,y:0,w:PAGE}]);best={n:pages.length-1,x:0,y:0}}
  it.page=best.n;it.x=best.x;it.y=best.y
  const out=[],p=pages[best.n],x0=best.x,x1=best.x+it.cw
  for(const s of p){
   const a=s.x,b=s.x+s.w
   if(b<=x0||a>=x1){out.push(s);continue}
   if(a<x0)out.push({x:a,y:s.y,w:x0-a})
   if(b>x1)out.push({x:x1,y:s.y,w:b-x1})
  }
  out.push({x:x0,y:best.y+it.ch,w:it.cw});out.sort((a,b)=>a.x-b.x)
  pages[best.n]=out.reduce((l,s)=>{const q=l.at(-1);if(q&&q.y===s.y&&q.x+q.w===s.x)q.w+=s.w;else l.push({...s});return l},[])
 }
 return pages.length
}

// ---- rules ---------------------------------------------------------------------
export async function assign({raw,scans,library,say}){
 const scene=json(raw+'scene.json'),families=json('engine/materials/families.json'),sets=json('../Assets/PBR/index.json'),legacy=json('../Assets/materials.json')
 const council={};for(const f of ['alloy','granite','panel','plaster','glass'])if(existsSync('../Assets/Council/council_'+f+'_col.jpg'))council['council_'+f]=(await look('../Assets/Council/council_'+f+'_col.jpg')).mean
 const bin=readFileSync(raw+'geo.bin'),about=survey(scene,bin)
 say(scene.materials.length+' materials, '+scene.textures.length+' textures looked at')
 const rules=families.text.map(([t,to])=>[new RegExp(t,'i'),to,t]),first=families.first.map(([t,to])=>[new RegExp(t,'i'),to,t])
 // Pictures are known by their bytes: the dump may have been made with an older set
 // of the same key, those are kept in _replaced.
 const known=new Map()
 for(const d of ['../Assets/PBR/','../Assets/PBR/_replaced/','../Assets/Council/','../Assets/Street/','../Assets/'])
  if(existsSync(d))for(const f of readdirSync(d))if(/\.(jpe?g|png|webp)$/.test(f)){const h=createHash('sha256').update(readFileSync(d+f)).digest('hex').slice(0,20);if(!known.has(h))known.set(h,f.replace(/\.\w+$/,''))}
 const looks=new Map(),seen=async id=>{if(!looks.has(id))looks.set(id,await look(raw+scene.textures[id].file));return looks.get(id)}
 const rows=new Map(),named=new Set(),result=[],pictures=new Map(),notes={}
 const say2=(k,v)=>{(notes[k]??=[]).push(v)}
 // One row for all materials that look the same.
 const row=r=>{const k=JSON.stringify(r);if(!rows.has(k))rows.set(k,{name:'',...r});return rows.get(k)}
 const setOf=id=>{const t=id==null?null:scene.textures[id];if(!t)return null;const h=t.file.slice(4,24),n=known.get(h)||t.name.replace(/\.\w+$/,'');if(families.files[h])return {image:h,scan:families.files[h]};const m=/^(.*)_(col|nor|arm)$/.exec(n);return m&&families.classic[m[1]]?{classic:m[1]}:families.images[n]?{image:n,scan:families.images[n]}:families.bays[n]?{bay:n}:null}
 const surface=(cls,scan,extra={})=>({class:cls,scan,...extra})

 for(const [k,m] of scene.materials.entries()){
  const a=about[k],owner=[...a.owners].join(' '),color=m.color||[1,1,1],tones=m.vertexColors
  const plainName=m.family.replace(/^[\w-]+:/,'').split('|')[0],own=[plainName,m.name,m.finish].filter(Boolean).join(' | '),objects=[...a.names].slice(0,24).join(' | ')
  const base=m.source==='mats'?m.family:null
  const area=a.area/Math.max(1,a.uses),glassy=/glass|staklo|\bpane\b|glazing|vitrin|window|prozor|windscreen/i.test(own)
  const e=(m.emissive||[0,0,0]).map(v=>v*(m.emissiveIntensity||0)),ne=m.night?.emissive?m.night.emissive.map(v=>v*(m.night.emissiveIntensity??1)):e
  const map=setOf(m.map),only=map?null:setOf(m.normalMap??m.roughnessMap)
  let cls=0,uv='world',scale=1,rect,why,to
  const done=(r,extra={})=>result.push({row:r,cls:extra.cls??cls,uv:extra.uv??uv,...(extra.scale?{scale:extra.scale}:{}),...(extra.rect?{rect:extra.rect}:{}),...(extra.ground?{ground:true}:{}),why})
  const name=n=>{named.add(n);return {library:n}}
  // Metres per repeat of the scan, when the mesh is mapped evenly. Otherwise the
  // shader projects the scan from the world.
  const metric=()=>a.u?.same>.7&&a.v?.same>.7&&[a.u.m,a.v.m].every(v=>v>.02&&v<60)?[r5(a.u.m),r5(a.v.m)]:null
  if(m.type==='ShaderMaterial'||m.type==='RawShaderMaterial'){why='shader';done(name('plain_dark'),{cls:4,uv:'raw'});say2('shader',m.family);continue}

  // Base materials of the town.
  if(base&&families.base[base]&&families.base[base]!=='picture'){
   const n=families.base[base],r=library.rows[n],glass=r.class==='glass';why='base'
   if(glass){done(row({class:'glass',scan:null,tint:r.tint,rough:r.rough,flags:['glass',...(base==='water'?[]:['interior'])],frame:[base==='vitrine'?4:base==='archGlass'?3:0,0,0,0]}),{cls:2});continue}
   done(name(n),{cls:base==='stripe'?3:0,ground:library.classes[r.class].flags.includes('ground')});continue
  }
  const bay=base&&families.bays[base]?base:map?.bay
  if(bay){
   const b=families.bays[bay],c=scans[b.wall].class;why='bay '+bay
   const tint=linearHexColor(b.tint).map((v,i)=>v*(base?1:color[i]))
   done(row({class:c,scan:b.wall,tint:tint.map(r5),wear:.4,flags:[...library.classes[c].flags,'interior'],unit:[b.window[0]+(b.front||0),b.window[1],b.window[2]]}),{uv:'raw'});continue
  }

  // Panes.
  const clear=m.transparent&&m.opacity<.97&&!m.alphaTest,seeThrough=m.transmission>0||clear&&m.map==null&&m.alphaMap==null
  const mirror=!m.transparent&&!m.alphaTest&&m.map==null&&(m.finish==='shopGlass'||/house_glass|car glass|^glass_dark$/.test(m.name+' '+plainName)||m.roughness<.26&&m.metalness>.3&&m.metalness<.6&&!/paint|metal|chrome|trim|lamp|enamel|\bcar\b|outside/i.test(own+' '+objects))
  if(mirror||m.transmission>0||glassy&&(clear||m.transparent)&&(m.map==null||setOf(m.map)||/glass/i.test(scene.textures[m.map].name))&&!(m.alphaTest>0)||seeThrough&&m.roughness<.35&&m.type!=='MeshBasicMaterial'&&!m.poly){
   const text=own+' '+objects+' '+owner,car=/\bcar\b|\bbus\b|vehicle|windscreen|\bM4\b|\btaxi\b|kombi/i.test(own+' '+objects)
   const frost=/frost|milk|mlijec/i.test(own)||m.roughness>.3
   const room=!car&&!frost&&m.opacity>.55&&(mirror||a.upright>a.area*.6&&area>.3)&&!/foyer|unutra|interior|inside|lučni prozori/i.test(own+' '+objects)
   const use=m.finish==='shopGlass'&&!/skol|gimnaz|crkv|hotel|hala/i.test(text)?4:/shop|vitrin|store|cafe|kafe|salon|butik|pekar|market|ducan|izlog/i.test(text)?4:/home|house|kuca|apartment|stan\b|flat/i.test(text)?1:/council|bank|office|ured|civic|school|skola/i.test(text)?3:0
   // Dark panes keep their hue, the shader needs only that and the darkness.
   const seenAs=color.map((v,i)=>v*(a.tone?a.tone[i]:1)),l=Math.max(lum(seenAs),1e-4),t=seenAs.map(v=>r5(Math.min(.35,v*Math.min(1,.05/l+(car?0:.35)))))
   why='pane'+(room?' with rooms':car?' of a car':'');done(row({class:'glass',scan:null,tint:t,rough:r5(frost?Math.max(.35,m.roughness):Math.min(.12,Math.max(.03,m.roughness))),wear:car?.1:.25,flags:['glass',...(room?['interior']:[])],frame:[room?use:0,0,0,0]}),{cls:2});continue
  }

  // Colour of the surface as measured albedo.
  let albedo=color,free=false
  const classicKey=m.source==='pbr'&&families.classic[m.family]?m.family:map?.classic||null
  const mean=key=>sets[key]?.mean||council[key]||null
  // The palette of the town is measured colour. Its scans only bring relief.
  if(base&&families.flat[base])albedo=color
  else if(classicKey&&(m.map!=null||m.source!=='pbr')&&mean(classicKey)){
   const n=mean(classicKey),asked=m.options?.color??sets[classicKey]?.tint
   // street-building-build.js: the wall has its colour per corner and the scan averages 1.
   if(m.base===true&&color.every(v=>v===1)){albedo=[1,1,1];free=true}
   else if(Array.isArray(m.base)){albedo=m.base;free=true}
   else if(m.source==='pbr'&&asked!==undefined){
    const c=typeof asked==='number'?[asked>>16&255,asked>>8&255,asked&255].map(v=>linear(v/255)):typeof asked==='string'?linearHexColor(asked):asked
    const hex=c.map(v=>Math.round(encode(v)*255).toString(16).padStart(2,'0')).join(''),f=finishOf(classicKey,c,n,hex)
    // Colours that were changed after the material was made keep their change.
    const gain=color.map((v,i)=>{const g=v/Math.max(f.tint[i],1e-4),h=v/Math.max(c[i],1e-4);return Math.abs(h-1)<.03?1:Math.abs(g-1)<.03?1:Math.min(4,g)})
    albedo=f.tint.map((v,i)=>v*gain[i]*(f.mean?1:n[i]));free=!f.mean
   }else{albedo=color.map((v,i)=>v*n[i]);free=true}
  }else if(map?.image){
   const n=(await seen(m.map)).mean;albedo=color.map((v,i)=>v*n[i]);free=true
  }
  const solid=families.solid[m.name]
  if(solid){albedo=linearHexColor(solid[2]).map((v,i)=>v*color[i]);to=solid;why='known '+m.name}
  const picture=!solid&&(m.map!=null&&!map||m.map==null&&m.alphaMap!=null)

  // Pictures: signs, canvases, leaves with their outline, painted facades.
  if(picture){
   const id=m.map??m.alphaMap,t=scene.textures[id]
   if(t?.file){
    const q=await seen(id),cut=m.alphaTest>0,see=m.transparent&&(q.clear+q.half>.02||m.alphaMap!=null||m.opacity<.98)
    cls=cut?1:see||m.poly&&m.poly[0]<0?3:0
    const repeats=a.spread,mapped=a.uv
    const width=a.u&&a.u.m<200?a.u.m:4,height=a.v&&a.v.m<200?a.v.m:4
    const shape=[id,m.alphaMap??-1,see?r5(m.opacity):1,repeats?1:0].join()
    let p=pictures.get(shape)
    if(!p)pictures.set(shape,p={key:shape,id,alpha:m.map!=null?m.alphaMap:null,mask:m.map==null,opacity:see?m.opacity:1,repeats,need:[0,0],box:[1,1,0,0],flip:t.flip,w:t.w,h:t.h,file:t.file,names:new Set()})
    for(const c of [0,1]){p.box[c]=Math.min(p.box[c],a.box[c]);p.box[c+2]=Math.max(p.box[c+2],a.box[c+2])}
    // Not less than 200 pixels per metre, so up to 400: crisp from two steps away.
    p.need[0]=Math.max(p.need[0],Math.min(t.w,width*200));p.need[1]=Math.max(p.need[1],Math.min(t.h,height*200));p.names.add(m.family)
    // Same emission as picture: the lit sign. Others only glow evenly.
    const glow=m.emissiveMap!=null&&m.emissiveMap!==m.map?0:Math.max(lum(ne),0)/Math.max(lum(color),.05)
    const dim=m.type==='MeshBasicMaterial'?.8:.88
    why='picture';
    const leaf=/leaf|leaves|foliage|krosnj|list|hedge|grass|trava|bush|flower|cvije/i.test(own+' '+t.name)
    done(row({class:'plain',scan:null,tint:color.map(v=>r5(Math.max(v,.004)*(leaf?1:dim))),exact:true,rough:r5(m.type==='MeshBasicMaterial'?.8:Math.max(.12,m.roughness)),metal:0,wear:leaf?0:.12,macro:leaf?.5:.1,night:r5(Math.min(4,glow)),flags:['atlas',mapped?'uv':'world',...(repeats?['repeat']:[]),...(m.side==='double'?['double']:[])],picture:shape}),repeats?{uv:'raw'}:{uv:'atlas',rect:[0,0,1,1]})
    continue
   }
   say2('picture missing',m.family)
  }

  // Light sources.
  const lit=Math.max(lum(ne),lum(e))
  if(/^emissive|light(s|ing)?\b|lamp glow|bulb|LED|headlamp|tail ?lamp|svjetl|sijal|neon/i.test(plainName)&&(lit>.02||m.type==='MeshBasicMaterial')||m.type==='MeshBasicMaterial'&&/glow|light|\blit\b|bulb|rasvjet|diffuser/i.test(own+' '+objects)||lum(ne)>.6&&area<4&&!/^lit_/.test(plainName)){
   const top=Math.max(...ne,...e,1e-4),src=lum(ne)>lum(e)?ne:e,c=lit>.02?src.map(v=>v/top):color.map((v,i)=>v*(a.tone?a.tone[i]:1))
   why='light source';done(row({class:'emissive',scan:null,tint:c.map(v=>r5(Math.max(.03,v*.75))),night:r5(Math.min(8,Math.max(.6,lit/.5)))}));continue
  }

  const search=(s,tag,list=rules)=>{if(!to&&s)for(const [x,t,src] of list)if(x.test(s)){to=t;why=tag+' '+(x.exec(s)[0]||src).trim();break}}
  // Which scan: the set the author chose, then the names, then the figures.
  if(solid);
  else if(base&&families.flat[base])to=families.flat[base],why='base '+base
  else if(classicKey)to=families.classic[classicKey],why='set '+classicKey
  else if(map?.image)to=[scans[map.scan].class,map.scan],why='image '+(scene.textures[m.map].name)
  if(!to)search(own+' | '+objects,'known',first)
  if(!to&&only?.classic)to=families.classic[only.classic],why='relief '+only.classic
  else if(!to&&base&&/^stucco\d|^(limestone|trim|peach|mint|civic|cement|dust|ivoryStone)$/.test(base))to=['plaster','plaster_fine'],why='base wall'
  search(own,'name')
  if(!to)search(m.hooks?.filter(h=>!/^(fn:|daylight|base|scans|world-|playerLight)/.test(h)).join(' '),'hook')
  // What the vertices say counts as colour too. Half metals are painted ones.
  const shown=albedo.map((v,i)=>v*(a.tone?a.tone[i]:1)),[H,S]=hue(shown),l=lum(shown),bare=m.metalness>=.6&&m.metalnessMap==null
  const mixed=a.tone&&[0,1,2].some(i=>a.hues[i+3]-a.hues[i]>.35),flat=a.area>0&&a.upright<a.area*.5
  if(!to&&m.metalness>.15&&!bare)to=/krov|roof/i.test(objects)?['sheet','sheet_box',{flags:['metal','roof']}]:['metal_paint','metal_paint'],why='half metal'
  if(!to&&!bare)search(objects,'object')
  // Names of streets are part of many objects, only flat things are roads.
  if(why?.startsWith('object')&&(!flat||m.roughness<.75)&&['asphalt','paving','roof','gravel','soil','grass'].includes(to[0]))to=null
  if(to&&to[0]!=='metal'&&bare&&!classicKey&&!base&&!['sheet','metal_paint'].includes(to[0]))to=null
  if(!to)for(const o of a.owners)if(families.owners[o]){to=families.owners[o];why='module '+o;break}
  if(!to){
   why='colour'
   if(mixed&&!bare)to=area>40?['concrete','concrete_smooth',{contrast:.5}]:['plastic','plastic_grain',{contrast:.5}]
   else if(bare)to=l<.12?['metal_paint','metal_paint']:['metal',H>25&&H<65&&S>.3?'metal_silver':m.roughness<.35?'metal_brushed':'metal_aluminium']
   else if(S>.55&&m.roughness<.85&&!mixed)to=['metal_paint','metal_paint']
   else if(H>62&&H<170&&S>.3&&m.roughness>.55)to=['plain',null,{rough:.75}]
   else if(m.roughness<.42)to=['metal_paint','metal_paint']
   else if(l<.04)to=['plastic','plastic_grain']
   else if(H>12&&H<48&&S>.4&&l<.35)to=['wood','wood_oak']
   else if(area>3&&a.upright>a.area*.5)to=['plaster','plaster_fine']
   else if(area>3)to=['concrete','concrete_smooth']
   else if(S<.18)to=l>.45?['plastic','plastic_smooth']:['concrete','concrete_smooth']
   else to=['metal_paint','metal_paint']
  }
  if(to[0]==='row'){done(name(to[1]),{cls:library.rows[to[1]].class==='glass'?2:0});continue}
  let [c,scan,extra]=to;if(!extra||solid)extra={}
  // Bare metal that the author left dark is painted.
  if(c==='metal'&&(!bare&&!['name','relie'].includes(why.slice(0,5))&&m.source!=='pbr'||l<.06))c='metal_paint',scan='metal_paint',extra={}
  const klass=library.classes[c],flags=new Set([...(klass.flags||[]),...(extra.flags||[])])
  if(m.side==='double'||extra.double)flags.add('double')
  // Ground flags only on what lies flat, wall flags only on what stands.
  if(a.area>0&&a.upright>a.area*.7&&flags.has('ground')&&c!=='marking')flags.delete('ground')
  if(c==='asphalt'&&!flags.has('ground')&&a.upright<a.area*.5)flags.add('ground')
  const at=scan&&(m.map!=null||m.normalMap!=null||m.roughnessMap!=null)?metric():null
  if(at&&(classicKey||map?.image)){uv='metres';scale=at}else flags.add('world')
  const rough=classicKey&&m.map!=null||m.roughnessMap!=null||base?extra.rough??klass.rough:m.type==='MeshBasicMaterial'||m.type==='MeshLambertMaterial'?extra.rough??klass.rough:r5(Math.min(1,Math.max(.08,m.roughness)))
  // Transparent without glass: a tinted film. Its alpha has to come from a picture.
  if(clear&&m.opacity<.97){
   const shape='solid,'+r5(m.opacity);if(!pictures.has(shape))pictures.set(shape,{key:shape,solid:m.opacity,need:[8,8],w:8,h:8,names:new Set([m.family]),flip:true})
   why='film';done(row({class:'plain',scan:null,tint:color.map(v=>r5(Math.max(.004,v))),exact:true,rough,wear:0,macro:0,night:r5(Math.min(4,lum(ne))),flags:['atlas','uv'],picture:shape}),{cls:3,uv:'atlas',rect:[0,0,1,1]});continue
  }
  const glow=lum(ne)>.004?Math.min(4,lum(ne)/Math.max(l,.03)):0
  if(c==='marking')cls=3
  // Colours in the vertices already hold the shade of every single object.
  const tint=albedo.map(v=>r5(Math.max(0,v)))
  done(row({class:c,scan,tint,...(tones?{exact:true}:free?{free:true}:{}),rough,...(extra.contrast!==undefined?{contrast:extra.contrast}:{}),...(extra.wear!==undefined?{wear:extra.wear}:a.owners.size&&/interior|inside|shopkit|foyer|enter|unutra/i.test(owner+' '+own)?{wear:.05}:{}),...(glow?{night:r5(glow)}:{}),flags:[...flags].sort()}),{ground:flags.has('ground'),...(uv==='metres'?{scale}:{})})
 }

 // Names that say something, for people who read the table.
 const users=new Map();result.forEach((r,k)=>{if(!r.row.library){const l=users.get(r.row)||[];l.push(k);users.set(r.row,l)}})
 const taken=new Set(Object.keys(library.rows)),list=[]
 for(const [r,ks] of users){
  const m=scene.materials[ks.sort((a,b)=>about[b].area-about[a].area)[0]]
  const stem=(m.family.replace(/^[\w-]+:/,'').split('|')[0]||m.name||r.class).normalize('NFD').replace(/[^\w]+/g,'_').replace(/^_+|_+$/g,'').toLowerCase().slice(0,28)||r.class
  const own=/^(canvas|image|meshstandard|standard|lambert|basic|physical|phong)/.test(stem)?r.class+'_'+(m.family.split(':')[0].replace(/[^\w]+/g,'_')):stem
  let n='town_'+own;for(let i=2;taken.has(n);i++)n='town_'+own+'_'+i
  taken.add(n);r.name=n;list.push(r)
 }

 // ---- atlas -------------------------------------------------------------------
 async function atlas({out,cache,tool,PAGE,sha,save,execFileSync,mipBytes}){
  const items=[...pictures.values()]
  for(const p of items){
   // Of canvases with many signs only the part that meshes show, with a margin.
   const b=p.repeats||p.solid!==undefined||p.box[2]<=p.box[0]?[0,0,1,1]:p.box,m=2
   const top=p.flip?1-b[3]:b[1],low=p.flip?1-b[1]:b[3],x0=Math.max(0,Math.floor(b[0]*p.w)-m),y0=Math.max(0,Math.floor(top*p.h)-m)
   p.cut=[x0,y0,Math.min(p.w,Math.ceil(b[2]*p.w)+m)-x0,Math.min(p.h,Math.ceil(low*p.h)+m)-y0]
   // Halving keeps text crisp, so only whole powers are taken off.
   let k=1;while(k<8&&p.w/k/2>=p.need[0]&&p.h/k/2>=p.need[1])k*=2
   k=Math.max(k,Math.max(p.cut[2],p.cut[3])/(PAGE-2*PAD))
   // With its margin a picture of 1024 would keep the other half of the page empty.
   const fit=v=>{for(const s of [PAGE/2,PAGE/4,PAGE/8])if(v>s-2*PAD&&v<s*1.04)return s-2*PAD;return Math.max(4,Math.floor(v/4)*4)}
   p.pw=fit(p.cut[2]/k);p.ph=fit(p.cut[3]/k)
   p.cw=p.pw+2*PAD;p.ch=p.ph+2*PAD
  }
  const count=place(items,PAGE),pages=Array.from({length:count},()=>Buffer.alloc(PAGE*PAGE*4,0))
  for(const g of pages)for(let i=0;i<g.length;i+=4){g[i]=g[i+1]=g[i+2]=118;g[i+3]=255}
  for(const p of items){
   let d
   if(p.solid!==undefined){d=Buffer.alloc(p.pw*p.ph*4,255);for(let i=3;i<d.length;i+=4)d[i]=Math.round(p.solid*255)}
   else{
    const [left,top,width,height]=p.cut
    d=await sharp(raw+p.file).ensureAlpha().extract({left,top,width,height}).resize(p.pw,p.ph,{fit:'fill',kernel:'lanczos3'}).raw().toBuffer()
    if(p.mask){for(let i=0;i<d.length;i+=4){d[i+3]=d[i+1];d[i]=d[i+1]=d[i+2]=255}}
    else if(p.alpha!=null){const m=await sharp(raw+scene.textures[p.alpha].file).removeAlpha().resize(p.w,p.h,{fit:'fill'}).extract({left,top,width,height}).resize(p.pw,p.ph,{fit:'fill'}).toColourspace('srgb').raw().toBuffer({resolveWithObject:true}),c=m.info.channels;for(let i=0;i<p.pw*p.ph;i++)d[i*4+3]=m.data[i*c+(c>1?1:0)]}
    if(p.opacity<1)for(let i=3;i<d.length;i+=4)d[i]=Math.round(d[i]*p.opacity)
    bleed(d,p.pw,p.ph)
   }
   const g=pages[p.page],wrap=(v,n)=>p.repeats?(v%n+n)%n:Math.min(n-1,Math.max(0,v))
   for(let y=-PAD;y<p.ph+PAD;y++)for(let x=-PAD;x<p.pw+PAD;x++){
    const i=(wrap(y,p.ph)*p.pw+wrap(x,p.pw))*4,o=((p.y+PAD+y)*PAGE+p.x+PAD+x)*4
    g[o]=d[i];g[o+1]=d[i+1];g[o+2]=d[i+2];g[o+3]=d[i+3]
   }
   // The page is turned over below, so that its first row is the bottom.
   // The frame is the place of the whole picture, also when only a part is there.
   const [cx,cy,cw,ch]=p.cut,sx=p.pw/cw/PAGE,sy=p.ph/ch/PAGE,hi=1-(p.y+PAD)/PAGE+cy*sy
   p.frame=[(p.x+PAD)/PAGE-cx*sx,p.flip?hi-p.h*sy:hi,p.w*sx,(p.flip?1:-1)*p.h*sy]
  }
  // Mips as texpack makes them: 2048 down to 4 pixels per side.
  const files=[],sizes=[];for(let s=PAGE;s>=4;s>>=1)sizes.push(s)
  const tails=[],hash=[]
  for(const [n,g] of pages.entries()){
   const t=Buffer.alloc(g.length);for(let y=0;y<PAGE;y++)g.copy(t,(PAGE-1-y)*PAGE*4,y*PAGE*4,(y+1)*PAGE*4)
   const id=sha('atlas1',readFileSync(tool),t),file=cache+id+'.atlas';hash.push(id)
   if(!existsSync(file)){const tmp=cache+id+'.rgba';writeFileSync(tmp,t);execFileSync(tool,['image',''+PAGE,''+PAGE,tmp,file],{stdio:'inherit'});rmSync(tmp)}
   const b=readFileSync(file);let at=0
   for(const [m,s] of sizes.entries()){
    const bytes=mipBytes(s)
    if(s>256){const f='a'+String(n).padStart(2,'0')+'.m'+m+'.bin';save(f,b.subarray(at,at+bytes));files.push(f)}
    else (tails[m]??=[]).push(b.subarray(at,at+bytes))
    at+=bytes
   }
   if(b.length<at)throw Error('Atlas page is short')
   await sharp(g,{raw:{width:PAGE,height:PAGE,channels:4}}).removeAlpha().jpeg({quality:80}).toFile('.venv/cook/atlas-'+n+'.jpg')
  }
  if(count)save('atlas.tail.bin',Buffer.concat(tails.flat().filter(Boolean)))
  for(const r of list)if(r.picture!==undefined){const p=pictures.get(r.picture);r.page=p.page;r.frame=p.frame.map(v=>+v.toFixed(7))}
  const used=items.reduce((s,p)=>s+p.cw*p.ch,0)/(count*PAGE*PAGE||1)
  say(items.length+' pictures on '+count+' atlas pages, '+(used*100).toFixed(0)+' % full')
  return {size:PAGE,pages:count,big:3,levels:sizes.length,tail:'atlas.tail.bin',files,hash,format:'BC7 sRGB',pictures:items.map(p=>({page:p.page,x:p.x+PAD,y:p.y+PAD,w:p.pw,h:p.ph,repeat:!!p.repeats,for:[...p.names].slice(0,3)}))}
 }
 const finish=id=>result.map(r=>{const n=r.row.library||r.row.name;if(!(n in id))throw Error('No row '+n);return {id:id[n],cls:r.cls,uv:r.uv,...(r.scale?{scale:r.scale}:{}),...(r.rect?{rect:r.rect}:{}),...(r.ground?{ground:true}:{}),row:n,why:r.why}})
 const by={};result.forEach((r,k)=>{const w=r.why.split(' ')[0];const s=(by[w]??=[0,0]);s[0]++;s[1]+=about[k].tris})
 say('by '+Object.entries(by).sort((a,b)=>b[1][0]-a[1][0]).map(([k,v])=>k+' '+v[0]).join(', '))
 for(const [k,v] of Object.entries(notes))say(k+': '+v.length+' ('+[...new Set(v)].slice(0,6).join(', ')+')')
 return {named,rows:list,images:[],atlas,finish,about,result,scene}
}
const linearHexColor=h=>[1,3,5].map(i=>linear(parseInt(h.slice(i,i+2),16)/255))
