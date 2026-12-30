import {addFixture} from './fixture-lights.js'

// Lamps on the fronts of the hall and the Bosnian Cultural Centre. Both stood
// black at 21:30. The night photograph of the hall shows a floodlight at its
// left corner and a lit lobby under the canopy; the lamps of the library and
// of the shop are estimates in the usual places: soffits and canopies.
export function districtLights({scene,world,base,entry,hallPoint,theatre,publicWall,shop,level}){
 const put=([u,y,v],hex,radius,power,minimum=0)=>{const [x,z]=world(u,v);addFixture(scene,{x,y:base+y,z},hex,radius,power,minimum)}
 const steel=0x55585a,shade=0x2e3133,lit=0xf6f3e4
 // Hall: four round lamps in the soffit of the entrance, a floodlight on an
 // arm at each end of the gable, thrown back on the red panels.
 for(const x of [-3.6,-1.2,1.2,3.6]){
  entry.pipe(lit,[x,3.02,1.35],[x,3.05,1.35],.2,1,true)
  put(entry.pt(x,2.96,1.35),0xf2ffe4,7.5,2.1)
 }
 for(const w of [-15.4,-7,1.4]){
  const [u,v]=hallPoint(25.55,w),[U,V]=hallPoint(28,w),y=theatre+9.35
  const n=[(U-u)/2.45,(V-v)/2.45],at=(d,h)=>[u+n[0]*d,y+h,v+n[1]*d]
  level.pipe(steel,at(-.05,0),at(1.45,.22),.06,1,false)
  level.pipe(shade,at(1.3,.12),at(1.66,.1),.34,1,false)
  level.pipe(lit,at(1.36,-.06),at(1.6,-.07),.24,1,true)
  put(at(1.9,-.2),0xfff1d6,17,4.6)
 }
 // Library entrance facing the west car park.
 for(let i=-2;i<=2;i++){
  const x=i*2.735
  publicWall.pipe(lit,[x,3.34,.99],[x,3.38,.99],.2,1,true)
  put(publicWall.pt(x,3.26,.99),0xffeccd,6.5,1.7)
 }
 for(const x of [-3.9,3.9]){
  publicWall.pipe(steel,[x,7.62,1.8],[x,7.72,2.85],.045,1,false)
  publicWall.pipe(shade,[x-.24,7.7,2.88],[x+.24,7.7,2.88],.13,1,false)
  put(publicWall.pt(x,7.55,2.95),0xfff0d8,9.5,2.4)
 }
 // Shop in the front on II ulica: tubes under the canopy.
 for(const u of [-5.2,0,5.2,17.3]){
  shop.pipe(lit,[u-.6,2.98,.62],[u+.6,2.98,.62],.055,1,true)
  put(shop.pt(u,2.9,.8),0xeff6ff,8,3.2)
 }
}
