// node cpu-top.mjs <file.cpuprofile> [count]: self and inclusive time by function.
import {readFileSync} from 'node:fs'
const p=JSON.parse(readFileSync(process.argv[2],'utf8')),N=+(process.argv[3]||35)
const nodes=new Map(p.nodes.map(n=>[n.id,n])),self=new Map()
for(const n of p.nodes)for(const c of n.children||[])nodes.get(c).parent=n.id
p.samples.forEach((id,i)=>self.set(id,(self.get(id)||0)+(p.timeDeltas[i]||0)))
const name=n=>(n.callFrame.functionName||'(anonymous)')+':'+(n.callFrame.lineNumber+1)
const own=new Map(),total=new Map();let all=0
for(const [id,t] of self){
 let n=nodes.get(id);all+=t;own.set(name(n),(own.get(name(n))||0)+t)
 const seen=new Set();while(n){const k=name(n);if(!seen.has(k)){seen.add(k);total.set(k,(total.get(k)||0)+t)}n=nodes.get(n.parent)}
}
const show=(title,m)=>{console.log(title);[...m].sort((a,b)=>b[1]-a[1]).slice(0,N).forEach(([k,t])=>console.log((t/1e3).toFixed(0).padStart(8)+' ms '+(t/all*100).toFixed(1).padStart(5)+'%  '+k))}
console.log('sampled',(all/1e6).toFixed(1),'s');show('SELF',own);show('INCLUSIVE',total)
