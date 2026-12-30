// Original material keys sampled by the covered centre camera sweep.
// Only keep a few image decodes in flight. On a jump or a phone let
// the normal visibility-based path select the textures.
const scans=new Set(["concrete_arm","concrete_col","earth_arm","earth_col","earth_nor","grass_lawn_arm","grass_lawn_col","grass_lawn_nor","gravel_arm","gravel_col","gravel_nor","metal_galvanized_arm","metal_galvanized_col","metal_galvanized_nor","metal_painted_arm","metal_painted_nor","paver_grey_arm","paver_grey_col","paver_grey_nor","plaster_painted_arm","plaster_painted_nor","plaster_weathered_arm","plaster_weathered_nor","plaster_white_arm","plaster_white_col","plaster_white_nor","roof_tile_aged_col","roof_tile_aged_nor","roof_tile_red_arm","roof_tile_red_col","roof_tile_red_nor","wood_natural_arm","wood_natural_col","wood_natural_nor","wood_planks_arm","wood_planks_nor"])
const base=new Set(["grass_ground","asphalt_02","white_plaster_02","ivory","apricot","cream","hall","workshop","white","vitrine","grass_ground_nor","white_plaster_02_nor","white_plaster_02_rough","zvAggregate","zvAggregate_nor","zvRender","zvRender_nor","zvSlabs","zvSlabs_nor","zvTar","zvTar_nor"])

export function centrePictures(desk,images,pbr,decode){
 const active=new Map(),queue=[]
 const collect=(data,keys)=>{
  for(const k of keys){
   const item=data?.[k]
   if(item?.url&&!active.has(item.url)){
    active.set(item.url,null)
    queue.push(item)
   }
  }
 }
 collect(images,base);collect(pbr,scans)
 queue.sort((a,b)=>(b.bytes||0)-(a.bytes||0))
 desk.ahead(queue.map(s=>s.url),{priority:'low',lanes:3}).catch(()=>{})
 function ask(item){
  const job=decode(item)
  active.set(item.url,job)
  job.catch(()=>{if(active.get(item.url)===job)active.delete(item.url)})
  return job
 }
 async function run(){
  while(queue.length){
   const item=queue.shift()
   if(active.get(item.url)!==null)continue
   try{await ask(item)}catch{}
  }
 }
 for(let i=0;i<3;i++)run()
 return (item,...args)=>{
  if(!active.has(item?.url))return decode(item,...args)
  const job=active.get(item.url)??ask(item)
  // Only one material owns this Texture. Its clones share the image.
  active.delete(item.url)
  return job
 }
}
