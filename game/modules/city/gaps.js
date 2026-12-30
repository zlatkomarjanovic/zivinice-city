// Small things that were missing between the districts: the houses around ELVISA TREND, and benches,
// bins, bicycle stands and speed signs on II. ulica and Marsala Tita.
// Houses: Drone.mp4 377 s (May 2026), read at full size: storeys, roofs, balconies, colours. Sizes come
// from the map outlines, colours and window counts are read, sides out of sight are estimated.
// Furniture: no picture shows these two streets well enough. Every place is an ESTIMATE, chosen where
// the ground is free of walls, trees, posts and other lanes; nothing stands on the pavement itself.
// Rows: x, z, heading towards the street (rotation.y of the kit model).
import {building,clear} from './street-building.js'
import {point as elvisaPoint} from './elvisa.js'
export const benches=[[-75.56,-500.58,1.927],[-97.84,-560.57,1.926],[-115.84,-594.15,2.237],[-141.11,-624.5,2.328],[-189.63,-664.34,2.53],[-222.48,-687.1,2.536],
 [-255.48,-709.6,2.548],[-288.64,-731.96,2.548],[-401.49,-807.72,2.561],[-434.95,-829.65,2.561],[-499.44,-859.52,2.676],[-315.72,-763.36,-0.593],
 [-350.541,-785.876,-0.604],[-520.93,-886.61,-0.532],[-13,-308.33,2.939],[-67.91,-320.25,2.909],[-98.84,-327.2,2.955],[-130.28,-333.14,2.955],
 [-169.61,-340.62,2.949],[-201.03,-346.73,2.949],[-256.33,-350.22,-2.352],[-229.97,-365.51,-0.192]]
export const bins=[[-515.31,-844.43,-3.084],[-104.15,-574.8,2.003],[-131.18,-612.47,2.257],[-203.01,-673.08,2.536],[-242.46,-700.29,2.548],[-275.63,-722.65,2.548],
 [-315.43,-749.48,2.548],[-421.81,-820.5,2.561],[-467.76,-858.02,0.01],[-56.56,-482.03,-1.215],[-76.06,-534.53,-1.215],[-361.82,-795.29,-0.58],
 [-28.77,-311.1,2.939],[-146.09,-335.67,2.955],[-185.41,-343.24,2.949],[-72.62,-335.08,-0.233],[-246.95,-368.55,-0.004]]
export const racks=[[-107.22,-581.45,2.123],[-209.33,-678,2.536],[-309.08,-758.89,-0.593],[-408.9,-825.61,-0.58],[-20.84,-309.93,2.939],[-177.47,-342.15,2.949]]


const P=(...q)=>q.map(([u,v])=>elvisaPoint(u,v))
const orange={type:'gable',pitch:36,material:'roof_tile_red',color:'#c9622f',overhang:.7,chimneys:1,gutter:true}
const white='#bbb8b0'
export const houses=[
 // Three levels, gable to the lane: pink ground floor, balcony, small loggia in the gable, unfinished wing with a red garage door.
 {id:966828208,name:'Kuća ispred Elvisa Trenda',status:'verified',note:'Drone.mp4 377 s',footprint:P([4.1,21.3],[4.2,32.3],[14.8,32.3],[14.5,21.2]),faces:elvisaPoint(9,70),
  floors:2,groundHeight:2.8,floorHeight:2.8,plinth:.35,wall:{material:'plaster_painted',color:'#b4b2aa'},
  roof:{...orange,ridge:'long',chimneys:2,gable:{material:'plaster_painted',color:'#b4b2aa',windows:1}},
  sides:{street:{bays:3,window:{w:1.4,h:1.5,frame:'#5b4032',type:'casement'},storeys:{0:{bays:3,window:{w:1.3,h:1.4,frame:'#4a3a30'}}},balconies:[{bays:[0,1],floors:[1],depth:1.3,type:'solid',color:'#c9c7c0'}],ground:{type:'flats',color:'#b98676'}},
   back:{bays:3},left:{bays:3},right:{bays:2}},wear:.12},
 {name:'Krilo sa garažom kod Elvisa Trenda',status:'verified',note:'Drone.mp4 377 s',footprint:P([14.95,22.4],[14.95,31],[18.6,31],[18.6,22.4]),faces:elvisaPoint(16.7,70),
  floors:2,groundHeight:2.8,floorHeight:2.5,plinth:.2,wall:{material:'plaster_painted',color:'#adaba3'},roof:{...orange,type:'mono',pitch:14,chimneys:0,overhang:.4},
  sides:{street:{bays:1,window:{w:2.2,h:1.7,frame:'#5b4032',type:'french'},balconies:[{bays:[0],floors:[1],depth:1,type:'rail',color:'#6b5244'}],ground:{type:'garage',color:'#cfcdc6',units:[{width:2.6,frame:'#9c2f2b'}]}},back:{bays:1},left:{bays:2},right:{bays:0}},wear:.12},
 // One and a half storeys, ridge along the lane, dormer with a small balcony.
 {id:944848417,name:'Narandžasti krov sa badžom',status:'verified',note:'Drone.mp4 377 s',faces:elvisaPoint(23,90),floors:1,groundHeight:3,plinth:.5,wall:{material:'plaster_painted',color:white},
  roof:{...orange,pitch:42,ridge:'short',dormers:1,gable:{material:'plaster_painted',color:white,windows:2}},sides:{street:{bays:3,window:{w:1.5,h:1.3,frame:'#8a6a48',shutter:'roller'}},back:{bays:3},left:{bays:2},right:{bays:2}},wear:.12},
 // White house under a dark red hipped roof with one roof window, spruces in front.
 {id:966828207,name:'Tamnocrveni krov kod Elvisa Trenda',status:'verified',note:'Drone.mp4 377 s',faces:elvisaPoint(37,70),floors:2,groundHeight:2.9,floorHeight:2.8,plinth:.4,wall:{material:'plaster_painted',color:'#bebbb4'},
  roof:{type:'hip',pitch:33,material:'roof_tile_red',color:'#6e2f2c',overhang:.6,chimneys:1,gutter:true},sides:{street:{bays:3,window:{w:1.3,h:1.4,frame:'#f0f0ee',leaves:2},balconies:[{bays:[1],floors:[1],depth:1.2,type:'rail',color:'#eceae4'}]},back:{bays:3},left:{bays:3},right:{bays:3}}},
 // White gable house behind the warehouse yard.
 {id:966828227,name:'Bijela kuća iza Elvisa Trenda',status:'verified',note:'Drone.mp4 377 s',faces:elvisaPoint(38,40),floors:2,groundHeight:2.8,floorHeight:2.7,plinth:.4,wall:{material:'plaster_painted',color:'#c2bfb8'},
  roof:{...orange,pitch:28,color:'#cf6a34',ridge:'long',gable:{material:'plaster_painted',color:'#c2bfb8',windows:1}},sides:{street:{bays:2,window:{w:1.6,h:.9,sill:1.3,frame:'#e8e8e4'}},back:{bays:3},left:{bays:3},right:{bays:3}}}
]
export function gaps(city){
 const {T,D,scene,ground,kit}=city,out={houses:0,rows:{}}
 try{
  const own=new Set(D.openSites||[])
  const block=D.blocks.find(([,id])=>id===966828208)
  if(block)clear(city,block[0],{margin:.4,shell:true})
  for(const h of houses){if(own.has(h.id))continue;if(building(city,h))out.houses++;else console.warn('[gaps] not built',h.name)}
 }catch(e){console.error('[gaps] houses',e)}
 try{
  if(!kit?.has?.('prop_bench'))return out
  const root=new T.Group();root.name='Ulična oprema · II. ulica i Maršala Tita';root.userData.street=true;scene.add(root)
  const clearOf=(x,z,r)=>!D.circles.some(([a,b,c])=>Math.hypot(a-x,b-z)<c+r)&&!D.trees.some(([a,b])=>Math.hypot(a-x,b-z)<r+.35)
  const near=[30,76],opts={cell:56,near,far:210,placed:true}
  const slab=[],solid=(x,z,r)=>D.circles.push([x,z,r])
  const side=(x,z,yaw,u,v)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw)]
  // A bench, a bin beside it, both on a small slab at the back edge of the pavement.
  const seats=[],waste=[],stands=[]
  for(const [x,z,yaw] of benches){
   if(!clearOf(x,z,1))continue
   seats.push([x,ground(x,z)+.13,z,yaw,1]);slab.push([x,z,yaw,2.9,1.25])
   const b=side(x,z,yaw,1.18,0);waste.push([b[0],ground(...b)+.13,b[1],yaw,1])
   for(const u of [-.6,0,.6])solid(...side(x,z,yaw,u,0),.3);solid(...b,.24)
  }
  for(const [x,z,yaw] of bins)if(clearOf(x,z,.4)){waste.push([x,ground(x,z)+.13,z,yaw,1]);slab.push([x,z,yaw,.8,.8]);solid(x,z,.24)}
  for(const [x,z,yaw] of racks){
   if(!clearOf(x,z,1))continue
   slab.push([x,z,yaw,3.4,1.7])
   for(const u of [-.75,.75]){const p=side(x,z,yaw,u,0);stands.push([p[0],ground(...p)+.13,p[1],yaw,1]);solid(...p,.3)}
  }
  for(const [name,rows] of [['prop_bench',seats],['prop_bin',waste],['prop_bike_rack',stands]]){
   out.rows[name]=rows.length
   if(rows.length&&kit.has(name))root.add(kit.field(name,rows,opts).group)
  }
  const m=city.pbr?.has?.('concrete')?city.pbr.get('concrete',{color:'#8f8c86',scale:1.0013}):new T.MeshStandardMaterial({color:0x8f8c86,roughness:.94})
  const g=new T.InstancedMesh(new T.BoxGeometry(1,.3,1),m,slab.length),q=new T.Quaternion(),up=new T.Vector3(0,1,0),M=new T.Matrix4()
  slab.forEach(([x,z,yaw,w,d],i)=>g.setMatrixAt(i,M.compose(new T.Vector3(x,ground(x,z)-.02,z),q.setFromAxisAngle(up,yaw),new T.Vector3(w,1,d))))
  g.receiveShadow=true;g.name='Betonske ploče uz klupe';g.computeBoundingSphere();root.add(g)
 }catch(e){console.error('[gaps] furniture',e)}
 return out
}
