// Plants of the kit at a wanted height, for the memorial park and the Konjuh gate.
// rows: [x, z, turn, height, width factor against the height (1 keeps the shape)]
export function plants({T,kit,ground,scene},parent=scene){
 const size=new Map()
 const natural=name=>{
  if(!size.has(name)){const b=new T.Box3().setFromObject(kit.get(name));size.set(name,Math.max(.01,b.max.y-b.min.y))}
  return size.get(name)
 }
 const Y=new T.Vector3(0,1,0)
 return {has:name=>!!kit?.has?.(name),
  set(name,rows,{near=[45,130],far=330,shadowFar=80,lift=0}={}){
   if(!kit?.has?.(name)||!kit.field)return null
   const h=natural(name)
   const list=rows.map(([x,z,a=0,tall=h,wide=1,deep=wide])=>{
    const y=ground(x,z)+lift,k=tall/h
    return [x,y,z,a,k,new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(Y,a),new T.Vector3(k*wide,k,k*deep))]
   })
   const f=kit.field(name,list,{cell:40,near,far,shadowFar,placed:true})
   parent.add(f.group);return f
  },
  // Clipped hedge from modules of one metre: ends in world metres, width and height.
  hedge(rows,opt={}){
   const list=[]
   for(const [x,z,X,Z,wide,tall] of rows){
    const l=Math.hypot(X-x,Z-z),n=Math.max(1,Math.round(l)),a=Math.atan2(-(Z-z),X-x)
    for(let i=0;i<n;i++)list.push([x+(X-x)*(i+.5)/n,z+(Z-z)*(i+.5)/n,a,tall,l/n,wide])
   }
   if(!kit?.has?.('plant_hedge_1m'))return null
   const b=new T.Box3().setFromObject(kit.get('plant_hedge_1m')),h=b.max.y-b.min.y,w=b.max.x-b.min.x,d=b.max.z-b.min.z
   return this.set('plant_hedge_1m',list.map(([x,z,a,tall,long,wide])=>[x,z,a,tall,long/w*h/tall*1.04,wide/d*h/tall]),{near:[30,70],far:210,...opt})
  }}
}
