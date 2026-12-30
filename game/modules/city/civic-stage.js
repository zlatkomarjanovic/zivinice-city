// Additions to the amphitheatre in culture.js. Drone 414.6 and 425 s: one
// door in the plain rear wall under a small translucent canopy, a black tube
// along the sloping cheeks, a rainwater pipe at the rear corner.
export function stageRear({kit,pt}){
 // Seen from the park path: x to the right, z towards the viewer.
 const F=kit.frame((x,y,z)=>pt(-x,y,-5.763-z)),q={near:true},steel=0xb9bcbb
 // canopy: fluted polycarbonate between two flats, on two brackets
 const y=2.98,d=1.08,w=2.3
 F.box('plain',0xcfd8d8,0,y+.03,.05+d/2,w,.022,d,{bevel:.004,rot:[.1,0,0]})
 for(let i=1;i<14;i++)F.box('plain',0xe4eaea,-w/2+i*w/14,y+.043,.05+d/2,.008,.006,d,{...q,bevel:0,rot:[.1,0,0]})
 F.box('zinc',steel,0,y-.028,.05+d,w+.04,.05,.03,{bevel:.006});F.box('zinc',steel,0,y+.085,.035,w+.04,.06,.05,{bevel:.006})
 for(const s of [-1,1]){
  F.box('zinc',steel,s*w*.42,y+.0,.05+d/2,.03,.05,d-.04,{rot:[.1,0,0],bevel:.004})
  F.tube('zinc',steel,[[s*w*.42,y-.62,.03],[s*w*.42,y-.06,.05+d*.8]],.026,{sides:8});F.box('zinc',steel,s*w*.42,y-.62,.02,.07,.14,.02,{...q,bevel:.004})
 }
 F.mark('leaves',-1,1,y+.05,y+.2,.02,q)
 // door furniture, closer and lamp
 F.box('zinc',0x8d9191,.2,2.66,.17,.4,.06,.05,{...q,bevel:.006})
 F.box('plain',0xdedcd3,1.02,2.45,.045,.16,.26,.09,{bevel:.02});F.box('plain',0xf2ecd8,1.02,2.42,.095,.11,.16,.012,{...q,bevel:.004})
 F.box('sheet',0x9da3a1,-1.35,1.42,.05,.36,.48,.1,{bevel:.01});F.tube('plain',0x8d8f8b,[[-1.35,1.66,.03],[-1.35,4.3,.03]],.022,{...q,sides:5})
 F.downpipe(1.68,0,.02,4.42,{color:0x2f373b,d:.09,hopper:true})
 // plinth, splashes and streaks on the white render
 for(const [a,b] of [[-1.8,-.78],[.78,1.8]]){F.run('cast',0x8f8c84,[[0,-.05],[.045,-.05],[.045,.2],[.03,.23],[0,.23]],a,b);F.mark(a<0?'foot1':'foot2',a,b,.12,.95,.002)}
 F.mark('runs1',-1.8,-.2,3.1,4.45,.002,{tint:0xd9d9d6});F.mark('runs3',.1,1.8,3.2,4.45,.002,{tint:0xd9d9d6});F.mark('crack1',-1.7,-.2,3.0,3.9,.002)
 F.stain('pond',[-1.2,.09,1.9],[1.2,.09,1.9],[1.2,.09,.5],[-1.2,.09,.5],q)
}
// The dark line on the sloping cheeks (Drone 414 s) is a black tube on short
// brackets along their inner edge. It runs on over the back wall.
// pos gives a point of the cheek for radius, height and thickness .002 to .236.
export function cheekRail({kit,pt,pos,seatStart,end,peak,angle,d}){
 const F=kit.frame(pt),c=0x2b2f31,near={near:true},h0=1.0,h1=peak+.52
 const turn=w=>{const p=pos(seatStart+3,1,w);return Math.abs(Math.atan2(p[0],p[2]))}
 const w=turn(.05)<turn(.19)?.05:.19
 const line=[[seatStart+.12,h0+.06],[end-.24,h1+.075],[end+.05,h1+.075]]
 F.tube('sheet',c,line.map(([r,h])=>pos(r,h+.012,w)),.042,{sides:8})
 F.tube('sheet',c,[pos(line[0][0],line[0][1]+.012,w),pos(line[0][0]-.06,h0-.05,w)],.042,{sides:8})
 for(let i=0;i<7;i++){const t=(i+.4)/7,r=line[0][0]+(line[1][0]-line[0][0])*t,h=line[0][1]+(line[1][1]-line[0][1])*t;F.tube('sheet',c,[pos(r,h-.07,w),pos(r,h+.01,w)],.022,near)}
 // back wall: from the cheek to the middle
 const P=(a,y)=>[(end+.07)*Math.sin(a*d),y,(end+.07)*Math.cos(a*d)]
 F.tube('sheet',c,Array.from({length:15},(_,i)=>P((angle-.005)*(1-i/14),h1+.087)),.042,{sides:8,caps:false})
 for(let i=0;i<9;i++){const a=angle*(i+.5)/9;F.tube('sheet',c,[P(a,h1-.01),P(a,h1+.08)],.022,near)}
 // rain streaks below the ends of the wall, on the outside
 const at=(r,y,k)=>pos(r,y,k)
 F.face('zinc',0xa9aca8,[at(end+.05,h1+.004,.01),at(end+.05,h1+.004,.228),at(end-.2,h1+.004,.228),at(end-.2,h1+.004,.01)],{...near,up:[0,1,0]})
}
