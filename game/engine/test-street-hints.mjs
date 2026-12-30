import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {streetHints} from './street-hints.mjs'
import {historySites} from '../history-sites.js'
import {storyArrival} from '../history-view.js'
import {centreStart} from '../arrival.js'

const city={base:'https://example.org/t/9/',v:'9'}
const tiles=[]
for(let j=-12;j<=4;j++)for(let i=-8;i<=4;i++)tiles.push({i,j,level:1})
tiles.push({i:6,j:0,level:1},{i:7,j:0,level:1,from:0},{i:8,j:0,level:0})
const script=streetHints(city,{tiles}).slice(8,-9)
function hints(search){
 const items=[],document={head:{append:link=>items.push(link)},createElement:name=>({name})}
 runInNewContext(script,{document,location:{search},URLSearchParams})
 for(const a of items)assert.deepEqual([a.name,a.as,a.rel,a.fetchPriority,a.crossOrigin],['link','fetch','preload','high','anonymous'])
 return items.map(a=>a.href)
}
for(const site of [null,...historySites]){
 const [x,z]=site?storyArrival(site):centreStart
 const paths=[]
 for(let i=Math.floor((x-31)/128);i<=Math.floor((x+31)/128);i++)
  for(let j=Math.floor((z-31)/128);j<=Math.floor((z+31)/128);j++)
   paths.push(city.base+'1/'+i+'_'+j+'.zt?v=9')
 assert.deepEqual(hints(site?'?historija='+site.id+'&at=0,0':''),paths)
}
assert.deepEqual(hints('?at=768,63'),[city.base+'1/6_0.zt?v=9'])
for(const q of ['?engine=classic','?ahead=0','?gpu=compact','?at=960,63','?at=1,Infinity','?at=0,test','?at=1e35,1'])assert.deepEqual(hints(q),[])
if(process.env.ZV_OUT){
 const html=readFileSync(process.env.ZV_OUT+'/world.html','utf8')
 const scripts=Array.from(html.matchAll(/<script defer [^>]*integrity="([^"]+)" src="([^"]+)"/g))
 assert.equal(scripts.length,2)
 for(const [,digest,url] of scripts)assert.ok(html.includes('as="script" crossorigin="anonymous" fetchpriority="high" integrity="'+digest+'" href="'+url+'"'))
 assert.match(html,/<link rel="preload" as="fetch" [^>]*houses-[0-9a-f]+\.dat"/)
}
console.log('Street preloads match the spawn, 12 timelines, manual arrivals and opt-outs')
