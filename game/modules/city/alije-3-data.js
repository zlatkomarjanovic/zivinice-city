// Ulica Alije Izetbegovica, stretch 3 (408 to 630 m: Mese Selimovica to Pase Gogica, past the town market):
// surveyed facts from Google Street View of September 2025 and the owner's walk video (notes:
// ../Reference/Alije Izetbegovica/survey-3.md). Owned by alije3.
// Positions are metres along the street and offset (positive = west side, negative = east side),
// see alije-data.js. Every entry says `status`: 'verified' (clearly seen) or 'estimated' (judged by eye).
// Building ids are OSM ids of D.blocks. Seven buildings of the paused centre workstream stay hand-built in
// walk-start.js (east 238961852, 944715051, 944715049, 944715046; west 238961860, 238961859, 238961858) and
// are corrected there (signs); they are listed in `kept` so nobody builds them twice.
import {point} from './alije-data.js'
export const stretch=[408,630]
const fp=list=>list.map(([m,o])=>{const p=point(m,o);return [+p.x.toFixed(2),+p.z.toFixed(2)]})
const unit=(width,name,sign,signColor,textColor,extra={})=>({width,name,sign,signColor,textColor,signHeight:.7,glazing:'full',frame:'#2d2d2d',...extra})

export const kept={
 'walk-start.js':[238961852,944715051,944715049,944715046,238961860,238961859,238961858],
 'alije-3.js (arcade, custom geometry)':[238961850]
}

// ---- buildings (format of street-building.js; used once the generator is ready) ----
export const buildings=[
 // West, north to south
 {id:944714995,name:'Cream block with ETERNAL, BOUTIQUE and APOTEKA',status:'verified',match:'estimated',m:466,off:30,
  note:'5 storeys, cream plaster, stacked balconies on brown columns, shops at the back of a pocket plaza (plaza 20 m wide in front)',
  floors:5,groundHeight:3.3,floorHeight:2.8,plinth:.2,
  wall:{material:'plaster_painted',color:'#cfcabd',base:'#8a857b'},
  roof:{type:'flat',parapet:.4,material:'concrete',color:'#8a8780'},
  sides:{street:{bays:10,window:{w:1.2,h:1.4,sill:.9,frame:'#f4f4f1',leaves:2,type:'casement'},
   balconies:[{bays:[4],floors:[1,2,3,4],depth:1.3,type:'solid',color:'#7b5a43'},{bays:[8],floors:[1,2,3,4],depth:1.3,type:'solid',color:'#7b5a43'}],
   ground:{type:'shops',height:3.3,color:'#c9bfa8',units:[
    unit(5,'ETERNAL','ETERNAL','#2b2a2a','#ffffff'),
    unit(4.5,'BOUTIQUE','BOUTIQUE','#a3262c','#ffffff'),
    unit(2.5,'Passage',null,'#2b2a2a','#ffffff',{glazing:'door',door:'centre'}),
    unit(7,'APOTEKA','APOTEKA','#1f4fa3','#ffffff',{awning:'#1f4fa3'})]}}}},
 {id:238982418,name:'White-grey block with the FASHION pylon',status:'verified',match:'estimated',m:493,off:21,
  note:'film 28 September 2024, 01:55 to 02:05: five storeys in white-grey render, not brown; in front a one-storey flat-roofed shop row with brown-orange fascia, red sign "BO..." (not legible)',
  floors:5,groundHeight:3.2,floorHeight:2.8,plinth:.2,
  wall:{material:'plaster_painted',color:'#c6c4bc',base:'#7d7a72'},
  roof:{type:'flat',parapet:.35,material:'concrete',color:'#85827c'},
  sides:{street:{bays:12,window:{w:1.2,h:1.4,sill:.9,frame:'#ecebe6',leaves:2,type:'casement'},
   ground:{type:'shops',height:3.2,color:'#7a5a48',canopy:{depth:1.2,color:'#6d5142'},units:[
    unit(6,'Fashion','FASHION','#1d1c1e','#ffffff'),unit(5,'Shop','','#3a3734','#ffffff'),unit(6,'Shop','','#8c3a2c','#ffffff',{awning:'#8c3a2c'}),unit(6,'Shop','','#3a3734','#ffffff')]}}}},
 {id:238961862,name:'Beige block with red-brown verticals and SAMMY',status:'verified',match:'estimated',m:523,off:19,
  note:'film 28 September 2024, 01:15 to 01:35: about six storeys, beige-grey render with red-brown vertical strips and window frames, white blank gable; free-standing glass kiosk shop SAMMY in front',
  floors:6,groundHeight:3.4,floorHeight:2.8,plinth:.2,
  wall:{material:'plaster_painted',color:'#bdb3a1',base:'#7f766a'},
  roof:{type:'flat',parapet:.5,material:'concrete',color:'#85827c'},
  sides:{street:{bays:8,window:{w:1.3,h:1.4,sill:.9,frame:'#7d6055',leaves:2,type:'casement'},pilasters:{every:2,width:.7,color:'#7d6055',fromFirst:true},
   balconies:[{bays:[2],floors:[1,2,3,4,5],depth:1.1,type:'solid',color:'#7d6055'},{bays:[5],floors:[1,2,3,4,5],depth:1.1,type:'solid',color:'#7d6055'}],
   ground:{type:'shops',height:3.4,color:'#8f8577',units:[
    unit(6,'Stall','','#d9a3ac','#ffffff',{awning:'#e2aeb8'}),unit(7,'SAMMY','SAMMY CO','#f4ebe1','#8c313c'),unit(6,'Shop','','#2b2a2a','#ffffff')]}}}},
 {id:238961861,name:'Beige block with the weeping birch',status:'verified',match:'estimated',m:542,off:21,
  note:'about six storeys like the previous block (film 01:02); shops SLATKI... and a red-white striped awning stall; weeping birch in a brick planter in front',
  floors:6,groundHeight:3.4,floorHeight:2.8,plinth:.2,
  wall:{material:'plaster_painted',color:'#bdb3a1',base:'#7f766a'},
  roof:{type:'flat',parapet:.5,material:'concrete',color:'#85827c'},
  sides:{street:{bays:8,window:{w:1.3,h:1.4,sill:.9,frame:'#7d6055',leaves:2,type:'casement'},pilasters:{every:2,width:.7,color:'#7d6055',fromFirst:true},
   balconies:[{bays:[1],floors:[1,2,3,4,5],depth:1.1,type:'solid',color:'#7d6055'},{bays:[6],floors:[1,2,3,4,5],depth:1.1,type:'solid',color:'#7d6055'}],
   ground:{type:'shops',height:3.4,color:'#8f8577',units:[
    unit(6,'Shop','SLATKI','#e9e1d1','#a3262c',{awning:'#c8392b'}),unit(6,'Shop','','#2b2a2a','#ffffff'),unit(5,'Shop','','#2b2a2a','#ffffff')]}}}},
 // East
 // East 523 to 546 m. Film of 28 September 2024, 01:10 to 01:35, and the measured corners of the centre team: a glass
 // building of two storeys (dark band with the word Baščaršija on its roof edge, SEMCO at the south end), the white
 // seven-storey block backs both shops. Shop depth is estimated to keep their floors separate. The row with the arches ends at 523 m.
 {id:238961851,name:'Dark glass front with APOTEKA and Bascarsija',status:'verified',match:'verified',
  footprint:fp([[523.5,-10.4],[536.5,-10.4],[536.5,-15.65],[523.5,-15.65]]),faces:[point(530,0).x,point(530,0).z],
  floors:2,groundHeight:3.6,floorHeight:3.2,plinth:.3,
  wall:{material:'smooth',color:'#3a4146',base:'#d9d7d0'},roof:{type:'flat',parapet:.4,material:'concrete',color:'#75767a'},
  sides:{street:{wall:{material:'smooth',color:'#343b40'},window:{type:'ribbon',span:true,unit:1.6,h:2.5,sill:.3,frame:'#15181a'},
   ground:{type:'shops',height:3.6,color:'#24282b',units:[unit(3.4,'dilVin','dilVin','#1c1b1d','#d8414e',{signHeight:.8}),unit(6.4,'APOTEKA','APOTEKA','#e9ecee','#2358b4',{signHeight:.9}),unit(3.2,'Baščaršija','Baščaršija','#17181a','#e9e7e0',{signHeight:.8,glazing:'door',door:'centre'})]}}}},
 {name:'SEMCO corner below the white block',status:'verified',match:'verified',
  footprint:fp([[536.5,-10.4],[545.3,-9.9],[545.3,-15.65],[536.5,-15.65]]),faces:[point(541,0).x,point(541,0).z],
  floors:2,groundHeight:3.6,floorHeight:3.2,plinth:.3,
  wall:{material:'smooth',color:'#e4e2dc',base:'#a7a196'},roof:{type:'flat',parapet:.35,material:'concrete',color:'#8f8e89'},
  sides:{street:{window:{type:'ribbon',span:true,unit:1.9,h:2.2,sill:.5,frame:'#eceae4'},
   ground:{type:'shops',height:3.6,color:'#d8d3c7',units:[unit(9.4,'SEMCO','Boutique SEMCO','#eceae5','#16171a',{signHeight:.95,awning:'#2a2a2c'})]}},
   right:{bays:2,window:{type:'ribbon',span:true,unit:1.9,h:2.2,sill:.5,frame:'#eceae4'}}}},
 {name:'White seven-storey block above the glass front',status:'verified',match:'verified',
  footprint:fp([[524.3,-15.7],[545.2,-15.7],[545.2,-30.9],[524.3,-30.9]]),faces:[point(535,0).x,point(535,0).z],
  floors:7,groundHeight:3.6,floorHeight:2.95,plinth:.3,
  wall:{material:'plaster_painted',color:'#dcd6c8',base:'#a7a196'},roof:{type:'flat',parapet:.7,material:'concrete',color:'#8f8e89'},
  sides:{street:{bays:7,window:{w:1.7,h:1.6,sill:.75,frame:'#f1efe9',leaves:2,type:'casement',shutter:'roller'},ac:[[1,3],[4,2],[3,5]],
    balconies:[{bays:[2,5],floors:[2,3,4,5,6],depth:1,type:'solid',color:'#e6e1d5'}]},right:{bays:3},left:{bays:3},back:{bays:7}}},
 {name:'Low rear wing behind SEMCO',status:'estimated',footprint:fp([[524,-33],[535,-31.5],[548,-31.5],[548,-36],[538,-45],[525,-46]]),
  floors:2,groundHeight:3.3,floorHeight:3,wall:{material:'plaster_painted',color:'#c9c4b8',base:'#8f8b83'},roof:{type:'flat',parapet:.4,color:'#85837e'}},
 // free-standing shops on the west promenade
 {name:'SAMMY glass shop',status:'verified',note:'film 01:35: glass box with a printed fascia and mannequins',footprint:fp([[525,6.6],[533,6.6],[533,9.8],[525,9.8]]),faces:[point(529,0).x,point(529,0).z],
  floors:1,groundHeight:2.9,plinth:.08,wall:{material:'smooth',color:'#2a2a2c'},roof:{type:'flat',parapet:.45,color:'#3a3a3c'},
  sides:{street:{ground:{type:'shops',height:2.9,color:'#2a2a2c',units:[unit(8,'SAMMY','SAMMY','#efe7dc','#8c313c',{signHeight:.8,frame:'#1d1d1f'})]}},left:{window:{w:2.2,h:2,sill:.3,type:'fixed',frame:'#1d1d1f'},bays:1},right:{window:{w:2.2,h:2,sill:.3,type:'fixed',frame:'#1d1d1f'},bays:1}}},
 {type:'canopy',name:'Black portal of boutique SAMMY',status:'verified',footprint:fp([[510.4,6.6],[516,6.6],[516,10.6],[510.4,10.6]]),height:2.9,roof:{pitch:1,color:'#1d1d1f'},postColor:'#1a1a1c',postSpacing:2.8},
 {name:'Snack pavilion with the orange sign',status:'verified',note:'film 02:20: grey steel and glass, orange script sign with a doner line in blue light; the first word is read as Saray (estimated)',
  footprint:fp([[461,8.4],[470,8.4],[470,13.4],[461,13.4]]),faces:[point(465,0).x,point(465,0).z],floors:1,groundHeight:3,plinth:.1,
  wall:{material:'metal_painted',color:'#6f6b61'},roof:{type:'mono',pitch:5,material:'roof_metal_seam',color:'#5d5a52',overhang:.3},
  sides:{street:{ground:{type:'shops',height:3,color:'#6f6b61',units:[unit(9,'Saray doner','Saray döner','#5d5a52','#ef6a3c',{signHeight:.9,frame:'#57544c'})]}}}},
 // kiosk row on the east kerb, north to south (film 02:15 to 02:55)
 ...[['Bosfer',434,4.4,'newsstand','#d9d6cd','#1b3f86','#3b3f45'],['COFFEELAND',440.5,3.4,'container','#7c4a3c','#f2e3c9','#24523a','#6a3a2a'],[null,445.8,4.2,'shutter','#a5a7a3','#8d908e','#868987'],
  [null,451.2,4,'shutter','#b4aeb0','#8d908e','#2f5145'],['iNovine',457.2,5,'newsstand','#8f9290','#1c3357','#1c3357'],['The ISTANBUL shop',463,3.8,'container','#d6d7d4','#d6d9da','#d9dadb','#6f8ea3']]
  .map(([sign,m,w,variant,color,signColor,roofColor,textColor='#ffffff'])=>({type:'kiosk',variant,name:'Kiosk '+(sign||'with grey shutters at '+m+' m'),status:'verified',faces:[point(m,0).x,point(m,0).z],
   footprint:fp([[m-w/2,-7.4],[m+w/2,-7.4],[m+w/2,-9.8],[m-w/2,-9.8]]),color,accent:'#c9cbc8',roofColor,height:2.55,wear:.55,...(sign?{sign,signColor,textColor}:{})})),
 {type:'kiosk',variant:'container',name:'Grey container by the pavilion',status:'verified',faces:[point(474,0).x,point(474,0).z],footprint:fp([[472.4,8.6],[475.8,8.6],[475.8,11],[472.4,11]]),color:'#8f9693',accent:'#b8bbb8',roofColor:'#767b79',wear:.6},
 {type:'kiosk',variant:'container',name:'Grey glazed booth',status:'verified',faces:[point(425,0).x,point(425,0).z],footprint:fp([[423.4,8],[426.6,8],[426.6,10],[423.4,10]]),color:'#8b8f8e',accent:'#c9cbc8',roofColor:'#6f7372',wear:.6}
]

// Explicit footprints for what the map lacks: none left. The corner at 617 to 626 m (ENY KIDS in Street View 2025) is
// house 238961858, which walk-start.js draws.
export const extraFootprints=[]

// paver aprons [from, to, inner offset, outer offset]: east kerb to the kiosks, fence and arcade; west promenade
// polygons (m, offset) swept with clear(): leftovers of other modules that are not real
export const clears=[[408,472,-4.4,-12],[472.6,511.6,-4.4,-20.6],[408,460,4.4,12]]
// Drawn since 24 December 2026 by alije-ground.js as raised paving with a kerb (see `walks` in alije-roads.js).
export const aprons=[]

// ---- trees: kind plane | birch | willow | spruce, h in metres ----
const row=(from,to,step,off,h)=>{const o=[];for(let m=from;m<=to;m+=step)o.push({kind:'plane',m:Math.round(m),off,h:h+((Math.round(m)*7)%5)*.4,status:'estimated'});return o}
export const trees=[
 // east kerb, in front of the park fence (thick trunks cut into the paver)
 ...[428,441,452,464].map((m,i)=>({kind:'plane',m,off:-5.6,h:11+i%2,status:'verified'})),
 {kind:'plane',m:566,off:-6,h:10,status:'verified'},
 // west promenade planes in front of the car park (408 to 456)
 ...[428,442].map((m,i)=>({kind:'plane',m,off:6.4,h:13+i,status:'verified'})),
 // pocket plaza in front of the APOTEKA block
 ...[463,471,484,491].map((m,i)=>({kind:'plane',m,off:6.6+(i%2)*.8,h:11.5+i%2,status:'verified'})),
 {kind:'willow',m:546.5,off:8.2,h:10,status:'verified'},
 {kind:'plane',m:508,off:6.4,h:11,status:'estimated'},
 // park behind the east fence
 {kind:'willow',m:468,off:-14,h:9,status:'verified'},
 ...[[412,-17,13],[420,-19,12],[433,-18,14],[446,-20,15],[456,-18,13],[462,-22,12]].map(([m,off,h])=>({kind:'spruce',m,off,h,status:'estimated'}))
]

// hedges (1 m modules): clipped box hedge at the gate and planters of the plaza
export const hedges=[
 {from:459,to:466,off:-12.6,h:1.2,status:'verified'},
 {from:478,to:487,off:9.2,h:.8,status:'estimated'}
]

// fences: green iron railing with stone pillars (east park 408 to 468, west promenade 410 to 456)
export const fences=[
 {from:415,to:466,off:-11.2,height:1.5,pillarEvery:3,color:'#2f6b3a',pillar:'#c79c45',status:'verified'},
 {from:471,to:474,off:-11.2,height:1.5,pillarEvery:3,color:'#2f6b3a',pillar:'#c79c45',status:'verified'},
 {from:410,to:450,off:11.6,height:1.25,pillarEvery:3,color:'#24382d',pillar:'#d8cfb4',status:'verified'}
]

// kiosks: built by the generator since 24 December 2026 (see buildings above)
export const kiosks=[]

// the long arcade east side (OSM 238961850), custom geometry in alije-3.js
export const arcade={from:473,to:509,off:-9.4,depth:5.2,bay:3.1,height:3.7,parapet:1.0,
 colour:'#d9a83e',parapets:['#c99a45','#c99a45','#cf9c97','#d9cfb6','#c99a45','#c99a45','#d9cfb6','#cf9c97','#c99a45','#c99a45','#3f6b52','#c99a45'],shut:[2,6,9],post:'#e2dccd',mid:'#e2dcd0',
 signs:[{m:503,text:'HAME',bg:'#245238',fg:'#efe6d8',w:2.8},{m:489,text:'',bg:'#2f55a8',fg:'#ffffff',w:2.6}],status:'verified'}

// standing signs and furniture
export const props=[
   {kind:'bench',m:430,off:10.5,yellow:true,status:'verified'},
 {kind:'bench',m:446,off:10.5,yellow:true,status:'verified'},
 {kind:'bin',m:440,off:-5.2,status:'estimated'},{kind:'bin',m:480,off:5.6,status:'estimated'},{kind:'bin',m:526,off:-5.2,status:'estimated'},
 {kind:'parasols',m:567,off:7,n:3,status:'verified'}
]

// ---- for the roads workstream ----
export const ground=[
 {from:408,to:473,side:'E',sidewalk:{width:5.5,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none'},kerb:'yellow_grey',status:'verified'},
 {from:473,to:630,side:'E',sidewalk:{width:6,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none'},kerb:'yellow_grey',status:'verified'},
 {from:408,to:630,side:'W',sidewalk:{width:5.5,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none'},kerb:'yellow_grey',status:'verified'}
]
export const crossings=[{metres:410,type:'zebra'},{metres:468,type:'zebra'},{metres:630,type:'zebra'}]
export const lamps=[]
for(let m=432;m<=620;m+=25)lamps.push({metres:m,side:'E',type:'banner'})
