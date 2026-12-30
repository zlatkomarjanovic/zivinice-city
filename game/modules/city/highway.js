import {roadEdges} from './roadedges.js'
import {siteCut,onSite,layStep} from './bingo-levels.js'
// Heights in the browser's local datum. These are fitted design levels.
// Station 0 is the south clip, increasing northwest along the eight ways.
// Long vertical curves pass through the spans, with no deck-specific crest.
// An even fall to the north end. The point at 7120 m stood at -.2, which made the road rise
// by seven centimetres and sink again.
const control=[
 [0,23.18],[285,22.14],[690,19.12],[910,17.83],[1230,15.91],
 [1500,14.97],[1870,13.66],[2030,12.96],[2320,11.98],[2570,10.98],
 [2910,10.27],[3240,10.06],[3550,10.01],[3800,9.86],[3900,9.25],
 // Level and straight past Limex: 3.1 m over the street in the underpass, 2.1 m over the
 // junction north of it (Street View 09/2025, limit sign 2,2 m; ../Reference/Master/limex.md).
 [4050,7.5],[4110,6.88],[4190,6.72],[4250,6.5],[4340,6.01],[4650,4.62],[4900,3.68],[5160,3.15],
 [5480,1.95],[5820,1.48],[6100,.41],[6320,.08],[6690,-.12],
 [6900,-.27],[7120,-.3],[7350,-.34]
]
// Monotone Hermite interpolation avoids overshoot between surveyed grid cells.
const slopes=control.slice(1).map(([s,h],i)=>(h-control[i][1])/(s-control[i][0]))
const tangent=control.map((_,i)=>{
 const a=slopes[Math.max(0,i-1)],b=slopes[Math.min(i,slopes.length-1)]
 return a*b<=0?0:2*a*b/(a+b)
})
export function highwayLevel(s){
 let i=0,j=control.length-1
 while(j-i>1){const k=(i+j)>>1;if(s<control[k][0])j=k;else i=k}
 const [a,h]=control[i],[b,H]=control[j],L=b-a,t=Math.min(1,Math.max(0,(s-a)/L)),u=1-t
 return h+(H-h)*t*t*(1+2*u)+L*t*u*(u*tangent[i]-t*tangent[j])
}

// The lower streets, nearby terrain and building foundations share the same shallow cuts.
const ease=q=>{q=Math.max(0,Math.min(1,q));return q*q*(3-2*q)}
const blend=(a,b,t)=>a+(b-a)*t
// Way of a slope of length L whose two ends are rounded over r metres, 0 to 1.
function run(d,L,r){
 if(d<=0)return 0
 if(d>=L)return 1
 const t=Math.min(d,L-d),v=(t<r?t*t/(2*r):t-r*.5)/(L-r)
 return d<L*.5?v:1-v
}
// ---- Bosanska under the M-18, the slip road and the forecourt of Limex -----------------------
// Facts: ../Reference/Master/limex.md. The street dips one metre over twenty, the slip road
// climbs from the junction to the forecourt, everything else keeps the height of the survey.
// Station 0 is the crossing with the M-18 axis, north positive; e is metres east of the axis.
const STREET=[[-199.31,-751.06],[-195.23,-757.49],[-169.3,-795.18],[-165.51,-799.24],[-141.57,-834.65],[-140.33,-841.87],[-139.61,-849.02],[-139.62,-858.68],[-130.05,-915.85]]
const chainOf=(p,zero)=>{const l=[-zero];for(let i=1;i<p.length;i++)l.push(l[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return l}
const STREET_AT=chainOf(STREET,95.710)
const SLIP=[[-139.62,-858.68],[-156.6,-852.4],[-180.7,-850.2]],SLIP_AT=chainOf(SLIP,0)
function along(path,at,x,z){
 let best=Infinity,t=0,e=0
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],l=at[i]-at[i-1],dx=(path[i][0]-a)/l,dz=(path[i][1]-b)/l
  let k=(x-a)*dx+(z-b)*dz
  if(i>1||k>0)k=Math.max(0,k)
  if(i<path.length-1||k<l)k=Math.min(l,k)
  const u=x-a-dx*k,v=z-b-dz*k,d=u*u+v*v
  if(d<best){best=d;t=at[i-1]+k;e=Math.sqrt(d)*(dx*(z-b)-dz*(x-a)<0?-1:1)}
 }
 return [t,e]
}
// Place on the street: [station, metres east]. The slip road: [metres from the junction, metres north].
export const bosanska=(x,z)=>along(STREET,STREET_AT,x,z)
export const slipRoad=(x,z)=>along(SLIP,SLIP_AT,x,z)
// Beside the M-18 at Limex: [metres west of the bridge end, metres north of the axis].
export const besideM18=(x,z)=>{const a=x+150.23,b=z+833;return [-.871*a-.4913*b,.4913*a-.871*b]}
// Clear opening of the underpass, metres from the axis of Bosanska: 5.9 m of asphalt and the footway.
export const OPENING={west:-2.98,east:4.45,dip:1.055}
const DIP=OPENING.dip
// The survey heights here, x from -240, z from -920 in steps of 20 m (world.json grid).
const CELLS=[[4.15,4.19,4.24,4.29,4.34,4.41,4.52,4.71],[4.32,4.33,4.35,4.38,4.42,4.49,4.63,4.87],[4.55,4.52,4.51,4.51,4.52,4.59,4.76,5.04],[4.79,4.74,4.69,4.65,4.64,4.7,4.87,5.2],[5.06,4.98,4.89,4.81,4.76,4.81,4.98,5.33],[5.31,5.22,5.11,4.99,4.91,4.92,5.06,5.38],[5.53,5.44,5.32,5.18,5.06,5.02,5.12,5.4]]
const survey=(x,z)=>{const u=Math.max(0,Math.min(6.999,(x+240)/20)),v=Math.max(0,Math.min(5.999,(z+920)/20)),i=u|0,j=v|0,a=u-i,b=v-j;return (CELLS[j][i]*(1-a)+CELLS[j][i+1]*a)*(1-b)+(CELLS[j+1][i]*(1-a)+CELLS[j+1][i+1]*a)*b}
// Frame of the Limex building, v towards the M-18, the front at 7.45 (limex.js).
const LX=-158.4175,LZ=-888.3125,LA=Math.atan2(5.31,15.38),LC=Math.cos(LA),LS=Math.sin(LA)
export const M18_AT_LIMEX=6.78,FORECOURT=7.3
export function forecourtLevel(x,z){return M18_AT_LIMEX+(FORECOURT-M18_AT_LIMEX)*ease((besideM18(x,z)[1]-8)/27)}
// Metres outside the edges of the forecourt: [east bank, west bank, behind the front of the house].
export function forecourtEdges(x,z){
 const e=(x+153.1)*.9411+(z+878.9)*.3379 // through the corner of the house and the slip road
 const w=(x+168.5)*-.5201-(z+884.2)*.8541 // from the west corner to the M-18
 return [e,w,7.45-(LC*(z-LZ)-LS*(x-LX))]
}
// Height the slip road keeps, and how strongly it holds the ground.
// One common level at the mouth of the slip lane. Fade it out across
// both verges so a vehicle crossing onto Bosanska sees no step.
const junctionLevel=4.84
export function slipBed(x,z){
 if(x< -200||x> -134||z< -874||z> -836)return null
 const [t,e]=slipRoad(x,z),n=besideM18(x,z)[1]
 if(t<=0)return null
 const w=ease((t-1.5)/3.5)*(1-ease((Math.abs(e)-3.1)/4.5))*(1-ease((t-38)/6))*ease((n-2)/5)
 return w>0?{w,t,h:blend(junctionLevel,M18_AT_LIMEX,run(t-3.2,25.2,4.5))}:null
}
function limexCut(x,z){
 if(x< -240||x> -100||z< -920||z> -790)return 0
 const [t,e]=bosanska(x,z)
 // The dip, held flat below the deck and to the back of the footway.
 const slope=1-(t>0?run(t-7,21,4):run(-t-7,27,6)),L=5+4*(1-ease((Math.abs(t)-6)/4)),side=1-ease((e>0?e-4.9:-e-3.4)/L)
 let cut=-DIP*slope*side
 const [f,n]=besideM18(x,z)
 if(n>0&&f>-20){
  const [E,W,F]=forecourtEdges(x,z),base=survey(x,z)
  const bench=(1-ease(E/9))*(1-ease(W/8))*(1-ease(F/7))*ease((n-2)/5)
  if(bench>0)cut+=(forecourtLevel(x,z)-base-cut)*bench
  const apron=run(t-7,21,4)*(1-ease((t-31)/10))*side
  if(apron>0)cut+=(junctionLevel-4.71)*apron
  const s=slipBed(x,z)
  if(s)cut+=(s.h-base-cut)*s.w
 }
 return cut
}
// Tiles from before December 2026 hold the old cut; engine/edit-tile.js and refit-lots.js move
// them by the difference. A new cook takes streetCut and needs neither.
export function limexDelta(x,z){
 return x< -240||x> -100||z< -940||z> -740?0:streetCut(x,z)-originalCut(x,z)
}
export const limexSurface=(x,z)=>survey(x,z)+streetCut(x,z)
export function limexDesign(x,z){
 const s=slipBed(x,z);if(!s)return null
 return {w:s.w,cut:s.h-survey(x,z),west:-139.62-x}
}
export function streetCut(x,z){
 // Block of TC Bingo and HIFA Petrol: levels read from the film (bingo-levels.js).
 const site=siteCut(x,z)
 if(site)return site
 return z< -590?limexCut(x,z):eastCut(x,z)
}
// Oslobođenja under the M-18: a flat floor across the opening and a smooth tie-in.
function eastCut(x,z){
 if(z> -242||x>435)return 0
 const dx=x-326.71,dz=z+350.86,r=dx*dx+dz*dz
 if(r>=108*108)return 0
 const t=Math.min(1,(108-Math.sqrt(r))/93)
 return -3.37*t*t*(3-2*t)
}
function originalCut(x,z){
 const site=siteCut(x,z)
 if(site)return site
 if(z< -939||z> -242||x< -254||x>435)return 0
 if(z> -590)return eastCut(x,z)
 const dx=x+144.9,dz=z+829.72,r=dx*dx+dz*dz
 if(r>=108*108)return 0
 const t=Math.min(1,(108-Math.sqrt(r))/93),d=.522*dx-.853*dz
 const trench=-2.96*(1-ease((Math.abs(d)-6)/(d>0?64:39)))*t*t*(3-2*t)
 const west=ease((-.55*dz-.835*dx-4)/7)
 const frontage=west*ease((d-5)/16)*ease((89-d)/30)*ease((x+227)/32)*ease((-99-x)/34)
 return trench+(3.12-trench)*frontage
}

// Evaluate the cut at final fragment vertices. Interpolating the cut
// before clipping can shift an inferred .127 m strip by centimetres.
const patterns=[]
export function cutSurface(g,T,refine=false){
 // These three regions include both the excavation and its wider refinement rim.
 const bound=g.boundingSphere
 if(bound){
  const {center:{x,z},radius:r}=bound
  if((x+145)**2+(z+830)**2>(r+143)**2&&(x-327)**2+(z+351)**2>(r+143)**2&&
    (x+610)**2+(z+921)**2>(r+155)**2)return
 }
 // Dense triangles stop the old 20 m grass cells bridging the excavation.
 // All attributes, including both UV sets, are interpolated before grading.
 if(refine){
  const p=g.attributes.position,patches=[]
  const split=(out,a,b,c,n)=>{
   if(!n){out.push(a,b,c);return}
   const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
   const u=mid(a,b),v=mid(b,c),w=mid(c,a)
   split(out,a,u,w,n-1);split(out,u,b,v,n-1)
   split(out,w,v,c,n-1);split(out,u,v,w,n-1)
  }
  for(let i=0;i<p.count;i+=3){
   const x=p.getX(i),z=p.getZ(i)
   if((x+145)**2+(z+830)**2>142**2&&(x-327)**2+(z+351)**2>142**2&&!onSite(x,z))continue
   const len=(a,b)=>Math.hypot(p.getX(i+a)-p.getX(i+b),p.getZ(i+a)-p.getZ(i+b))
   const depth=Math.min(4,Math.ceil(Math.log2(Math.max(len(0,1),len(1,2),len(2,0))/2.65)))
   if(depth<1)continue
   if(!patterns[depth])split(patterns[depth]=[],[1,0],[0,1],[0,0],depth)
   patches.push([i,patterns[depth]])
  }
  if(patches.length)roadEdges(T,g,patches)
 }
 const p=g.attributes.position
 let changed=false
 for(let j=0;j<p.count;j++){
  const h=streetCut(p.getX(j),p.getZ(j))
  if(h){p.setY(j,p.getY(j)+h);changed=true}
 }
 if(changed){
  for(let i=0;i<p.count;i+=3)if(onSite(p.getX(i),p.getZ(i)))layStep(p,i)
  p.needsUpdate=true
  g.computeVertexNormals()
  g.computeBoundingSphere()
 }
}
