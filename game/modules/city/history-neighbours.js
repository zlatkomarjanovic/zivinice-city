// Surveyed lots, not a citywide scatter. Rows store way, illustrative start
// and handoff, then an optional surveyed storey count. Years describe the
// reconstruction only. They must never be used as dated historical facts.
// The two corner returns in the city hall view follow the
// 1995-97 retail wave in Mujagić, Baština 11 (2019), pp 175-176.
const centre=[[944704832,1995,1996.25],[835820095,1995.55,1997,1]]
const school=[[238691541,1949,1950.5],[238691548,1954,1956],[238691706,1961,1962.7]]
const sites={
 // The mosque and its attached wing are one build in history-buildings.
 // Across the road a separate balcony layer extends outside the parcel.
 // Keep those blocks whole throughout the mosque sequence.
 gradska:centre,
 crkva:[[198926089,1971,1972],[198926088,1974,1975],[198926087,1982,1984]],
 kapelica:[school[0],[944701750,1961,1963],[944701749,1966,1968]],
 prva:school,
 druga:[[966828263,1981,1983],[966829751,1986,1987],[966829752,1997,1998.4],[966829748,2004,2006]],
 gimnazija:[[238961853,1980,1981],[238961857,1995,1997],[944715050,2003,2005]],
 mjesovita:[[238959770,1974,1976],[238959759,1979,1981],[944715055,1997,1999],[238959762,2005,2006.5]],
 // East street wall in boulevard-blocks.js. Blok I-III already stood
 // by 1992. These individual intervals are estimates, not opening dates.
 bulevar:[[238965718,1976,1979.5,5],[198669899,1980,1984,5],[238964246,1988,1992,1],[944704832,1995,1997,2]],
 kugla:[[944706664,1972,1973.5],[944706667,1975,1976,3],[944706668,1978,1979,2]],
 konjuh:[[944706658,1946,1948],[944706659,1947,1948],[944706661,1948,1949],[944704803,1952,1954]]
}
const {sin,cos,abs,min,max,round}=Math
// Minimum oriented rectangle with the ridge along the longer side. Only
// nominated parcels are fitted, once when the history is opened.
function survey(p){
 let best,area=Infinity
 for(let i=0;i<p.length;i++){
  const [x,z]=p[i],[X,Z]=p[(i+1)%p.length]
  if(x===X&&z===Z)continue
  const a=-Math.atan2(Z-z,X-x),c=cos(a),s=sin(a)
  const u=p.map(([x,z])=>x*c-z*s),v=p.map(([x,z])=>x*s+z*c)
  const w=max(...u)-min(...u),d=max(...v)-min(...v)
  if(w<d||w*d>=area||d<4)continue
  const U=min(...u)+w/2,V=min(...v)+d/2
  area=w*d;best=[U*c+V*s,V*c-U*s,w/2+.75,d/2+.75,a]
 }
 return best
}

// Rectangles are measured in the same s,v frame as boulevard.js. Slice
// the long flats into staggered stair cores instead of filling a whole box.
const east={
 238965718:[[-1.4,19.3,13.2,81.1],[[1.9,12.4,13.8,25.4],[-.1,17.6,25.8,36.1],[1,13,36.5,47.3],[-.2,18.1,47.7,58.5],[-.9,13.1,58.9,64.4],[1.2,18.8,64.8,72.5],[1.2,12.9,72.9,80.2]]],
 198669899:[[36.0,56.4,14.3,102.7],[[39.9,52.6,14.9,28.1],[39.9,54.3,28.5,43.2],[36.5,51.3,43.6,55.1],[36.5,54,55.5,60.4],[40,54.9,60.8,75.6],[37.8,52.4,76,88.1],[37.9,55.5,88.5,94.1],[41.1,51.3,94.5,102.5]]],
 238964246:[[58.5,82.6,13.4,37.1],[[59.6,68.6,14.1,36.85],[69,72.5,18,35.5],[72.9,81.6,14.5,36.55]]]
}
function makeLot(T,row,years,height,ground,mat,box){
 const [id,begin,end,storeys]=years
 let rect=survey(row[0])
 if(east[id]){
  const [left,right,front,back]=east[id][0],u=(left+right)/2,v=(front+back)/2
  const a=Math.atan2(6.78,2.61)
  rect=[94.635+u*cos(a)+v*sin(a),-437.2+u*sin(a)-v*cos(a),(right-left)/2+.48,(back-front)/2+.48,-a]
 }
 if(!rect)return
 const [x,z,hw,hd,yaw]=rect,c=cos(yaw),s=sin(yaw)
 const h=ground(x,z),floors=storeys||max(1,min(8,round(height/3.2)))
 const rise=storeys?3.05:max(2.9,min(3.6,height/floors))
 const plaster=({238965718:0xd8d2c6,198669899:0xe9dcc0,238964246:0x73554d})[id]??[0xe3dac9,0xd3cec2,0xe6cda0,0xb5c6bf,0xe2b599][id%5]
 const clay=id%2?0x994930:0x7b4737,coping=0xc1bebb,concrete=0x9e9c91,glazing=0x436171
 const obj=new T.Object3D(),rows=[],timber=0xab8057,foundation=0x9b8467
 let gable=null
 const put=(t,col,u,y,v,w,H,d,rot=0,pitch=0)=>{
  obj.position.set(u,y,v);obj.rotation.set(pitch,rot,0,'YXZ');obj.scale.set(w,H,d);obj.updateMatrix()
  rows.push({t,col,mat:obj.matrix.clone()})
 }
 function build(U,V,W,D,delay,pitched){
  const putAt=(t,col,u,y,v,...args)=>put(delay+(1-delay)*t,col,u+U,y,v+V,...args)
  const a=W/2,b=D/2
  let low=h,high=h
  for(const u of [U-a,U+a])for(const v of [V-b,V+b]){
   const local=ground(x+c*u+s*v,z-s*u+c*v)
   low=min(low,local);high=max(high,local)
  }
  const base=high-h+.31,bottom=low-h-.62
  putAt(0,foundation,0,(bottom+base)/2-.05,0,W+.28,base-bottom-.1,D+.28)
  for(const k of [-1,1])putAt(.02,timber,0,base-.09,k*(b+.07),W+.26,.194,.11)
  putAt(.06,concrete,0,base,0,W,.16,D)
  for(let floor=0;floor<floors;floor++){
   const t=p=>.077+.79*(floor+p)/floors,y=base+floor*rise
   const cols=max(2,round(W/4.2)),span=(W-.42)/cols
   for(let j=0;j<=cols;j++)for(const k of [-1,1]){
    const p=(j/cols-.5)*(W-.42)
    putAt(t(.13*j/cols),concrete,p,y+rise/2,k*(b-.2),.32,rise,.32)
   }
   if(W>9&&D>7)putAt(t(.14),0xb17054,-a*.25,y+rise/2,0,2.7,rise,3.4)
   for(let i=0;i<4;i++){
    const r=i*Math.PI/2,q=cos(r),l=sin(r),width=i%2?D-.45:W,depth=i%2?W:D
    const n=max(2,round(width/(floor?3.45:3.95))),step=width/n
    for(let j=0;j<n;j++){
     const u=(j+.5)*step-width/2
     const door=!i&&!floor&&j===Math.floor(n/2)
     const sill=door?.085:floor?.84:.49,cap=rise-.48,open=step*(door?.57:.6)
     const part=(stage,col,X,Y,v,w,H,d)=>{
      const Z=depth/2+v
      putAt(t(stage+.13*j/n+.035*i),col,q*X+l*Z,y+Y,q*Z-l*X,w,H,d,r)
     }
     const wall=floor?plaster:0xb9ad99
     part(.19,wall,u,sill*.5,-.13,step,sill,.26)
     for(const side of [-1,1])part(.29,wall,u+side*(step+open)*.25,(sill+cap)/2,-.13,(step-open)*.5,cap-sill,.26)
     part(.4,wall,u,cap+.18,-.13,step,.36,.26)
     part(.62,glazing,u,(cap+sill)/2,-.115,open,cap-sill,.065)
     part(.68,coping,u,(cap+sill)/2,-.063,.075,cap-sill,.094)
     part(.69,coping,u,sill,-.031,open+.07,.094,.29)
     if(floor&&!(j%3)&&floors>=3){
      part(.71,coping,u,.12,.29,open+.18,.14,.6)
      part(.74,0x62686d,u,.58,.55,open+.17,.84,.06)
     }
    }
   }
   putAt(t(.49),concrete,0,y+rise,0,W+.05,.24,D+.05)
  }
  const Y=base+floors*rise+.12
  if(pitched){
   const r=.48,L=(b+.26)/cos(r),peak=Y+Math.tan(r)*b
   // Two end walls terminate on the sloped rafters. Both faces remain
   // solid during the interval before the roof courses have been laid.
   const wall=new T.BufferGeometry()
   wall.setAttribute('position',new T.Float32BufferAttribute([
    -a,Y,-b, -a,peak,0, -a,Y,b, a,Y,-b, a,Y,b, a,peak,0
   ],3))
   wall.computeVertexNormals()
   gable=new T.Mesh(wall,new T.MeshStandardMaterial({color:plaster,roughness:.8,side:T.DoubleSide}))
   gable.castShadow=gable.receiveShadow=gable.userData.periodStage=true
   gable.visible=false
   for(let i=0;i<2;i++)for(let j=0;j<10;j++){
    const k=2*i-1,step=(W+.54)/10
    putAt(.907+.003*(j+10*i),clay,(j-4.5)*step,peak-sin(r)*L*.5,k*(b+.26)*.5,step+.002,.18,L,0,k*r)
   }
   putAt(.969,clay,0,peak+.05,0,W+.59,.19,.31)
   putAt(.98,0x905c48,-W*.23,peak-.13,.8,.51,1.4,.55)
  }else{
   putAt(.91,0x636668,0,Y+.06,0,W,.11,D)
   for(const k of [-1,1])putAt(.93,coping,0,Y+.15,k*(b-.08),W,.32,.16)
   for(const k of [-1,1])putAt(.95,coping,k*(a-.08),Y+.15,0,.16,.32,D-.32)
   if(W>14)putAt(.97,plaster,-a*.36,Y+.84,0,3.2,1.67,2.8)
  }
 }
 // Return around the small service court at the east end of the mosque.
 if(east[id]){
  const [[l,r,f,b],cores]=east[id]
  for(const [i,[L,R,F,B]] of cores.entries()){
   build((L+R-l-r)/2,(f+b-F-B)/2,R-L,B-F,.58*i/cores.length,false)
  }
 }else if(id===835820095){
  const sign=cos(yaw)>0?1:-1
  build(-11*sign,0,16.8,22.5,0,false)
  build(5.1*sign,6.1*sign,15.4,10.4,.14,false)
  build(16.2*sign,1.55*sign,6.8,19.55,.26,false)
 }else build(0,0,2*hw-1.86,2*hd-1.86,0,floors<=2&&hw<15&&id!==944704832)
 rows.sort((a,b)=>a.t-b.t)
 const mesh=new T.InstancedMesh(box,mat,rows.length),ink=new T.Color()
 mesh.position.set(x,h,z);mesh.rotation.y=yaw
 if(gable)mesh.add(gable)
 mesh.name='Parcela '+id;mesh.receiveShadow=mesh.castShadow=mesh.userData.periodStage=true
 mesh.userData.estimate=[begin,end]
 rows.forEach((r,i)=>{mesh.setMatrixAt(i,r.mat);mesh.setColorAt(i,ink.setHex(r.col))})
 mesh.computeBoundingSphere()
 mesh.visible=false
 return {mesh,rect,gable,closeGable:begin+.87*(end-begin),end,days:rows.map(r=>begin+r.t*(end-begin))}
}
export function neighbours({T,scene,D,site,ground}){
 const root=new T.Group(),bounds=[],lots=[]
 // No detached sites around the mosque. Do not allocate geometry for it.
 if(!sites[site.id]){root.visible=false;return {root,bounds,set(){},dispose(){}}}
 root.name='Okolina · '+site.title
 root.userData.interpretation='Okolne zgrade su prostorna rekonstrukcija. Redoslijed gradnje je procjena.'
 const mat=new T.MeshStandardMaterial({roughness:.76}),box=new T.BoxGeometry()
 const pending=new Map((sites[site.id]||[]).map(a=>[a[0],a]))
 for(const row of D?.blocks||[]){
  if(!pending.size)break
  const [,id]=row,years=pending.get(id)
  if(!years||D.retired?.has(id))continue
  pending.delete(id)
  const lot=makeLot(T,row,years,D.houseHeight?.(row)||6.5,ground,mat,box)
  if(lot){root.add(lot.mesh);lots.push(lot)}
 }
 root.visible=false;scene.add(root)
 let disposed=false
 function set(year){
  if(disposed)return
  bounds.length=0;root.visible=false
  for(const {mesh,rect,gable,closeGable,end,days} of lots){
   const active=Number.isFinite(year)&&year<end
   if(active)bounds.push(rect)
   if(gable)gable.visible=active&&year>=closeGable
   let lo=0,hi=active?days.length:0
   while(lo<hi){
    const mid=(lo+hi)>>1
    if(days[mid]<=year)lo=mid+1
    else hi=mid
   }
   mesh.count=lo;mesh.visible=lo>0
   if(lo)root.visible=true
  }
 }
 return {root,set,bounds,dispose(){
  if(disposed)return
  disposed=true;bounds.length=0;scene.remove(root)
  for(const {mesh,gable} of lots){
   if(gable){gable.geometry.dispose();gable.material.dispose()}
   mesh.dispose()
  }
  box.dispose();mat.dispose()
 }}
}
