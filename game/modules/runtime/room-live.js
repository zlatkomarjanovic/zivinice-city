// The rooms to walk into while the game runs: made in small steps when the player comes near,
// taken away far off, with doors that open by themselves, people behind the counter and opening
// hours. Plans: room-enter.js, places: room-sites.js.
//
//   const inside=roomsLive({...})
//   inside.open(poly,X,Z)   true where one may stand although the outline of a house says no
//   inside.height(X,Z)      floor above the ground there or null
//   inside.value(X,Z)       0 outside to 1 inside, for light and rain
//   inside.tick(dt)
//   inside.cafes            [{seats,open()}] for the guests of crowd.js
import {plan,sizeOf} from './room-enter.js'
import {enterSites} from './room-sites.js'
import {mesher} from './engine/tile-cut.js'
import {box,soft,tube,ONE,axes} from './room-base.js'
import {furniture,prepareRooms,prepareStep,setUp} from './rooms.js'
import {addFixture} from './fixture-lights.js'
const {min,max,abs,hypot,sin,cos,exp}=Math
export const NEAR=46,FAR=95,CALM=6
export const HOURS={cafe:[7,23],shop:[7,21],market:[7,22],school:[7,19],council:[7,16],clothes:[9,21]}
export const openAt=(kind,h)=>{const q=HOURS[kind];return !q||h>=q[0]&&h<q[1]}
export function roomsLive({T,scene,blocks,ground,stations,health,player,councilFloor=null,stationGround=null,lift=()=>0,game=()=>null,hour=()=>12}){
 const left=[],sites=enterSites({blocks,ground,stationGround,stations,health,councilFloor}).filter(s=>{const bad=s.buried||s.rise>(s.station!==undefined?1.4:.9)||s.step>.75||s.step<-.1;if(bad)left.push([s.id,s.buried,s.rise,s.step]);if(bad)console.info('[rooms] left out',s.id,s.rise.toFixed(2),s.step.toFixed(2));return !bad})
 const states=sites.map(site=>({site,p:null,made:[],todo:null,ready:false,swing:0,want:0,leaf:null,glass:null,clerk:null,guests:[],next:0,lamps:false,r:hypot(max(abs(site.a0),site.a1),site.depth)+2}))
 const identity=new T.Matrix4(),clear=new T.MeshStandardMaterial({color:0x9db2b6,transparent:true,opacity:.17,roughness:.06,metalness:.25,envMapIntensity:1.2,depthWrite:false,side:T.DoubleSide});clear.name='Room glass'
 const town=()=>scene.userData.town?.loose&&scene.userData.town?.carve?scene.userData.town:null
 let time=0,at=null,stay=null,look=0
 const planOf=s=>s.p??=plan(s.site)
 const openNow=s=>openAt(s.site.kind,hour())
 // ---- questions of the game, many in each frame ----
 function find(X,Z){for(let k=0;k<states.length;k++){const s=states[k],x=X-s.site.x,z=Z-s.site.z;if(x*x+z*z<s.r*s.r){const a=x*s.site.nz-z*s.site.nx,d=x*s.site.nx+z*s.site.nz;if(a>s.site.a0-.1&&a<s.site.a1+.1&&d>-(s.site.porch||1.1)-.05&&d<s.site.depth+.1)return {s,a,d}}}return null}
 function open(poly,X,Z){
  const q=find(X,Z);if(!q||!town()||player().driving)return false
  // Whoever is inside may always leave.
  if(!openNow(q.s)&&stay!==q.s)return false
  return planOf(q.s).free(q.a,q.d)
 }
 function height(X,Z){const q=find(X,Z);if(!q||!town()||q.d<-.3)return null;return planOf(q.s).within(q.a,q.d)?q.s.site.y-ground(X,Z)-lift():null}
 function value(X,Z){const q=find(X,Z);if(!q||!q.s.ready||!planOf(q.s).within(q.a,q.d))return 0;return max(0,min(1,(q.d+.2)/1.4))}
 // ---- making and taking away ----
 // Around the door instead of around the middle of the town, as all loose things are kept.
 const near=(m,{x,y,z})=>{for(const t of m.tri)t.p=t.p.map(q=>[q[0]-x,q[1]-y,q[2]-z]);return m}
 function begin(s){s.todo=planOf(s).tasks.slice();s.k=0}
 function advance(s){
  const t=town();if(!t)return
  if(s.todo.length){const m=s.todo.shift()();if(m.count){const o=t.loose('room '+s.site.id+' '+s.k++,near(m,s.site),1);identity.makeTranslation(s.site.x,s.site.y,s.site.z).toArray(o.matrix,0);o.n=0;o.flush();s.made.push(o)}return}
  finish(s,t)
 }
 function finish(s,t){
  const p=s.p,{door,F}=p,leafs=s.site.kind==='station'||s.site.glaze||door.w>1.5?2:1,w=door.w/leafs,m=mesher(),L=axes([0,0,0],[1,0,0],[0,0,1]),glazed=s.site.kind!=='home'
  const steel=s.site.kind==='cafe'?'wood_walnut':s.site.kind==='home'?'wood_oak_dark':/school|health|council/.test(s.site.kind)?'paint_metal_white':'paint_metal_anthracite'
  if(glazed){for(const [a,b,y,q] of [[0,.07,0,door.h],[w-.07,w,0,door.h],[.07,w-.07,0,.16],[.07,w-.07,door.h-.08,door.h]])box(m,L,a,b,y+.01,q-.01,-.02,.02,steel);box(m,L,.07,w-.07,1.0,1.05,-.03,-.02,'metal_stainless')}
  else{soft(m,L,0,w,.01,door.h-.01,-.025,.025,.006,steel);for(const y of [.18,1.12])soft(m,L,.12,w-.12,y,y+.78,-.034,.034,.008,steel);box(m,L,w-.12,w-.06,1.0,1.03,-.09,.09,'metal_brass')}
  s.leaf=t.loose('room door '+s.site.id,m,leafs);s.leafs=leafs;s.w=w;s.glazed=glazed
  const pos=[],pane=(P,a0,a1,y0,y1,d)=>{const q=[P(a0,y0,d),P(a1,y0,d),P(a1,y1,d),P(a0,y1,d)];for(const i of [0,1,2,0,2,3])pos.push(...q[i])}
  if(p.panes.length){for(const [a0,a1,y0,y1,d] of p.panes)pane(F.P,a0,a1,y0,y1,d);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();s.glass=new T.Mesh(g,clear);s.glass.name='Room panes';s.glass.renderOrder=3;scene.add(s.glass)}
  if(glazed){s.sheets=[];for(let k=0;k<leafs;k++){const e=new T.Mesh(new T.PlaneGeometry(w-.14,door.h-.24),clear);e.matrixAutoUpdate=false;e.renderOrder=3;e.name='Room door pane';scene.add(e);s.sheets.push(e)}}
  s.cut='room '+s.site.id;t.carve(s.cut,{vols:p.vols,box:null})
  for(const o of s.made){o.n=1;o.flush()}
  if(!s.lamps){s.lamps=true;for(const l of p.lights)addFixture(scene,{x:l.x,y:l.y,z:l.z},l.hex,l.radius,l.power,.42)}
  s.todo=null;s.ready=true;s.pose=-1;pose(s)
 }
 const M=new T.Matrix4(),N=new T.Matrix4()
 function pose(s){
  if(abs(s.swing-s.pose)<.002)return;s.pose=s.swing
  const {door,F}=s.p,k=s.swing,n=s.leafs
  for(let i=0;i<n;i++){
   // Two leaves slide aside, one swings inwards.
   const dir=n===1||i===0?1:-1,slide=n===2?k*s.w*.92:0,ang=n===1?k*1.62:0,a=door.a-dir*(door.w/2+slide),c=cos(ang),q=sin(ang),o=F.P(a,0,n===2?(s.site.glaze?-.06:.03):.06)
   const A=[0,1,2].map(j=>dir*F.A[j]*c+F.D[j]*q),D=[0,1,2].map(j=>F.D[j]*c-dir*F.A[j]*q)
   M.set(A[0],0,D[0],o[0],A[1],1,D[1],o[1],A[2],0,D[2],o[2],0,0,0,1);M.toArray(s.leaf.matrix,i*16)
   if(s.sheets){N.makeTranslation(s.w/2,door.h/2+.04,0);s.sheets[i].matrix.multiplyMatrices(M,N);s.sheets[i].matrixWorldNeedsUpdate=true}
  }
  s.leaf.n=n;s.leaf.flush()
 }
 function away(s){
  for(const o of s.made)o.dispose();s.made=[];s.leaf?.dispose();s.leaf=null
  if(s.glass){scene.remove(s.glass);s.glass.geometry.dispose();s.glass=null}for(const e of s.sheets||[]){scene.remove(e);e.geometry.dispose()}s.sheets=null
  if(s.cut){town()?.mend(s.cut);s.cut=null}
  s.todo=null;s.ready=false;leave(s)
 }
 // ---- people ----
 const acts=()=>game()?.acts
 function leave(s){const A=acts();for(const q of [s.clerk,...s.guests])if(q&&A&&q.a.act===q){q.a.hidden=true;A.release(q.a)}s.clerk=null;s.guests=[]}
 function person(s,spot,female,seed){
  const A=acts();if(!A)return null
  const d=s.p.world(spot.a+sin(spot.yaw)*0,spot.d),q=A.spawn({x:d[0],z:d[1],turn:spot.yaw,female,mode:'go',seed});if(!q)return null
  q.venue=true
  q.goal={x:d[0],z:d[1],v:1.1,stop:.5,lookX:d[0]+sin(spot.yaw)*3,lookZ:d[1]-cos(spot.yaw)*3};return q
 }
 function staff(s){
  const p=s.p,want=openNow(s)&&s.ready&&s.near<34
  if(!want){if(s.clerk||s.guests.length)leave(s);return}
  const spot=p.spots.find(q=>q.type==='clerk')
  if(s.clerk&&s.clerk.a.act!==s.clerk){s.clerk=null;s.next=time+90}
  if(spot&&!s.clerk&&time>s.next){s.clerk=person(s,spot,s.site.id.length%2===0,3+s.site.id.length);if(!s.clerk)s.next=time+5}
  if(s.clerk&&s.clerk.mode==='back')acts().set(s.clerk,'go')
  if(s.site.kind==='cafe'&&!s.guests.length&&hour()>8&&hour()<22){const g=p.spots.find(q=>q.type==='stand');const q=g&&person(s,g,false,11);if(q)s.guests.push(q)}
 }
 for(const n of ['fridge','rack','till','smokes','coffeebar','freezer','machine','door','bin'])sizeOf(n)
 let working=null
 function tick(dt){
  time+=dt;const p=player();if(!town())return
  const q=p.air||p.driving?null:find(p.x,p.z);at=q&&q.d>.05&&planOf(q.s).within(q.a,q.d)?q.s:null
  if(at)stay=at;else if(stay&&hypot(p.x-stay.site.x,p.z-stay.site.z)>1.7)stay=null
  if((look-=dt)<0){look=.3
   for(const s of states){
    s.near=max(0,hypot(p.x-s.site.x,p.z-s.site.z));if(p.air)s.near=hypot(s.near,p.alt||0)
    // Nobody walks in from a moving car: the rooms wait until it slows down.
    if(s.near<NEAR&&!s.ready&&!s.todo&&!(p.driving&&p.speed>CALM))begin(s);else if(s.near>FAR&&(s.ready||s.todo)&&at!==s)away(s)
    if(s.ready)staff(s)
   }
  }
  // Standing inside before it was made, after a jump on the map: all at once.
  if(at&&!at.ready){if(!at.todo)begin(at);while(at.todo)advance(at)}
  else{if(!working?.todo)working=states.filter(s=>s.todo).sort((a,b)=>a.near-b.near)[0]||null;if(working)advance(working)}
  for(const s of states)if(s.ready){
   const x=p.x-s.site.x,z=p.z-s.site.z,a=x*s.site.nz-z*s.site.nx,d=x*s.site.nx+z*s.site.nz
   // Match the collision exemption until the last visitor clears the threshold.
   s.want=!p.driving&&!p.air&&abs(a-s.p.door.a)<1.9&&abs(d)<2.7&&(openNow(s)||stay===s)?1:0
   if(abs(s.want-s.swing)>.001){s.swing+=(s.want-s.swing)*(1-exp(-dt*6));pose(s)}
  }
 }
 return {open,height,value,tick,cafes:states.filter(s=>s.site.kind==='cafe').map(s=>({seats:planOf(s).seats,open:()=>s.ready&&openNow(s)})),sites:states,left,get inside(){return at?.site.id||''}}
}
