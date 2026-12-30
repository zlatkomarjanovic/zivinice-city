// The inside of a house that a crash has opened: floors, inner walls with paint, wallpaper
// or tiles, and furniture. Made when it is needed, always the same for the same house.
// Everything goes into a mesher of engine/tile-cut.js with the names of material rows, so
// the streamed town draws it with its own scans. Pure, Node can run it.
//   frame(c)             axes at a facade: a along the wall, y up, d into the house
//   box soft tube        solids in such a frame
//   room(m,F,r,random)   one room {a0,a1,y0,y1,d0,d1,front(a),use,left,right}
import {ONE,tone,sub,box,soft,tube,pick,axes,seeded as seedOf} from './room-base.js'
import {mesher} from './engine/tile-cut.js'
import {pieces,lists,plans,looks,deeps} from './room-sets.js'
import {trade} from './room-shops.js'
export {seeded,frame,sub,box,soft,tube,text} from './room-base.js'
const WOODS=['wood_oak','wood_oak_dark','wood_walnut','wood_mahogany','wood_painted_white']
const CLOTH=[['fabric_grey',ONE],['fabric_blue',ONE],['fabric_linen',ONE],['fabric_linen',[134,84,70]],['fabric_grey',[112,128,98]],['fabric_linen',[96,74,60]]]
// Every piece stands with its back at d=0, reaches towards -d and is centred on a=0.
export const furniture={
 sofa(m,F,r){
  const [c,t]=pick(CLOTH,r),w=1.02
  soft(m,F,-w,w,.1,.42,-.9,-.02,.05,c,t);soft(m,F,-w,w,.3,.86,-.24,-.02,.08,c,t)
  for(const s of [-1,1]){soft(m,F,s*w-.1,s*w+.1,.1,.62,-.92,-.02,.07,c,t);soft(m,F,s*.47-.44,s*.47+.44,.38,.55,-.88,-.22,.06,c,t);soft(m,F,s*.47-.42,s*.47+.42,.5,.9,-.36,-.2,.08,c,t)}
  soft(m,F,.48,.86,.55,.88,-.48,-.33,.07,'fabric_linen',[134,100,60])
 },
 armchair(m,F,r){const [c,t]=pick(CLOTH,r);soft(m,F,-.36,.36,.14,.44,-.8,-.04,.06,c,t);soft(m,F,-.42,.42,.36,.92,-.22,-.02,.08,c,t);for(const s of [-1,1])soft(m,F,s*.4-.08,s*.4+.08,.12,.62,-.8,-.03,.06,c,t)},
 table(m,F,r,w=.55,h=.42,l=.3){const c=pick(WOODS,r);soft(m,F,-w,w,h-.04,h,-2*l,0,.012,c);for(const a of [-1,1])for(const d of [-2*l+.06,-.06])tube(m,F,a*(w-.07),0,h-.04,d,.024,c)},
 chair(m,F,r){const c=WOODS[0];soft(m,F,-.21,.21,.43,.47,-.42,0,.015,c);for(const a of [-1,1]){tube(m,F,a*.18,0,.43,-.38,.018,c);tube(m,F,a*.18,0,.94,-.03,.018,c)}for(const y of [.62,.76,.88])soft(m,F,-.18,.18,y,y+.06,-.045,-.02,.01,c)},
 dining(m,F,r){furniture.table(m,sub(F,0,0,-.55),r,.72,.76,.42);for(const a of [-.36,.36]){furniture.chair(m,sub(F,a,0,-.05),r);furniture.chair(m,sub(F,a,0,-1.88,2),r)}},
 television(m,F,r){
  const c=pick(WOODS,r);soft(m,F,-.85,.85,.08,.46,-.42,-.02,.012,c);for(const a of [-.28,.28])box(m,F,a-.004,a+.004,.1,.44,-.425,-.42,'plain_dark')
  soft(m,F,-.56,.56,.56,1.2,-.27,-.22,.012,'plastic_black');box(m,F,-.54,.54,.58,1.18,-.273,-.27,'metal_aluminium_dark',tone(.25));soft(m,F,-.2,.2,.46,.56,-.32,-.16,.01,'plastic_black')
 },
 bed(m,F,r){
  const c=pick(WOODS,r),[k,t]=pick(CLOTH,r);soft(m,F,-.86,.86,.14,.34,-2.06,-.02,.02,c);soft(m,F,-.88,.88,.1,1.02,-.08,0,.02,c)
  soft(m,F,-.8,.8,.3,.52,-2.02,-.08,.06,'fabric_linen',[134,134,130]);soft(m,F,-.83,.83,.36,.57,-2.05,-.72,.06,k,t);soft(m,F,-.82,.82,.5,.6,-.86,-.66,.04,'fabric_linen')
  for(const a of [-.4,.4])soft(m,F,a-.33,a+.33,.5,.66,-.6,-.12,.07,'fabric_linen',[138,138,136])
 },
 cot(m,F,r){const [k,t]=pick(CLOTH,r);soft(m,F,-.48,.48,.12,.34,-2.0,-.02,.02,'wood_oak');soft(m,F,-.46,.46,.3,.5,-1.98,-.05,.06,'fabric_linen');soft(m,F,-.47,.47,.34,.54,-1.99,-.62,.05,k,t);soft(m,F,-.3,.3,.48,.62,-.5,-.1,.06,'fabric_linen')},
 night(m,F,r){const c=WOODS[1];soft(m,F,-.22,.22,.06,.5,-.38,-.02,.012,c);box(m,F,-.19,.19,.29,.295,-.384,-.38,'plain_dark');tube(m,F,0,.5,.7,-.2,.02,'metal_brass');tube(m,F,0,.68,.9,-.2,.13,'fabric_linen',[134,124,100],180,.09)},
 wardrobe(m,F,r){
  const c=pick(WOODS,r),n=2+(r()*2|0),w=n*.46;soft(m,F,-w,w,.05,2.12,-.6,-.02,.012,c);box(m,F,-w+.02,w-.02,0,.05,-.56,-.04,'plain_dark')
  for(let k=0;k<n*2;k++){const a=-w+k*.46;soft(m,F,a+.008,a+.452,.08,2.08,-.622,-.6,.006,c,tone(.96));tube(m,F,a+(k%2?.06:.4),1,1.16,-.64,.008,'metal_aluminium')}
 },
 shelf(m,F,r){
  const c=pick(WOODS,r);for(const a of [-.5,.5])box(m,F,a-.012,a+.012,0,1.9,-.3,-.01,c);box(m,F,-.5,.5,0,1.9,-.02,-.01,c)
  for(let y=.04;y<1.95;y+=.36){box(m,F,-.49,.49,y,y+.022,-.3,-.02,c);if(y>1.7)break
   for(let a=-.46;a<.4;){const w=.02+r()*.035,h=.18+r()*.1;if(r()<.86)box(m,F,a,a+w,y+.022,y+.022+h,-.24-r()*.03,-.04,'plastic_grey',[60+r()*70|0,50+r()*70|0,46+r()*70|0],110,'UB');a+=w+(r()<.1?.12:.002)}}
 },
 desk(m,F,r){furniture.table(m,F,r,.6,.74,.3);soft(m,F,.2,.56,.1,.7,-.56,-.06,.01,'wood_oak');soft(m,F,-.32,.16,.84,1.14,-.2,-.17,.01,'plastic_black');soft(m,F,-.12,-.04,.74,.86,-.2,-.16,.005,'plastic_black');furniture.chair(m,sub(F,0,0,-.95,2),r)},
 kitchen(m,F,r){
  const c=pick(['wood_painted_white','wood_oak','paint_metal_cream','wood_painted_blue'],r),w=1.2
  soft(m,F,-w,w,.1,.86,-.58,-.02,.008,c);box(m,F,-w,w,0,.1,-.52,-.02,'plain_dark');soft(m,F,-w-.02,w+.02,.86,.9,-.62,0,.01,'stone_granite_dark')
  for(let k=0;k<4;k++){const a=-w+k*.6;soft(m,F,a+.006,a+.594,.12,.84,-.6,-.58,.006,c,tone(.95));tube(m,sub(F,a+.3,.76,-.62,0),0,-.008,.008,0,.05,'metal_aluminium')}
  soft(m,F,-.45,.05,.895,.91,-.52,-.12,.004,'metal_stainless');box(m,F,-.4,0,.905,.912,-.48,-.16,'metal_stainless',tone(.6));tube(m,F,-.2,.9,1.16,-.09,.013,'metal_chrome')
  box(m,F,.6,1.18,.9,.908,-.56,-.06,'plastic_black');for(const a of [.74,1.04])for(const d of [-.42,-.18])tube(m,F,a,.908,.914,d,.08,'metal_iron')
  for(let k=0;k<4;k++){const a=-w+k*.6;soft(m,F,a+.004,a+.596,1.46,2.12,-.34,-.02,.008,c)}
  box(m,F,-w,w,.9,1.46,-.012,-.004,'tile_white',pick([ONE,[134,126,100],[100,126,128]],r))
  soft(m,F,w+.06,w+.66,.03,1.76,-.62,-.03,.025,'paint_metal_white');box(m,F,w+.06,w+.66,1.18,1.187,-.626,-.6,'plain_dark');tube(m,F,w+.13,1.26,1.56,-.645,.01,'metal_chrome')
 },
 bath(m,F,r){
  soft(m,F,-.85,.85,.02,.56,-.74,-.02,.05,'tile_porcelain');box(m,F,-.77,.77,.561,.563,-.66,-.1,'tile_porcelain',tone(.55));tube(m,F,-.7,.56,.78,-.08,.014,'metal_chrome')
  soft(m,F,1.05,1.55,.76,.9,-.44,-.02,.05,'tile_porcelain');tube(m,F,1.3,0,.76,-.2,.09,'tile_porcelain');box(m,F,1.02,1.58,1.2,1.85,-.02,-.008,'mirror')
  soft(m,F,1.86,2.22,.02,.4,-.62,-.18,.09,'tile_porcelain');soft(m,F,1.84,2.24,.36,.8,-.18,-.02,.03,'tile_porcelain')
 },
 gondola(m,F,r){
  box(m,F,-1,1,0,1.8,-.03,-.01,'paint_metal_white');box(m,F,-1,1,0,.12,-.46,-.03,'paint_metal_grey')
  for(let y=.12;y<1.7;y+=.36){
   box(m,F,-1,1,y,y+.025,-.45,-.03,'paint_metal_white');box(m,F,-1,1,y-.01,y+.03,-.462,-.45,'plastic_red')
   for(let a=-.97;a<.9;){const w=.07+r()*.12,h=.12+r()*.17,t=[50+r()*86|0,46+r()*80|0,40+r()*80|0],k=1+(r()*4|0);for(let q=0;q<k&&a+w<.98;q++,a+=w+.008)if(r()<.93)r()<.3?tube(m,F,a+w/2,y+.025,y+.025+h,-.36,Math.min(.045,w/2),'plastic_white',t,120,undefined,9):box(m,F,a,a+w,y+.025,y+.025+h,-.42,-.16,'plastic_white',t,120,'UB')}
  }
 },
 counter(m,F,r){soft(m,F,-.9,.9,0,1.02,-.7,-.08,.015,pick(WOODS,r));soft(m,F,-.95,.95,1.02,1.06,-.76,-.02,.01,'stone_granite_grey');soft(m,F,.2,.55,1.06,1.34,-.5,-.2,.02,'plastic_black');soft(m,F,-.6,-.25,1.06,1.16,-.5,-.25,.01,'plastic_grey')},
 crates(m,F,r){for(let k=0;k<5;k++){const a=(k%3-1)*.44,y=k>2?.32:0;soft(m,F,a-.2,a+.2,y,y+.31,-.36-r()*.05,-.04,.012,'wood_pine_pale',[118,100,76])}},
 picture(m,F,r){const w=.25+r()*.25,h=.2+r()*.2,t=[50+r()*80|0,60+r()*70|0,50+r()*80|0];soft(m,F,-w,w,1.62-h,1.62+h,-.035,0,.008,pick(WOODS,r));box(m,F,-w+.04,w-.04,1.66-h,1.58+h,-.038,-.035,'fabric_linen');box(m,F,-w+.09,w-.09,1.71-h,1.6,-.04,-.038,'awning_white',t);box(m,F,-w+.09,w-.09,1.6,1.53+h,-.04,-.038,'render_sky')}
}
Object.assign(furniture,pieces(),trade())
const LIST={...lists,
 living:[['sofa',2.3],['shelf',1.1],['armchair',1],['television',1.8]],kitchen:[['kitchen',3.1],['dining',1.7]],bedroom:[['bed',2],['night',.55],['wardrobe',2]],
 child:[['cot',1.1],['desk',1.4],['shelf',1.1]],bath:[['bath',4.2]],hall:[['wardrobe',2],['shelf',1.1]],shop:[['gondola',2.1],['gondola',2.1],['counter',2]],store:[['crates',1.4],['shelf',1.1],['crates',1.4]],office:[['desk',1.4],['shelf',1.1],['desk',1.4]]
}
// What the building about to break is. impacts.js asks its option shops() right before ruin(),
// app.js answers there and names the kind here, so the general plans give way to the right one.
// later: a list, then room() notes its furniture there and room-live.js sets it up in the next frames.
export const broken={kind:null,later:null}
const plain={house:[['kitchen','living','hall'],['bedroom','bath','child']],shop:[['shop','store'],['living','kitchen','bedroom']],block:[['hall','living','kitchen'],['living','kitchen','bedroom','bath','child']],office:[['office','hall'],['office','office','store']]}
export const uses={...plans}
for(const [name,plan] of Object.entries(plain))Object.defineProperty(uses,name,{enumerable:true,get(){
 const k=broken.kind
 return !k||!plans[k]||name==='block'&&k==='home'||name==='shop'&&/^(home|block|shop)$/.test(k)?plan:plans[k]
}})
const PAINT=[['render_white',ONE],['render_vanilla',ONE],['render_mint',ONE],['render_sky',ONE],['render_peach',ONE],['render_lilac',ONE],['render_pistachio',ONE],['render_rose',ONE]]
// How a room looks: floor, walls, and where the wallpaper has stripes.
export function finish(use,r){
 if(looks[use])return {tint:ONE,...looks[use](r)}
 if(use==='bath')return {floor:'tile_grey',wall:'tile_white',tint:pick([ONE,[96,124,134],[128,110,104],[104,128,112]],r),upto:2.05,over:'render_white'}
 if(use==='kitchen')return {floor:'tile_beige',wall:pick(PAINT,r)[0],tint:ONE}
 if(use==='shop'||use==='store')return {floor:'terrazzo',wall:'render_white',tint:ONE}
 const paper=use!=='hall'&&r()<.6,[wall,tint]=pick(PAINT,r)
 return {floor:pick(['parquet','parquet_herringbone','wood_planks'],r),wall,tint,stripe:paper?pick([[112,120,104],[134,112,98],[104,112,126],[128,104,104],[130,120,90]],r):null}
}
// A finished face on a wall, from t0 to t1 along direction 'a' or 'd'.
function paper(m,F,axis,t0,t1,y0,y1,at,side,f,open){
 const quad=(u0,u1,v0,v1,mid,tint,lift)=>{
  if(u1-u0<.01||v1-v0<.01)return
  const s=at+side*(.012+lift)
  if(axis==='a')side<0?m.quad(F.P(u1,v0,s),F.P(u0,v0,s),F.P(u0,v1,s),F.P(u1,v1,s),mid,tint,open):m.quad(F.P(u0,v0,s),F.P(u1,v0,s),F.P(u1,v1,s),F.P(u0,v1,s),mid,tint,open)
  else side<0?m.quad(F.P(s,v0,u0),F.P(s,v0,u1),F.P(s,v1,u1),F.P(s,v1,u0),mid,tint,open):m.quad(F.P(s,v0,u1),F.P(s,v0,u0),F.P(s,v1,u0),F.P(s,v1,u1),mid,tint,open)
 }
 const top=f.upto?Math.min(y1,y0+f.upto):y1
 quad(t0,t1,y0,top,f.wall,f.tint,0);if(top<y1)quad(t0,t1,top,y1,f.over,ONE,0)
 if(f.stripe)for(let u=t0+.1;u<t1-.05;u+=.26)quad(u,Math.min(t1,u+.11),y0+.1,y1-.09,f.wall,f.stripe,.003)
 if(!f.bare)quad(t0,t1,y0,y0+.09,'wood_oak_dark',ONE,.008)
}
export {paper}
// ---- pieces made ahead ----
// Each piece exists in three versions around its own foot. Setting one up only turns and moves it.
//   prepareRooms(kind)  asks for the pieces of the rooms of a kind (room-kinds.js), or of any house
//   prepareStep()       makes one of them, once in a frame. true while something is left
const stock=new Map(),asked=[],known=new Set(),HOME=axes([0,0,0],[1,0,0],[0,0,1]),VERSIONS=3
function piece(name,v){const key=name+v;let q=stock.get(key);if(!q){q=mesher();furniture[name](q,HOME,seedOf(key));stock.set(key,q)}return q}
function place(m,name,F,random){const v=Math.floor(random()*VERSIONS);if(broken.later)broken.later.push([name,v,F]);else setUp(m,name,v,F)}
export function setUp(m,name,v,F){
 for(const t of piece(name,v).tri)m.tri.push({p:t.p.map(q=>F.P(...q)),n:Array.isArray(t.n[0])?t.n.map(q=>F.N(...q)):F.N(...t.n),mid:t.mid,tint:t.tint,open:t.open,uv:t.uv})
}
export function prepareRooms(kind){
 if(known.has(kind))return;known.add(kind)
 const plan=plans[kind]||[...plain.house,...plain.block]
 for(const use of new Set(plan.flat()))for(const [name] of LIST[use]||LIST.living)for(let v=0;v<VERSIONS;v++)asked.push([name,v])
 for(let v=0;v<VERSIONS;v++)asked.push(['picture',v])
}
export function prepareStep(){while(asked.length){const [n,v]=asked.shift();if(stock.has(n+v))continue;piece(n,v);break}return asked.length>0}
// Fills a room. r.front(a) tells where the floor begins at this place along the facade.
export function room(m,F,r,random){
 const {a0,a1,y0,y1,d1,use}=r,f=r.finish,mid=(a0+a1)/2,from=a=>r.front(a),open=d=>Math.max(60,190-d*22|0),reach=(a,w)=>Math.max(from(a-w/2),from(a),from(a+w/2))
 // back wall, then the two sides as far as they still stand
 paper(m,F,'a',a0,a1,y0,y1,d1,-1,f,open(d1))
 for(const [at,side,jag] of [[a0,1,r.leftFrom],[a1,-1,r.rightFrom]])if(jag)for(const [v0,v1,d] of jag)paper(m,F,'d',d,d1,Math.max(y0,v0),Math.min(y1,v1),at,side,v0-y0<.05&&y1-v1<.05?f:{...f,stripe:null,upto:0,bare:v0-y0>.05},open((d+d1)/2))
 // a door in the back wall
 const width=a1-a0,door=width>2.6&&use!=='bath'?(random()<.5?a0+.62:a1-.62):null
 if(door!==null&&d1-reach(door,.9)>.2){box(m,F,door-.46,door+.46,y0,y0+2.08,d1-.04,d1-.015,'wood_painted_white');soft(m,F,door-.4,door+.4,y0+.01,y0+2.02,d1-.06,d1-.04,.008,'wood_oak',ONE,90);tube(m,F,door+.3,y0+1,y0+1.02,d1-.09,.05,'metal_brass')}
 const L=door===null?a0:door<mid?door+.5:a0,R=door===null?a1:door>mid?door-.5:a1
 let at=L+.12;const list=LIST[use]||LIST.living,placed=[]
 const deep={...deeps,bed:2.1,cot:2.05,dining:2.4,kitchen:.7,bath:.8,sofa:.95,wardrobe:.65,desk:1.4,counter:.8}
 for(const [name,w] of list){
  const need=(deep[name]||.5)+.15,a=at+w/2
  if(at+w<=R-.05&&d1-reach(a,w)>need){place(m,name,sub(F,name==='kitchen'?a-.33:name==='bath'?at+.9:a,y0,d1-.02),random);placed.push([at,at+w]);at+=w+.12;continue}
  // along a side wall when the back wall is full
  const depth=d1-1.2-w/2
  if(r.rightFrom&&!r.usedRight&&depth-w/2>reach(a1-need/2,need)+.1&&a1-a0>need+1.2){place(m,name,sub(F,a1-.03,y0,depth,-1),random);r.usedRight=true}
  else if(r.leftFrom&&!r.usedLeft&&depth-w/2>reach(a0+need/2,need)+.1&&a1-a0>need+1.2){place(m,name,sub(F,a0+.03,y0,depth,1),random);r.usedLeft=true}
 }
 // carpet, pictures, lamp
 const soften=reach(mid,1.6)+.35
 const plainRoom=!!looks[use]
 if(!plainRoom&&!['bath','kitchen','shop','store','hall'].includes(use)&&d1-soften>1.5){const d=Math.min(d1-.7,soften+2.1),t=pick([[120,52,44],[60,74,104],[128,110,80],[70,92,72]],random);box(m,F,mid-1,mid+1,y0,y0+.012,soften,d,'fabric_linen',t);box(m,F,mid-.86,mid+.86,y0+.012,y0+.015,soften+.14,d-.14,'fabric_linen',t.map(v=>Math.min(200,v*1.35|0)))}
 if(!plainRoom&&!['shop','store','bath','kitchen'].includes(use)&&y1-y0>2.3)for(let k=0,a=a0+.7;a<a1-.6&&k<3;a+=1.5,k++)if(door===null||Math.abs(a-door)>.9)if(random()<.55)place(m,'picture',sub(F,a,y0,d1-.016),random)
 const l=reach(mid,.5)+.4;if(plainRoom&&l<d1-.4){const d=(l+d1)/2,w=Math.min(.6,(a1-a0)/2-.2);box(m,F,mid-w,mid+w,y1-.09,y1-.02,d-.09,d+.09,{side:'paint_metal_white',under:'light_cool'},ONE,200)}
 else if(l<d1-.4){const d=(l+d1)/2;tube(m,F,mid,y1-.5,y1,d,.006,'plastic_black',ONE,120,.006,6);tube(m,F,mid,y1-.68,y1-.48,d,use==='shop'?.06:.2,'fabric_linen',[136,128,108],160,.07)}
}
