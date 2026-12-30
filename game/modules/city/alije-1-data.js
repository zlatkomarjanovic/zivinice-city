// Ulica Alije Izetbegovica, stretch 1 (0 to 247 m: 25. novembar to Oslobodjenja): surveyed facts from
// Google Street View of Aug/Sep 2025 (notes: ../Reference/Alije Izetbegovica/survey-1.md). Owned by alije1.
// Positions are metres along the street and offset (positive = west side, negative = east side),
// see alije-data.js. Every entry says `status`: 'verified' (clearly seen) or 'estimated'.
// The id of a building is its OSM id in D.blocks (match by position, `match` says how sure).
// Gradska uprava (east side, 125 to 186 m, ids 198669886 and 198669873) belongs to civic and is not here.

export const buildings=[
 // ---------------- west side (offset positive), walking south ----------------
 {id:944704766,name:'House with red flower balcony',status:'verified',match:'verified',m:16,off:15,
  floors:2,groundHeight:2.9,floorHeight:2.8,
  wall:{material:'plaster_painted',color:'#cfc9bb',base:'#9a9588'},
  roof:{type:'hip',pitch:20,material:'roof_tile_aged',color:'#5b4030',overhang:0.9,gutter:true},
  sides:{street:{window:{w:1.4,h:1.4,sill:0.9,frame:'#f2f2f2',leaves:2},
   balconies:[{bays:[0,1,2],floors:[1],depth:1.3,type:'rail',color:'#8a8c8e',flowers:true}],
   ground:{type:'flats',height:2.9,color:'#cfc9bb'}}},
  note:'two-storey house on the NW corner, hipped roof with deep brown eave, first-floor balcony with red and pink flower boxes along the full front, hedge 1.2 m on the pavement edge'},
 {id:238952409,name:'Loggia house',status:'verified',match:'verified',m:38,off:12,
  floors:2,groundHeight:2.9,floorHeight:2.8,
  wall:{material:'plaster_painted',color:'#c9c4b0',base:'#8c9484'},
  roof:{type:'hip',pitch:18,material:'roof_tile_aged',color:'#5b4030',overhang:1.0,gutter:true},
  sides:{street:{window:{w:1.2,h:1.4,sill:0.9,frame:'#f2f2f2',leaves:2},
   balconies:[{bays:[1,2],floors:[0,1],depth:1.6,type:'loggia',color:'#6e7175'}]}},
  note:'recessed loggias with grey steel rails on both floors, grey-green plinth, hedge 1.2 m in front'},
 {id:238952408,name:'Intesa Sanpaolo Banka',status:'verified',match:'verified',m:72,off:14,
  floors:2,groundHeight:3.3,floorHeight:3.2,
  wall:{material:'plaster_painted',color:'#9a9894',base:'#4a4a4c'},
  roof:{type:'flat',parapet:0.4,material:'concrete',color:'#8a8a8a'},
  sides:{street:{bays:5,window:{w:1.9,h:1.4,sill:0.9,frame:'#f2f2f2',leaves:3},
   balconies:[{bays:[1],floors:[1],depth:1.6,type:'solid',color:'#c05a4a'}],
   ground:{type:'shops',height:3.3,color:'#4a4a4c',units:[
    {width:5.5,name:'Notar',sign:'NOTAR',signColor:'#ffffff',textColor:'#1a3c7a',signHeight:0.5,glazing:'full',frame:'#333333'},
    {width:3.5,name:'ATM',glazing:'door',frame:'#333333'},
    {width:7.5,name:'Intesa Sanpaolo Banka',sign:'INTESA SANPAOLO BANKA',signColor:'#ffffff',textColor:'#1b4b3b',signHeight:0.8,glazing:'full',frame:'#333333'}]}}},
  note:'stands flush on the west pavement; salmon first-floor loggia, orange ATM beside the door'},
 {id:238952407,name:'Four-storey grey-brown block',status:'verified',match:'verified',m:111,off:13,
  floors:4,groundHeight:3.0,floorHeight:2.8,
  wall:{material:'plaster_painted',color:'#a89a85',base:'#7d7467'},
  roof:{type:'flat',parapet:0.3,material:'concrete',color:'#7a7a7a'},
  sides:{street:{bays:18,window:{w:1.3,h:1.4,sill:1.0,frame:'#f2f2f2',leaves:2,shutter:'roller'},
   balconies:[{bays:[3],floors:[1,2,3],depth:1.2,type:'rail',color:'#2b2b2b'},{bays:[10],floors:[1,2,3],depth:1.2,type:'rail',color:'#2b2b2b'},{bays:[14],floors:[2,3],depth:1.2,type:'glass',color:'#9fb4c4'}],
   ground:{type:'flats',height:3.0,color:'#7d7467'},
   entrance:{bay:5,type:'stairwell',canopy:false,steps:1}}},
  note:'one long block directly behind a row of perpendicular parking bays; ground floor flats; stairwell entrances every 18 m'},
 {id:238956302,name:'Marsala Tita corner and shops',status:'estimated',match:'estimated',m:192,off:11,
  floors:3,groundHeight:3.4,floorHeight:2.8,
  wall:{material:'plaster_painted',color:'#a08f78',base:'#3c3a39'},
  roof:{type:'hip',pitch:15,material:'roof_tile_aged',color:'#6a4a3a',overhang:0.7,gutter:true},
  sides:{street:{bays:10,window:{w:1.3,h:1.4,sill:0.9,frame:'#f2f2f2',leaves:2,shutter:'roller'},
   balconies:[{bays:[2],floors:[1,2],depth:1.3,type:'rail',color:'#3a3633'},{bays:[7],floors:[1,2],depth:1.3,type:'rail',color:'#3a3633'}],
   ground:{type:'shops',height:3.4,color:'#2d2d2f',canopy:{depth:1.0,color:'#7a4a22'},units:[
    {width:4.5,name:'Zlatarna Nika',sign:'ZLATARNA NIKA',signColor:'#151515',textColor:'#d4af37',signHeight:0.7,glazing:'full',frame:'#222222',door:'left'},
    {width:5.5,name:'Number 1',sign:'NUMBER 1',signColor:'#2b2b2b',textColor:'#ffffff',signHeight:0.8,glazing:'full',frame:'#222222',awning:'#b8601e',door:'right'},
    {width:4,name:'Frizerski salon',sign:'FRIZERSKI SALON',signColor:'#f2f0e8',textColor:'#444444',signHeight:0.5,glazing:'window',frame:'#222222'},
    {width:6,name:'Bordo',sign:'bordo',signColor:'#2b1a14',textColor:'#c8102e',signHeight:0.8,glazing:'full',frame:'#3a2a20',door:'centre'},
    {width:3,name:'Advokat',sign:'ADVOKAT',signColor:'#2b2b2b',textColor:'#ffffff',signHeight:0.4,glazing:'door',frame:'#222222',door:'centre'},
    {width:5,name:'Fashion',sign:'FASHION',signColor:'#222222',textColor:'#ffffff',signHeight:0.6,glazing:'full',frame:'#222222'}]}}},
  extras:[{type:'bayband',floor:1,u0:12.4,u1:16.2,h:2.1,depth:.9,module:1.25},{type:'bayband',floor:2,u0:12.4,u1:16.2,h:2.1,depth:.9,module:1.25}],
  note:'three storeys with blue glazed bays in the film of 28 September 2024 (05:55); order of the shop units is estimated; ASA Banka does not exist here'},
 {id:238647713,name:'Apoteka building',status:'verified',match:'estimated',m:229,off:14,
  floors:2,groundHeight:3.0,floorHeight:2.8,
  wall:{material:'plaster_painted',color:'#9d907d',base:'#6f6a62'},
  roof:{type:'hip',pitch:24,material:'roof_tile_red',color:'#a5553a',chimneys:2,overhang:1.0,gutter:true},
  sides:{street:{window:{w:1.3,h:1.4,sill:0.9,frame:'#f2f2f2',leaves:2},
   ground:{type:'shops',height:3.0,color:'#6b5a46',steps:6,units:[{width:6,name:'Adonis',sign:'ADONIS',sub:'APOTEKA',signColor:'#1f7a55',textColor:'#ffffff',signHeight:0.9,glazing:'full',frame:'#333333',door:'centre'}]}}},
  note:'raised plinth with a six-step stair and steel handrails along the pavement'},
 // ---------------- east side (offset negative) ----------------
 {id:944704830,name:'Shopping building with gallery',status:'estimated',match:'estimated',m:222,off:-24,
  floors:2,groundHeight:3.6,floorHeight:3.2,
  wall:{material:'plaster_painted',color:'#d9b8a0',base:'#555555',band:{color:'#c0504a',height:0.6,at:'top'}},
  roof:{type:'flat',parapet:0.3,material:'concrete',color:'#8a8a8a'},
  sides:{street:{window:{w:2.2,h:1.5,sill:0.8,type:'ribbon',frame:'#3a3a3a'},
   ground:{type:'shops',height:3.6,color:'#3a3a3a',canopy:{depth:2.0,color:'#c0504a'},units:[
    {width:8,name:'Bingo',sign:'BINGO',signColor:'#e8b020',textColor:'#c8102e',signHeight:0.9,glazing:'full',frame:'#333333'},
    {width:6,name:'Plus',sign:'plus',signColor:'#c0504a',textColor:'#ffffff',signHeight:0.6,glazing:'full',frame:'#333333'},
    {width:6,glazing:'full',frame:'#333333'}]}}},
  note:'L-shaped, red steel columns forming an arcade with a covered stair to the glazed first-floor gallery, red fascia band'}
]

// trees: kind is the kit tree name without prefix; 'plane' uses tree_plane_a when the nature workstream delivers it,
// else a linden stands in. h = height in metres.
// Side streets are taken from the map: a surveyed row that crosses one leaves its mouth free.
export const trees=[
 // east side: plane tree row on the paver strip (about 8 to 9 m apart)
 {kind:'plane',m:12,off:-7.5,h:15,status:'verified'},{kind:'plane',m:21,off:-7.5,h:16,status:'verified'},
 {kind:'plane',m:30,off:-7.6,h:15,status:'verified'},{kind:'plane',m:36,off:-7.5,h:16,status:'verified'},
 {kind:'plane',m:48,off:-7.6,h:15,status:'estimated'},{kind:'plane',m:58,off:-7.5,h:16,status:'verified'},
 {kind:'plane',m:67,off:-7.5,h:15,status:'verified'},{kind:'plane',m:76,off:-7.6,h:15,status:'verified'},
 {kind:'plane',m:85,off:-7.5,h:15,status:'verified'},{kind:'plane',m:94,off:-7.6,h:14,status:'verified'},
 {kind:'plane',m:107,off:-7.5,h:15,status:'verified'},{kind:'plane',m:110.5,off:-10.5,h:14,status:'estimated'},
 // east side: second row and park trees behind the paver strip
 {kind:'plane',m:25,off:-16,h:14,status:'estimated'},{kind:'plane',m:55,off:-17,h:14,status:'estimated'},
 {kind:'plane',m:90,off:-18,h:13,status:'estimated'},{kind:'spruce_a',m:44.6,off:-14,h:13,status:'verified',note:'dark conifer behind the planes at stop 2'},
 // The fitted gallery covers the old offsets. The terminal tree is
 // left of the Monte lightbox across Oslobođenja in Walk01 at 05:14.
 {kind:'plane',m:196,off:-8.5,pit:{x:8.01,z:-292.44},h:7.1,status:'estimated'},
 {kind:'plane',m:238,off:-8,pit:{x:20.21,z:-254.92},h:6.35,status:'estimated'},
 // west side
 {kind:'spruce_a',m:44,off:15,h:13,status:'verified',note:'spruce in the front garden of the loggia house'},
 {kind:'spruce_b',m:55,off:16,h:14,status:'verified',note:'spruce on the hedge island north of the bank'},
 {kind:'maple_a',m:53.5,off:12,h:8,status:'estimated',note:'robinia-like tree on the hedge island, maple stands in'},
 {kind:'spruce_a',m:154,off:14,h:12,status:'verified',note:'spruce on the Marsala Tita garden island'},
 {kind:'plane',m:157,off:9,h:13,status:'verified',note:'tall deciduous tree at the Marsala Tita corner'},
 // The map draws the west block 5.6 to 6.3 m from the axis, so the plaza of the survey
 // is 2 m deep here. Its two planes stand at the free ends of the front, 174 and 210 m.
 {kind:'plane',m:172,off:7.5,h:13,status:'verified',note:'in the paved plaza in front of the west shops'},
 {kind:'plane',m:211.8,off:7.5,h:13,status:'verified'},{kind:'plane',m:218,off:7.5,h:13,status:'verified'},
 {kind:'plane',m:8,off:11,h:14,status:'verified',note:'big plane tree on the NW corner garden'}
]

// hedges: trimmed 1 m modules laid along the street
export const hedges=[
 // The house front stands at 7.8 to 8.4 and that of 238952409 at 4.1 to 4.3, on the pavement:
 // the hedge runs in front of the first house and stops where the second one leaves no room.
 {from:3,to:31,off:7.1,h:1.2,status:'verified',note:'hedge on the west pavement edge in front of the two houses'},
 {from:50,to:55,off:10.5,h:0.9,status:'verified',note:'hedge island north of the bank'},
 {from:142,to:158,off:10.5,h:0.9,status:'verified',note:'garden island on the north corner of Marsala Tita'}
]

export const fences=[]

// props placed with kit assets or built in code (kind:'box')
export const props=[
 {asset:'prop_bus_shelter',m:96,off:-6.6,yaw:Math.PI,status:'verified',note:'glass-and-steel shelter, faces the street'},
 {asset:'prop_bus_shelter',m:109.8,off:-6.65,yaw:Math.PI,status:'verified',note:'second shelter north of the side street'},
 {asset:'prop_bin',m:60,off:-5.5,status:'estimated'},{asset:'prop_bin',m:185.3,off:-5.5,status:'estimated'},
 {asset:'prop_bench',m:70,off:-11,status:'verified',note:'bench on the lawn, seen at stop 3'},
 {asset:'prop_bench',m:28,off:-12,status:'verified'},{asset:'prop_bench',m:84,off:-11.5,status:'verified'},{asset:'prop_bench',m:100,off:-9.8,status:'estimated'},
 {asset:'prop_bin',m:93,off:-7.4,status:'estimated'},{asset:'prop_bin',m:106,off:-6,status:'estimated'},
 {asset:'prop_cabinet_small',m:34,off:-6.4,yaw:Math.PI,status:'verified',note:'grey cabinets beside the kiosk at 30 m'}
]

// kiosks and the town-name sign, built from boxes in alije-1.js (sizes in metres)
export const kiosks=[
 {m:31,off:-10.2,w:3.2,d:2.2,h:2.7,color:'#e9e7e2',trim:'#c9c6c0',graffiti:true,status:'verified',note:'white kiosk with graffiti at stop 1'},
 {m:103,off:-7.8,w:3.4,d:2.4,h:2.7,color:'#ececec',trim:'#c43a2f',status:'verified',note:'red-white kiosk behind the shelters at stop 4'},
 {m:120.6,off:-6.16,w:3.0,d:2.5,h:2.6,color:'#d8d8d4',trim:'#f0a020',status:'estimated',note:'footprint fitted to clear the side street by the council, ice cream and drinks kiosk with Coca-Cola fridge on the corner of the east side street'}
]
// asphalt car park behind the bus shelters (stop 4 east view): metres range and offsets
export const carPark={from:92,to:114,near:-14,far:-27,status:'estimated',note:'asphalt, white bay lines, cars parked nose-in'}
export const townSign={m:52.4,off:-10.4,len:8,h:0.85,status:'estimated',note:'white low wall with white letters and a red heart, east of the planes'}

// roads workstream: ground treatment along each side
export const ground=[
 {from:0,to:125,side:'E',sidewalk:{width:5,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none'},kerb:'yellow_grey_blocks'},
 {from:125,to:247,side:'E',sidewalk:{width:5.5,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none'},kerb:'yellow_grey_blocks'},
 {from:0,to:62,side:'W',sidewalk:{width:2.5,material:'asphalt_grey'},verge:{width:0,type:'hedge'},parking:{type:'none'},kerb:'concrete'},
 {from:62,to:142,side:'W',sidewalk:{width:1.2,material:'concrete'},verge:{width:0,type:'none'},parking:{type:'perpendicular',bays:22},kerb:'concrete'},
 {from:142,to:247,side:'W',sidewalk:{width:6,material:'paver_red_grey'},verge:{width:0,type:'none'},parking:{type:'none'},kerb:'concrete'}
]

export const crossings=[
 {metres:2,type:'zebra',note:'across Alije at the 25. novembar junction (south arm)'},
 {metres:48,type:'zebra',status:'estimated',note:'near the town sign, pedestrian crossing sign on the east pole'},
 {metres:120,type:'zebra',note:'across the east side street at the kiosk'},
 {metres:166,type:'zebra',note:'across Marsala Tita mouth'},
 {metres:186,type:'zebra',note:'across the east side street south of Gradska uprava'},
 {metres:238,type:'zebra',note:'junction with Oslobodjenja'}
]

export const lamps=[
 {metres:5,side:'E',type:'arc',note:'black double arc on the east pavement at the junction'},{metres:36,side:'E',type:'arc'},
 {metres:67,side:'E',type:'arc'},{metres:98,side:'E',type:'arc'},
 {metres:128,side:'E',type:'fan',note:'curved black pole with an openwork blue ornamental fan, only on the stretch past 125 m'},
 {metres:154,side:'W',type:'fan'},{metres:182,side:'E',type:'fan'},{metres:232,side:'E',type:'fan'}
]
