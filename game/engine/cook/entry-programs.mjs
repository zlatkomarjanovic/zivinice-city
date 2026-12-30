// Pass one or more local, public-build captures of {key, list: bank.list()}
// taken at the playable frame, before a visitor can change weather or location.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {programKey,packPrograms} from '../program-bank.js'

const file=new URL('../entry-programs.json',import.meta.url)
const groups=new Map()
function collect({key,list}){
 assert(/^tiles-(full|light|compact)$/.test(key))
 assert.equal(list.version,2)
 if(!groups.has(key))groups.set(key,new Map())
 const group=groups.get(key)
 const unpack=indices=>indices.map(i=>list.lines[i]).join('\n')
 for(const {v,f,b,n=1,k,a} of list.programs){
  if(a)continue
  const vertex=unpack(v),fragment=unpack(f)
  assert.equal(k,programKey(vertex,fragment,b))
  assert(Number.isInteger(n)&&n>=1&&n<=16)
  assert(vertex.includes('void main')&&fragment.includes('void main'))
  if(!group.has(k)||group.get(k).n<n)group.set(k,{v:vertex,f:fragment,b,n,k,w:0})
 }
}
const inputs=process.argv.slice(2)
if(inputs.length)for(const p of inputs)collect(JSON.parse(readFileSync(p)))
else for(const [key,data] of Object.entries(JSON.parse(readFileSync(file))))collect({key,list:JSON.parse(gunzipSync(Buffer.from(data,'base64')))})
const out={}
for(const [key,rows] of groups){
 assert(rows.size>50&&rows.size<350)
 const data=gzipSync(JSON.stringify(packPrograms(rows.values())),{level:9})
 out[key]=data.toString('base64')
 console.log(key,rows.size,'programs,',data.length,'bytes')
}
assert(groups.size)
if(inputs.length)writeFileSync(file,JSON.stringify(out)+'\n')
