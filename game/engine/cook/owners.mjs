// Which module made an object? The running game does not know it, the cook does:
//   replaced.txt      id, module, description of everything that lies in the tiles
//   scene.json        liveWhy: path, module, names, reason of everything that stayed live
// A name that is newer than the cook is looked up in the text of the modules.
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {createRequire} from 'node:module'
const where=createRequire(import.meta.url)('./where.cjs')
const js=m=>/\.js$/.test(m)?m:m+'.js'
export function owners({raw=where.raw}={}){
 const byId=new Map(),byName=new Map(),put=(name,m)=>{if(name&&!byName.has(name))byName.set(name,js(m))}
 if(existsSync(raw+'replaced.txt'))for(const l of readFileSync(raw+'replaced.txt','utf8').split('\n')){
  const [id,m,called]=l.split('\t');if(!m)continue
  byId.set(id,{module:js(m),called});for(const n of (called.split('|')[1]||'').split('<'))put(n,m)
 }
 if(existsSync(raw+'scene.json')){
  // 60 MB of text for one list: it stands near the end of the file.
  const t=readFileSync(raw+'scene.json','latin1'),a=t.lastIndexOf('"liveWhy":['),b=t.indexOf('],"skipped"',a)
  if(a>0&&b>a)for(const [,m,names] of JSON.parse(Buffer.from(t.slice(a+10,b+1),'latin1').toString('utf8')))for(const n of String(names||'').split(' < '))put(n,m)
 }
 const texts=readdirSync('.').filter(f=>f.endsWith('.js')&&!/^(test|bundle)/.test(f)).map(f=>[f,readFileSync(f,'utf8')]),found=new Map()
 // The longest piece of a name that stands in a module as text: numbers in it are often made up there.
 const look=name=>{
  if(found.has(name))return found.get(name)
  let hit=''
  for(const piece of [name,name.replace(/[\s·:,-]*\d.*$/,''),name.split(/[·:,]/)[0].trim(),name.replace(/^\S+\s/,'')]){
   if(piece.length<4)continue
   const l=texts.filter(([,t])=>t.includes("'"+piece)||t.includes('"'+piece)||t.includes('`'+piece));if(l.length){hit=l.sort((a,b)=>b[1].split(piece).length-a[1].split(piece).length)[0][0];break}
  }
  found.set(name,hit);return hit
 }
 return {byId,module(names){for(const n of names)if(n){const m=look(n)||byName.get(n);if(m)return m}return ''}}
}
// One question to the open copy of the game (look-host.mjs). mode: near or tiles.
export async function ask(code,{mode='near',port=8771,fresh=false}={}){
 const http=await import('node:http')
 const call=(url,body)=>new Promise((ok,no)=>{const q=http.request({host:'127.0.0.1',port,path:url,method:'POST',headers:{'content-type':'application/json'}},s=>{let t='';s.on('data',d=>t+=d);s.on('end',()=>{let v;try{v=JSON.parse(t)}catch{return no(Error(t.slice(0,300)))}s.statusCode===200?ok(v):no(Error(v.error||'no answer'))})});q.on('error',no);q.setTimeout(0);q.end(body?JSON.stringify(body):undefined)})
 for(let i=0;;i++){const s=await call('/state').catch(()=>null);if(s)break;if(i%60===0)console.error('ceka otvorenu kopiju igre (look-host)');if(i>900)throw Error('no open copy of the game on port '+port);await new Promise(r=>setTimeout(r,2000))}
 // The copy may be started again while we wait: ask again, for up to 20 minutes.
 const since=fresh?Date.now():0
 for(let i=0;;i++)try{return (await call('/run',{mode,since,code})).value}catch(e){if(!e.code||i>400)throw e;await new Promise(r=>setTimeout(r,3000))}
}
