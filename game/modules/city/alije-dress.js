// Ulica Alije Izetbegovica: what stands on the pavement, from the film of 28 September 2024 (minutes 00:20 to 05:30):
// lettered pylons, the red drinks fridge, terraces, clothes rails, bollards. Positions in metres along the street
// and offset (positive = west), read off the film (estimated to about one metre).
import {WALK_LIFT} from './alije-roads.js'
export const pylons=[
 {m:497,off:5.1,text:'FASHION',bg:'#1c1b1d',fg:'#ffffff',h:4.2,foot:false},
 {m:488.5,off:5.1,text:'APOTEKA',bg:'#1f4fa3',fg:'#ffffff',h:4,foot:true},
 {m:322,off:5.2,text:'APOTEKA',bg:'#1f4fa3',fg:'#ffffff',h:4,foot:true},
 {m:333.5,off:-5.2,text:'APOTEKA',bg:'#b7232c',fg:'#ffffff',h:3.8,foot:false},
 {m:530,off:-5.2,text:'APOTEKA',bg:'#23408f',fg:'#ffffff',h:3.2,foot:false}
]
export const fridges=[{m:361.2,off:-8.6,color:'#b3202b',text:'Coca-Cola'},{m:311.9,off:9.2,color:'#b3202b',text:''}]
const line=(n,from,step,off)=>Array.from({length:n},(_,i)=>[from+i*step,off])
export const items=[
 ...line(5,534.5,2,-8.7).map(([m,off])=>({asset:'shop_clothes_rail',m,off})),
 ...line(4,517.5,1.8,9.6).map(([m,off])=>({asset:'shop_clothes_rail',m,off})),
 ...line(4,506,1.5,4.5).map(([m,off])=>({asset:'prop_bollard',m,off})),
 {asset:'prop_adboard',m:466.6,off:-6.6},{asset:'cafe_menu_board',m:462,off:7.6},{asset:'cafe_icecream_freezer',m:317.6,off:8.2},
 ...line(3,351,3.6,-12.4).map(([m,off])=>({asset:'cafe_parasol_red',m,off})),
 {asset:'cafe_parasol_green',m:503,off:-7},{asset:'cafe_parasol_green',m:507.5,off:-7},
 ...line(6,286,2.4,7.7).map(([m,off])=>({asset:'cafe_planter_trough',m,off})),
 ...line(4,350.5,2.8,-10.3).map(([m,off])=>({asset:'cafe_planter_trough',m,off}))
]
export const tables=[[287,8.8],[291,8.8],[295,8.8],[350.6,-12.6],[354,-12.6],[357.6,-12.6],[328,-13],[331.4,-13],[334.6,-13],[503,-7],[507.5,-7],[303,-9.4],[307,-9.4]]
export function dress(city,street){
 const {T,scene,ground,kit}=city,group=new T.Group();group.name='alije-dress';group.userData.street=true
 const at=(m,o)=>{const p=street.point(m,o);return {...p,y:ground(p.x,p.z)+WALK_LIFT}}
 // local +z looks at the carriageway
 const face=(p,o)=>Math.atan2(-p.dz,p.dx)+(o>0?Math.PI:0)
 const mats=new Map(),flat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.55}));return mats.get(c)}
 const label=(text,bg,fg)=>{
  const c=document.createElement('canvas');c.width=128;c.height=1024;const x=c.getContext('2d')
  x.fillStyle=bg;x.fillRect(0,0,128,1024);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle'
  const step=Math.min(118,960/text.length);x.font='bold '+Math.round(step*.86)+'px Arial'
  ;[...text].forEach((ch,i)=>x.fillText(ch,64,512+(i-(text.length-1)/2)*step))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,roughness:.5})
 }
 // the letters stand one above the other on both broad sides, which look up and down the street
 for(const s of pylons)try{
  const p=at(s.m,s.off),g=new T.Group(),foot=s.foot?.5:0,plate=label(s.text,s.bg,s.fg),side=flat(s.bg)
  const box=new T.Mesh(new T.BoxGeometry(.62,s.h,.24),[side,side,side,side,plate,plate]);box.position.y=foot+s.h/2;g.add(box)
  if(foot){const f=new T.Mesh(new T.BoxGeometry(.9,foot,.55),flat('#9a978f'));f.position.y=foot/2;g.add(f)}
  g.traverse(o=>{o.castShadow=o.receiveShadow=true})
  g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;group.add(g)
 }catch(e){console.error('[alije-dress] pylon',e)}
 for(const f of fridges)try{
  const p=at(f.m,f.off),g=new T.Group(),b=new T.Mesh(new T.BoxGeometry(.66,1.9,.62),flat(f.color));b.position.y=.95;g.add(b)
  const w=new T.Mesh(new T.BoxGeometry(.54,1.35,.02),flat('#26323a'));w.position.set(0,.85,.315);g.add(w)
  g.position.set(p.x,p.y,p.z);g.rotation.y=face(p,f.off);g.traverse(o=>{o.castShadow=true});group.add(g)
 }catch(e){console.error('[alije-dress] fridge',e)}
 // The removed building's kit claim covers the Picasso terrace. Only
 // hand-placed pieces under this canopy may bypass that old exclusion.
 const rows=new Map(),terrace=new Map(),put=(name,p,yaw,target=rows)=>{if(!kit?.has?.(name))return;if(!target.has(name))target.set(name,[]);target.get(name).push([p.x,p.y,p.z,yaw,1])}
 for(const i of items){const p=at(i.m,i.off);put(i.asset,p,face(p,i.off))}
 tables.forEach(([m,o],k)=>{
  const p=at(m,o),picasso=m>326.5&&m<336.6&&o<-10.6&&o>-15.4,target=picasso?terrace:rows
  put('cafe_table_square',p,p.yaw,target)
  if(picasso&&kit?.has?.('cafe_table_square'))city.D?.circles?.push([p.x,p.z,.84])
  for(let c=0;c<(k%3?4:3);c++){
   const a=c*Math.PI/2-p.yaw+.065*(k%4),x=p.x+Math.cos(a)*.78,z=p.z+Math.sin(a)*.78
   put('cafe_chair_alu',{x,y:ground(x,z)+WALK_LIFT,z},-a-Math.PI/2,target)
  }
 })
 for(const m of [327.75,335.35]){
  const p=at(m,-10.98);put('cafe_planter_trough',p,face(p,-10.98),terrace)
 }
 const board=at(333.25,-10.98);put('cafe_menu_board',board,face(board,-10.98),terrace)
 for(const target of [rows,terrace])for(const [name,list] of target)try{group.add(kit.field(name,list,{near:[26,60],far:150,placed:target===terrace}).group)}catch(e){console.error('[alije-dress] '+name,e)}
 scene.add(group);return group
}
