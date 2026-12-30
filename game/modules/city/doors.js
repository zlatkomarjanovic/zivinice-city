// Doors that open by themselves when somebody comes: portal of the mosque (portico.js),
// gate of the harem (mosque-wing.js), church of St John (church.js).
//
// They must stay out of the cooked tiles: everything under a node marked with movingDoor()
// is drawn by its module. The cook leaves it out (RULES in engine/cook/export.js), the town
// does not hide it (engine/town.js). The text is the reason, see engine/live-rules.js.
// test-doors.mjs guards all three.
export function movingDoor(node){node.userData.live='vrata';return node}

// Tells the sound once when a door starts to open and once when it falls shut.
// scene.userData.doorEvent={n,x,y,z,open}: n counts up, so a listener sees every new one.
export function doorBell(scene,x,y,z){
 let open=false,rest=true
 const ring=v=>{open=v;scene.userData.doorEvent={n:(scene.userData.doorEvent?.n||0)+1,x,y,z,open:v}}
 return amount=>{
  if(amount<.02)rest=true
  if(!open&&(rest&&amount>.04||amount>.5)){rest=false;ring(true)}
  else if(open&&amount<.35)ring(false)
 }
}
// One step from the present opening (0 to 1) towards the wanted one, never faster than a
// door that swings open in about 0.45 s. Without dt it is there at once.
export function swing(now,want,dt){
 if(dt===undefined)return want
 const step=(want-now)*(1-Math.exp(-7*dt)),most=2.6*dt
 const next=now+Math.max(-most,Math.min(most,step))
 return Math.abs(next-want)<.0015?want:next
}
