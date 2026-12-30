// Geometry only. Do not put parcel attributes or original documents in a build.
const fs=require('node:fs')
function parcelLines(data){
 const out=[],seen=new Set()
 if(data.type!=='FeatureCollection'||!Array.isArray(data.features))throw Error('Expected GeoJSON FeatureCollection')
 if(data.crs&&!/(4326|CRS84)$/i.test(data.crs.properties?.name))throw Error('Export in WGS84 longitude, latitude')
 for(const {geometry:g} of data.features){
  if(!['Polygon','MultiPolygon'].includes(g?.type))throw Error('Expected parcel polygons')
  for(const rings of g.type==='MultiPolygon'?g.coordinates:[g.coordinates])for(const ring of rings){
   if(ring.length<4||ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1])throw Error('Unclosed ring')
   const points=ring.map(([lon,lat])=>{
    if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lon-18.65)>1||Math.abs(lat-44.448)>1)throw Error('Check coordinate order or CRS')
    return [Math.round((lon-18.65)*7959800)/100,Math.round((44.448-lat)*11112100)/100]
   })
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],k=[String(a),String(b)].sort().join('|')
    if(seen.has(k)||String(a)===String(b)||[a,b].every(([x,z])=>Math.abs(x)>4100||Math.abs(z)>3100))continue
    seen.add(k);out.push([a,b])
   }
  }
 }
 return out
}
function readBoundaries(){
 const file='../Reference/Cadastre/parcels.geojson'
 const lines=fs.existsSync(file)?parcelLines(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))):[]
 const osm=JSON.parse(fs.readFileSync('../Reference/city.json','utf8'))
 const fences=osm.filter(([,t,p])=>t.barrier==='fence'&&p.length>1).map(([,t,p])=>p)
 console.log(fences.length,'OSM fence lines,',lines.length,'local parcel edges')
 // Building facts for the residential dressing: [id, kind, height, storeys, roof]. Carried as the last
 // element of the fence list so no shared packaging code has to change.
 const kinds={house:0,shed:1,block:2,hall:3,mosque:4}
 const recipe='../Assets/recipe.json'
 if(fs.existsSync(recipe)){
  const houses=JSON.parse(fs.readFileSync(recipe,'utf8')).buildings.map(b=>[b[0],kinds[b[5]]??2,b[2],b[3],b[4]])
  fences.push({houses})
 }
 return {lines,fences}
}
module.exports={readBoundaries,parcelLines}
