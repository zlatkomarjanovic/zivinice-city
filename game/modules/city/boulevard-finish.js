// Finishing details on top of the December cook. Coordinates are in metres,
// using the same centreline, room elevations and local frames as the shops.
import {point as textile} from './elvisa.js'
import {builder} from './centre-build.js'
import {courtAt,courtFrame} from './sebilj-site.js'
import {point} from './alije-data.js'
import {centreArches} from './centre-arches.js'
const A=Math.atan2(6.78,2.61),C=Math.cos(A),S=Math.sin(A)
const iron=0x2f373b,steel=0xafb9ba,white=0xeee9de,cedar=0x986843
// Each edge matches one physical lip in walk-bulevar, with the same datum.
// Continue the three risers under the Magnolia display and finish the landing.
export const steps={left:116.99,right:149.97,toe:7.0115,pitch:.278,back:8.1}
export function shopFloor(s,v,ground){
 if(s<steps.left||s>steps.right||v<steps.toe||v>steps.back)return null
 const centre=s<122.5275?121.63:127.1+Math.min(2,Math.floor((s-122.5275)/9.149))*9.149
 const h=ground(...courtAt(centre,8.97))+.284
 return h+.07+.074*Math.min(2,Math.floor((v-steps.toe)/steps.pitch))
}
export function boulevardFinish(city){
 const {D,ground}=city,groups=[]
 D.arcade=centreArches(city)
 function block(name,at,reach){
  const b=builder(city,name)

  const finish=()=>{b.finish();groups.push({root:b.root,x:at[0],z:at[1],reach})}
  const orient=(x,z,nx,nz,y)=>b.front(...courtFrame(x,z),nx*C+nz*S,nx*S-nz*C,y)
  return {...b,orient,finish}
 }
 function drain(F,u,d,w,h=.005){
  F.box('metal',u-w/2,u+w/2,h-.019,h,d-.08,d+.08,iron)
  for(let i=-2;i<=2;i++)F.rect('metal',u-w/2,u+w/2,h,h+.005,d+.03*i,steel)
  for(let i=-2;i<=2;i++)F.slab('metal',u-w/2,u+w/2,d+.03*i-.006,d+.03*i+.006,h+.005,steel)
  for(let x=u-w/2+.15;x<u+w/2;x+=.26)F.slab('metal',x,x+.009,d-.08,d+.08,h+.006,steel)
 }
 function bench(F){
  for(const u of [-.78,.78]){
   F.box('metal',u-.05,u+.05,.01,.41,-.2,.2,iron)
   F.box('metal',u-.08,u+.08,-.08,.045,-.24,.24,iron)
   F.bar('metal',[u,.39,-.18],[u,.92,-.3],.046,.046,iron)
  }
  for(let j=-2;j<3;j++)F.box('wood',-1,1,.41,.458,j*.092-.041,j*.092+.041,cedar)
  for(let j=0;j<3;j++)F.box('wood',-1,1,.565+j*.112,.662+j*.112,-.208-j*.022,-.17-j*.022,cedar)
  for(const u of [-.78,.78])F.tube('metal',[[u,.4,.17],[u,.62,.17],[u,.66,.12],[u,.66,-.19]],.019,iron)
 }
 // A service window with a marble sill, an illuminated menu, recessed
 // stainless prep area, warming shelves, plates, fillings and condiments.
 function takeaway(F,menu){
  F.room(-.78,.78,.83,2.24,.35,.31,{back:0x252728,side:0x545654})
  F.box('metal',-.81,.81,.76,.86,-.02,.36,iron)
  F.box('stone',-.84,.84,.86,.91,-.01,.47,white)
  for(const u of [-.785,.785])F.box('metal',u-.026,u+.026,.9,2.33,.03,.37,iron)
  F.box('metal',-.81,.81,1.82,2.38,.03,.38,iron)
  F.box('globe',-.76,.76,1.794,1.82,.23,.31,0xffdb9e)
  F.text(menu,-.74,.74,1.975,2.24,.385,{fg:'#ffe7ba',bg:'#242527',px:72})
  F.text('NARUDŽBE',-.42,.42,1.86,1.957,.386,{fg:'#efa05a',bg:'#242527',px:40})
  for(const u of [-.68,-.13,.42])F.box('metal',u,u+.018,.91,1.37,.33,.36,steel)
  for(const y of [.92,1.132,1.348])F.box('metal',-.7,.45,y,y+.018,.07,.36,steel)
  for(const u of [-.44,.145])for(const y of [.95,1.16]){
   F.box('room',u-.18,u+.18,y,y+.013,.09,.33,white)
   for(const d of [-.095,.095]){
    let h=y+.013
    for(const [r,k] of [[.084,0xd09951],[.078,0x6f3426],[.086,0x679443],[.078,0xb6472c],[.081,0xe5ac5c],[.065,0xd39750]]){
     F.tube('room',[[u+d,h,.21],[u+d,h+.018,.21]],r,k,12)
     h+=.018
    }
   }
  }
  for(const [u,col] of [[.512,0xc53524],[.602,0xf2bd3a],[.692,white]]){
   F.tube('room',[[u,.91,.26],[u,1.09,.26]],.04,col,10)
   F.tube('room',[[u,1.09,.26],[u,1.13,.26]],.021,white)
  }
  F.rect('glass',-.68,.44,.94,1.35,.367,0x758994)
  F.lamp(0,1.79,.31,.65)
 }
 {
  const b=block('Bulevar · Optika i Magnolia',courtAt(125,0),118)
  const {front,base}=b
  for(const [s,w] of [[119.75875,5.5375],[127.1,9.149],[136.249,9.149],[145.398,9.149]]){
   const F=front(s,steps.toe,0,-1,base(s<122?121.63:s,8.97))
   for(let i=0;i<3;i++){
    const d=-i*steps.pitch,h=.07+.074*i
    if(s<122)F.box('stone',-w/2,w/2,-.115,h,d-steps.pitch,d,0x9b9690)
    F.box('stone',-w/2,w/2,h-.035,h+.003,d-.04,d+.011,0xd7d3c9)
    for(let j=0;j<3;j++)F.slab('metal',-w/2,w/2,d-.055-j*.014,d-.05-j*.014,h+.004,0x565756)
   }
   F.box('stone',-w/2,w/2,-.07,.218,-1.083,-.83,0xaaa7a0)
   for(let l=-w/2+.87;l<w/2;l+=.87)
    for(let i=0;i<3;i++)F.slab('metal',l,l+.006,-(i+1)*steps.pitch,-i*steps.pitch,.075+.074*i,0x646364)
   drain(F,0,.19,w-.02)
  }
  for(const s of [117.13,126.34,135.97,146.7]){
   const F=front(s,steps.toe,0,-1,base(s<122?121.63:s<132?127.1:s<141?136.249:145.398,8.97))
   for(const [d,h] of [[-.087,.075],[-.808,.22]]){
    F.tube('metal',[[0,h,d],[0,h+.878,d]],.023,steel)
    F.tube('metal',[[0,h,d],[0,h+.037,d]],.068,iron)
    D.circles.push([...courtAt(s,steps.toe-d),.054])
   }
   for(const h of [.55,.95])F.tube('metal',[[0,h,.125],[0,h,-.09],[0,h+.15,-.814],[0,h+.15,-.968]],.026,steel,12)
  }
  // Two short benches outside the old fenced area. Leave the full cross-link
  // between shops and mosque level. No speculative tenant on this footprint.
  for(const s of [115.35,123.15]){
   bench(front(s,-5.35,0,1,base(s,-5.35)))
   for(const d of [-.74,-.37,0,.37,.74])D.circles.push([...courtAt(s+d,-5.35),.282])
  }
  b.finish()
 }
 {
  const b=block('Bulevar · New Snack i zadnje ulice',courtAt(17,6),97)
  const F=b.front(4.08,13.10,0,-1,b.base(4.08,13.46))
  // The original central door remains free on the left of the service opening.
  const window=b.front(5.442,13.10,0,-1,b.base(4.08,13.46))
  takeaway(window,'BURGERI   /   TORTILJE')
  F.box('metal',-2.36,2.36,2.695,2.841,0,.48,0x992d25)
  for(let k=0;k<18;k++)F.box('metal',-2.36+k*.262,-2.10+k*.262,2.836,2.877,0,.484,k%2?0xbc3526:0xeee0c7)
  for(const s of [27.98,33.89]){
   for(let j=0;j<8;j++){
    const v=18.4+j*2.6
    const curb=b.front(s,v,1,0,b.base(s,v)-.169)
    curb.box('stone',-.73,.73,-.03,.092,-.072,.072,0x9c9a92)
    for(const u of [-.53,.53])curb.slab('metal',u-.06,u+.06,-.069,.069,.095,0xe5cf94)
   }
  }
  // Drain along the back lane instead of placing extra furniture in a stall.
  for(const s of [-16,-8,0,8,16,24,32])drain(b.front(s,-28.23,0,1,b.base(s,-28.23)-.172),0,0,1.04)
  b.finish()
 }
 {
  const p=point(515.25,-10.38),b=block('Alije · Baščaršija',[p.x,p.z],72)
  const F=b.orient(p.x,p.z,-p.dz,p.dx,ground(p.x,p.z)+.3)
  takeaway(F,'ĆEVAPI   /   ROŠTILJ')
  // Shallow shop awning and fascia. The centre stays open for orders.
  F.box('metal',-2.98,2.98,2.54,2.94,.01,.188,iron)
  F.text('BAŠČARŠIJA',-1.58,1.58,2.57,2.91,.194,{fg:'#ffedc4',bg:'#562e22',px:84})
  for(const x of [-2.86,-1.02,1.02,2.86]){
   F.bar('metal',[x,2.12,.035],[x,2.455,.81],.032,.045,iron)
   F.box('metal',x-.032,x+.032,2.45,2.494,.03,.88,iron)
  }
  for(let i=0;i<24;i++){
   const x=-3+i*.25,tint=i%2?0x87362b:0xe3c697
   F.box('room',x,x+.25,2.495,2.53,.01,.9,tint)
   F.box('room',x,x+.25,2.356,2.53,.9,.93,tint)
  }
  // Two window tables with clear access down the middle.
  for(const x of [-1.84,1.84]){
   F.box('wood',x-.44,x+.44,.725,.78,1.24,1.94,cedar)
   F.tube('metal',[[x,.03,1.59],[x,.73,1.59]],.056,iron)
   F.tube('metal',[[x,.012,1.59],[x,.046,1.59]],.275,iron)
   for(const k of [-1,1]){
    const u=x+.69*k
    F.box('wood',u-.21,u+.21,.42,.464,1.37,1.81,0x9f7251)
    for(const v of [1.41,1.77])for(const j of [-1,1]){
     const leg=u+.177*j
     F.bar('metal',[leg,0,v],[leg,j===k?.86:.43,v],.034,.034,iron)
    }
    const back=u+k*.177
    F.box('wood',back-.025,back+.025,.659,.84,1.37,1.81,cedar)
    F.tube('room',[[x+.219*k,.78,1.59],[x+.219*k,.81,1.59]],.133,white,16)
   }
  }
  for(const a of [-1.78,1.78]){
   F.box('wood',a-.61,a+.61,.175,.933,.04,.31,0x795744)
   F.box('stone',a-.65,a+.65,.932,.98,.035,.37,0xc7bfb2)
   for(const u of [a-.37,a,a+.37]){
    F.tube('room',[[u,.98,.21],[u,.997,.21]],.131,white,18)
    for(let k=0;k<5;k++)F.tube('room',[[u-.062,1.021,.144+.032*k],[u+.067,1.021,.144+.032*k]],.016,0x7e3923)
   }
   F.lamp(a,2.3,.145,.48)
  }
  b.finish()
 }
 {
  const b=block('Bezistan · prilaz i portali',[98.75,-110.35],99)
  const c=Math.cos(1.212),s=Math.sin(1.212),h=ground(98.75,-110.35)-.04
  const F=b.orient(98.75-18*s,-110.35+18*c,-s,c,h)
  for(const u of [-2.36,2.62]){
   for(const [d,y] of [[.12,.45],[.8,.45],[1.49,.15]]){
    F.tube('metal',[[u,y,d],[u,y+.9,d]],.025,iron)
    F.tube('metal',[[u,y,d],[u,y+.04,d]],.064,steel)
   }
   for(const y of [.88,1.35])F.tube('metal',[[u,y,.04],[u,y,.8],[u,y-.3,1.49],[u,y-.3,1.66]],.025,steel,12)
  }
  for(const [d,y] of [[.94,.45],[1.26,.30],[1.58,.15]])F.box('stone',-2.595,2.89,y-.031,y+.008,d-.056,d+.015,0xcec8b9)
  for(const u of [-1.59,1.86]){
   F.box('metal',u-.07,u+.07,.49,3.39,-.995,-.90,steel)
   for(let i=0;i<8;i++){
    const y=.47+i*.36
    F.box('stone',u-.141,u+.141,y,y+.355,-.89,-.123,i%2?0xb6a894:0xc2b29d)
   }
   F.box('stone',u-.18,u+.18,3.33,3.43,-.99,-.055,0xdcd0bc)
   F.box('metal',u-.015,u+.015,.58,3.24,-.125,-.11,iron)
   F.lamp(u,3.21,-.57,.8)
  }
  for(const u of [-.624,.85])F.tube('metal',[[u,1.43,-1.012],[u,1.43,-.92],[u,2.08,-.92],[u,2.08,-1.012]],.02,steel,10)
  b.finish()
 }
 {
  // Elvisa sells curtains, zebra blinds and screens. Use the survey's
  // actual 5-bay splits. Keep the glazed entrance in bay 2 unobstructed.
  const b=block('Dubravska · Elvisa Trend',textile(-16,0),115)
  const h=ground(...textile(-16,0)),c=Math.cos(-.214),s=Math.sin(-.214)
  const fabric=[0x847463,0x89988e,0xba9471,0x8d8995,0x989181]
  for(const [start,end,side] of [[-12.56,-.72,false],[.59,13.91,false],[-15.05,-6.62,true]]){
   const w=(end-start)/5
   for(let i=0;i<5;i++){
    if(start===-12.56&&i===1)continue
    // The actual door projects 35 cm into the next window.
    const left=start===-12.56&&i===2?-7.40:start+i*w,right=start+(i+1)*w
    const t=(left+right)/2,W=(right-left)*.5-.075
    const F=side?b.orient(...textile(t,14.19),-s,c,h):b.orient(...textile(-16.19,t),-c,-s,h)
    for(const j of [-1,1])F.box('metal',j*W-.024,j*W+.024,.32,3.35,0,.268,iron)
    F.box('metal',-W,W,.31,.425,0,.269,iron)
    F.box('metal',-W,W,3.216,3.36,0,.269,iron)
    F.rect(i%3?'litB':'litA',-W,W,.424,3.22,.01,0xa79b87)
    F.box('globe',-W+.09,W-.09,3.178,3.215,.15,.214,0xffe1b2)
    F.box('metal',-W+.04,W-.04,3.038,3.082,.045,.125,steel)
    if((i+(side?1:0))%2===0){
     // Layered roller blind, alternating opaque and sheer strips.
     for(let j=0;j<13;j++)F.rect('room',-W+.078,W-.078,2.936-.155*j,3.04-.155*j,.108,fabric[i])
     F.box('metal',-W+.07,W-.07,1.027,1.075,.078,.145,steel)
    }else{
     // Pleated drapes on each side of a backlit sheer panel.
     for(const j of [-1,1])for(let k=0;k<7;k++){
      const x=j*(W-.088-k*.059)
      F.tube('room',[[x,.69,.15],[x*.98,1.52,.115],[x,3.04,.094]],.038,k%2?white:fabric[i],6)
     }
    }
    for(let j=-2;j<=2;j++)F.box('room',j*.21-.097,j*.21+.097,.43,.51+.047*((j+i+3)%3),.07,.22,fabric[(j+2+i)%5])
    F.rect('glass',-W,W,.426,3.213,.244,0x99a399)
    if(i===2)F.lamp(0,3.12,.31,.76)
   }
  }
  b.finish()
 }
 {
  // Walk01 Paše Gogića. Slim cases on the plaster end piers, deliberately
  // outside the central 3 m shop bay and clear of the freestanding boards.
  const a=Math.atan2(60.66,39.8),c=Math.cos(a),s=Math.sin(a)
  const at=(u,v=8.24)=>[183.49-c*u-s*v,106.1-s*u+c*v]
  const b=block('Paše Gogića · Mobiteli',at(22),65)
  const y=ground(...at(28,8.57))+.294
  for(const [l,r,id] of [[12.71,17.101,0],[17.101,21.658,1],[28.882,34.931,2]]){
   // The last shop has two full bays, set its rack above the non-door panel.
   const F=b.orient(...at(id===2?l+1.53:l+(r-l-3)*.25),s,-c,y)
   const h=id===2?1.89:.78,w=id===2?.64:.278,n=id===2?1:3
   F.box('metal',-w,w,h,h+.39*n,-.014,.127,iron)
   for(let k=0;k<n;k++){
    const v=h+.39*k
    F.rect('room',.024-w,w-.024,v+.02,v+.37,.129,white)
    F.box('globe',.03-w,w-.03,v+.333,v+.351,.13,.169,0xe4f1ff)
    const count=id===2?7:3
    for(let j=0;j<count;j++){
     const x=(j-(count-1)*.5)*.15
     F.box('metal',x-.056,x+.056,v+.07,v+.28,.13,.151,0x232b33)
     F.rect('room',x-.05,x+.05,v+.085,v+.266,.152,[0x7797b8,0x51627b,0x906e64,0x425957][(j+k+id)%4])
     F.rect('room',x-.038,x+.038,v+.029,v+.057,.153,0xe9e3ce)
    }
   }
   F.rect('glass',-w+.01,w-.01,h+.013,h+.39*n-.013,.172,0x8899ae)
  }
  b.finish()
 }
 return {groups,tick(x,z,alt=0){for(const g of groups)g.root.visible=(x-g.x)**2+(z-g.z)**2+alt*alt<g.reach**2}}
}
