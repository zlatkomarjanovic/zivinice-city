// Gradska uprava, Alije Izetbegovića. OSM ways 198669886 and 198669873.
// Walk01 05:58 to 06:30 and survey-1 stops 5 to 8 for the glazed wings,
// Architecture/grad3 for the portal, grad7 for the hip and valley.
// Rear windows, HVAC positions and dimensions above the plan are estimates.
import {Batch} from './street-building-geo.js'
import {flag} from './flags.js'
import {flowerBeds} from './flower-beds.js'
import {hedgeBed} from './nature-hedge.js'
import {layCouncilPaving} from './council-paving.js'
import {councilPrints,streetFront} from './council-front.js'

// Preserve the original survey origin for removing legacy geometry.
const A=1.24,C=Math.cos(A),S=Math.sin(A),shift=7
const X=-2.18+shift*C,Z=-335.3+shift*S
const world=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
const white=0xe3e3dc,alu=0xb8bdbf,iron=0x4b4945,steel=0x878987
const clay=0xecc3ae,basecoat=0x94463c,stone=0x62656a,pier=0xb9bcb8
// The wing south of the tower begins with a bare panel wall. Its glazed gallery
// starts one bay later (seconds 383 to 392 of the walk film).
const GAP=9.2
// Street/details.json contains a separate instanced trim and sign layer
// for the retired city.py hall. It is built before landmarkSites runs.
export function legacyCouncilDetail(row){
 // ASA Banka on the wing of Monte: the street survey found no such place.
 if(row?.[6]==='ASA Banka')return true
 if(!row||row[row.length===8?6:3]!==A)return false
 const dx=row[0]+2.18,dz=row[1]+335.3,u=dx*C+dz*S,v=dz*C-dx*S
 return Math.abs(u)<29&&v>0&&v<3.5
}
export function council({T,scene,kit,D,ground,pbr,reduced,exportParts}){
 const base=ground(X,Z),root=new T.Group(),layers=new Map(),limits=[]
 root.name='Gradska uprava'
 root.position.set(X,base,Z)
 root.rotation.y=-A
 root.userData.street=true
 function layer(k){
  if(!layers.has(k))layers.set(k,new Batch(T,[0,0]))
  return layers.get(k)
 }
 // u follows the street southwards. +v faces the road.
 function box(x,y,z,w,h,d,col,id='metal'){
  const m=layer(id),a=x-w/2,b=x+w/2,r=z-d/2,f=z+d/2,t=y+h
  const p=[a,y,f],q=[b,y,f],l=[b,y,r],k=[a,y,r]
  const P=[a,t,f],Q=[b,t,f],L=[b,t,r],K=[a,t,r]
  m.quad(p,q,Q,P,col);m.quad(q,l,L,Q,col);m.quad(l,k,K,L,col);m.quad(k,p,P,K,col)
  m.quad(P,Q,L,K,col);m.quad(p,k,l,q,col)
 }
 function rod(a,b,r,col,id='fine'){
  const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const u=new T.Vector3(0,1,0)
  if(Math.abs(dir.y)>.98)u.set(1,0,0)
  const v=u.cross(dir).normalize(),w=dir.clone().cross(v)
  const p=(q,i)=>q.map((f,j)=>f+r*(v.getComponent(j)*Math.cos(i*Math.PI/4)+w.getComponent(j)*Math.sin(i*Math.PI/4)))
  for(let i=0;i<8;i++)layer(id).quad(p(a,i),p(a,i+1),p(b,i+1),p(b,i),col)
 }
 // One grid drives the opening edges, mullions and drip profiles.
 const pitch=3.43,bay=j=>17.805+(j-3)*pitch
 for(const sign of [-1,1]){
  for(let j=sign>0?1:0;j<7;j++){
   const x=sign*bay(j)
   box(x,3.44,1.49,3.405,.024,.109,0x585754,'fine')
   for(const h of [3.78,6.97]){
    box(x,h-.046,1.397,3.06,.032,.149,0x545454,'fine')
    box(x,h-.019,1.416,3.071,.026,.153,0xd1d0c9,'fine')
   }
  }
 }
 // Both wings continue into the tower. The return on the square is 13.76 m wide.
 for(const s of [-1,1]){
  const back=s<0?-12.94:-12.44
  // The street side of the ground floor is a separate wall with real openings
  // (council-front.js), so the mass behind it starts 95 cm further back.
  box(s*17.78,3.36,back/2,25.24,6.77,-back,clay,'wall')
  box(s*17.78,-.54,(back-.95)/2,25.24,3.9,-back-.95,clay,'wall')
  // A thin dark red line at the foot, not a plinth of a metre.
  box(s*17.78,-.56,(back-.95)/2,25.28,.98,-back-.91,basecoat,'wall')
  // Gallery floors run right to the outer skin while the offices sit behind it.
  const a=s>0?GAP:5.16,b=30.4,mid=s*(a+b)/2,long=b-a
  for(const [y,h] of [[3.49,.29],[6.64,.33],[9.83,.30]])
   box(mid,y,.673,long,h,1.35,pier,'panel')
  for(let j=s>0?1:0;j<=7;j++){
   const edge=j===(s>0?1:0)||j===7
   const x=j===0?5.61:j===7?30:bay(j)-pitch/2+(edge?.2:0)
   box(s*x,3.49,.687,edge?.8:.46,6.64,1.374,pier,'panel')
  }
  box(mid,3.38,.63,long+.1,.11,1.55,0xb29883,'wall')
  box(mid,3.365,1.42,long+.12,.155,.11,alu)
 }
 box(23.52,-.54,-18.58,13.76,10.67,12.28,clay,'wall')
 box(23.52,-.56,-18.59,13.80,1.31,12.30,basecoat,'wall')
 // A single setback at pedestrian height under the projecting glazed tower.
 const recess=1.56,door=1.98-recess
 // Recess the rear core by 2.7 m above the entrance for the glazed offices.
 box(0,-.55,-8.15,10.42,3.91,9.58,0xb8b3ab,'panel')
 box(0,3.36,-6.8,10.42,9.94,6.88,0xb8b3ab,'panel')
 const mirrorZ=z=>-12.94-(z-1.98)
 function rearBox(x,y,z,...args){box(x,y,mirrorZ(z),...args)}
 for(const [y,h] of [[3.36,.67],[6.65,.46],[9.73,.46],[12.81,.49]])
  box(0,y,-11.59,10.42,h,2.70,0xbac0c3,'panel')
 for(const [y,h] of [[-.55,1.468],[3.36,.67],[6.65,.46],[9.73,.46],[12.81,.49]]){
  const front=y<0?door:1.98
  box(0,y,(front-3.36)/2,10.42,h,front+3.36,0xbac0c3,'panel')
 }
 for(const s of [-1,1]){
  box(s*5.069,.92,-1.48,.282,2.44,3.8,0xb8bdc3,'panel')
  box(s*4.8625,3.36,-.69,.695,9.94,5.34,0xb9bec1,'panel')
  box(s*1.3175,3.36,-.69,.535,9.94,5.34,0xb9bec1,'panel')
 }
 // Office recesses, backing walls and desks sit behind the curtain wall.
 // The visible fit-out is inferred. No individual offices are surveyed.
 function office(x,y,z,w,h,seed,box){
  const deep=z>1.5?2.64:1.27,r=z-deep
  box(x,y,r,w,h,.059,seed%3?0x736e65:0x505b60,'panel')
  // Recessed return walls stop light leaking between the office bays.
  for(const sign of [-1,1])box(x+sign*(w/2-.026),y,r+deep*.49,.048,h,deep*.96,0x9e9a90,'panel')
  const station=x+(seed%3-1)*.29
  box(x,y+h-.047,z-deep*.46,w,.04,deep*.89,0x797974,'panel')
  box(x,y+h-.095,z-deep*.58,w*.55,.041,.345,0xd1d7cb,seed%4===0?'lit':'metal')
  if(seed%4===1){
   for(let i=-2;i<=2;i++)box(x+i*.367,y+.04,r+.128,.353,1.60,.149,0x938d81,'fine')
   for(let i=-2;i<=2;i++)box(x+i*.367+.121,y+.893,r+.22,.034,.16,.024,iron,'fine')
  }
  if(w<2.3)return
  if(seed%3!==1){
   const chair=x+(seed%2?.66:-.66)
   box(chair,y+.43,r+.34,.446,.078,.40,0x313b42,'fine')
   box(chair,y+.5,r+.15,.43,.452,.064,0x263036,'fine')
   box(chair,y+.044,r+.34,.054,.39,.054,iron,'fine')
   box(chair,y+.012,r+.34,.412,.034,.091,iron,'fine')
   box(chair,y+.012,r+.34,.09,.034,.405,iron,'fine')
  }
  if(deep>2)z-=.48
  box(station,y+.029,z-.89,1.41,.631,.465,0x756759,'metal')
  box(station,y+.66,z-.89,1.60,.059,.58,0x897762,'metal')
  box(station-.24,y+.719,z-.906,.049,.217,.073,iron,'fine')
  box(station-.24,y+.856,z-.922,.551,.335,.046,0x252b2f,'metal')
  box(station+.378,y+.719,z-.862,.184,.303,.313,0xb4a180,'fine')
  for(let i=0;i<3;i++)box(station+.321+i*.056,y+.727,z-.699,.042,.216,.016,0x425263,'fine')
 }

 // Flush glazing, projecting sash edges, blue curtain and alternating blinds.
 // splits: heights of the bars of each column as shares, for the uneven sashes
 // of the wings. Without it the glass is an even grid.
 function curtain(x,y,z,width,h,n,rows,seed,back=false,splits=null){
  const panelBox=back?rearBox:box
  const dx=width/n,dy=h/rows,m=layer('curtain')
  if(rows>1)office(x,y,z,width,h,Math.abs(Math.round(seed)),panelBox)
  panelBox(x,y-.016,z-.073,width+.113,.053,.29,alu)
  panelBox(x,y+.036,z-.071,width,.012,.184,0x393a3b,'fine')
  for(let i=0;i<n;i++){
   const a=x-width/2+i*dx+.014,b=a+dx-.028
   const key=Math.abs(Math.round(seed)*13+i*17)%31
   const cuts=splits?[0,...splits[i],1].map(t=>t*h):Array.from({length:rows+1},(_,j)=>j*dy)
   for(let j=0;j<cuts.length-1;j++){
    const bottom=y+cuts[j]+.014,top=y+cuts[j+1]-.014
    const start=z+.052,end=start
    const color=rows===1?0x274163:[0x406d96,0x345783,0x345c83,0x3a6081,0x435f82][key%5]
    const corners=[[a,bottom,start],[b,bottom,start],[b,top,end],[a,top,end]]
    if(back)for(const p of corners)p[2]=mirrorZ(p[2])
    m.quad(...(back?corners.reverse():corners),color)
    if(rows>1&&j===cuts.length-2&&key%5===0){
     const count=Math.min(key%13+6,Math.floor((top-bottom)/.076)-1)
     panelBox((a+b)/2,top-count*.076,end-.194,b-a,.076*count,.027,0xada89d)
     for(let k=0;k<count;k++)panelBox((a+b)/2,top-.064-k*.076,end-.17,b-a,.021,.025,0x756e66,'fine')
    }
   }
  }
  for(let i=0;i<=n;i++){
   panelBox(x-width/2+i*dx,y,z-.021,.081,h,.178,0x373635)
   panelBox(x-width/2+i*dx,y,z+.059,.055,h,.056,white)
  }
  if(splits){
   for(const e of [0,1])panelBox(x,y+e*h-.027,z+.079,width,.055,.043,white)
   for(const [i,list] of splits.entries())for(const [k,t] of list.entries()){
    const u=x-width/2+(i+.5)*dx;panelBox(u,y+t*h-.04,z+.079,dx-.05,.08,.043,white)
    // The opening sash has a second frame in front of the fixed one.
    if(splits[i].sash){const y0=y+t*h+.05,H=h*(1-t)-.1;for(const e of [-1,1])panelBox(u+e*(dx/2-.075),y0,z+.095,.07,H,.05,white);panelBox(u,y0,z+.095,dx-.1,.07,.05,white);panelBox(u,y0+H-.07,z+.095,dx-.1,.07,.05,white);panelBox(u-dx/2+.12,y0+H*.4,z+.13,.02,.16,.03,steel,'fine')}
   }
  }else for(let j=0;j<=rows;j++)panelBox(x,y+j*dy-.027,z+.079,width,.055,.043,white)
 }
 for(const s of [-1,1]){
  // First floor: outer panes undivided, the middle one with a sash over a low
  // fixed pane. Second floor: one bar at a third of the height in all three.
  const sash=Object.assign([.34],{sash:true}),lowRow=[[],sash,[]],highRow=[[.34],sash,[.34]]
  for(let row=0;row<2;row++)for(let i=s>0?1:0;i<7;i++){
   const x=s*bay(i)
   curtain(x,3.78+row*3.19,1.34,2.97,2.86,3,2,20+s*i+row*7,false,row?highRow:lowRow)
   if(row===0&&i<6)box(x+s*pitch/2,3.49,1.38,.012,6.64,.015,steel,'fine')
  }
  for(const y of [3.64,6.80,9.97])box(s*(s>0?19.8:17.805),y,1.36,s>0?21.2:25.19,.014,.028,steel,'fine')
 }
 for(const [x,w,n] of [[-3.05,2.93,3],[0,2.10,2],[3.05,2.93,3]]){
  for(let i=0;i<3;i++){
   curtain(x,4.03+i*3.08,1.98,w,2.62,n,3,i+6+x*20)
   curtain(x,4.03+i*3.08,1.98,w,2.62,n,3,i+32+x*20,true)
   rearBox(x,4.03+i*3.08,2.021,w,2.62,.12,0x365b78,'far')
  }
 }
 for(const sign of [-1,1]){
  for(const [x,w] of [[1.3175,.535],[4.8625,.695]]){
   box(sign*x,3.36,-11.59,w,9.94,2.7,0xb9bec1,'panel')
   rearBox(sign*x,3.36,2.023,w,9.94,.11,white)
   box(sign*x,3.36,2.023,w,9.94,.11,white)
   for(const y of [4.03,6.65,7.11,9.73,10.19,12.81])
    box(sign*x,y-.006,2.084,w,.012,.012,steel,'fine')
  }
 }
 // Openings around the plaster elevations. Each local frame follows its outward normal.
 function face(x,z,dx,dz){
  function b(u,y,v,w,h,d,c,id='metal'){
   box(x+u*dx-dz*v,y,z+u*dz+dx*v,dx?w:d,h,dx?d:w,c,id)
  }
  function window(u,y,w,variant,barred=false){
   if(dx===1){
    b(u,y-.04,.043,w+.13,1.54,.104,white)
    b(u,y,.105,w,1.44,.038,barred?0x72848a:0x49637a,'glass')
   }else{
    // Recessed insulated units with folded reveals and a separate glass skin.
    const pt=(a,h,v)=>[x+a*dx-dz*v,h,z+a*dz+dx*v]
    const pane=(a,h,width,height,v,c,id)=>layer(id).quad(pt(a,h,v),pt(a+width,h,v),pt(a+width,h+height,v),pt(a,h+height,v),c)
    const l=u-w/2,r=u+w/2
    pane(l,y,w,1.44,.016,[0x323e45,0x534942,0x434d53,0x2d3841][variant%4],'metal')
    const drop=[.14,.46,.06,.74,.27][variant%5]
    for(const side of [-1,1]){
     const a=side<0?l:r
     layer('metal').quad(pt(a,y,.018),pt(a,y,.165),pt(a,y+1.44,.165),pt(a,y+1.44,.018),0xa49e93)
     pane(a-.041,y-.04,.082,1.52,.165,white,'metal')
     pane(side<0?l:u,y+1.44-drop,w/2,drop,.048,0xc4bfb1,'fine')
    }
    layer("metal").quad(pt(l,y+1.44,.016),pt(r,y+1.44,.016),pt(r,y+1.44,.165),pt(l,y+1.44,.165),steel)
    pane(l-.041,y+1.44,w+.082,.075,.165,white,'metal')
    pane(l,y,w,1.44,.115,0x486583,'curtain')
    pane(l,y,w,.055,.165,alu,'metal')
    pane(l,y+1.44-drop,w,.024,.062,steel,'fine')
   }
   b(u,y,.145,.063,1.44,.047,white)
   b(u,y+1.09,.15,w,.06,.04,white)
   b(u,y-.09,.105,w+.205,.073,.238,0xb1ada4)
   if(barred){
    for(let i=-6;i<=6;i++){
     const a=u+i*w/14
     if(dz===0&&dx===1)b(a,y,.196,.018,1.41,.02,iron,'fine')
     else{
      const pt=(t,h)=>[x+t*dx-dz*.196,h,z+t*dz+dx*.196]
      layer('fine').quad(pt(a-.011,y),pt(a+.011,y),pt(a+.011,y+1.41),pt(a-.011,y+1.41),iron)
     }
    }
    for(let i=0;i<2;i++)b(u,y+.32+i*.73,.181,w,.024,.024,iron,'fine')
   }else if(dx===1&&variant%4===0){
    b(u,y+.67,.13,w,.414,.01,0xb4bbb8)
    for(let i=0;i<6;i++)b(u,y+.67+i*.068,.14,w,.018,.009,steel,'fine')
   }
   if(dx===1&&variant%7===1)b(u,y+.94,.132,w*.28,.045,.012,0xa79c88,'lit')
  }
  function ac(u,y){
   b(u,y,.202,.862,.542,.391,0xc7c5b8)
   b(u-.125,y+.051,.408,.505,.427,.016,iron,'fine')
   for(let i=0;i<10;i++)b(u-.125,y+.059+.043*i,.424,.495,.017,.014,alu,'fine')
   for(const f of [-.32,.32])b(u+f,y-.061,.213,.045,.062,.409,steel,'fine')
   b(u+.253,y+.358,.416,.149,.049,.029,0x476580,'fine')
  }
  return {b,window,ac}
 }
 const prints=councilPrints(T)
 streetFront({box,rod,layer,D,world,gap:GAP,iron,steel,clay,basecoat,ac:face(0,0,1,0).ac,prints})
 for(const s of [-1,1]){
  const side=face(30.40*s,0,0,-s)
  if(s<0)side.window(1.724*s,1.203,1.446,1,true)
  for(let j=0;j<3;j++)side.ac((4.6+.21*j)*s,2.29+j*.864)
  if(s===1)for(let j=0;j<6;j++)for(let r=0;r<3;r++)side.window(7.38+j*3.12,1.24+r*3.18,1.76,j+r)
  else if(s<0)for(let j=0;j<2;j++)for(let r=0;r<3;r++)side.window(-7.6-j*3.18,1.24+r*3.18,1.76,j+r)
 }
 // Return elevations use the clear spans between actual corners.
 for(const [q,len,count] of [[face(16.64,-12.44,-1,0),11.43,4],
  [face(30.4,-24.72,-1,0),13.76,4],[face(16.64,-24.72,0,1),12.28,4],
  [face(-5.21,-12.94,-1,0),25.19,8]]){
  const pitch=len/count
  for(let j=0;j<count;j++)for(let r=0;r<3;r++){
   const u=(j+.5)*pitch
   q.window(u,1.24+r*3.18,1.78,j+3*r,r===0)
  }
  q.ac(pitch,5.76)
  q.b(len/2,.28,.045,len,.61,.105,0x975f50,'wall')
  for(const y of [3.37,6.55,9.73])q.b(len/2,y,.061,len,.095,.142,0xd9beab)
  q.b(len/2,9.98,.18,len,.145,.22,0x656467)
  for(const u of [.26,len-.26]){
   q.b(u,.22,.173,.116,9.81,.118,0x797976)
   for(const y of [.58,3.4,6.58,9.57])q.b(u,y,.17,.156,.043,.166,steel,'fine')
  }
 }
 const rear=face(5.21,-12.94,-1,0)
 for(const u of [2.02,8.4])rear.window(u,1.24,1.77,0)
 rear.b(5.21,.18,.062,2.46,2.87,.16,iron)
 for(const u of [4.66,5.76]){
  rear.b(u,.24,.154,1.04,2.66,.075,alu)
  rear.b(u,.54,.202,.89,2.18,.043,0x445666,'glass')
  rear.b(u<5.21?5.06:5.36,1.06,.264,.041,.54,.067,white)
 }
 for(const u of [3.74,6.68]){
  rear.b(u,.24,.087,.19,2.84,.178,alu)
  rear.b(u,2.86,.72,.085,.31,1.38,iron)
  rear.b(u,2.13,.192,.18,.341,.117,steel)
  rear.b(u,2.17,.262,.137,.237,.052,0xffecc4,'lit')
 }
 rear.b(6.526,1.29,.15,.19,.338,.101,iron)
 rear.b(6.526,1.47,.211,.137,.102,.024,0x77aab6,'fine')
 for(let k=0;k<9;k++)rear.b(5.21,.252,.47+k*.074,2.14,.016,.062,0x393a39,'fine')
 rear.b(5.21,3.08,.78,3.53,.136,1.62,steel)
 rear.b(5.21,3.02,.77,2.46,.055,.064,0xfff3d0,'lit')
 rear.b(5.21,.02,.63,3.21,.22,1.28,stone,'steps')
 for(const u of [.22,10.2])rear.b(u,.25,.116,.22,12.96,.23,alu)
 // Portal recessed behind canopy and a five-tread granite plinth.
 // Leave the upper glass tower where it is. The doors and stair flight are
 // recessed together so pedestrian routes have one continuous clear band.
 curtain(0,.934,door,9.89,2.425,10,1,21)
 box(0,.918,-1.47,9.91,.015,3.75,0x867970)
 box(0,3.31,-1.47,9.91,.046,3.75,0x978e83)
 for(const x of [-3.75,-1.32,1.32,3.75]){
  box(x,3.25,-1.56,1.03,.057,.375,0xf0e6c8,'lit')
  box(x,1.06,-3.28,2.27,1.98,.07,0x454b50)
  box(x,1.22,-3.2,2.03,1.67,.062,0x696b66)
 }
 box(-2.62,.94,-1.934,3.85,1.002,.543,0x795f50)
 box(-2.62,1.923,-1.934,3.979,.074,.655,0xbcb5a5)
 for(const x of [-3.48,-1.59]){
  box(x,1.997,-1.976,.084,.239,.074,iron)
  box(x,2.116,-1.98,.531,.316,.057,0x21282d)
 }
 // Dark blue foils over the full height of the panes, yellow name near the floor.
 for(let j=0;j<10;j++){
  const x=(j-4.5)*.989
  prints.put(layer('print'),'foil',[x-.447,.985,door+.068],[x+.447,.985,door+.068],[x+.447,2.985,door+.068],[x-.447,2.985,door+.068])
  box(x,3.017,door+.073,.947,.061,.059,alu)
 }
 for(const x of [-5.02,-1.21,5.02])box(x,.906,door+.122,.253,2.566,.259,white)
 for(const x of [.917,1.059]){
  rod([x,1.59,door+.216],[x,2.11,door+.216],.024,alu)
  for(const y of [1.59,2.11])rod([x,y,door+.059],[x,y,door+.216],.021,alu)
 }
 for(const x of [-4.92,-1.21,4.92])box(x,.933,1.76,.277,2.482,.278,white)
 for(const x of [-4.12,-2.02,.12,2.26,4.26])box(x,3.319,1.36,.238,.044,.238,0xe8ddbb,'lit')
 box(1.957,3.447,2.418,6.092,.062,.946,0x577689,'glass')
 for(let j=0;j<=6;j++){
  const x=-1.06+j*1.004
  box(x,3.409,2.446,.063,.109,1.019,steel)
  rod([x,3.44,2.894],[x,3.90,2.048],.036,steel,'metal')
 }
 // Two flights of dark tiles with light nosings, a short steep ramp between them
 // and two tiled planters (seconds 392 to 405). Until 23 December 2026 a ramp of
 // 7.6 m lay in front of the north wing, u -12.8 to -5.175. The film shows none.
 const landing=door+1.3,tread=.303,step=i=>.929-.148*i,nose=0xd9d8d2,toe=.2
 const flights=[[-5.177,-2.42],[.62,3.72]],slope={u0:-.98,u1:.5,v0:1.02,v1:3.3}
 const ramp=v=>.929+(toe-.929)*Math.min(1,Math.max(0,(v-slope.v0)/(slope.v1-slope.v0)))
 box(0,-.27,door+.65-.35,10.35,1.199,1.3-.7,stone,'steps')
 for(const [a,b] of [[-5.175,slope.u0],[slope.u1,5.175]])box((a+b)/2,-.27,door+.95,b-a,1.199,.7,stone,'steps')
 // The planters stand against the landing.
 for(const [a,b] of [[-2.42,-.98],[3.72,5.177]])box((a+b)/2,-.27,landing+.22,b-a,1.13,.44,stone,'steps')
 for(const [a,b] of flights){
  const x=(a+b)/2,w=b-a
  for(let i=0;i<5;i++){
   const y=step(i),z=landing+(i+.5)*tread
   box(x,-.22,z,w,y+.22,tread,stone,'steps')
   box(x,y-.028,z-tread/2,w+.004,.03,.026,nose,'fine')
   for(let u=a+.6;u<b-.2;u+=.6)box(u,y-.001,z,.006,.002,tread,0x8a8b8b,'fine')
  }
  box(x,.929-.028,landing,w+.004,.03,.026,nose,'fine')
 }
 {
  const {u0,u1,v0,v1}=slope,m=layer('steps')
  m.quad([u0,.929,v0],[u1,.929,v0],[u1,toe,v1],[u0,toe,v1],stone,[0,1,0])
  for(const u of [u0,u1])m.poly([[u,.929,v0],[u,toe,v1],[u,-.25,v1],[u,-.25,v0]],stone,[u===u0?-1:1,0,0])
  m.quad([u0,-.25,v1],[u1,-.25,v1],[u1,toe,v1],[u0,toe,v1],stone,[0,0,1])
  for(let v=v0+.3;v<v1;v+=.3)box((u0+u1)/2,ramp(v)-.0005,v,u1-u0,.002,.006,0x8a8b8b,'fine')
  for(const u of [u0+.05,u1-.05]){
   for(const v of [v0+.05,(v0+v1)/2,v1-.12])rod([u,ramp(v),v],[u,ramp(v)+.93,v],.024,alu,'metal')
   for(const h of [.5,.93])rod([u,.929+h,v0+.05],[u,ramp(v1-.12)+h,v1-.12],.026,alu,'metal')
   rod([u,ramp(v1-.12)+.93,v1-.12],[u,ramp(v1)+.72,v1+.05],.026,alu,'metal')
  }
 }
 // Planters: cubes of the same tile with light joints, one green thuja and one
 // that has turned golden. Leaves are small tilted cards around a cone.
 const bedding=[]
 for(const [x,tones,size] of [[-1.78,[0x2f5a2a,0x3d6d2e,0x4d7f38,0x274c25],1],[4.42,[0xb98a3a,0xa9742c,0xc99c4c,0x8a7a34],.82]]){
  const z=2.72,w=1.06,y0=-.1,top=.86
  box(x,y0,z,w,top-y0,w,stone,'steps')
  for(const e of [-1,1]){box(x+e*(w/2+.001),y0,z+w/2+.001,.022,top-y0,.022,nose,'fine');box(x+e*(w/2),y0,z-w/2,.02,top-y0,.02,nose,'fine')}
  box(x,top-.012,z+w/2,w,.02,.02,nose,'fine');for(const e of [-1,1])box(x+e*w/2,top-.012,z,.02,.02,w,nose,'fine')
  box(x,top-.32,z+w/2+.0005,w,.008,.004,0x9a9b99,'fine');box(x,top,z,w-.16,.012,w-.16,0x453a2e,'fine')
  const H=.95*size,[wx,wz]=world(x,z)
  // The shoots of the clipped conifers of nature-hedge.js. Without the leaf pictures the cards below stand in.
  const thuja=hedgeBed({T,scene,kit,reduced},{conifers:[[wx,base+top,wz,H*1.1,.34*size,size===1?0xb4c2a4:0xffcf4a]],name:'Gradska uprava · tuja'})
  if(thuja)scene.add(thuja)
  const m=layer('print')
  if(!thuja){
  m.poly(Array.from({length:8},(_,i)=>[x+.24*Math.cos(i*.785),top,z+.24*Math.sin(i*.785)]),tones[3],[0,1,0])
  for(let i=0;i<8;i++){const p=t=>[x+.27*size*Math.cos(t*.785),top+.06,z+.27*size*Math.sin(t*.785)];m.poly([p(i),p(i+1),[x,top+H*.92,z]],tones[3],[Math.cos((i+.5)*.785),.3,Math.sin((i+.5)*.785)])}
  // Egg shaped as in the film (seconds 388 and 392), widest a third of the way up.
  for(let i=0;i<480;i++){
   const t=(i+.5)/480,a=i*2.39996+.5*Math.sin(i*1.7),R=(.41*size*Math.sin(Math.PI*(.12+.88*t)**.72)**.85+.015)*(.86+.2*((i*.618)%1)),y=top+.03+t*H+.03*Math.sin(i*5.1),c=Math.cos(a+.6*Math.sin(i*2.3)),q=Math.sin(a+.6*Math.sin(i*2.3)),g=.041*(1-.3*t)
   const px=x+R*Math.cos(a),pz=z+R*Math.sin(a)
   m.quad([px-q*g*.5,y,pz+c*g*.5],[px+q*g*.5,y,pz-c*g*.5],[px+q*g*.28-c*.03,y+g*1.7,pz-c*g*.28-q*.03],[px-q*g*.28-c*.03,y+g*1.7,pz+c*g*.28-q*.03],tones[(i*7+(i>>2))%4],[c,.35,q])
  }
  }
  D.circles.push([...world(x,z),.6])
  // Bedding plants round the foot of each thuja, two rows along the rim (kinds estimated).
  const kinds=size===1?['petunija','bijela']:['kadifica','pelargonija']
  for(let i=0;i<20;i++){const a=i*Math.PI/10,k=.40/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))*(i%2?.86:1);bedding.push([x+k*Math.cos(a),top+.01,z+k*Math.sin(a),kinds[i%2],.62+.14*((i*.618)%1),i*2.4])}
 }
 flowerBeds({T,scene},bedding,'Gradska uprava · cvijeće',root)
 // Cream concrete bins with a black lid on both sides of the portal.
 for(const [x,z] of [[-6.25,.62],[5.85,.62]]){
  const ring=(r,y)=>Array.from({length:14},(_,i)=>[x+r*Math.cos(i*Math.PI/7),y,z+r*Math.sin(i*Math.PI/7)]),m=layer('print')
  for(const [r0,y0,r1,y1,c] of [[.2,.1,.21,.84,0xcfc4ae],[.225,.84,.225,.95,0x26272a],[.225,.95,.17,1.0,0x26272a]]){const a=ring(r0,y0),b=ring(r1,y1);for(let i=0;i<14;i++){const j=(i+1)%14,t=(i+.5)*Math.PI/7;m.quad(a[i],a[j],b[j],b[i],c,[Math.cos(t),.1,Math.sin(t)])}}
  m.poly(ring(.17,1.0),0x1c1d1f,[0,1,0]);D.circles.push([...world(x,z),.24])
 }
 // The OSM north polygon extends to the upper glazed gallery. Ground level
 // is recessed underneath. Keep the upper floor out of walk collisions.
 const northBlock=D.blocks.find(([,id])=>id===198669886)
 if(northBlock)northBlock[0]=[[-5.21,.19],[-30.4,.19],[-30.4,-12.94],[-5.21,-12.94]].map(q=>world(...q))
 const southBlock=D.blocks.find(([,id])=>id===198669873)
 if(southBlock)southBlock[0]=[[5.21,.19],[30.4,.19],[30.4,-24.72],[16.64,-24.72],[16.64,-12.44],[5.21,-12.44]].map(q=>world(...q))
 const footprint=[[-5.21,door+.09],[5.21,door+.09],[5.21,-12.94],[-5.21,-12.94]].map(q=>world(...q))
 D.blocks.push([footprint,-9001187])
 for(const x of [-4.92,-1.21,4.92])D.circles.push([...world(x,1.76),.159])
 D.council={height(x,z){
  const u=(x-X)*C+(z-Z)*S,v=(z-Z)*C-(x-X)*S
  if(u>=slope.u0&&u<=slope.u1&&v>=door&&v<=slope.v1)return base+(v<slope.v0?.929:ramp(v))-ground(x,z)
  if(u>=-5.175&&u<=5.175&&v>=door&&v<landing)return base+.929-ground(x,z)
  if(flights.some(([a,b])=>u>=a&&u<=b)&&v>=door&&v<landing+5*tread)
   return base+step(Math.max(0,Math.min(4,Math.floor((v-landing)/tread))))-ground(x,z)
  if(Math.abs(u-25.228)<.98&&v>0&&v<1.25)return base+(v<.882?.753:.6)-ground(x,z)
  return null
 }}
 // Banners on the south side in the walk, folded fabric rather than flat boards.
 for(let i=0;i<3;i++){
  const x=5.926+i*1.5,z=1.99
  D.circles.push([...world(x,z),.094])
  rod([x,-.37,z],[x,8.83,z],.047,alu,'metal')
  box(x,.14,z,.191,.472,.191,steel)
  rod([x,8.754,z],[x+1.226,8.754,z],.029,alu)
  // Cloth that moves in the shared wind (flags.js).
  flag({T,scene},root,{at:[x+.032,8.726,z],w:1.177,h:3.214,hang:'rod',kind:i===1?'blue':'white',phase:i*1.9,name:'Gradska uprava · zastava '+(i+1)})
 }
 // Single tile valleys terminate at a common ridge. The wing behind the
 // square now continues to the full southern edge (review pin 68).
 // grad7 shows cooler red on the long roof, a brighter southeast slope,
 // a wine-coloured north hip and inner return, and a split graphite cap.
 const roof=(colour,...points)=>layer('roof').poly(points,colour,[0,1,0])
 const E=10.30,H=12.49
 const l=[-30.96,E,1.62],k=[-30.96,E,-13.5],n=[-23.40,H,-5.94],j=[-5.17,H,-5.94]
 roof(0xa75952,l,[-5.17,E,1.62],j,n)
 roof(0x793d3b,k,l,n)
 roof(0x99494a,k,n,j,[-5.17,E,-13.5])
 const a=[5.17,E,1.62],b=[30.96,E,1.62],c=[30.96,E,-25.25],d=[16.15,E,-25.25],e=[16.15,E,-13.19],f=[5.17,E,-13.19]
 const u=[5.17,H,-5.785],v=[23.555,H,-5.785],w=[23.555,H,-17.845]
 roof(0xaa5b54,a,b,v,u)
 roof(0xc56e5a,b,c,w,v)
 roof(0xa8524a,c,d,w)
 roof(0x793b41,d,e,v,w)
 roof(0x8b4443,e,f,u,v)
 for(const [p,q] of [[k,l],[l,[-5.17,E,1.62]],[k,[-5.17,E,-13.5]],[a,b],[b,c],[c,d],[d,e],[e,f]]){
  const trim=(p,dy)=>[p[0],p[1]-dy,p[2]]
  rod(trim(p,.086),trim(q,.086),.102,0x633f33,'metal')
  rod(p,q,.064,iron,'metal')
 }
 for(const [p,q] of [[l,n],[k,n],[n,j],[b,v],[v,u],[v,w],[c,w],[d,w],[v,e]])rod(p,q,.109,0x83423f,'metal')
 for(const s of [-1,1]){
  const depth=s>0?26.87:15.12
  box(s*17.962,10.107,-5.716,25.46,.187,14.656,0x734e39,'panel')
  box(s*30.445,10.096,1.62-depth*.5,.94,.198,depth,0x694434,'panel')
 }
 box(23.458,10.103,-18.823,14.739,.183,12.77,0x734d39,'panel')
 for(const [x,z] of [[-30.12,1.53],[30.12,1.53],[30.133,-24.823],[16.86,-24.823],[6.214,-12.561],[-29.867,-13.051]]){
  const r=z>0?.189:z< -24?-24.823:z
  rod([x,-.11,r],[x,3.061,r],.067,iron,'metal')
  rod([x,3.061,r],[x,3.474,z],.067,iron,'metal')
  rod([x,3.474,z],[x,E,z],.067,iron,'metal')
 }
 for(const s of [-1,1]){
  box(s*2.7075,13.27,-5.466,5.415,.274,15.374,s<0?0x404856:0x585a64,'panel')
  box(0,13.529,-5.466+7.64*s,10.879,.104,.135,0x39393d)
  box(s*5.348,13.529,-5.466,.144,.104,15.311,0x36383c)
  // Dusty pink plaster above the wing roofs under a dark cap (until 23 December
  // 2026 dark ribbed sheet, 0x393d45, against seconds 372 to 383).
  box(s*5.222,10.36,-5.493,.059,2.92,14.997,0xb39a9c,'wall')
  box(s*5.262,13.1,-5.493,.05,.2,15.1,0x3a3c42,'panel')
 }
 for(let i=-7;i<8;i++)box(i*.717,13.543,-5.466,i===0?.107:.036,.041,15.349,i===0?0x27282d:0x50545d)
 for(const [x,z] of [[-19,-7.86],[17.46,-3.661],[21.837,-16.955]]){
  box(x,11.20,z,.746,1.23,.665,0x834b38,'wall')
  box(x,12.417,z,.855,.098,.793,iron)
 }
 // Keep the silhouette, curtain colour and actual roof junction in the skyline.
 for(const s of [-1,1]){
  for(let r=0;r<2;r++)box(18*s,3.78+3.19*r,1.393,23.68,2.86,.1,0x395b71,'far')
  for(let j=0;j<8;j++)box(s*(6.94+j*3.048),1.235,.049,1.98,1.44,.15,0x63727b,'far')
 }
 for(let i=0;i<3;i++)for(const [x,w] of [[-3.05,2.93],[0,2.10],[3.05,2.93]])
  box(x,4.03+i*3.08,2.021,w,2.62,.12,0x365b78,'far')
 box(0,.94,door+.033,9.89,2.41,.13,0x21374a,'far')
 for(let r=0;r<3;r++){
  for(let j=0;j<18;j++){
   const x=-28.81+j*3.20
   box(x,1.27+r*3.18,x>16.63?-24.78:x>5.21?-12.49:-13.00,1.78,1.43,.12,0x4e6272,'far')
  }
  for(let j=0;j<5;j++)box(30.45,1.27+r*3.18,-10.4-j*3.08,.12,1.43,1.76,0x4e6272,'far')
 }
 let plaqueMap
 // The small blue civic plaque beside the portal in grad3.
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=320
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#112851';ctx.fillRect(0,0,512,256)
  ctx.strokeStyle='#d2d6dc';ctx.lineWidth=3;ctx.strokeRect(8,8,496,240)
  ctx.fillStyle='#fff';ctx.textAlign='center'
  ctx.font='bold 53px Arial';ctx.fillText('GRAD ŽIVINICE',256,109)
  ctx.font='bold 36px Arial';ctx.fillText('GRADSKA UPRAVA',256,179)
  ctx.fillRect(0,256,512,64)
  plaqueMap=new T.CanvasTexture(canvas)
  plaqueMap.colorSpace=T.SRGBColorSpace;plaqueMap.anisotropy=4
  box(-5.56,2.097,.03,.609,.322,.110,alu,'fine')
 }
 // Entrance fittings inferred from the portal detail and street walk.
 for(const x of [-4.12,-2.02,.12,2.26,4.26]){
  box(x,3.305,1.36,.255,.013,.255,0x494b4a,'fine')
  box(x,3.299,1.36,.215,.011,.215,0xfff3d0,'lit')
 }
 for(const x of [-4.89,4.89]){
  box(x,1.38,1.926,.159,.252,.066,0x394246,'fine')
  box(x,1.464,1.966,.128,.139,.021,0x1e2526,'fine')
  box(x,1.412,1.965,.077,.017,.018,0x69968c,'fine')
 }
 // Recessed entrance mat, door runners, lobby document storage and seats.
 box(1,.938,.811,2.75,.009,.644,0x393939,'fine')
 for(let i=0;i<14;i++)box(1,.947,.52+.044*i,2.67,.002,.012,0x646263,'fine')
 box(0,.94,door+.033,9.85,.019,.106,steel,'fine')
 for(let j=0;j<3;j++){
  const x=2.41+.69*j
  box(x,1.358,-2.25,.635,.073,.48,0x295278,'metal')
  box(x,1.422,-2.467,.634,.449,.066,0x284c73,'metal')
  box(x,.945,-2.23,.089,.409,.08,alu,'fine')
  box(x,.94,-2.23,.46,.03,.435,steel,'fine')
 }
 for(let j=0;j<12;j++){
  const x=-4.22+j*.096
  box(x,1.999,-1.91,.082,.298+(j%3)*.022,.241,[0x394966,0x445548,0x844943][j%3],'fine')
  box(x,2.111,-1.785,.057,.125,.011,0xe5dec7,'fine')
 }
 if(plaqueMap){
  const light=layer('lit')
  // Reserve a neutral texel strip for the downlights.
  for(let j=0;j<light.uv.length;j+=2){light.uv[j]=.5;light.uv[j+1]=.1}
  light.quad([-5.855,2.112,.096],[-5.265,2.112,.096],[-5.265,2.406,.096],[-5.855,2.406,.096],0xffffff,null,[[0,.201],[1,.201],[1,1],[0,1]])
 }
 const night={value:0}
 const probe=civicProbe(T,scene,root,reduced?192:384)
 let lit
 for(const [id,b] of layers){
  const opts=({glass:{roughness:.119,metalness:0,envMapIntensity:1.29},
    pane:{roughness:.09,metalness:0,transparent:true,opacity:.26,depthWrite:false,envMapIntensity:.7},
    curtain:{roughness:.076,metalness:0,envMapIntensity:1.82,transparent:true,opacity:.49,depthWrite:false,side:T.FrontSide},
    fine:{roughness:.51,metalness:.23},metal:{roughness:.4,metalness:.27},
    print:{roughness:.78,metalness:0},
    lit:{emissive:0xffd89a,emissiveIntensity:.05},panel:{roughness:.46,metalness:.21}})[id]||{roughness:.83}
  if(id==='print'){prints.plain(b);opts.map=prints.map}
  if(id==='lit'&&plaqueMap)opts.map=opts.emissiveMap=plaqueMap
  const family=({panel:'panel',wall:'plaster',metal:'alloy',fine:'alloy',glass:'glass',curtain:'glass',steps:'granite'})[id]
  const scan=family&&pbr?.maps?.('council_'+family)
  const fallback=({roof:'roof_tile_red',wall:'plaster_painted'})[id]
  const maps=scan||(fallback&&pbr?.maps?.(fallback))
  if(maps?.col){
   opts.map=maps.col
   if(maps.nor){opts.normalMap=maps.nor;opts.normalScale=new T.Vector2(.44,.44)}
   if(maps.arm&&scan){
    opts.roughnessMap=opts.metalnessMap=maps.arm
    opts.roughness=1
    opts.metalness=1
   }
   const span=({panel:1.06,plaster:1.53,glass:1.02,alloy:.63,granite:.71})[family]
   for(let i=0;i<b.uv.length;i++)b.uv[i]/=scan?(i%2?-4:5)*span:maps.size
   if(id==='roof'){
    const mean=new T.Color(0x91502b).toArray()
    for(let i=0;i<b.c.length;i++)b.c[i]/=mean[i%3]
   }else if(!scan)for(let i=0;i<b.c.length;i++)b.c[i]*=1.47
   else for(let i=0;i<b.c.length;i+=3){
    const y=b.p[i+1],z=b.p[i+2]
    const contact=1-.24*Math.exp(-Math.max(y,0)*3)
    const shelter=z<.26&&y<3.36&&z>-.2?1-.29*Math.pow(Math.max(0,y)/3.36,3):1
    const shade=contact*shelter*(b.n[i+1]<-.8?.68:1)
    for(let j=0;j<3;j++)b.c[i+j]*=shade
   }
  }
  if(family==='glass'){
   opts.metalness=0;opts.roughness=opts.roughnessMap?.34:.105
   opts.normalScale?.setScalar(.065)
   opts.transparent=true;opts.depthWrite=false;opts.side=T.FrontSide
  }
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,...opts})
  // Shade the return faces only, keeping the street finish and batch count.
  if((id==='panel'||id==='wall')&&scan?.arm&&scan.nor){
   mat.customProgramCacheKey=()=> 'council-return-v1'
   mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying float rearFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     rearFace=step(12.,-position.z)*step(.9,-normal.z);
    `)
    shader.fragmentShader='varying float rearFace;\n'+shader.fragmentShader
     .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.+.32*rearFace);'))
     .replace('#include <aomap_fragment>',`#include <aomap_fragment>
      float rearAO=texture2D(roughnessMap,vRoughnessMapUv).r;
      reflectedLight.indirectDiffuse*=mix(1.,rearAO,.67*rearFace);
     `)
   }
  }
  if(id==='lit')lit=mat
  if(family==='glass'&&typeof document!=='undefined')councilGlass(T,mat,night,pbr,probe)
  const mesh=b.mesh(mat,{shadow:['wall','panel','roof','metal','steps'].includes(id)})
  mesh.name='Gradska uprava / '+id
  root.add(mesh)
  if(id==='far')mesh.visible=false
  limits.push([mesh,({fine:89,lit:178,curtain:242,glass:242,metal:242})[id]||660,id==='far'?242:0])
 }
 layers.clear()
 // The stones follow the ground, not the level base of the house.
 const street=new T.Group();street.name='Gradska uprava / tlo';scene.add(street)
 const front=layCouncilPaving({T,D,scene,ground,pbr,exportParts},street)
 function tick(x,z){
  const d=Math.hypot(x-X,z-Z)
  for(const [o,r] of front.limits)o.visible=d<r+30
  root.visible=d<660
  if(!root.visible)return
  for(const [o,r,start=0] of limits)o.visible=d<r&&d>=start
  night.value=scene.userData.lightState?.[17]??0
  if(lit)lit.emissiveIntensity=.05+2.36*night.value
 }
 const entry=kit?.entries?.find(e=>e.id==='landmark_gradska_uprava')
 if(entry)entry.title='Gradska uprava'
 if(entry)entry.build=()=>{
  const g=root.clone()
  g.position.set(0,0,0)
  // The studio forces all children visible. Remove the skyline proxy from
  // this clone so it cannot cover the glazing in the full detail model.
  g.getObjectByName('Gradska uprava / far')?.removeFromParent()
  g.rotation.y=0
  g.traverse(o=>o.visible=true)
  return g
 }
 scene.add(root)
 return {root,tick}
}


// The same UV projected onto every pane would stick to the facade. Trace
// the reflected view direction into a small local elevation opposite the
// gallery instead. The two fronts are from alije-1-data (ways 238952407,
// 238956302), with a gap for Maršala Tita. This is a proxy, not live SSR.
// One filtered environment for the entire council. Amortize a refresh over
// six frames, hiding the owner so it never samples its own render target.
function civicProbe(T,scene,root,size){
 const target=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:false})
 const camera=new T.CubeCamera(.25,2400,target)
 camera.position.copy(root.position).add(new T.Vector3(5.2,6,-1.79))
 camera.coordinateSystem=T.WebGLCoordinateSystem
 camera.updateCoordinateSystem()
 camera.updateMatrixWorld(true)
 const ready={value:0}
 const origin=new T.Vector3()
 let face=0,next=0,last=-1,started=0
 scene.userData.captureCouncil=(renderer,eye,sky,now)=>{
  if(!root.visible||eye.position.distanceToSquared(camera.position)>78**2)return
  const minute=scene.userData.lightState?.[17]??0
  // Space the six reflection renders apart once the first cube is complete.
  if(now<next&&(face!==0||Math.abs(minute-last)<.08))return
  if(!face)started=now
  const previous=renderer.getRenderTarget(),shadows=renderer.shadowMap
  const auto=shadows.autoUpdate,dirty=shadows.needsUpdate
  origin.copy(sky.position)
  try{
   root.visible=false;sky.position.copy(camera.position)
   shadows.autoUpdate=false;shadows.needsUpdate=false
   renderer.setRenderTarget(target,face)
   renderer.clear()
   renderer.render(scene,camera.children[face])
   face=(face+1)%6
   if(face===0){ready.value=1;next=Math.max(started+4500,now+75);last=minute}
   else if(ready.value)next=now+75
  }finally{
   renderer.setRenderTarget(previous)
   shadows.autoUpdate=auto;shadows.needsUpdate=dirty
   root.visible=true;sky.position.copy(origin)
  }
 }
 return {map:{value:target.texture},ready}
}
function councilGlass(T,mat,night,pbr,probe){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=192
 const g=canvas.getContext('2d')
 g.setTransform(8,0,0,-8,512,152)
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 let seed=4817
 const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
 for(const [x,w,n,shop] of [[-66.5,58.9,18,false],[25.8,35.8,10,true]]){
  const base=shop?3.4:3,h=base+8.4
  rect(x,0,w,h,shop?'#968770':'#81786b')
  rect(x,h,w,.217,'#524d44')
  rect(x,0,w,base,shop?'#333338':'#6f675f')
  for(let i=0;i<n;i++){
   const u=x+(i+.5)*w/n
   for(let j=0;j<4;j++){
    const y=j===0?.9:base+.84+(j-1)*2.8
    rect(u-.745,y-.08,1.49,1.56,'#aba497')
    rect(u-.666,y,1.33,1.4,rand()<.3?'#6e726c':'#29363f')
    rect(u-.049,y,.098,1.4,'#bab6a9')
    if(j>0&&(shop?[2,7]:[3,10,14]).includes(i)){
     rect(u-1.24,y-.89,2.48,.83,shop?'#776555':'#4a4541')
     rect(u-1.24,y-.91,2.48,.156,'#938b84')
    }
   }
  }
 }
 rect(-64,-5,128,5,'#514e4d')
 for(const [x,h,pine] of [[-27,10,false],[-2,12,true],[8,13,false],[34,13,false]]){
  rect(x-.141,0,.282,h-1.2,'#322e25')
  for(let i=0;i<152;i++){
   const t=rand(),dx=(rand()-.5)*(pine?4.7*(1-t):6.1*Math.sin(Math.PI*t))
   g.beginPath();g.arc(x+dx,h*(.35+t*.61),.22+rand()*.537,0,Math.PI*2)
   g.fillStyle=rand()<.4?'#28362c':'#384538';g.fill()
  }
 }
 const street=pbr?.maps?.('council_street')?.col
 const facade=street||new T.CanvasTexture(canvas)
 facade.colorSpace=T.SRGBColorSpace
 mat.customProgramCacheKey=()=> 'council-laminated-glass-1'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.civicStreet={value:facade}
  shader.uniforms.civicNight=night
  shader.uniforms.councilEnv=probe.map
  shader.uniforms.councilReady=probe.ready
  shader.uniforms.civicPhoto={value:street?1:0}
  const vary='varying vec3 civicPos; varying vec3 civicEye; varying vec3 civicNormal;\n'
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  civicPos=position;
  civicNormal=normal;
  // The studio applies a uniform scale and rotates the same assembly.
  civicEye=(modelViewMatrix*vec4(position,1.)).xyz*mat3(modelViewMatrix);
  `)
  shader.fragmentShader=vary+'uniform samplerCube councilEnv; uniform float councilReady; uniform sampler2D civicStreet; uniform float civicNight; uniform float civicPhoto;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 ci=normalize(civicEye);
  vec3 cn=normalize(civicNormal);
  vec3 reflectedStreet=reflect(ci,cn);
  vec2 projectedStreet=civicPos.xy+reflectedStreet.xy*((15.65-civicPos.z)/max(.05,reflectedStreet.z));
  vec2 civicUV=(projectedStreet+vec2(64.,5.))/vec2(128.,24.);
  vec2 ciPhoto=vec2(.57+projectedStreet.x/74.,.864-projectedStreet.y/23.);
  civicUV=mix(civicUV,ciPhoto,civicPhoto);
  vec4 opposite=texture2D(civicStreet,clamp(civicUV,vec2(.001),vec2(.999)));
  float edge=smoothstep(0.,.08,min(civicUV.x,1.-civicUV.x));
  float building=opposite.a*edge*(1.-smoothstep(.92,1.,civicUV.y))*smoothstep(.05,.34,reflectedStreet.z);
  float fresnel=pow(1.-clamp(abs(dot(cn,ci)),0.,1.),4.);
  float daylight=1.-.91*civicNight;
  vec2 pane=floor(civicPos.xy*vec2(.98,.77));
  float variation=fract(sin(dot(pane,vec2(13.47,17.78)))*371.2);
  vec3 sky=mix(vec3(.22,.52,.95),vec3(.028,.14,.52),smoothstep(.04,.7,reflectedStreet.y));
  vec3 localImage=mix(opposite.rgb,sky,.43*(1.-smoothstep(.02,.28,civicUV.y)))*vec3(.48,.74,1.15)*daylight*(.86+.2*variation);
  outgoingLight=mix(outgoingLight,localImage+totalSpecular*.31,building*(.87-.48*civicNight));
  diffuseColor.a=clamp(.56+.19*building+.42*fresnel-.135*civicNight,.24,.93);
  if(civicPos.z < -3.){
   vec3 reflected=reflect(ci,cn);
   vec2 facing=vec2(dot(civicPos.xz,vec2(cn.z,-cn.x)),civicPos.y);
   vec2 ray=vec2(dot(reflected.xz,vec2(cn.z,-cn.x)),reflected.y);
   vec2 uvBack=(facing+ray*(13./max(.25,dot(reflected,cn))))/vec2(74.,-23.)+vec2(.5,.86);
   vec3 surroundings=texture2D(civicStreet,clamp(uvBack,.003,.997)).rgb;
   outgoingLight=mix(outgoingLight,(surroundings*.64+sky*.16)*daylight+totalSpecular*.24,.65);
   if(abs(civicPos.x)<4.53 && civicPos.z< -12.97 && civicPos.y>4.){
    outgoingLight=mix(outgoingLight,(surroundings*.51+sky*.34)*daylight+totalSpecular*.31,.53);
    diffuseColor.a=clamp(.70+.32*fresnel-.19*civicNight,.34,.93);
   }else diffuseColor.a=.36+.35*fresnel;
  }
  if(councilReady>.5){
   // Parallax-correct against a neighbourhood shell in building coordinates.
   vec3 origin=civicPos-vec3(0.,6.,-5.5);
   vec3 bounds=vec3(55.,33.,44.);
   vec3 rd=reflectedStreet;
   vec3 hits=(bounds-sign(rd)*origin)/max(abs(rd),vec3(.0001));
   vec3 localRay=origin+rd*min(hits.x,min(hits.y,hits.z));
   vec3 worldRay=normalize(vec3(.324796*localRay.x-.945784*localRay.z,localRay.y,.945784*localRay.x+.324796*localRay.z));
   vec3 env=textureCube(councilEnv,worldRay).rgb;
   float f=.042+.958*pow(1.-clamp(abs(dot(cn,ci)),0.,1.),5.);
   float tint=.37+.20*daylight;
   outgoingLight=mix(diffuseColor.rgb*(.09+.16*daylight)+totalSpecular*.22,
    env*vec3(.78,.91,.99),mix(tint,.98,f));
   diffuseColor.a=mix(.42+.24*daylight,.96,f);
  }
  #include <opaque_fragment>
  `)
 }
}
