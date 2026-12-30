// Changes to the pinned city program of the tour that make it load and fly without waiting.
// The picture, the route and the texts stay. Runs on city.html after experience.cjs.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),esbuild=require('esbuild')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const small=s=>esbuild.transformSync(s,{minify:true,target:'es2022'}).code.trim()
// Keep the mesh transform identical to the exporter. The main thread only
// needs the resulting GLB to construct Three objects and assign materials.
function meshWorker(out){
 const source=small(require('./mesh-stream.cjs').restoreMesh.toString()+`
 self.onmessage=async({data:{key,copy}})=>{
  try{
   const stream=new Blob([copy]).stream().pipeThrough(new DecompressionStream('gzip'))
   const mesh=restoreMesh(await new Response(stream).arrayBuffer())
   self.postMessage({key,mesh},[mesh])
  }catch{self.postMessage({key,mesh:null})}
 }`)
 const file='tour-mesh-'+crypto.createHash('sha256').update(source).digest('hex').slice(0,16)+'.js'
 fs.writeFileSync(path.join(out,file),source)
 return file
}
module.exports=(s,out)=>{
 const sub=(a,b)=>{if(s.split(a).length!==2)throw Error('Tour source changed '+a);s=s.replace(a,()=>b)}
 // The aerial page navigates to /igra for a walk. Keep the standalone
 // viewer intact, including its optional third-person mode.
 sub('let l,f,d;if(e.files)', 'const aerial=parent!==window&&new URLSearchParams(location.search).get("tourOnly")==="1";let l,f,d;if(e.files)')
 sub('Object.entries(e.files).filter(([Ct])=>!', 'Object.entries(e.files).filter(([Ct])=>!aerial||Ct!=="player").filter(([Ct])=>!')
 sub('priority:["core","geo","pbr"', 'priority:aerial&&Ct==="rigs"?"low":["core","geo","pbr"')
 sub('p=l.player.then(Nc)', 'p=aerial?null:l.player.then(Nc)')
 sub('M=p.then(Ie=>SY(Ie))','M=p?.then(Ie=>SY(Ie))')
 sub('vn=vD(B,M,Lt)','vn=aerial?null:vD(B,M,Lt)')
 sub('let Pn=await vn;D.attach(Pn.shadows,Xe,Ve),p=null;', 'let Pn=aerial?null:await vn;if(Pn)D.attach(Pn.shadows,Xe,Ve);p=null;')
 sub('tn=()=>!Uc()&&fn','tn=()=>!aerial&&!Uc()&&fn')
 if(s.split('Pn.hide()').length!==4)throw Error('Avatar controls changed')
 s=s.replaceAll('Pn.hide()','Pn?.hide()')
 sub('window.beginWalk=()=>{Uc()', 'window.beginWalk=()=>{if(aerial)return parent.location.assign("/igra");Uc()')
 // Keep a stable handle for the street simulator. Activate the full
 // pedestrian set on arrival, even if the response missed the first frame.
 sub('let qv=ED(B,pt.parishAssets.figures,await v,Lt,w?7:10);v=null;',`const spawnCrowd=cast=>ED(B,pt.parishAssets.figures,cast,Lt,w?7:10);
 let qv=aerial?{update(){},has:()=>false,far:null}:spawnCrowd(await v);
 if(aerial)v.then(cast=>Object.assign(qv,spawnCrowd(cast))).catch(error=>console.error("[tour crowd]",error));
 v=null;`)
 // Count actual bytes once per pack. Retries never inflate the total.
 sub('let mt=Ke.reduce((Ct,[,Pt])=>Ct+Pt.bytes,0),yt=',`let mt=Ke.reduce((Ct,[,Pt])=>Ct+Pt.bytes,0),progress=new Map(),totalBytes=0,
 readPack=async(response,k,size)=>{
  const note=done=>{
   const last=progress.get(k)||0
   if(done>last){progress.set(k,done);totalBytes+=done-last;parent.phase?.("",totalBytes/mt)}
  }
  if(!response.body){const bytes=await response.arrayBuffer();if(bytes.byteLength===size)note(size);return bytes}
  const reader=response.body.getReader(),data=new Uint8Array(size)
  let n=0
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if(n+value.length>size){await reader.cancel();throw Error("Invalid size")}
   data.set(value,n);n+=value.length
   if(n-(progress.get(k)||0)>131072||n===size)note(n)
  }
  if(n!==size)throw Error("Incomplete asset")
  return data.buffer
 },yt=`)
 sub('zt=await At.arrayBuffer(),zt.byteLength!==Pt.bytes','zt=await readPack(At,Ct,Pt.bytes),zt.byteLength!==Pt.bytes')
 sub('nt+=zt.byteLength,parent.phase?.("",nt/mt),vt','nt+=zt.byteLength,vt')
 const mesh=meshWorker(out)
 sub('async function hC(o,e,t,n,s){',`async function hC(o,e,t,n,s){
  ${small(read('tour-mesh.js'))}
  const decoder=tourMeshDecoder("${mesh}",async bytes=>NF(await n(bytes)));
 `)
 sub('let B=NF(await n(j)),','let B=await decoder.decode(j),')
 sub('})),a.sort((k,j)=>k.group.localeCompare','})).finally(decoder.close),a.sort((k,j)=>k.group.localeCompare')
 // The pinned renderer constructs whole districts back-to-back. Keep object
 // creation order and allow pending input and paints between expensive groups.
 // The renderer's existing hidden-page path advances the frame stamp and
 // keeps scheduling callbacks. Preserve the first frame, then hold its
 // pixels while a modal is in front. The next tick resumes at the usual dt.
 sub('if(!Ke&&(_||document.hidden))','if(!Ke&&(_||document.hidden||window.zvFlying&&parent.tourMenuActive?.()))')
 sub('parent.phase?.(Ie),await new Promise(Ke=>setTimeout(Ke,0))','parent.phase?.(Ie),await (parent.tourPaint||new Promise(Ke=>setTimeout(Ke,0)))')
 sub('let Fe=ZI(pt),We=CE(pt,Fe)',`const yieldCity=()=>parent.tourPaint??globalThis.scheduler?.yield?.()??new Promise(done=>setTimeout(done,0));
 let Fe=ZI(pt);await yieldCity();let We=CE(pt,Fe)`)
 for(const marker of ['Ot=$I(pt)','An=$L({...pt','Nn=PE(pt)','To=VT(pt)','no=JT(pt)','Hi=sI(Je','Vs=rI({...Je','ud=FI(pt','Vt=iL(pt)','_t=RT(pt)']){
  sub(','+marker,';await yieldCity();let '+marker)
 }
 sub('let Er=TI(pt,ne)','await yieldCity();let Er=TI(pt,ne)')
 sub('Xw(pt);for(let Ie of B.children)','Xw(pt);await yieldCity();for(let Ie of B.children)')
 // An object whose program is still being linked is drawn as soon as it is there. Waiting for it stops the whole page.
 sub('Ft===!0&&(bn=He(tt,Ze,it));','Ft===!0&&(bn=He(tt,Ze,it));if(window.zvFlying&&(pt||tt.isMeshDepthMaterial)&&!bn.isReady()){if(!pt)window.zvLate=bn;return null}')
 sub('We=Ge(Ue,Ze,et,tt,it);X.setMaterial','We=Ge(Ue,Ze,et,tt,it);if(We===null)return;X.setMaterial')
 // A shadow that came too late is added as soon as its program is there
 sub('rx>0&&--rx===0','rx>0&&--rx===0||window.zvLate?.isReady()&&(window.zvLate=null,!0)')
 sub('parent.dispatchEvent(new Event("cityloaded"))','window.zvFlying=1,parent.dispatchEvent(new Event("cityloaded"))')
 // The queue of programs
 const from=s.indexOf('function o(Ie,Ke){if(!Ie||!Ke||!Ie.getExtension("KHR_parallel_shader_compile"))return'),to=s.indexOf('let e=window.WORLD,t=l0.getContext(',from)
 const layout=/([\w$]+)\(Ie,jo\),vt\.layouts\+\+/.exec(s.slice(from,to))
 if(from<0||to<0||!layout)throw Error('Program queue of the tour has changed')
 s=s.slice(0,from)+small(read('program-queue.js'))+';'+s.slice(to)
 const file=path.join(__dirname,'opening-programs.dat'),programs=fs.existsSync(file)?fs.readFileSync(file):z.gzipSync('[[],[],0]'),links='links-'+crypto.createHash('sha256').update(programs).digest('hex').slice(0,14)+'.dat',old=/links-[0-9a-f]{14}\.dat/.exec(s)[0]
 fs.writeFileSync(path.join(out,links),programs)
 const call=new RegExp('\\|\\|o\\(t,"'+old+'"\\)')
 if(!call.test(s))throw Error('Call of the program queue has changed')
 s=s.replace(call,()=>'||primeFlight(t,"'+links+'",'+layout[1]+')').replaceAll(old,links)
 return s
}
// The opening draws when its programs are ready. Until then the page is free and shows
// the first picture of the same opening, taken by picture-tower.mjs.
module.exports.opening=s=>{
 const end='requestAnimationFrame(Qm)}Qm();})();'
 const cleanup='An.forceContextLoss();return}'
 if(s.split(end).length!==2||s.split('wy=window.sceneTime()').length!==2||s.split(cleanup).length!==2)throw Error('Opening of the tour has changed')
 s=s.replace(cleanup,()=>cleanup+'if(window.tourMenuActive?.()){requestAnimationFrame(Qm);return}')
 return s.replace(end,()=>`requestAnimationFrame(Qm)}
An.setRenderTarget(Ur);
let first=An.compileAsync(hc,Fi);
An.setRenderTarget(null);
let begin=()=>{if(!window.loadedCity){wy=window.sceneTime();window.syncOrbit?.(.23)}Qm()};
Promise.all([first,An.compileAsync(Gm,yy)]).then(begin,begin);})();`)
}
module.exports.towers=out=>{
 const names={}
 for(const k of ['wide','tall']){
  const file=path.join(__dirname,'tower-'+k+'.webp')
  if(!fs.existsSync(file))continue
  const data=fs.readFileSync(file)
  names[k]='tower-'+k+'-'+crypto.createHash('sha256').update(data).digest('hex').slice(0,16)+'.webp'
  fs.writeFileSync(path.join(out,names[k]),data)
 }
 if(!names.wide||!names.tall)return null
 const sky='linear-gradient(175deg,#397cb3,#8aa9d4 30%,#efb8b1 48%,#ffb46d 59%,#9d6550)'
 return {
  head:'<link rel="preload" as="image" fetchpriority="high" media="(min-aspect-ratio:1/1)" href="/'+names.wide+'"><link rel="preload" as="image" fetchpriority="high" media="not all and (min-aspect-ratio:1/1)" href="/'+names.tall+'">',
  css:'\n#stage{background:url(/'+names.wide+') center/auto 100% no-repeat,'+sky+'}\n@media not all and (min-aspect-ratio:1/1){#stage{background:url(/'+names.tall+') center/cover no-repeat,'+sky+'}}\n'
 }
}
