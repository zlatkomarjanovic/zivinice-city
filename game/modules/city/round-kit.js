// Small round and leafy things that used to be balls of 20 or 80 flat triangles. Every shape
// fills the unit box around the middle, so it takes the place of the old one in a pool.
let fruits=null,sprays=null,balls=null
// Apple, tomato, orange: a turned outline with a hollow at the stem, 216 triangles.
export function fruit(T){
 if(fruits)return fruits
 const line=[[0,-.44],[.16,-.47],[.34,-.4],[.47,-.2],[.5,.04],[.44,.27],[.3,.43],[.16,.45],[.06,.38],[0,.33]]
 const g=new T.LatheGeometry(line.map(([x,y])=>new T.Vector2(x*1.08,y*1.08)),12);g.deleteAttribute('uv')
 return fruits=g
}
// A smooth ball, 384 triangles.
export function ball(T){
 if(balls)return balls
 const g=new T.SphereGeometry(.5,20,10);g.deleteAttribute('uv');return balls=g
}
// A shoot of thirty pointed, folded leaves in all directions around a core of short ones. Both
// sides are there, the normals point away from the middle, so it is lit like a round bush.
export function spray(T){
 if(sprays)return sprays
 const p=[],n=[],ix=[],v=new T.Vector3(),out=new T.Vector3(),side=new T.Vector3(),lift=new T.Vector3(),up=new T.Vector3(0,1,0)
 for(let i=0;i<46;i++){
  const y=1-2*(i+.5)/46,r=Math.sqrt(1-y*y),a=i*2.39996
  out.set(r*Math.cos(a),y,r*Math.sin(a));side.crossVectors(Math.abs(y)>.95?v.set(1,0,0):up,out).normalize().applyAxisAngle(out,(i*.618%1-.5)*1.7);lift.crossVectors(out,side)
  const len=.42+.13*(i*.382%1),wide=.105+.05*(i*.734%1)
  for(const face of [1,-1]){
   const k=p.length/3
   for(const [t,w,b] of [[.08,.35,0],[.45,1,.03],[.78,.72,.02],[1.04,.02,-.04]])for(const e of [-1,0,1]){
    v.copy(out).multiplyScalar(t*len+.02).addScaledVector(side,e*w*wide).addScaledVector(lift,b+(e?.022:0)-.10*t*t)
    p.push(v.x,v.y,v.z);const q=v.clone().normalize().multiplyScalar(.8).addScaledVector(lift,.35*face).normalize();n.push(q.x,q.y,q.z)
   }
   for(let j=0;j<3;j++)for(const e of [0,1]){const o=k+j*3+e;ix.push(...(face>0?[o,o+1,o+3,o+1,o+4,o+3]:[o,o+3,o+1,o+1,o+3,o+4]))}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix)
 return sprays=g
}
