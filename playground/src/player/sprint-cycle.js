// Profile study, https://www.youtube.com/watch?v=WJb5zP-uo94
// Slow motion frames ~400..560. Start on the visible leg's strike near
// 480, wrap the preceding half-step onto its recovery. The recording is
// retimed by distance travelled. Keep the planted shoe in world space.
// Columns: ankle forward, height (m), toe-down pitch, upper arm from
// vertical, forearm above horizontal (rad), lateral ankle offset (m).
// Depth of the swing informed by CMU 143_01, frames 10..51.
// The data used in this project was obtained from mocap.cs.cmu.edu.
// The database was created with funding from NSF EIA-0196217.
const cycle=[
 [ .206,.116,.075,-.57,-.46,.055],
 [-.011,.104,.036,-.24, .012,.051],
 [-.222,.129,.206, .123,.36,.048],
 [-.386,.195,.762, .475,.75,.048],
 [-.521,.255,1.22, .731,1.01,.052],
 [-.610,.352,1.41, .784,1.08,.062],
 [-.589,.478,1.42, .612,.88,.075],
 [-.496,.585,1.33, .316,.42,.091],
 [-.389,.606,1.18,-.057,-.066,.101],
 [-.248,.535,.977,-.478,-.52,.113],
 [-.104,.448,.837,-.909,-.984,.114],
 [ .048,.394,.665,-1.24,-1.398,.104],
 [ .192,.334,.503,-1.40,-1.675,.090],
 [ .309,.279,.283,-1.35,-1.62,.076],
 [ .372,.207,.108,-1.164,-1.36,.066],
 [ .346,.147,.028,-.897,-.969,.058]
]
// Wrap both neighbours at the seam so even the velocity is continuous.
// Samplers share the same phase and allocate nothing per joint.
export function profile(t,k){
 const n=Math.floor(t)&15,f=t-Math.floor(t)
 const a=cycle[(n+15)&15][k],b=cycle[n][k],c=cycle[(n+1)&15][k],d=cycle[(n+2)&15][k]
 return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)))
}
