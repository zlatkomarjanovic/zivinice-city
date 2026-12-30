// What the cars of the town are like to drive: mass, engine, gears, grip. The figures follow the
// published data of the usual versions and are rounded, the class of a model decides how it feels.
//
// power is only for reading. The pull comes from torque (Nm), the curve and the gears. v1 and vt:
// speed in km/h at the red line in first and in top gear. rear: share of the drive at the rear axle.
// grip: g on dry asphalt. roll and pitch: how far the body leans and dives, radians per m/s²; the
// springs and stabilisers of car-physics.js follow from them. sound: engine of engine-sound.js.
// What the driver feels besides that:
//   abs, esc   what the car was sold with. A Zastava locks its wheels, a Golf VII does not.
//   lsd        0 an open differential, .3 to .6 one that locks: both rear wheels pull in a slide
//   bias       front share of the stabilisers. More of it lets the front let go first.
//   tail       grip of the rear axle against the front one
//   wear       how much a loaded tyre loses against a light one (narrow old tyres more)
//   bump, rebound  dampers, share of critical. Tired dampers swing after a kerb.
//   kp, ap     slip ratio and slip angle (radians) at which the tyre holds best
const {min,max}=Math
const CURVE={
 // Share of the red line, share of the peak torque.
 na:[[0,.5],[.14,.68],[.4,.9],[.64,1],[.85,.95],[1,.82],[1.06,.5]],
 turbo:[[0,.34],[.14,.5],[.29,1],[.72,1],[.88,.88],[1,.72],[1.06,.4]],
 diesel:[[0,.4],[.18,.6],[.38,1],[.62,.98],[.85,.74],[1,.5],[1.06,.2]]
}
const base={abs:true,esc:true,lsd:0,bias:.6,tail:1.05,wear:.12,bump:.3,rebound:.58,kp:.1,ap:.14,idle:800,redline:6500,gears:5,v1:52,vt:220,rear:0,front:.61,grip:1.02,cda:.66,roll:.0088,pitch:.0062,shift:.26,curve:'na',tc:.75,lag:0,sound:'i4',crackle:0,brake:1,top:400,hg:.21}
const row=(title,o)=>({...base,...o,title})
export const SPECS={
 m4:row('BMW M4 (G82)',{mass:1800,power:375,torque:650,redline:7200,gears:8,v1:58,vt:330,rear:1,front:.52,grip:1.31,cda:.66,roll:.0046,pitch:.0036,shift:.09,curve:'turbo',tc:.88,lag:.12,sound:'i6t',crackle:1,brake:.965,top:250,hg:.215,lsd:.55,bias:.52,tail:1.06,wear:.08,bump:.42,rebound:.72,ap:.125,kp:.09}),
 e46:row('BMW M3 (E46)',{mass:1620,power:252,torque:365,redline:8000,gears:6,v1:67,vt:292,rear:1,front:.51,grip:1.17,cda:.67,roll:.0056,pitch:.0042,shift:.17,tc:.55,sound:'i6',crackle:.7,brake:1.06,top:250,hg:.195,lsd:.5,bias:.5,tail:1.03,wear:.09,bump:.4,rebound:.7,ap:.13}),
 bmw4:row('BMW 4 (F32)',{mass:1600,power:180,torque:350,redline:6800,gears:8,v1:54,vt:320,rear:1,front:.51,grip:1.06,cda:.62,roll:.0066,shift:.13,curve:'turbo',lag:.25,sound:'i4t',crackle:.35,top:250,lsd:.15,bias:.54,tail:1.05,wear:.1,bump:.36,rebound:.64}),
 e34:row('BMW 5 (E34)',{mass:1560,power:141,torque:245,redline:6400,vt:238,v1:57,rear:1,front:.52,grip:.95,cda:.66,roll:.0096,tc:.25,shift:.3,sound:'i6',brake:.95,abs:true,esc:false,lsd:.25,bias:.5,tail:1.02,wear:.13,bump:.26,rebound:.5,ap:.15}),
 golf2:row('VW Golf II',{mass:1010,power:82,torque:155,redline:6700,v1:52,vt:205,front:.62,grip:.96,cda:.65,roll:.0105,tc:.15,shift:.28,sound:'i4old',brake:.92,abs:false,esc:false,bias:.52,tail:1.02,wear:.14,bump:.24,rebound:.46,ap:.155}),
 golf4:row('VW Golf IV',{mass:1390,power:96,torque:310,redline:4700,idle:850,gears:6,v1:42,vt:218,curve:'diesel',lag:.4,cda:.67,sound:'tdi'}),
 golf6:row('VW Golf VI',{mass:1400,power:103,torque:320,redline:4900,idle:850,gears:6,v1:43,vt:225,curve:'diesel',lag:.35,cda:.66,sound:'tdi'}),
 golf7:row('VW Golf VII',{mass:1330,power:110,torque:250,redline:6400,gears:7,v1:47,vt:262,curve:'turbo',lag:.25,grip:1.05,cda:.6,shift:.14,sound:'i4t',bias:.58,bump:.34,rebound:.6}),
 a3:row('Audi A3',{mass:1390,power:110,torque:250,redline:6400,gears:7,v1:47,vt:268,curve:'turbo',lag:.25,grip:1.05,cda:.59,shift:.14,sound:'i4t'}),
 passat:row('VW Passat',{mass:1510,power:96,torque:310,redline:4700,idle:850,gears:6,v1:42,vt:222,curve:'diesel',lag:.4,cda:.61,sound:'tdi'}),
 octavia:row('Škoda Octavia',{mass:1430,power:103,torque:320,redline:4900,idle:850,gears:6,v1:43,vt:228,curve:'diesel',lag:.35,cda:.62,sound:'tdi'}),
 superb:row('Škoda Superb',{mass:1590,power:120,torque:350,redline:4600,idle:780,gears:6,v1:41,vt:226,curve:'diesel',lag:.38,cda:.63,sound:'v6d'}),
 police:row('Policija · Škoda Superb',{mass:1640,power:140,torque:380,redline:4600,idle:780,gears:6,v1:42,vt:235,curve:'diesel',lag:.33,cda:.66,grip:1.06,roll:.0074,sound:'v6d',brake:1.05,bias:.56,tail:1.04,bump:.36,rebound:.64}),
 astra:row('Opel Astra GTC',{mass:1430,power:132,torque:230,redline:6500,gears:6,v1:50,vt:238,curve:'turbo',lag:.3,cda:.66,grip:1.05,sound:'i4t',bias:.58,bump:.36,rebound:.62}),
 clio:row('Renault Clio',{mass:1060,power:55,torque:128,redline:6000,v1:45,vt:182,cda:.65,grip:.98,roll:.0104,sound:'i4',esc:false,wear:.13,bump:.26,rebound:.5,ap:.15}),
 felicia:row('Škoda Felicia',{mass:985,power:50,torque:112,redline:5800,v1:43,vt:168,cda:.67,grip:.92,roll:.0112,tc:.1,sound:'i4old',brake:.88,abs:false,esc:false,bias:.56,tail:1.03,wear:.15,bump:.22,rebound:.44,ap:.16}),
 zastava:row('Zastava 101',{mass:900,power:41,torque:98,redline:6300,v1:42,vt:154,gears:4,cda:.7,grip:.88,roll:.0122,tc:.05,shift:.36,sound:'i4old',brake:.82,abs:false,esc:false,bias:.5,tail:1.01,wear:.16,bump:.18,rebound:.36,ap:.17}),
 punto:row('Fiat Punto',{mass:930,power:44,torque:102,redline:6100,v1:42,vt:165,cda:.64,grip:.96,roll:.0104,tc:.15,shift:.3,sound:'i4',brake:.92,abs:false,esc:false,bias:.58,tail:1.04,wear:.14,bump:.24,rebound:.48,ap:.155}),
 fiat126:row('Fiat 126p',{mass:620,power:17,torque:42,redline:5400,idle:900,gears:4,v1:28,vt:112,rear:1,front:.4,cda:.62,grip:.84,roll:.0126,tc:0,shift:.4,sound:'i4old',brake:.78,hg:.2,abs:false,esc:false,bias:.72,tail:1.06,wear:.16,bump:.18,rebound:.34,ap:.17}),
 jetta:row('VW Jetta II',{mass:1040,power:77,torque:145,redline:6600,v1:50,vt:196,front:.62,grip:.96,cda:.63,roll:.0104,tc:.15,shift:.28,sound:'i4old',brake:.92,abs:false,esc:false,bias:.54,tail:1.03,wear:.14,bump:.24,rebound:.46,ap:.155}),
 scania:row('Scania tegljač',{mass:8200,power:309,torque:2100,redline:2300,idle:550,gears:8,v1:16,vt:122,rear:1,front:.52,curve:'diesel',lag:.45,cda:5.6,grip:.74,roll:.0112,shift:.4,sound:'hd',brake:.82,top:95,hg:.3,lsd:.3,wear:.1,bump:.22,rebound:.42,ap:.17,bias:.62,tail:1.1}),
 merc:row('Mercedes-Benz E (W212)',{mass:1810,power:195,torque:540,redline:4500,idle:700,gears:7,v1:42,vt:292,rear:1,front:.53,curve:'diesel',lag:.3,cda:.6,grip:1.03,roll:.0084,shift:.2,sound:'v6d',top:250,bias:.56,tail:1.06,wear:.11,bump:.28,rebound:.55}),
 x1:row('BMW X1',{mass:1630,power:135,torque:380,redline:4900,gears:8,v1:39,vt:250,rear:.6,front:.52,curve:'diesel',lag:.3,cda:.76,grip:1.02,roll:.009,shift:.16,sound:'tdi',hg:.24}),
 x6:row('BMW X6',{mass:2220,power:190,torque:560,redline:4900,idle:720,gears:8,v1:42,vt:268,rear:.62,front:.51,curve:'diesel',lag:.28,cda:.92,grip:1.04,roll:.0092,shift:.16,sound:'i6d',hg:.25}),
 q5:row('Audi Q5',{mass:1890,power:140,torque:400,redline:4900,gears:7,v1:39,vt:245,rear:.55,front:.55,curve:'diesel',lag:.3,cda:.82,grip:1.01,roll:.0092,shift:.16,sound:'tdi',hg:.25}),
 q7:row('Audi Q7',{mass:2180,power:200,torque:600,redline:4600,idle:720,gears:8,v1:42,vt:264,rear:.6,front:.54,curve:'diesel',lag:.28,cda:.94,grip:1.01,roll:.0095,shift:.17,sound:'v6d',hg:.255}),
 q8:row('Audi Q8',{mass:2200,power:210,torque:600,redline:4600,idle:720,gears:8,v1:43,vt:270,rear:.6,front:.54,curve:'diesel',lag:.28,cda:.95,grip:1.05,roll:.0085,shift:.17,sound:'v6d',hg:.25}),
 tiguan:row('VW Tiguan',{mass:1730,power:140,torque:400,redline:4800,gears:7,v1:38,vt:240,rear:.4,front:.58,curve:'diesel',lag:.32,cda:.82,grip:1,roll:.0095,shift:.16,sound:'tdi',hg:.25}),
 duster:row('Dacia Duster',{mass:1360,power:80,torque:260,redline:4700,gears:6,v1:35,vt:198,rear:.35,front:.59,curve:'diesel',lag:.4,cda:.92,grip:.95,roll:.0112,sound:'tdi',hg:.26}),
 tucson:row('Hyundai Tucson',{mass:1620,power:104,torque:320,redline:4700,gears:7,v1:39,vt:218,front:.6,curve:'diesel',lag:.35,cda:.86,grip:.98,roll:.01,shift:.18,sound:'tdi',hg:.25}),
 italia:row('Ferrari 458 Italia',{mass:1560,power:419,torque:540,redline:9000,idle:950,gears:7,v1:79,vt:352,rear:1,front:.42,grip:1.27,cda:.66,roll:.0034,pitch:.0028,shift:.07,tc:.86,sound:'v8',crackle:1,brake:1.16,hg:.17,lsd:.6,bias:.56,tail:1.07,wear:.07,bump:.5,rebound:.8,ap:.115,kp:.085}),
 huracan:row('Lamborghini Huracán',{mass:1600,power:449,torque:560,redline:8500,idle:950,gears:7,v1:76,vt:352,rear:.68,front:.43,grip:1.28,cda:.68,roll:.0034,pitch:.0028,shift:.07,tc:.86,sound:'v10',crackle:1,brake:1.16,hg:.17,lsd:.45,bias:.56,tail:1.08,wear:.07,bump:.5,rebound:.8,ap:.115,kp:.085}),
 van:row('Fiat Ducato',{mass:2150,power:96,torque:320,redline:4400,idle:850,gears:6,v1:33,vt:176,front:.56,curve:'diesel',lag:.35,cda:1.35,grip:.86,roll:.0118,shift:.32,sound:'tdi',brake:.9,hg:.29,esc:false,wear:.14,bump:.24,rebound:.46,ap:.16,bias:.66}),
 truck:row('Kamion',{mass:5200,power:132,torque:760,redline:2900,idle:650,gears:6,v1:18,vt:128,rear:1,front:.42,curve:'diesel',lag:.5,cda:4,grip:.74,roll:.0115,shift:.45,sound:'hd',brake:.8,top:110,hg:.31,esc:false,lsd:.3,wear:.1,bump:.22,rebound:.42,ap:.17,bias:.62,tail:1.1}),
 bus:row('Gradski autobus',{mass:11800,power:210,torque:1500,redline:2500,idle:600,gears:6,v1:20,vt:112,rear:1,front:.38,curve:'diesel',lag:.5,cda:5,grip:.7,roll:.0125,shift:.35,sound:'hd',brake:.78,top:90,hg:.24,esc:false,lsd:.2,wear:.1,bump:.24,rebound:.44,ap:.17,bias:.62,tail:1.1})
}
const known=new Map()
// Complete figures of a model, with the size of the car that is driven.
export function specOf(model,size={}){
 const s=SPECS[model]||SPECS.golf4,key=model+'/'+(size.length||0)
 let o=known.get(key);if(o)return o
 o={model:SPECS[model]?model:'golf4',...s,height:size.height||1.45,base:size.base||2.65,radius:size.radius||.32,length:size.length||2.3,width:size.width||.93}
 o.red=o.redline*Math.PI/30
 // Overall gearing. The steps get smaller towards the top, as in every road car.
 const n=o.gears;o.ratio=[]
 for(let i=0;i<n;i++){const t=i/(n-1),v=o.v1*(o.vt/o.v1)**(t**.9);o.ratio.push(o.red*o.radius/(v/3.6))}
 o.a=o.base*(1-o.front);o.b=o.base*o.front
 // Yaw inertia over mass. A long wheelbase and a long body turn in more slowly.
 o.k2=.2*o.base*o.base+.018*o.length*o.length*4*.25
 o.g=o.grip*9.81
 o.tops=o.ratio.map(r=>o.red*o.radius/r)
 known.set(key,o);return o
}
// Torque in Nm with the throttle fully open.
export function torqueAt(s,rpm){
 const c=CURVE[s.curve],r=max(0,rpm/s.redline)
 for(let i=1;i<c.length;i++)if(r<=c[i][0]){const [x,y]=c[i-1],[u,v]=c[i];return s.torque*(y+(v-y)*(r-x)/(u-x))}
 return max(0,s.torque*c.at(-1)[1]*(1-min(1,(r-1.06)*12)))
}
