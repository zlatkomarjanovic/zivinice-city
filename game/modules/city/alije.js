// Ulica Alije Izetbegovića, corrected stretch by stretch against street-level
// reference (notes in ../Reference/Alije Izetbegovica). Each segment module
// owns both sides of the street inside its stretch (alije-data.js). A failure
// in one segment is reported and must not stop the city from loading.
import {segment as first} from './alije-1.js'
import {segment as second} from './alije-2.js'
import {segment as third} from './alije-3.js'
import {segment as fourth} from './alije-4.js'
import {segment as fifth} from './alije-5.js'
import * as street from './alije-data.js'
import {pavement,height as footway} from './alije-ground.js'
import {deckAt} from './alije-kit.js'
import {dress} from './alije-dress.js'
import {demo} from './street-building.js'
export async function alije(city,progress){
 const places=[]
 if(new URLSearchParams(location.search).get('buildingdemo')==='1'){
  try{demo({...city,street})}catch(error){console.error('[builder] '+(error?.stack||error))}
  return {places}
 }
 for(const [name,build] of [['alije-1',first],['alije-2',second],['alije-3',third],['alije-4',fourth],['alije-5',fifth]]){
  if(progress)await progress('Alije Izetbegovića · '+name.slice(-1)+' / 5')
  try{places.push(...(build({...city,street})?.places||[]))}
  catch(error){console.error('['+name+'] '+(error?.stack||error))}
 }
 try{pavement(city)}catch(error){console.error('[alije-ground] '+(error?.stack||error))}
 try{dress(city,street)}catch(error){console.error('[alije-dress] '+(error?.stack||error))}
 // steps, terraces and floors of the houses of alije-kit.js lie above the pavement
 const height=(x,z)=>Math.max(footway(x,z)||0,deckAt(x,z)||0)
 return {places,height,paved:(x,z)=>height(x,z)>0}
}
