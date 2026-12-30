// What hands and feet can use of one tile of the town: the walls, roofs, stairs and solid props as
// plain triangles, sorted into squares of two metres. Runs in the tile worker (engine/tile-worker.js),
// so a fine tile of half a million triangles costs the picture nothing. Pure, for Node as well.
export const CELL=2,MARGIN=16,SIDE=(128+2*MARGIN)/CELL
// Kinds of a triangle: 0 building, 1 fence or gate, 2 thing in the yard or street, 3 a hold on a wall
export const FENCE=1,THING=2,HOLD=3
// Placements that carry a person. mesh: by its own coarse shape, otherwise by its box.
const USE=[[/fence_|gate_(sliding|wicket|pillar)|^Ograde|guardrail/,FENCE],[/house_(balcony|stairs_ext|canopy)|yard_(pergola|shed)/,HOLD,true],
 [/house_(gutter|shutter_box|win_|chimney|ac_unit|ridge)|Window surrounds/,HOLD],[/^Porches and garden returns|^Oslob|^BKC|detalji/,0],
 [/teretni niz|yard_(firewood|table_set|bin|barrel)|prop_(bench|container|cabinet)|planter|^Klupe|trestle|rock|cafe_table/,THING]]
export const useOf=name=>{for(const [r,kind,mesh] of USE)if(r.test(name))return {kind,mesh:!!mesh};return null}
const SIDES=[0,1,3,0,3,2, 4,6,7,4,7,5, 0,4,5,0,5,1, 2,3,7,2,7,6, 0,2,6,0,6,4, 1,5,7,1,7,3]
// tile and protos: as unpack() of the worker gives them. fences: only those, all a walk needs once
// the page has its own footways, floors and walls (app.js).
export function solidOf(tile,protos=null,fences=false){
 let P=new Float32Array(9*4096),K=new Uint8Array(4096),n=0
 const x0=tile.i*128-MARGIN,z0=tile.j*128-MARGIN,far=128+2*MARGIN
 function put(a,b,c,d,e,f,g,h,i,kind){
  const w=Math.max(Math.abs(a-d),Math.abs(a-g),Math.abs(d-g)),t=Math.max(Math.abs(b-e),Math.abs(b-h),Math.abs(e-h)),l=Math.max(Math.abs(c-f),Math.abs(c-i),Math.abs(f-i))
  // Mouldings and round corners finer than a finger are of no use to anybody.
  if(Math.max(w,t,l)<.12)return
  if(n===K.length){const p=new Float32Array(P.length*2);p.set(P);P=p;const k=new Uint8Array(K.length*2);k.set(K);K=k}
  const o=n*9;P[o]=a;P[o+1]=b;P[o+2]=c;P[o+3]=d;P[o+4]=e;P[o+5]=f;P[o+6]=g;P[o+7]=h;P[o+8]=i;K[n++]=kind
 }
 if(!fences){
  const u=new Uint16Array(tile.vertex),ix=tile.wide?new Uint32Array(tile.index):new Uint16Array(tile.index),{base,step,stepY}=tile,X=v=>base[0]+u[v*12]*step,Y=v=>base[1]+u[v*12+1]*stepY,Z=v=>base[2]+u[v*12+2]*step
  for(const [cls,from,to] of tile.list)if(cls===0)for(let k=from;k<to;k++){
   if(!tile.flag[k*4+3]||tile.flag[k*4+1])continue
   for(let q=tile.part[k*2],e=q+tile.part[k*2+1];q<e;q+=3){const a=ix[q],b=ix[q+1],c=ix[q+2];put(X(a),Y(a),Z(a),X(b),Y(b),Z(b),X(c),Y(c),Z(c),0)}
  }
 }
 if(protos)for(const s of tile.sets||[]){
  const p=protos.protos[s.proto],use=p&&useOf(p.name);if(!use||fences&&use.kind!==FENCE)continue
  // Of a window only the board under it is a hold, the glass and the frame are the wall.
  if(/house_win_/.test(p.name)&&p.box[4]-p.box[1]>.2)continue
  let T
  if(use.mesh){
   const l=p.levels.at(-1),u=new Uint16Array(protos.vertex),ix=protos.wide?new Uint32Array(protos.index):new Uint16Array(protos.index);T=[]
   for(const q of l.parts)if((q.cls||0)<2)for(let k=q.i0;k<q.i0+q.ni;k++){const v=ix[k]*12;T.push(l.base[0]+u[v]*l.step,l.base[1]+u[v+1]*(l.stepY||l.step),l.base[2]+u[v+2]*l.step)}
  }else{
   const b=p.box.slice();for(let k=0;k<3;k++)if(b[k+3]-b[k]<.04){b[k]-=.02;b[k+3]+=.02}
   T=[];for(const c of SIDES)T.push(b[c&1?3:0],b[c&2?4:1],b[c&4?5:2])
  }
  const kind=use.kind
  for(let r=0;r<s.count;r++){
   const m=s.matrix,o=r*12,w=[]
   // Unit cubes are stretched into walls and slabs; tiny ones are ornaments.
   for(let k=0;k<T.length;k+=9){
    for(let c=0;c<9;c+=3){const x=T[k+c],y=T[k+c+1],z=T[k+c+2];w[c]=m[o]*x+m[o+3]*y+m[o+6]*z+m[o+9];w[c+1]=m[o+1]*x+m[o+4]*y+m[o+7]*z+m[o+10];w[c+2]=m[o+2]*x+m[o+5]*y+m[o+8]*z+m[o+11]}
    put(w[0],w[1],w[2],w[3],w[4],w[5],w[6],w[7],w[8],kind)
   }
  }
 }
 // ---- squares
 const start=new Uint32Array(SIDE*SIDE+1),range=k=>{
  const o=k*9,i0=Math.floor((Math.min(P[o],P[o+3],P[o+6])-x0)/CELL),i1=Math.floor((Math.max(P[o],P[o+3],P[o+6])-x0)/CELL),j0=Math.floor((Math.min(P[o+2],P[o+5],P[o+8])-z0)/CELL),j1=Math.floor((Math.max(P[o+2],P[o+5],P[o+8])-z0)/CELL)
  return [Math.max(0,i0),Math.min(SIDE-1,i1),Math.max(0,j0),Math.min(SIDE-1,j1)]
 }
 const each=f=>{for(let k=0;k<n;k++){const [a,b,c,d]=range(k);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)f(j*SIDE+i,k)}}
 each(c=>{start[c+1]++});for(let c=0;c<SIDE*SIDE;c++)start[c+1]+=start[c]
 const list=new Uint32Array(start[SIDE*SIDE]),at=start.slice();each((c,k)=>{list[at[c]++]=k})
 return {x0,z0,size:far,tris:P.slice(0,n*9),kind:K.slice(0,n),start,list}
}
