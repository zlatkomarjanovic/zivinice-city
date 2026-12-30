// A bit per car preserves simulation order when two cars get to a stop together.
// Index lanes for planning and 32 m cells for physical contact. Candidate lists
// are scratch space and are consumed before the next query.
export function neighbours(){
 const cells=new Map(),lanes=new Map(),pool=[],members=[],result=[],ids=new Map()
 let used=0,longest=0,words=0,bits=new Uint32Array(0)
 function block(map,key){
  let v=map.get(key)
  if(v)return v
  v=pool[used]
  if(!v||v.length<words)pool[used]=v=new Uint32Array(words)
  else v.fill(0)
  used++;map.set(key,v);return v
 }
 const cell=c=>Math.floor(c.x/32)*65536+Math.floor(c.z/32)
 function build(cars){
  used=0;longest=0;cells.clear();lanes.clear();ids.clear()
  words=Math.ceil(cars.length/32)
  if(bits.length<words)bits=new Uint32Array(words)
  members.length=cars.length
  for(let i=0;i<cars.length;i++){
   const c=members[i]=cars[i]
   ids.set(c,i)
   longest=Math.max(longest,c.length)
   block(cells,cell(c))[i>>>5]|=1<<(i&31)
   block(lanes,c.path[c.on])[i>>>5]|=1<<(i&31)
  }
 }
 function moved(c,old){
  const next=cell(c)
  if(next===old&&!c.gone)return
  const i=ids.get(c)
  if(i===undefined)return
  const mask=1<<(i&31)
  cells.get(old)[i>>>5]&=~mask
  if(!c.gone)block(cells,next)[i>>>5]|=mask
 }
 function add(row){
  if(row)for(let i=0;i<words;i++)bits[i]|=row[i]
 }
 function collect(){
  let count=0
  for(let i=0;i<words;i++){
   let w=bits[i]
   while(w){
    const j=(i<<5)+31-Math.clz32(w&-w)
    result[count++]=members[j];w&=w-1
   }
   bits[i]=0
  }
  result.length=count
  return result
 }
 function along(c,k){
  for(let i=k;i<c.path.length;i++)add(lanes.get(c.path[i]))
  return collect()
 }
 function near(c,extra){
  const radius=c.length+longest+extra
  const x1=Math.floor((c.x+radius)/32),z1=Math.floor((c.z+radius)/32),z0=Math.floor((c.z-radius)/32)
  for(let x=Math.floor((c.x-radius)/32);x<=x1;x++)for(let z=z0;z<=z1;z++)add(cells.get(x*65536+z))
  return collect()
 }
 return {build,cell,moved,along,near}
}
