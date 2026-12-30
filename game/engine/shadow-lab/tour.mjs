// Everything about the shadows from one page load, for a busy graphics card:
// frames at fixed places, edges after a redraw, cost of the lookup, cost of the
// quiet frame and whether the caches ever stop being drawn again.
//   node engine/shadow-lab/tour.mjs <name> "<preview>?<query>" <steps.json>
// steps: [{shot:'file',at:[x,z,yaw,pitch],time:'16:20',alt:40},{still:'file',at},
//         {shade:'label',at},{quiet:'label',at,alt},
//         {eval:'label',file:'probe.js',at},{shot:'file',at,set:'S.off=true'},
//         {shot:'file',at,near:'Parked casters',range:4,turn:.6,pitch:-.4,nth:0}]
// near: stands range metres from the nth nearest instance of that mesh to "at",
// on the side given by turn (radians clockwise from the sun's own direction).
// Frames in .venv/shots/<name>/, numbers on the console.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {visit} from './page.mjs'
const W=1600,H=900
const stats='zv.scene.userData.shadowStats'
const lookup=`new Promise(done=>{
 const gl=zv.renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),S=${stats},open=[],got={on:[],off:[]}
 const raf=window.requestAnimationFrame;let n=0
 window.requestAnimationFrame=f=>raf.call(window,now=>{
  while(open.length&&gl.getQueryParameter(open[0].q,gl.QUERY_RESULT_AVAILABLE)){const p=open.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))got[p.k].push(gl.getQueryParameter(p.q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(p.q)}
  const off=Math.floor(n/8)%2===1,settled=n%8>1;n++
  S.off=off
  if(n>480){S.off=false;window.requestAnimationFrame=raf;f(now)
   const at=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return +s[Math.floor(s.length*p)].toFixed(3)}
   return done({frames:[got.on.length,got.off.length],median:[at(got.on,.5),at(got.off,.5)],p20:[at(got.on,.2),at(got.off,.2)]})}
  if(!settled||open.length>12)return f(now)
  const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
  try{f(now)}finally{gl.endQuery(ext.TIME_ELAPSED_EXT);open.push({q,k:off?'off':'on'})}
 })
})`
const quiet=`new Promise(done=>{const S=${stats},a={...S.part},b=[...S.builds],t=performance.now();let calls=0;const f=()=>{calls+=S.calls;if(S.part.frames-a.frames<240)return requestAnimationFrame(f)
 const n=S.part.frames-a.frames,o={frames:n,seconds:+((performance.now()-t)/1e3).toFixed(1),calls:+(calls/n).toFixed(1),builds:S.builds.map((v,k)=>v-b[k]),casters:S.casters,movers:S.movers,rects:S.rects,scale:S.scale}
 for(const k of ['scan','still','live','list','copy','draw','hints'])o[k]=+((S.part[k]-a[k])/n).toFixed(3);done(o)};requestAnimationFrame(f)})`
// Also called by cost.mjs --tour=<steps.json>, to save a second load.
export async function tour(page,name,file){
 const steps=JSON.parse(readFileSync(file,'utf8')),dir='.venv/shots/'+name+'/'
 mkdirSync(dir,{recursive:true})
 await page.send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false})
 const grab=async(path,type='jpeg')=>{for(let k=0;;k++)try{const {data}=await page.send('Page.captureScreenshot',type==='png'?{format:'png'}:{format:'jpeg',quality:90});const b=Buffer.from(data,'base64');writeFileSync(dir+path,b);return b}catch(error){if(k>3)throw error;await page.sleep(1500)}}
 const pixels=b=>sharp(b).removeAlpha().raw().toBuffer()
 const compare=(a,b)=>{let n=0,over=0,sum=0,worst=0
  for(let y=130;y<640;y++)for(let x=260;x<1590;x++){const k=(y*W+x)*3,d=Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]));n++;sum+=d;if(d>12)over++;if(d>worst)worst=d}
  return `mean ${(sum/n).toFixed(3)}, over 12 levels ${(over/n*100).toFixed(3)} %, worst ${worst}`}
 for(const s of steps){
  let [x,z,yaw,pitch=0]=s.at
  if(s.time){const [h,m]=s.time.split(':').map(Number);await page.run(`zv.changeTime(${h*60+m})`);await page.sleep(500)}
  if(s.near){
   const spot=await page.run(`(()=>{const {T,scene}=zv,all=[],m=new T.Matrix4(),p=new T.Vector3();let sun;scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)sun??=o;if(o.isInstancedMesh&&o.name===${JSON.stringify(s.near)})for(let k=0;k<Math.max(o.count,o.instanceMatrix.count);k++){o.getMatrixAt(k,m);p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);if(m.elements[15]&&Math.hypot(p.x,p.z)>1)all.push([p.x,p.z])}})
    const seen=[];for(const q of all.sort((a,b)=>Math.hypot(a[0]-(${x}),a[1]-(${z}))-Math.hypot(b[0]-(${x}),b[1]-(${z}))))if(!seen.some(o=>Math.hypot(o[0]-q[0],o[1]-q[1])<1.5)){seen.push(q);if(seen.length>${s.nth||0})break}
    const q=seen.at(-1);if(!q)return null
    const a=Math.atan2(sun.position.x-sun.target.position.x,-(sun.position.z-sun.target.position.z))+${s.turn||0}
    return [q[0]+Math.sin(a)*${s.range||4},q[1]-Math.cos(a)*${s.range||4},a+Math.PI]})()`)
   if(!spot){console.log(s.shot,'nothing called',s.near);continue}
   ;[x,z,yaw]=spot;pitch=s.pitch??-.35
  }
  await page.run(`(()=>{${stats}.shift=[0,0];${stats}.off=false;zv.moveTo(${x},${z},${yaw},${pitch});${s.alt?`zv.test.place({air:true,alt:${s.alt},pitch:${pitch}})`:'zv.test.place({air:false})'}})()`)
  await page.sleep(400)
  for(const until=Date.now()+60e3;Date.now()<until&&await page.run(`!document.getElementById('boot').hidden`).catch(()=>true);)await page.sleep(250)
  await page.sleep((s.settle||4)*1e3)
  // Any switch for one frame. S are the shadow numbers.
  if(s.set)await page.run(`(()=>{const S=${stats};${s.set}})()`),await page.sleep(1200)
  if(s.eval)console.log(s.eval,JSON.stringify(await page.run(readFileSync(s.file,'utf8'))))
  if(s.shot)await grab(s.shot+'.jpg'),console.log(s.shot,await page.run(`JSON.stringify({builds:${stats}.builds,scale:${stats}.scale,pending:${stats}.pending,calls:${stats}.calls,error:zv.renderer.getContext().getError(),lost:zv.renderer.getContext().isContextLost()})`))
  if(s.still){
   const builds=()=>page.run(`JSON.stringify(${stats}.builds)`)
   const one=await pixels(await grab(s.still+'-a.png','png')),b0=await builds();await page.sleep(1800)
   const two=await pixels(await grab(s.still+'-b.png','png')),b1=await builds()
   await page.run(`${stats}.shift=[5.137,-4.411]`);await page.sleep(1800)
   const three=await pixels(await grab(s.still+'-c.png','png')),b2=await builds()
   await page.run(`${stats}.shift=[19.37,23.91]`);await page.sleep(2500)
   const four=await pixels(await grab(s.still+'-d.png','png')),b3=await builds()
   await page.run(`${stats}.shift=[0,0]`)
   console.log(s.still,'\n nothing changed  ',compare(one,two),b0,b1,'\n nearest shifted  ',compare(two,three),b2,'\n nearest two      ',compare(three,four),b3)
  }
  const wrong=await page.run('zv.renderer.getContext().getError()');if(wrong)console.log('GL error',wrong,'at',JSON.stringify(s))
  if(s.shade)console.log('lookup '+s.shade,JSON.stringify(await page.run(lookup)))
  // Which meshes the shadow maps of one ordinary frame draw. three passes no scene there.
  if(s.who)console.log('drawn '+s.who,JSON.stringify(await page.run(`new Promise(done=>{const r=zv.renderer,own=r.renderBufferDirect,n={};let k=0;r.renderBufferDirect=function(c,sc,g,m,o,q){if(sc===null){const key=(o.name||o.parent?.name||o.type)+(o.isInstancedMesh?' x'+o.count:'');n[key]=(n[key]||0)+1}return own.call(this,c,sc,g,m,o,q)};const f=()=>{if(++k===3)for(const q in n)delete n[q];if(k<4)return requestAnimationFrame(f);r.renderBufferDirect=own;done(n)};requestAnimationFrame(f)})`)))
  if(s.quiet)console.log('quiet '+s.quiet,JSON.stringify(await page.run(quiet)))
 }
}
if(/tour\.mjs$/.test(process.argv[1])){
 const [name,url,file]=process.argv.slice(2)
 await visit({name,url,width:W,height:H,timeout:900},page=>tour(page,name,file))
 process.exit(process.exitCode||0)
}
