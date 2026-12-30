// The short list of engine/branches.js in the real town (heavy: one full copy, 2 to 5 min).
//   node engine/test-cull.mjs <preview> [engine=tiles]
// At five places, turning and walking, with traffic and people: what three.js would draw from
// the short list has to be what it would draw from the whole scene, object by object. Meshes
// without a layer (cooked, identity.js) and with an empty draw range (parked casters, for the
// shadow maps only) draw nothing and do not count.
import {open} from '../chrome.mjs'
const name=process.argv[2]||'startup',page=await open({name:'cull-'+name,width:1280,height:720,timeout:900})
let bad=0,compared=0
try{
 await page.send('Page.navigate',{url:`http://127.0.0.1:8770/${name}?at=-127.77,-707.86,-0.2,0&time=16:20${process.argv[3]?'&'+process.argv[3]:''}`})
 for(const end=Date.now()+6e5;Date.now()<end;await page.sleep(500))if(await page.run("performance.getEntriesByName('zv:complete').length>0").catch(()=>0))break
 for(const [place,x,z,yaw] of [['bkc',-127.77,-707.86,-.2],['ulica',-84.5,-678.4,-.6],['walk',-62,-610,2.6],['monte',20,-239,-.6],['alije',62,-126,2.8]]){
  const r=JSON.parse(await page.run(`(async()=>{
   const {scene,renderer,cam}=zv,out={steps:0,wrong:0,drawn:0,sent:0,all:0,names:{}};let f=null
   const see=(o,set)=>{if(!o.visible)return;if((o.isMesh||o.isLine||o.isPoints)&&o.layers.test(cam.layers)&&(o.geometry.drawRange.count!==0||Object.hasOwn(o,'onBeforeRender')||Object.hasOwn(o,'onAfterRender'))&&(!o.frustumCulled||f.intersectsObject(o)))set.add(o);for(const c of o.children)see(c,set)}
   const path=o=>{const p=[];for(;o&&o!==scene;o=o.parent)p.push((o.name||o.type)+'#'+o.id);return p.reverse().slice(0,2).join(' > ')}
   const wait=()=>new Promise(r=>requestAnimationFrame(()=>r()))
   zv.moveTo(${x},${z},${yaw});await new Promise(r=>setTimeout(r,5000))
   for(let k=0;k<70;k++){
    zv.moveTo(${x}+Math.sin(k*.3)*k*.12,${z}+Math.cos(k*.3)*k*.12,${yaw}+k*.21);await wait();await wait()
    scene.updateMatrixWorld();scene.onBeforeRender(renderer,scene,cam)
    const short=scene.children,whole=scene.children
    if(!f){f={planes:null};}
    const m=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements,P=[]
    for(const [i,s] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const p=[m[3]+s*m[i],m[7]+s*m[4+i],m[11]+s*m[8+i],m[15]+s*m[12+i]],l=Math.hypot(p[0],p[1],p[2]);P.push(p.map(v=>v/l))}
    f.intersectsObject=o=>{
     let b;if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();b=o.boundingSphere}else if(o.boundingSphere!==undefined&&o.boundingSphere){b=o.boundingSphere}else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();b=o.geometry.boundingSphere}
     const c=b.clone().applyMatrix4(o.matrixWorld);return P.every(p=>p[0]*c.center.x+p[1]*c.center.y+p[2]*c.center.z+p[3]>=-c.radius)
    }
    const a=new Set(),b=new Set();for(const c of short)see(c,a);for(const c of whole)see(c,b)
    out.steps++;out.drawn+=b.size;out.sent+=short.length;out.all+=whole.length
    for(const o of b)if(!a.has(o)){out.wrong++;const n=path(o);out.names[n]=(out.names[n]||0)+1}
   }
   return JSON.stringify(out)})()`))
  compared+=r.drawn;bad+=r.wrong
  console.log((r.wrong?'FAIL ':'PASS ')+place+': '+Math.round(r.drawn/r.steps)+' objects in the picture, '+Math.round(r.sent/r.steps)+' of '+Math.round(r.all/r.steps)+' branches sent, missing '+r.wrong+(r.wrong?' '+JSON.stringify(Object.entries(r.names).sort((a,b)=>b[1]-a[1]).slice(0,12)):''))
 }
 if(!compared)bad++
}finally{await page.close()}
console.log(bad?'cull FAILED':'cull ok, '+compared+' objects compared');process.exit(bad?1:0)
