// The checks of world-audit.mjs on one filled tile (world-audit-tile.mjs). Every fault gets a
// category, a place, a size in the unit of the category, the modules that made it and a few words.
import {C} from './world-audit-load.mjs'
import {TILE,CELL,PAD,N,W,L,HARD,GREEN,TALL,bits} from './world-audit-tile.mjs'
const {floor,ceil,min,max,abs,hypot,sqrt,round,PI,cos,sin,atan2}=Math,A=CELL*CELL,WW=W*W
const LONG=new Uint8Array(64);LONG[C.FENCE]=LONG[C.GATE]=1
const WALK=new Uint8Array(64);for(const c of [C.PAVE,C.HARD,C.KERB,C.GRAVEL])WALK[c]=1
const around=[[1,0],[-1,0],[0,1],[0,-1]],ring=(n,r)=>Array.from({length:n},(_,i)=>[cos(i/n*2*PI)*r,sin(i/n*2*PI)*r])
const RAYS=ring(16,1)

export function check(T){
 const things=collect(T)
 houses(T);standing(T,things);fences(T,things);trees(T);doors(T,things);cars(T)
 overlays(T);slivers(T);steps(T);ends(T);crossings(T);wedges(T);holes(T);unwalled(T);stairs(T,things)
 return coarse(T,things)
}
const mod=(T,...p)=>[...new Set(p.map(q=>T.owner(q)).filter(Boolean))]
const rowOwner=(T,r)=>r<0?'':T.owner(T.S.R.part[r])
const label=(T,r)=>r<0?'':T.S.names[T.S.P.obj[T.S.R.part[r]]].split(' < ')[0].replace(/^House part |^kit:/,'')
// Distance in metres to the nearest cell outside of a mask, up to a limit, and that cell.
function inward(T,mask){
 const d=T.dist??=new Float32Array(WW),from=T.from??=new Int32Array(WW),{stack}=T;let n=0,h=0
 d.fill(0);from.fill(-1);if(mask.indexOf(1)<0)return {d,from}
 for(let i=0;i<WW;i++)if(mask[i]){const x=i%W;for(const k of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(k>=0&&k<WW&&!mask[k]){d[i]=CELL;from[i]=k;stack[n++]=i;break}}
 while(h<n){const i=stack[h++],x=i%W;for(const k of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(k>=0&&k<WW&&mask[k]&&from[k]<0){from[k]=from[i];const f=from[i];d[k]=hypot(k%W-f%W,floor(k/W)-floor(f/W))*CELL;stack[n++]=k}}
 return {d,from}
}
// Length of a run of cells in one direction while a test holds.
function run(T,i,dx,dz,test,limit=12){
 let x=i%W+.5,z=floor(i/W)+.5,n=0;const s=.5
 for(;n*s*CELL<limit;n++){x+=dx*s;z+=dz*s;const a=floor(x),b=floor(z);if(a<0||b<0||a>=W||b>=W||!test(b*W+a))break}
 return n*s*CELL
}

// ---- buildings on streets ---------------------------------------------------------------------------
function houses(T){
 const {S,solid,depth,lane,obs,tmp,tc,tp,vox}=T,isRoad=c=>c===C.ASPH,walls=cells=>{const who=new Map();for(const i of cells)for(const k of [i,i+1,i-1,i+W,i-W])if(obs[k]>=0){const w=rowOwner(T,obs[k]);who.set(w,(who.get(w)||0)+1);break}return [...who].sort((a,b)=>b[1]-a[1]).slice(0,2).map(v=>v[0])}
 // Depth from the wall into every closed footprint, for this and the following checks.
 for(let i=0;i<WW;i++)tmp[i]=solid[i]>=0&&!S.solids[solid[i]].open?1:0
 const {d,from}=inward(T,tmp),inner=T.keep??=new Float32Array(WW);inner.set(d);const out=T.keepFrom??=new Int32Array(WW);out.set(from)
 for(let i=0;i<WW;i++)tmp[i]=tmp[i]&&depth[i]>.15&&T.has(i,isRoad,.3)>=0?1:0
 const hit=T.hit??=new Uint8Array(WW);hit.fill(0)
 T.regions(tmp,cells=>{
  let best=cells[0],n=0;for(const i of cells){if(depth[i]>depth[best])best=i;hit[i]=1;if(obs[i]>=0||T.thing[i]>=0)n++}
  const area=cells.length*A,deep=depth[best];if(area<.5||deep<.25)return
  const [x,z]=T.at(best),r=S.roads[lane[best]],s=solid[best]
  if(T.house(s))T.say('HOUSE_ROAD',x,z,deep,{unit:'m',area,id:S.solids[s].id,road:r?.name,mods:walls(cells),what:`building ${deep.toFixed(1)} m inside the carriageway (${area.toFixed(1)} m2)`})
  else if(n*CELL<.75)T.say('SOLID_ROAD',x,z,area,{unit:'m2',deep,id:S.solids[s].id,road:r?.name,what:`invisible collision footprint, ${area.toFixed(1)} m2 of the carriageway`})
 })
 const pave=(c,p)=>S.foot[p]
 // A footway that goes in on one side of a building and comes out on another.
 for(let i=0;i<WW;i++)tmp[i]=solid[i]>=0&&T.house(solid[i])&&T.has(i,pave,.4)>=0?1:0
 const seen=T.hit2??=new Uint8Array(WW);seen.fill(0)
 T.regions(tmp,cells=>{
  if(cells.length*A<2)return
  const edge=[];for(const i of cells)for(const k of [i+1,i-1,i+W,i-W])if(solid[k]<0&&tp[k]>=0&&S.foot[tp[k]]&&obs[k]<0&&!seen[k]){seen[k]=1;edge.push(k)}
  const groups=[],left=new Set(edge)
  for(const e of edge)if(left.delete(e)){const g=[e],open=[e];while(open.length){const q=open.pop();for(const k of [...left])if(max(abs(k%W-q%W),abs(floor(k/W)-floor(q/W)))<6){left.delete(k);open.push(k);g.push(k)}}if(g.length>4&&g.length<28)groups.push(g)}
  if(groups.length<2)return
  const mid=groups.map(g=>g[g.length>>1]);let a=mid[0],b=mid[1],far=1e9;for(const u of mid)for(const v of mid)if(u<v){const e=hypot(u%W-v%W,floor(u/W)-floor(v/W))*CELL;if(e>=4&&e<far){far=e;a=u;b=v}}
  if(far>60)return
  const [x,z]=T.at(a),q=T.at(b),i=cells[0],p=T.has(i,pave,.4)
  T.say('HOUSE_WALK',x,z,far/6,{unit:'m',id:S.solids[solid[i]].id,mods:walls(cells).concat(mod(T,p)),what:`footway (${S.short[p]}) runs ${far.toFixed(1)} m through the building and comes out at ${q[0].toFixed(0)}, ${q[1].toFixed(0)}`})
 })
 // A building that leaves too little of the footway along its wall.
 for(let i=0;i<WW;i++){
  tmp[i]=0;const o=out[i];if(o<0||inner[i]>.3||!T.house(solid[i])||tp[o]<0||!S.foot[tp[o]]||T.has(i,pave,.4)<0||obs[o]>=0)continue
  const ux=o%W-i%W,uz=floor(o/W)-floor(i/W),l=hypot(ux,uz)||1;let under=0
  for(let s=1;s<5;s++){const k=i-round(uz/l*s)*W-round(ux/l*s);if(solid[k]>=0&&T.has(k,pave,.4)>=0)under++}
  if(under<2)continue
  const free=run(T,o,ux/l,uz/l,k=>tp[k]>=0&&S.foot[tp[k]]&&solid[k]<0&&obs[k]<0,3);if(free>=1.1||free<.2)continue
  const k=o+round(uz/l*(free/CELL+2))*W+round(ux/l*(free/CELL+2));if(k<0||k>=WW||HARD[tc[k]]&&tc[k]!==C.ASPH&&tc[k]!==C.KERB)continue
  tmp[i]=1;T.width2??=new Float32Array(WW);T.width2[i]=free
 }
 T.regions(tmp,cells=>{
  if(cells.length*CELL<3)return
  let s=0;for(const i of cells)s+=T.width2[i];s/=cells.length
  const i=cells[cells.length>>1],[x,z]=T.at(i)
  T.say('HOUSE_WALK',x,z,(1.2-s)*min(2,cells.length*CELL/5),{unit:'m',free:s,id:S.solids[solid[i]].id,mods:walls(cells).concat(mod(T,tp[out[i]])),what:`building leaves ${s.toFixed(1)} m of the footway over ${(cells.length*CELL).toFixed(0)} m`})
 })
 // Other built parts on the carriageway: stairs, terraces, walls.
 for(let i=0;i<WW;i++)tmp[i]=obs[i]>=0&&!hit[i]&&depth[i]>.3&&tc[i]===C.ASPH&&!T.house(solid[i])&&!(S.P.ground[S.R.part[obs[i]]]<C.OTHER)?1:0
 T.regions(tmp,cells=>{
  if(cells.length<3)return
  let best=cells[0];for(const i of cells)if(depth[i]>depth[best])best=i
  for(const k of [-3,3,-3*W,3*W])if(hit[best+k])return
  const [x,z]=T.at(best),r=obs[best]
  T.say('PART_ROAD',x,z,depth[best],{unit:'m',area:cells.length*A,road:S.roads[lane[best]]?.name,mods:[rowOwner(T,r)],what:`built part "${label(T,r)}" stands ${depth[best].toFixed(1)} m inside the carriageway`})
 })
 // Walls of one building that stand inside another one.
 for(const q of S.pairs){
  if(!T.core(q.x,q.z))continue
  const a=S.solids[q.a],b=S.solids[q.b],inside=(s,t)=>{let n=0,w=0;const who=new Map();for(let i=0,j=s.p.length-1;i<s.p.length;j=i++){const [ax,az]=s.p[j],[bx,bz]=s.p[i],l=hypot(bx-ax,bz-az);for(let e=.12;e<l;e+=.25){const x=ax+(bx-ax)*e/l,z=az+(bz-az)*e/l,k=T.cell(x,z);if(k<0||depthIn(t.p,x,z)<.45)continue;n++;let h=-1;for(const c of [k,k+1,k-1,k+W,k-W])if(vox[c]&TALL&&obs[c]>=0){h=obs[c];break}if(h>=0){w++;const o=rowOwner(T,h);who.set(o,(who.get(o)||0)+1)}}}return {n,w,o:[...who].sort((a,b)=>b[1]-a[1])[0]?.[0]}}
  const u=inside(a,b),v=inside(b,a),deep=[u,v].filter(k=>k.n>3&&k.w/k.n>.5)
  if(!deep.length)continue
  const mods=[u.o,v.o].filter(Boolean),same=deep.length<2||u.o===v.o
  // One wall line inside the other: parts of one design when a single module builds them all.
  if(same&&!/^(app|homes|homes-dress|house-openings)$/.test(mods[0]))continue
  T.say('BUILD_BUILD',q.x,q.z,q.size*(deep.length<2?.5:1),{unit:'m2',deep:q.deep,id:a.id,other:b.id,mods,what:`walls of ${a.id} and ${b.id} go through each other, ${q.size.toFixed(1)} m2, ${q.deep.toFixed(1)} m deep`})
 }
}
function depthIn(p,x,z){let within=false,d=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,az]=p[i],[bx,bz]=p[j];if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)within=!within;const dx=bx-ax,dz=bz-az,t=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));d=min(d,hypot(x-ax-dx*t,z-az-dz*t))}return within?d:-d}

// ---- furniture, posts, signs --------------------------------------------------------------------------
// Rows of one object and instance make one thing.
function collect(T){
 const {S,rows}=T,{P,R}=S,map=new Map()
 for(const r of rows){
  const p=R.part[r],c=P.cls[p];if(c===C.BUILD||c===C.FLAT||c===C.RAIL||!S.small[p])continue
  const k=P.obj[p]*4194304+R.inst[r],b=r*6;let t=map.get(k)
  if(!t)map.set(k,t={c,p,r,box:[R.box[b],R.box[b+1],R.box[b+2],R.box[b+3],R.box[b+4],R.box[b+5]]})
  else for(let q=0;q<3;q++){t.box[q]=min(t.box[q],R.box[b+q]);t.box[q+3]=max(t.box[q+3],R.box[b+q+3])}
 }
 const list=[]
 for(const t of map.values()){
  const o=t.r*16,m=R.m,name=S.names[P.obj[t.p]],kit=/^(House part |kit:)?(prop|retail|cafe|fuel|fence|gate|yard|plant|house|shop|centre)_/.test(name)
  t.name=name.split(' < ')[0].replace(/^House part |^kit:/,'');t.owner=S.owners[P.obj[t.p]]
  const root=kit||S.small[t.p]&&(t.c===C.POLE||t.c===C.SIGN)&&m[o+12]>t.box[0]-.3&&m[o+12]<t.box[3]+.3&&m[o+14]>t.box[2]-.3&&m[o+14]<t.box[5]+.3
  t.x=root?m[o+12]:(t.box[0]+t.box[3])/2;t.z=root?m[o+14]:(t.box[2]+t.box[5])/2;t.y=t.box[1];t.top=t.box[4]
  // Long axis on the ground from the box of the model.
  const g=P.geo[t.p]*6,G=S.geoBox,ax=[hypot(m[o],m[o+2])*(G[g+3]-G[g]),hypot(m[o+4],m[o+6])*(G[g+4]-G[g+1]),hypot(m[o+8],m[o+10])*(G[g+5]-G[g+2])],k=ax[0]>=ax[1]&&ax[0]>=ax[2]?0:ax[1]>=ax[2]?1:2
  const cx=(G[g]+G[g+3])/2,cy=(G[g+1]+G[g+4])/2,cz=(G[g+2]+G[g+5])/2,X=m[o]*cx+m[o+4]*cy+m[o+8]*cz+m[o+12],Z=m[o+2]*cx+m[o+6]*cy+m[o+10]*cz+m[o+14],l=hypot(m[o+k*4],m[o+k*4+2])||1
  t.ux=m[o+k*4]/l;t.uz=m[o+k*4+2]/l;t.len=ax[k];t.wide=[...ax].sort((a,b)=>b-a)[1];t.cx=X;t.cz=Z
  list.push(t)
 }
 return list
}
const STANDS=new Set([C.POLE,C.SIGN,C.BENCH,C.BIN,C.TABLE,C.KIOSK]),WORD={[C.POLE]:'POLE',[C.SIGN]:'POLE',[C.BENCH]:'SEAT',[C.BIN]:'SEAT',[C.TABLE]:'SEAT',[C.KIOSK]:'SEAT'}
function support(T,i,y){ // highest layer not above the foot
 const {LN,LY,terr}=T;let s=-1e9
 for(const k of [i,i+1,i-1,i+W,i-W]){if(k<0||k>=WW)continue;for(let q=0;q<LN[k];q++){const v=LY[k*L+q];if(v<=y+.3&&v>s)s=v}}
 return s<-1e8?terr[i]:s
}
// Anything drawn right below the foot of a thing.
function held(T,i,gap,r=1){const f=floor((gap+.02)*10),m=bits(max(0,gap-.22),max(.01,gap-.02))|(f>31?0:0);for(let z=-r;z<=r;z++)for(let x=-r;x<=r;x++){const k=i+z*W+x;if(k<0||k>=WW)continue;if(T.vox[k]&m&&(f<1||(T.vox[k]&m)!==(1<<f)))return true}return false}
function beside(T,i,r=2){for(let z=-r;z<=r;z++)for(let x=-r;x<=r;x++){const k=i+z*W+x;if(k>=0&&k<WW&&T.obs[k]>=0)return true}return false}
// The widest free gap across a footway at a place. Null where it is no footway or wider than 7 m.
const RAY16=ring(32,1).slice(0,16)
function narrow(T,x,z){
 const {tc,obs,thing,solid}=T,i=T.cell(x,z),ok0=k=>WALK[tc[k]]&&(solid[k]<0||!T.house(solid[k]));if(i<0||!ok0(i))return null
 let along=-1,dir
 for(const [u,v] of RAY16){const l=run(T,i,u,v,ok0,10)+run(T,i,-u,-v,ok0,10);if(l>along){along=l;dir=[u,v]}}
 const nx=-dir[1],nz=dir[0],a=run(T,i,nx,nz,ok0,8),b=run(T,i,-nx,-nz,ok0,8),total=a+b
 if(along<5||total>7||total<1.2||along<total*1.3)return null
 let gap=0,cur=0;for(let s=-b;s<=a;s+=.0625){const k=T.cell(x+nx*s,z+nz*s);if(k>=0&&ok0(k)&&solid[k]<0&&obs[k]<0&&(thing[k]<0||T.tcls[k]===C.STAIRS)){cur+=.0625;if(cur>gap)gap=cur}else cur=0}
 return {total,gap,along,dir}
}
function standing(T,things){
 const {S,solid,depth,lane,tc,ty,tp}=T
 for(const t of things){
  if(!STANDS.has(t.c)||!T.core(t.x,t.z))continue
  const i=T.cell(t.x,t.z);if(i<0)continue
  if(t.y>ty[i]+3.5||t.top<ty[i]-3)continue
  const s=solid[i],word=WORD[t.c],info={mods:[t.owner],what:t.name,thing:t.name}
  if(t.top-t.y<.25&&t.c!==C.TABLE)continue
  if(T.house(s)&&T.keep[i]>.3&&t.y<ty[i]+1&&(t.c===C.POLE||t.c===C.SIGN||t.c===C.BENCH||t.c===C.BIN)){T.say(word+'_HOUSE',t.x,t.z,T.keep[i],{unit:'m',id:S.solids[s].id,...info,what:`${t.name} ${T.keep[i].toFixed(1)} m inside a building`});continue}
  if(T.house(s)||s>=0&&S.solids[s].area>7)continue
  if(tc[i]===C.ASPH&&depth[i]>.2){T.say(word+'_ROAD',t.x,t.z,depth[i],{unit:'m',road:S.roads[lane[i]]?.name,...info,what:`${t.name} stands ${depth[i].toFixed(1)} m inside the carriageway`});continue}
  if(tc[i]===C.ASPH&&(t.c===C.POLE||t.c===C.SIGN)){
   let near=9;for(const [u,v] of RAYS)near=min(near,run(T,i,u,v,k=>tc[k]===C.ASPH,3))
   if(near>1.1&&!around1(T,i,2,k=>T.mark[k]>=0))T.say('POLE_PARKING',t.x,t.z,near,{unit:'m',...info,what:`${t.name} in the middle of parking or yard asphalt, ${near.toFixed(1)} m from its edge`})
  }
  // Foot against the ground.
  const g=support(T,i,t.y),gap=t.y-g,sunk=ty[i]-t.y,h=t.top-t.y
  if(gap>.08&&gap<2.5&&!held(T,i,gap,t.c===C.POLE?2:1))T.say('FLOAT',t.x,t.z,gap,{unit:'m',...info,what:`${t.name} hangs ${(gap*100).toFixed(0)} cm above the ground`})
  else if(sunk>({[C.POLE]:1.2,[C.SIGN]:.7}[t.c]||.2)&&sunk<h+1&&sunk>.27*h)T.say('SUNK',t.x,t.z,sunk,{unit:'m',...info,what:`${t.name} is ${(sunk*100).toFixed(0)} cm in the ground (height ${h.toFixed(1)} m)`})
  // A footway that is left too narrow beside it.
  if(tp[i]>=0&&S.foot[tp[i]]&&WALK[tc[i]]){
   const f=narrow(T,t.x,t.z)
   if(f&&f.gap<1.15)T.say(word+'_WALK',t.x,t.z,1.2-f.gap,{unit:'m',free:f.gap,...info,what:`${t.name}: only ${f.gap.toFixed(1)} m of the ${f.total.toFixed(1)} m wide footway stay free`})
  }
 }
}

// A panel lies across the way when the paving is longer beyond it than along it.
function across(T,t){
 const ok=k=>WALK[T.tc[k]]&&T.solid[k]<0,i=T.cell(t.cx,t.cz),a=run(T,i,-t.uz,t.ux,ok,8),b=run(T,i,t.uz,-t.ux,ok,8),l=run(T,i,t.ux,t.uz,ok,8)+run(T,i,-t.ux,-t.uz,ok,8)
 return a>2&&b>2&&a+b>l*1.4&&l<7
}

// ---- fences and gates --------------------------------------------------------------------------------
function fences(T,things){
 const {S,solid,depth,lane,tc,tp,ty,thing,obs}=T,panels=[]
 for(const t of things)if(LONG[t.c]&&t.len>.8&&t.len<14&&t.top-t.y<4){
  t.a=[t.cx-t.ux*t.len/2,t.cz-t.uz*t.len/2];t.b=[t.cx+t.ux*t.len/2,t.cz+t.uz*t.len/2]
  const i=T.cell(t.cx,t.cz);if(i<0||t.y>ty[i]+1.2||t.top<ty[i]+.2)continue
  panels.push(t)
 }
 // Rails of one panel are several boxes on one line.
 const seen=new Map(),list=[]
 for(const t of panels){const k=round(t.cx*3)+','+round(t.cz*3)+','+t.c;const o=seen.get(k);if(o){if(t.len>o.len)Object.assign(o,{a:t.a,b:t.b,len:t.len});o.y=min(o.y,t.y);o.top=max(o.top,t.top);continue}seen.set(k,t);list.push(t)}
 for(const t of list){
  if(!T.core(t.cx,t.cz))continue
  const n=max(2,ceil(t.len/CELL)),gate=t.c===C.GATE;let road=0,deep=0,at=-1,cross=0,house=0,hid=-1,hd=0,drive=0
  for(let k=0;k<n;k++){
   const f=(k+.5)/n,x=t.a[0]+(t.b[0]-t.a[0])*f,z=t.a[1]+(t.b[1]-t.a[1])*f,i=T.cell(x,z);if(i<0)continue
   if(tc[i]===C.ASPH&&depth[i]>.25&&solid[i]<0){road++;if(depth[i]>deep){deep=depth[i];at=i}}
   if(T.house(solid[i])&&T.keep[i]>.3){house++;if(T.keep[i]>hd){hd=T.keep[i];hid=solid[i]}}
   // Paving that goes on on both sides of the panel.
   const l=T.cell(x-t.uz*.9,z+t.ux*.9),r=T.cell(x+t.uz*.9,z-t.ux*.9)
   if(l>=0&&r>=0&&tp[i]>=0&&tp[l]>=0&&tp[r]>=0){if(S.foot[tp[i]]&&S.foot[tp[l]]&&S.foot[tp[r]])cross++;if(S.drive[tp[i]]&&S.drive[tp[l]]&&(S.drive[tp[r]]||tc[r]===C.ASPH||S.foot[tp[r]]))drive++}
  }
  const u=t.len/n,info={mods:[t.owner],thing:t.name}
  if(road*u>.4)T.say(gate?'GATE_ROAD':'FENCE_ROAD',...T.at(at),deep,{unit:'m',length:road*u,road:S.roads[lane[at]]?.name,...info,what:`${t.name}: ${(road*u).toFixed(1)} m of it stand up to ${deep.toFixed(1)} m inside the carriageway`})
  else if(cross*u>.7&&!gate&&across(T,t))T.say('FENCE_WALK',t.cx,t.cz,cross*u,{unit:'m',...info,what:`${t.name} crosses a footway over ${(cross*u).toFixed(1)} m`})
  else if(house*u>.6&&hd>.4)T.say('FENCE_HOUSE',t.cx,t.cz,house*u,{unit:'m',id:S.solids[hid].id,...info,what:`${t.name}: ${(house*u).toFixed(1)} m run inside a building`})
  else if(drive*u>1&&!gate&&across(T,t))T.say('FENCE_DRIVE',t.cx,t.cz,drive*u,{unit:'m',...info,what:`${t.name} closes a paved entrance over ${(drive*u).toFixed(1)} m`})
  const i=T.cell(t.cx,t.cz),g=max(...[t.a,[t.cx,t.cz],t.b].map(([x,z])=>{const k=T.cell(x,z);return k<0?-1e9:support(T,k,t.y)})),gap=t.y-g
  if(gap>.3&&gap<3&&t.top-t.y>.5&&!held(T,i,gap,2))T.say('FLOAT',t.cx,t.cz,gap,{unit:'m',...info,what:`${t.name} hangs ${(gap*100).toFixed(0)} cm above the ground`})
  // A gate that opens onto grass on both sides belongs to no path.
  if(gate&&t.len<8&&!/pillar/.test(t.name)&&solid[i]<0){
   let hard=0,all=0;for(const s of [1,-1])for(let d=.5;d<2.6;d+=.5)for(const e of [-.3,0,.3]){const k=T.cell(t.cx-t.uz*d*s+t.ux*t.len*e,t.cz+t.ux*d*s+t.uz*t.len*e);if(k<0)continue;all++;if(HARD[tc[k]])hard++}
   if(all&&hard/all<.12)T.say('GATE_NOPATH',t.cx,t.cz,t.len,{unit:'m',...info,what:`${t.name} has no path on either side`})
  }
 }
 // Open ends: a fence that stops short of the next fence, gate or wall.
 const cells=new Map(),key=(x,z)=>floor(x/2)*100003+floor(z/2)
 list.forEach((t,k)=>{for(const p of [t.a,t.b]){const q=key(...p);if(!cells.has(q))cells.set(q,[]);cells.get(q).push([p,k])}})
 for(const [k,t] of list.entries())for(const p of [t.a,t.b]){
  if(t.c===C.GATE||!T.core(...p))continue
  let d=9,best=null
  for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const [q,j] of cells.get(key(p[0]+u*2,p[1]+v*2))||[])if(j!==k){const e=hypot(q[0]-p[0],q[1]-p[1]);if(e<d){d=e;best=[q,j]}}
  if(d<.35)continue
  // Its own middle does not count, everything else built within reach does.
  const own=r=>r===t.r;let near=false,far=false
  for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){
   const x=p[0]+dx*CELL,z=p[1]+dz*CELL,along=(x-p[0])*(p===t.a?t.ux:-t.ux)+(z-p[1])*(p===t.a?t.uz:-t.uz),i=T.cell(x,z)
   if(i<0||along>.2&&abs((x-p[0])*t.uz-(z-p[1])*t.ux)<.4)continue
   if(obs[i]>=0||solid[i]>=0||thing[i]>=0&&!own(thing[i])&&S.R.box[thing[i]*6+4]>ty[i]+.5)near=true
  }
  if(near)continue
  // Nothing within a metre. With another end between 0.35 and 2 m it is a hole in the row.
  if(best&&d<2.2){const o=list[best[1]],line=abs(t.ux*o.ux+t.uz*o.uz);if(d<1.4||line>.9)T.say('FENCE_GAP',(p[0]+best[0][0])/2,(p[1]+best[0][1])/2,d,{unit:'m',mods:[...new Set([t.owner,o.owner])],thing:t.name,what:`hole of ${d.toFixed(1)} m between ${t.name} and ${o.name}`})}
  else T.say('FENCE_END',p[0],p[1],t.len,{unit:'m',mods:[t.owner],thing:t.name,what:`${t.name} ends freely, no post, wall or gate within 1 m`})
 }
 T.panels=list
}

// ---- trees -------------------------------------------------------------------------------------------------
function trees(T){
 const {S,solid,depth,lane,tc,ty,tp,obs}=T
 for(const t of S.treeGrid.near([T.cx,T.cz,T.cx+TILE,T.cz+TILE])){
  const [x,y,z,k,model,src]=S.trees[t];if(!T.core(x,z))continue
  const i=T.cell(x,z),s=solid[i],info={mods:[src==='forest wood'?'forest':src.replace(/^field /,'')],thing:model}
  if(T.house(s)&&T.keep[i]>.3){T.say('TREE_HOUSE',x,z,T.keep[i],{unit:'m',id:S.solids[s].id,...info,what:`${model} grows ${T.keep[i].toFixed(1)} m inside a building`});continue}
  if(tc[i]===C.ASPH&&depth[i]>.1){T.say('TREE_ROAD',x,z,depth[i],{unit:'m',road:S.roads[lane[i]]?.name,...info,what:`${model} stands ${depth[i].toFixed(1)} m inside the carriageway`});continue}
  if(tc[i]===C.ASPH&&solid[i]<0){let near=9;for(const [u,v] of RAYS)near=min(near,run(T,i,u,v,k=>tc[k]===C.ASPH,3));if(near>.5)T.say('TREE_PARKING',x,z,near,{unit:'m',...info,what:`${model} in parking or yard asphalt without a bed`})}
  if(src==='forest wood')continue
  const gap=y-ty[i];if(s<0&&gap>.12&&gap<4&&!held(T,i,gap,1))T.say('FLOAT',x,z,gap,{unit:'m',...info,what:`${model} hangs ${(gap*100).toFixed(0)} cm above the ground`})
  else if(s<0&&gap<-1.3&&gap>-6)T.say('SUNK',x,z,-gap,{unit:'m',...info,what:`${model} is ${(-gap*100).toFixed(0)} cm in the ground`})
  if(s<0&&tp[i]>=0&&S.foot[tp[i]]&&tc[i]===C.PAVE){
   const f=narrow(T,x,z)
   if(f&&f.gap<1.15)T.say('TREE_WALK',x,z,1.2-f.gap,{unit:'m',free:f.gap,...info,what:`${model}: only ${f.gap.toFixed(1)} m of the ${f.total.toFixed(1)} m wide footway stay free`})
  }
 }
}

// ---- doors ---------------------------------------------------------------------------------------------------
function doors(T,things){
 const {S,solid,tc,ty,obs,thing,tcls,tp}=T;T.doors=[]
 for(const t of things)if(t.c===C.DOOR&&t.len>.6&&t.top-t.y>1.5){
  const i=T.cell(t.x,t.z);if(i<0||t.y>ty[i]+2.2||t.y<ty[i]-1.2)continue
  const o=t.r*16,m=S.R.m,l=hypot(m[o+8],m[o+10])||1;let nx=m[o+8]/l,nz=m[o+10]/l
  const side=s=>{let n=0;for(const d of [.4,.7,1]){const k=T.cell(t.x+nx*d*s,t.z+nz*d*s);if(k>=0&&solid[k]>=0)n++}return n},a=side(1),b=side(-1)
  if(a>b){nx=-nx;nz=-nz}
  t.n=[nx,nz];T.doors.push(t)
  if(!T.core(t.x,t.z))continue
  const info={mods:[t.owner],thing:t.name},garage=/garage/.test(t.name),w=min(3,t.len)/2
  if(a>=2&&b>=2){const k=T.cell(t.x+nx*.7,t.z+nz*.7);T.say('DOOR_BLOCKED',t.x,t.z,1,{unit:'share',id:S.solids[solid[k]]?.id,...info,what:`${t.name} opens into another building`});continue}
  let wall=0,prop=0,all=0,green=0,hard=0,far=0,farHard=0,who=-1,wt=-1
  const door=T.cell(t.x+nx*.9,t.z+nz*.9);if(door<0)continue
  for(let d=.45;d<1.5;d+=.25)for(let e=-w*.6;e<=w*.6+.01;e+=.25){
   const k=T.cell(t.x+nx*d-nz*e,t.z+nz*d+nx*e);if(k<0)continue;all++
   // Only what stands between knee and shoulder of somebody on the threshold.
   if(T.vox[k]&bits(t.y-ty[k]+.4,t.y-ty[k]+1.5)&&tcls[k]!==C.STAIRS&&tcls[k]!==C.DOOR&&tcls[k]!==C.GATE){if(obs[k]>=0){wall++;who=obs[k]}else if(thing[k]>=0&&!/pergola|carport|canopy|awning|laundry|clothes/.test(label(T,thing[k]))){prop++;wt=thing[k]}}
   if(GREEN[tc[k]])green++;else if(HARD[tc[k]])hard++
  }
  for(let d=1.5;d<3.1;d+=.25)for(let e=-1;e<=1;e+=.5){const k=T.cell(t.x+nx*d-nz*e,t.z+nz*d+nx*e);if(k<0)continue;far++;if(HARD[tc[k]])farHard++}
  if(!all)continue
  if(wall/all>.3)T.say('DOOR_BLOCKED',t.x,t.z,wall/all,{unit:'share',mods:[...new Set([t.owner,rowOwner(T,who)])],thing:t.name,what:`in front of ${t.name} stands "${label(T,who)}" (${rowOwner(T,who)})`})
  else if(prop/all>.3)T.say('DOOR_BLOCKED',t.x,t.z,prop/all*.8,{unit:'share',mods:[...new Set([t.owner,rowOwner(T,wt)])],thing:t.name,what:`${t.name} is blocked by ${label(T,wt)}`})
  const lift=t.y-ty[door]
  if(lift>.45&&lift<2.2&&!T.stairs[door]&&!near(T,door,3,k=>T.stairs[k]||tcls[k]===C.STAIRS))T.say('DOOR_HIGH',t.x,t.z,lift,{unit:'m',...info,what:`${t.name} is ${(lift*100).toFixed(0)} cm above the ground without steps`})
  if(!garage&&green/all>.7&&farHard/far<.1)T.say('DOOR_NOPATH',t.x,t.z,1,{unit:'share',...info,what:`${t.name} opens onto bare grass, no path`})
 }
}
function around1(T,i,r,f){return near(T,i,r,f)}
function near(T,i,r,f){for(let z=-r;z<=r;z++)for(let x=-r;x<=r;x++){const k=i+z*W+x;if(k>=0&&k<WW&&f(k))return true}return false}

// ---- parked cars ------------------------------------------------------------------------------------------------
function cars(T){
 const {S,solid,depth,lane,tc,tp,ty}=T,list=[]
 for(const c of S.cars){
  if(c.x<T.x0+3||c.x>T.x0+W*CELL-3||c.z<T.z0+3||c.z>T.z0+W*CELL-3)continue
  list.push(c)
 }
 const pts=c=>{const u=[sin(c.yaw),-cos(c.yaw)],v=[cos(c.yaw),sin(c.yaw)],o=[];for(let a=-1;a<=1;a+=.25)for(let b=-1;b<=1;b+=.5)o.push([c.x+u[0]*a*c.l+v[0]*b*c.w,c.z+u[1]*a*c.l+v[1]*b*c.w]);return o}
 for(const c of list){
  if(!T.core(c.x,c.z))continue
  let house=0,walk=0,road=0,deep=0,at=-1,green=0,cross=0,n=0
  for(const [x,z] of pts(c)){
   const i=T.cell(x,z);if(i<0)continue;n++
   if(T.house(solid[i])&&T.keep[i]>.3)house++
   if(tc[i]===C.ASPH&&depth[i]>0){road++;if(depth[i]>deep){deep=depth[i];at=i}}
   if(tp[i]>=0&&S.foot[tp[i]]&&tc[i]===C.PAVE)walk++
   if(tc[i]===C.GRASS)green++
   if(T.mark[i]>=0&&depth[i]>.5)cross++
  }
  const info={mods:[c.src],thing:c.model},say=(k,s,u,w,e)=>T.say(k,c.x,c.z,s,{unit:u,...info,...e,what:`${c.model||'car'} ${w}`})
  if(house/n>.1)say('CAR_HOUSE',house/n,'share','stands in a building')
  else if(road){const w=S.roads[lane[at]].w,free=w-deep;if(free<2.75&&deep>.5)say('CAR_ROAD',3-free,'m',`leaves ${free.toFixed(1)} m of a ${w} m carriageway`,{road:S.roads[lane[at]].name})}
  if(walk/n>.3){const f=narrow(T,c.x,c.z);if(f){let gap=0,cur=0;for(let s=-4;s<=4;s+=.125){const x=c.x-f.dir[1]*s,z=c.z+f.dir[0]*s,k=T.cell(x,z),px=x-c.x,pz=z-c.z;if(k>=0&&WALK[tc[k]]&&solid[k]<0&&!(abs(px*sin(c.yaw)-pz*cos(c.yaw))<c.l&&abs(px*cos(c.yaw)+pz*sin(c.yaw))<c.w)){cur+=.125;gap=max(gap,cur)}else cur=0}if(gap<1.15)say('CAR_WALK',1.2-gap,'m',`stands on the footway, ${gap.toFixed(1)} m stay free`)}}
  if(green/n>.6)say('CAR_GRASS',green/n,'share','is parked on the lawn')
  for(const d of T.doors)if(!/garage/.test(d.name)){const px=d.x+d.n[0]*.9-c.x,pz=d.z+d.n[1]*.9-c.z,a=px*sin(c.yaw)-pz*cos(c.yaw),b=px*cos(c.yaw)+pz*sin(c.yaw);if(abs(a)<c.l&&abs(b)<c.w){say('CAR_DOOR',1,'share','blocks a door');break}}
  for(const o of list)if(o!==c&&(o.x>c.x||o.x===c.x&&o.z>c.z)&&hypot(o.x-c.x,o.z-c.z)<c.l+o.l){let k=0;const q=pts(o);for(const [x,z] of q){const px=x-c.x,pz=z-c.z;if(abs(px*sin(c.yaw)-pz*cos(c.yaw))<c.l-.05&&abs(px*cos(c.yaw)+pz*sin(c.yaw))<c.w-.05)k++}if(k/q.length>.06)say('CAR_CAR',k/q.length,'share',`and ${o.model||'car'} stand in each other`)}
 }
}

// ---- surfaces over each other ------------------------------------------------------------------------------------
// Nothing drawn above the ground up to a metre, so that the surface can be seen.
const OPEN=0x3fe
function overlays(T){
 const {S,LN,LY,LP,solid,tc,ty,tp,depth,lane,tmp,down,mark}=T,{P}=S
 const report=(cat,cells,pick,area0,words,extra={})=>{
  if(cells.length*A<area0)return
  const m=new Map();for(const i of cells){const k=pick(i);if(k)m.set(k,(m.get(k)||0)+1)}
  const [k]=[...m].sort((a,b)=>b[1]-a[1])[0]||['0,0'],[a,b]=k.split(',').map(Number)
  let sx=0,sz=0;for(const i of cells){sx+=i%W;sz+=floor(i/W)}sx/=cells.length;sz/=cells.length
  let at=cells[0],d=1e9;for(const i of cells){const e=hypot(i%W-sx,floor(i/W)-sz);if(e<d){d=e;at=i}}
  const area=cells.length*A,[x,z]=T.at(at);T.say(cat,x,z,area,{unit:'m2',mods:mod(T,a,b),...extra,what:words(area,a,b,at)})
 }
 const tag=p=>p<0?'nothing':`${S.short[p]} (${T.owner(p)})`
 // Second visible-surface layer directly under the top one.
 const second=(i,limit)=>{const y=LY[i*L];for(let q=0;q<LN[i];q++){const p=LP[i*L+q];if(p===tp[i])continue;if(ty[i]-LY[i*L+q]>limit)return -1;return q}return -1}
 // Same height, nothing that decides which one is seen.
 for(let i=0;i<WW;i++){
  tmp[i]=0;if(LN[i]<2||T.vox[i]&OPEN||solid[i]>=0&&!S.solids[solid[i]].open)continue
  const q=second(i,.0099);if(q<0||LY[i*L+q]>ty[i]+.0099)continue
  const p=LP[i*L+q];if(abs(P.poly[p]-P.poly[tp[i]])>=1&&S.base[p]&&S.base[tp[i]]||P.obj[p]===P.obj[tp[i]]&&P.ground[p]===P.ground[tp[i]]&&P.mat[p]===P.mat[tp[i]])continue
  tmp[i]=1
 }
 const other=i=>{const q=second(i,.0099),p=q<0?-1:LP[i*L+q];return tp[i]+','+p}
 T.regions(tmp,cells=>{
  let same=0;for(const i of cells){const p=+other(i).split(',')[1];if(p>=0&&P.mat[p]===P.mat[tp[i]])same++}
  if(same>cells.length*.6)report('DOUBLE',cells,other,1.5,(a,p,q)=>`${a.toFixed(1)} m2 of ${tag(p)} lie twice at the same height`)
  else report('ZFIGHT',cells,other,.75,(a,p,q)=>`${a.toFixed(1)} m2: ${tag(p)} and ${tag(q)} within 1 cm, flickers`)
 })
 // Land that comes up through a paved surface, and lawns laid over a street of somebody else.
 const paved=(c,p)=>c===C.ASPH||c===C.PAVE||c===C.HARD
 const under=(i,limit)=>{for(let q=0;q<LN[i];q++){const p=LP[i*L+q],h=ty[i]-LY[i*L+q];if(p!==tp[i]&&h<limit&&h>-.02&&paved(P.ground[p],p))return p}return -1}
 for(let i=0;i<WW;i++){
  tmp[i]=0;if(tc[i]!==C.GRASS||LN[i]<2||T.vox[i]&OPEN||solid[i]>=0&&!S.solids[solid[i]].open)continue
  const p=under(i,.2);if(p<0)continue
  if(S.base[tp[i]])tmp[i]=1
  else if(depth[i]>.5&&P.ground[p]===C.ASPH&&T.owner(p)!==T.owner(tp[i])&&S.roads[lane[i]].w>=3.4)tmp[i]=1
 }
 T.regions(tmp,cells=>{let n=0;for(const i of cells)if(P.ground[under(i,.2)]===C.ASPH)n++;const road=n>cells.length/2,land=S.base[tp[cells[0]]]
  report(road?'GRASS_ASPHALT':'GRASS_PAVING',cells,i=>tp[i]+','+under(i,.2),road?.5:1,(a,p,q)=>land?`${a.toFixed(1)} m2 of the land come up through ${tag(q)}`:`${a.toFixed(1)} m2 of ${tag(p)} lie on the carriageway of ${tag(q)}`)})
 // Footway on the carriageway, and asphalt on a footway.
 for(let i=0;i<WW;i++)tmp[i]=(tc[i]===C.PAVE||tc[i]===C.HARD)&&tp[i]>=0&&(S.foot[tp[i]]||tc[i]===C.HARD)&&depth[i]>.45&&solid[i]<0&&S.roads[lane[i]].w>=4.4&&T.has(i,c=>c===C.ASPH,.35)>=0?1:0
 T.regions(tmp,cells=>{let d=0,at=0;for(const i of cells)if(depth[i]>d){d=depth[i];at=i}if(d>.6)report('WALK_ON_ROAD',cells,i=>tp[i]+','+T.has(i,c=>c===C.ASPH,.35),1.5,(a,p)=>`${a.toFixed(1)} m2 of ${tag(p)} lie up to ${d.toFixed(1)} m inside the carriageway`,{deep:d,road:S.roads[lane[at]]?.name})})
 for(let i=0;i<WW;i++){tmp[i]=0;if(tc[i]!==C.ASPH||solid[i]>=0||depth[i]>.3)continue;const p=T.has(i,(c,p)=>S.foot[p]&&c===C.PAVE&&!S.base[p]&&T.owner(p)!==T.owner(tp[i]),.3);if(p>=0)tmp[i]=1}
 T.regions(tmp,cells=>report('ASPHALT_ON_WALK',cells,i=>tp[i]+','+T.has(i,(c,p)=>S.foot[p]&&c===C.PAVE&&!S.base[p]&&T.owner(p)!==T.owner(tp[i]),.3),2,(a,p,q)=>`${a.toFixed(1)} m2 of ${tag(p)} cover ${tag(q)}`))
 // Grass inside an open building.
 for(let i=0;i<WW;i++)tmp[i]=tc[i]===C.GRASS&&solid[i]>=0&&S.solids[solid[i]].open&&T.walled(solid[i])&&!(T.vox[i]&OPEN)?1:0
 T.regions(tmp,cells=>{const s=S.solids[solid[cells[0]]];report('GRASS_HOUSE',cells,i=>tp[i]+',-1',1.5,a=>`${a.toFixed(1)} m2 of lawn on the floor of open building ${s.id}`,{id:s.id})})
 // One-sided surfaces that show their back.
 for(let i=0;i<WW;i++){tmp[i]=0;const p=down[i];if(p<0||T.vox[i]&OPEN||solid[i]>=0||P.ground[p]===C.OTHER)continue;let up=false;for(let q=0;q<LN[i];q++)if(P.obj[LP[i*L+q]]===P.obj[p])up=true;if(!up)tmp[i]=1}
 T.regions(tmp,cells=>report('FLIPPED',cells,i=>down[i]+',-1',.5,(a,p)=>`${a.toFixed(1)} m2 of ${tag(p)} face down and cannot be seen`))
 // Small lawns enclosed by asphalt without a kerb.
 for(let i=0;i<WW;i++)tmp[i]=tc[i]===C.GRASS&&solid[i]<0?1:0
 T.regions(tmp,cells=>{
  if(cells.length*A>30||cells.length*A<.4)return
  let edge=0,asph=0,out=false
  for(const i of cells){const x=i%W;if(x<2||x>W-3||i<2*W||i>=WW-2*W){out=true;break}for(const k of [i+1,i-1,i+W,i-W])if(!tmp[k]){edge++;if(tc[k]===C.ASPH&&solid[k]<0&&tc[2*k-i]!==C.KERB)asph++}}
  if(out||asph<edge*.7)return
  report('GRASS_ISLAND',cells,i=>tp[i]+',-1',.4,a=>`patch of ${a.toFixed(1)} m2 grass in the asphalt without a kerb`)
 })
}

// ---- narrow strips of land ---------------------------------------------------------------------------------------------
function slivers(T){
 const {tc,tp,solid,tmp,obs,thing,S}=T,w=T.width??=new Float32Array(WW)
 const D=[[1,0],[0,1],[.7071,.7071],[.7071,-.7071]]
 for(let i=0;i<WW;i++){
  tmp[i]=0;if(!T.close[i]||!GREEN[tc[i]]||solid[i]>=0||S.bed[tp[i]])continue
  const x=i%W,z=floor(i/W);if(x<8||z<8||x>=W-8||z>=W-8)continue
  let best=9
  for(const [u,v] of D){
   let a=-1,b=-1
   for(let k=1;k<6;k++){const c=(z+round(v*k))*W+x+round(u*k);if(!GREEN[tc[c]]||solid[c]>=0){a=HARD[tc[c]]&&solid[c]<0?k:-2;break}}
   if(a<0)continue
   for(let k=1;k<6;k++){const c=(z-round(v*k))*W+x-round(u*k);if(!GREEN[tc[c]]||solid[c]>=0){b=HARD[tc[c]]&&solid[c]<0?k:-2;break}}
   if(b<0)continue
   best=min(best,(a+b-1)*CELL)
  }
  if(best<1.13){tmp[i]=1;w[i]=best}
 }
 T.regions(tmp,cells=>{
  const area=cells.length*A;let s=0,x0=W,x1=0,z0=W,z1=0,at=cells[cells.length>>1];const by=new Map()
  for(const i of cells){s+=w[i];const x=i%W,z=floor(i/W);x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z);for(const k of [i+1,i-1,i+W,i-W])if(HARD[tc[k]]){const o=T.owner(tp[k]);by.set(o,(by.get(o)||0)+1)}}
  const mean=s/cells.length,len=area/max(.25,mean);if(len<1.5)return
  const [x,z]=T.at(at)
  T.say('SLIVER',x,z,len,{unit:'m',wide:mean,mods:[...by].sort((a,b)=>b[1]-a[1]).slice(0,2).map(v=>v[0]),what:`strip of bare ground ${mean.toFixed(1)} m wide and ${len.toFixed(1)} m long between paved surfaces`})
 })
}

// ---- heights -------------------------------------------------------------------------------------------------------------
function steps(T){
 const {tc,ty,tp,solid,tmp,stairs,S,obs,thing}=T,h=T.width
 const cls=c=>c===C.ASPH?1:c===C.PAVE||c===C.HARD||c===C.GRAVEL?2:c===C.GRASS?3:0
 for(let i=0;i<WW;i++){
  tmp[i]=0;if(!T.close[i])continue;const x=i%W;if(x>=W-1||i>=WW-W||solid[i]>=0||stairs[i]||!cls(tc[i]))continue
  let v=0
  for(const k of [i+1,i+W]){
   if(solid[k]>=0||stairs[k]||!cls(tc[k]))continue
   const a=cls(tc[i]),b=cls(tc[k]),d=ty[i]-ty[k],e=abs(d)
   // Slope of the ground on both sides does not count as a step.
   const j=2*i-k,q=2*k-i;if(j<0||q>=WW||tc[j]!==tc[i]||tc[q]!==tc[k])continue
   const s=(abs(ty[j]-ty[i])+abs(ty[q]-ty[k]))/2,g=e-s
   const lim=a===1&&b===1?.06:a===2&&b===2?.09:a+b===3?.26:.3
   if(g>lim&&g<2.5)v=max(v,g)
  }
  if(v){tmp[i]=1;h[i]=v}
 }
 T.regions(tmp,cells=>{
  if(cells.length<6)return
  let s=0,best=cells[0];for(const i of cells){s+=h[i];if(h[i]>h[best])best=i}
  if(near(T,best,2,k=>stairs[k]||obs[k]>=0))return
  // The decks, walls and slopes of the bridges are structures of their own.
  for(const k of [best,best+1,best+W])if(/^(bridges|rivers)$/.test(T.owner(tp[k])))return
  const m=s/cells.length,x=best%W,k=ty[best]-ty[best+1]!==0&&abs(ty[best]-ty[best+1])>abs(ty[best]-ty[best+W])?best+1:best+W,a=cls(tc[best]),b=cls(tc[k]),[X,Z]=T.at(best),green=a===3||b===3;if(green&&cells.length<12)return
  T.say(green?'EDGE_HIGH':'STEP',X,Z,m,{unit:'m',length:cells.length*CELL,mods:mod(T,tp[best],tp[k]),what:`${green?'edge between lawn and paving':'step between two walkable surfaces'} of ${(m*100).toFixed(0)} cm over ${(cells.length*CELL).toFixed(1)} m: ${S.short[tp[best]]} and ${S.short[tp[k]]}`})
 })
}

// ---- footways that end in nothing ---------------------------------------------------------------------------------------------
const RING=ring(32,3),RING6=ring(48,6)
function ends(T){
 const {tc,tp,solid,tmp,S,obs,thing,tcls}=T,hit=[]
 for(let z=PAD-4;z<W-PAD+4;z++)for(let x=PAD-4;x<W-PAD+4;x++){
  const i=z*W+x;if(tc[i]!==C.PAVE||!S.foot[tp[i]]||solid[i]>=0)continue
  if(tc[i+1]===C.PAVE&&tc[i-1]===C.PAVE&&tc[i+W]===C.PAVE&&tc[i-W]===C.PAVE)continue
  let arcs=0,go=0,prev=null,first=null,wall=0
  for(const [u,v] of RING){
   const k=i+round(v/CELL)*W+round(u/CELL),ok=(HARD[tc[k]]||T.mark[k]>=0)&&solid[k]<0&&obs[k]<0
   if(T.house(solid[k]))wall++
   if(ok)go++;if(prev===null)first=ok;else if(ok&&!prev)arcs++;prev=ok
  }
  if(first&&!prev)arcs++
  if(!arcs&&go)arcs=1
  if(arcs!==1||go>11||go<2)continue
  if(near(T,i,5,k=>tc[k]===C.ASPH||T.mark[k]>=0||T.stairs[k]))continue
  let far=0,turn=0,last=null,begin=null;for(const [u,v] of RING6){const k=i+round(v/CELL)*W+round(u/CELL),ok=HARD[tc[k]]&&solid[k]<0;if(ok)far++;if(last===null)begin=ok;else if(ok&&!last)turn++;last=ok}
  if(begin&&!last&&!turn)turn=1;if(turn!==1||far>9||far<1)continue
  hit.push([i,go,wall])
 }
 const left=new Set(hit.map((_,k)=>k))
 for(const k of [...left]){
  if(!left.has(k))continue
  const group=[],open=[k];left.delete(k)
  while(open.length){const q=open.pop();group.push(q);for(const j of [...left])if(hypot(hit[j][0]%W-hit[q][0]%W,floor(hit[j][0]/W)-floor(hit[q][0]/W))<4){left.delete(j);open.push(j)}}
  if(group.length<4)continue
  const g=group.map(j=>hit[j]).sort((a,b)=>a[1]-b[1]),i=g[0][0],[x,z]=T.at(i)
  if(T.doors.some(d=>hypot(d.x-x,d.z-z)<3.5))continue
  const wall=g.reduce((s,q)=>s+q[2],0)/g.length>8,gate=near(T,i,10,k=>tcls[k]===C.GATE);if(gate)continue
  T.say('WALK_END',x,z,min(3,group.length*CELL)*(wall?.4:1),{unit:'m',mods:mod(T,tp[i]),what:`footway (${S.short[tp[i]]}) ends ${wall?'at a wall, no door known there':'in the grass, no road, door or square'}`})
 }
}

// ---- zebra crossings --------------------------------------------------------------------------------------------------------------
function crossings(T){
 const {S,rows,tc,obs,thing,tcls,solid,depth}=T,{P,R,pos,idx,gp,gi}=S,m=R.m
 // Bars: marks joined at common corners.
 const parent=[],node=new Map(),info=[],find=a=>{while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a]}return a}
 for(const r of rows){
  const p=R.part[r];if(P.ground[p]!==C.MARK)continue
  const g=P.geo[p],v0=gp[g]*3,o=r*16
  for(let i=gi[g]+P.from[p],e=i+P.count[p];i<e;i+=3){
   const q=[];let inside=false
   for(let k=0;k<3;k++){const v=v0+idx[i+k]*3,X=pos[v],Y=pos[v+1],Z=pos[v+2],x=m[o]*X+m[o+4]*Y+m[o+8]*Z+m[o+12],z=m[o+2]*X+m[o+6]*Y+m[o+10]*Z+m[o+14];q.push([x,z]);if(x>T.x0&&z>T.z0&&x<T.x0+W*CELL&&z<T.z0+W*CELL)inside=true}
   if(!inside)continue
   const ids=q.map(([x,z])=>{const k=round(x*50)*1e7+round(z*50);let n=node.get(k);if(n===undefined){n=parent.length;parent.push(n);node.set(k,n);info.push([x,z])}return n})
   parent[find(ids[0])]=find(ids[1]);parent[find(ids[1])]=find(ids[2])
   const a=abs((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]))/2;(T.barArea??=new Map());const n=ids[0];info[n][2]=(info[n][2]||0)+a;info[n][3]=p
  }
 }
 const groups=new Map();info.forEach((v,n)=>{const f=find(n);let g=groups.get(f);if(!g)groups.set(f,g={pts:[],area:0,p:-1});g.pts.push(v);g.area+=v[2]||0;if(v[3]!==undefined)g.p=v[3]})
 const bars=[]
 for(const g of groups.values()){
  if(g.area<.4||g.area>6||g.pts.length>60)continue
  let cx=0,cz=0;for(const [x,z] of g.pts){cx+=x;cz+=z}cx/=g.pts.length;cz/=g.pts.length
  let xx=0,xz=0,zz=0;for(const [x,z] of g.pts){xx+=(x-cx)**2;xz+=(x-cx)*(z-cz);zz+=(z-cz)**2}
  const t=atan2(2*xz,xx-zz)/2,u=[cos(t),sin(t)];let a=1e9,b=-1e9,c=1e9,d=-1e9
  for(const [x,z] of g.pts){const s=(x-cx)*u[0]+(z-cz)*u[1],q=(x-cx)*-u[1]+(z-cz)*u[0];a=min(a,s);b=max(b,s);c=min(c,q);d=max(d,q)}
  const len=b-a,wide=d-c;if(len<1.4||len>8||wide<.25||wide>.95||g.area<.75*len*wide)continue
  bars.push({x:cx+u[0]*(a+b)/2-u[1]*(c+d)/2,z:cz+u[1]*(a+b)/2+u[0]*(c+d)/2,u,len,wide,p:g.p})
 }
 const left=new Set(bars.keys());T.zebra=[]
 for(const k of [...left]){
  if(!left.has(k))continue;left.delete(k);const g=[bars[k]],open=[bars[k]]
  while(open.length){const a=open.pop();for(const j of [...left]){const b=bars[j],dx=b.x-a.x,dz=b.z-a.z,along=abs(dx*a.u[0]+dz*a.u[1]),across=abs(-dx*a.u[1]+dz*a.u[0]);if(abs(a.u[0]*b.u[0]+a.u[1]*b.u[1])>.985&&across<1.5&&across>.3&&along<1){left.delete(j);g.push(b);open.push(b)}}}
  if(g.length<3)continue
  const u=g[0].u,n=[-u[1],u[0]],c=[g.reduce((s,b)=>s+b.x,0)/g.length,g.reduce((s,b)=>s+b.z,0)/g.length],s=g.map(b=>(b.x-c[0])*n[0]+(b.z-c[1])*n[1]),lo=min(...s)-g[0].wide/2,hi=max(...s)+g[0].wide/2,half=g[0].len/2
  T.zebra.push({x:c[0],z:c[1],n,u,lo,hi,half})
  for(const [e,dir] of [[lo,-1],[hi,1]]){
   const x=c[0]+n[0]*(e+dir*.8),z=c[1]+n[1]*(e+dir*.8);if(!T.core(c[0],c[1]))continue
   let green=0,wall=0,fence=0,road=0,walk=0,all=0
   for(let d=.35;d<1.9;d+=.25)for(let q=-half*.7;q<=half*.7;q+=.25){const i=T.cell(c[0]+n[0]*(e+dir*d)+u[0]*q,c[1]+n[1]*(e+dir*d)+u[1]*q);if(i<0)continue;all++;if(obs[i]>=0||solid[i]>=0)wall++;else if(tcls[i]===C.FENCE)fence++;if(GREEN[tc[i]])green++;else if(tc[i]===C.ASPH)road++;else walk++}
   let far=0;for(;far<8;far+=.25){const i=T.cell(c[0]+n[0]*(e+dir*far),c[1]+n[1]*(e+dir*far));if(i<0||tc[i]!==C.ASPH&&T.mark[i]<0)break}
   const m0=mod(T,g[0].p),near0={unit:'share',mods:m0}
   const i=T.cell(x,z)
   if(green/all>.45)T.say('ZEBRA_GRASS',x,z,green/all,{...near0,what:'crossing leads into the grass'})
   else if((wall+fence)/all>.2&&(wall/all>.35||fence/all>.12))T.say('ZEBRA_WALL',x,z,(wall+fence)/all,{...near0,what:fence>wall?'crossing leads into a fence':'crossing leads into a wall'})
   else if(road/all>.7&&far>2.5)T.say('ZEBRA_SHORT',x,z,far,{...near0,unit:'m',what:`crossing stops ${far>=8?'more than 8':far.toFixed(1)} m before the kerb`})
  }
 }
}

// ---- pointed corners ---------------------------------------------------------------------------------------------------------------
// Outlines of the lawns, the asphalt and the paving on the raster, simplified to 0.22 m.
function wedges(T){
 const {tc,solid,obs,tmp,S}=T
 const kinds=[['lawn',c=>c===C.GRASS||c===C.SOIL],['asphalt',c=>c===C.ASPH],['paving',c=>c===C.PAVE||c===C.HARD||c===C.KERB]]
 for(const [word,test] of kinds){
  for(let i=0;i<WW;i++)tmp[i]=test(tc[i])?1:0
  for(const c of outlines(tmp)){
   const q=simplify(c,.9);if(q.length<4)continue
   const n=q.length
   for(let k=0;k<n;k++){
    const a=q[(k+n-1)%n],b=q[k],d=q[(k+1)%n],ux=a[0]-b[0],uz=a[1]-b[1],vx=d[0]-b[0],vz=d[1]-b[1],lu=hypot(ux,uz)*CELL,lv=hypot(vx,vz)*CELL
    if(lu<1.4||lv<1.4)continue
    const ang=abs(atan2(ux*vz-uz*vx,ux*vx+uz*vz))*180/PI;if(ang>26||ang<4)continue
    // The corner itself has to be of this surface, a notch in it is the corner of its neighbour.
    const mx=(ux/hypot(ux,uz)+vx/hypot(vx,vz)),mz=(uz/hypot(ux,uz)+vz/hypot(vx,vz)),l=hypot(mx,mz)||1,at=(s)=>{const x=floor(b[0]+mx/l*s),z=floor(b[1]+mz/l*s);return x<0||z<0||x>=W||z>=W?-1:z*W+x},i=at(5)
    if(i<0||!tmp[i])continue
    if(near(T,i,3,k=>solid[k]>=0||obs[k]>=0))continue
    const x=T.x0+b[0]*CELL,z=T.z0+b[1]*CELL,len=min(lu,lv),t=at(-2)
    T.say('WEDGE',x,z,len,{unit:'m',angle:round(ang),mods:mod(T,T.tp[i],t<0?-1:T.tp[t]),what:`${word} ends in a point of ${ang.toFixed(0)} degrees, sides ${len.toFixed(1)} m`})
   }
  }
 }
}
// Closed borders between 1 and 0 cells, corners in cell units.
function outlines(mask){
 const next=new Map(),out=[],key=(x,z)=>z*(W+1)+x,add=(a,b)=>{const l=next.get(a);if(l)l.push(b);else next.set(a,[b])}
 const at=(x,z)=>x<0||z<0||x>=W||z>=W?0:mask[z*W+x]
 for(let z=0;z<W;z++)for(let x=0;x<W;x++)if(mask[z*W+x]){
  if(!at(x,z-1))add(key(x,z),key(x+1,z));if(!at(x+1,z))add(key(x+1,z),key(x+1,z+1));if(!at(x,z+1))add(key(x+1,z+1),key(x,z+1));if(!at(x-1,z))add(key(x,z+1),key(x,z))
 }
 for(const [s,l] of next)while(l.length){
  const c=[];let a=s
  for(;;){const n=next.get(a);if(!n?.length)break;c.push([a%(W+1),floor(a/(W+1))]);a=n.pop();if(a===s)break}
  if(c.length>12)out.push(c)
 }
 return out
}
function simplify(c,tol){
 // Start at the point farthest from the first one, so that a ring keeps two fixed ends.
 let far=0,d=0;c.forEach((p,i)=>{const e=hypot(p[0]-c[0][0],p[1]-c[0][1]);if(e>d){d=e;far=i}})
 const keep=new Uint8Array(c.length);keep[0]=keep[far]=1
 const go=(a,b)=>{const todo=[[a,b]];while(todo.length){const [s,e]=todo.pop(),p=c[s],q=c[e%c.length],dx=q[0]-p[0],dz=q[1]-p[1],l=hypot(dx,dz)||1;let best=0,k=-1;for(let i=s+1;i<e;i++){const v=abs((c[i][0]-p[0])*dz-(c[i][1]-p[1])*dx)/l;if(v>best){best=v;k=i}}if(best>tol){keep[k]=1;todo.push([s,k],[k,e])}}}
 go(0,far);go(far,c.length)
 return c.filter((_,i)=>keep[i])
}

// ---- holes in the ground, walls and collision ------------------------------------------------------------------------------------------
function holes(T){
 const {LN,tmp,solid,mark}=T
 for(let i=0;i<WW;i++)tmp[i]=!LN[i]&&mark[i]<0&&solid[i]<0?1:0
 T.regions(tmp,cells=>{
  if(cells.length<3)return
  let edge=false;for(const i of cells){const x=i%W;if(!x||x===W-1||i<W||i>=WW-W)edge=true}
  if(edge&&cells.length>WW/2)return
  const i=cells[cells.length>>1],[x,z]=T.at(i),by=new Map();for(const k of cells)for(const q of [k+1,k-1,k+W,k-W])if(LN[q]){const o=T.owner(T.tp[q]);by.set(o,(by.get(o)||0)+1)}
  T.say('HOLE',x,z,cells.length*A,{unit:'m2',mods:[...by].sort((a,b)=>b[1]-a[1]).slice(0,2).map(v=>v[0]),what:`${(cells.length*A).toFixed(1)} m2 without any ground`})
 })
}
// Collision footprints whose outline nobody built, and long walls without collision.
function unwalled(T){
 const {S,solid,obs,thing,tcls,tmp}=T
 for(const s of S.solidGrid.near([T.cx,T.cz,T.cx+TILE,T.cz+TILE])){
  const h=S.solids[s];if(h.open)continue
  const x=(h.box[0]+h.box[2])/2,z=(h.box[1]+h.box[3])/2;if(!T.core(x,z)||h.box[2]-h.box[0]>40||h.box[3]-h.box[1]>40)continue
  let n=0,wall=0
  for(let i=0,j=h.p.length-1;i<h.p.length;j=i++){const [ax,az]=h.p[j],[bx,bz]=h.p[i],l=hypot(bx-ax,bz-az);for(let d=.25;d<l;d+=.5){const k=T.cell(ax+(bx-ax)*d/l,az+(bz-az)*d/l);if(k<0)continue;n++;if(near(T,k,3,q=>T.vox[q]>7||T.stairs[q]))wall++}}
  if(h.area>=45&&n&&wall/n>=.2){
   let hard=0,all=0;for(let i=0,j=h.p.length-1;i<h.p.length;j=i++){const [ax,az]=h.p[j],[bx,bz]=h.p[i],l=hypot(bx-ax,bz-az);if(l<.3)continue;const ux=(bz-az)/l,uz=-(bx-ax)/l;for(let d=.25;d<l;d+=.5)for(const e of [.6,1.2,-.6,-1.2]){const k=T.cell(ax+(bx-ax)*d/l+ux*e,az+(bz-az)*d/l+uz*e);if(k<0||solid[k]>=0)continue;all++;if(HARD[T.tc[k]])hard++}}
   if(all>8&&hard<3){T.say('NO_ACCESS',x,z,h.area,{unit:'m2',id:h.id,what:`building of ${h.area.toFixed(0)} m2 with grass all around, no path reaches it`})}
  }
  if(n>6&&wall/n<.2)T.say('SOLID_ONLY',x,z,n*.5,{unit:'m',id:h.id,what:`collision of ${(n*.5).toFixed(0)} m outline without a visible wall (${round(wall/n*100)} % built)`})
 }
 for(let i=0;i<WW;i++)tmp[i]=obs[i]>=0&&(T.vox[i]&0x3ff8)>>>3===0x7ff&&!near1(T,i)?1:0
 T.regions(tmp,cells=>{
  let x0=W,x1=0,z0=W,z1=0;for(const i of cells){const x=i%W,z=floor(i/W);x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)}
  const l=hypot(x1-x0,z1-z0)*CELL;if(l<2.5)return
  const i=cells[cells.length>>1],[x,z]=T.at(i);T.say('WALL_OPEN',x,z,l,{unit:'m',mods:[rowOwner(T,obs[i])],what:`"${label(T,obs[i])}" ${l.toFixed(1)} m long can be walked through`})
 })
}
const near1=(T,i)=>near(T,i,2,k=>T.solid[k]>=0||T.S.stops(T,k))

// ---- stairs ------------------------------------------------------------------------------------------------------------------------------
function stairs(T,things){
 const {S,solid,obs,ty}=T
 for(const t of things){
  if(t.c!==C.STAIRS||!T.core(t.x,t.z)||t.top-t.y<.8)continue
  // An outside stair of the kit climbs along its long side. At one of its ends there has to be a door.
  const d=T.doors.length?min(...T.doors.map(d=>hypot(d.x-t.x,d.z-t.z))):99,i=T.cell(t.x,t.z)
  if(T.house(solid[i])&&T.keep[i]>1)T.say('STAIRS_WALL',t.x,t.z,T.keep[i],{unit:'m',mods:[t.owner],thing:t.name,id:S.solids[solid[i]].id,what:`${t.name} runs ${T.keep[i].toFixed(1)} m inside a building`})
 }
}

// ---- one value per metre for the checks over the whole town --------------------------------------------------------------------------------------
export const COARSE=TILE
function coarse(T,things){
 const {tc,tp,solid,obs,thing,lane,S}=T,out=new Uint8Array(COARSE*COARSE),busy=new Uint8Array(COARSE*COARSE),k=round(1/CELL)
 for(let z=0;z<COARSE;z++)for(let x=0;x<COARSE;x++){
  let g=0,h=0,s=0,b=0,w=0,r=0
  for(let v=0;v<k;v++)for(let u=0;u<k;u++){const i=(PAD+z*k+v)*W+PAD+x*k+u;if(solid[i]>=0)s++;else if(GREEN[tc[i]])g++;else if(tc[i]){h++;if(tc[i]===C.ASPH)r++;if(tp[i]>=0&&S.foot[tp[i]])w++}if(obs[i]>=0||thing[i]>=0)b++}
  // 1 land, 2 paved, 3 asphalt, 4 building
  out[z*COARSE+x]=s>k*k/2?4:g>=h?g?1:0:r>w?3:2;if(b)busy[z*COARSE+x]=1
 }
 for(const t of S.treeGrid.near([T.cx,T.cz,T.cx+TILE,T.cz+TILE])){const x=floor(S.trees[t][0]-T.cx),z=floor(S.trees[t][2]-T.cz);if(x>=0&&z>=0&&x<COARSE&&z<COARSE)busy[z*COARSE+x]=2}
 return {out,busy}
}
