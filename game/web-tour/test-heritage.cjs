const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync((process.argv[2]||__dirname+'/public')+'/'+f,'utf8')
const tour=read('tour.js'),city=read('city.html')
const file=city.match(/src="\/(flight-[a-f0-9]{16}\.js)"/)[1]
assert(read('obilazak.html').includes(file))
const flight=read(file)
new vm.Script(flight)
assert(flight.includes('window.enrichTour(mo,B,ue'))
for(const m of city.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1])
const images=[]
class Image{constructor(){images.push(this)}}
const nodes={},$=q=>nodes[q]??={style:{},insertAdjacentHTML(){},add(){},close(){},replaceChildren(img){this.shown=img},setAttribute(){}}
const buttons=[{},{}]
const context={window:{},$,Image,setTimeout,requestAnimationFrame:f=>f(),document:{documentElement:{scrollHeight:18800},querySelectorAll:()=>buttons,body:{classList:{toggle(){},remove(){},add(){}}}},Option:class{},addEventListener(){},innerHeight:800,scrollY:0,scrollTo:({top})=>context.scrollY=top}
const ui=vm.runInNewContext(tour.slice(tour.indexOf('const stops='),tour.indexOf('// Both canvases'))+
 'let goal=0,ready=1,exploring=false;'+tour.slice(tour.indexOf('let span=0'),tour.indexOf("$('#brand').onclick"))+
 tour.slice(tour.indexOf('const heritage='))+';heritage',context)
assert.doesNotMatch(tour, /#past|#compare|\/memory\//)
for(const [i,id] of [[0,'kugla'],[3,'crkva'],[7,'bulevar'],[10,'dzamija'],[14,'konjuh']]){
 ui(i,1)
 assert.equal($('#timeJump').href,'/igra?historija='+id)
 assert.equal($('#timeJump').hidden,false)
 ui(i,0)
 assert.equal($('#timeJump').hidden,true)
}
assert.equal(images.length,0)
const select=$('#places select')
select.value=17
select.onchange()
for(const [dir,stop] of [[1,19],[1,18],[1,0],[0,18],[0,19],[0,17],[1,19]]){
 buttons[dir].onclick()
 ui(1,0)
 assert.equal(+select.value,stop)
 assert.equal(context.window.showCiljuge,stop===19)
}
context.scrollY=18000
vm.runInNewContext('scroll()',context)
assert.equal(context.window.showCiljuge,false)
assert.equal(+select.value,18)
console.log('3D history controls and route OK')

// Use the deployed visitor function and the actual station ids in the flight
// script. Feed a distinct dummy pose to each station to catch stale targets.
const pose=flight.slice(flight.indexOf('window.visitorStart='),flight.indexOf(';window.drawTourMap='))
const ids=Array.from(flight.slice(flight.indexOf('N1=[['),flight.indexOf('function W_',flight.indexOf('N1=[['))).matchAll(/\[(\d+),/g),m=>Number(m[1]))
assert(Array.from({length:20},(_,i)=>ids.includes(i)).every(Boolean))
const N1=Array.from({length:20},(_,i)=>[i,100+i,200+i,300+i,.6,.1])
const visitor={}
vm.runInNewContext(pose,{window:visitor,N1})
const tourState={api:()=>visitor,history:{replaceState:(_,__,url)=>tourState.back=url},location:{assign:url=>tourState.go=url}}
vm.runInNewContext(tour.slice(tour.indexOf('function visitCurrent()'),tour.indexOf('// The title belongs to the first picture')),tourState)
for(let id=0;id<20;id++){
 tourState.index=id
 tourState.visitCurrent()
 const target=new URL(tourState.go,'https://example.invalid')
 assert.equal(target.pathname,'/igra')
 assert.equal(target.searchParams.get('tour'),String(id))
 assert.equal(tourState.back,'#stop-'+id)
 const pos=target.searchParams.get('at').split(',').map(Number)
 assert.equal(pos.length,4)
 assert(pos.every(Number.isFinite))
 if(![0,12,18,19].includes(id))assert.deepEqual(pos,[100+id,200+id,.6,.1])
}
console.log('All 20 tour-to-walk routes and return links OK')
