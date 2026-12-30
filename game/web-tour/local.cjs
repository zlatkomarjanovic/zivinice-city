// The scroll tour alone, built from the released files exactly like production.cjs does it.
//   node web-tour/local.cjs <folder> [origin of the tour packs]     default: the public file host
// The released files are read from .venv/live-old/tour, see WEB-RELEASE.md.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto')
const root=path.resolve(__dirname,'..'),pins=require('../public-world.json'),kept=path.join(root,'.venv/live-old/tour')
const [folder,host=pins.host]=process.argv.slice(2)
if(!folder)throw Error('node web-tour/local.cjs <folder> [origin]')
const out=path.resolve(folder)
if(out===path.join(__dirname,'public'))throw Error('web-tour/public belongs to production.cjs')
fs.mkdirSync(out,{recursive:true})
const once=(text,a,b)=>{if(text.split(a).length!==2)throw Error('Tour source changed '+a);return text.replace(a,()=>b)}
const remote=f=>f.endsWith('.dat')&&!f.startsWith('links-')
const adjust=require('./experience.cjs')(out)
for(const [f,pin] of Object.entries(pins.tour)){
 if(remote(f))continue
 let data=fs.readFileSync(path.join(kept,f))
 if(createHash('sha256').update(data).digest('hex')!==pin.sha256)throw Error('Not the released file: '+f)
 if(f==='city.html'){
  data=once(data.toString(),'fetch("/"+Pt.url,','fetch('+JSON.stringify(host+'/tour/')+'+Pt.url,')
  for(const name of Object.keys(pins.tour).filter(remote))data=data.replaceAll('href="/'+name+'"','href="'+host+'/tour/'+name+'"')
 }
 if(f==='tour.js')data=once(data.toString(),"history.pushState({tour:true},'','/igra/'+location.search)","return location.assign('/igra')")
 fs.writeFileSync(path.join(out,f),adjust(f,data))
}
require('./cache-flight.cjs')(out,host)
for(const f of ['dzeno-kud.webp','nesib-cast.webp','district-wear.webp'])fs.copyFileSync(path.join(root,f),path.join(out,f))
console.log('Tour in',out,'packs from',host)
