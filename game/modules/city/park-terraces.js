// Coordinates use the BKC frame. The Drone 07:05 view resolves the paths
// through the saw garden, but not kerb levels. Heights are design estimates.
export function civicPaths(court,pad,link){
 const walk=(w,y,col,...p)=>link(w,y,col,...p.map(([x,z])=>court(x,z)))
 // II ulica: carry a continuous pedestrian strip along the parking apron.
 // The low crossing aprons between a pair of dropped kerbs stay driveable.
 pad([[-21,18.09],[-4,19.45],[30.29,21.72],[30.77,23.06],[-4,20.26],[-21,19.5]],.166,0xbbb9b2)
 pad([[-1.97,8.16],[5.07,8.16],[5.07,20.98],[-1.97,20.44]],.17,0xc6c5bf)
 // Side entrance, chamfer and level crossing to the gater.
 pad([[20.32,-13.9],[21.07,-13.73],[21.33,-11.53],[21.9,1.9],[20.3,1.91]],.17,0xc2c1b9)
 walk(2.24,.121,0x85827f,[18.93,-22.74],[25.41,-22.74])
 walk(2.18,.123,0x817f7b,[24.54,-6.83],[29.85,-6.83])
 // Two approaches converge at the monument. Keep the diagonal
 // behind the Gater free of the fenced equipment pad.
 walk(2.6,.164,0xbfc1bc,[25.15,-22.81],[31.25,-19.18],[36.2,-24.11],[39,-30.23])
 walk(2.34,.165,0xbebeba,[30.06,-6.5],[36.87,-10.84],[45.86,-17.33],[41.21,-24.83],[42.68,-30.2])
 walk(2.22,.168,0xbabab5,[45.86,-17.33],[52.28,-18.62],[56.17,-21.38],[60.1,-24.86])
 walk(2.3,.17,0xbabcb6,[42.41,-35.39],[48.61,-35.47],[58.05,-33.44],[63.47,-31.88])
 walk(2.1,.158,0xbbbbb8,[23.91,-49.86],[23.01,-46.48],[23.2,-40.02])
 // Link the two sides of the street at the hall and at the meeting of
 // the pedestrian strip behind BKC with the planted fork in the road.
 walk(2.42,.122,0x7f7d7a,[15.6,-65.64],[21.12,-65.87])
 walk(2.38,.125,0x85817b,[15.71,-51.59],[23.4,-51.59])
 walk(2.35,.157,0xc4baac,[23.41,-52.3],[23.29,-47.3])
 walk(2.13,.159,0xbcb6aa,[23.34,-68.57],[23.5,-71.2])
 walk(2.6,.161,0xc4b9a8,[36.04,-70.8],[41.6,-73.77],[43.42,-77.14],[43.95,-84.49])
 // The crossing lands on the continuous ring around the median.
 walk(2.15,.12,0x85827f,[17.84,-29.4],[24.89,-29.4])
 walk(2.08,.168,0xbebdb6,[24.23,-29.46],[26.16,-28.79],[27.7,-29.1])
}

// Small earth banks along planted strips. Share the profile with the
// walker and avoid any separate transparent ground overlays.
export function landscapedBanks(court){
 const list=[
  [13.48,-39.37,5.61,2.53,.34,.46],
  [31.15,-26.6,2.83,.92,.25,-.35],
  [36.62,-16.14,2.46,1.29,.28,-.92],
  [32.57,-14.48,3.07,1.27,.27,.88],
  [32.21,-41.54,3.35,1.31,.22,.28],
  [52.4,-30.59,3.13,1.55,.28,.29],
  [29.42,-66.42,4.75,1.74,.34,-.08],
  [39.93,-68.16,3.86,1.76,.48,-.61]
 ].map(([u,v,a,b,h,phi])=>{
  const [x,z]=court(u,v),c=Math.cos(.585+phi),s=Math.sin(.585+phi)
  return {x,z,a,b,h,c,s}
 })
 function height(x,z,base=0){
  for(const p of list){
   const X=x-p.x,Z=z-p.z
   if(Math.abs(X)>p.a||Math.abs(Z)>p.a)continue
   const r=((X*p.c+Z*p.s)/p.a)**2+((Z*p.c-X*p.s)/p.b)**2
   if(r<1)return base+(p.h-base)*(1-r)*(1-r)
  }
  return base
 }
 // Use a tighter grid only on the sloping shoulders. Most of the broad
 // lawns stay coarse. Even a thin triangle with all vertices outside the
 // ellipse can span the crown, so include the triangle radius in the test.
 function resolution(x,z,radius){
  for(const p of list){
   const X=x-p.x,Z=z-p.z
   if(Math.abs(X)>p.a+radius||Math.abs(Z)>p.a+radius)continue
   const u=Math.abs(X*p.c+Z*p.s),v=Math.abs(Z*p.c-X*p.s)
   if(u<=p.a+radius&&v<=p.b+radius){
    if(u<radius+.18&&v<radius+.18)return .126
    return Math.min(.73,p.b*.52)
   }
  }
  return 2.75
 }
 return {height,resolution}
}
