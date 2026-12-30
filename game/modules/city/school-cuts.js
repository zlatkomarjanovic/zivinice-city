// Material rows and elevations here belong only to the hash in district-edits.
// Avoid loading the school builder in the tile worker.
function localBox(m,s,t,y,w,d,h){
 const a=5.4*Math.PI/180,c=Math.cos(a),b=Math.sin(a)
 return [m,c/w,0,-b/w,(458.8*c-744.1*b-s)/w,0,1/h,0,-y/h,b/d,0,c/d,(458.8*b+744.1*c-t)/d]
}
export const schoolCuts=[
 // Old fixed front glass, handles, painted bars and the dark blind backing.
 ...[557,659,669,660].map(m=>localBox(m,5.98,-1.26,7.72,3.49,1.42,1.15)),
 // Only the short railing across the gym exit, not the lower car park wall.
 localBox(677,81.45,14.24,5.58,5.76,5.29,1.21)
]
