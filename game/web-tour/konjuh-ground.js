// Surveyed hall 704 runs along the first local axis of the factory row.
// Keep service paving in the gap between the vaults and the cable anchors.
{
 const frame=basis(-411.37,-452.67,-.594)
 const {pad,finish,metal,block,fine}=section(frame,'Konjuh · servisni prolazi',248)
 const slab=(a,b,c,d,h,col)=>pad(a,b,c,d,h,col)
 slab(-12.95,-62,-6.2,98,.073,0x858584)
 slab(-38.84,-62,-36.62,98,.069,0x958e84)
 // The three-storey block faces the northern service court. Run the
 // access lane to the factory cross aisle with narrow gravel shoulders.
 slab(-12.95,-108,-6.2,-62,.073,0x858584)
 slab(-13.65,-108,-12.95,-64,.066,0xaca495)
 slab(-6.2,-108,-5.64,-62,.068,0xaaa496)
 slab(-41,-68.04,-12.95,-64.84,.078,0x948e87)
 slab(-5.64,-91,1.8,-62,.081,0xa9a79f)
 slab(1.8,-63,14.8,-60.94,.084,0xb3afa7)
 slab(14.8,-90,16.3,-60.94,.077,0xafaca4)
 slab(-5.64,-98,16.3,-91,.081,0x9a9891)
 for(let i=0;i<6;i++){
  const pos=-89+i*4.8
  const [x,z]=frame.point(-.5,pos),h=ground(x,z)-ground(frame.x,frame.z)+.088
  block(0x827f75,-.5,h,pos,.29,.19,2.8)
  const [a,b]=frame.point(-4.76,pos)
  const v=ground(a,b)-ground(frame.x,frame.z)
  metal(0x454c49,-4.76,v+.064,pos,.107,.87,.107)
  fine(0xffd699,-4.76,v+.769,pos,.112,.087,.112)
 }
 slab(-6.2,-57,1.7,-24,.067,0xb0a79a)
 slab(-6.2,28,.5,63,.067,0xa9a499)
 slab(-6.2,-2.05,-1.65,2.05,.075,0xaaa59a)
 slab(-1.68,-1.68,1.68,1.68,.082,0xbcb6ac)
 for(const a of [0,2.094,4.189]){
  const [x,z]=frame.local(-411.37+9.6*cos(a),-452.67-9.6*sin(a))
  pad(x-.76,z-.76,x+.76,z+.76,.088,0xb7b0a4)
 }
 // Keep a planted strip between the loading road and the end of the vaults.
 for(let i=0;i<8;i++){
  const [x,z]=frame.point(-18.7-1.65*cos(i*3.23),-75-i*6.65)
  D.trees.push([x,z,6.9+1.65*sin(i*1.83)])
 }
 finish()
}
