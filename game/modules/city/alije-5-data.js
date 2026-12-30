// Ulica Alije Izetbegovica, stretch 5 (840 to 1042 m): surveyed facts, from Google Street View of
// September 2025 (notes: ../Reference/Alije Izetbegovica/survey-5.md). Owned by alije5.
// Positions are metres along the street and offset (positive = west side, negative = east side),
// see alije-data.js. Every entry says `status`: 'verified' (clearly seen) or 'estimated'.
// The id of a building is its OSM id in D.blocks; the match between a surveyed building and a
// footprint is by position, so `match:'estimated'` marks the ones that were not certain.

export const buildings=[
 // ---------------- west side (offset positive), walking south ----------------
 {id:966829704,name:'Terracotta house with shops',status:'estimated',match:'estimated',m:867,off:24,
  floors:3,groundHeight:3.2,floorHeight:2.7,
  wall:{material:'plaster_painted',color:'#b39b8b',base:'#8f8a80'},
  roof:{type:'hip',pitch:30,material:'roof_tile_red',color:'#b5562f',overhang:0.6,gutter:true},
  sides:{street:{bays:4,window:{w:1.2,h:1.4,sill:0.9,frame:'#f2f2f2',leaves:2},
   balconies:[{bays:[1],floors:[1,2],depth:1.2,type:'rail',color:'#6b4a33',flowers:false}],
   ground:{type:'shops',height:3.2,units:[{width:3,glazing:'full'},{width:3,glazing:'full'},{width:3,glazing:'window'}]}}}},
 {id:966829705,name:'LEPTIR house and shop',status:'verified',match:'estimated',m:883,off:20,
  floors:3,groundHeight:3.2,floorHeight:2.7,
  wall:{material:'plaster_painted',color:'#e3d5b4',base:'#8f8a80'},
  roof:{type:'hip',pitch:28,material:'roof_metal_seam',color:'#4a4d52',overhang:0.6,gutter:true},
  sides:{street:{bays:4,window:{w:1.2,h:1.4,sill:0.9,frame:'#f2f2f2',leaves:2},
   balconies:[{bays:[1,2],floors:[1,2],depth:1.3,type:'rail',color:'#5d6166'}],
   ground:{type:'shops',height:3.0,units:[{width:3.2,name:'LEPTIR',sign:'LEPTIR',signColor:'#ffffff',textColor:'#c8102e',signHeight:0.7,glazing:'full'},{width:3,glazing:'window'}]}}},
  extras:[{type:'stairs',note:'garage ramp with steel railing on the north side, semi-basement garage'}]},
 {id:966829706,name:'Red house with materials yard',status:'verified',match:'estimated',m:909,off:17,
  floors:3,groundHeight:3.0,floorHeight:2.6,
  wall:{material:'plaster_painted',color:'#98625a',base:'#8f8a80'},
  roof:{type:'hip',pitch:32,material:'roof_tile_red',color:'#a8452c',overhang:0.6,gutter:true},
  sides:{street:{balconies:[{bays:[1],floors:[1],depth:1.4,type:'rail',color:'#4a2d1e'}]}},
  note:'timber and building material shop under three pent lean-tos in front, brick gate pillars, dark green corrugated fence 2 m'},
 {id:966829780,name:'House with boulder plinth',status:'verified',match:'estimated',m:938,off:17,
  floors:3,groundHeight:3.0,floorHeight:2.6,
  wall:{material:'plaster_painted',color:'#b9a58a',base:'#7d746a'},
  roof:{type:'mono',pitch:12,material:'roof_metal_seam',color:'#6a6d70',overhang:0.5},
  sides:{street:{bays:3,balconies:[{bays:[1],floors:[1],depth:1.2,type:'rail',color:'#6a6d70'}],
   ground:{type:'garage',height:2.6,color:'#cfc6b4'}}},
  note:'plinth faced with piled river boulders about 0.8 m'},
 {id:966829778,name:'Cream hip roof house',status:'estimated',match:'estimated',m:952,off:37,
  floors:2,groundHeight:2.9,floorHeight:2.6,
  wall:{material:'plaster_painted',color:'#eee7d6'},
  roof:{type:'hip',pitch:32,material:'roof_tile_red',color:'#a8452c',overhang:0.5,chimneys:2},
  sides:{street:{balconies:[{bays:[1],floors:[1],depth:1.2,type:'rail',color:'#f2f2f2'}]}}},
 {id:966829777,name:'House with orange roof behind the plot',status:'estimated',match:'estimated',m:971,off:25,
  floors:2,wall:{material:'plaster_painted',color:'#d9c9a6'},
  roof:{type:'hip',pitch:32,material:'roof_tile_red',color:'#c0642e',overhang:0.5}},
 {id:966829776,name:'Salmon pink gabled house',status:'verified',match:'estimated',m:992,off:18,
  floors:3,groundHeight:3.0,floorHeight:2.6,
  wall:{material:'plaster_painted',color:'#c4aba1',base:'#8f8a80'},
  roof:{type:'gable',pitch:35,material:'roof_tile_red',color:'#4f5b43',overhang:0.6,chimneys:1,ridge:'short'},
  sides:{street:{balconies:[{bays:[1],floors:[1],depth:1.2,type:'rail',color:'#f2f2f2'}],
   ground:{type:'shops',height:3.0,units:[{width:4,glazing:'full',sign:'',signColor:'#2c6fb0'}]}}}},
 {id:966829775,name:'Garage row',status:'verified',match:'estimated',m:1008,off:20,
  floors:1,groundHeight:3.0,wall:{material:'plaster_painted',color:'#c69a8a'},
  roof:{type:'mono',pitch:8,material:'roof_tile_red',color:'#a8452c',overhang:0.4},
  sides:{street:{ground:{type:'garage',height:2.6,color:'#f2f2f2'}}},note:'three white sectional doors'},
 {id:966829774,name:'Turquoise bar kiosk',status:'verified',match:'estimated',m:1015,off:10,
  floors:2,groundHeight:2.9,floorHeight:2.4,
  wall:{material:'plaster_painted',color:'#8fb0ac'},
  roof:{type:'hip',pitch:42,material:'roof_tile_red',color:'#3f6b45',overhang:0.5,dormers:2},
  note:'multi gable dark green roof, small arched door, round boxwood shrubs in front'},
 {id:1004678030,name:'Three storey corner building',status:'verified',match:'estimated',m:1027,off:30,
  floors:3,groundHeight:3.2,floorHeight:2.7,
  wall:{material:'plaster_painted',color:'#e6d9bd',base:'#8f8a80'},
  roof:{type:'hip',pitch:25,material:'roof_tile_red',color:'#7a4a2c',overhang:0.6,gutter:true},
  sides:{street:{balconies:[{bays:[1,2],floors:[1,2],depth:1.3,type:'rail',color:'#5d6166'}],
   ground:{type:'shops',height:3.2,units:[{width:4,glazing:'full',sign:'',signColor:'#2c6fb0'},{width:3,glazing:'window'}]}}}},
 // ---------------- east side (offset negative) ----------------
 {id:966829757,name:'grafika MEGA art',status:'verified',match:'estimated',m:894,off:-25,
  floors:2,groundHeight:3.2,floorHeight:2.8,
  wall:{material:'brick_red',color:'#a8705a',base:'#8f8a80'},
  roof:{type:'hip',pitch:22,material:'roof_tile_red',color:'#b5562f',overhang:0.8,gutter:true},
  sides:{street:{bays:6,balconies:[{bays:[0,1,2,3,4,5],floors:[1],depth:1.2,type:'rail',color:'#2d2d30'}],
   ground:{type:'shops',height:3.2,units:[{width:3,name:'grafika MEGA art',sign:'grafika MEGA art',signColor:'#ffffff',textColor:'#c8102e',signHeight:0.7,glazing:'full'},{width:3,glazing:'window'}]}}}},
 {id:966829786,name:'Beige brick house with two balconies',status:'verified',match:'estimated',m:937,off:-18,
  floors:3,groundHeight:3.0,floorHeight:2.6,
  wall:{material:'plaster_painted',color:'#d2b79a',base:'#9a5b3f'},
  roof:{type:'gable',pitch:30,material:'roof_metal_seam',color:'#4a4d52',overhang:0.7,ridge:'short'},
  sides:{street:{balconies:[{bays:[1,2],floors:[1,2],depth:1.4,type:'solid',color:'#9a9a98'}]}}},
 {id:966829785,name:'Low white house',status:'estimated',match:'estimated',m:949,off:-18,
  floors:2,groundHeight:2.8,floorHeight:2.4,wall:{material:'plaster_painted',color:'#f0ece0'},
  roof:{type:'mono',pitch:6,material:'roof_metal_seam',color:'#7a7d80',overhang:0.4}},
 {id:966829808,name:'Beige house with carport',status:'verified',match:'estimated',m:973,off:-17,
  floors:3,groundHeight:2.8,floorHeight:2.6,
  wall:{material:'plaster_painted',color:'#d6c7a6'},
  roof:{type:'gable',pitch:32,material:'roof_metal_seam',color:'#4f5256',overhang:0.7,ridge:'short'},
  sides:{street:{balconies:[{bays:[1],floors:[1],depth:1.5,type:'solid',color:'#9a9a98'}]}}},
 {id:966829809,name:'Pink house with pillared terrace',status:'verified',match:'estimated',m:991,off:-15,
  floors:2,groundHeight:2.9,floorHeight:2.6,
  wall:{material:'plaster_painted',color:'#e2c3a6'},
  roof:{type:'hip',pitch:20,material:'roof_tile_red',color:'#b5562f',overhang:0.7}},
 {id:966829810,name:'Old timber and plaster house',status:'verified',match:'estimated',m:1014,off:-13,
  floors:2,groundHeight:2.8,floorHeight:2.5,
  wall:{material:'plaster_weathered',color:'#c9bc9e',base:'#8f8a80'},
  roof:{type:'mono',pitch:10,material:'roof_metal_seam',color:'#3d3b38',overhang:0.6},
  sides:{street:{balconies:[{bays:[0,1],floors:[1],depth:1.2,type:'rail',color:'#4a3626'}]}},
  note:'dark timber upper floor, ivy and vine on the facade'},
 // the new apartment block has no usable footprint on the map (the map has small pieces here)
 {footprint:'apartment',name:'New apartment block at Rudarska',status:'verified',m:1032,off:-21,
  floors:6,groundHeight:3.2,floorHeight:2.9,
  wall:{material:'plaster_painted',color:'#f1f1ee',base:'#6d6d6d'},
  roof:{type:'flat',parapet:0.5},
  sides:{street:{bays:7,window:{w:1.1,h:1.4,sill:0.9,frame:'#4a4d52',leaves:1},
   balconies:[{bays:[0,1],floors:[1,2,3,4],depth:1.4,type:'rail',color:'#3c4046'}],
   pilasters:{every:3,color:'#5b5f64',width:0.5},
   ground:{type:'garage',height:3.2,color:'#cfcfcc'}}},
  extras:[{type:'stairs',note:'outside concrete stair at the northern end'}]},
 // school hall (low flat hall with ribbon windows and graffiti), east side; no OSM outline of its own
 {footprint:'hall',name:'School hall',status:'estimated',m:866,off:-26,floors:1,groundHeight:4.5,
  wall:{material:'smooth',color:'#cfc9bb',base:'#9a9a96'},roof:{type:'flat',parapet:0.3,flatColor:'#6b6e70'},
  sides:{street:{window:{type:'ribbon',span:true,unit:1.3,h:1.5,sill:1.6,frame:'#f2f2f2'},ground:{type:'flats',height:4.5}}}},
 // lean-tos of the materials shop in front of the red house (no OSM outline: footprints by eye, offset 8 to 12)
 {footprint:'leanto1',name:'Lean-to A',status:'estimated',m:899,off:10,floors:1,groundHeight:3.0,frame:true,frameColor:'#7a5a3a',
  wall:{material:'wood_planks',color:'#7a5a3a'},roof:{type:'mono',pitch:18,material:'roof_tile_red',color:'#a8452c',overhang:0.3},
  sides:{street:{ground:{type:'shops',height:2.8,units:[{width:5,glazing:'window'}]}}}},
 {footprint:'leanto2',name:'Lean-to B',status:'estimated',m:906,off:10,floors:1,groundHeight:3.0,frame:true,frameColor:'#7a5a3a',
  wall:{material:'wood_planks',color:'#7a5a3a'},roof:{type:'mono',pitch:18,material:'roof_tile_red',color:'#a8452c',overhang:0.3},
  sides:{street:{ground:{type:'shops',height:2.8,units:[{width:5,glazing:'window'}]}}}},
 {footprint:'leanto3',name:'Lean-to C',status:'estimated',m:913,off:10,floors:1,groundHeight:3.0,frame:true,frameColor:'#7a5a3a',
  wall:{material:'wood_planks',color:'#7a5a3a'},roof:{type:'mono',pitch:18,material:'roof_tile_red',color:'#a8452c',overhang:0.3},
  sides:{street:{ground:{type:'shops',height:2.8,units:[{width:5,glazing:'window'}]}}}},
]
// Footprint of the apartment block, world metres are derived in alije-5.js from metres/offset.
// far 9.8: the red house (966829706) starts at 9.9. Deeper lean-tos stood inside its front rooms.
export const leantos={hall:[852,880],hallNear:-22,hallFar:-31,leanto1:[896,902],leanto2:[903,909],leanto3:[910,916],near:7.5,far:9.8}
export const apartment={from:1021.6,to:1044,near:-14,far:-28}

// Trees: kind from the kit (tree_<kind>_<a|b|c>), height in metres, tag as above.
export const trees=[
 {kind:'linden_a',m:846,off:-24,h:14,status:'verified',note:'big tree in the bus yard'},
 {kind:'spruce_a',m:880,off:-9,h:14,status:'verified',note:'at the school fence'},
 {kind:'spruce_b',m:866,off:-11,h:12,status:'estimated'},
 {kind:'linden_b',m:896,off:-10,h:15,status:'verified',note:'behind the creek railing'},
 {kind:'linden_c',m:908,off:-10,h:14,status:'estimated'},
 {kind:'poplar_a',m:917.7,off:11.5,h:14,status:'verified',note:'lane mouth, west'},
 {kind:'spruce_a',m:931,off:14,h:13,status:'verified',note:'across the lane'},
 {kind:'spruce_b',m:943,off:-11,h:14,status:'verified'},
 {kind:'walnut_a',m:951,off:-12,h:11,status:'estimated'},
 {kind:'linden_a',m:958,off:-11,h:13,status:'estimated'},
 {kind:'pine_a',m:965,off:-15,h:12,status:'estimated'},
 {kind:'spruce_a',m:944,off:10,h:12,status:'verified',note:'corner of the west lot'},
 {kind:'plum_a',m:961,off:11,h:5,status:'verified',note:'fruit trees on the empty plot'},
 {kind:'apple_a',m:966,off:12,h:5,status:'verified'},
 {kind:'pine_b',m:1000,off:-14,h:12,status:'estimated'},
 {kind:'poplar_b',m:1004.5,off:-11,h:15,status:'verified',note:'at the old house'},
 {kind:'linden_b',m:1026,off:-12,h:13,status:'estimated'},
 {kind:'spruce_c',m:1038,off:10,h:14,status:'verified',note:'west corner at Rudarska'},
 {kind:'spruce_a',m:1024,off:12,h:12,status:'estimated'},
]

// Hedges and shrubs (plant_hedge_1m is 1 m long): from/to in metres along the street.
export const hedges=[
 {from:978,to:984,off:-8.4,h:1.8,status:'verified',note:'shrub hedge at the carport house'},
 {from:994.5,to:1000,off:9.5,h:2.0,status:'verified',note:'thick green hedge north of the garage row'},
 {from:1005,to:1010,off:8.2,h:0.9,status:'verified',note:'boxwood and flower beds at the bar kiosk'},
 {from:930,to:936,off:6.0,h:1.2,status:'estimated',note:'shrub in front of the boulder plinth house'},
]

// Fences: type is a kit fence asset, off is the line of the fence, height as seen.
export const fences=[
 {from:850,to:882,off:-11,type:'fence_chainlink',color:'#8e9599',h:1.6,status:'verified',note:'bus yard and school: steel mesh and panel fence'},
 {from:882,to:900,off:-9.2,type:'fence_metal',color:'#a3a9ad',h:1.1,status:'verified',note:'galvanised railing along the creek channel (880 to 935 m)'},
 {from:900,to:921,off:-8.2,type:'fence_metal',color:'#a3a9ad',h:1.0,status:'verified',note:'stops at the mouth of 16. muslimanske brigade, 922.5 to 927 m'},
 {from:927.5,to:934,off:-8.2,type:'fence_metal',color:'#a3a9ad',h:1.0,status:'verified'},
 {from:936,to:976,off:-8.6,type:'fence_chainlink',color:'#2f5a3a',h:1.2,status:'verified',note:'dark green mesh on a low concrete footing'},
 {from:984,to:1011,off:-8.0,type:'fence_blockwall',color:'#c9c9c4',h:1.2,status:'verified',note:'white posts every 2.5 m with grey panels'},
 {from:938,to:962,off:7.2,type:'fence_chainlink',color:'#2f5a3a',h:1.0,status:'verified',note:'green wire mesh on the west side'},
 {from:966,to:988,off:7.4,type:'fence_blockwall',color:'#a9654a',h:1.2,status:'verified',note:'plain brick wall 1.2 m on the empty plot'},
 {from:894,to:918,off:6.8,type:'fence_metal',color:'#2f5a3a',h:2.0,status:'estimated',note:'dark green corrugated sheet fence of the materials yard'},
 {from:1038.5,to:1042,off:8.1,type:'fence_chainlink',color:'#9aa0a4',h:1.1,status:'estimated',note:'wire fence and lawn of the balcony house'},
]

// Props: kit asset, position, yaw offset relative to the street direction (radians).
export const props=[
 {asset:'prop_pole_concrete',m:940,off:5.4,status:'verified',note:'utility pole at the west verge, wooden in the survey, the town has one kind now'},
 {asset:'prop_pole_concrete',m:970,off:5.4,status:'verified'},
 {asset:'prop_cabinet',m:920.3,off:-8.85,yaw:Math.PI/2,status:'estimated',note:'graffiti painted substation box at the corner of 16. muslimanske brigade'},
 {asset:'prop_sign_priority',m:1036,off:-4.4,status:'verified',note:'junction post with blue sign and warning triangle'},
 {asset:'prop_bin',m:904,off:-5,status:'estimated'},
 {asset:'prop_bin',m:1022,off:4.8,status:'estimated'},
]

// For the roads workstream. `ground` per side: the real kerb zone as seen.
export const ground=[
 {from:840,to:880,side:'E',sidewalk:{width:1.8,material:'paver_grey'},verge:{width:0.4,type:'none'},parking:{type:'parallel',bays:0},kerb:'low',status:'verified',note:'buses park on the apron'},
 {from:840,to:924,side:'W',sidewalk:{width:0,material:'gravel'},verge:{width:12,type:'gravel apron'},parking:{type:'perpendicular',bays:12},kerb:'low strip',status:'verified',note:'wide gravel and asphalt apron where cars park at right angles in front of the shops'},
 {from:880,to:935,side:'E',sidewalk:{width:1.8,material:'paver_grey'},verge:{width:0.3,type:'creek channel with railing'},parking:{type:'none',bays:0},kerb:'low',status:'verified'},
 {from:924,to:942,side:'E',sidewalk:{width:2.5,material:'paver_grey'},verge:{width:1,type:'grass'},parking:{type:'none',bays:0},kerb:'standard',status:'verified'},
 {from:942,to:1042,side:'E',sidewalk:{width:1.5,material:'paver_grey'},verge:{width:1.5,type:'grass'},parking:{type:'none',bays:0},kerb:'standard',status:'verified'},
 {from:924,to:1042,side:'W',sidewalk:{width:2.2,material:'paver_grey'},verge:{width:0.8,type:'grass'},parking:{type:'parallel',bays:6},kerb:'standard',status:'verified',note:'forecourts pave over the sidewalk at 975 to 1030 m'},
]
export const crossings=[
 {metres:1042,type:'zebra',status:'verified',note:'zebra across the west leg of Rudarska'},
]
export const lamps=[
 {metres:1040,side:'island',type:'pole',status:'verified',note:'tall pole with two banners on the junction island'},
 {metres:900,side:'E',type:'pole',status:'estimated'},
 {metres:945,side:'E',type:'pole',status:'estimated',note:'wooden pole with cross arm at 16. muslimanske brigade'},
]

// Ground between the road edge and the facade or fence line, as seen (offset from the centreline, metres).
// Anything not listed here is NOT lawn. `grass` marks where lawn really is.
export const surfaces=[
 {side:'W',from:840,to:924,off:[3.5,18],surface:'gravel and worn asphalt apron, cars parked at right angles',grass:false,status:'verified'},
 {side:'W',from:897,to:918,off:[3.5,12],surface:'gravel yard of the materials shop, pallets and stacked bricks',grass:false,status:'verified'},
 {side:'W',from:924,to:940,off:[3.5,9],surface:'gravel lane mouth, 3 m paved edge',grass:false,status:'verified'},
 {side:'W',from:940,to:975,off:[3.5,8],surface:'grey paver sidewalk 2 m then grass strip and wire fence; empty plot is rough grass with fruit trees',grass:true,status:'verified'},
 {side:'W',from:975,to:1030,off:[3.5,14],surface:'grey concrete paver forecourts run from the kerb to the house and garage doors (no sidewalk edge)',grass:false,status:'verified'},
 {side:'W',from:1030,to:1042,off:[3.5,9],surface:'paved sidewalk 2 m, lawn behind the wire fence',grass:true,status:'verified'},
 {side:'E',from:840,to:880,off:[-3.5,-11],surface:'asphalt apron where buses park, paver sidewalk against the fence',grass:false,status:'verified'},
 {side:'E',from:880,to:918,off:[-3.5,-9],surface:'paver sidewalk 1.8 m then creek channel with railing',grass:false,status:'verified'},
 {side:'E',from:893,to:905,off:[-9,-25],surface:'paved forecourt of grafika MEGA art, parking',grass:false,status:'verified'},
 {side:'E',from:924,to:1030,off:[-3.5,-9],surface:'paver sidewalk 1.5 m, grass verge 1.5 m, green fence; yards behind are lawn',grass:true,status:'verified'},
 {side:'E',from:1018,to:1044,off:[-3.5,-14],surface:'asphalt forecourt in front of the apartment block (parked cars), concrete stair at its north end',grass:false,status:'verified'},
]
