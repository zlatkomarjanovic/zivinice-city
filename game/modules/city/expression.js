import {animate} from './forge-person.js'

// Called by street-people.js for each skinned walker after the baked rows were mixed: replaces that
// mix by the body of forge-person.js (steps, hands, bearing, feet on the ground, head, eyes, mouth).
export function expression(item,a,t,dt,x,z){
 if(!item.spec.lib.turns)return
 const S=animate(item,a,t,dt,x,z,a.floorAt||item.mesh?.parent?.parent?.userData.floorAt)
 // A bad number must not stay with the person: begin again in the next picture.
 if(!Number.isFinite(S.phase+S.gy+S.gp+S.drop+S.low+S.v+S.om+S.air+S.lean+S.bank+S.hip+item.talk+item.hear)){item.near=null;item.talk=item.hear=0}
}
