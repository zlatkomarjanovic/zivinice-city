// Which files mesh-pack.mjs makes smaller, and what of it is still valid for this build.
const fs=require('node:fs'),path=require('node:path')
const A=path.join(__dirname,'../Assets/'),OUT=path.join(A,'Packed/'),VERSION=1,KIT='kit/'
// The same choice of models as in pack.cjs.
const LEFT_OUT=/^car_(?!fleet|m4|e46|wheel)|^monte_studio\./
function sources(){
 const one=f=>({files:[A+f],read:()=>fs.readFileSync(A+f)}),glass=A+'Church/glass.json',people=A+'Church/congregation.json'
 const list={geo:one('Street/mesh.bin'),light:one('Street/daylight.dat'),player:one('Street/player.glb'),rigs:one('Street/rigs.json'),
  // As pack.cjs writes it (parish-assets.mjs).
  parish:{files:[people,glass],read:()=>Buffer.from(JSON.stringify({people:JSON.parse(fs.readFileSync(people)),...JSON.parse(fs.readFileSync(glass))}))},
  walks:one('Street/sidewalks.json'),landscape:one('Street/landscape.json'),data:one('Street/world.json')}
 for(const f of fs.readdirSync(A+'Kit').sort())if(f.endsWith('.glb')&&!LEFT_OUT.test(f))list[KIT+f.slice(0,-4)]=one(f.startsWith('tree_')&&fs.existsSync('.venv/treegen/tree_atlas.glb')?'../Source/.venv/treegen/'+f:'Kit/'+f)
 return list
}
const stamp=s=>VERSION+':'+s.files.map(f=>{const x=fs.statSync(f);return x.size+'-'+Math.round(x.mtimeMs)}).join(':')
// {geo,light,...,kit:{name:...}} as base64 text like the rest of the payload, null without any.
function packed(){
 let index;try{index=JSON.parse(fs.readFileSync(OUT+'index.json','utf8'))}catch{return null}
 const out={kit:{}},old=[];let saved=0
 for(const [name,s] of Object.entries(sources())){
  const e=index[name];if(!e||e.stamp!==stamp(s)){old.push(name);continue}
  if(!e.file||!fs.existsSync(OUT+e.file))continue
  const text=fs.readFileSync(OUT+e.file).toString('base64');saved+=e.usual-e.bytes
  // Very small ones would be written into the page itself (asset-store.cjs).
  if(text.length<=24000)continue
  if(name.startsWith(KIT))out.kit[name.slice(KIT.length)]=text;else out[name]=text
 }
 if(old.length)console.log('Smaller files (?pack=1) missing or out of date for '+old.length+': '+old.slice(0,6).join(', ')+'. Run node mesh-pack.mjs')
 return out
}
module.exports={OUT,VERSION,KIT,sources,stamp,packed}
