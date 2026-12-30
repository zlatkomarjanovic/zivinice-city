import civicTiles from './engine/civic-tiles.json' with {type:'json'}
import {hash as tileHash} from './engine/cook/ledger.js'
import {inTurns} from './engine/in-turns.js'
import {flag as clothFlag} from './flags.js'
import {soften} from './soft-box.js'
import {foyerSteps} from './civic-foyer.js'
import {civicSurface} from './civic-surface.js'
import {parkFittings,parkPosts,yardRing} from './park-fittings.js'
import {oppositeRow,registerRow,paintRow} from './civic-row.js'
import {civicFlatSteps} from './civic-flats.js'
import {civicBake} from './civic-bake.js'
import {gater} from './gater.js'
import {forecourt,limex} from './limex.js'
import {centreHero} from './centre-hero.js'
import {landmarkKit} from './landmark-kit.js'
import {landmarkSites} from './landmark-sites.js'
import {districtKit,roomLevel} from './district-kit.js'
import {bkcSteps,porch,adenPostU} from './civic-bkc.js'
import {sportsHall,hallSide} from './civic-hall.js'
import {districtLamps} from './district-ground.js'
import {stageRear,cheekRail} from './civic-stage.js'
import {districtLights} from './district-lights.js'
import {districtShops} from './district-shops.js'
// The local axes follow the BKC entrance, with +V towards II ulica.
// Source photographs, placement assumptions and limitations are recorded in culture.md.
const X=-167.55,Z=-683.49,A=.585,C=Math.cos(A),S=Math.sin(A)
const world=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
const local=(x,z)=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S]
const [hu,hv]=local(-144,-755),ha=.543-A
// Survey52 a06/a10/a18. Stage origin is the curtain, 5.88 m from
// the rear threshold. See park-survey.py for the ground-ray estimates.
// A second, larger footprint of the measured roughness scan breaks up
// repetitions. Use the elevation UVs for run-off, independent of the viewer.
function facadeWear(m,k){
 if(!m.roughnessMap)return
 const before=m.onBeforeCompile,id=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>id+'-rainfall-'+k
 m.onBeforeCompile=(s,r)=>{
  before.call(m,s,r)
  if(!s.vertexShader)return
  s.vertexShader='varying vec2 civicElevation;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    civicElevation=vec2(position.y,1.-abs(normal.y));`)
  s.fragmentShader='varying vec2 civicElevation;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   {
    vec2 st=vRoughnessMapUv;
    float wash=texture2D(roughnessMap,mat2(.177,.091,-.091,.177)*st+vec2(.2,.51)).g;
    float runs=texture2D(roughnessMap,st*vec2(1.74,.14)+vec2(.67,.31)).g;
    float upWall=smoothstep(.55,.98,civicElevation.y);
    float foot=upWall*(1.-smoothstep(.04,.88+.53*wash,civicElevation.x+${k===9?'.463':'.0'}));
    float streak=upWall*clamp((wash-runs)*2.,-.38,.54);
    float weather=foot*(.085+.18*runs)+.092*streak;
    diffuseColor.rgb*=vec3(1.)-vec3(.87,1.,1.16)*weather;
    roughnessFactor=clamp(roughnessFactor+weather*.28,.12,1.);
   }`)
 }
}

export const stageU=37,stageV=-55.5
const seatStart=11.75,tread=1.18,step=.394,rows=7,end=seatStart+tread*rows
const angle=.684,stageFloor=.89,plaza=.183
// Outside the left bridge as seen from the path behind the seating.
// Both side stairs meet the curved deck with four equal risers.
const deckEdge=7.442,sideAngle=.733,sideSpan=.094,run=.334,riser=(stageFloor-plaza)/4
// The sides of the finished footway follow the splay of the two
// auditorium walls. The same footprint clips planting and player support.
const outerWalk=22.68
export const stageRim=Array.from({length:49},(_,i)=>{
 const a=angle*(1-i/24),r=outerWalk-.02
 return [stageU+r*Math.cos(a),stageV+r*Math.sin(a)]
})
function cheek(d,r,t){
 return [stageU+r*Math.cos(angle)-t*Math.sin(angle),stageV+d*(r*Math.sin(angle)+t*Math.cos(angle))]
}
const apron=[[-5.88,2.8],[0,6.4],[4.2,8.04],[10,10.5],[outerWalk*Math.cos(angle),outerWalk*Math.sin(angle)]]
// Footway to the sawmill starts at the actual sloping edge of the apron.
export function stageEdge(u){
 const x=u-stageU
 for(let i=1;i<apron.length;i++){
  const [a,b]=apron[i-1],[c,d]=apron[i]
  if(x<=c)return stageV+b+(x-a)*(d-b)/(c-a)
 }
 return stageV+Math.sqrt(Math.max(0,outerWalk**2-x*x))
}
function onApron(u,v){
 const z=u-stageU,x=Math.abs(v-stageV)
 if(z<apron[0][0]||z>outerWalk||x>apron.at(-1)[1])return false
 for(let i=1;i<apron.length;i++){
  const [h,r]=apron[i],[a,w]=apron[i-1]
  if(z<=h)return x<=w+(r-w)*(z-a)/(h-a)
 }
 return z*z+x*x<=outerWalk*outerWalk
}
const bridgeAngle=.562
const bridgePoint=(r,a=bridgeAngle)=>[stageU+Math.cos(a)*r,stageV+Math.sin(a)*r]
const prepared=new WeakSet()
// Contained between mapped footways behind Hotel Konjuh.
function site(x,z,a,w,d){
 const c=Math.cos(a),s=Math.sin(a)
 return {x,z,a,w,d,at:(u,v)=>[x+c*u-s*v,z+s*u+c*v],
  inside:(X,Z,p=0)=>Math.abs(c*(X-x)+s*(Z-z))<=w+p&&Math.abs(c*(Z-z)-s*(X-x))<=d+p}
}
const gym=site(-22.4,-631,-.243,9.35,7.6),football=site(-51,-626,-.275,8.05,12.55),tennis=site(-46.65,-592.5,-.36,9.9,15.45)
const basket=site(19.5,-662.5,-.609,6.65,7.1)
const fields=[gym,football,tennis,basket]
export const parkFields={gym,football,tennis,basket}
// The Gater stands in the garden beside the amphitheatre (Drone 07:12).
export const sawU=39.25,sawV=-33.25,sawA=.24
export function sawPoint(u,v){
 return [sawU+u*Math.cos(sawA)-v*Math.sin(sawA),sawV+v*Math.cos(sawA)+u*Math.sin(sawA)]
}
function sawHeight(u,v){
 const x=Math.abs((u-sawU)*Math.cos(sawA)+(v-sawV)*Math.sin(sawA))
 const z=Math.abs((v-sawV)*Math.cos(sawA)-(u-sawU)*Math.sin(sawA))
 for(let i=2;i>=0;i--)if(x<3.6-.44*i&&z<3.6-.47*i)return .1895+.147*i
 return 0
}
// Visitor entrance on the short projecting end, facing the road across
// from the park. Coordinates below are relative to the hall canopy.
// The entrance return shares the long wall's line and the glass stays on its surveyed plane.
const hallTurn=ha-Math.PI/2
const glassOffset=.481,lip=glassOffset+1.91
const endAt=(x,z)=>[32.529+z-glassOffset,hallSide-5.972-x]
export const hallPoint=(l,w)=>[hu+l*Math.cos(ha)-w*Math.sin(ha),hv+l*Math.sin(ha)+w*Math.cos(ha)]
const [doorU,doorV]=hallPoint(...endAt(0,0))
const [wingU,wingV]=hallPoint(25.623,-5.45)
export const lobby=(x,z)=>[doorU+x*Math.cos(hallTurn)-z*Math.sin(hallTurn),doorV+x*Math.sin(hallTurn)+z*Math.cos(hallTurn)]
// Keep the projections disjoint. Exact duplicate aprons shimmer in the
// distance, and a curb across the mouth of a joining path closes access.
export const civicSlabs=[
 [7.508,14.8825,4.95,13.345],[15.45,9.48,10.934,2.54],
 [4.94,-52.885,5.76,5.03],[10.97,-51.59,6.3,2.42],
 [30.21,-33.25,12.76,2.15],
 [0,4.11,41.98,8.2],[4.5,-57.469,18.94,4.143]
]
// Street face of OSM 198669879, corners 5 and 6 in the survey.
const library=site(-47.57602,-27.98754,Math.atan2(14.63836,.84357),7.48,0)
const bowls=[-6.818,-3.156,-1.551,1.519,3.65,5.889]
const libraryPad=site(...library.at(0,1.5),library.a,7.48,1.57)
// u, v, turn (pi/2 looks west), 1 with a bin. The first two are in the photo of
// 2025. The others stand on the edge of the paving round the old saw and along
// the back walk: their places are an estimate, none narrows a walk below 2.2 m.
export const stageSeats=[[25.87,-60.82,Math.PI/2,1],[25.94,-49.42,Math.PI/2,1],
 [24.66,-73.15,Math.PI/2,0],[26.12,-44.55,Math.PI/2,0],
 [36.55,-38.4,0,0],[42.95,-36.45,0,0],[34.02,-30.65,-Math.PI/2,1],[44.02,-32.3,Math.PI/2,0]]
// Survey52 b15, b17, b18. Island at the last bay, two signs set back
// from the dropped kerb. These dimensions are estimated from parked cars.
export const adenIsland=[[21.18,14.52],[23.61,14.52],[24.03,14.68],[24.35,15.05],
 [24.48,15.64],[24.48,18.57],[24.31,19.05],[23.91,19.36],[21.18,19.36]]
const adenPosts=[[23.56,15.25],[23.86,18.83]]
const cinemaU=-8.35,cinemaV=-44.024
function path(u,v){
 if(libraryPad.inside(u,v))return true
 for(const [x,z,w,d] of civicSlabs)if(Math.abs(u-x)<w/2&&Math.abs(v-z)<d/2)return true
 if(onApron(u,v))return true
 return sawHeight(u,v)>0||(u>-21&&u<21&&v>-1&&v<8.3)||(u>-5&&u<14&&v>-60&&v<-55.15)
}
export function prepareCulture(D){
 if(prepared.has(D))return
 prepared.add(D)
 let id=-9000900
 function solid(points){D.blocks.push([points.map(([u,v])=>world(u,v)),id--])}
 registerRow(D,world,solid)
 solid(yardRing)
 for(const point of adenPosts)D.circles.push([...world(...point),.104])
 for(const [u,v] of [...parkPosts,[68.75,-73.48]])D.circles.push([...world(u,v),u>60?.397:.113])
 for(const s of [-1,1])D.circles.push([...world(stageU+7.96,stageV+s*8.93),.12])
 solid([sawPoint(-1.69,-1),sawPoint(1.69,-1),sawPoint(1.69,1),sawPoint(-1.69,1)])
 for(const d of [-1,1])D.circles.push([...world(...lobby(d*4.837,1.914)),.302])
 for(const [u,v,turn,bin] of stageSeats){
  const [x,z]=turn?[.29,.94]:[.94,.29]
  solid([[u-x,v-z],[u+x,v-z],[u+x,v+z],[u-x,v+z]])
  if(bin)D.circles.push([...world(u,v+1.34*Math.sin(turn)),.235])
 }
 // Landing, steps and ramp at the door of the tower, and the street lamps.
 solid([[48.32,-85.61],[48.12,-83.94],[53.33,-83.3],[57.31,-82.94],[59.27,-83.11],[59.41,-84.27]])
 for(const [u,v] of districtLamps)D.circles.push([...world(u,v),.13])
 // Keep the deck, forecourt, stands and all three stair aisles traversable.
 for(let j=0;j<16;j++){
  const l=-angle+2*angle*j/16,r=l+2*angle/16
  solid([bridgePoint(end-.04,l),bridgePoint(end-.04,r),bridgePoint(20.53,r),bridgePoint(20.53,l)])
 }
 for(const d of [-1,1]){
  solid([cheek(d,seatStart,0),cheek(d,end+.302,0),cheek(d,end+.302,.236),cheek(d,seatStart,.236)])
 }
 solid([[-5.88,-1.81],[-5.88,1.81],[0,4.15],[0,-4.15]].map(([u,v])=>[stageU+u,stageV+v]))
 const hall=D.blocks.find(([,key])=>key===238953628)
 if(hall)hall[0]=[[-27.95,hallSide],[-27.95,-16.696],[25.55,-16.696],[25.55,hallSide-11.944],endAt(5.972,glassOffset),endAt(-5.972,glassOffset)].map(p=>world(...hallPoint(...p)))
 for(const d of [-1,1]){
  D.circles.push([...world(cinemaU+d*1.608,cinemaV-1.407),.182])
 }
 // Window boxes of the shop stand .65 m in front of the wall, the posts of
 // the canopy .9 m. The bay of the door stays open to its threshold.
 for(const u of adenPostU)D.circles.push([...world(u,.89),.07])
 for(const [a,b] of [[-7.05,7.05],[13.85,20.9]])solid([[a,-.025],[b,-.025],[b,.66],[a,.66]])
 const west=(x,z)=>world(...library.at(x,z))
 for(const x of bowls)D.circles.push([...west(x,2.486),.347])
 for(const x of [-4.702,-1.926,1.926,4.702])D.circles.push([...west(x,1.225),.478])
 for(const u of [-5,0,5])for(const v of [-3.7,3.5]){
  for(const x of [-1,1])for(const z of [-.55,.55])D.circles.push([...gym.at(u+x,v+z),.094])
 }
 for(const d of [-1,1]){
  D.circles.push([...tennis.at(d*6.32,0),.072])
  for(const x of [-1.5,1.5])D.circles.push([...football.at(x,d*11.9),.065])
 }
 D.circles.push([...basket.at(0,-6.6),.12])
 for(let j=-4;j<=4;j++)D.circles.push([...basket.at(-7.76,j*1.06),1.02])
 for(let j=-2;j<=2;j++)D.circles.push([...basket.at(j*2.76,7.33),.23])
 D.trees=D.trees.filter(([x,z])=>!fields.some(f=>f.inside(x,z,.75))&&!path(...local(x,z)))
}
// district.py emits a separate set of complete chunks for each landmark.
// Keeping fractions of these walls exposed old windows, cut roof panels
// and projected signs. Reject every mixed or adjoining city chunk.
function retire({chunks,mats}){
 const affected=new Set(['stone','charcoal','glass','vitrine','skyglass','screen','districtSign','ivoryStone','silver','metal','trim','flat'].map(k=>mats[k]))
 const ca=Math.cos(ha),sa=Math.sin(ha)
 for(const [mesh,sphere] of chunks){
  if(!affected.has(mesh.material)||Math.hypot(sphere.center.x+153,sphere.center.z+716)>sphere.radius+84)continue
  const p=mesh.geometry.attributes.position.array
  let bkc=true,hall=true
  for(let j=0;j<p.length&&(bkc||hall);j+=3){
   const [u,v]=local(p[j],p[j+2])
   const l=(u-hu)*ca+(v-hv)*sa,r=(v-hv)*ca-(u-hu)*sa
   bkc&&=u>=-48.3&&u<=21.1&&v>=-44.5&&v<=3.6
   hall&&=l>=-28.4&&l<=33.1&&r>=-17.2&&r<=16.4
  }
  if(!(bkc||hall))continue
  mesh.userData.replaced=true
  mesh.visible=false
  mesh.geometry.setDrawRange(0,0)
 }
 // The mapped playing field from before the open-air stage lies 8 cm above
 // the terrain and showed as a bright wedge in the lawn beside the stands.
 const field=mats.pitch
 for(const [mesh,sphere] of field?chunks:[]){
  if(mesh.material!==field||Math.hypot(sphere.center.x+102,sphere.center.z+700)>sphere.radius+40)continue
  const g=mesh.geometry,p=g.attributes.position,idx=g.index?.array,n=idx?.length??p.count,kept=[]
  for(let i=0;i<n;i+=3){
   const q=[0,1,2].map(k=>idx?idx[i+k]:i+k),mean=f=>(f(q[0])+f(q[1])+f(q[2]))/3
   const [u,v]=local(mean(k=>p.getX(k)),mean(k=>p.getZ(k)))
   if(!(u>34&&u<56&&v>-57&&v<-43))kept.push(...q)
  }
  if(kept.length<n)g.setIndex(kept)
 }
}
// Fingerprint of the placements in one instance batch. A shading bake that
// belongs to another set of parts is ignored instead of laid over them.
export function civicHash(batch){
 let h=2166136261
 for(const [m] of batch.data)for(let i=0;i<15;i++)h=Math.imul(h^Math.round(m.elements[i]*1000),16777619)
 return (h>>>0).toString(36)
}
// The export records exact BKC batch identities, including the distance
// group. Rebuild everything on a different or incomplete release.
function tileBatches(city){
 const facts=city.facts,ids=facts?.rest?.['district-kit']
 if(!city.tileFacades||globalThis.bakeStart||!ids||facts.source!==civicTiles.source||
    tileHash(JSON.stringify(ids))!==civicTiles.stamp)return null
 return city.drawnRows?.('district-kit',Object.values(civicTiles.rows))?civicTiles.rows:null
}

export function culture(city){return inTurns(city,cultureSteps(city))}
export function* cultureSteps(city){
 const {T,scene,D,ground}=city
 prepareCulture(D);retire(city)
 yield
 const lm=landmarkKit(city);centreHero(city,lm)
 yield
 try{landmarkSites(city,lm)}catch(e){console.error('[civic]',e)}
 yield
 // Only static panel and instance writers can rest. Keep the lights, signs,
 // physical surfaces and animated details in both paths.
 const baked=!city.captureCivic&&city.facts?.whole?.includes('culture')&&city.leaves?.('culture','BKC panels')
 const portals=[],places=[],pi=Math.PI,body=new T.Group(),detail=new T.Group(),batches=new Map(),panels=new Map()
 const steel=0x505a5b,alum=0xa7ada9,dark=0x222d32,white=0xeae5d9,ivory=0xd8d4c9
 const brick=0xb76450,orange=0xe17c4e,ink=0x1a2028
 const base=ground(X,Z),theatre=ground(-144,-755)-base,stage=ground(...world(stageU,stageV))-base
 const levels=fields.map(f=>Math.max(...[-1,0,1].flatMap(i=>[-1,0,1].map(j=>ground(...f.at(i*f.w,j*f.d)))))+.16)
 const grass=levels[0]-base-.229
 for(const g of [body,detail]){
  g.name=g===body?'BKC · Gradska dvorana · Ljetna scena':'BKC · detalji'
  g.position.set(X,base,Z);g.rotation.y=-A;scene.add(g)
 }
 function view(name,u,v,x,z,pitch=0){
  places.push([name,...world(u,v),A+Math.atan2(x-u,v-z),pitch])
 }
 const kinds=['masonry','metal','shopGlass','paved','wood','light','castConcrete','foldedZinc','mineralWall','paintedCladding','clayRoof']
 const interiorLights=[]
 const mat=k=>{
  if(k===11){
   // The actual lobby sits behind a thin dielectric pane. Prevent the
   // city-wide office-window shader from drawing a second room on it.
   const glass=new T.MeshPhysicalMaterial({transparent:true,opacity:.24,depthWrite:false,roughness:.095,metalness:0,ior:1.5,envMapIntensity:1.33})
   glass.userData.cityFinish='foyerGlass'
   glass.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     diffuseColor.a=mix(opacity,.82,pow(1.-facing,4.));
     outgoingLight+=.85*reflectedLight.indirectSpecular;
     #include <opaque_fragment>`)
   }
   glass.customProgramCacheKey=()=> 'foyerGlass-v1'
   return glass
  }
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:[.83,.39,.125,.94,.58,.37,.97,.46,.92,1,.89][k],metalness:[0,.53,0,0,.05,.02,0,.63,0,.09,0][k]})
  m.userData.cityFinish=kinds[k]
  if(k===10&&clay){
   m.map=clay.col;m.normalMap=clay.nor;m.roughnessMap=clay.arm
   m.normalScale.setScalar(.72)
   // The clay scan is red. Preserve its joint contrast without
   // staining the dark tiles on the villa and adjacent shop row.
   m.customProgramCacheKey=()=> 'civic-clay-v1'
   m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     vec3 tileRGB=texture2D(map,vMapUv).rgb;
     float value=dot(tileRGB,vec3(.2126,.7152,.0722));
     diffuseColor.rgb*=clamp(value/.129,.31,1.92);
    `)
   }
  }
  if(k===8||k===9){
   const metal=k===9,scan=city.pbr?.maps(metal?'metal_painted':'plaster_white')
   if(scan){
    m.normalMap=scan.nor;m.roughnessMap=scan.arm
    m.normalScale.setScalar(metal?.11:.38)
    if(!metal){
     m.map=scan.col
     // Neutralise the average colour of the painted plaster scan.
     m.color.setRGB(2.43,2.71,2.84)
    }else{
     // Enamel is a dielectric finish. The raw scan has a glossy wet
     // response. Reserve a broad dry lobe even on its smoother patches.
     m.customProgramCacheKey=()=> 'civic-enamel-v1'
     m.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',
       '#include <roughnessmap_fragment>\n roughnessFactor=.36+.38*roughnessFactor;')
     }
    }
   }
  }
  if(k===4){
   const finish=city.pbr?.maps('wood_painted')
   if(finish){
    m.normalMap=finish.nor
    m.roughnessMap=finish.arm
    m.normalScale.setScalar(.31)
    m.roughness=.83
   }
  }
  if(k===6||k===7){
   // Neutralise the colour cast of the CC0 scans. The zinc sample is a
   // green factory wall, so use its relief and roughness only.
   const scan=city.pbr?.maps(k===6?'concrete_weathered':'metal_galvanized')
   if(scan){
    m.normalMap=scan.nor;m.roughnessMap=scan.arm
    m.normalScale.setScalar(k===6?.39:.12)
    if(k===6&&scan.col){
     m.map=scan.col
     m.customProgramCacheKey=()=> 'civic-precast-v2'
     m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 castAlbedo=texture2D(map,vMapUv).rgb;
       vec3 castGain=castAlbedo*vec3(4.07,4.45,5.36);
       diffuseColor.rgb*=clamp(mix(vec3(1.),castGain,.52),vec3(.56),vec3(1.33));
      `)
     }
    }
   }
  }
  // Reuse the city's plaster and stone texture sets. A column and a 25 m
  // lintel must not both display exactly one copy of the texture.
  const surface=k===0?'white_plaster_02':k===3?'concrete_pavers_02':null
  if(surface&&city.tex?.[surface]){
   m.map=city.tex[surface]
   m.roughnessMap=city.tex[surface+'_rough']||null
   m.normalMap=city.tex[surface+'_nor']||null
   m.normalScale.setScalar(k===0?.37:.67)
   m.color.setScalar(k===0?1.28:1.38)
   m.customProgramCacheKey=()=>surface+'-civic-metric'
   m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
     #ifdef USE_INSTANCING
      vec3 scaleC=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 pC=position*scaleC;
      vec2 xyC=abs(normal.y)>.5?pC.xz:(abs(normal.x)>.5?pC.zy:pC.xy);
      vec2 civicUV=(xyC+instanceMatrix[3].xz)*${k===0?'.486':'.385'};
      #ifdef USE_MAP
       vMapUv=civicUV;
      #endif
      #ifdef USE_ROUGHNESSMAP
       vRoughnessMapUv=civicUV;
      #endif
      #ifdef USE_NORMALMAP
       vNormalMapUv=civicUV;
      #endif
     #endif`)
   }
  }
  if(k===5){m.emissive.setHex(0x596eed);m.emissiveIntensity=.8}
  return m
 }
 const pavingScan=city.pbr?.maps('paver_grey'),clay=city.pbr?.maps('roof_tile_red')
 const scratch=new T.Object3D(),color=new T.Color(),boxGeo=new T.BoxGeometry(),tubeGeo=new T.CylinderGeometry(.5,.5,1,16)
 const up=new T.Vector3(0,1,0),vector=new T.Vector3()
 // Wide elevations need spatially varying contact at columns, window
 // reveals and the underside of flashings. Bake on a metric grid, shared
 // between adjacent quads, with independent normals at the six creases.
 function facade(tint,k){
  let p=panels.get(k)
  if(!p){
   p={k,near:false,verts:[],uv:[],colors:[],indices:[]}
   panels.set(k,p)
  }
  color.setHex(tint)
  const size=scratch.scale.toArray(),m=scratch.matrix.elements
  const inv=k===8?.5:1/3
  for(let axis=0;axis<3;axis++){
   const u=(axis+1)%3,v=(axis+2)%3
   const samples=i=>size[i]<2?1:Math.ceil(size[i]/1.17)
   const nx=samples(u),ny=samples(v)
   for(const side of [-1,1]){
    const start=p.verts.length/3
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
     const a=i/nx-.5,b=j/ny-.5
     for(let d=0;d<3;d++)p.verts.push(m[12+d]+m[4*axis+d]*side*.5+m[4*u+d]*a+m[4*v+d]*b)
     p.colors.push(color.r,color.g,color.b)
     // Texture axes follow the actual rotated elevation. Avoid resetting
     // the texture origin at each panel joint.
     const vertical=u===1
     const origin=t=>(m[t*4]*m[12]+m[t*4+1]*m[13]+m[t*4+2]*m[14])/size[t]
     const U=origin(u)+a*size[u],V=origin(v)+b*size[v]
     p.uv.push((vertical?V:U)*inv,(vertical?U:V)*inv)
     if(i&&j){
      const r=start+i+j*(nx+1),l=r-1,q=r-nx-1,s=q-1
      if(side>0)p.indices.push(s,q,r,s,r,l)
      else p.indices.push(s,r,q,s,l,r)
     }
    }
   }
  }
 }
 function add(tint,k,near,cylinder=false){
  if(baked&&k!==5)return
  if(!near&&!cylinder&&k===0&&scratch.scale.y>=2.3&&scratch.scale.y<=11&&
     Math.max(scratch.scale.x,scratch.scale.z)>4.6&&Math.min(scratch.scale.x,scratch.scale.z)<2.4&&
     scratch.position.x>=-49&&((scratch.position.x<=22&&scratch.position.z<6)||(scratch.position.x<=46&&scratch.position.z>31))&&
     tint!==0x182428&&tint!==0x222d32){
   scratch.updateMatrix()
   facade(tint,scratch.position.z< -57?9:8)
   return
  }
  const key=k===11?51:k+(near?10:0)+(cylinder?20:0)
  if(!batches.has(key))batches.set(key,{k,near,cylinder,data:[]})
  scratch.updateMatrix()
  batches.get(key).data.push([scratch.matrix.clone(),tint])
 }
 function polygon(tint,pts,k=0,near=false){
  if(baked&&k!==5)return
  const key=k===10?40:k+(near?10:0)
  if(!panels.has(key))panels.set(key,{k,near,verts:[],colors:[],uv:[]})
  const p=panels.get(key)
  color.setHex(tint)
  const [a,b,c]=pts
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]
  const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
  const nx=Math.abs(uy*vz-uz*vy),ny=Math.abs(uz*vx-ux*vz),nz=Math.abs(ux*vy-uy*vx)
  // Measure tile spacing along the pitch, parallel to each eave.
  const len=k===10?Math.hypot(ux,uz):1
  const length=k===10?Math.hypot(ux*vz-uz*vx,len*vy)/len:1
  const pitch=clay?.size||2.5
  const tile=k===3?1/(pavingScan?.size||1.8):k>=6?1/3:.49
  const push=([x,y,z])=>{
   p.verts.push(x,y,z);p.colors.push(color.r,color.g,color.b)
   // A horizontal UV projection on a riser has zero area. Project the
   // whole face on its dominant plane to preserve texel density.
   // The grain follows the bend of each board rather than the park axes.
   if(k===10){
    const along=((x-a[0])*ux+(z-a[2])*uz)/len
    p.uv.push(along/pitch,(a[1]-y)*length/(vy*pitch))
   }else if(k===4){
    const radius=Math.hypot(x-stageU,z-stageV)
    p.uv.push(radius*Math.atan2(z-stageV,x-stageU)/1.8,radius/.55)
   }else if(ny>=nx&&ny>=nz)p.uv.push(x*tile,z*tile)
   else p.uv.push((nx>=nz?z:x)*tile,y*tile)
  }
  for(let i=1;i<pts.length-1;i++){push(pts[0]);push(pts[i]);push(pts[i+1])}
 }
 // A single atlas for the signs, theatre posters and painted memorial.
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1024
 const ctx=canvas.getContext('2d'),labels=[],uv=[]
 paintAtlas(ctx)
 function frame(u=0,v=0,a=0,b=0){
  const c=Math.cos(a),s=Math.sin(a)
  function pt(x,y,z){return [u+c*x-s*z,y+b,v+s*x+c*z]}
  function box(t,x,y,z,w,h,d,k=0,near=false,r=0,p=0,roll=0){
   scratch.position.set(...pt(x,y,z));scratch.rotation.set(p,-a-r,roll,'YXZ')
   scratch.scale.set(w,h,d);add(t,k,near)
  }
  function pipe(t,P,Q,d,k=1,near=true){
   const i=pt(...P),j=pt(...Q)
   vector.set(j[0]-i[0],j[1]-i[1],j[2]-i[2])
   scratch.position.set((i[0]+j[0])/2,(i[1]+j[1])/2,(i[2]+j[2])/2)
   scratch.scale.set(d,vector.length(),d)
   scratch.quaternion.setFromUnitVectors(up,vector.normalize())
   add(t,k,near,true)
  }
  function face(t,points,k=0,near=false){polygon(t,points.map(p=>pt(...p)),k,near)}
  function sign([i,j,w,h],x,y,z,width,height){
   for(const [l,m] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    labels.push(...pt(x+width*(l-.5),y+height*(m-.5),z))
    uv.push((i+1+l*(w-2))/2048,1-(j+1+(1-m)*(h-2))/1024)
   }
  }
  return {box,pipe,face,sign,pt}
 }
 // Solid parts with bevels, reveals and authored wear, shared by the whole
 // district. The atlas print of this file can be laid on any frame of it.
 const kit=districtKit(city,'BKC',baked?tileBatches(city):null)
 function signOn(pt,[i,j,w,h],x,y,z,width,height){
  for(const [l,m] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   labels.push(...pt(x+width*(l-.5),y+height*(m-.5),z))
   uv.push((i+1+l*(w-2))/2048,1-(j+1+(1-m)*(h-2))/1024)
  }
 }
 function bench(f,x,z){
  const {box:b}=f
  for(const i of [-1,1]){
   b(dark,x+i*.72,.433,z,.086,.472,.51,1,true)
   b(steel,x+i*.72,.76,z-.217,.059,.716,.067,1,true)
  }
  for(let i=0;i<4;i++)b(0x966849,x,.702,z-.183+i*.122,1.86,.068,.11,4,true)
  for(let i=0;i<3;i++)b(0xaa7852,x,.843+i*.116,z-.168,1.86,.099,.048,4,true)
 }
 function glazing(f,x,y,z,w,h,n,doors=false,trim=steel){
  const b=f.box
  b(0x182428,x,y,z,w+.138,h+.138,.104)
  for(let i=0;i<n;i++){
   const dx=w/n,u=x-w*.5+(i+.5)*dx
   b([0x42565a,0x354951,0x46585c,0x31464b][(i+Math.abs(Math.round(x*7)))%4],u,y,z+.073,dx-.035,h-.015,.062,2)
   b(trim,u-dx/2,y,z+.141,.052,h,.123,1,true)
   if(doors&&(n===2||i===1||i===2)){
    b(alum,u,y-h*.5+.105,z+.134,dx-.029,.195,.081,1,true)
    const a=u+(i<n/2?.32:-.32)*dx
    for(const h of [1.15,1.605])b(0xc7d2c6,u,h,z+.111,dx-.12,.038,.009,0,true)
    f.pipe(white,[a,.979,z+.24],[a,1.64,z+.24],.042)
    for(const h of [1.017,1.602])f.pipe(alum,[a,h,z+.141],[a,h,z+.247],.031)
   }
  }
  for(const dy of [-h/2,h/2,h*(doors?.19:.153)])b(trim,x,y+dy,z+.13,w+.084,.064,.138,1,true)
  b(trim,x+w*.5,y,z+.141,.052,h,.123,1,true)
  b(alum,x,y-h*.5-.064,z+.151,w+.2,.065,.26,1,true)
 }
 function pathSlab(u,v,w,d,project=null){
  const f=frame(),x0=u-w/2,z0=v-d/2,m=Math.ceil(w/2),n=Math.ceil(d/2)
  function p(i,j){
   const x=x0+i*w/m,z=z0+j*d/n
   const [a,b]=project?project(x,z):[x,z]
   return [a,ground(...world(a,b))-base+plaza,b]
  }
  for(let i=0;i<m;i++)for(let j=0;j<n;j++)
   f.face([0xe3dfda,0xe6e3dc,0xe8e5e1,0xe0ddd7][(i*5+j*3)%4],[p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j)],3)
 }
 const sawFrame=frame(sawU,sawV,sawA,ground(...world(sawU,sawV))-base+.026)
 gater(sawFrame,T,body)
 {
  // Rust washed out of the wheels, the plaque of 1904, dirt in the corners.
  const F=kit.frame(sawFrame.pt)
  for(const [a,b,y0,y1,z] of [[-1.25,-.35,.5,1.16,.987],[.2,1.2,.42,1.16,.987]])F.mark('rust',a,b,y0,y1,z)
  F.box('sheet',0x3d3a33,0,.86,1.0,.78,.2,.03,{bevel:.006});F.mark('plate',-.375,.375,.768,.952,1.0165)
  F.stain('rust',[-1.1,.472,1.0],[-.3,.472,1.0],[-.3,.472,2.5],[-1.1,.472,2.5]);F.stain('rust',[.3,.472,1.0],[1.3,.472,1.0],[1.3,.472,2.3],[.3,.472,2.3])
  for(const [i,h] of [.177,.324].entries()){const w=3.6-.44*i,d=3.6-.47*i;F.mark('foot2',-w,w,h-.147,h,d+.002);F.stain('pond',[-w,h+.004,d],[w,h+.004,d],[w,h+.004,d-.46],[-w,h+.004,d-.46],{near:true})}
  F.stain('leaves',[-2.6,.474,2.5],[-.9,.474,2.5],[-.9,.474,1.5],[-2.6,.474,1.5],{near:true})
 }
 view('Stari gater',31.31,-28.69,sawU,sawV,.17)
 view('Bosanski kulturni centar',-64,-26,-47.57,-28,.093)
 // park-layout clips the public footways to the same road and lawn
 // boundaries. Only the inlaid drains and fittings are separate meshes.
 for(const [u,v] of [[-3,7.45],[13,7.45],[1,-56.6],[11,-56.6],[15.32,-60.22]]){
  // Let into the paving, whose surface lies .183 above grade: the bars stand
  // out by ten millimetres, not by the thickness of a door mat.
  const y=ground(...world(u,v))-base+.182,f=frame(u,v,0,y)
  f.box(0x3a3a39,0,0,0,1.24,.012,.32,1)
  for(let i=-12;i<=12;i++)f.box(0x6a6a66,i*.048,.008,0,.022,.006,.297,1,true)
 }
 for(let i=0;i<5;i++){
  const f=frame(-3.4-i*.86,6.07,0,ground(...world(-3.4-i*.86,6.07))-base+.18)
  for(const z of [-.38,.38])f.pipe(steel,[0,0,z],[0,.83,z],.056)
  f.pipe(steel,[0,.83,-.38],[0,.83,.38],.056)
 }
 // Door widths follow the opening casements. Recessed mats mark each sill.
 function threshold(u,v,w,angle=0){
  const {box:b}=frame(u,v,angle,ground(...world(u,v))-base+plaza)
  b(alum,0,.008,0,w,.016,1.218,1)
  b(0x444442,0,.021,0,w-.083,.012,1.134,3)
  for(let i=-6;i<=6;i++)b(0x656560,0,.031,.081*i,w-.102,.008,.026,1,true)
 }
 threshold(...lobby(0,1.427),5.882,hallTurn)
 for(const [u,v] of [[-1.84,6.42],[16.7,6.42],[-1.74,-56.13],[11.51,-56.13]]){
  const {box:b}=frame(u,v,0,ground(...world(u,v))-base+plaza)
  b(steel,0,.395,0,.444,.79,.388,1)
  b(dark,0,.737,.197,.352,.111,.025,1,true)
  b(alum,0,.841,0,.501,.105,.43,1,true)
  for(let k=-3;k<=3;k++)b(0x926449,k*.058,.341,.203,.046,.557,.024,4,true)
 }
 yield
 // A flag of moving cloth (flags.js): top at the hoist and direction of the fly in the plan of its house.
 const raise=([a,y,b],[da,db],w,h,name,point=(u,v)=>[u,v])=>{
  const [u,v]=point(a,b),[U,V]=point(a+da,b+db)
  clothFlag({T,scene},body,{at:[u,y,v],yaw:Math.atan2(v-V,U-u),w,h,name}).userData.street=true
 }
 yield
 // Bosanski kulturni centar. Two storeys wrap a taller fly tower.
 let libraryWall,shopNames
 {
  const f=frame(),{box:b,pipe:q,sign}=f
  const chalk=0xebe6cd,flashing=0x513836
  const p=D.blocks.find(t=>t[1]===198669879)[0].map(t=>local(...t))
  function edge(i){
   const [a,b]=p[i],[x,z]=p[(i+1)%p.length]
   return [frame((x+a)*.5,(z+b)*.5,Math.atan2(b-z,a-x)),Math.hypot(a-x,b-z)]
  }
  // Roof, rear wall, street front and shop are solid geometry of the kit.
  yield* bkcSteps({kit,sign:signOn,ground,world,base,plan:p,T,flag:raise})
  yield
  const [[pu,pv],[lu,lv]]=adenPosts
  const parking=frame(pu,pv,-1.175,ground(...world(pu,pv))-base+.187)
  parking.pipe(alum,[0,-.192,0],[0,2.19,0],.067,1,false)
  parking.box(0xe0e1dc,0,1.977,0,.773,.758,.043,1)
  parking.box(0xe0e1dc,0,1.394,0,.773,.332,.041,1)
  parking.sign([0,516,320,320],0,1.977,.025,.735,.721)
  parking.sign([0,848,320,132],0,1.394,.025,.743,.298)
  const pole=frame(lu,lv,0,ground(...world(lu,lv))-base+.187)
  pole.pipe(0x706d61,[0,-.19,0],[0,7.84,0],.143,1,false)
  for(const h of [.24,3.1,4.87,6.57,7.65])pole.pipe(steel,[0,h,0],[0,h+.069,0],.178)
  pole.pipe(steel,[0,7.61,0],[0,7.95,.332],.078,1,false)
  pole.pipe(steel,[0,7.95,.332],[0,8.22,2.047],.069,1,false)
  pole.box(0x505351,0,8.239,2.272,.308,.123,.733,1)
  pole.box(0xe0ddd3,0,8.169,2.38,.251,.03,.471,1,true)
  const cinemaY=ground(...world(cinemaU,cinemaV-3.016))-base
  // Public entrance. The parking polygon (238961499) follows the 14.66 m
  // library elevation. The city LNOB report, page 23, figure 5, shows the
  // projecting white upper floor, ribbon windows, columns and bowl planters.
  const [publicWall,span]=edge(5),pb=publicWall.box
  libraryWall=publicWall
  portals.push([publicWall.pt(0,0,0),publicWall.pt(1,0,0),span])
  yield* foyerSteps(publicWall,false,kit)
  yield
  for(const d of [-1,1])pb(0xe9e8e2,d*7.084,1.546,0,.51,3.686,.33)
  pb(0xdddcd7,0,5.478,.851,span+.016,4.14,1.801)
  pb(0xb4b2a8,0,3.389,.948,span,.102,1.784)
  pb(0x42494e,0,7.566,.826,span+.128,.14,2.096,1)
  for(let i=-2;i<=2;i++){
   const x=i*2.735
   glazing(publicWall,x,6.44,1.812,2.439,.875,2,false,0xd7d8d0)
   pb(0x5a6060,x,3.293,.992,.46,.045,.274,1,true)
   pb(0xffedc4,x,3.259,.992,.366,.034,.202,0,true)
  }
  for(const s of [-1,1]){
   pb(0x4b5156,s*6.77,5.478,1.773,.992,4.151,.251,1)
   pb(0x687178,s*7.262,5.478,.944,.157,4.161,1.904,1)
   for(const x of [1.926,4.702]){
    pb(0x343a40,s*x,1.748,1.225,.782,3.318,.69,1)
    pb(steel,s*x,.287,1.225,.827,.303,.726,1,true)
    for(let i=1;i<5;i++)pb(0x232931,s*x,.213+.607*i,1.574,.778,.012,.018,1,true)
   }
  }
  pb(0x656966,0,4.521,1.869,6.82,1.07,.206,1)
  publicWall.sign([0,328,1024,164],0,4.521,1.982,6.784,1.047)
  for(const x of [-5.47,0]){
   const [u,,v]=publicWall.pt(x,0,1.169)
   threshold(u,v,1.976,Math.atan2(p[5][1]-p[6][1],p[5][0]-p[6][0]))
  }
  // Keep the whole footprint (including the outer two planters) on
  // the 3.14 m apron, parallel to the ribbon windows and the door sills.
  pathSlab(0,0,libraryPad.w*2,libraryPad.d*2,libraryPad.at)
  for(let i=0;i<15;i++){
   const x=(i-7)*.993,[u,v]=library.at(x,3)
   pb(i%3?0xc5c4bd:0xbab9b2,x,ground(...world(u,v))-base+.133,3,.984,.122,.139,6,true)
  }
  for(const x of bowls){
   yield
   const [u,,v]=publicWall.pt(x,0,2.486),y=ground(...world(u,v))-base+plaza
   pb(0x38775b,x,y+.146,2.486,.607,.292,.607)
   pb(0x417e60,x,y+.304,2.486,.635,.044,.635)
   publicWall.pipe(0x31674e,[x,y+.326,2.486],[x,y+.413,2.486],.241,0,false)
   // Cast yellow bowls on square green plinths in the municipal survey.
   const bowl=(a,r,h)=>[x+r*Math.cos(a),y+h,2.486+r*Math.sin(a)]
   const profile=[[.113,.39],[.24,.454],[.32,.564],[.341,.584],[.341,.614],[.301,.614],[.28,.568]]
   for(let i=0;i<22;i++){
    const a=2*pi*i/22,c=2*pi*(i+1)/22
    for(let j=1;j<profile.length;j++){
     const l=profile[j-1],r=profile[j]
     publicWall.face([0,0xab812e,0xe1b740,0xc5952a,0xedc651,0xebc667,0xc5a253][j],
      [bowl(a,...l),bowl(c,...l),bowl(c,...r),bowl(a,...r)],6)
    }
    publicWall.face(0x554330,[bowl(a,.282,.572),bowl(c,.282,.572),bowl(0,0,.591)],0,true)
   }
   for(let i=0;i<11;i++){
    const a=i*2.4+x,r=.057+.15*(i%4)/3,h=.651+.045*Math.sin(i+x)
    const tip=bowl(a,r,h)
    publicWall.pipe(0x607743,bowl(a,r*.62,.577),tip,.009,0,true)
    for(const axis of [-1,1]){
     const mid=bowl(a+.45*axis,r+.033,h-.012)
     const leaf=bowl(a+.6*axis,r+.083,h-.064)
     publicWall.face(i%2?0x477344:0x68804b,[tip,mid,leaf,bowl(a,r+.042,h-.04)],0,true)
    }
   }
  }
  // Hall entrance on the pink wall below the fly tower, figure 6.
  // The roof and paired posts are visible from above at 07:20.
  const cinema=frame(cinemaU,cinemaV,-pi+.01,cinemaY)
  portals.push([cinema.pt(0,0,0),cinema.pt(1,0,0),3.827])
  for(let i=0;i<4;i++){
   const y=(i+1)*.15,h=y-.153,w=2.565-i*.259,l=3.023-i*.296
   const outline=[[-w,0],[-w,l-.711],[-w+.711,l],[w-.711,l],[w,l-.711],[w,0]]
   cinema.face(i%2?0xbcb8ae:0xc8c4ba,outline.map(([x,z])=>[x,y,z]),3)
   for(let j=1;j<outline.length;j++){
    const [x,z]=outline[j-1],[u,v]=outline[j]
    cinema.face(0x9f988b,[[x,h,z],[u,h,v],[u,y,v],[x,y,z]],3)
    cinema.face(0xd9d6cd,[[x,y-.026,z+.007],[u,y-.026,v+.007],[u,y+.001,v+.007],[x,y+.001,z+.007]],3)
   }
  }
  yield
  porch({kit,pt:cinema.pt})
 }
 yield
 // Gradska dvorana. The parking elevation is visible in Drone at 07:20.
 {
  const entry=frame(doorU,doorV,hallTurn,theatre)
  portals.push([entry.pt(0,0,0),entry.pt(1,0,0),10.16])
  yield* foyerSteps(entry,true,kit)
  yield
  sportsHall({kit,sign:signOn,point:hallPoint,endAt,lip,theatre,entry:entry.pt,flag:raise})
  yield
  const wings=frame(wingU,wingV,ha-pi/2,theatre)
  // Painted directly on the red panels. Keep the atlas surround clear.
  wings.sign([1024,430,1024,594],0,1.17,-.063,3.72,2)
  // The tribute below belongs to the open-air stage.
  try{
   districtLights({scene,world,base,entry,hallPoint,theatre,publicWall:libraryWall,level:frame(),shop:frame(0,0,0,ground(...world(0,1))-base)})
  }catch(e){console.error('[district]',e)}
  try{shopNames=districtShops(city)}catch(e){console.error('[district]',e)}
 }
 yield
 // Ljetna omladinska scena on the former playing field. Local +z faces the seats.
 // The 2025 event photo shows benches along the back walk outside
 // the access door. Keep their backs and bins out of the through route.
 for(const [u,v,turn,bin] of stageSeats){
  const y=ground(...world(u,v))-base+.163
  const seat=frame(u,v,turn,y)
  for(const x of [-.706,.706]){
   for(const z of [-.174,.165])seat.box(0x414847,x,.195,z,.063,.407,.056,1)
   seat.box(0x343a3a,x,.406,0,.058,.056,.488,1)
   seat.pipe(0x3b413e,[x,.39,-.178],[x,.845,-.268],.05,1,false)
  }
  for(let j=0;j<5;j++)seat.box(j%2?0x945e3f:0x9c6542,0,.449,j*.094-.178,1.864,.039,.086,4)
  for(let j=0;j<3;j++)seat.box(0x935f42,0,.589+j*.101,-.178-j*.021,1.864,.09,.033,4,false,0,.195)
  if(!bin)continue
  seat.pipe(0x41413a,[1.34,0,0],[1.34,.742,0],.369,1,false)
  seat.pipe(0x333632,[1.34,.74,0],[1.34,.8,0],.41,1,false)
  seat.pipe(0x171b18,[1.34,.795,0],[1.34,.804,0],.341,0,false)
  for(let i=0;i<14;i++){
   const a=i*pi/7
   seat.box(0x966743,1.34+.189*Math.sin(a),.403,.189*Math.cos(a),.071,.637,.026,4,true,-a)
  }
 }
 const st=frame(stageU,stageV,-pi/2,stage)
 yield
 // White render of the wedge house and the portal frame. Boxes of finish 0
 // take the streaked stone wear of the city, which turned them beige.
 const washOf=kit.frame(st.pt)
 const whitewash=(c,x,y,z,w,h,d,r=0)=>washOf.box('render',c,x,y,z,w,h,d,{bevel:.014,grid:1.3,rot:r?[0,r,0]:undefined})
 const polar=(r,y,a)=>[r*Math.sin(a),y,r*Math.cos(a)]
 function band(f,r0,r1,a0,a1,top,bottom,m,n,floor=3,outer=true){
  const count=Math.max(1,Math.ceil((a1-a0)*28))
  for(let i=0;i<count;i++){
   const a=a0+(a1-a0)*i/count,b=a0+(a1-a0)*(i+1)/count
   const p=polar(r0,top,a),q=polar(r0,top,b),s=polar(r1,top,b),t=polar(r1,top,a)
   f.face(m,[p,q,s,t],floor)
   f.face(n,[p,q,polar(r0,bottom,b),polar(r0,bottom,a)])
   if(outer)f.face(n,[t,s,polar(r1,bottom,b),polar(r1,bottom,a)])
  }
  for(const a of [a0,a1])f.face(n,[polar(r0,top,a),polar(r1,top,a),polar(r1,bottom,a),polar(r0,bottom,a)])
 }
 {
  const {box:b,pipe:q,face:wall}=st
  // Paved paths flank the tapered shell and merge into a single
  // concentric walk. The slab ends at the lawn, with a closed vertical edge.
  const edge=(a,c)=>{
   const low=p=>[p[0],-.13,p[2]]
   wall(0xa9a9a3,[a,c,low(c),low(a)],6)
  }
  for(let i=1;i<apron.length;i++){
   const [z,x]=apron[i-1],[Z,X]=apron[i]
   wall(0xeeeae2,[[-x,plaza,z],[-X,plaza,Z],[X,plaza,Z],[x,plaza,z]],3)
   for(const side of [-1,1])edge([side*x,plaza,z],[side*X,plaza,Z])
  }
  edge([-2.8,plaza,-5.88],[2.8,plaza,-5.88])
  const midpoint=[0,plaza,apron.at(-1)[0]]
  for(let i=0;i<48;i++){
   const a=polar(outerWalk,plaza,angle*(i/24-1)),c=polar(outerWalk,plaza,angle*((i+1)/24-1))
   wall(0xeeeae2,[midpoint,a,c],3)
   edge(a,c)
  }
  // The 2025 overhead view shows a continuous grey performance surface.
  // Lay it in radial strips with shared Cartesian UVs, without plank seams.
  b(0xdcd5c6,0,.389,-2.697,3.581,1.032,5.476)
  const front=x=>Math.sqrt(deckEdge**2-x*x),rear=x=>Math.max(0,(Math.abs(x)-4.097)*1.96)
  const xs=[-5.99,5.99,-4.097,4.097]
  for(let i=-35;i<=35;i++)xs.push(i*5.99/36)
  xs.sort((a,b)=>a-b)
  for(let i=1;i<xs.length;i++){
   const x=xs[i-1],y=xs[i],z=front(x),w=front(y)
   const column=(x,t)=>[x,stageFloor,rear(x)+(front(x)-rear(x))*t]
   for(let k=0;k<6;k++)wall(0x999b9e,[column(x,k/6),column(x,(k+1)/6),column(y,(k+1)/6),column(y,k/6)],6)
   wall(0xb6b7b6,[[x,.861,z],[y,.861,w],[y,.124,w],[x,.124,z]],6)
   // Folded lip and recessed shadow joint. Terminate at the stair risers.
   wall(0x6b6a69,[[x,.861,z],[y,.861,w],[y,.872,w],[x,.872,z]],1)
   wall(0xc5c5bf,[[x,.872,z],[y,.872,w],[y,.89,w],[x,.89,z]],1)
  }
  for(const d of [-1,1]){
   const x=4.097*d,z=5.99*d
   wall(ivory,[[x,stageFloor,0],[z,stageFloor,rear(z)],[z,.133,rear(z)],[x,.133,0]])
   const tilt=Math.atan2(5.523,2.267*d)
   whitewash(0xe9e7e0,d*2.952,2.148,-2.761,5.976,4.633,.244,tilt)
   whitewash(0xe9e7e0,d*3.755,2.587,.006,.747,3.882,.376)
   whitewash(0xe9e7e0,d*1.8,3.57,-5.617,.207,2.138,.244)
   const a=d*sideAngle-sideSpan,e=d*sideAngle+sideSpan
   for(let j=0;j<3;j++){
    const inner=deckEdge+j*run,outer=inner+run,level=stageFloor-(j+1)*riser
    // Overlap the underside of the curved deck slightly to close the seam.
    band(st,inner-(j?0:.016),outer,a,e,level,.138,0xe6e2d9,0xb7b5ae,6)
    band(st,outer-.053,outer-.018,a,e,level+.004,level-.002,0x8d887e,0x9e978b)
   }
  }
  b(white,0,4.514,-5.617,3.806,.274,.244)
  b(white,0,4.247,.021,8.112,.562,.437)
  b(ink,0,2.382,-.253,7.147,3.269,.154)
  // Continuous folded drape, hem and side returns. No open slits at
  // oblique pedestrian angles. The ripple amplitude grows toward the hem.
  const fold=(i,j)=>{
   const t=i/264,h=j/5,a=t*pi*72+.17*h+.31*Math.sin(17*t)
   return [(t-.5)*6.913,.93+3.06*h+.019*(1-h)*Math.sin(a),-.121+(.084-.019*h)*Math.sin(a)+.017*Math.sin(2*a)]
  }
  for(let i=0;i<264;i++){
   for(let j=0;j<5;j++)wall(i%19<3?0x282832:0x21212b,[fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1)],0)
  }
  b(0x3d4146,0,3.962,-.024,6.982,.082,.106,1)
  for(const side of [-1,1]){
   b(0x515354,side*3.477,2.414,-.026,.057,3.027,.111,1)
   for(let i=0;i<3;i++){
    const x=side*3.752,h=1.016+.965*i
    b(0xbcbab3,x,h,.198,.625,.016,.037,1,true)
    b(0x8a8c8a,x,h+.026,.215,.395,.011,.014,1,true)
   }
  }
  // Inset transom and side returns of the service entry on the park path.
  for(const side of [-1,1]){
   whitewash(0xe2e1db,side*1.116,1.389,-5.814,.59,2.45,.12)
   whitewash(0xe6e5df,side*1.517,1.38,-5.86,.13,2.44,.23)
   b(0x767b7c,side*1.564,1.32,-5.981,.04,2.32,.038,1,true)
  }
  // Restore the single access door at the narrow fly tower.
  whitewash(0xe9e7e0,0,2.238,-5.652,3.61,4.476,.222)
  b(0x404247,0,1.422,-5.778,1.46,2.725,.104,1)
  b(0x646a70,0,1.422,-5.84,1.31,2.615,.044,1)
  for(const side of [-1,1])b(0xbfc4c3,side*.703,1.44,-5.867,.058,2.695,.072,1)
  b(alum,-.455,1.181,-5.896,.214,.035,.07,1)
  b(0xcac5b6,0,.147,-5.907,1.67,.14,.46,6,true)
  stageRear({kit,pt:st.pt})
  // The memorial sits on the outside of the stands below the low left bridge.
  // The photographed paint and surrounding plaster share the actual outer
  // retaining surface. Continue a clean strip of the photographed plaster
  // across the remaining arc, with a narrow feather before the last pillar.
  const radius=end+.302,wallTop=plaza+rows*step+.52,wallH=wallTop-.133
  const panel=new T.PlaneGeometry(1,wallH,120,16)
  const uvM=panel.attributes.uv,xyz=panel.attributes.position,norm=panel.attributes.normal
  const relief=uvM.clone()
  for(let i=0;i<uvM.count;i++){
   const along=uvM.getX(i)*2*angle,t=1-uvM.getY(i),theta=bridgeAngle-angle+along
   xyz.setXYZ(i,radius*Math.sin(theta),xyz.getY(i),radius*(Math.cos(theta)-1))
   norm.setXYZ(i,Math.sin(theta),0,Math.cos(theta))
   relief.setXY(i,along*radius*.54,(1-t)*wallH*.54)
   const s=Math.min(.908,along/.256),w=1-.064*s-.021*t
   const px=(11+(668*.936-11)*s+(3*.979-11)*t)/w
   const py=(50+(26*.936-50)*s+(427*.979-50)*t)/w
   uvM.setXY(i,px/680,1-py/452)
  }
  panel.setAttribute('uv1',relief)
  const paint=new T.MeshStandardMaterial({roughness:.93,color:0xc4c4b8})
  // The albedo came from a low-light shot. Do not stretch its grain
  // sideways on the unpainted wall or light it like a sign after dark.
  const plaster=city.pbr?.maps('plaster_weathered')
  for(const [key,map] of [['normalMap',plaster?.nor],['roughnessMap',plaster?.arm]]){
   if(map){paint[key]=map.clone();paint[key].channel=1;paint[key].needsUpdate=true}
  }
  paint.normalScale.setScalar(.24)
  if(typeof Image!=='undefined'){
   const print=new T.TextureLoader().load('/dzeno-kud.webp',tex=>{
    paint.map=tex;paint.color.setRGB(2.31,2.19,2.26);paint.needsUpdate=true
   })
   print.colorSpace=T.SRGBColorSpace;print.anisotropy=4
  }
  const mural=new T.Mesh(panel,paint)
  mural.name='Dženo · KUD Živinice'
  mural.rotation.y=pi/2-bridgeAngle
  const [pu,pv]=bridgePoint(radius)
  mural.position.set(pu,stage+.133+wallH/2,pv)
  mural.receiveShadow=true;body.add(mural)
  view('Dženo · iza Ljetne scene',...bridgePoint(26.7),pu,pv,.013)
  // Standing seams run parallel to the centreline, terminating on
  // the oblique verges. The arch continues across the full front lip.
  const width=5.024,overhang=x=>3.106-1.062*(x/width)**2
  const rake=x=>-5.872+Math.max(0,Math.abs(x)-2.004)*(overhang(width)+5.872)/(width-2.004)
  const sheet=(x,z,offset=0)=>[x,4.847-.245*(x/width)**2+.007*z+offset,z]
  const stations=[-width,width,-2.004,2.004]
  for(let j=-16;j<=16;j++)stations.push(j*.303)
  stations.sort((a,b)=>a-b)
  for(let i=1;i<stations.length;i++){
   const a=stations[i-1],c=stations[i]
   const p=sheet(a,overhang(a)),r=sheet(c,overhang(c)),s=sheet(c,rake(c)),t=sheet(a,rake(a))
   const low=([x,y,z],v=.192)=>[x,y-v,z]
   // Triangles at the two end points avoid zero-area normals.
   // Matt coated sheet. The polished finish of this file mirrored the sky and
   // turned the dark roof bright blue from the air.
   if(i>1)washOf.face('sheet',0x25282a,[t,p,s],{up:[0,1,0]})
   if(i<stations.length-1)washOf.face('sheet',0x25282a,[p,r,s],{up:[0,1,0]})
   if(i>1)wall(0xd4d5d2,[low(s),low(p),low(t)])
   if(i<stations.length-1)wall(0xd4d5d2,[low(s),low(r),low(p)])
   for(const [l,h] of [[p,r],[s,t]]){
    washOf.face('sheet',0x2d3133,[l,h,low(h),low(l)],{up:[0,0,l===p?1:-1]})
    for(const depth of [.016,.098,.19])q(0x4b565d,low(l,depth),low(h,depth),.018,1)
   }
   if(Math.abs(a)>=width||Math.abs(a)===2.004)continue
   // Folded 32 mm seam with two real sun-facing flanks and a cap.
   const rib=(dx,h)=>[sheet(a+dx,rake(a)+.05,h),sheet(a+dx,overhang(a)-.036,h)]
   const profile=[rib(-.024,0),rib(-.009,.032),rib(.009,.032),rib(.024,0)]
   for(let k=1;k<profile.length;k++){
    const [u,v]=profile[k-1],[w,z]=profile[k]
    washOf.face('sheet',0x323638,[u,v,z,w],{up:[k===1?-1:k===3?1:0,k===2?1:.4,0]})
   }
   q(0xa7aba9,low(t,.206),low(p,.206),.029)
  }
  for(const i of [-1,0,1]){
   b(dark,i*2.283,4.517,1.283,1.257,.135,.27,1)
   b(0x998ae8,i*2.283,4.437,1.308,1.163,.069,.213,5)
  }
  for(const d of [-1,1])for(let j=0;j<3;j++){
   const t=.545,z=2.17+j*1.035,x=d*(4.66+j*t)
   q(steel,[x,stageFloor,z],[x,1.884,z],.053)
   q(alum,[x,.903,z],[x,.948,z],.277)
   if(j)q(0x903235,[x-d*t,1.773,z-1.035],[x,1.773,z],.059,0)
  }
  // Bare cast terraces have a narrow recessed base and a rounded nose.
  // The smaller steps interrupt each riser at all three circulation aisles.
  function terrace(r,length,a,b,h,rise){
   const segments=Math.max(2,Math.ceil((b-a)*(r+length)/.48))
   const bevel=.016
   const section=[
    [r,h-rise],[r+.007,h-rise+.024],[r,h-rise+.031],
    [r,h-bevel],[r+.005,h-.005],[r+bevel,h],[r+length*.64,h],[r+length,h]
   ]
   const skin=[0x746f66,0x928d82,0xb5afa2,0xccc7bb,0xe0dcd1,0xd1cbbc,0xc6c2b5]
   const profile=t=>section.map(([R,y])=>polar(R,y,t))
   for(let i=0;i<segments;i++){
    const L=profile(a+(b-a)*i/segments),R=profile(a+(b-a)*(i+1)/segments)
    for(let j=1;j<L.length;j++)wall(skin[j-1],[L[j-1],L[j],R[j],R[j-1]],6)
   }
   for(const t of [a,b]){
    const L=profile(t),foot=polar(r+length,h-rise,t)
    for(let j=1;j<L.length;j++)wall(0xbdbdb9,[foot,L[j-1],L[j]],6)
   }
  }
  for(let i=0;i<rows;i++){
   const r=seatStart+tread*i,h=plaza+step*(i+1)
   for(const sign of [-1,1]){
    for(const t of [.26,.50]){
     const a=sign*t, P=(y)=>polar(r-.002,y,a)
     q(0x877f71,P(h-step+.044),P(h-.03),.009,1,true)
     for(const y of [h-.087,h-.297]){
      q(0x777264,polar(r-.004,y,a+.008),polar(r+.006,y,a+.008),.028,1,true)
     }
    }
   }
   // The top row runs through: nobody climbs past the last bench.
   const center=i===rows-1?0:.52/(r+tread*.5),side=.94/(r+tread*.5)
   for(const [a,c] of [[-angle+side,-center],[center,angle-side]]){
    terrace(r,tread,a,c,h,step)
   }
   for(const [a,c] of [[-angle,-angle+side],[-center,center],[angle-side,angle]]){
    if(c-a<1e-6)continue
    for(let j=0;j<3;j++){
     const start=r+j*tread/3,y=h-(2-j)*step/3
     terrace(start,tread/3,a,c,y,step/3)
    }
   }
  }
  const peak=plaza+rows*step
  // Whitewashed parapet behind the last bench, like the cheeks and the portal.
  for(let i=0;i<26;i++){
   const p=[i,i+1].map(j=>-angle+2*angle*j/26),y=peak+.52,at=(r,h,k)=>polar(r,h,p[k])
   washOf.face('render',0xe4e2db,[at(end,y,0),at(end,y,1),at(end+.302,y,1),at(end+.302,y,0)],{up:[0,1,0]})
   washOf.face('render',0xe0ded6,[at(end,peak-.03,0),at(end,peak-.03,1),at(end,y,1),at(end,y,0)],{up:[-Math.sin(p[0]),0,-Math.cos(p[0])]})
  }
  for(const d of [-1,1]){
   for(const i of [-1,0,1]){
    const a=d*[.21,.448,.675][i+1],x=20.156*Math.sin(a),z=20.156*Math.cos(a)
    const h=i===-1?3.632:1.535
    whitewash(0xe6e4dd,x,peak+h/2,z,i===-1?.673:.299,h,.381,-a)
   }
   for(let i=0;i<14;i++){
    const a=d*(.218+.466*(i+.5)/14)
    whitewash(0xe4e2db,20.164*Math.sin(a),peak+1.641,20.164*Math.cos(a),.69,.406,.364,-a)
   }
   // Sloped, solid cheeks extend to the rear parapet and meet its cap.
   const pos=(r,h,t)=>{const [u,v]=cheek(-d,r,t);return [stageV-v,h,u-stageU]}
   const profile=t=>[pos(seatStart,.135,t),pos(end+.302,.135,t),
    pos(end+.302,peak+.52,t),pos(end-.22,peak+.52,t),pos(seatStart,1.012,t)]
   const L=profile(.002),R=profile(.236)
   wall(0xe0dfda,L,6);wall(0xe0dfda,R,6)
   for(let i=1;i<=L.length;i++){
    const j=i%L.length
    wall(i===4?0xe4e2db:0xcccac3,[L[i-1],L[j],R[j],R[i-1]],6)
   }
   cheekRail({kit,pt:st.pt,pos,seatStart,end,peak,angle,d})
   // A shallow seating board follows each cast ledge, stopping
   // short of every aisle. See the two brown arcs per row in a06.
   for(let row=0;row<rows;row++){
    const r=seatStart+row*tread
    const w=row===rows-1?.004:.54/(r+tread*.5),v=angle-.965/(r+tread*.5)
    const h=plaza+step*(row+1)
    for(let j=0;j<2;j++){
     const distance=r+.075+j*.153
     // Countersunk pairs and joints in the two rows of timber.
     const bays=Math.ceil((v-w)*distance/1.94)
     for(let k=0;k<=bays;k++){
      const a=d*(w+(v-w)*k/bays)
      if(k&&k<bays){
       const p=polar(distance+.0715,h+.032,a)
       b(0x382a21,...p,.009,.003,.141,1,true,-a)
      }
      for(const m of [-1,1]){
       if((k===0&&m<0)||(k===bays&&m>0))continue
       const p=polar(distance+.0715,h+.032,a+d*m*.067/distance)
       q(0x64574a,p,[p[0],p[1]+.003,p[2]],.021,1,true)
      }
     }
     band(st,distance,distance+.143,d===1?w:-v,d===1?v:-w,h+.031,h-.001,
       (row+j)%3===0?0x5d3a31:0x53312b,0x3b2420,4)
    }
   }
  }
  // Flush drainage channel against the outer edge, below the arches.
  band(st,21.87,22.04,-angle,angle,plaza+.004,plaza-.015,0x969794,0x888a88,6)
  whitewash(0xe6e4dd,0,peak+3.644,19.727,9.057,.774,.413)
  view('Ljetna omladinska scena',stageU+15.89,stageV,stageU,stageV,-.087)
  view('Pogled s pozornice',stageU+3.975,stageV-.806,stageU+20.148,stageV+.67,.035)
 }
 yield
 // Low-impact calisthenics court with split-height bars, monkey bars, parallel
 // bars, wall ladder, decline bench and gymnastics rings behind the hotel.
 {
  const g=frame(...local(gym.x,gym.z),gym.a-A,grass),{box:b,pipe:q}=g
  const post=0x26302d,grip=0x93bc54
  b(0xab9f89,0,-.035,0,18.7,.50,15.2,3)
  for(let i=-8;i<=8;i++)for(let j=-6;j<=6;j++){
   const light=Math.abs(i)%5<2&&Math.abs(j)>1
   if(!light)continue
   b(light?(i+j&1?0xb4af98:0xb2ac96):(i+j&1?0x395a50:0x3a5e53),i*.986,.213,j*1.054,.979,.032,1.045,3,true)
  }
  for(let i=0;i<6;i++){
   const x=(i%3-1)*5,z=i<3?-3.7:3.5,h=[2.389,2.63,1.349,2.448,1.19,2.89][i]
   for(const d of [-1,1]){
    for(const s of [-1,1]){
     const X=x+d,Z=z+s*.55
     q(post,[X,.216,Z],[X,h+.134,Z],.127,1,false)
     q(grip,[X,h-.106,Z],[X,h+.09,Z],.159,1,false)
     q(steel,[X,.235,Z],[X,.296,Z],.236)
     q(ink,[X,h+.133,Z],[X,h+.169,Z],.137)
    }
    q(grip,[x-1,h,z+d*.55],[x+1,h,z+d*.55],.057,1,false)
    if(i!==2)q(grip,[x+d,h,z-.55],[x+d,h,z+.55],.057,1,false)
   }
   if(i===1||i===3)for(let j=1;j<8;j++){
    const l=i===1?x-1+j*.25:x-1,H=i===1?h:.405+j*.253
    q(grip,[l,H,z-.55],[l,H,z+.55],.049,1,false)
   }
   if(i===4){
    b(post,x,.832,z,2.161,.126,.609,1,false,0,0,.267)
    for(let j=0;j<7;j++)b(0xb37e55,x,.923,z-.268+j*.089,2.158,.081,.079,4,true,0,0,.267)
    q(ink,[x+.697,1.273,z-.33],[x+.697,1.273,z+.33],.142)
   }
   if(i===5)for(const side of [-1,1]){
    const X=x+side*.336
    q(ink,[X,1.916,z+.55],[X,h,z+.55],.029)
    for(let j=0;j<14;j++){
     const p=t=>[X+.148*Math.cos(t*pi/7),1.789+.148*Math.sin(t*pi/7),z+.55]
     q(0xb38151,p(j),p(j+1),.035,4)
    }
   }
  }
  bench(g,-4.68,-6.397);bench(g,4.68,-6.397)
  places.push(['Teretana na otvorenom',...gym.at(-7.865,0),gym.a+Math.atan2(7.865,3.68),-.044])
 }
 for(const [i,f] of fields.entries()){
  const {box:b,pipe:q}=frame(...local(f.x,f.z),f.a-A,levels[i]-base)
  const turf=f===football,w=turf?7.45:f===basket?6.25:5.485,d=turf?11.9:f===basket?6.68:11.885
  if(i)b(0xb1a58f,0,-.34,0,f.w*2,.628,f.d*2,3)
  // Deterministic aggregate on the gravel aprons.
  for(let j=1;j<530;j++){
   const x=f.w*Math.sin(j*71),z=f.d*Math.cos(j*37)
   if(i&&Math.abs(x)<w+.36&&Math.abs(z)<d+.39)continue
   b(j%2?0x908678:0xcfc4ae,x,i?-.025:-.014,z,.045+(j%6)*.012,.009,.044,3,true,j)
  }
  if(!i)continue
  if(turf)for(let j=0;j<12;j++)b(j%2?0x364b38:0x3b513b,0,-.02,(j-5.5)*(d+.4)/6,2*w+.8,.04,(d+.4)/6,3)
  else if(f===tennis){
   b(0x55768e,0,-.02,0,19.4,.04,30.45,3)
   b(0x727894,0,.001,0,2*w,.003,2*d,3)
  }else{
   b(0xa33735,0,-.022,0,13.26,.04,14.15,3)
   b(0x29292b,0,-.002,0,12.54,.005,13.42,3)
   b(0xaa3632,0,0,-4.14,4.86,.006,4.95,3)
   // Stepped folded metal risers, rails and cross braces on the park side.
   for(let row=0;row<3;row++){
    const x=-7.04-row*.69,y=.36+row*.34
    b(0x878d8e,x,y-.19,0,.071,.37,9.35,1)
    for(let j=0;j<5;j++)b(j%2?0xb5babc:0xa8aeaf,x+.049-j*.123,y,0,.12,.076,9.4,1)
    for(let l=-2;l<=2;l++)q(steel,[x-.37,-.24,l*2.19],[x-.37,y,l*2.19],.083,1,false)
   }
   for(let j=-2;j<=2;j++){
    q(steel,[-8.9,0,2.3*j],[-8.9,1.97,2.3*j],.072)
    if(j<2)q(steel,[-8.9,.21,2.3*j],[-8.9,1.04,2.3*(j+1)],.062)
    b(0xbda272,j*2.76,.183,7.33,.349,.377,.342,1)
   }
   for(let j=0;j<3;j++)q(steel,[-8.9,1.34+j*.31,-4.61],[-8.9,1.34+j*.31,4.61],.063,1,false)
  }
  const line=(x,z,l,h)=>b(white,x,.005,z,l,.009,h,3)
  if(f===tennis){
   for(const s of [-1,1]){
    for(const x of [w,4.115])line(s*x,0,.055,2*d)
    line(0,s*d,2*w,.085);line(0,s*6.4,8.23,.051)
    q(steel,[s*6.32,0,0],[s*6.32,1.088,0],.092,1,false)
    q(white,[s*6.32,1.07,0],[0,.914,0],.046,0,false)
    for(let j=1;j<12;j++)q(dark,[s*6.32,j*.089,0],[0,j*.076,0],.014)
    for(let j=1;j<72;j++)q(dark,[s*j*.0877,0,0],[s*j*.0877,.914+.156*j/72,0],.012)
   }
   line(0,0,.055,12.8)
   continue
  }
  if(turf)line(0,0,2*w,.078)
  function ring(z,r,h,t,n){
   const p=j=>[r*Math.sin(j*2*pi/n),h,z+r*Math.cos(j*2*pi/n)]
   for(let j=0;j<n;j++)q(t,p(j),p(j+1),h>1?.031:.059,0,false)
  }
  if(turf)ring(0,2.6,.012,white,40)
  for(const s of [-1,1]){
   line(s*w,0,.079,d*2)
   line(0,s*d,2*w,.079)
   if(!turf&&s>0)continue
   const width=turf?4.2:2.43,len=turf?3.2:5
   line(0,s*(d-len),width*2,.079)
   for(const a of [-1,1])line(a*width,s*(d-len/2),.079,len)
   if(turf){
    for(const a of [-1,1]){
     const x=a*1.5
     q(white,[x,0,s*d],[x,2,s*d],.089,1,false)
     q(white,[x,0,s*12.53],[x,2,s*d],.063)
    }
    q(white,[-1.5,2,s*d],[1.5,2,s*d],.091,1,false)
    for(let j=-9;j<=9;j++)q(ivory,[j/6,0,s*12.53],[j/6,2,s*d],.014)
    for(let j=0;j<12;j++)q(ivory,[-1.5,j/6,s*(12.53-.63*j/12)],[1.5,j/6,s*(12.53-.63*j/12)],.014)
   }else{
    b(steel,0,1.59,-6.6,.15,3.18,.15,1)
    q(steel,[0,2.86,-6.6],[0,3.43,-5.39],.135,1,false)
    b(white,0,3.48,-5.39,1.8,1.05,.085)
    b(ink,0,3.29,-5.338,.62,.49,.023)
    b(white,0,3.29,-5.316,.534,.41,.024)
    ring(-5.07,.23,3.05,0xd75d23,18)
    b(orange,0,3.05,-5.29,.18,.055,.15,1)
    for(let j=0;j<10;j++){
     const a=j*pi/5
     q(white,[.23*Math.sin(a),3.05,-5.07+.23*Math.cos(a)],[.145*Math.sin(a+.4),2.68,-5.07+.145*Math.cos(a+.4)],.016)
    }
    ring(-d+len,1.8,.012,white,32)
    const arc=j=>[6.17*Math.sin(j*pi/36),.012,-5.07+6.17*Math.cos(j*pi/36)]
    for(let j=-18;j<18;j++)q(white,arc(j),arc(j+1),.053,0,false)
   }
  }
 }
 yield
 const lanterns=parkFittings({kit,frame,ground,world,base,stageU,stageV,stage,angle,plaza,end})
 yield
 yield* civicFlatSteps(city,frame,local,base,kit)
 yield
 oppositeRow(city,frame,local,base,world)
 yield
 limex({...city,ground:city.highwayGround||ground},(x,z,a,h)=>frame(...local(x,z),a-A,h),base,body)
 // Blender bakes a single scalar at each unique panel corner. Reject an
 // out-of-date bake even when a remesh preserves the number of vertices.
 yield
 for(const [key,p] of panels){
  yield
  let hash=2166136261
  for(const x of p.verts)hash=Math.imul(hash^Math.round(x*1000),16777619)
  p.signature=key+':'+(hash>>>0)
  const packed=civicBake.panels?.[p.signature]
  if(!packed||city.captureCivic)continue
  const weights=atob(packed)
  if(weights.length*3!==p.colors.length)continue
  for(let i=0;i<weights.length;i++){
   const visibility=weights.charCodeAt(i)/255
   for(let j=0;j<3;j++)p.colors[i*3+j]*=visibility
  }
 }
 yield
 const solids=yield* kit.finishSteps(body,detail,civicBake.solids)
 for(const {key,mesh} of solids)if(key==='light')interiorLights.push(mesh.material)
 const rooms=[...new Set(solids.filter(s=>s.key==='room').map(s=>s.mesh.material))]
 city.captureCivic?.({batches,panels,portals,stage,stageU,stageV,solids})
 // Apply the local visibility bake only to matching batches. The extra
 // Blender pieces use the same metric frame as window and trim instances.
 yield
 const ambient=new Map()
 for(const [id,batch] of batches){
  yield
  const packed=civicBake.ao[id+':'+civicHash(batch)]
  if(!packed)continue
  const weights=atob(packed)
  if(weights.length===batch.data.length)ambient.set(id,weights)
 }
 if(!baked&&!city.captureCivic){
  const localDetail=frame()
  for(const [x,y,z,w,h,d,a,color,k] of civicBake.parts)localDetail.box(color,x,y,z,w,h,d,k,true,a)
 }
 for(const [id,{k,near,cylinder,data}] of batches){
  yield
  const visibility=ambient.get(id)
  const mesh=new T.InstancedMesh(cylinder?tubeGeo:boxGeo,mat(k),data.length)
  for(let i=0;i<data.length;i++){
   mesh.setMatrixAt(i,data[i][0])
   color.setHex(data[i][1])
   if(visibility&&i<visibility.length)color.multiplyScalar(visibility.charCodeAt(i)/255)
   mesh.setColorAt(i,color)
  }
  if(k===5){
   mesh.material.emissive.setHex(0xffdeb1)
   mesh.material.emissiveIntensity=.53
   interiorLights.push(mesh.material)
  }
  mesh.castShadow=!near&&k!==3&&k!==11;mesh.receiveShadow=true
  mesh.computeBoundingSphere()
  ;(near?detail:body).add(mesh);soften(T,mesh,{ground})
 }
 function mesh(positions,uv,m,group,colors,indices){
  const g=new T.BufferGeometry()
  for(const [a,l,d] of [['position',positions,3],['uv',uv,2],['color',colors,3]])
   if(l)g.setAttribute(a,new T.Float32BufferAttribute(l,d))
  if(indices)g.setIndex(indices)
  g.computeVertexNormals()
  m.side=indices?T.FrontSide:T.DoubleSide
  const mesh=new T.Mesh(g,m)
  mesh.castShadow=!!colors&&group===body
  mesh.receiveShadow=true
  group.add(mesh)
 }
 let glassLamp
 for(const {k,near,verts,colors,uv,indices} of panels.values()){
  yield
  const m=mat(k)
  if(k===6||k===8||k===9)facadeWear(m,k)
  if(k===3&&pavingScan){
   m.map=pavingScan.col;m.normalMap=pavingScan.nor;m.roughnessMap=pavingScan.arm
   m.normalScale.setScalar(.55)
   m.color.setScalar(1.52)
   m.onBeforeCompile=()=>{}
   m.customProgramCacheKey=()=> 'civic-paved-v1'
  }
  if(k===5){
   glassLamp=m
   m.emissive.setHex(0xffdea6)
   m.emissiveIntensity=0
  }
  m.vertexColors=true
  mesh(verts,uv,m,near?detail:body,colors,indices)
 }
 // Height lookups hold these lists for the whole visit, the meshes have their own.
 if(!city.captureCivic){batches.clear();panels.clear()}
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 mesh(labels,uv,new T.MeshStandardMaterial({map:atlas,alphaTest:.34,roughness:.81}),body)
 function height(x,z){
  if(forecourt(x,z))return .155
  for(let i=0;i<fields.length;i++)if(fields[i].inside(x,z))return levels[i]-ground(x,z)
  if(Math.abs(x+136)>88||Math.abs(z+701)>87)return 0
  const [u,v]=local(x,z)
  if(Math.abs(u-cinemaU)<2.66&&v<cinemaV&&v>cinemaV-3.09){
   const X=Math.abs(cinemaU-u+.01*(cinemaV-v)),Z=cinemaV-v+.01*(u-cinemaU)
   for(let i=3;i>=0;i--){
    const w=2.565-i*.259,l=3.023-i*.296
    if(X<w&&Z<l&&X+Z<w+l-.711)return ground(...world(cinemaU,cinemaV-3.016))-ground(x,z)+.15*(i+1)
   }
  }
  if(!path(u,v))return 0
  const saw=sawHeight(u,v)
  if(saw)return saw+ground(...world(sawU,sawV))-ground(x,z)
  if(!onApron(u,v))return plaza
  const l=Math.abs(v-stageV),d=u-stageU,r=Math.hypot(l,d),a=Math.atan2(l,d)
  const h=base+stage-ground(x,z)
  if(r>=deckEdge&&r<deckEdge+3*run&&Math.abs(a-sideAngle)<=sideSpan)
   return h+stageFloor-riser*(1+Math.floor((r-deckEdge)/run))
  if(d>=0&&r<deckEdge&&l<=5.99&&d>=Math.max(0,(l-4.097)*1.96))return h+stageFloor
  if(r>=seatStart&&r<=end+.302&&a<angle){
   const n=Math.min(rows-.001,(r-seatStart)/tread)
   const mid=seatStart+tread*(Math.floor(n)+.5)
   // the top row has no centre aisle, its boards run through
   const top=Math.floor(n)===rows-1
   const nt=!top&&a<.52/mid||a>angle-.94/mid?3:1
   const bandPos=(n-Math.floor(n))*tread-.075
   const seating=nt===1&&(top||a>=.54/mid)&&a<=angle-.965/mid&&bandPos>=0&&bandPos<=.296&&
    (bandPos<.143||bandPos>=.153)
   return h+plaza+step*(Math.floor(n*nt)+1)/nt+(seating?.031:0)
  }
  return h+plaza
 }
 function paved(x,z){
  if(forecourt(x,z)||fields.some(f=>f.inside(x,z)))return true
  return Math.abs(x+136)<88&&Math.abs(z+701)<87&&path(...local(x,z))
 }
 const updateSurface=civicSurface(city,body)
 function tick(x,z,alt=0){
  updateSurface(x,z,alt)
  const d=Math.min(Math.hypot(x+137,z+713),Math.hypot(x+23,z+588))
  body.visible=d<875+Math.min(alt,1500)
  detail.visible=d<205&&alt<177
  if(shopNames)shopNames.visible=Math.hypot(x-141,z-127)<260&&alt<200
 }
 return {paved,height,places,lanterns,setDusk(n){glassLamp.emissiveIntensity=n*3.6;for(const lamp of interiorLights)lamp.emissiveIntensity=.53+n*2.2;for(const m of rooms)m.color.setScalar(roomLevel[0]+(roomLevel[1]-roomLevel[0])*n)},tick(x,z,alt){tick(x,z,alt);lm.tick(x,z)}}
}
function paintAtlas(c){
 const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function label(t,x,y,size,w,color,font='bold'){
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
  c.font=font+' '+size+'px Arial, sans-serif';c.fillText(t,x,y,w)
 }
 const pale='#f1ebdf',navy='#17232b',gold='#e5ae5d'
 fill('#242b2f',0,0,2048,128)
 fill('#9b332e',14,7,289,114)
 label('BKC',159,67,116,258,pale,'900')
 label('BOSANSKI KULTURNI CENTAR',974,67,96,1216,pale)
 label('ŽIVINICE',1824,69,89,368,gold)
 fill('#242b2f',0,224,1024,94)
 fill('#9b332e',8,231,176,80)
 label('BKC',96,271,70,156,pale,'900')
 label('BOSANSKI KULTURNI CENTAR',602,272,60,779,pale)
 // Let the red cladding show between the painted letters.
 c.clearRect(0,128,1024,96)
 label('GRADSKA SPORTSKA DVORANA  ŽIVINICE',512,178,65,988,pale)
 fill('#f4f3ed',0,328,1024,164)
 fill('#2d3651',28,352,108,103)
 label('BKC',82,409,49,102,pale)
 label('JU BOSANSKI KULTURNI',575,378,71,829,'#20293d')
 label('CENTAR ŽIVINICE',575,454,72,789,'#20293d')
 paintRow(fill,label)
 fill('#1e5095',0,516,320,320)
 label('P',128,680,292,211,pale,'900')
 fill('#1e5095',0,848,320,132)
 label('Samo za kupce',160,884,40,286,pale)
 label('ADEN d.o.o.',160,944,47,281,pale)
 const circle=(col,x,y,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 // ADEN at the theatre, including the food illustrations on the low windows.
 // Individual ADEN letters sit on the steel rail above the canopy.
 c.font='italic bold 116px Arial, sans-serif';c.lineWidth=6;c.strokeStyle='#e0efda'
 c.strokeText('ADEN',1824,193,418)
 label('ADEN',1824,193,116,418,'#0b8955','italic bold')
 for(let j=0;j<4;j++){
  const x=1656+j*112
  fill(j===3?'#39332e':'#302826',x-56,244,112,170)
  if(j<2){
   for(let i=-1;i<2;i++){
    const u=x+(i?-1:1)*14,v=328+i*51
    circle('#171413',u+1,v+4,26)
    circle('#a99376',u,v,24)
    circle('#d9c493',u,v,21)
    for(let k=0;k<24;k++)circle(['#7f4022','#b45f28','#ede2ab','#89914a'][(k+i+3*j+4)%4],u+Math.sin(k*2)*k*.692,v+Math.cos(k*2)*k*.688,3.7)
   }
  }else if(j===2){
   for(let i=0;i<4;i++){
    c.save();c.translate(x,273+i*37);c.rotate(-.31)
    for(let n=-6;n<=6;n++)circle('#ad6429',n*5,0,15-Math.abs(n)*.89)
    for(let n=-3;n<=3;n++)fill('#e4b062',n*9,-9,4,14)
    c.restore()
   }
  }else{
   label('Pekara',x,263,21,96,pale,'italic bold')
   circle(pale,x-18,322,27)
   fill(gold,x+26,307,3,94)
   for(let k=0;k<5;k++)for(const d of [-1,1]){
    c.save();c.translate(x+26+d*8,315+12*k);c.rotate(d*.637)
    fill(gold,-3,-10,7,18);c.restore()
   }
  }
 }
 for(let i=0;i<3;i++){
  const x=1024+i*192
  fill(['#27202e','#a6402d','#173e43'][i],x,128,192,288)
  label('B K C    Ž I V I N I C E',x+96,152,13,156,pale)
  circle([gold,navy,'#b46037'][i],x+96,243,62)
  for(let j=0;j<10;j++)fill(pale,x+36+j*13,216+Math.sin(j+i)*21,5,62)
  label(['TEATAR','KINO','IZLOŽBE'][i],x+96,350,33,165,pale)
  fill(gold,x+18,379,156,4)
 }
 function curve(col,w,...p){
  c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='round'
  c.beginPath();c.moveTo(p[0],p[1])
  for(let i=2;i+5<p.length;i+=6)c.bezierCurveTo(...p.slice(i,i+6))
  c.stroke()
 }
 // White angel wings painted on the low wall.
 c.clearRect(1024,430,1024,594)
 for(const d of [-1,1])for(let i=0;i<10;i++){
  const x=1536+d*(439-22*i),y=465+i*52
  curve('#82453b',38,1536+46*d,677,1536+140*d,534,1536+309*d,y+223,x,y)
  curve('#eeeae0',29,1536+46*d,677,1536+140*d,534,1536+309*d,y+215,x,y-6)
 }
}
