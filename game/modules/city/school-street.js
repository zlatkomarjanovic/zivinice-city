// The street that leads down past Omega Home from the roundabout Cvijet Srebrenice (I ulica),
// with the houses on Školska beside it, one spec per house for street-building.js.
// Storeys, roof kinds, colours, balconies and shop fronts: drone film, seconds 197 to 252
// (orbit) and 8 (from above). Outlines: OpenStreetMap, three missing houses and the split of
// way 238965748 from the rectified film, about 1.5 m. Sides the film never shows are estimated.
import {gaps} from './gaps.js'
import {building,clear} from './street-building.js'
import {kit,finishOf,turned,place,runs,inside} from './school-kit.js'
const clay='#a4533f',clayOld='#8a4b3c',clayNew='#b25a3e',brown='#5a4640',slate='#3b4148'
const pvc={w:1.2,h:1.3,sill:.95,frame:'#f1f1ee',leaves:2,type:'casement',shutter:'none'}
const tile=(color,more={})=>({type:'gable',pitch:32,material:'roof_tile_red',color,overhang:.55,ridge:'long',chimneys:1,gutter:true,...more})
const side=(bays,more={})=>({bays,window:pvc,...more})
export const specs=[
 // ---- west side, from the roundabout
 {id:944706680,name:'I ulica · duga kuća',status:'verified',faces:[-478,-655],floors:2,groundHeight:2.9,floorHeight:2.8,plinth:.35,
  wall:{material:'smooth',color:'#c3a99d',base:'#8f8780'},
  roof:tile(clayOld,{pitch:36,chimneys:3,dormers:2,gable:{material:'concrete_blocks',color:'#bcbab4',windows:2}}),
  sides:{street:side(8,{balconies:[{bays:[0,1],floors:[1],depth:1.1,type:'wood',color:'#5b3d33'}],ground:{type:'flats',canopy:{depth:2.5,color:'#4d332c'}},downpipes:[4]}),
   left:side(4,{wall:{material:'concrete_blocks',color:'#bcbab4'},window:{...pvc,w:.95,h:1.05}}),right:side(2),back:side(5)}},
 {id:944706679,name:'I ulica · bijela kuća',status:'verified',faces:[-470,-641],floors:1,groundHeight:3,plinth:.5,
  wall:{material:'smooth',color:'#e2e2df',base:'#8b8b93'},roof:tile(clay,{pitch:38,overhang:.45,gable:{material:'smooth',color:'#e2e2df',windows:1}}),
  sides:{street:side(2),left:side(1),right:side(1),back:side(1)}},
 {id:944706678,name:'Šupa iza bijele kuće',status:'verified',faces:[-470,-641],floors:1,groundHeight:2.5,plinth:.15,wall:{material:'render',color:'#a7a49d'},
  roof:{type:'gable',pitch:14,material:'metal_painted',color:'#77756f',overhang:.4,ridge:'long',gutter:false},sides:{street:{bays:2,window:{...pvc,w:.9,h:.9}},left:side(1),right:{bays:1,blank:[0]},back:{bays:1,blank:[0]}}},
 {id:944706673,name:'I ulica · niska siva kuća',status:'verified',faces:[-461,-627],floors:1,groundHeight:3.1,plinth:.45,wall:{material:'smooth',color:'#bcbcb7',base:'#86857f'},
  roof:tile('#7d463a',{pitch:33,chimneys:2,gable:{material:'smooth',color:'#c6c6c1',windows:1}}),sides:{street:side(4),left:side(2),right:side(1),back:side(3)}},
 {id:944706671,name:'I ulica · kuća sa smrčom',status:'estimated',faces:[-452,-614],floors:2,groundHeight:2.8,floorHeight:2.7,plinth:.4,wall:{material:'smooth',color:'#cda9a1',base:'#8c8279'},
  roof:tile('#7a4237',{pitch:34,gable:{material:'smooth',color:'#cda9a1',windows:1}}),sides:{street:side(3,{balconies:[{bays:[1],floors:[1],depth:1.1,type:'rail',color:'#4a4f55'}]}),left:side(2),right:side(2),back:side(3)}},
 {id:944706670,name:'I ulica · kuća sa složenim krovom',status:'verified',faces:[-441,-598],floors:2,groundHeight:2.8,floorHeight:2.7,plinth:.35,wall:{material:'smooth',color:'#d1b0a6',base:'#8c8279'},
  roof:tile('#7d4136',{type:'hip',pitch:33,chimneys:2,dormers:1}),sides:{street:side(3),left:side(2),right:side(2),back:side(2)}},
 {id:944706669,name:'I ulica · siva i crvena kuća',status:'verified',faces:[-431,-582],floors:3,groundHeight:3.5,floorHeight:2.85,plinth:.2,
  wall:{material:'smooth',color:'#7e838a',base:'#5f6369'},roof:tile(clayNew,{pitch:30,dormers:2,chimneys:1,gable:{material:'smooth',color:'#7e838a',windows:2}}),
  sides:{street:side(6,{ground:{type:'shops',height:3.4,color:'#d9d9d5',units:[{width:5.2,name:'Lokal',glazing:'full',frame:'#e6e6e3'},{width:5.2,name:'Lokal',glazing:'full',frame:'#e6e6e3',door:'left'},{width:5,name:'Lokal',glazing:'window',frame:'#e6e6e3'}],canopy:{depth:1.7,color:'#dcdcd8'}},
    balconies:[{bays:[1,2],floors:[1,2],depth:1.3,type:'solid',color:'#8a2f35'}],pilasters:{every:3,color:'#9b2a34',width:.9}}),
   left:side(3,{wall:{material:'smooth',color:'#9b2a34'}}),right:side(3),back:side(4)}},
 {id:944706668,name:'I ulica · hala uz parking',status:'verified',faces:[-420,-566],floors:2,groundHeight:3.4,floorHeight:2.6,plinth:.2,wall:{material:'smooth',color:'#c2c3c0',base:'#8b8b88'},
  roof:{type:'gable',pitch:24,material:'metal_painted',color:'#77524a',overhang:.45,ridge:'long',gutter:true,chimneys:0,gable:{material:'smooth',color:'#c2c3c0',windows:1}},
  sides:{street:side(3,{ground:{type:'shops',height:3.2,units:[{width:4.2,glazing:'full',frame:'#6b7076'},{width:4.2,glazing:'window',frame:'#6b7076'}],canopy:{depth:1.4,color:'#7d8387'}}}),left:side(2),right:side(2),back:side(2)}},
 ...[[944706667,3],[944706666,3]].map(([id,floors],i)=>({id,name:'I ulica · kuća u crvenom bloku '+(i+1),status:'verified',faces:i?[-398,-530]:[-412,-554],floors,groundHeight:3.3,floorHeight:2.8,plinth:.2,
  wall:{material:'brick_hollow',color:'#b8694c',band:{color:'#b9b4aa',height:.24,at:'floors'}},
  roof:tile('#6e463b',{pitch:36,chimneys:1,dormers:i?1:2,gable:{material:'brick_hollow',color:'#b8694c',windows:2}}),
  sides:{street:side(4,{ground:{type:'shops',height:3.2,color:'#b9b4aa',units:[{width:4,glazing:'full',frame:'#5a5e63'},{width:4,glazing:'full',frame:'#5a5e63'}],canopy:{depth:1.2,color:'#6d5148'}},balconies:[{bays:[1,2],floors:[1],depth:1.2,type:'rail',color:'#5a4a44'}]}),left:side(3,{blank:[1]}),right:side(3,{blank:[1]}),back:side(3)}})),
 // ---- east side
 {id:944706674,name:'I ulica · kuća sa narandžastim krovom',status:'verified',faces:[-468,-633],floors:1,groundHeight:3,plinth:.45,wall:{material:'smooth',color:'#e6e6e2',base:'#8d8d88'},
  roof:tile('#b9634a',{pitch:42,overhang:.45,gable:{material:'smooth',color:'#e6e6e2',windows:2}}),sides:{street:side(2),left:side(2),right:side(2),back:side(1)}},
 {id:238965752,name:'I ulica · stambena kuća 1',wear:.5,status:'verified',faces:[-450,-606],floors:2,groundHeight:3,floorHeight:2.9,plinth:.55,wall:{material:'smooth',color:'#b3ab99',base:'#8a857c'},
  roof:tile('#a24e3b',{type:'hip',pitch:33,chimneys:4,overhang:.6}),sides:{street:side(5),left:side(2,{window:{...pvc,frame:'#4d3a30'}}),right:side(2),back:side(5,{entrance:{bay:2,type:'door',steps:2}})}},
 {id:238965750,name:'I ulica · stambena kuća 2',wear:.5,status:'verified',faces:[-436,-585],floors:2,groundHeight:3,floorHeight:2.9,plinth:.55,wall:{material:'smooth',color:'#a8a69f',base:'#85827b'},
  roof:tile('#a8523e',{type:'hip',pitch:33,chimneys:3,overhang:.6}),sides:{street:side(5),left:side(2),right:side(2),back:side(5,{entrance:{bay:2,type:'door',steps:2}})}},
 {footprint:[[-421.6,-572.6],[-412.4,-579.1],[-406.6,-571.1],[-415.8,-564.6]],name:'I ulica · kuća sa oblim balkonom',status:'verified',faces:[-424,-567],floors:2,groundHeight:3.2,floorHeight:2.9,plinth:.2,
  wall:{material:'brick_hollow',color:'#b5664a',band:{color:'#a7a298',height:.3,at:'floors'}},
  roof:tile(brown,{type:'hip',pitch:24,chimneys:1,overhang:.7}),
  sides:{street:side(3,{balconies:[{bays:[1,2],floors:[1],depth:1.2,type:'rail',color:'#e8e8e4'}],ground:{type:'shops',height:3.1,units:[{width:4,glazing:'full',frame:'#e8e8e4'},{width:3.6,glazing:'window',frame:'#e8e8e4'}]}}),left:side(3,{window:{...pvc,w:1.7,h:1.5}}),right:side(2),back:side(2)}},
 {footprint:[[-415.8,-564.6],[-406.6,-571.1],[-404.9,-568.7],[-401.7,-564.3],[-392.2,-552.3],[-400.6,-545.8],[-404.3,-542.7],[-414.6,-557.4]],name:'I ulica · zgrada boje breskve',status:'verified',faces:[-414,-552],floors:3,groundHeight:3.2,floorHeight:2.8,plinth:.2,
  wall:{material:'smooth',color:'#d3a988',base:'#8c8378'},roof:tile(brown,{pitch:30,chimneys:3,dormers:3,overhang:.8,gable:{material:'smooth',color:'#d3a988',windows:2}}),
  sides:{street:side(7,{ground:{type:'shops',height:3.1,units:[{width:4.5,glazing:'full',frame:'#d8d8d4'},{width:4.5,glazing:'full',frame:'#d8d8d4'},{width:4.5,glazing:'window',frame:'#d8d8d4'}]},balconies:[{bays:[1,2],floors:[1,2],depth:1.3,type:'solid',color:'#5f7a5c'},{bays:[4,5],floors:[1,2],depth:1.3,type:'rail',color:'#e4e4e0'}]}),left:side(2,{ac:[[0,1],[1,1]]}),right:side(2),back:side(6,{balconies:[{bays:[4,5],floors:[1,2],depth:1.2,type:'loggia',color:'#d9d9d4'}]})}},
 {footprint:[[-398.2,-543.9],[-390.2,-549.8],[-384,-554],[-373.2,-539.1],[-387.3,-528.7]],name:'I ulica · siva petospratnica',wear:.4,status:'verified',faces:[-400,-530],floors:5,groundHeight:3,floorHeight:2.8,plinth:.5,
  wall:{material:'smooth',color:'#a3a6a4',base:'#7b2f33'},roof:{type:'gable',pitch:15,material:'metal_painted',color:'#575c63',overhang:.4,ridge:'long',chimneys:3,dormers:0,gutter:true,gable:{material:'smooth',color:'#a3a6a4',windows:0}},
  sides:{street:side(5,{balconies:[{bays:[1,3],floors:[1,2,3,4],depth:1.2,type:'loggia',color:'#c9cbc8'}],ground:{type:'shops',height:3,units:[{width:4.5,glazing:'full',frame:'#cfcfcb'},{width:4.5,glazing:'window',frame:'#cfcfcb'}]}}),
   left:side(3,{ac:[[2,2]],balconies:[{bays:[0],floors:[1,2,3,4],depth:1.1,type:'loggia',color:'#e2e3e0'}]}),right:side(3),back:side(5,{balconies:[{bays:[0,3],floors:[1,2,3,4],depth:1.2,type:'loggia',color:'#e2e3e0'}],entrance:{bay:2,type:'stairwell',canopy:true,steps:2}})}},
 // ---- behind Omega Home
 {id:238965754,name:'Kuća od cigle iza Omega Home',status:'verified',faces:[-432,-640],floors:2,groundHeight:2.8,floorHeight:2.7,plinth:.3,wall:{material:'brick_red',color:'#8d4636'},
  roof:tile('#bb5a43',{pitch:36,chimneys:2,gable:{material:'brick_red',color:'#8d4636',windows:1}}),sides:{street:side(2,{balconies:[{bays:[0,1],floors:[1],depth:1.2,type:'solid',color:'#c9c8c2'}]}),left:side(2),right:side(2),back:side(2)}},
 {id:944706675,name:'Niska kuća iza ulice',status:'verified',faces:[-430,-634],floors:1,groundHeight:2.9,plinth:.25,wall:{material:'render',color:'#aaa7a0'},roof:tile('#7b463a',{pitch:32,gable:{material:'render',color:'#aaa7a0',windows:0}}),sides:{street:side(3),left:side(1),right:side(1),back:side(2)}},
 {id:238965756,name:'Niski niz u dvorištu',status:'verified',faces:[-380,-612],floors:1,groundHeight:2.9,plinth:.2,wall:{material:'smooth',color:'#dedfda'},roof:tile('#b0614b',{pitch:24,chimneys:2,overhang:.4}),sides:{street:side(6),left:side(1),right:side(1),back:side(5)}},
 {footprint:[[-381.5,-615.5],[-374,-621],[-367.6,-612.4],[-375,-606.9]],name:'Dom sa crvenim vratima · dio od cigle',status:'verified',faces:[-386,-603],floors:2,groundHeight:3.4,floorHeight:2.8,plinth:.1,wall:{material:'brick_hollow',color:'#b26348',band:{color:'#a9a59c',height:.26,at:'floors'}},
  roof:tile('#b8573d',{pitch:24,ridge:'long',chimneys:1,gable:{material:'brick_hollow',color:'#b26348',windows:1}}),sides:{street:side(2,{ground:{type:'garage',height:3.2}}),left:side(2),right:side(1),back:side(2)}},
 {footprint:[[-375,-606.9],[-367.6,-612.4],[-359.6,-601.6],[-367,-596.1]],name:'Dom sa crvenim vratima',status:'verified',faces:[-380,-593],floors:2,groundHeight:3.6,floorHeight:2.8,plinth:.1,wall:{material:'smooth',color:'#e3e4e1'},
  roof:tile('#8f4537',{pitch:24,ridge:'long',overhang:.7,chimneys:1}),sides:{street:side(4,{ground:{type:'shops',height:3.5,color:'#e3e4e1',units:[{width:4,closed:true,frame:'#8d1f2c'},{width:4,closed:true,frame:'#8d1f2c'},{width:4,closed:true,frame:'#8d1f2c'}]}}),left:side(1),right:side(2),back:side(4)}},
 {footprint:[[-366,-625.5],[-357.5,-632.5],[-347,-620],[-355.5,-613]],name:'Bijela kuća sa više krovova',status:'verified',faces:[-370,-613],floors:3,groundHeight:2.8,floorHeight:2.8,plinth:.3,wall:{material:'smooth',color:'#e4e2dd'},
  roof:tile('#b0483a',{type:'hip',pitch:34,chimneys:2,dormers:2}),sides:{street:side(4,{balconies:[{bays:[1,2],floors:[1],depth:1.3,type:'glass',color:'#d9d9d5'}]}),left:side(3,{window:{...pvc,w:1.8,h:1.4}}),right:side(3),back:side(4)}},
 // ---- Školska, south side
 {id:238980598,name:'Školska · bijela kuća sa tamnim krovom',status:'verified',faces:[-385,-688],floors:2,groundHeight:3,floorHeight:2.85,plinth:.25,wall:{material:'smooth',color:'#e6e7e6',base:'#5d6268'},
  roof:{type:'hip',pitch:35,material:'roof_tile_red',color:slate,overhang:.8,ridge:'long',chimneys:2,dormers:1,gutter:true},sides:{street:side(4,{balconies:[{bays:[2,3],floors:[1],depth:1.4,type:'wood',color:'#4a3a32'}]}),left:side(3),right:side(3),back:side(4)}},
 ...[[238980596,'#d8c3ae',1],[238980597,'#d2b08d',4]].map(([id,color,dormers],i)=>({id,name:'Školska · niz kuća '+(i+1),status:'verified',faces:[-366,-660+i*10],floors:2,groundHeight:3.1,floorHeight:2.8,plinth:.25,wall:{material:'smooth',color,base:'#8d857b'},
  roof:tile('#b9553c',{pitch:40,chimneys:1,dormers}),sides:{street:side(3),back:side(3,{ac:[[0,1]],ground:{type:'flats'}}),left:side(2),right:side(2)}})),
 {id:238980911,name:'Školska · prugasta zgrada',status:'verified',faces:[-345,-664],floors:3,groundHeight:3.2,floorHeight:3,plinth:.3,wall:{material:'smooth',color:'#a68d84',band:{color:'#ddd6cf',height:.6,at:'floors'}},
  roof:{type:'hip',pitch:27,material:'metal_painted',color:'#33475a',overhang:.7,ridge:'long',chimneys:1,dormers:1,gutter:true},
  sides:{street:side(5,{window:{...pvc,w:1.7,h:1.9,sill:.6,leaves:3}}),left:side(4,{window:{...pvc,w:1.7,h:1.9,sill:.6,leaves:3}}),right:side(4),back:side(4)}},
 {footprint:[[-356.44,-646.33],[-341.49,-637.43],[-346.38,-630.54],[-360.43,-639.25]],name:'Školska · prugasta zgrada, niži dio',status:'verified',faces:[-372,-640],floors:2,groundHeight:3.2,floorHeight:3,plinth:.3,wall:{material:'smooth',color:'#a68d84',band:{color:'#ddd6cf',height:.6,at:'floors'}},
  roof:{type:'hip',pitch:27,material:'metal_painted',color:'#33475a',overhang:.7,ridge:'long',chimneys:0,dormers:1,gutter:true},sides:{street:side(2,{window:{...pvc,w:1.7,h:1.9,sill:.6,leaves:3}}),left:side(4),right:side(4),back:side(2)}},
 ...[[944701749,'#e2d3b0','#9c4a38','hip',2],[944701752,'#e4cfc0','#b4553f','hip',2],[944701750,'#dccdb6','#b75a41','gable',2],[944701751,'#d8c6ae','#b85440','gable',2],[944701754,'#e1d2c6','#a34c39','gable',2]].map(([id,color,roof,type,floors],i)=>({id,name:'Školska · kuća uz park '+(i+1),status:i===2||i===3?'estimated':'verified',faces:i===2||i===3?[-352,-722]:[-392+i*8,-688],floors,groundHeight:2.8,floorHeight:2.75,plinth:.4,
  wall:{material:'smooth',color,base:'#8e8478'},roof:tile(roof,{type,pitch:33,chimneys:1,dormers:i===0?1:0,gable:{material:'smooth',color,windows:1}}),
  sides:{street:side(3,{balconies:[{bays:[1,2],floors:[1],depth:1.2,type:i%2?'rail':'solid',color:i%2?'#6b4a3a':'#d8d0c0'}]}),left:side(2),right:side(2),back:side(3)}})),
 // ---- west of the roundabout
 {id:944706684,name:'Kuća uz Cvijet Srebrenice',status:'verified',faces:[-505,-716],floors:1,groundHeight:3.4,plinth:.9,wall:{material:'smooth',color:'#e2e1dd',base:'#c3a9a2'},roof:tile('#a5503c',{type:'hip',pitch:33,overhang:.8,chimneys:1}),sides:{street:side(3),left:side(3,{ac:[[0,0]]}),right:side(3),back:side(2)}},
 {id:944706683,name:'Kuća kod kružnog toka',status:'verified',faces:[-530,-680],floors:2,groundHeight:2.7,floorHeight:2.7,plinth:.3,wall:{material:'smooth',color:'#d8d8d6',base:'#8c8a86'},roof:tile('#a74c3a',{type:'hip',pitch:30,chimneys:1}),sides:{street:side(2),left:side(2),right:side(2),back:side(2)}}
]
// Clean outlines for houses whose map outline is notched, stands on the carriageway (the three
// at the lower end are set back by 4 m, as the film shows a full pavement in front of them), or
// leaves a roof face open in the builder. Corners move by less than 0.1 m otherwise.
const fitted={
 238965752:[[-436.87,-620.45],[-425.55,-604.67],[-434.1,-598.61],[-445.39,-614.63]],
 238980598:[[-400.5,-672.56],[-384.28,-683.07],[-377.59,-672.77],[-393.75,-662.18]],
 238980911:[[-349.64,-657.35],[-335.22,-649.05],[-342.02,-638],[-356.32,-646.27]],
 944701749:[[-380.63,-689.32],[-391.73,-697.45],[-384.29,-707.66],[-373.19,-699.64]],
 944706666:[[-426,-529],[-416.2,-535.7],[-411.2,-528.5],[-421,-521.8]],
 944706669:[[-462.6,-568.5],[-446,-579.3],[-439,-567.8],[-455.6,-557]],
 944706670:[[-452.1,-583.16],[-459.76,-578.33],[-465.32,-587.11],[-457.65,-592.08]],
 944706680:[[-511,-668.6],[-501,-672.6],[-490.8,-651],[-500.8,-647]],
 944706683:[[-529.26,-688.53],[-536.14,-688.02],[-536.87,-697.23],[-529.85,-697.67]],
 944706684:[[-515.28,-708.05],[-528.72,-705.73],[-530.75,-717.3],[-517.36,-719.59]],
 'I ulica · kuća sa oblim balkonom':[[-417.3,-573.68],[-408.31,-580.24],[-403.22,-573.24],[-412.45,-566.97]],
 'I ulica · zgrada boje breskve':[[-413.3,-564.85],[-403.8,-571.5],[-391.1,-553.4],[-400.6,-546.75]],
 'I ulica · siva petospratnica':[[-394.9,-546.15],[-380.7,-556.25],[-369.9,-541.35],[-384.1,-531.25]],
 'Bijela kuća sa više krovova':[[-366.08,-625.43],[-357.53,-632.43],[-347.07,-619.96],[-355.57,-613.08]]
}
for(const s of specs)if(fitted[s.id??s.name])s.footprint=fitted[s.id??s.name]
// Axis of the street: s runs from Omega Home to the south-east, t to the west side.
export const axis=turned(-470,-634,Math.atan2(-.827,.562))
// The three horse chestnuts in front of the blocks of flats, the spruces and the fruit trees.
const planted=[[27,-6.4,11],[35.5,-6.2,11.8],[44,-6.4,10.8],[31,8.6,11.5,'spruce'],[33.6,10.4,9.4,'spruce'],[4,9.6,4.6],[9.6,10.6,4.2],[21.6,9.2,4.8],[-3,11.4,5.2],[14.6,-10.4,5],[3.4,-8.6,4.8]]
// Pavement in front of the three buildings at the lower end, from the old map line on the kerb to
// their fronts: the film shows pavers there, not grass. Width follows from the set back outlines.
const ragged=[[-373.21,-538.95],[-387.3,-528.56],[-398.14,-543.86],[-401.12,-541.88],[-404.24,-542.54],[-418,-562.11],[-416.88,-565.62],[-421.51,-572.5],[-412.37,-579.07],[-404.76,-568.71],[-403.44,-569.7],[-400.26,-565.34],[-401.68,-564.22],[-390.21,-549.76],[-383.92,-553.96]]
export const fronts=[
 [[-421.7,-572.6],[-417.4,-565.6],[-412.4,-566.9],[-418.2,-574.9]],
 [[-417.4,-565.6],[-418.6,-562.1],[-404.7,-542.2],[-400.6,-546.75],[-413.3,-564.85],[-412.4,-566.9]],
 [[-404.7,-542.2],[-398.6,-543.6],[-387.7,-528.2],[-384.1,-531.25],[-394.9,-546.15],[-400.6,-546.75]]
]
export const streetPaved=(x,z)=>x>-423&&x<-383&&z>-576&&z<-527&&fronts.some(p=>inside(p,x,z))
export function prepareStreet(D){
 D.trees=D.trees.filter(([x,z])=>!streetPaved(x,z))
 for(const [s,t,...rest] of planted){
  const p=place(axis,s,t);if(!D.blocks.some(([q])=>hit(q,...p)))D.trees.push([...p,...rest])
 }
 D.campusBeds??=[]
}
function hit(p,x,z){let a=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [u,v]=p[i],[m,n]=p[j];if((v>z)!==(n>z)&&x<(m-u)*(z-v)/(n-v)+u)a=!a}return a}
// Garden fences on both sides: thin green mesh on the west, white pickets on the east.
function fences(city){
 const {T,D,scene}=city,root=new T.Group(),detail=new T.Group(),K=kit(city,axis);root.name='I ulica · ograde';root.add(detail);scene.add(root)
 const line=(a,b,t,job)=>{for(const q of runs(axis,[[a,t],[b,t]]))D.blocks.push([q,'school-street-fence-'+D.blocks.length]);const n=Math.max(1,Math.round((b-a)/2.4)),w=(b-a)/n;for(let i=0;i<n;i++)job(a+i*w,a+(i+1)*w,i===n-1,t)}
 const mesh=(a,b,last,t)=>{
  const y=(s,h)=>[s,K.g(s,t)+h,t]
  for(const s of last?[a,b]:[a])K.tube('greenDark',[y(s,-.15),y(s,1.25)],.025,6)
  for(const h of [.1,1.18])K.bar('greenDark',y(a,h),y(b,h),.022,.022,false)
  K.fine(()=>{for(let k=1;k<16;k++){const s=a+(b-a)*k/16;K.bar('greenDark',y(s,.1),y(s,1.18),.009,.009,false)}for(const h of [.36,.64,.92])K.bar('greenDark',y(a,h),y(b,h),.009,.009,false)})
 }
 const picket=(a,b,last,t)=>{
  const y=(s,h)=>[s,K.g(s,t)+h,t]
  for(const s of last?[a,b]:[a])K.box('white',s-.05,K.g(s,t)-.15,t-.05,s+.05,K.g(s,t)+1.2,t+.05)
  for(const h of [.3,.9])K.bar('white',y(a,h),y(b,h),.04,.06,false)
  K.fine(()=>{const n=Math.round((b-a)/.17);for(let k=1;k<n;k++){const s=a+(b-a)*k/n,g=K.g(s,t);K.box('white',s-.045,g+.08,t-.045,s+.045,g+1.1,t-.02)}})
 }
 line(-6,1.6,6.3,mesh);line(3,14.4,6.3,mesh);line(16,25.4,6.3,mesh);line(27,34,6.3,mesh)
 line(1.4,9.6,-6.3,picket)
 const W=kit(city,{x:0,z:0,c:1,s:0});for(const p of fronts)W.pave('paving',p,.135,{step:3,skirt:'kerb'});W.finish(root,detail,finishOf(city),'I ulica · trotoar')
 K.finish(root,detail,finishOf(city),'I ulica · ograde')
 root.traverse(o=>{if(o.isMesh)o.userData.street=true})
}
export function schoolStreet(city){
 try{fences(city)}catch(e){console.error('[schools] ograde',e)}
 const done=[],missed=[]
 // Map outline 238965748 is one ragged block, the film shows three different buildings on it.
 clear(city,ragged,{margin:.6,shell:true})
 for(const s of specs)try{const q=building(city,s);(q?done:missed).push(q?.id??s.name)}catch(e){missed.push(s.name);console.error('[schools] '+s.name,e)}
 try{gaps(city)}catch(e){console.error('[gaps]',e)}
 if(missed.length)console.warn('[schools] street houses not built',missed.join(', '))
 return {built:done.length,missed}
}

