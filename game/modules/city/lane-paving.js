// One-car lane between Gradska uprava and Monte in grey interlocking pavers with
// red bands along it, laid over the asphalt of the map between the two kerbs that
// civic-walk.js already has. Around the bend the bands would have to be cut into
// single stones, so that piece stays grey.
import {brickPaving} from './brick-paving.js'
const LANE=0x747577,level=.147
// Kerb points on both sides, from the street to the barrier.
const left=[[5.08,-296.54],[41.95,-308.37],[46.18,-311.63],[48.14,-315.38],[51.03,-338]]
const right=[[6,-293.68],[43.27,-305.74],[48.87,-309.33],[51.41,-314.37],[54.44,-337.6]]
export const lanePieces=[
 {area:[left[0],left[1],right[1],right[0]],from:right[0],to:right[1],bands:[]},
 {area:[left[1],left[2],left[3],right[3],right[2],right[1]],from:right[1],to:right[2],bands:[]},
 {area:[left[3],left[4],right[4],right[3]],from:right[3],to:right[4],bands:[]}
]
export function lanePaving(city,parent){
 const {ground}=city,out=[]
 for(const [i,{area,from,to,bands}] of lanePieces.entries()){
  const dir=[to[0]-from[0],to[1]-from[1]]
  out.push(brickPaving(city,{name:'Prolaz / behaton '+(i+1),area,height:(x,z)=>ground(x,z)+level,dir,from,field:LANE,bands,cell:1.2,parent,
   // Two darker tyre lanes and dust along the kerbs.
   shade:(x,z)=>{const l=Math.hypot(...dir),v=Math.abs((x-from[0])*-dir[1]+(z-from[1])*dir[0])/l,t=Math.min(Math.abs(v-.9),Math.abs(v-2.3));return .97-.1*Math.exp(-t*t*9)}}))
 }
 return out
}
