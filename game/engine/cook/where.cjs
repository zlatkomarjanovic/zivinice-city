// Which cooked town the game and the tools work with. Every cook has two folders of its
// own under ../Assets/Cooked: raw and city, raw-2 and city-2, raw-3 and city-3 ...
// so the last good cook stays whole while a new one is made and looked at.
//
// The town of a build, first match wins:
//   --city=city-2      option of any tool or of pack.cjs
//   ZV_CITY=city-2     environment, for a preview next to the normal one
//   cooked.json        {"city":"city-2"} in Source: this one line is the switch
//   city               without any of them
// Way back: put the old name into cooked.json and build again. See COOK-PARITY.md.
const {readFileSync,existsSync,readdirSync}=require('node:fs'),{join,resolve,basename}=require('node:path')
const root=join(__dirname,'..','..'),shelf=join(root,'..','Assets','Cooked'),slash=p=>p.replaceAll('\\','/')
const NAME=/^city(-[a-z0-9]{1,16})?$/
const good=n=>{if(!NAME.test(n))throw Error('A cooked town is called city or city-<name>, not '+n);return n}
function name(){
 const said=process.argv.find(a=>a.startsWith('--city='))?.slice(7)||process.env.ZV_CITY
 if(said)return good(said)
 let kept;try{kept=JSON.parse(readFileSync(join(root,'cooked.json'),'utf8')).city}catch(e){if(e.code!=='ENOENT')throw Error('cooked.json: '+e.message)}
 return good(kept||'city')
}
const cityOf=n=>slash(join(shelf,good(n)))+'/',rawOf=n=>slash(join(shelf,good(n).replace('city','raw')))+'/'
// The rules of materials.mjs count materials by their place in one dump, so every town has
// its own. The first towns kept them in engine/cook, that file stays with the folder city.
const rulesOf=dir=>resolve(dir)===resolve(join(shelf,'city'))?slash(join(root,'engine/cook/material-map.json')):slash(join(resolve(dir),'.material-map.json'))
// Hash of the dump a folder was cooked from, '' without one.
const sourceOf=dir=>{try{return JSON.parse(readFileSync(join(dir,'city.json'),'utf8')).source.hash}catch{return ''}}
const all=()=>existsSync(shelf)?readdirSync(shelf).filter(n=>NAME.test(n)).sort():[]
module.exports={
 name,shelf:slash(shelf),cityOf,rawOf,rulesOf,sourceOf,all,NAME,
 get city(){return cityOf(name())},get raw(){return rawOf(name())},
 // Path under which the page asks for the files of a folder.
 base:n=>'/'+good(n)+'/',
 // A free name for the next cook.
 next(){for(let k=2;;k++)if(!existsSync(join(shelf,'city-'+k))&&!existsSync(join(shelf,'raw-'+k)))return 'city-'+k},
 nameOf:dir=>{const n=basename(resolve(dir));return NAME.test(n)?n:null}
}
