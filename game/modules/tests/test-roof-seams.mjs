import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {decodeTile} from './engine/format.js'
import {legacyTitaFronts} from './tita-housing.js'
import {retireTitaPanels} from './engine/tita-panels.js'
import {seatCourtRoof} from './engine/court-seat.js'
import {seatPartyEaves} from './engine/party-eaves.js'

const read=name=>readFileSync(new URL('../Assets/'+name,import.meta.url))
const survey=JSON.parse(read('Street/details.json'))
const old=legacyTitaFronts(JSON.parse(read('Street/world.json')))
assert.equal(survey.filter(Boolean).filter(old).length,1207)
function get(level,i,j){
 const b=gunzipSync(read('Cooked/city-10/'+level+'/'+i+'_'+j+'.zt'))
 return decodeTile(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
}
let retired=0
for(const level of [0,1]){
 for(const i of [-2,-1])for(const j of [-3,-2]){
  const tile=get(level,i,j),p=new Uint16Array(tile.vertex)
  const ix=tile.wide?new Uint32Array(tile.index):new Uint16Array(tile.index)
  const previous=ix.slice()
  retired+=retireTitaPanels(tile)
  assert.equal(retireTitaPanels(tile),undefined)
  for(let k=0;k<ix.length;k+=3)if(ix[k+1]!==previous[k+1]||ix[k+2]!==previous[k+2]){
   assert.ok([422,442].includes(p[ix[k]*12+3]))
   assert.ok(ix[k]===ix[k+1]&&ix[k]===ix[k+2])
  }
 }
 const court=get(level,0,-3),h=court.head,w=new Uint16Array(court.vertex),old=w.slice()
 assert.equal(seatCourtRoof(court),level?10:13)
 assert.equal(seatCourtRoof(court),undefined)
 for(let i=0;i<w.length;i++)if(old[i]!==w[i]){
  assert.equal(i%12,1)
  assert.ok(Math.abs(h.base[1]+w[i]*(h.stepY||h.step)-14.922)<.002)
 }
 const homes=get(level,1,-2),{base,step}=homes.head,p=new Uint16Array(homes.vertex)
 assert.equal(seatPartyEaves(homes),level?34:40)
 assert.equal(seatPartyEaves(homes),0)
 for(let i=0;i<p.length;i+=12){
  const x=base[0]+p[i]*step,z=base[2]+p[i+2]*step,m=p[i+3]
  if(z< -211.2||z> -197.5||x<241||x>243.3)continue
  const d=x-(242.09+.076*(z+203.5))
  if(m===163)assert.ok(d<0)
  if(m===170)assert.ok(d>0)
 }
}
assert.equal(retired,33771)
console.log('Tita, mosque court and party eaves passed on both tile levels')
