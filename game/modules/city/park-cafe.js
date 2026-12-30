import {fittings} from './square-kit.js'

// Way 198669896. Use its actual west wall and the owner's pin on that wall.
// The finish, furniture and programme of the two windows are an interpretation.
const X=63.705,Z=-323.83,A=Math.atan2(-18.52,-8.27),c=Math.cos(A),s=Math.sin(A)
export const cafePoint=(u,v)=>[X+c*u+s*v,Z-s*u+c*v]
const local=(x,z)=>[c*(x-X)-s*(z-Z),s*(x-X)+c*(z-Z)]
export function removeCafeAwning(g,key){
 if(key!=='sand'&&key!=='wood')return
 const p=g.attributes.position,index=g.index?.array,N=index?.length??p.count,keep=[]
 if(g.boundingSphere&&Math.hypot(g.boundingSphere.center.x-X,g.boundingSphere.center.z-Z)>g.boundingSphere.radius+13)return
 for(let i=0;i<N;i+=3){
  const a=index?index[i]:i,b=index?index[i+1]:i+1,d=index?index[i+2]:i+2
  const avg=f=>(f.call(p,a)+f.call(p,b)+f.call(p,d))/3
  const y=avg(p.getY)
  if(y>9.78&&y<10.89){
   const [u,v]=local(avg(p.getX),avg(p.getZ))
   if(Math.abs(u)<10.19&&v>-.09&&v<1.38)continue
  }
  keep.push(a,b,d)
 }
 if(keep.length!==N)g.setIndex(keep)
}
export function parkCafe({T,scene,D,kit,ground,reduced}){
 const Y=ground(X,Z)+.311,ink=0x253431,oak=0x89583a,cream=0xebe4d0,brass=0xc09859
 const bar=fittings(T,scene,'Kafić · terasa kod kapije',X,Y,Z,A)
 const {box,metal,post,glow}=bar
 const limits=[],models=new Map()
 function model(id,u,v,turn=0,scale=[1,1,1]){
  if(!kit?.has?.(id))return false
  if(!models.has(id))models.set(id,[])
  const transform=new T.Matrix4().makeRotationY(turn).scale(new T.Vector3(...scale)).setPosition(u,0,v)
  models.get(id).push(transform)
  return true
 }
 function solid(left,right,back,front){
  D.blocks.push([[[left,back],[left,front],[right,front],[right,back]].map(p=>cafePoint(...p)),0])
 }
 // A level terrace on the gently sloping pedestrian approach. The outside
 // corners stop short of the service drive and leave a central aisle.
 box(0,-.476,2.55,13.74,.442,5.27,0x716863)
 for(let j=0;j<34;j++)box(0,-.036,.071+.151*j,13.681,.036,.144,[0x997050,0x986c4b,0x875e42,0x996b49][(j*3)%4])
 box(0,-.155,5.164,13.75,.156,.075,0x775037)
 const pane=new T.MeshStandardMaterial({color:0x97babd,metalness:.2,roughness:.13,transparent:true,opacity:.195,depthWrite:false})
 box(0,0,.214,13.707,2.998,.491,0x342923)
 box(0,2.699,1.045,13.85,.168,2.132,ink)
 for(const side of [-1,1]){
  const u=side*3.459
  model('shop_int_cafe',u,1.887,0,[2.09,.968,.482])
  box(6.72*side,0,1.065,.269,2.814,2.093,ink)
  for(let j=0;j<3;j++){
   const t=u+(j-1)*2.092
   bar.mesh(new T.PlaneGeometry(2.061,2.597),pane,t,1.353,1.967)
   for(const k of [-1,1])metal(t+k*1.022,0,1.996,.052,2.685,.092,ink)
   metal(t,2.164,2.004,2.074,.048,.093,ink)
   metal(t,.071,2.005,2.062,.091,.095,ink)
  }
  for(let j=0;j<4;j++)box(side*(.053+.077*j),0,1.988,.059,2.689,.179,oak)
  metal(side*.507,.731,2.071,.027,.694,.03,brass)
  for(const y of [.8,1.353])metal(side*.507,y,2.031,.032,.025,.119,brass)
  if(side===1)solid(-6.83,6.83,.02,2.053)
  // Light canvas under a powder-coated frame, independent sliding tracks.
  const green=0x27493f
  for(let j=0;j<18;j++){
   const x=(j+.5)*.377*side
   box(x,2.606,3.537,.378,.047,3.364,j%6===0?0xe0d5bb:green,0,.112)
   box(x,2.259,5.194,.377,.202,.045,j%6===0?0xe0d5bb:green)
  }
  for(let j=0;j<3;j++){
   const x=(.059+j*3.325)*side
   metal(x,2.544,3.553,.071,.078,3.396,ink,0,.112)
   if(j){
    post(x,2.257,3.056,.019,.325,.019,ink)
    bar.part('pot',x,2.114,3.056,.233,.161,.233,brass)
    glow(x,2.102,3.056,.144,.02,.144,0xffce82)
   }
  }
  metal(side*6.691,0,5.051,.092,2.424,.092,ink)
  box(side*6.683,.152,3.53,.102,.481,2.8,0x334841)
  for(let i=0;i<11;i++)box(side*6.686,.08+i*.07,3.547,.128,.038,2.83,oak)
  solid(side*6.56,side*6.8,2,5.12)
  for(let j=0;j<2;j++){
   const x=side*(2.304+j*2.855),v=3.918
   model('cafe_table_round',x,v)
   solid(x-1.053,x+1.053,v-.36,v+.36)
   for(const k of [-1,1]){
    const chair=x+k*.775
    if(model('cafe_chair_rattan',chair,v,-k*Math.PI/2)&&j===0){
     const [a,b]=cafePoint(chair,v)
     ;(D.monteSeats??=[]).push([a,Y,b,Math.atan2(-k*c,-k*s),.46])
    }
    post(x+.218*k,.749,v,.142,.013,.142,cream)
    post(x+.218*k,.763,v,.088,.076,.088,cream)
    post(x+.218*k,.84,v,.079,.002,.079,0x412b1e)
    metal(x+.17*k,.763,v+.069,.014,.006,.113,0xc7c5bb,-.45)
   }
   post(x,.749,v+.192,.074,.112,.074,0x758881)
   for(let j=0;j<6;j++)bar.leaf(x+Math.sin(j)*.021,.837,v+.192+Math.cos(j)*.022,.063,.128,.042,j%2?0x49693a:0x6e914f,j,.43)
  }
  model('centre_cypress_pot',side*6.39,2.583,0,[.67,.67,.67])
 }
 metal(0,2.375,5.133,13.64,.081,.085,ink)
 box(0,2.82,.284,13.81,.556,.561,ink)
 for(const y of [2.867,3.279])metal(0,y,.577,13.738,.019,.049,brass)
 bar.label('K A F A     /     E S P R E S S O',0,2.962,2.127,4.428,.419,'#233831','#f6e4bf')
 box(0,2.731,2.063,4.469,.457,.107,ink)
 model('cafe_menu_board',-1.03,4.875,.268,[.9,.9,.9])
 D.circles.push([...cafePoint(-1.03,4.875),.255])
 for(const [id,rows] of models){
  const o=kit.instanced(id,rows,{lod:reduced?1:0})
  bar.root.add(o);limits.push([o,id==='shop_int_cafe'?97:72])
 }
 bar.finish()
 const height=(x,z)=>{
  if(x<53||x>68||z< -334||z> -315)return null
  const [u,v]=local(x,z)
  return Math.abs(u)<6.87&&v>0&&v<5.204?Y-ground(x,z):null
 }
 return {root:bar.root,height,view:['Kafić · park',...cafePoint(2.59,8.51),Math.atan2(-s*8.51-c*2.59,c*8.51-s*2.59),-.038],
  tick(x,z,alt,night){
   const d=(x-X)**2+(z-Z)**2+alt*alt
   bar.root.visible=d<215*215
   if(!bar.root.visible)return
   for(const [o,range] of limits)o.visible=d<range*range
   bar.root.userData.detail(d)
   pane.opacity=.195-.101*night
  }}
}
