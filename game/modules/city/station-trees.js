// Trees read from the drone film round the railway station, and the willow and
// alder belt along the Oskova beside it. Rows are [x, z, height, species].
const FILM=[[-60.7,242.3,10,'linden'],[-70.6,230.9,4.6,'plum'],[-68.6,233.1,4,'plum'],[-65.9,236.2,5,'plum'],
 [-84.3,220.8,3.4,'plum'],[-122.7,184.9,3.6,'plum'],[-104.3,184.7,3.4,'plum'],
 // Town side, Street View of September 2025 and the satellite.
 [-44.4,213.1,13.6,'linden'],[-47.6,209.8,12,'maple'],[-41.7,229,9.6,'maple'],[-34,237.5,12.4,'linden'],[-39.4,225.6,3.6,'plum'],[-47.1,217.7,3.6,'plum'],[-52.3,211.3,3.8,'plum'],[-11.5,218.6,5.2,'plum'],[-10.6,221.8,6.4,'plum'],[-56.4,209.9,4.2,'plum']]
// Map trees that stand in the station yard, where the film shows open ground.
const GONE=[[-79.98,221.31],[-93.01,207.34],[-53.12,213.58],[-110.86,179.74]]
// The footbridge keeps a free view and a free deck.
const [ax,az,bx,bz]=[-94.6,280.1,-138.9,316.7]
const bridge=(x,z)=>{
 const dx=bx-ax,dz=bz-az,h=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
 return Math.hypot(x-ax-h*dx,z-az-h*dz)
}
const noise=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s)}
const near=(wet,x,z,r)=>{
 for(let k=0;k<12;k++){const a=k*Math.PI/6;if(wet(x+Math.cos(a)*r,z+Math.sin(a)*r))return true}
 return false
}
export function stationTrees(trees,wet=()=>false){
 const out=trees.filter(([x,z])=>!GONE.some(([a,b])=>Math.hypot(a-x,b-z)<.6)),belt=[]
 for(let i=0;i<34;i++)for(let j=0;j<28;j++){
  const x=-160+i*3+(noise(i,j)-.5)*2.4,z=260+j*3+(noise(j+40,i)-.5)*2.4
  // On the bank: dry itself, water within eight metres, never at the very edge.
  if(wet(x,z)||near(wet,x,z,2.6)||!near(wet,x,z,8)||bridge(x,z)<6)continue
  // Stands with gaps of ten to twenty metres between them.
  if(noise(Math.floor(x/16),Math.floor(z/16)+7)>.68)continue
  if(belt.some(([a,b])=>Math.hypot(a-x,b-z)<4.6)||out.some(([a,b])=>Math.abs(a-x)<4&&Math.abs(b-z)<4))continue
  belt.push([x,z,5+noise(x,z)*4])
 }
 // Between the tracks and the river the film shows no meadow but dense scrub, blackthorn and
 // young acacia of three to six metres, up to a few metres from the bridge. Places are not measured.
 const scrub=[]
 for(let i=0;i<34;i++)for(let j=0;j<6;j++){
  const u=-75+i*6+(noise(i,j+60)-.5)*4.5,v=32+j*6+(noise(j+90,i)-.5)*4.5,x=-66.15-.742*u-.6705*v,z=231.94-.6705*u+.742*v
  if(noise(i+11,j+23)>.7||wet(x,z)||near(wet,x,z,3)||bridge(x,z)<4.5||Math.hypot(x+84,z-271)<7)continue
  if(belt.some(([a,b])=>Math.hypot(a-x,b-z)<3.5)||out.some(([a,b])=>Math.abs(a-x)<3&&Math.abs(b-z)<3))continue
  scrub.push([x,z,3+noise(x,z)*2.8,'plum'])
 }
 return out.concat(FILM,belt,scrub)
}
