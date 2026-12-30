// program-bank.js: finished programs go to the caller that asks for the same text, each
// one once, and nothing asks the driver about a program before it is done.
import assert from 'node:assert/strict'
import {programBank,packPrograms,programKey,plainText} from './program-bank.js'
import {quickText} from './quick.js'
import {shadeSun} from './relief.js'
import {vertexPars,vertexMain,rejectHidden} from './surface-glsl.js'
const DONE=0x91B1,UNIFORMS=0x8B86
function fakeGL(){
 let id=0
 const log={linked:[],early:0,compiled:0,deleted:0},gl={canvas:{addEventListener(t,f){gl.restore=f}},isContextLost:()=>false,getExtension:()=>({})}
 Object.assign(gl,{createProgram:()=>({id:++id,s:[],b:[]}),createShader:type=>({id:++id,type}),
  shaderSource(s,t){s.text=t},compileShader(s){assert.ok(s.text,'compiled without a source');log.compiled++},attachShader(p,s){p.s.push(s)},
  bindAttribLocation(p,i,n){p.b.push([i,n])},linkProgram(p){p.linking=true;p.done=false;log.linked.push(p)},deleteShader(){},deleteProgram(p){p.gone=true;log.deleted++},
  useProgram(p){gl.current=p},getProgramParameter(p,q){if(q===DONE)return !!p.done;if(!p.done)log.early++;return q===UNIFORMS?3:true},
  getProgramInfoLog:()=>'',getShaderParameter:()=>true,getShaderInfoLog:()=>'',getShaderSource:s=>s.text,getActiveUniform:()=>({}),getActiveAttrib:()=>({}),
  getUniformLocation:(p,n)=>({p,n}),getAttribLocation:()=>0,getUniformBlockIndex:()=>0,uniformBlockBinding(){},validateProgram(){}})
 return {gl,log}
}
// What three.js does.
const link=(gl,v,f,binds=[])=>{const p=gl.createProgram();for(const [t,s] of [[0x8B31,v],[0x8B30,f]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);gl.attachShader(p,sh)}for(const [i,n] of binds)gl.bindAttribLocation(p,i,n);gl.linkProgram(p);return p}
const vs=n=>`#version 300 es\n#define SHADER_NAME ${n}\nvoid main(){gl_Position=vec4(0);}`,fs=(k,n='x')=>`#version 300 es\n#define SHADER_NAME ${n}\n#define K ${k}\nvoid main(){}`
const row=(k,extra={})=>({v:plainText(vs('a')),f:plainText(fs(k)),b:[[0,'position']],...extra})
assert.equal(programKey(plainText(vs('one')),plainText(fs(1,'p')),[]),programKey(plainText(vs('two')),plainText(fs(1,'q')),[]),'the material name does not count')
assert.notEqual(programKey('a','bc',[]),programKey('ab','c',[]))

const queue=[],run=n=>{for(let k=0;k<n&&queue.length;k++)queue.shift()()}
{
 const {gl,log}=fakeGL(),bank=programBank(gl,{cores:10,clock:()=>0,later:f=>{queue.push(f);return 1}})
 bank.open(packPrograms([row(1,{n:2,m:3}),row(2,{m:1}),row(3,{m:2}),row(4,{m:3}),row(5,{m:3}),row(6,{m:3})]),{mode:1})
 assert.equal(bank.stats.listed,6,'a text wanted twice counts twice, the other mode does not')
 run(1);assert.equal(log.linked.length,5,'half of the cores while the town is built')
 run(3);assert.equal(log.linked.length,5,'nothing new before one has finished')
 log.linked.forEach(p=>p.done=true);run(2);log.linked.forEach(p=>p.done=true);run(3)
 assert.equal(log.early,0,'no question to an unfinished program');assert.equal(bank.busy(),0)
 // The game asks: other names, same shader.
 const before=log.linked.length,a=link(gl,vs('Fasada'),fs(1,'Fasada'),[[0,'position']]),b=link(gl,vs('Put'),fs(1,'Put'),[[0,'position']])
 assert.equal(log.linked.length,before,'both came from the bank');assert.equal(bank.stats.given,2)
 gl.useProgram(a);const pa=gl.current;gl.useProgram(b);assert.notEqual(gl.current,pa,'every owner has its own program')
 assert.equal(gl.getUniformLocation(a,'map').p,pa)
 // The third owner of the text and an unknown one are linked in the usual way.
 const c=link(gl,vs('x'),fs(1),[[0,'position']]);assert.equal(log.linked.at(-1),c);link(gl,vs('x'),fs(99),[[0,'position']]);assert.equal(bank.stats.missed,2)
 // A deleted program frees the finished one behind it.
 gl.deleteProgram(a);assert.ok(pa.gone)
 // What the next visit should link: everything asked for, with its number of owners.
 const list=bank.list(),keys=new Map(list.programs.map(p=>[p.k,p]))
 assert.equal(keys.get(programKey(row(1).v,row(1).f,row(1).b)).n,3);assert.equal(list.programs.length,2);assert.ok(bank.news())
 assert.equal(list.programs[0].f.map(i=>list.lines[i]).join('\n'),row(1).f)
}
{
 // A list from the last visit: what is not needed any more goes after three visits.
 queue.length=0
 const {gl,log}=fakeGL(),bank=programBank(gl,{cores:20,clock:()=>0,later:f=>{queue.push(f);return 1}})
 bank.open(packPrograms([row(1,{n:1,a:0}),row(2,{n:1,a:2}),row(3,{n:1,a:3})]),{own:true});run(1)
 // Asked for while it is still linking: handed over, three.js can ask whether it is done.
 const p=link(gl,vs('n'),fs(1),[[0,'position']]);assert.equal(gl.getProgramParameter(p,DONE),false);log.linked.forEach(p=>p.done=true);assert.equal(gl.getProgramParameter(p,DONE),true)
 const ages=bank.list().programs.map(p=>p.a).sort();assert.deepEqual(ages,[0,3]);assert.equal(bank.news(),false)
 // After a lost context everything is linked again.
 run(5);const n=log.linked.length;gl.restore();run(1);assert.equal(log.linked.length,n+3)
 bank.close();assert.ok(log.deleted>0)
}
{
 // What only a walk needs waits for the first picture. An old list is dropped.
 queue.length=0
 const {gl,log}=fakeGL(),bank=programBank(gl,{cores:20,clock:()=>0,later:f=>{queue.push(f);return 1}})
 bank.open(packPrograms([row(1,{w:0}),...Array.from({length:30},(_,k)=>row(100+k,{w:1}))]));run(3)
 assert.equal(log.linked.length,1);assert.equal(bank.left(),30)
 log.linked[0].done=true;bank.pace('ask');run(4);assert.equal(queue.length,0,'nothing keeps turning while the page asks')
 link(gl,vs('n'),fs(1),[[0,'position']]);assert.equal(bank.stats.given,1)
 link(gl,vs('n'),fs(100),[[0,'position']]);assert.equal(bank.stats.missed,0,'a far one is begun when it is asked for')
 bank.pace('interactive');log.linked.forEach(p=>p.done=true);run(5)
 assert.equal(bank.busy(),0,'the active walk does not launch background compiles')
 assert.equal(queue.length,0,'interactive mode goes idle')
 bank.pace('play');run(2);assert.equal(bank.busy(),2,'two at a time in play')
 for(let k=0;k<30;k++)link(gl,vs('n'),fs(500+k),[[0,'position']])
 assert.ok(bank.stats.dropped>0);assert.equal(bank.left(),0,'an old list is dropped')
 assert.ok(bank.list().programs.some(p=>p.w===0)&&bank.list().programs.some(p=>p.w===1))
}
console.log('program bank ok')
{
 // The first view: only its own programs link until the town is built behind it.
 queue.length=0
 const {gl,log}=fakeGL(),bank=programBank(gl,{cores:10,clock:()=>0,later:f=>{queue.push(f);return 1}})
 bank.pace('first')
 bank.open(packPrograms([row(1,{m:1,s:1}),row(2,{m:1}),row(3,{m:1,s:1}),row(4,{m:1})]),{mode:1})
 for(let k=0;k<4;k++){run(4);log.linked.forEach(p=>p.done=true)}
 assert.equal(log.linked.length,2,'the first view links its own programs only')
 bank.pace('build');for(let k=0;k<4;k++){run(4);log.linked.forEach(p=>p.done=true)}
 assert.equal(log.linked.length,4,'the others follow')
 console.log('program bank: the first view goes ahead')
}
{
 const evening='#define ZV_TILE \nvoid zvTown(out vec3 light){light=vec3(1.);}\nvoid main(){}'
 const day=quickText(evening,{night:false,snow:false})
 const full=evening+'\nvoid zsSnowCoat(){float snow=1.;}'
 const tile=(f,n=1)=>row(1,{f,n,m:4,s:1})
 const packed=packPrograms([tile(evening,2),tile(full),row(3,{m:4,s:1}),row(4,{m:8,s:1})])
 const original=structuredClone(packed)
 const setup=(fullTown=false)=>{
  queue.length=0
  const {gl,log}=fakeGL(),bank=programBank(gl,{fullTown,cores:10,clock:()=>0,later:f=>{queue.push(f);return 1}})
  bank.pace('first')
  const finish=()=>{run(1);log.linked.forEach(p=>p.done=true);run(3)}
  return {gl,bank,log,finish,fragments:()=>log.linked.map(p=>p.s[1].text)}
 }
 assert.notEqual(day,evening)
 const {gl,bank,log,finish,fragments}=setup()
 bank.open(packed,{mode:4,daylight:true});finish()
 assert.deepEqual(fragments(),[day,day,row(3).f])
 for(let i=0;i<2;i++)link(gl,vs('day'),day,[[0,'position']])
 assert.equal(bank.stats.given,2,'both owners reuse the precise daytime key')
 assert.equal(log.linked.length,3)
 bank.pace('build');finish()
 assert.equal(fragments().at(-1),full,'the full program is unchanged')
 gl.restore();finish()
 assert.deepEqual(fragments().slice(4),[day,day,full,row(3).f])
 assert.deepEqual(packed,original,'the source catalogue stays intact')
 const cached=setup()
 cached.bank.open(packPrograms([tile(day)]),{own:true})
 cached.bank.open(packed,{mode:4,daylight:true});cached.finish()
 assert.deepEqual(cached.fragments(),[day,day,row(3).f],'remembered variants count before filling missing slots')
 // Simulate the two GLSL insertions between the city 7 recording and the
 // history slider. The caller requests the complete current vertex shader.
 const before=vertexPars.split('uniform vec4 zsPeriod;')[0]+vertexPars.slice(vertexPars.indexOf('uniform vec4 zsLandMap;'))
 const body=vertexMain
 const legacy=before+'void main(){'+body+'}',current=vertexPars+'void main(){'+vertexMain+'}'
 assert.ok(!legacy.includes('zsPeriod')&&current.includes('zsPeriod'))
 const history=setup()
 history.bank.open(packPrograms([{...tile(evening),v:legacy},{...tile(full),v:legacy}]),{mode:4,daylight:true})
 history.finish()
 link(history.gl,current,day,[[0,'position']])
 history.bank.pace('build');history.finish()
 link(history.gl,current,full,[[0,'position']])
 assert.equal(history.bank.stats.given,2,'current preview and full history shaders both hit exact keys')
 assert.equal(history.bank.stats.missed,0)
 assert.equal(history.log.linked.length,2)
 for(const source of [legacy,current]){
  const previous=setup()
  previous.bank.open(packPrograms([{...tile(full),v:source.replace(rejectHidden,'')}]),{mode:4})
  previous.finish()
  link(previous.gl,current,full,[[0,'position']])
  assert.equal(previous.bank.stats.given,1,'old layout resolves to the new LOD shader')
 }
 const different=setup()
 different.bank.open(packPrograms([{...tile(evening),v:legacy.replace('zsTable','other')}]),{mode:4,daylight:true})
 different.finish()
 assert.equal(different.log.linked[0].s[0].text,legacy.replace('zsTable','other'),'leave unfamiliar GLSL alone')
 for(const options of [{mode:4},{mode:4,own:true,daylight:true}]){
  const other=setup()
  other.bank.open(packed,options);other.finish()
  assert.deepEqual(other.fragments(),[evening,evening,full,row(3).f])
 }
 // The original City 7 catalogue has three opaque preview entries with
 // this incomplete condition. A new compile must hit the repaired key.
 const sun=shadeSun({ShaderChunk:{lights_pars_begin:'getDirectionalLightInfo'}},'#include <lights_pars_begin>')
 const opaque=evening+'\n'+sun,broken=opaque.replace('light.color*=zvVisibility;','')
 const regular='#define ZS_POM\n'+opaque,preview=quickText(opaque,{night:false,snow:false})
 const old=packPrograms([tile(broken),tile(regular)])
 const direct=setup(true)
 direct.bank.pace('build')
 direct.bank.open(old,{mode:4});direct.finish()
 assert.deepEqual(direct.fragments(),[regular],'direct entry never compiles the preview')
 const repair=setup()
 repair.bank.open(old,{mode:4,daylight:true});repair.finish()
 assert.deepEqual(repair.fragments(),[preview],'only the corrected preview links on entry')
 link(repair.gl,vs('preview'),preview,[[0,'position']])
 repair.bank.pace('build');repair.finish()
 assert.deepEqual(repair.fragments(),[preview,regular],'the full shader keeps its own source and links once')
 link(repair.gl,vs('full'),regular,[[0,'position']])
 assert.equal(repair.log.linked.length,2)
 assert.equal(repair.bank.stats.given,2)
 assert.equal(repair.bank.stats.missed,0)
 const previous=setup(),night=quickText(opaque)
 previous.bank.open(packPrograms([tile(broken)]),{own:true})
 previous.bank.open(packPrograms([tile(night)]),{mode:4})
 previous.finish()
 assert.deepEqual(previous.fragments(),[night],'repair cached previews without changing their lighting')
 link(previous.gl,vs('evening'),night,[[0,'position']])
 assert.equal(previous.bank.stats.given,1)
 const untouched=setup(),outside=broken.replace('ZV_TILE','ZV_OTHER')
 untouched.bank.open(packPrograms([tile(outside),tile(regular)]),{mode:4})
 untouched.finish()
 assert.deepEqual(untouched.fragments(),[outside,regular])
 console.log('program bank: daylight, exact reuse, restore and cached lists ok')
}

{
 queue.length=0
 const {gl,log}=fakeGL(),bank=programBank(gl,{clock:()=>0,later:f=>{queue.push(f);return 1}})
 const caster=row(60,{w:1,v:'vHighPrecisionZW = gl_Position.zw;',f:'packDepthToRG( fragCoordZ )'})
 bank.pace('first')
 bank.open(packPrograms([row(20,{w:1}),caster]))
 bank.pace('ask');run(2)
 assert.equal(bank.shadowPending(),1)
 assert.equal(log.linked.length,1)
 assert.equal(log.linked[0].s[1].text,caster.f)
 log.linked[0].done=true;run(2)
 assert.equal(bank.shadowPending(),0);assert.equal(log.early,0)
 bank.pace('interactive')
 link(gl,caster.v,caster.f,caster.b)
 assert.equal(bank.stats.given,1);assert.equal(bank.stats.late,0)
 assert.equal(log.linked.length,1)
 bank.close()
}

{
 const {gl,log}=fakeGL(),pending=[]
 let crossed=false,deleted=0
 Object.assign(gl,{getExtension:()=>null,TIMEOUT_EXPIRED:1,fenceSync:()=>({}),flush(){},
  clientWaitSync:()=>crossed?2:1,deleteSync:()=>deleted++,
  getProgramParameter(){throw Error('Unexpected synchronous program query')}})
 const bank=programBank(gl,{later:f=>{pending.push(f);return 1}})
 bank.open(packPrograms([row(15)]))
 pending.shift()()
 assert.equal(log.linked.length,1)
 pending.shift()()
 assert.equal(bank.busy(),1)
 crossed=true
 pending.shift()()
 assert.equal(bank.busy(),0)
 assert.equal(deleted,1)
 bank.close()
}
