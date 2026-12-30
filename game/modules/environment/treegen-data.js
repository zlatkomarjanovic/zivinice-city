// Which grown species stands for which tree of the town, and what the variants differ in.
// H, R, r0, atlas tile and bark come from blender/tree_species.py: gardens, avenues and
// corrections were placed with those sizes. Every variant is a plant of its own age: other
// seed, other number of limbs, other crown base. near, far: triangles of the two levels.
const lime={species:'Small-leaved Lime',spray:.62,hang:.18},plane={species:'Oriental Plane',spray:.74,hang:.14},maple={species:'Norway Maple',spray:.62},birch={species:'Silver Birch',spray:.50,hang:.55}
const oak={species:'English Oak',spray:.66},beech={species:'European Beech',spray:.62},poplar={species:'White Poplar',spray:.55,hang:-.4},willow={species:'Weeping Willow',spray:.95,habit:'weep',aspect:.46,droop:.4,step:.62,twigs:.18}
const walnut={species:'Black Walnut',spray:.74,hang:.18},plum={species:'Wild Plum',spray:.42},red={species:'Cherry Plum',spray:.42},apple={species:'Apple Tree',spray:.44}
const spruce={species:'Norway Spruce',spray:1.08,aspect:.86,habit:'whorl',clothe:.16,twigs:.05,step:.27,wooden:.2},pine={species:'Austrian Pine',spray:.86,fold:1.6,clothe:.55,twigs:.12,step:.42},thuja={species:'Northern White Cedar',spray:.38,habit:'fan',start:.02,dense:true,fold:.7,droop:.5,r0:.055}
export const growth={
 linden_a:{...lime,seed:11},linden_b:{...lime,seed:23,near:9500,far:1900,branches:17},linden_c:{...lime,seed:38,branches:21,lift:.62},
 maple_a:{...maple,seed:5},maple_b:{...maple,seed:19,near:9500,far:1900},maple_c:{...maple,seed:41},
 birch_a:{...birch,seed:3},birch_b:{...birch,seed:29,near:9000,far:1800,branches:22},birch_c:{...birch,seed:47},
 oak_a:{...oak,seed:7,near:16000,far:2900},oak_b:{...oak,seed:31},oak_c:{...oak,seed:53,near:16000,far:2900},
 beech_a:{...beech,seed:13,near:15000,far:2700},beech_b:{...beech,seed:43},
 poplar_a:{...poplar,seed:9},poplar_b:{...poplar,seed:33,near:11000,far:2100},
 willow_a:{...willow,seed:17},willow_b:{...willow,seed:39,near:11000,far:2100},
 walnut_a:{...walnut,seed:21},walnut_b:{...walnut,seed:45,near:10000,far:2000},
 plum_a:{...plum,seed:25,near:9000,far:1700},plum_b:{...plum,seed:49,near:7500,far:1500},redplum_a:{...red,seed:27,near:8500,far:1700},
 apple_a:{...apple,seed:15,near:9500,far:1800},apple_b:{...apple,seed:35,near:7500,far:1500},
 plane_a:{...plane,seed:1,near:15000,far:2700},plane_b:{...plane,seed:51,near:14000},plane_c:{...plane,seed:61,near:15000,far:2700},parkplane_a:{...plane,seed:71,near:17000,far:3000},
 spruce_a:{...spruce,seed:2,near:15000,far:2700},spruce_b:{...spruce,seed:32},spruce_c:{...spruce,seed:62,near:15500,far:2800},
 pine_a:{...pine,seed:4},pine_b:{...pine,seed:34,near:10500,far:2000},
 thuja_a:{...thuja,seed:6,near:6500,far:1300},thuja_b:{...thuja,seed:36,near:4500,far:900,spray:.26,r0:.034},cypress_a:{...thuja,species:'Italian Cypress',seed:8,near:8000,far:1500,spray:.50,r0:.085},
 juniper_a:{species:'Creeping Juniper',spray:.36,seed:10,near:4500,far:900,fold:1.2,r0:.03,low:.30,twigs:.05,clothe:.2}
}
