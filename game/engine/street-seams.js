// City 7 contains the pre-repair geometry. Inclusive triangle runs, measured
// on the two nearby levels. Keep all buffers and offsets stable for the
// residential overlay. New cooks must have the same source corners to match.
const plan={
 '0/-1':{verts:202062,tris:146475,hash:1002641688,old:[64201,64202,68994,68997,69000,69001,69012,69017,69032,69193,69200,69209]},
 '1/-1':{verts:81354,tris:41079,hash:3787214454,old:[22138,22141,22144,22145,22275,22304,22413,22418,22624,22626,23208,23209]},
 '0/0':{verts:452256,tris:350596,hash:655102917,
  north:[37248,37249,37361,37362,37369,37386,38234,38235,38238,38259,38401,38410,38431,38432],
  south:[37152,37157,37431,37442,52295,52348,53908,54027,54668,54677,54766,54773,54824,54825]},
 '1/0':{verts:108329,tris:53535,hash:1065725286,
  north:[19385,19386,22062,22069,22199,22202,22462,22463,42862,42869],
  south:[19379,19380,21741,21772,22181,22184,22422,22429,22605,22606,42769,42791]}
}
function runs(r,fn){
 if(r)for(let j=0;j<r.length;j+=2)for(let t=r[j]*3;t<=r[j+1]*3;t+=3)fn(t)
}
export function streetSeams(decoded){
 const {head:h,vertex,index,wide}=decoded
 if(h.j!==-4)return decoded
 const p=plan[h.level+'/'+h.i]
 if(!p||h.verts!==p.verts||h.tris!==p.tris)return decoded
 const a=new Uint16Array(vertex),ix=wide?new Uint32Array(index):new Uint16Array(index)
 let digest=2166136261
 for(const r of [p.north,p.south,p.old])runs(r,t=>{
  for(let j=t;j<t+3;j++)for(let k=12*ix[j];k<12*ix[j]+4;k++)digest=Math.imul(digest^a[k],16777619)
 })
 if((digest>>>0)!==p.hash)return decoded
 // Balcony, railings and the metal verge of the old roof above way 238952409.
 runs(p.old,t=>{ix[t+1]=ix[t+2]=ix[t]})
 if(p.north){
  // court-north.js. Both end walls started on the wrong end of the
  // annex. Move their frames, sills and canopy with the walls.
  const turn=Math.atan2(6.78,2.61),u=Math.round(4.95*Math.sin(turn)/h.step),v=Math.round(-4.95*Math.cos(turn)/h.step)
  for(const [r,sign] of [[p.north,1],[p.south,-1]]){
   const moved=new Set()
   runs(r,t=>{
    for(let j=t;j<t+3;j++){
     const k=12*ix[j]
     if(moved.has(k))continue
     moved.add(k)
     a[k]+=u*sign;a[k+2]+=v*sign
    }
   })
   // Cells must cover the new positions too, even at grazing angles.
   for(const part of h.parts){
    if(!part.box)continue
    for(let j=0;j<r.length;j+=2)if(part.i0<=r[j+1]*3&&part.i0+part.ni>r[j]*3){
     const b=part.box,dx=u*sign*h.step,dz=v*sign*h.step
     b[dx<0?0:3]+=dx;b[dz<0?2:5]+=dz;break
    }
   }
  }
 }
 return decoded
}
