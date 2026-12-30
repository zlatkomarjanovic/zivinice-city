// Ulica Alije Izetbegovica, stretch 4 (630 to 840 m): surveyed facts as data.
// Source: ../Reference/Alije Izetbegovica/survey-4.md (Google Street View, Sep 2025, looked at only).
// Metres run from the northern end, offset > 0 is the west side (right when walking south), < 0 the east side.
// Every record is `verified` (clearly seen) or `estimated` (partly hidden or position judged by eye).
// Footprints are given as a rectangle {from, to, near, far}: metres along the street and the near and far
// offsets (kerb side first), turned into a world outline in alije-4.js. The map's own footprints are old
// and wrong here (apartment blocks are missing), so the outlines are explicit.
// Metres estimated by eye were trimmed on 23 Dec 2026 where a rectangle covered a side street of the map:
// east 627.5 to 634 and 751.5 to 758, west 628 to 632.5, 720 to 724 and 753 to 757.5. The survey names no other place for
// those mouths, and the lots between them are wide enough for the houses it lists.

const B=(name,rect,spec)=>({name,rect,...spec})

export const buildings=[
 // ---------------- east side (offset < 0) ----------------
 B('White modern house',{from:635,to:641.2,near:-10,far:-22},{status:'estimated',floors:3,wall:{material:'plaster_painted',color:'#f1efe9'},roof:{type:'flat',parapet:0.9,color:'#8a8a86'},
   sides:{street:{bays:2,balconies:[{bays:[0,1],floors:[1,2],type:'glass',depth:1.4,flowers:true}],ground:{type:'flats',height:3}}}}),
 B('Frizerski salon house',{from:641.2,to:651.4,near:-9,far:-20},{status:'verified',floors:2,groundHeight:3.2,wall:{material:'plaster_painted',color:'#d9c9a2'},
   roof:{type:'hip',pitch:28,material:'roof_tile_red',color:'#6b4630',overhang:0.6,chimneys:1},
   sides:{street:{ground:{type:'shops',height:3.2,units:[{width:6.3,name:'Frizerski salon',sign:'FRIZERSKI SALON',signColor:'#5a3b26',textColor:'#ffffff',glazing:'full'},{width:3.9,name:'kiosk',awning:'#1f5fa8',glazing:'full'}]}}}}),
 B('Yellow gabled house in the lot',{from:653,to:665,near:-14,far:-26},{status:'verified',floors:2,wall:{material:'plaster_painted',color:'#d3bd72'},
   roof:{type:'gable',pitch:32,material:'roof_tile_red',color:'#c2622e',ridge:'short'}}),
 B('Small orange-roofed house',{from:659,to:667,near:-8.5,far:-16},{status:'estimated',floors:1,wall:{material:'plaster_painted',color:'#d6b184'},roof:{type:'hip',pitch:30,material:'roof_tile_red',color:'#b9552b'}}),
 B('Shop Lima with wood-clad unit',{from:667,to:678,near:-9,far:-17},{status:'verified',floors:1,groundHeight:3.4,wall:{material:'plaster_painted',color:'#6e3b2f'},roof:{type:'flat',parapet:0.5},
   sides:{street:{ground:{type:'shops',height:3.4,units:[{width:5,name:'Lima',sign:'LIMA',signColor:'#c8102e',textColor:'#ffffff',glazing:'full'},{width:6,name:'pizzeria',awning:'#b22222',glazing:'full'}]}}}}),
 B('Cream house behind the hedge',{from:690,to:702,near:-11,far:-21},{status:'verified',floors:2,wall:{material:'plaster_painted',color:'#e6d6a0'},roof:{type:'hip',pitch:30,material:'roof_tile_red',color:'#c0602c',chimneys:1},sides:{street:{ac:[[1,1]]}}}),
 B('White house with stone pilasters',{from:702,to:714,near:-11,far:-22},{status:'verified',floors:3,groundHeight:3.1,wall:{material:'plaster_painted',color:'#f0ede4'},
   roof:{type:'hip',pitch:18,material:'roof_tile_aged',color:'#6a6d70',overhang:0.6},
   sides:{street:{balconies:[{bays:[0,1,2,3],floors:[1,2],type:'rail',depth:1.4,color:'#ffffff'}],pilasters:{every:3,color:'#a49a86',width:0.5},ground:{type:'shops',height:3.1,units:[{width:12,glazing:'full'}]}}}}),
 B('Pekara and fast food',{from:716,to:731,near:-9,far:-20},{status:'verified',floors:2,groundHeight:3.4,wall:{material:'plaster_painted',color:'#eadcb8'},
   roof:{type:'hip',pitch:26,material:'roof_tile_red',color:'#8a4a2c',chimneys:1},
   sides:{street:{ground:{type:'shops',height:3.4,units:[{width:14,name:'Fast food',sign:'PEKARA',signColor:'#c98b2f',textColor:'#ffffff',glazing:'full'}]}}}}),
 B('Grey three-storey house with two gables',{from:731,to:748,near:-9,far:-21},{status:'verified',floors:3,wall:{material:'plaster_painted',color:'#b8b2a8'},
   roof:{type:'gable',pitch:34,material:'roof_tile_red',color:'#a34e2a',ridge:'short'},
   sides:{street:{balconies:[{bays:[0,1,2],floors:[1,2],type:'solid',depth:1.5}],ground:{type:'shops',height:3.2,units:[{width:15,glazing:'full'}]}}}}),
 B('Light grey garage house',{from:759,to:765,near:-12,far:-22},{status:'estimated',floors:2,wall:{material:'plaster_painted',color:'#c9c5bb'},roof:{type:'hip',pitch:22,material:'roof_tile_red',color:'#7a4a34'},sides:{street:{ground:{type:'garage',height:3}}}}),
 B('Biljoteka house',{from:765,to:785,near:-9,far:-22},{status:'verified',floors:3,groundHeight:3.3,wall:{material:'plaster_painted',color:'#a68f88'},
   roof:{type:'gable',pitch:36,material:'roof_tile_red',color:'#5a3a2a',ridge:'long'},
   sides:{street:{balconies:[{bays:[3,4],floors:[1],type:'rail',depth:1.3,color:'#ffffff'}],ground:{type:'shops',height:3.3,units:[{width:20,name:'Biljoteka',sign:'BILJOTEKA',signColor:'#3fae2a',textColor:'#ffffff',glazing:'full'}]}}}}),
 B('Public building behind the trees',{from:808,to:842,near:-30,far:-42},{status:'estimated',floors:3,groundHeight:3.3,wall:{material:'plaster_painted',color:'#cfcdc6'},roof:{type:'flat',parapet:0.4}}),

 // ---------------- west side (offset > 0) ----------------
 // The unfinished frame seen from the street is ADEN itself (walk-end.js). A second one stood here across its entrance and the pavement.
 B('Mozzart kiosk',{from:665,to:669,near:5,far:7.1},{status:'verified',floors:1,groundHeight:3,wall:{material:'metal_painted',color:'#1c1c1c'},roof:{type:'flat',parapet:0.3},
   sides:{street:{bays:1,pilasters:{every:1,color:'#f2b705',width:0.9,fromFirst:false},ground:{type:'shops',height:3,units:[{width:4,name:'Mozzart',sign:'MOZZART',signColor:'#f2b705',textColor:'#111111',signHeight:0.7,glazing:'door',frame:'#f2b705',door:'centre'}]}}},note:'real kiosk: whole front yellow and black graphic panels, glazed door, full-width yellow sign band, round logo at the corner'}),
 B('Black and white modern building',{from:686,to:694,near:9,far:19},{status:'verified',floors:2,groundHeight:3.2,wall:{material:'plaster_painted',color:'#f2f2f0'},roof:{type:'flat',parapet:0.4},
   sides:{street:{balconies:[{bays:[0,1],floors:[1],type:'glass',depth:2,color:'#d8e4ea'}],window:{type:'ribbon',span:true,unit:1.4,h:1.3,sill:0.9,frame:'#1a1a1a'},ground:{type:'shops',height:3.2,units:[{width:7,awning:'#b22222',glazing:'full',frame:'#1a1a1a'}]}}}}),
 B('Salmon block',{from:706,to:719.4,near:7,far:22},{status:'verified',floors:5,groundHeight:3.3,wall:{material:'plaster_painted',color:'#b0928a'},roof:{type:'flat',parapet:0.5}}),
 B('Grey-green balcony block',{from:694,to:706,near:7,far:24},{status:'verified',floors:5,groundHeight:3.4,wall:{material:'plaster_painted',color:'#acaba5'},roof:{type:'flat',parapet:0.5},
   sides:{street:{balconies:[{bays:[1,2],floors:[1,2,3,4],type:'glass',depth:1.5,color:'#4a5560'}],ground:{type:'shops',height:3.4,units:[{width:7,glazing:'full',frame:'#1f5fa8'},{width:6,glazing:'full',frame:'#1f5fa8'}]}}}}),
 B('MYTECH glass block',{from:728,to:750,near:7,far:22},{status:'verified',floors:5,groundHeight:3.6,wall:{material:'plaster_painted',color:'#6a4a38'},roof:{type:'flat',parapet:0.5},
   sides:{street:{window:{w:3,h:2.2,sill:0.6,type:'fixed'},ground:{type:'shops',height:3.6,units:[{width:10,name:'MyTech',sign:'MYTECH',signColor:'#1a3f9a',textColor:'#ffffff',glazing:'full',frame:'#1f5fa8'},{width:9,name:'Media Sky',sign:'MEDIA SKY',signColor:'#1a3f9a',textColor:'#ffffff',glazing:'full',frame:'#1f5fa8'}]}}}}),
 B('Ochre balcony block',{from:758,to:784,near:7,far:22},{status:'verified',floors:5,groundHeight:3.3,wall:{material:'plaster_painted',color:'#c9a572'},roof:{type:'gable',pitch:14,material:'roof_tile_red',color:'#6b4630'},
   sides:{street:{balconies:[{bays:[1,2,4,5],floors:[1,2,3],type:'rail',depth:1.4,color:'#3a3530'}]}}}),
 B('Brick-red house with balcony',{from:796,to:806,near:14,far:24},{status:'verified',floors:2,wall:{material:'plaster_painted',color:'#b3948a'},roof:{type:'hip',pitch:28,material:'roof_tile_red',color:'#c0602c',chimneys:1},sides:{street:{balconies:[{bays:[1],floors:[1],type:'rail',flowers:true}]}}}),
 B('Cream arcade block',{from:812,to:846,near:7,far:24},{status:'verified',floors:5,groundHeight:3.6,wall:{material:'plaster_painted',color:'#e3cfa6'},roof:{type:'flat',parapet:0.6},
   sides:{street:{balconies:[{bays:[1,2,4,5,7,8],floors:[2,3,4],type:'glass',depth:1.6,color:'#5a6068'}],ground:{type:'shops',height:3.6,units:[{width:9,glazing:'full',frame:'#6a3a2a'},{width:9,glazing:'full',frame:'#6a3a2a'},{width:9,name:'djecije bicikle',glazing:'full',frame:'#6a3a2a'}],canopy:{depth:1.2,color:'#6a3a2a'}}}}})
]

// OSM outlines (D.blocks ids) matched by position with locate(); see survey-4.md.
// A spec with an id uses the surveyed outline (explicit rect only as fallback). Specs without an id have no
// OSM outline: new or missing buildings, kiosks. Outline 944846945 (698.7 to 714.6 m) runs under both the
// grey-green and the salmon block, so it belongs to neither: building them clears it.
const OSM={
 'Yellow gabled house in the lot':944846930,
 'Small orange-roofed house':944846931,
 'Shop Lima with wood-clad unit':944846929,
 'Cream house behind the hedge':944846928,
 'White house with stone pilasters':944846925,
 'Pekara and fast food':944846933,
 'Grey three-storey house with two gables':944846932,
 'Biljoteka house':238959132,
 'Public building behind the trees':238690823,
 'Ochre balcony block':966829702,
 'Cream arcade block':966829703
}
for(const b of buildings){if(OSM[b.name])b.id=OSM[b.name]}
// leftover base fragments that do not exist in reality (cleared, nothing built)
export const remove=[]
// W explicit buildings stand behind a 2.2 m sidewalk plus a 1 m verge: face at offset 9
for(const b of buildings){if(!b.id&&b.rect.near>0&&b.rect.near<9&&b.name!=='Mozzart kiosk')b.rect={...b.rect,near:9,far:b.rect.far+2}}
// kind = suffix of the tree_ kit asset, h = height in metres
export const trees=[
 {kind:'maple_a',m:655,off:-7.5,h:7,status:'verified'},
 {kind:'maple_b',m:648.5,off:-24,h:9,status:'verified'},
 {kind:'linden_a',m:697,off:-23,h:10,status:'verified'},
 {kind:'spruce_a',m:701,off:-24,h:8,status:'verified'},
 {kind:'maple_c',m:762,off:-24.5,h:8,status:'verified'},
 {kind:'linden_b',m:797,off:-12,h:10,status:'verified'},
 {kind:'linden_a',m:812,off:-12,h:13,status:'verified'},
 {kind:'linden_c',m:819,off:-12.5,h:14,status:'verified'},
 {kind:'poplar_a',m:826,off:-13,h:14,status:'verified'},
 {kind:'linden_b',m:833,off:-12,h:13,status:'verified'},
 {kind:'linden_c',m:839,off:-12,h:12,status:'estimated'},
 {kind:'spruce_b',m:772,off:8.5,h:10,status:'verified'},
 {kind:'maple_a',m:778,off:8,h:9,status:'verified'},
 {kind:'spruce_a',m:784,off:8.5,h:11,status:'verified'},
 {kind:'linden_a',m:791,off:8,h:9,status:'verified'},
 {kind:'spruce_c',m:798,off:8.5,h:10,status:'verified'},
 {kind:'maple_b',m:804,off:8,h:9,status:'verified'}
]

// hedges: continuous trimmed hedges, h = height (m), width 0.8 m
export const hedges=[
 {from:690,to:702,off:-8.8,h:1.8,status:'verified'},
 {from:760,to:790,off:9.2,h:1.0,status:'verified'},
 {from:795,to:806,off:8.2,h:2.5,status:'verified'},
 {from:808,to:818,off:12,h:1.6,status:'verified'}
]

// fences: type = fence_ kit asset, h = height
export const fences=[
 {type:'fence_chainlink',from:842,to:870,off:-9.5,h:1.8,status:'verified'},
 {type:'fence_chainlink',from:645,to:651,off:-22.5,h:1.3,status:'verified'},
 {type:'fence_blockwall',from:795,to:808,off:-9.5,h:0.5,status:'estimated'}
]

// props: asset = kit name, placed beside the street
export const props=[]

// for the roads workstream
export const ground=[
 {from:630,to:840,side:'W',sidewalk:{width:2.2,material:'paver_grey'},verge:{width:0.8,type:'grass'},parking:{type:'parallel',bays:'W kerb 640-690 and 720-780; forecourt parking 812-846 perpendicular, no kerb'},kerb:'concrete'},
 // The survey saw yellow bays from 645 to 765 m. The side street at 751.5 to 758 m splits the row: four bays
 // are left out so that nobody parks in its mouth, all others keep their place.
 {from:630,to:754,side:'E',sidewalk:{width:2.5,material:'paver_grey'},verge:{width:0.5,type:'none'},parking:{type:'perpendicular',bays:'angled/perpendicular bays 645-750 painted yellow'},kerb:'concrete'},
 {from:754,to:840,side:'E',sidewalk:{width:2.5,material:'paver_grey'},verge:{width:0.5,type:'none'},parking:{type:'perpendicular',bays:'angled/perpendicular bays 760-765 painted yellow'},kerb:'concrete'}
]
export const crossings=[{metres:724,type:'zebra'}]
export const lamps=[
 {metres:622,side:'E',type:'arc'},{metres:715,side:'E',type:'pole'},{metres:760,side:'E',type:'pole'},{metres:800,side:'E',type:'pole'}
]

// Hard surfaces between the road edge and the facades (surveyed: no lawn on this stretch, no raised kerb on the
// east at stop 27; asphalt and concrete aprons run to the shopfronts, cobble forecourt in front of the cream
// block, cars parked nose-in or diagonally on them). Polygons are strips: metres from..to, offset inner..outer.
// The strip stays out of the tree strips (E 812 to 842, W 768 to 806), which really are grass.
// For the roads workstream: draw these as the surface and drop the sidewalk/kerb/lawn there.
export const aprons=[
 {from:634.2,to:690,side:'E',inner:-3.6,outer:-14,surface:'asphalt',parking:'nose-in and diagonal in front of shops',status:'verified'},
 {from:690,to:751.3,side:'E',inner:-3.6,outer:-12,surface:'asphalt',parking:'perpendicular yellow bays',status:'verified'},
 {from:758.3,to:765,side:'E',inner:-3.6,outer:-12,surface:'asphalt',status:'verified'},
 {from:765,to:812,side:'E',inner:-3.6,outer:-13,surface:'concrete',status:'estimated'},
 // Only the kerb strip is paved here. The fenced lawn is in walk-end.js.
 {from:632.8,to:647.4,side:'W',inner:3.6,outer:4.5,surface:'concrete',status:'estimated'},
 {from:647.4,to:694,side:'W',inner:3.6,outer:6.5,surface:'concrete',status:'estimated',note:'ADEN forecourt beyond is walk-end.js'},
 {from:694,to:719.7,side:'W',inner:3.6,outer:11,surface:'concrete',parking:'parallel along the kerb',status:'verified'},
 {from:732,to:752.7,side:'W',inner:3.6,outer:9.2,surface:'concrete',status:'verified'},
 {from:758,to:768,side:'W',inner:3.6,outer:9.2,surface:'concrete',status:'verified'},
 {from:806,to:812,side:'W',inner:3.6,outer:9.2,surface:'concrete',status:'estimated'},
 {from:812,to:846,side:'W',inner:3.6,outer:14,surface:'cobble',parking:'perpendicular, no kerb',status:'verified'}
]

// strips (metres from, to, offset inner, outer) swept with clear(): the green railing the base city draws on the west sidewalk
export const clearStrips=[[694,768,5.2,8.4]]

// Outlines modelled elsewhere (walk-end.js: ADEN with its Parkhaus/2024 exteriors, MELI, parked cars): never built,
// cleared or covered from this stretch. The blue glass tower, the black and white 2-storey building, the Mozzart
// kiosk's backdrop and the pink lean-to stand inside ADEN's outline 238961863 (648 to 686 m, west).
export const kept=[238961863,944846941,944706688,238982415,238982417,944714996]
