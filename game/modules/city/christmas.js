// Christmas in and at the church, built only in the season: a crib beside the altar, green
// garlands, poinsettias, a wreath on each door and one string of small bulbs outside. The two
// firs are in fir.js. Boxes, rods and balls go into the shared instanced sets of church.js.
import {shell,gable} from './church-parts.js'
export function christmasTrim({T,season,outside,block,beam,ball,rod,F}){
 const ch=F+.45,PI2=Math.PI*2,V=(...a)=>new T.Vector3(...a)
 let seed=2412
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const wood=0x6b4630,straw=[0xc9a24c,0xb88c3a,0xd8b866],green=[0x2f5a35,0x3f6d3a,0x264a2c],red=0xd02632,gold=0xc89436
 // Short twigs around a line, with a berry here and there.
 function garland(layer,path,r,step,berries=.12){
  for(let i=1;i<path.length;i++){
   const a=V(...path[i-1]),b=V(...path[i]),n=Math.max(1,Math.round(a.distanceTo(b)/step))
   for(let j=0;j<n;j++){
    const p=a.clone().lerp(b,(j+rnd())/n),d=V(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(r*(.8+.6*rnd()))
    beam(layer,green[j%3],p.clone().sub(d).toArray(),p.clone().add(d).toArray(),.02,'wall')
    if(rnd()<berries)block(layer,red,p.x+d.x*.8,p.y+d.y*.8-.015,p.z+d.z*.8,.032,.032,.032,'wall',0,0,0,ball)
   }
  }
 }
 const hang=(a,b,drop,n=8)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-drop*4*t*(1-t),a[2]+(b[2]-a[2])*t]})
 // Two swags on the front of the altar, clear of the carved crease in the middle.
 for(const s of [-1,1])garland(season,hang([s*1.05,ch+.98,-5.16],[s*.16,ch+.98,-5.16],.2),.055,.018)
 for(const x of [-1.05,0,1.05]){block(season,red,x,ch+.93,-5.15,.13,.07,.035,'wall');for(const s of [-1,1])block(season,red,x+s*.035,ch+.8,-5.15,.035,.14,.012,'wall',0,0,s*.2)}
 // Poinsettias on the steps.
 for(const [u,v,y] of [[-1.75,-4.9,ch],[-1.5,-5.3,ch],[1.75,-4.9,ch],[1.52,-5.3,ch],[-3.95,-5.05,ch],[3.4,-5,ch]]){
  block(season,0x9c3b2c,u,y,v,.17,.15,.17,'wall',0,0,0,rod)
  for(let j=0;j<16;j++){const a=j*2.4,r=.05+.011*j,leaf=j>9;beam(season,leaf?green[j%3]:red,[u,y+.2+(leaf?0:.09),v],[u+Math.cos(a)*r*1.4,y+(leaf?.17:.3)+.03*rnd(),v+Math.sin(a)*r*1.4],leaf?.06:.055,'wall')}
 }
 // Crib left of the altar: a lean-to of rough boards, straw, the family and the manger.
 {const u=-2.95,v=-5.45,w=.72,d=.42,b=(c,x,y,z,W,H,D,k='oak',a=0,q=0,t=0,g)=>block(season,c,u+x,ch+y,v+z,W,H,D,k,a,q,t,g)
  b(wood,0,0,0,w*2+.1,.05,d*2+.1)
  for(const s of [-1,1])for(const z of [-d,d])b(wood,s*w,.05,z,.05,z<0?1.0:.86,.05)
  for(let j=0;j<8;j++)b([wood,0x5c3a27,0x7a5138][j%3],0,.07+j*.115,-d,w*2,.112,.02)
  for(let j=0;j<9;j++)b([0x8a6246,0x75503a,0x9a7052][j%3],-w-.06+j*(w*2+.12)/8,.965,0,.17,.022,d*2+.3,'oak',0,.165)
  for(let j=0;j<70;j++){const x=(rnd()-.5)*w*1.9,z=(rnd()-.5)*d*1.8,a=rnd()*PI2;beam(season,straw[j%3],[u+x,ch+.06+.03*rnd(),v+z],[u+x+.12*Math.cos(a),ch+.07+.05*rnd(),v+z+.12*Math.sin(a)],.008,'wall')}
  const person=(x,z,h,robe,cloak,turn)=>{
   const g=new T.LatheGeometry([[0,0],[.2,0],[.17,.35],[.115,.6],[.1,.72],[.045,.8],[.045,.83]].map(p=>new T.Vector2(p[0]*h,p[1]*h)),14)
   for(const [k,c,s] of [[g,robe,[1,1,.8]],[new T.SphereGeometry(.07*h,12,10).scale(1,1.15,1).translate(0,.885*h,.012),0x8a5c3e,[1,1,1]],[new T.SphereGeometry(.084*h,12,10,0,PI2,0,1.9).scale(1,1.12,1.05).rotateX(-.45).translate(0,.89*h,-.01),cloak,[1,1,1]],[new T.LatheGeometry([[.21,.02],[.185,.35],[.15,.66],[.09,.84]].map(p=>new T.Vector2(p[0]*h,p[1]*h)),12,Math.PI*.62,Math.PI*1.76),cloak,[1.04,1,.88]]]){
    const m=new T.Mesh(k,new T.MeshStandardMaterial({color:c,roughness:.75,side:T.DoubleSide}));m.scale.set(...s);m.position.set(u+x,ch+.05,v+z);m.rotation.y=turn;m.name='Jaslice';season.add(m)
   }
  }
  person(-.34,.06,.6,0x9a958c,0x152a52,.6);person(.36,.02,.68,0x4a3422,0x2c1c12,-.6)
  for(const s of [-1,1]){b(wood,s*.12,.05,.1,.03,.2,.03,'oak',0,0,s*.3);b(wood,0,.19,.1+s*.07,.34,.09,.018,'oak',0,s*-.35)}
  for(let j=0;j<16;j++)b(straw[j%3],(rnd()-.5)*.28,.22,.1+(rnd()-.5)*.12,.12,.012,.012,'wall',rnd()*3)
  b(0xf3eee2,0,.235,.1,.2,.055,.075,'wall',0,0,0,ball);b(0xe0b594,.115,.24,.1,.062,.062,.06,'wall',0,0,0,ball)
  for(let j=0;j<4;j++){const a=j*Math.PI/4,r=j%2?.07:.11;beam(season,gold,[u-r*Math.cos(a),ch+1.13-r*Math.sin(a),v+d+.13],[u+r*Math.cos(a),ch+1.13+r*Math.sin(a),v+d+.13],.018,'brass')}
  b(0xffe2a0,0,1.105,d+.14,.05,.05,.03,'lamp',0,0,0,ball)
 }
 // Outside: wreaths on the fixed leaves and bulbs along the canopy and the two rakes.
 for(const s of [-1,1]){
  const x=s*2.185,ring=Array.from({length:19},(_,i)=>[x+.2*Math.cos(i*PI2/18),F+1.62+.2*Math.sin(i*PI2/18),9.12])
  garland(outside,ring,.05,.012,.2);block(outside,red,x,F+1.36,9.15,.12,.08,.04,'wall')
 }
 const string=(a,b,n)=>{let last
  for(let j=0;j<=n;j++){
   const t=j/n,p=a.map((k,i)=>k+(b[i]-k)*t);p[1]-=.05*Math.abs(Math.sin(j*Math.PI/4))
   if(last)beam(outside,0x23302a,last,p,.008,'wall')
   block(outside,0xffd99a,p[0],p[1]-.045,p[2],.034,.05,.034,'lamp',0,0,0,ball);last=p
  }
 }
 string([-3,F+2.44,10.36],[3,F+2.44,10.36],30)
 for(const s of [-1,1]){const q=shell.nose-.02,top=[0,gable(0,q)-.26,q],low=[s*shell.foot,shell.eave-.24,shell.hip];string(top,low.map((k,i)=>top[i]+(k-top[i])*.93),52)}
}
