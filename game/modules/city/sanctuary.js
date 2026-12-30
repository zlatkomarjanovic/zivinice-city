// June 2026 layout, in local metres. The pictures in the glass are an interpretation. Their
// panes are the real openings: until December 2026 the glass was wider than the walls allow.
import {stainedGlass} from './church-light.js'
import {ceilingAt} from './church-shell.js'
export function sanctuary({T,inside,inlay,beam,face,rod,ball,F,assets}){
 const limestone=0xf0eadf,brass=0xc89743,oak=0x96633f,wood=0x644027,ink=0x252528
 const ch=F+.45,ivory=0xe3dbcb
 stainedGlass({T,inside,assets})
 // Three polished red limestone risers, pale nosings and a second dais for the chairs.
 for(let j=0;j<3;j++){
  const v=-3.638-j*.313,y=F+.15*(j+1)
  inlay(0x98634d,0,F,v-.157,17.92,y-F-.026,.314,'stone')
  inlay(0xe4dacc,0,y-.026,v-.152,17.93,.026,.32,'stone')
 }
 // The chancel narrows where the roof comes down to it.
 for(const [w,a,b] of [[17.92,-4.576,-6.5],[17.2,-6.5,-8.6],[13.8,-8.6,-8.97]])inlay(0xd5c6b1,0,F,(a+b)/2,w,.45,a-b,'stone')
 inlay(0xa56a50,0,ch,-8.092,4.83,.126,1.574,'stone')
 inlay(0xe7d9c6,0,ch+.123,-8.07,4.86,.04,1.65,'stone')
 for(let j=-2;j<=2;j++){
  const x=.775*j,t=1.44-.169*Math.abs(j)
  inlay(oak,x,ch+.16,-8.47,.766,t,.116,'oak')
  inlay(0x722232,x,ch+.71,-8.397,.68,t-.615,.067)
  inlay(oak,x,ch+.553,-8.12,.764,.097,.657,'oak')
  inlay(0x323144,x,ch+.649,-8.091,.754,.067,.601)
  for(const s of [-1,1])inlay(oak,x+.308*s,ch+.161,-7.87,.08,.409,.087,'oak')
 }
 // Faceted pale stone mensa, recessed crease, floor candlesticks and brass tabernacle.
 inlay(0xe5dbc8,0,ch,-5.72,1.66,.91,.58,'stone')
 inlay(limestone,0,ch+.907,-5.71,2.165,.121,1.059,'stone')
 for(const s of [-1,1]){
  const a=[s*.025,ch,-5.337],b=[s*.97,ch,-5.341],c=[s*.985,ch+.91,-5.361],d=[s*.006,ch+.91,-5.309]
  face(inside,'marble',limestone,a,b,d);face(inside,'marble',0xe6dece,b,c,d)
  face(inside,'marble',0xd4cbb9,b,c,[s*.83,ch+.9,-5.91],[s*.83,ch,-5.91])
  const x=s*1.204
  inlay(limestone,x,ch,-5.087,.194,.036,.202,'stone')
  // Narrow stepped limestone neck, four brass corner trims and wax.
  inlay(0xf5eddc,x,ch+.03,-5.087,.119,.799,.122,'stone')
  inlay(limestone,x,ch+.829,-5.087,.094,.098,.094,'stone')
  for(const j of [-1,1])for(const k of [-1,1])
   inlay(0x8a672e,x+.047*j,ch+.825,-5.087+k*.047,.007,.106,.007,'brass')
  inlay(0x977134,x,ch+.928,-5.087,.146,.056,.146,'brass',0,0,0,rod)
  for(const h of [.922,.983])inlay(0xf0cb7b,x,ch+h,-5.087,.152,.007,.152,'brass',0,0,0,rod)
  inlay(0xfff3d5,x,ch+.987,-5.087,.103,.174,.103,'stone',0,0,0,rod)
  inlay(wood,x,ch+1.161,-5.087,.008,.025,.008,'oak',0,0,0,rod)
  inlay(0xffd583,x,ch+1.183,-5.087,.027,.081,.029,'lamp',0,0,0,ball)
  // Sacristy partitions and door surrounds.
 // The wall meets the slope of the roof on its outer side.
  const tops=[4.365,5.6,6.4,7,7.4,7.8,8.2,8.6,8.93].map(u=>[u,Math.min(F+2.62,ceilingAt(u,6.97)+.05)])
  for(let i=1;i<tops.length;i++){
   const [a,y]=tops[i-1],[b,Y]=tops[i]
   for(const z of [-6.83,-6.97])face(inside,'plaster',limestone,[s*a,F,z],[s*b,F,z],[s*b,Y,z],[s*a,y,z])
   beam(inside,ivory,[s*a,y+.005,-6.9],[s*b,Y+.005,-6.9],.17,'stone')
  }
  inlay(limestone,s*4.414,F,-7.91,.101,2.62,1.97,'plaster')
  inlay(0xbcb1a0,s*7.02,ch,-6.82,3.17,.11,.032,'stone')
  const jamb=s*4.99
  inlay(0x60594d,jamb,ch,-6.802,.914,2.038,.082,'oak')
  inlay(0xe8e3de,jamb,ch+.006,-6.749,.839,1.983,.038,'plaster')
  for(const side of [-1,1]){
   inlay(0xfff4e2,jamb+side*.462,ch,-6.745,.075,2.05,.081,'plaster')
   inlay(0xc2b8af,jamb+side*.408,ch+.019,-6.719,.016,1.955,.02,'stone')
   inlay(0xd5cec2,jamb+side*.317,ch+1.402,-6.693,.029,.505,.054,'stone')
   inlay(ivory,jamb,ch+1.639+side*.24,-6.694,.626,.032,.057,'plaster')
  }
  inlay(0xfdf0db,jamb,ch+2.026,-6.743,.995,.06,.078,'plaster')
  inlay(0xd5d8d6,jamb,ch+1.412,-6.713,.608,.462,.023,'frosted')
  inlay(0x9f793d,s*4.668,ch+.824,-6.706,.052,.188,.037,'brass')
  inlay(brass,s*4.718,ch+.953,-6.66,.148,.028,.046,'brass')
  for(const y of [.234,1.725])inlay(0x746d63,s*5.418,ch+y,-6.695,.019,.102,.019,'brass',0,0,0,rod)
 }
 const x=-3.252
 for(const [h,w,t] of [[0,.63,.065],[.065,.51,.079],[.14,.382,1.05],[1.188,.596,.058],[1.244,.699,.052]])
  inlay(oak,x,ch+h,-7.234,w,t,w,'oak')
 inlay(brass,x,ch+1.29,-7.234,.52,.604,.495,'brass')
 inlay(0xa9793e,x,ch+1.332,-6.981,.456,.512,.032,'brass')
 for(const i of [-1,1]){
  inlay(0x583b22,x+i*.146,ch+.141,-7.028,.023,1.052,.043,'oak')
  inlay(0xe1ba61,x+i*.245,ch+1.298,-6.962,.023,.576,.022,'brass')
  inlay(0xddab50,x,ch+1.564+i*.28,-6.956,.51,.026,.024,'brass')
 }
 inlay(0x835421,x-.175,ch+1.549,-6.94,.019,.059,.029,'brass')
 inlay(brass,x,ch+1.887,-7.24,.028,.38,.028,'brass')
 inlay(brass,x,ch+2.131,-7.24,.235,.028,.031,'brass')
 // Lectern, microphone stems, cable and gold Alpha and Omega.
 inlay(limestone,2.684,ch,-5.784,.632,1.089,.535,'stone')
 inlay(limestone,2.684,ch+1.062,-5.789,.732,.133,.674,'stone',0,-.177)
 for(const [a,b] of [[[2.45,1],[2.52,1.15]],[[2.52,1.15],[2.59,1]],[[2.49,1.06],[2.56,1.06]]])
  beam(inside,brass,[a[0]+.048,ch+a[1]-.16,-5.504],[b[0]+.048,ch+b[1]-.16,-5.504],.018)
 for(let j=0;j<13;j++){
  const arc=t=>[2.81+.061*Math.cos(t*.395-.8),ch+.913+.073*Math.sin(t*.395-.8),-5.504]
  beam(inside,brass,arc(j),arc(j+1),.018)
 }
 for(const [x,y,z] of [[3.059,0,-5.703],[.319,1.034,-5.961]]){
  const h=y>0?.248:1.281
  inlay(ink,x,ch+y,z,.158,.026,.158,'wall',0,0,0,rod)
  inlay(ink,x,ch+y,z,.017,h,.017,'wall',0,0,0,rod)
  beam(inside,ink,[x,ch+y+h,z],[x-.381,ch+y+h+.245,z-.142],.016,'wall',rod)
  beam(inside,ink,[x-.322,ch+y+h+.211,z-.117],[x-.43,ch+y+h+.267,z-.168],.047,'wall',rod)
 }
 // Portable PA and keyboard from the dedication video.
 for(const z of [-5.206,-4.934]){
  for(const s of [-1,1])beam(inside,ink,[8.11+s*.442,ch,z],[8.11-s*.375,ch+.764,z],.032,'wall',rod)
  inlay(ink,8.11,ch+.354,z,.094,.094,.065,'wall',0,0,0,ball)
 }
 inlay(ink,8.11,ch+.761,-5.07,1.233,.116,.382)
 for(let j=0;j<36;j++){
  const x=7.551+j*.032
  inlay(ivory,x,ch+.875,-5.127,.031,.019,.175)
  if(j!==35&&![2,6].includes(j%7))inlay(0x161619,x+.016,ch+.893,-5.093,.018,.017,.104)
 }
 for(let j=0;j<14;j++)inlay(0x525455,7.63+.026*j,ch+.877,-4.973,.016,.019,.016,'wall',0,0,0,rod)
 inlay(0x1c1c20,7.15,ch+1.281,-5.95,.427,.705,.357)
 inlay(0x323338,7.15,ch+1.306,-5.764,.392,.649,.021)
 for(const [h,r] of [[1.531,.307],[1.826,.143]])inlay(ink,7.15,ch+h-r/2,-5.748,r,r,.022,'wall',0,0,0,ball)
 inlay(ink,7.15,ch,-5.95,.049,1.292,.049,'wall',0,0,0,rod)
 for(const t of [0,2.094,4.189])beam(inside,ink,[7.15,ch+.434,-5.95],[7.15+Math.sin(t)*.317,ch,-5.95+Math.cos(t)*.317],.031,'wall',rod)
 // Potted palm to the right of the ambo.
 for(const [h,d,w,col] of [[0,.351,.321,0xa88660],[.311,.39,.062,0xc4a47f],[.368,.328,.01,0x423529]])
  inlay(col,3.95,ch+h,-6.31,d,w,d,'stone',0,0,0,rod)
 for(let j=0;j<12;j++){
  const a=j*2.4,w=.34+.13*Math.sin(5*j),h=.58+.21*Math.sin(2*j)
  const p=(t,x=0,sag=0)=>[3.95+Math.sin(a)*t*t*w+Math.cos(a)*x,ch+.37+h*t*(2.27-1.49*t)-sag,-6.31+Math.cos(a)*t*t*w-Math.sin(a)*x]
  for(let k=0;k<10;k++){
   const t=k*.1
   beam(inside,0x51692c,p(t),p(t+.1),.009,'wall',rod)
   if(k<3)continue
   const len=.147*Math.sin(t*2.94)
   for(const side of [-1,1])
    face(inside,'palm',j%2?0x54753b:0x3a5a22,p(t),p(t+.056),p(t+.19,len*side,.094),p(t+.113,len*.69*side,.048))
  }
 }
 // White flowers on the central step.
 for(let j=0;j<32;j++){
  const a=j*2.4,d=.22*Math.sqrt(j/32),u=d*Math.cos(a),v=-5.09+d*Math.sin(a),h=.074+(.23-d)*1.2
  beam(inside,0x37562b,[0,ch,-5.102],[u,ch+h,v],.014,'wall',rod)
  inlay(0x3b632f,u,ch+h*.44,v,.075,.127,.054,'wall',a,.62,.2,ball)
  for(let k=0;k<5;k++)inlay(k%2?0xfffaf2:0xf3ead9,u+.024*Math.cos(1.26*k),ch+h,v+.024*Math.sin(1.26*k),.04,.066,.044,'wall',k*1.26,.62,.34,ball)
 }
}
