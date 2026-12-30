// Offline, deterministic character assembly. No calls to the CDN or generation APIs.
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
export const people=[
 [1,67,.56,'male_elegantsuit01','short02','#bcb3a8','#97aabd'],
 [0,57,.57,'toigo_female_double-breasted_suit','bob01','#714837','#674561'],
 [1,28,.39,'male_casualsuit05','short04','#352c28','#303c50'],
 [0,34,.44,'toigo_female_suit','ponytail01','#57372b','#356059'],
 [1,49,.74,'male_casualsuit01','short03','#4c3e35','#ded2bd'],
 [0,71,.62,'female_casualsuit02','short01','#d6d3c6','#517191'],
 [1,79,.47,'male_elegantsuit01','none','#eeeeee','#41464c'],
 [0,26,.42,'female_casualsuit02','long01','#ae7958','#a74435']
]
const folder=resolve('.venv/parish')
mkdirSync(folder,{recursive:true})
const data=resolve('node_modules/ara3d-data/assets')
export function build(row,i,motion='sit_idle'){
 const [gender,ageYears,weight,outfit,hair,hairTint,outfitTint]=row
 const params={gender,ageYears,weight,outfit,hair,hairTint,outfitTint,seed:91025+i,top:'none',bottom:'none',
  jacket:'none',shoes:gender?'oxfords':'loafers',eyes:i%2?'brown':'grey',african:0,caucasian:1,asian:0,
  skin:(ageYears>61?'old':ageYears<35?'young':'middleage')+'_caucasian_'+(gender?'male':'female'),
  detail:'medium',teeth:'none',facialHair:i===2||i===4?'stubble':'none'}
 const name='P'+createHash('sha256').update(JSON.stringify(params)).digest('hex').slice(0,10)
 const file=folder+'/'+name+(motion==='sit_idle'?'':'-street')
 if(!existsSync(file+'.glb')){
  writeFileSync(file+'.json',JSON.stringify({kind:'ara-character',version:1,params:{...params,name:file.split('/').pop()}}))
  const proc=spawnSync(process.execPath,['node_modules/ara3d/dist/cli.js','export','--params',file+'.json','--animations',motion,'--out',folder],
   {env:{...process.env,ARA3D_DATA:data},stdio:'inherit'})
  if(proc.status)throw Error('Character build failed')
 }
 return readFileSync(file+'.glb')
}
