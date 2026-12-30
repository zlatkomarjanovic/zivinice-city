// Checks the material library: sources and licences, named materials, the cooked
// table and textures, and that every material of the raw dump has a row.
//   node engine/test-materials.mjs               against ../Assets/Cooked/raw
//   node engine/test-materials.mjs --raw=<dir>   against another dump, also an unfinished one
//   --out=<dir>                                  another cooked town (engine/cook/where.cjs)
// The cooked parts are skipped with a note when they are not there.
import assert from 'node:assert/strict'
import {readFileSync,existsSync,statSync,openSync,readSync,closeSync} from 'node:fs'
import {decodeBC7,decodeBC5} from './surface-arrays.js'
import {FLAG,layout,mipBytes,plausible,hexLinear,sceneMark} from './cook/materials.mjs'
import {FLAG as SHADER} from './surface-glsl.js'
import {finishOf} from '../pbr.js'
import {LIN,luminance} from './cook/scan-tools.mjs'
import where from './cook/where.cjs'
const json=f=>JSON.parse(readFileSync(f,'utf8')),notes=[],ok=t=>console.log('ok  '+t)

// ---- scans -------------------------------------------------------------------
const scans=json('engine/materials/scans.json'),index=json('../Assets/PBR/scans/index.json'),credits=readFileSync('CREDITS.md','utf8')
const names=Object.keys(scans),sources=new Set(names.map(n=>scans[n].source))
assert(sources.size>=70,sources.size+' distinct scans')
for(const n of names){
 const d=scans[n],i=index.scans[n];assert(i,'not fetched: '+n);assert.equal(i.source,d.source,n+' was fetched from another source')
 const [site,id]=d.source.split(':')
 if(site==='own')assert(existsSync(id),n+' script is missing')
 else{
  assert.equal(i.licence,'CC0-1.0',n);assert(index.licences[site]?.licence==='CC0-1.0'&&/^\d{4}-\d\d-\d\d$/.test(index.licences[site].checked),site+' licence was not read')
  assert(i.page.startsWith({polyhaven:'https://polyhaven.com/a/',ambientcg:'https://ambientcg.com/a/'}[site]),n+' '+i.page)
 }
 assert(credits.includes(id),n+' is not in CREDITS.md')
 for(const m of ['col','nor'])assert(statSync('../Assets/PBR/scans/'+n+'/'+m+'.jpg').size>5000,n+' '+m)
 assert(d.size>=.1&&d.size<=30&&d.class,n+' size or class')
 if(d.unit)assert(d.structured&&d.unit.length===3&&d.unit[0]>=1&&d.unit[1]>=1,n+' unit')
}
ok(names.length+' scans, '+sources.size+' distinct sources, all CC0 or own work')
const classic=json('../Assets/PBR/index.json'),wanted=json('pbr-sources.json')
for(const [k,d] of Object.entries(classic)){
 assert(d.license==='CC0'&&d.mean?.length===3&&d.mean.every(v=>v>.001&&v<1),k+' mean or licence')
 for(const m of ['col','nor','arm'])assert(existsSync('../Assets/PBR/'+k+'_'+m+'.jpg'),k+'_'+m)
 if(d.bond)assert(d.structured,k+' has a bond but is not structured')
}
for(const k of Object.keys(wanted))if(/^[a-z]/.test(k)&&wanted[k].source)assert(classic[k],k+' was not built')
ok(Object.keys(classic).length+' classic sets with linear means')

// ---- named materials -----------------------------------------------------------
const library=json('engine/materials/library.json'),rows=Object.entries(library.rows)
assert(rows.length>=200,rows.length+' rows')
for(const [n,r] of rows){
 assert(library.classes[r.class],n+' class '+r.class);assert(!r.scan||scans[r.scan],n+' scan '+r.scan)
 // A mirror is the one metal without a picture of its own.
 assert(r.scan||n==='mirror'||['glass','emissive','plain'].includes(r.class),n+' has no scan')
 if(r.tint)assert(/^#[0-9a-f]{6}$/.test(r.tint),n+' tint')
}
const used=new Set(rows.map(([,r])=>r.scan).filter(Boolean));assert(used.size>=70,used.size+' scans in use')
for(const c of ['plaster','brick','roof','asphalt','concrete','terrazzo','paving','metal','wood','soil','grass','gravel','bark','rubber','plastic','fabric','ceramic','glass'])assert(rows.some(([,r])=>r.class===c),'no '+c)
ok(rows.length+' named materials in '+Object.keys(library.classes).length+' classes on '+used.size+' scans')
for(const c of [[1,0,0],[0,0,0],[1,1,1],[.9,.9,.2]]){const p=plausible(c);assert(p.every(v=>v>=0&&v<=.86)&&luminance(p)>=.029,'albedo '+c+' became '+p)}
// lawn and clay are set by engine/cook/tone.mjs after the table, sway by town.js when the table arrives
assert.deepEqual({...FLAG,lawn:16384,clay:32768,sway:65536},Object.fromEntries(Object.entries(SHADER).map(([k,v])=>[{FACADE:'wall',TWO_SIDED:'double'}[k]||k.toLowerCase(),v])),'flags of cook and shader differ')

// ---- rules for the town ----------------------------------------------------------
const families=json('engine/materials/families.json'),rule=(t,w)=>{const [c,s]=t;if(c==='row')return assert(library.rows[s],w+' row '+s);assert(library.classes[c],w+' class '+c);assert(s===null||scans[s],w+' scan '+s)}
for(const [k,v] of Object.entries(families.base))assert(v==='picture'||library.rows[v],'base '+k)
for(const k of ['flat','classic','owners','solid'])for(const [n,t] of Object.entries(families[k]))rule(t,k+' '+n)
for(const k of ['first','text'])for(const [x,t] of families[k]){new RegExp(x,'i');rule(t,k+' '+x)}
for(const v of [...Object.values(families.images),...Object.values(families.files),...Object.values(families.bays).map(b=>b.wall)])assert(scans[v],'picture '+v)
const palette=json('../Assets/materials.json')
for(const [k,[,picture]] of Object.entries(palette))assert(families.base[k]||families.flat[k]||families.bays[k]||picture&&families.images[picture],'base material without a rule: '+k)
ok(Object.keys(palette).length+' base materials and '+(families.first.length+families.text.length)+' rules by name')

// ---- the classic path --------------------------------------------------------------
{
 const mean=classic.plaster_white.mean,tint=hexLinear('#c98f7c'),f=finishOf('plaster_white',tint,mean,'c98f7c')
 assert(f.mean===mean&&f.contrast<1);tint.forEach((v,i)=>assert(Math.abs(f.tint[i]-v)<1e-6))
 const white=finishOf('plaster_white',hexLinear('#fafafa'),mean,'fafafa');assert(luminance(white.tint)<=.7201)
 const held=finishOf('plaster_white',hexLinear('#d8a23e'),mean,'d8a23e');assert(held.mean===null&&held.contrast===1)
 assert(finishOf('brick_red',null,mean).mean===null&&finishOf('council_plaster',tint,null,'c98f7c').mean===null)
 ok('tints of the classic renderer')
}

// ---- cooked files -------------------------------------------------------------------
const town=(process.argv.find(a=>a.startsWith('--out='))?.slice(6)||where.city).replace(/[\/\\]*$/,'/'),mat=town+'mat/',rulesFile=where.rulesOf(town)
if(!existsSync(mat+'materials.json'))notes.push('no cooked library in '+mat)
else{
 const doc=json(mat+'materials.json'),lay=layout(doc.size,doc.levels),n=doc.layers.length,bytes=readFileSync(mat+doc.table.file)
 const part=(f,o,size)=>{const b=Buffer.alloc(size),fd=openSync(mat+f,'r');readSync(fd,b,0,size,o);closeSync(fd);return b}
 assert.equal(bytes.length,doc.table.width*doc.table.height*16);assert.equal(doc.rows.length,doc.table.rows)
 assert(doc.rows.length>=200&&n>=20)
 const t=new Float32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));assert(t.every(Number.isFinite),'table has a hole')
 const seen=new Set()
 for(const r of doc.rows){
  const at=((r.id>>6)*256+(r.id&63)*4)*4,v=t.subarray(at,at+16),f=v[8]
  assert(!seen.has(r.name),r.name+' twice');seen.add(r.name)
  assert(r.licence&&r.source&&r.class,r.name+' without a source')
  assert(Number.isInteger(f)&&f>=0&&f<65536,r.name+' flags')
  assert(v[3]>=-1&&v[3]<(f&FLAG.atlas?doc.atlas.pages:n),r.name+' layer '+v[3])
  assert([0,1,2].every(i=>v[i]>=0&&v[i]<=40),r.name+' tint '+v.subarray(0,3))
  if(f&FLAG.painted)assert([0,1,2].every(i=>v[i]<=1.001),r.name+' is brighter than white')
  assert(v[4]>=1/40&&v[4]<=20&&v[5]>.01&&v[5]<=4.01&&(v[6]===0||v[6]===1)&&v[7]>=0&&v[7]<=2,r.name+' size, roughness, metal or normal '+v.subarray(4,8))
  assert(v[9]>=0&&v[9]<=1&&v[10]>=0&&v[10]<=1&&v[11]>=0&&v[11]<=8,r.name+' macro, wear or night '+v.subarray(9,12))
  if(f&FLAG.atlas)assert(v[14]!==0&&v[15]!==0&&Math.abs(v[14])<=4&&Math.abs(v[15])<=4,r.name+' has no place on its page')
  // Repairs and cracks are drawn on unpainted ground with wear above .55.
  if(f&FLAG.ground&&!(f&(FLAG.structured|FLAG.wood|FLAG.atlas))&&v[10]>=.55)assert(['asphalt','marking'].includes(r.class),r.name+' would get road repairs')
 }
 // Sizes of all files, and the mean of the smallest mips against the table.
 const big=[0,1,2].map(m=>lay.mips[m].surface[0]+lay.mips[m].surface[1]-lay.mips[m].albedo[0])
 for(let l=0;l<n;l++)for(let m=0;m<3;m++)assert.equal(statSync(mat+'l'+String(l).padStart(2,'0')+'.m'+m+'.bin').size,big[m],'layer '+l+' mip '+m)
 const each=(map,m)=>lay.mips[m][map][1],sum=(a,b)=>['albedo','normal','surface'].reduce((s,k)=>{for(let m=a;m<b;m++)s+=each(k,m);return s},0)*n
 assert.equal(statSync(mat+doc.mid).size,sum(3,4));assert.equal(statSync(mat+doc.tail).size,sum(4,doc.levels))
 const mid=readFileSync(mat+doc.mid),line=doc.table.layerLine*1024;let worst=0
 for(const [l,d] of doc.layers.entries()){
  const c=decodeBC7(mid.subarray(l*each('albedo',3),(l+1)*each('albedo',3)),128,128),s=[0,0,0]
  for(let i=0;i<128*128;i++)for(let k=0;k<3;k++)s[k]+=LIN[c[i*4+k]]/16384
  s.forEach((v,k)=>{const off=Math.abs(v-d.mean[k])/Math.max(d.mean[k],.02);worst=Math.max(worst,off);assert(off<.06,d.name+' mean '+v.toFixed(4)+' but '+d.mean[k]);assert(Math.abs(t[line+l*8+k]-d.mean[k])<1e-5,d.name+' in the table')})
  const o=n*each('albedo',3)+l*each('normal',3),q=decodeBC5(mid.subarray(o,o+each('normal',3)),128,128);let x=0,y=0;for(let i=0;i<16384;i++){x+=q[i*4];y+=q[i*4+1]}
  assert(Math.abs(x/16384-128)<4&&Math.abs(y/16384-128)<4,d.name+' leans '+(x/16384-128).toFixed(1)+' '+(y/16384-128).toFixed(1))
  assert(t[line+l*8+6]===Math.fround(d.size)&&d.licence&&d.source,d.name)
 }
 const top=decodeBC7(part('l00.m0.bin',0,mipBytes(1024)),1024,1024);assert(new Set(top.subarray(0,40000)).size>20,'the first layer is empty')
 if(doc.noise)assert.equal(statSync(mat+doc.noise.file).size,doc.noise.size**2*4*doc.noise.layers)
 ok(doc.rows.length+' rows and '+n+' layers of '+doc.size+' px, colours of the blocks within '+(worst*100).toFixed(1)+' % of the scans')
 if(doc.atlas?.pages){
  const a=doc.atlas,tail=statSync(mat+a.tail).size;let want=0;for(let m=a.big;m<a.levels;m++)want+=mipBytes(a.size>>m)*a.pages
  assert.equal(tail,want);for(let p=0;p<a.pages;p++)for(let m=0;m<a.big;m++)assert.equal(statSync(mat+'a'+String(p).padStart(2,'0')+'.m'+m+'.bin').size,mipBytes(a.size>>m))
  // Pictures keep their distance, so that small mips do not mix them.
  for(const [i,p] of a.pictures.entries()){
   assert(p.x>=8&&p.y>=8&&p.x+p.w<=a.size-8&&p.y+p.h<=a.size-8,'picture at the edge: '+p.for)
   for(const q of a.pictures.slice(i+1))if(q.page===p.page)assert(p.x+p.w+16<=q.x||q.x+q.w+16<=p.x||p.y+p.h+16<=q.y||q.y+q.h+16<=p.y,'pictures touch: '+p.for+' '+q.for)
  }
  ok(a.pictures.length+' pictures on '+a.pages+' atlas pages')
 }

 // ---- every material of the dump -----------------------------------------------------
 if(!existsSync(rulesFile))notes.push('no material map yet, run node engine/cook/materials.mjs')
 else{
  const map=json(rulesFile),keys=Object.keys(map).filter(k=>/^\d+$/.test(k))
  const other=process.argv.find(a=>a.startsWith('--raw='))?.slice(6),raw=(other||where.raw)+'/scene.json'
  assert.equal(map.hash,doc.hash,'the map belongs to another cook of the library')
  let list=null;if(other||existsSync(where.raw+'scene.json'))list=json(raw).materials;else notes.push('no finished raw dump, the map was only checked in itself')
  if(list){assert.equal(keys.length,list.length,'materials without a rule');assert.equal(map.scene,sceneMark(list),'the map was made for another dump, run node engine/cook/materials.mjs')}
  const count={}
  for(const k of keys){
   const m=map[k],w=k+' '+(list?.[k].family||m.row)
   assert(Number.isInteger(m.id)&&doc.rows[m.id]?.name===m.row,w+' row '+m.id);assert([0,1,2,3,4].includes(m.cls),w+' class');assert(['metres','world','atlas','raw','none'].includes(m.uv),w+' uv');assert(m.why,w+' was assigned without a reason')
   const f=doc.rows[m.id].flags;if(m.uv==='metres')assert(m.scale?.every(v=>v>0&&v<100)&&f&FLAG.uv,w+' scale')
   if(m.uv==='atlas')assert(f&FLAG.atlas&&!(f&FLAG.repeat)&&m.rect?.length===4,w+' rect')
   if(m.uv==='world')assert(f&(FLAG.world|FLAG.glass)||!(doc.rows[m.id].scan)||m.why==='base',w+' has no uv but its row wants one')
   if(m.cls===2)assert(f&FLAG.glass,w+' is drawn as glass without a glass row')
   const c=m.why.split(' ')[0];count[c]=(count[c]||0)+1
  }
  if(list){
   const plain=list.filter((m,k)=>m.map==null&&doc.rows[map[k].id].layer<0&&!(doc.rows[map[k].id].flags&FLAG.glass))
   ok(keys.length+' scene materials mapped ('+Object.entries(count).map(([k,v])=>k+' '+v).join(', ')+'), '+plain.length+' without a scan: leaves, lights, food and paper')
  }else ok(keys.length+' rules')
 }
}
for(const n of notes)console.log('note '+n)
