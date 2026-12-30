// The true shape of the land around the centre, as a change of the 20 m height field in
// world.json (relief.py: bare ground of GEDTM30). Everything that stands or lies on the
// ground asks for it through oskova() of mobility.js, and buildings move in one piece with
// it (geo-seat.js). ?relief=0 shows the old land.
const N=421
let field=null
export function setRelief(data){
 field=data?.cm?.length===N*N&&new URLSearchParams(globalThis.location?.search||'').get('relief')!=='0'?Float32Array.from(data.cm,v=>v/100):null
 return !!field
}
// On the triangles of the terrain, so that the ground under a foot is the ground that is drawn.
export function relief(x,z){
 if(!field)return 0
 const u=x/20+210,v=z/20+210
 if(!(u>=0&&v>=0&&u<N-1&&v<N-1))return 0
 const i=u|0,j=v|0,a=u-i,b=v-j,k=j*N+i,p=field[k],q=field[k+N+1]
 if(a>=b){const r=field[k+1];return p+a*(r-p)+b*(q-r)}
 const r=field[k+N];return p+b*(r-p)+a*(q-r)
}
// One value for every point of the 20 m field, for pictures of the terrain.
export const reliefAt=k=>field?field[k]:0
