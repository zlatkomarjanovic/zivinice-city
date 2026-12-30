// Pieces of roads by place: legsNear(list,more) gives a question at(x,z) for the pieces
// [ax,az,bx,bz,half width] that can lie within half width + more of a point. A pavement asked
// every road of the town for each of its stones: 30 s of a start on a busy computer.
const NONE=[]
export function legsNear(list,more=0,cell=16){
 const cells=new Map(),key=(i,j)=>i*65536+j
 for(const s of list){
  const r=s[4]+more,i1=Math.floor((Math.max(s[0],s[2])+r)/cell),j1=Math.floor((Math.max(s[1],s[3])+r)/cell)
  for(let i=Math.floor((Math.min(s[0],s[2])-r)/cell);i<=i1;i++)for(let j=Math.floor((Math.min(s[1],s[3])-r)/cell);j<=j1;j++){
   const l=cells.get(key(i,j));if(l)l.push(s);else cells.set(key(i,j),[s])
  }
 }
 return (x,z)=>cells.get(key(Math.floor(x/cell),Math.floor(z/cell)))||NONE
}
