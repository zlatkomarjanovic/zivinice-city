if(towerArea&&side.length){
 // Prefer the rear edge. No two pieces of furniture share a footprint.
 const rear=side.slice().sort((a,b)=>lens[b]-lens[a]+
   16*((nrm[b][0]-nrm[a][0])*(-.829)+(nrm[b][1]-nrm[a][1])*.56)*(rowHouse?1:0))
 const spaces=[]
 function claimSlot(k,u,d,r){
  const [x,z]=spot(k,u,d)
  if(spaces.some(([a,b,w])=>Math.hypot(a-x,b-z)<w+r+.21))return
  for(const du of [0,r,-r])for(const dv of [0,r,-r]){
   const [a,b]=spot(k,u+du,d+dv)
   if(!free(a,b,.17)||inside(p,a,b)||city.scene.userData.worksPaved?.(a,b))return
   if(Math.abs(ground(a,b)-ground(x,z))>.32)return
  }
  spaces.push([x,z,r])
  return [x,z]
 }
 function patio(k,u,d,r){
  const vertex=(s,t)=>{const [x,z]=spot(k,u+s,d+t);return [x,ground(x,z)+.084,z]}
  const hue=id%3===0?[.53,.48,.42]:[.64,.616,.575]
  for(const i of [-1,0])for(const j of [-1,0]){
   quad('conc',vertex(i*r,j*r),vertex((i+1)*r,j*r),vertex((i+1)*r,(j+1)*r),vertex(i*r,(j+1)*r),0,1,0,0,0,r,r,hue)
  }
 }
 for(const k of rear){
  const l=lens[k],rot=Math.atan2(nrm[k][0],nrm[k][1])
  const u=l*.46,d=rowHouse?5.85:3.75
  const anchor=claimSlot(k,u,d,1.86)
  if(!anchor)continue
  const [x,z]=anchor,y=ground(x,z)
  const type=Math.abs(id)%5
  if(type<3){
   patio(k,u,d,1.85)
   if(type===1)add('yard_pergola',x,y+.084,z,rot,1,1,1)
   add(type===2?'yard_shed':'yard_table_set',x,y+.084,z,rot,1,1,1)
   for(const sign of [-1,1]){
    const [a,b]=spot(k,u+1.5*sign,d+1.53)
    add('yard_pot',a,ground(a,b)+.084,b,rot,1,1,1)
   }
  }else add(type===3?'yard_clothesline':'tree_apple_a',x,y,z,rot,1,1,1)
  const q=claimSlot(k,l-.84,.8,.49)
  if(q)add('yard_barrel',q[0],ground(...q),q[1],rot,1,1,1)
  const tree=claimSlot(k,l*.91,d+2.5,1.6)
  if(tree)add(type%2?'tree_plum_a':'tree_apple_a',tree[0],ground(...tree),tree[1],rot+.73,1,1,1)
  break
 }
 for(const k of rear){
  const angle=Math.atan2(nrm[k][0],nrm[k][1])
  const pt=claimSlot(k,lens[k]*.64,2.52,1.19)
  if(!pt)continue
  if(!rowHouse&&i%2!==0)break
  visitors.push({id:200000+i,bx:pt[0],bz:pt[1],angle,dog:i%4===0,anim:i%7,pace:0,detailed:true})
  break
 }
}else if(side.length){
