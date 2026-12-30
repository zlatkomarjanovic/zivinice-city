// Validate the exact release HTML, including the inline script before the engine.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const read=f=>fs.readFileSync(process.argv[2]+'/'+f,'utf8')
const html=read('index.html')
assert.equal(html,read('world.html'))
assert(html.includes(':not(#arrival):not(#fileDesk)'))
assert(html.includes('body.arriving #fileDesk{z-index:2147483647}'))
assert(!html.includes('src="tour.js'))
assert(html.includes('id="locator"')&&html.includes('id="travelDock"'))
assert(read('obilazak.html').includes('id="launch"'))
const start=html.indexOf('<script>{const cityFacts=')
assert(start>0)
const script=html.slice(start+8,html.indexOf('</script>',start))
let next,removed=false,visibility,paint
const seen=new Set()
const nodes={progress:{value:0,style:{setProperty(){}}},p:{},output:{}},views=[{style:{}},{style:{}}]
const buttons=[{},{}],slow=nodes['#slowStart']={hidden:true,querySelectorAll:()=>buttons}
let elapsed=0
const root={querySelector:s=>nodes[s],querySelectorAll:()=>views,remove:()=>removed=true}
const env={URL,location:{href:'https://test.invalid/igra?stats=1',replace:url=>env.jump=url},performance:{now:()=>elapsed},document:{hidden:false,getElementById:()=>root,addEventListener:(k,f)=>visibility=f,removeEventListener:()=>visibility=null,body:{classList:{remove(){}}}},
 window:{},requestAnimationFrame:f=>paint=f,Image:class{set src(v){seen.add(v);assert(fs.existsSync(process.argv[2]+v));this.url=v;this.onload()}get src(){return this.url}},
 setTimeout:(f,ms)=>{assert.equal(ms,5200);next=f;return 1},clearTimeout:()=>next=null}
vm.runInNewContext(script,env)
const list=[]
for(let i=0;i<100;i++){
 list.push(nodes.p.textContent)
 assert(nodes.p.textContent.length<=115)
 next()
}
assert.equal(new Set(list).size,100)
const unique=new Set()
for(const file of seen){
 const data=fs.readFileSync(process.argv[2]+file)
 assert.equal(data.toString('ascii',8,12),'WEBP')
 const hash=require('node:crypto').createHash('sha256').update(data).digest('hex').slice(0,16)
 assert(file.endsWith('-'+hash+'.webp'))
 unique.add(hash)
 const frame=data.indexOf(Buffer.from([0x9d,0x01,0x2a]),20)
 assert(frame>0)
 assert.equal(data.readUInt16LE(frame+3)&16383,2560)
 assert.equal(data.readUInt16LE(frame+5)&16383,1440)
}
assert.equal(unique.size,13)
assert(!html.includes('tower-wide-'))
assert.notEqual(nodes.p.textContent,list.at(-1))
assert(slow.hidden);elapsed=36000;next();assert(!slow.hidden);buttons[1].onclick()
assert.equal(env.jump,'https://test.invalid/igra?stats=1&gpu=light')
env.window.arrive(54);assert(slow.hidden);env.window.arrive(18);assert.equal(nodes.progress.value,54)
env.document.hidden=true;visibility();assert.equal(next,null)
env.document.hidden=false;visibility();assert(next)
assert.deepEqual([...seen].map(v=>v.slice(1,-22)).sort(),["islamski-centar","gimnazija","bulevar-noc","kapelica","kugla-grad","monte","druga-osnovna","omega","crkva","bulevar-dan","opstina","prva-osnovna","panorama"].sort())
env.window.arrive(98);elapsed+=25000;env.window.arrive(98,4)
elapsed+=15000;next();assert(slow.hidden)
env.window.arrive(98,4);elapsed+=21000;next();assert(!slow.hidden)
env.window.arrive(99);assert(slow.hidden)
env.window.arrive(100);assert.equal(nodes.progress.value,100)
assert(!removed);paint();assert(!removed);paint();assert(removed&&!visibility&&!next)
removed=false
vm.runInNewContext(script,env)
env.window.cancelArrival()
assert(removed&&!visibility&&!next)
console.log('Home and world match. 100 facts, 13 unique 1440p frames, progress through 100%, pause, error and teardown OK')
