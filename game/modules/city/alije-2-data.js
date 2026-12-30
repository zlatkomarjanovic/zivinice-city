// Ulica Alije Izetbegovica, stretch 2: 247 to 408 m (Oslobodjenja to Mese Selimovica).
// Surveyed in Google Street View (Sept 2025), notes in
// ../Reference/Alije Izetbegovica/survey-2.md. Metres run from the northern end,
// offset > 0 is the west side (right when walking south), offset < 0 the east side.
// Every entry carries status: 'verified' (clearly seen) or 'estimated' (judged by eye).
import {point} from './alije-data.js'
export const stretch=[247,408]
// [metres, offset] pairs to world [x,z] outlines (used for footprints the map has wrong).
const fp=list=>list.map(([m,o])=>{const p=point(m,o);return [+p.x.toFixed(2),+p.z.toFixed(2)]})
const shop=(width,name,sign,signColor,textColor,extra={})=>({width,name,sign,signColor,textColor,glazing:'full',frame:'#2d2d2d',...extra})

// ---- buildings (format of street-building.js) --------------------------------
// The street-facing facade is called 'street'. OSM ids come from D.blocks.
// Hand-built from the owner's walk video and kept (never replaced): south.js draws OSM 238953781, the
// five-storey brick block with the SPARKASSE arcade at 258 to 300 m east. Differences from Street View are in survey-2.md.
export const kept=[{id:238953781,module:'south.js',name:'Five-storey brick block with SPARKASSE arcade'}]
export const buildings=[
 // West side, north to south
 {id:238953634,name:'Pink house with BOUTIQUE M&M',status:'estimated',
  note:'Free-standing, set back about 14 m behind a paver forecourt. OSM outline runs 34 m deep, the real house is about 12 m deep.',
  footprint:fp([[268,14],[284,14],[284,27],[268,27]]),
  floors:2,groundHeight:3.3,floorHeight:2.9,plinth:.3,
  wall:{material:'plaster_painted',color:'#d9a698',base:'#9a8d82'},
  roof:{type:'hip',pitch:28,material:'roof_tile_red',color:'#8a3a2c',overhang:.5,chimneys:1,gutter:true},
  extras:[{type:'awning',color:'#2b2b2b',note:'dark curved awning over the M&M shop front'}],
  sides:{street:{
   bays:4,window:{w:1.2,h:1.3,sill:.9,frame:'#f2efe9',leaves:2,type:'casement'},
   storeys:{1:{window:{w:1.3,h:1.4,sill:.9,frame:'#f2efe9',leaves:3,type:'ribbon'},bays:3}},
   ground:{type:'shops',height:3.3,color:'#cdbba8',
    units:[shop(5.5,'BOUTIQUE M&M','BOUTIQUE M&M','#1f1f1f','#e8e2d6',{awning:'#2b2b2b',signHeight:.7}),
           shop(4.5,'','','#1f1f1f','#ffffff',{awning:'#2b2b2b'}),
           shop(4,'Door','','#000000','#ffffff',{glazing:'door',door:'centre'})],
    canopy:{depth:1.6,color:'#2b2b2b'}},ac:[[1,1],[3,1]],downpipes:[0,4]}}},
 {id:944704842,name:'Zdravljak tavern under the planes',status:'verified',
  note:'Film of 28 September 2024, 04:45: long low tavern, yellow columns, brown tiled hip roof with a deep eave, dark green awnings with white script along the whole front.',
  footprint:fp([[284,9.6],[300,9.6],[300,18],[284,18]]),floors:1,groundHeight:3,plinth:.12,
  wall:{material:'plaster_painted',color:'#d3b04c',base:'#5a4636'},roof:{type:'hip',pitch:24,material:'roof_tile_aged',color:'#4d382b',overhang:1.1},
  sides:{street:{pilasters:{every:1,color:'#d8b552',width:.36},ground:{type:'shops',height:3,color:'#3a2c22',units:[
   shop(5.3,'Zdravljak','Zdravljak','#1c5640','#ffffff',{awning:'#1c5640',frame:'#3a2a20'}),shop(5.3,'Zdravljak terasa','','#1c5640','#ffffff',{awning:'#1c5640',frame:'#3a2a20'}),shop(5.3,'Zdravljak terasa','','#1c5640','#ffffff',{awning:'#1c5640',frame:'#3a2a20',door:'centre'})]}}}},
 {type:'kiosk',variant:'pagoda',name:'Bosna kiosk',status:'verified',note:'film 04:28, dark roof with light sign beside the ice cream stall',
  footprint:fp([[307,8.6],[311,8.6],[311,12.6],[307,12.6]]),color:'#4a3626',roofColor:'#2f5147',accent:'#e6ddc8',sign:'Bosna',signColor:'#2b2522',textColor:'#ffffff'},
 {type:'kiosk',variant:'newsstand',name:'Ice cream stall',status:'verified',footprint:fp([[313,8.4],[316.4,8.4],[316.4,10.8],[313,10.8]]),color:'#1d6fa5',accent:'#e6f0f5',awning:'#1d6fa5',sign:'SLADOLED',signColor:'#c4232c',textColor:'#ffffff'},
 {type:'kiosk',variant:'pagoda',name:'Pekara kiosk',status:'verified',note:'film 04:02: octagonal, green pyramid roof, dark brown frame, white sign Pekara',
  footprint:fp([[350.6,6.9],[355.2,6.9],[355.2,11.5],[350.6,11.5]]),color:'#4a3527',roofColor:'#3e5c50',accent:'#efe9dd',sign:'Pekara',signColor:'#f4f1ea',textColor:'#b8242c'},
 {type:'kiosk',variant:'pagoda',name:'Brown octagonal kiosk',status:'verified',note:'film 04:10, east kerb between the red pylon and the pizzeria',
  footprint:fp([[322.6,-7.6],[326.6,-7.6],[326.6,-11.6],[322.6,-11.6]]),color:'#4b3a2b',roofColor:'#6a6a52',accent:'#c9b98f'},
 {type:'kiosk',variant:'shutter',name:'Grey sheet kiosk at the side street',status:'verified',footprint:fp([[370,7.4],[374.6,7.4],[374.6,10],[370,10]]),color:'#9a9c9b',accent:'#c9cac7',roofColor:'#8b8e8f',wear:.6},
 {type:'kiosk',variant:'container',name:'Grey glazed kiosk',status:'verified',footprint:fp([[395,7.4],[398.4,7.4],[398.4,9.6],[395,9.6]]),color:'#6d7274',accent:'#b9bcba',roofColor:'#85898a',wear:.7},
 // White kiosk JASNA at 365 m: bezistan-front.js.
 {id:944704841,name:'Two six-storey slabs with a link (west, behind the car park)',status:'verified',
  note:'Grey/white plaster, brown end walls, stair cores. Set back about 28 m from the axis behind a paver car park with perpendicular bays.',
  floors:6,groundHeight:3.4,floorHeight:2.75,plinth:.25,
  wall:{material:'plaster_painted',color:'#b9b8b3',base:'#8d8b86',band:{color:'#9b9a95',height:.3,at:'floors'}},
  roof:{type:'flat',parapet:.45,color:'#77736c'},
  sides:{street:{bays:12,window:{w:1.5,h:1.4,sill:.85,frame:'#5d5a55',leaves:3,type:'casement'},
    balconies:[{bays:[1,4,7,10],floors:[1,2,3,4,5],depth:1.3,type:'solid',color:'#b5b4ae'}],
    ground:{type:'shops',height:3.4,color:'#8d877d',units:[shop(7,'Dezurna apoteka','DEŽURNA APOTEKA 0-24','#1d4f9c','#ffffff',{signHeight:.9}),shop(6,'','','#333333','#ffffff')]},
    entrance:{bay:3,type:'stairwell',canopy:true,steps:3},ac:[[0,2],[2,3],[4,1],[5,4],[7,2],[7,5]],downpipes:[0,6,12],pilasters:{every:3,color:'#8f8e89',width:.5}},
   left:{wall:{color:'#a9a8a3'}},right:{wall:{color:'#a9a8a3'}}}},
 {id:944704840,name:'ALFADIVIT one-storey shop on columns',status:'verified',
  footprint:fp([[337,7],[349,7],[349,20],[337,20]]),floors:1,groundHeight:3.4,
  wall:{material:'plaster_painted',color:'#e6e2d8'},roof:{type:'flat',parapet:.35,color:'#7a7a7a'},
  sides:{street:{ground:{type:'shops',height:3.4,color:'#e6e2d8',
    units:[shop(10.5,'ALFADIVIT','ALFADIVIT','#ffffff','#1d4f9c',{signHeight:1,awning:'#1d4f9c'})],
    canopy:{depth:2.2,color:'#e6e2d8'}}}},
  extras:[{type:'sign',text:'ALFADIVIT',color:'#1d4f9c',textColor:'#ffffff'}]},
 {id:-201231,name:'Yellow three-storey public building with green pilasters',status:'verified',
  note:'Warm yellow (#e6c35a) flat-roofed block 372 to 410 m, offset +17 to +30. Continuous ribbon windows per floor between full-height lime green (#7ab83a) vertical bands at corners and every third bay; one wider central bay framed in lime green with a green canopy over the entrance; AC units under first-floor windows, white plinth band. Fence: low wall with grey-white stone pillars 1.3 m every 3 m and dark railing panels, cars parked behind.',
  floors:3,groundHeight:3.3,floorHeight:3.2,plinth:.45,
  wall:{material:'plaster_painted',color:'#e6c35a',base:'#efece4',band:{color:'#efece4',height:.45,at:'ground'}},
  roof:{type:'flat',parapet:.45,color:'#8a8470'},
  sides:{street:{bays:12,window:{type:'ribbon',span:true,unit:1.3,h:1.25,sill:.95,frame:'#ffffff'},
    pilasters:{at:[0,4,5,7,8,12],width:.7,color:'#7ab83a'},
    ac:[[1,1],[3,1],[4,1],[7,1],[9,1],[10,1]],
    ground:{type:'flats',height:3.3,color:'#e6c35a'},
    entrance:{bay:6,type:'double',canopy:true,steps:3,color:'#7ab83a'}}}},
 // East side, north to south
 {id:944704843,name:'Coral three-storey house (SOBE, KNJIZARA, APOTEKA)',status:'estimated',
  corners:[{at:0,type:'round',size:2.5,segments:5}],
  floors:3,groundHeight:3.3,floorHeight:2.9,plinth:.2,
  wall:{material:'plaster_painted',color:'#c08a74'},roof:{type:'flat',parapet:.4,color:'#8a5a4a'},
  sides:{street:{bays:4,window:{w:1.3,h:1.3,sill:.9,frame:'#f4f4f4',leaves:2,type:'casement'},
    balconies:[{bays:[0,1],floors:[1,2],depth:1.4,type:'rail',color:'#f4f4f4'}],
    ground:{type:'shops',height:3.3,color:'#d9c9a8',units:[shop(4,'Apoteka','APOTEKA IBN SINA','#f3f1ec','#c8202c'),shop(4.5,'Knjizara','KNJIŽARA','#1f55a8','#ffffff'),shop(3.5,'','','#444444','#ffffff')],canopy:{depth:1.2,color:'#b9b2a4'}}}}},
 // 944704844: the glazed restaurant pavilion with its pergola is built in bezistan-front.js.
 // East row 300 to 334 m. Film of 28 September 2024, 04:10 to 04:30: the mapped outline is the residential block itself,
 // cream render with dark red-brown end walls and verticals, a recessed dark top storey, cafes and the pizzeria under it.
 {id:238964227,name:'Cream and red-brown block with the pizzeria',status:'verified',
  floors:6,groundHeight:3.5,floorHeight:2.75,plinth:.2,
  wall:{material:'plaster_painted',color:'#cfc3ab',base:'#6d6459',band:{color:'#b3a78f',height:.22,at:'floors'}},
  roof:{type:'flat',parapet:.7,color:'#4c4844'},
  sides:{street:{bays:10,window:{w:1.5,h:1.4,sill:.85,frame:'#f0eee8',leaves:2,type:'casement',shutter:'roller'},
    pilasters:{at:[0,3,7,10],width:.9,color:'#7c5b52',fromFirst:true},
    balconies:[{bays:[1,5,8],floors:[1,2,3,4,5],depth:1.4,type:'loggia',color:'#86675d'}],
    ac:[[2,2],[4,3],[6,1],[9,4],[3,4]],
    ground:{type:'shops',height:3.5,color:'#4a3b32',units:[
     shop(8,'Cafe','','#2b2623','#ffffff',{glazing:'full',frame:'#e8e6e0'}),shop(7,'Cafe bar','','#2b2623','#ffffff'),
     shop(10,'Pizzeria','ĆEVABDŽINICA PIZZERIA','#2a1d18','#e9b93c',{signHeight:.95,awning:'#22406e',frame:'#efece6'}),shop(8,'Pizzeria Picasso','PIZZERIA PICASSO','#3a1f1a','#e2d5c0')],canopy:{depth:1.3,color:'#3b332d'}}},
   left:{wall:{color:'#7c5b52'}},right:{wall:{color:'#7c5b52'}},back:{bays:10}}},
 {type:'canopy',name:'Dark pizzeria terrace',status:'verified',footprint:fp([[326.5,-10.6],[336.6,-10.6],[336.6,-15.4],[326.5,-15.4]]),height:2.7,roof:{pitch:5,color:'#2e2926'},postColor:'#2b2522',postSpacing:2.5},
 {name:'White framed cafe extension',status:'verified',note:'film 04:28, open glass front with bar stools',
  footprint:fp([[301,-11],[309,-11],[309,-15],[301,-15]]),floors:1,groundHeight:3.1,plinth:.1,
  wall:{material:'smooth',color:'#dedcd6'},roof:{type:'flat',parapet:.35,color:'#8d8b86'},
  sides:{street:{ground:{type:'shops',height:3.1,color:'#dedcd6',units:[shop(8,'Cafe','','#dedcd6','#333333',{frame:'#d5d3cd',glazing:'full'})]}}}},
 {id:238964226,name:'Dark grey modern house behind the cafe',status:'verified',note:'film 03:42 and 03:55: anthracite panels, white balcony bands, flat roof',
  floors:3,groundHeight:3.1,floorHeight:2.9,
  wall:{material:'smooth',color:'#55585c',base:'#3e4043'},roof:{type:'flat',parapet:.5,color:'#4a4c4e'},
  sides:{street:{bays:3,window:{w:1.8,h:1.6,sill:.6,frame:'#e8e8e6',leaves:2,type:'fixed'},balconies:[{bays:[0,1,2],floors:[1,2],depth:1.4,type:'solid',color:'#dcdcd8'}],ground:{type:'flats',height:3.1}}}},
 // 238959776 post office: alije-posta.js. 238959778 Bezistan: alije-bezistan.js. Both are built from public-offices.js.
]

// ---- trees (planes, Platanus x acerifolia) --------------------------------------
// Regular rows seen on both kerbs; gaps at the side-street junctions and the east plaza.
const gaps=[[246,254],[354,369]]
const inGap=m=>gaps.some(([a,b])=>m>=a&&m<=b)
const row=(from,to,step,offset,jit)=>{const out=[];for(let m=from,i=0;m<=to;m+=step,i++){if(!inGap(m))out.push({metres:+(m+((i*7)%5-2)*jit).toFixed(1),offset,kind:'plane',height:10+((i*5)%4),ring:m<352,status:'verified'})}return out}
export const trees=[...row(256,404,11,-6.2,.8),...row(260,404,10.5,6.4,.8)]

// ---- props ------------------------------------------------------------------------
export const props=[
 {type:'column',metres:256.5,offset:-8.4,note:'cylinder advertising column at the corner',status:'verified'},
 {type:'sphere',metres:262,offset:-9,r:.3,status:'verified'},{type:'sphere',metres:268,offset:-9.5,r:.3,status:'verified'},
 {type:'sphere',metres:275,offset:-9.2,r:.3,status:'verified'},{type:'sphere',metres:281,offset:-9.6,r:.3,status:'verified'},
 {type:'bench',metres:380,offset:8,yaw:'west',status:'verified'},{type:'bench',metres:395,offset:8,yaw:'west',status:'verified'},
 {type:'bin',metres:384,offset:-6,status:'verified'},{type:'bin',metres:304,offset:6,status:'estimated'}
]

// ---- fences -------------------------------------------------------------------------
export const fences=[
 {from:373,to:407,offset:10.2,kind:'railing',height:1.2,color:'#26302b',pillars:{every:3,w:.4,h:1.3,color:'#d9d6cc'},status:'verified',note:'dark metal railing with white stone pillars in front of the yellow building'}
]

// ---- for roads ---------------------------------------------------------------------
export const ground=[
 {from:247,to:270,side:'E',sidewalk:{width:5,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none',bays:0},kerb:'concrete'},
 {from:270,to:300,side:'E',sidewalk:{width:11,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none',bays:0},kerb:'concrete'},
 {from:300,to:360,side:'E',sidewalk:{width:6,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none',bays:0},kerb:'concrete'},
 {from:360,to:408,side:'E',sidewalk:{width:6,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none',bays:0},kerb:'concrete'},
 {from:247,to:285,side:'W',sidewalk:{width:5.5,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none',bays:0},kerb:'concrete'},
 {from:285,to:345,side:'W',sidewalk:{width:6,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none',bays:0},kerb:'concrete',note:'the bays of the slabs lie behind the tavern and the kiosks, not at the kerb (film 04:28 to 04:45)'},
 {from:345,to:408,side:'W',sidewalk:{width:6,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none',bays:0},kerb:'concrete'}
]
export const crossings=[{metres:252,type:'zebra'},{metres:360,type:'zebra'},{metres:404,type:'zebra'}]
export const lamps=[
 {metres:262,side:'E',type:'arc'},{metres:290,side:'E',type:'arc'},{metres:318,side:'E',type:'arc'},
 {metres:346,side:'E',type:'arc'},{metres:374,side:'E',type:'arc'},{metres:398,side:'E',type:'arc'}
]

// What the generator or assets still cannot express (forwarded to the builder by the lead).
export const builderRequests=[
 {id:944704843,need:'round balcony corner (spec.corners round at vertex 0 is a guess), pale coral wall'},
 {id:944704844,need:'open steel-post canopy with translucent flat roof and no walls'},
 {id:238953634,need:'curved dark awning, glass bay band with white arched balustrade'},
 {asset:'shop_kiosk',need:'grey corrugated, octagonal pagoda roof, roller-shutter side variants'}
]

// Hard surfaces (type for roads' surface()): footway aprons from the kerb to the frontages, and the car parks.
// The pavements themselves are raised and belong to alije-ground.js (`walks` in alije-roads.js).
const ap=(from,to,inner,outer,surface)=>({from,to,inner,outer,surface})
export const aprons=[
 ap(256,284,9.4,14,'concrete'),ap(284,354,9.4,24,'asphalt'),ap(376,406,10.4,17,'concrete')
]
