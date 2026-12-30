// Where every footprint and road comes from, who shapes it and how sure it is.
//   node engine/provenance.mjs [--out=dir]
// Writes ../Deliverables/provenance.json. Uses the replay of geo-state.mjs and, when present,
// the last ../Deliverables/geo-check.json for open faults. Takes about 20 s.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {full,SOURCE,ASSETS} from '../geo-state.mjs'
import {ring,area,centroid} from '../geo-math.mjs'
import {allowed} from '../geo-check.mjs'
const {abs,atan2,hypot,round,max,PI}=Math
const read=f=>JSON.parse(readFileSync(f,'utf8')),r1=v=>round(v*10)/10,r2=v=>round(v*100)/100

// The rule. Change it here, nowhere else.
export const RULE={
 outline:{
  corrected:[.95,'position confirmed or corrected by the owner, or a decision of the municipality'],
  surveyed:[.9,'mapped outline, matched with certainty to a building seen from the street or from the drone'],
  mapped:[.8,'OpenStreetMap outline, traced by a person from aerial imagery'],
  modelled:[.7,'outline drawn or changed by a module that cites footage, a walk or a survey'],
  matched:[.7,'mapped outline, match with the surveyed building judged by eye'],
  drawn:[.55,'outline drawn or changed by a module without cited evidence'],
  detected:[.55,'Microsoft machine detection. The file gives no confidence value (-1)']
 },
 height:{
  surveyed:[.8,'floors counted from street level, floor height estimated'],
  tagged:[.7,'building:levels in OpenStreetMap, floor height estimated'],
  judged:[.6,'floors judged by eye, partly hidden'],
  modelled:[.6,'model that cites footage, dimensions estimated'],
  drawn:[.4,'model without cited evidence'],
  assumed:[.25,'height assumed by city.py from kind and size of the footprint']
 },
 line:{
  mapped:[.8,'OpenStreetMap way'],
  estimated:[.5,'OpenStreetMap way moved by road-overrides.json, computed from the footprints beside it'],
  unmatched:[.3,'no OpenStreetMap way found for this line']
 },
 width:{
  surveyed:[.8,'carriageway surveyed along Ulica Alije Izetbegovića'],
  tagged:[.7,'width or lanes in OpenStreetMap'],
  assumed:[.3,'assumed from the class of the way'],
  narrowed:[.4,'reduced to the free space between two footprints']
 },
 direction:{
  corrected:[.95,'local correction or municipal decision, see corrections'],
  tagged:[.85,'oneway in OpenStreetMap'],
  assumed:[.5,'no tag, two-way assumed']
 },
 fault:[-.15,'taken off the outline or line while geo-check.mjs reports an open fault for it (never below 0.1)']
}
const SOURCES=[
 {key:'osm',name:'OpenStreetMap contributors via Geofabrik, ODbL',captured:'snapshot 16 December 2026, imagery dates of the tracing unknown',file:'Reference/city.json'},
 {key:'detected',name:'Microsoft Global ML Building Footprints, tile 120233012, CDLA Permissive 2.0',captured:'listed February 2026, imagery date not given',file:'Reference/ms.gz',ref:'-n is line n of the file'},
 {key:'module',name:'outline added by a module of the game',captured:'see evidence of the module'},
 {key:'terrain',name:'Copernicus DEM GLO-30',captured:'radar takes of 2010 to 2014, 30 m grid, resampled to 20 m',file:'Reference/dem.tif'},
 {key:'walk',name:'walking footage of the centre (Walk01)',captured:'28 September 2024',file:'Reference/Walk01'},
 {key:'drone',name:'drone footage (Drone.mp4, Survey.mp4)',captured:'date not recorded',file:'Reference/Zlatko'},
 {key:'street',name:'written survey of Ulica Alije Izetbegovića from street-level imagery',captured:'imagery August and September 2025',file:'Reference/Alije Izetbegovica'}
]
// Corrections by a person. They win over every generated value.
const CORRECTIONS=[
 {roads:[30673919],what:'direction between the Alije junction and the M-18',by:'local feedback',where:'network.py',field:'direction'},
 {roads:[30986678,30673915],what:'direction changed by the decision of 27 January 2022',by:'Grad Živinice',where:'network.py',field:'direction'},
 {buildings:[198669896],what:'west wall and entrance of the park cafe placed by the owner\'s pin',by:'owner',where:'park-cafe.js',field:'outline'}
]
const UNKNOWN=[
 'Real widths of all roads except Ulica Alije Izetbegovića: class defaults, a side street may be 1 to 2 m narrower or wider.',
 'Heights of almost all detected houses: assumed from kind and size.',
 'Imagery dates behind the OpenStreetMap tracing and the machine detections. Houses built or removed since are not known.',
 'Terrain between the 30 m samples: cuts, embankments and retaining walls beside roads are modelled only where a module says so.',
 'The industrial yard at -1800, -2550: the service roads (mapped 2026) and the halls (mapped 2011) come from different imagery and do not fit. The roads were led around the halls, not checked on site.'
]

// What a module cites in its own text. A plain search, so it shows the claim, not its truth.
const texts=new Map()
function evidence(file){
 if(!file||file==='map')return []
 if(!texts.has(file)){
  const f=join(SOURCE,file),t=existsSync(f)?readFileSync(f,'utf8'):'',out=[]
  if(/\bDrone\b|\bdrone (?:view|footage|frame|\d)/.test(t))out.push('drone')
  if(/Walk ?0?1\b|Merak walk|owner's walk|\bwalk \d{3}/i.test(t))out.push('walk')
  if(/Survey ?\d|survey-\d|Street View|alije-\d-data/.test(t))out.push('street')
  texts.set(file,out)
 }
 return texts.get(file)
}

const outDir=process.argv.find(a=>a.startsWith('--out='))?.slice(6)||join(SOURCE,'..','Deliverables')
const state=await full(),{D,origin,shape,raw,rawRoads,network}=state
const recipe=new Map(read(join(ASSETS,'recipe.json')).buildings.map(b=>[b[0],b]))
const cityFile=join(SOURCE,'..','Reference','city.json'),tags=new Map(existsSync(cityFile)?read(cityFile).map(r=>[r[0],r[1]]):[])
const survey=new Map()
for(let i=1;i<6;i++){const f=`alije-${i}-data.js`;for(const b of (await import('../'+f)).buildings)if(typeof b.id==='number'&&!survey.has(b.id))survey.set(b.id,{...b,file:f})}
// Modules that name a building. Bare id lists of the generic generators say nothing about who builds it.
const named=new Map(),generic=/^(geo-|homes|corridor|road-|test-|street-building|alije-\d-data)/
{
 const {readdirSync}=await import('node:fs'),ids=new Set(raw.map(r=>r[0]).filter(i=>i>0))
 for(const f of readdirSync(SOURCE))if(f.endsWith('.js')&&!generic.test(f))for(const m of readFileSync(join(SOURCE,f),'utf8').matchAll(/\b\d{8,10}\b/g)){const i=+m[0];if(ids.has(i)){if(!named.has(i))named.set(i,new Set());named.get(i).add(f)}}
}
// Open faults of the last run
const report=join(SOURCE,'..','Deliverables','geo-check.json'),faults={b:new Map(),r:new Map()},checkRun=existsSync(report)?read(report):null
if(checkRun){
 const allow=read(join(SOURCE,'geo-allow.json')).rows,note=(m,k,c)=>{if(!m.has(k))m.set(k,new Set());m.get(k).add(c)}
 for(const r of checkRun.rows)if(!r.warn&&!allowed(r,allow)){
  if(/^(R1|R2|R4|B1|S1|S2|H\d)$/.test(r.check))for(const i of r.ids)if(/^-?\d+$/.test(i)||i.includes('@'))note(faults.b,i,r.check)
  if(r.road!==undefined&&/^(R|N)/.test(r.check))note(faults.r,r.road,r.check)
 }
}
const sure=(base,open)=>r2(open?max(.1,base+RULE.fault[0]):base)

const fixed=new Map(CORRECTIONS.flatMap(c=>(c.buildings||[]).map(i=>[i,c]))),open=new Set(D.openSites)
const buildings=D.blocks.map(b=>{
 const [p0,id]=b,p=ring(p0),from=origin.get(b),mapped=from==='map',changed=shape.get(b),s=mapped?survey.get(id):null
 const c=p.length>2?centroid(p):p[0]||[0,0],key=mapped?String(id):`${from}@${round(c[0])},${round(c[1])}`
 let long=0,dir=0;p.forEach((a,i)=>{const q=p[(i+1)%p.length],L=hypot(q[0]-a[0],q[1]-a[1]);if(L>long){long=L;dir=atan2(q[0]-a[0],-(q[1]-a[1]))}})
 const maker=!mapped?from:s?s.file.replace('-data',''):changed||(named.has(id)?[...named.get(id)].join(' '):recipe.get(id)?.[5]==='house'?'homes-dress.js':'city.py')
 const cites=[...new Set([...(mapped&&!s&&!named.has(id)&&!changed?[]:maker.split(' ').flatMap(evidence)),...(s?['street']:[])])]
 const outline=fixed.get(id)?.field==='outline'?'corrected':s&&(s.match||s.status)==='verified'?'surveyed':!mapped||changed?(cites.length?'modelled':'drawn'):s?'matched':id>0?'mapped':'detected'
 const t=tags.get(id),row=recipe.get(id)
 const height=s?(s.status==='verified'?'surveyed':'judged'):t?.['building:levels']||t?.height?'tagged':!mapped||changed||named.has(id)?(cites.length?'modelled':'drawn'):'assumed'
 const bad=faults.b.get(key)
 return [mapped?id:key,r1(c[0]),r1(c[1]),round(abs(area(p))),(round(dir*180/PI)+360)%180,mapped?(id>0?'osm':'detected'):'module',maker,changed||'',cites.join(' '),outline,sure(RULE.outline[outline][0],bad),
  s?.floors??row?.[3]??null,s?.floors?r1((s.groundHeight||2.9)+(s.floors-1)*(s.floorHeight||2.8)):row?r1(row[2]):null,height,RULE.height[height][0],
  open.has(id)?'open':'solid',bad?[...bad].join(' '):'']
})
const ways=new Map(CORRECTIONS.flatMap(c=>(c.roads||[]).map(i=>[i,c]))),moved=new Map()
{const f=join(ASSETS,'Street','road-overrides.json');if(existsSync(f))for(const r of read(f).roads)moved.set(r.road,r)}
const live=/\bfitRoads\(/.test(readFileSync(join(SOURCE,'app.js'),'utf8'))
const ends=new Map(),at=p=>round(p[0]*100)+','+round(p[1]*100)
if(existsSync(cityFile))for(const [i,,p] of read(cityFile))if(p.length>1){ends.set(at(p[0])+'|'+at(p[1]),i);ends.set(at(p.at(-1))+'|'+at(p.at(-2)),i)}
const roads=rawRoads.map(([kind,w,path,name,bridge],i)=>{
 const rule=network.rules[i],way=rule?.way||ends.get(at(path[0])+'|'+at(path[1]))||ends.get(at(path.at(-1))+'|'+at(path.at(-2)))||0,t=tags.get(way)||{},fix=ways.get(way),change=moved.get(i)
 const alije=/^(Alije Izetbegovića|Ulica Alije Izetbegovića)$/.test(name)
 const line=live&&change?'estimated':way?'mapped':'unmatched',width=live&&change?.narrow?'narrowed':alije?'surveyed':t.width||t.lanes?'tagged':'assumed'
 const direction=kind!=='road'?'':fix?'corrected':t.oneway||t.junction==='roundabout'?'tagged':'assumed',bad=faults.r.get(i)
 let L=0;for(let j=1;j<path.length;j++)L+=hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1])
 const mid=path[path.length>>1]
 return [i,kind,name,way,r1(mid[0]),r1(mid[1]),round(L),live&&change?'road-overrides.js':alije?'alije-roads.js':bridge?'bridges.js':'city.py',line,sure(RULE.line[line][0],bad),w,width,RULE.width[width][0],direction,direction?RULE.direction[direction][0]:null,rule?.limit??null,rule?(rule.tagged?'tagged':'assumed'):'',!live&&change?'planned':'',bad?[...bad].join(' '):'']
})
const count=(rows,i)=>{const c={};for(const r of rows)c[r[i]]=(c[r[i]]||0)+1;return c}
const inTown=r=>r[1]>=-1060&&r[1]<=920&&r[2]>=-1460&&r[2]<=1140,town=buildings.filter(inTown)
const summary={
 buildings:buildings.length,town:town.length,bySource:count(buildings,5),byOutline:count(buildings,9),byHeight:count(buildings,13),townByOutline:count(town,9),townByHeight:count(town,13),
 buildingsWithOpenFaults:buildings.filter(r=>r[16]).length,roads:roads.length,byLine:count(roads,8),byWidth:count(roads,11),byDirection:count(roads.filter(r=>r[13]),13),roadsWithOpenFaults:roads.filter(r=>r[18]).length,
 roadOverrides:live?'active in app.js':moved.size?'written, not yet called by app.js':'none'
}
mkdirSync(outDir,{recursive:true})
const table=(names,rows)=>`{"columns":${JSON.stringify(names)},"rows":[\n${rows.map(r=>JSON.stringify(r)).join(',\n')}\n]}`
writeFileSync(join(outDir,'provenance.json'),`{
"note":"Coordinates in metres from 44.448 N, 18.650 E: x east, z south. bearing: longest wall, degrees from north, 0 to 179. All dimensions are estimates unless a row says surveyed or corrected. evidence lists what the module cites, it was not checked again here.",
"made":"${new Date().toISOString()}",
"checked":${JSON.stringify(checkRun?.made||null)},
"rule":${JSON.stringify(RULE,null,1)},
"sources":${JSON.stringify(SOURCES,null,1)},
"corrections":${JSON.stringify(CORRECTIONS,null,1)},
"unknown":${JSON.stringify(UNKNOWN,null,1)},
"summary":${JSON.stringify(summary,null,1)},
"buildings":${table(['id','x','z','m2','bearing','source','module','reshapedBy','evidence','outline','outlineConfidence','floors','heightM','height','heightConfidence','collision','openFaults'],buildings)},
"roads":${table(['row','kind','name','osmWay','x','z','lengthM','module','line','lineConfidence','widthM','width','widthConfidence','direction','directionConfidence','limitKmh','limit','override','openFaults'],roads)}
}
`)
console.log(summary)
