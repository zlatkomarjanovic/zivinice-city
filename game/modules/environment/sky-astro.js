// Where the sun, the moon and the stars stand over Živinice. Pure numbers, no three.
// X east, Y up, Z south, as everywhere in the town. Low precision formulas of the
// Astronomical Almanac: the sun to about a hundredth of a degree, the moon without its
// large wobbles, because the game chooses its phase itself (world-clock.js).
export const LAT=44.448,LON=18.650
const RAD=Math.PI/180,TILT=23.4393*RAD
const sin=Math.sin,cos=Math.cos
const mod=(a,n)=>((a%n)+n)%n
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// date: days since 1 January, 0 to 365.25, with the fraction.
export function sunOf(date){
 const n=date+9496.5 // 1 January 2026 in days since J2000
 const g=(357.528+.9856003*n)*RAD,L=(280.460+.9856474*n+1.915*sin(g)+.020*sin(2*g))*RAD
 return {lon:mod(L,2*Math.PI),...equatorial(L,0)}
}
export function equatorial(lon,lat){
 const x=cos(lat)*cos(lon),y=cos(lat)*sin(lon),z=sin(lat)
 const ye=y*cos(TILT)-z*sin(TILT),ze=y*sin(TILT)+z*cos(TILT)
 return {ra:mod(Math.atan2(ye,x),2*Math.PI),dec:Math.asin(Math.max(-1,Math.min(1,ze)))}
}
// Summer time shifts the clock by an hour. The year of the game runs through a day of the
// calendar in a second or two, so the hour comes and goes over three weeks, not in one step.
export const summerTime=date=>smooth(78,98,date)*(1-smooth(290,310,date))
// Minutes of the clock at which the sun stands highest (18.65 east of Greenwich, zone +1).
export const noonAt=date=>705.4+60*summerTime(date)
export const hourAngle=(minutes,date)=>(minutes-noonAt(date))*Math.PI/720
// Direction for an hour angle and a declination.
export function towards(ha,dec,lat=LAT*RAD){
 return [-sin(ha)*cos(dec),sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(ha),sin(lat)*cos(dec)*cos(ha)-cos(lat)*sin(dec)]
}
// Local sidereal angle: what right ascension stands in the south now.
export const sidereal=(minutes,date)=>mod(hourAngle(minutes,date)+sunOf(date).ra,2*Math.PI)
// phase 0 new, .25 first quarter, .5 full, .75 last quarter.
export function moonOf(phase,date){
 const lon=sunOf(date).lon+phase*2*Math.PI
 return {...equatorial(lon,5.1*RAD*sin(lon*1.0+phase*9.1)),lit:.5-.5*cos(phase*2*Math.PI)}
}
// The five planets of the naked eye. Mean orbits of J2000 (JPL, approximate positions of the
// major planets), good to a tenth of a degree: half axis, eccentricity, inclination, mean
// longitude, perihelion, node, degrees in a century, brightness at one unit, loss per degree.
const ORBITS=[
 ['Merkur',.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593,149472.67411175,-.42,.038],
 ['Venera',.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255,58517.81538729,-4.40,.013],
 ['Mars',1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891,19140.30268499,-1.52,.016],
 ['Jupiter',5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909,3034.74612775,-9.40,.005],
 ['Saturn',9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448,1222.49362201,-8.88,.044]
]
const EARTH=['',1.00000261,.01671123,0,100.46457166,102.93768193,0,35999.37244981]
function around([,a,e,i,L,w,node,rate],n){
 const M=mod((L+rate*n/36525-w)*RAD+Math.PI,2*Math.PI)-Math.PI;let E=M+e*sin(M)
 for(let k=0;k<6;k++)E-=(E-e*sin(E)-M)/(1-e*cos(E))
 const x=a*(cos(E)-e),y=a*Math.sqrt(1-e*e)*sin(E),o=(w-node)*RAD,N=node*RAD,I=i*RAD
 const u=x*cos(o)-y*sin(o),v=x*sin(o)+y*cos(o)
 return [u*cos(N)-v*cos(I)*sin(N),u*sin(N)+v*cos(I)*cos(N),v*sin(I)]
}
// Unit vectors in the frame of the star catalogue and the brightness in magnitudes.
export function planetsOf(date){
 const n=date+9496.5,s=around(EARTH,n),R=Math.hypot(...s)
 return ORBITS.map(o=>{
  const p=around(o,n),d=p.map((v,k)=>v-s[k]),far=Math.hypot(...d),r=Math.hypot(...p)
  const {ra,dec}=equatorial(Math.atan2(d[1],d[0]),Math.asin(d[2]/far))
  const bend=Math.acos(Math.max(-1,Math.min(1,(r*r+far*far-R*R)/(2*r*far))))/RAD
  return {name:o[0],ra,dec,at:[cos(dec)*cos(ra),cos(dec)*sin(ra),sin(dec)],mag:o[8]+5*Math.log10(r*far)+o[9]*bend}
 })
}
// All of it for one moment.
let planetDay=-1,planetList=null
// They hardly move within an hour, and this is asked in every frame.
const planetsAt=date=>{const d=Math.round(date*8);if(d!==planetDay){planetDay=d;planetList=planetsOf(date)}return planetList}
export function heavens(minutes,date,phase){
 const s=sunOf(date),ha=hourAngle(minutes,date),st=mod(ha+s.ra,2*Math.PI),m=moonOf(phase,date)
 return {sun:towards(ha,s.dec),dec:s.dec,noon:noonAt(date),sidereal:st,moon:towards(st-m.ra,m.dec),lit:m.lit,phase,planets:planetsAt(date)}
}
// Minutes of sunrise and sunset, or null where the sun does not set (never here).
export function daylight(date){
 const {dec}=sunOf(date),c=(sin(-.833*RAD)-sin(LAT*RAD)*sin(dec))/(cos(LAT*RAD)*cos(dec))
 const half=Math.acos(Math.max(-1,Math.min(1,c)))*720/Math.PI,noon=noonAt(date)
 return {rise:noon-half,set:noon+half,length:2*half}
}
// Rows of the matrix that takes a direction of the town into the frame of the star
// catalogue (x to right ascension 0, z to the celestial pole).
export function starFrame(st,lat=LAT*RAD){
 const s=sin(st),c=cos(st),a=sin(lat),b=cos(lat)
 // East, up and south written in equatorial axes, as columns.
 return [[-s,b*c,a*c],[c,b*s,a*s],[0,a,-b]]
}
