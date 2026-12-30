// The two apartment buildings beside the park, drawn with the district kit.
// Tower 942777932: Drone 414.6, 419 and 431.5 s. Corner loggias in terracotta
// with white railings, an open stair between two narrow loggias in the middle
// of the park side, tan ground floor, entrance on a ramp under a thin canopy.
// Ochre block 238952188: Drone 414.6 and 419 s. Yellow brick between white
// courses, precast balconies with balusters, a white panel attic.
const {hypot,sin,cos,PI,min,max,round}=Math
const cream=0xe8e0d3,tan=0xd0a994,clay=0xc39a80,white=0xe9e8e3,alu=0x9da2a1,stair=0x8f8c86
const glass=[0x536167,0x627478,0x475357,0x6b7579,0x485961]
const sash=0xe6e5df

// Sash window for the upper floors: rebated frame, drip sill, roller blind in
// front of the pane. The pane itself is the instanced glass of the town.
function sashWindow(f,F,x,y,w,h,z,{key=0,depth=.15,frame=sash,blind=0,cols=w>1.1?2:1,sill=true}={}){
 const t=.065,k=z-depth,q={bevel:0}
 f.box(glass[key%5],x,y,k+.012,w-.04,h-.04,.02,2)
 for(const s of [-1,1])F.box('plain',frame,x+s*(w-t)/2,y,k+.045,t,h,.06,{...q,open:s<0?'lbtk':'rbtk'})
 F.box('plain',frame,x,y+(h-t)/2,k+.045,w-2*t,t,.06,{...q,open:'lrtk'});F.box('plain',frame,x,y-(h-t)/2,k+.045,w-2*t,t,.06,{...q,open:'lrbk'})
 for(let i=1;i<cols;i++)F.box('plain',frame,x-w/2+w*i/cols,y,k+.05,.085,h-2*t,.055,{...q,open:'btk'})
 if(blind){
  const c=key%3?0xd6d4cc:0xc4c4bf,b=h*blind
  F.box('plain',c,x,y+h/2-b/2,k+.085,w-.03,b,.018,{...q,open:'lrtk'})
  for(let i=1;i<b/.09;i++)F.box('plain',0xa9a8a2,x,y+h/2-b+i*.09,k+.0955,w-.05,.007,.003,{near:true,bevel:0,open:'lrk'})
  F.box('plain',0x9d9c96,x,y+h/2-b+.012,k+.09,w-.03,.024,.03,{near:true,bevel:0})
 }
 if(sill){F.box('sheet',0xd6d5cf,x,y-h/2-.018,z+.0,w+.1,.026,2*(depth-.09),{bevel:.004,rot:[.07,0,0],open:'k'});F.mark(key%2?'runs2':'runs1',x-w/2-.04,x+w/2+.04,y-h/2-.9,y-h/2-.03,z,{tint:0xd8cfc6})}
}
// Railing along a plan path: slab with a drip edge, two rails, pickets.
function railing(F,path,y,o={}){
 const side=o.side??1,slab=o.slab??white,near={near:true}
 F.trim('render',slab,path.map(([a,b])=>[a,b,0]),[[0,y-.19],[0,y+.03],[-.02,y+.05],[-.2,y+.05],[-.2,y-.19]],{side})
 F.face('cast',0xb9b4aa,path.map(([a,b])=>[a,y+.02,b]),{up:[0,1,0]});F.face('render',0xc9c4ba,path.map(([a,b])=>[a,y-.17,b]),{up:[0,-1,0]})
 F.trim('sheet',white,path.map(([a,b])=>[a,b,0]),[[-.02,y+1.0],[-.02,y+1.07],[-.085,y+1.07],[-.085,y+1.0]],{side})
 F.trim('sheet',white,path.map(([a,b])=>[a,b,0]),[[-.03,y+.12],[-.03,y+.155],[-.07,y+.155],[-.07,y+.12]],{side})
 let next=.05,walk=0
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[c,d]=path[i],l=hypot(c-a,d-b),dx=(c-a)/l,dz=(d-b)/l,nx=-dz*side,nz=dx*side
  for(;next<walk+l;next+=.118){const t=next-walk;F.box('sheet',white,a+dx*t-nx*.05,y+.58,b+dz*t-nz*.05,.026,.86,.026,{...near,bevel:0,rot:[0,-Math.atan2(dz,dx),0],open:'bt'})}
  walk+=l
 }
}
import {inTurns} from './engine/in-turns.js'
export function towerBlock(options){return inTurns(null,towerBlockSteps(options))}
export function* towerBlockSteps({kit,f,l,w,r,top,orient}){
 const floors=Array.from({length:7},(_,j)=>3.51+j*2.975),low=-1
 const at=q=>kit.frame(q.pt)
 for(const s of [-1,1]){
  yield
  const park=s<0
  // ---------------------------------------------------------- long side
  const g=orient(l/2,park?0:-w,park?0:PI),F=at(g),e=l/2-r,step=12.9,out=.2
  const cols=[[15.2,1.5],[11.1,1.05],[8.6,1.35],[5.75,1.35]]
  const list=[];for(const [x,ww] of cols)for(const d of [-1,1])list.push([d*x,ww])
  if(!park)for(const [x,ww] of [[-3.1,.8],[-1.15,1.35],[1.15,1.35],[3.1,.8]])list.push([x,ww])
  const mid=park?4.35:0
  const holes=(a,b)=>list.filter(([x])=>x>a&&x<b).flatMap(([x,ww])=>floors.map(y=>[x-ww/2,x+ww/2,y+.9,y+2.2,.15]))
  F.wall('render',cream,-e,-step,3.36,top,0,{holes:holes(-e,-step)});F.wall('render',cream,step,e,3.36,top,0,{holes:holes(step,e)})
  if(park){F.wall('render',cream,-step,-mid,3.36,top,out,{holes:holes(-step,-mid)});F.wall('render',cream,mid,step,3.36,top,out,{holes:holes(mid,step)})}
  else F.wall('render',cream,-step,step,3.36,top,out,{holes:holes(-step,step)})
  for(const d of [-1,1])F.box('render',cream,d*(step-.1),(3.36+top)/2,out/2,.2,top-3.36,out,{open:'btk'+(d>0?'l':'r'),bevel:0,grid:1.4})
  F.face('render',0xbab0a2,[[-step,3.36,0],[step,3.36,0],[step,3.36,out],[-step,3.36,out]],{up:[0,-1,0]})
  for(const [i,[x,ww]] of list.entries())for(const [j,y] of floors.entries()){
   if(!j)yield
   const n=i*5+j*7
   sashWindow(g,F,x,y+1.55,ww,1.3,Math.abs(x)<step?out:0,{key:n,blind:[.98,.3,0,.62,.98,0,.16,.45,0,.98,0][n%11]})
   if((n*3)%17===4)F.condenser(x+ww/2+.72,y+.62,Math.abs(x)<step?out:0)
  }
  // Brown rainwater pipes run the full height at both steps.
  for(const d of [-1,1])F.downpipe(d*(step+.12),0,.2,top-.1,{color:0xb08c74,d:.1,step:2.9})
  if(park){
   // ---- open stair between two narrow loggias
   const Z=out,deep=1.5,sx=1.52,lx0=1.86,lx1=3.62,cells=floors.flatMap(y=>[[-sx,sx,y+.12,y+2.72,deep],[lx0,lx1,y+.12,y+2.72,deep],[-lx1,-lx0,y+.12,y+2.72,deep]])
   F.wall('render',cream,-mid,mid,3.36,top,Z,{holes:cells,reveal:['render',clay]})
   F.wall('render',clay,-lx1,lx1,3.4,top,Z-deep,{grid:2})
   for(const [j,y] of floors.entries()){
    // flight: ten risers, soffit parallel to the pitch
    const n=10,x0=-1.12,dx=.235,h=2.4/n,a=j%2?-1:1,z0=Z-.38,z1=Z-1.42,Y=y+.16
    const p=[];for(let i=0;i<n;i++)p.push([x0+i*dx,Y+i*h],[x0+i*dx,Y+(i+1)*h])
    p.push([x0+n*dx,Y+n*h],[x0+n*dx,Y+n*h-.2],[x0+.22,Y-.02]);const X=v=>a*v
    F.face('cast',stair,p.map(([u,v])=>[X(u),v,z0]),{up:[0,0,1]})
    for(let i=0;i<n;i++){const u=x0+i*dx,v=Y+(i+1)*h;F.face('cast',0xa09c95,[[X(u),v,z0],[X(u+dx),v,z0],[X(u+dx),v,z1],[X(u),v,z1]],{up:[0,1,0]});F.face('cast',stair,[[X(u),v-h,z0],[X(u),v,z0],[X(u),v,z1],[X(u),v-h,z1]],{up:[-a,0,0]})}
    F.face('cast',0x77746e,[[X(x0+.22),Y-.02,z0],[X(x0+n*dx),Y+n*h-.2,z0],[X(x0+n*dx),Y+n*h-.2,z1],[X(x0+.22),Y-.02,z1]],{up:[0,-1,0]})
    const rail=0x3d4140,q={near:true,sides:6}
    F.tube('sheet',rail,[[X(x0),Y+h+.92,z0-.03],[X(x0+n*dx),Y+n*h+.92,z0-.03]],.045,q)
    F.tube('sheet',rail,[[-sx+.02,y+1.12,Z-.08],[sx-.02,y+1.12,Z-.08]],.045,{sides:6,caps:false})
    for(let i=0;i<=10;i++)F.tube('sheet',rail,[[X(x0+i*dx),Y+min(n,i+.6)*h,z0-.03],[X(x0+i*dx),Y+i*h+h*.5+.86,z0-.03]],.018,{...q,sides:4,caps:false})
    for(let i=0;i<=20;i++)F.tube('sheet',rail,[[-sx+.05+i*.147,y+.12,Z-.08],[-sx+.05+i*.147,y+1.11,Z-.08]],.016,{...q,sides:4,caps:false})
    for(const d of [-1,1]){
     const c=d*(lx0+lx1)/2,wide=lx1-lx0
     F.box('render',white,c,y+.62,Z-.1,wide,.98,.1,{bevel:.012,open:'lr'});F.box('sheet',0xc9c8c2,c,y+1.125,Z-.1,wide,.03,.16,{near:true,bevel:.004})
     F.box('plain',0xdedcd4,c-d*.3,y+1.18,Z-deep+.05,.82,2.1,.07,{bevel:.01});g.box(glass[(j+3)%5],c-d*.3,y+1.35,Z-deep+.092,.6,1.5,.012,2)
     if((j+(d>0?1:0))%3===0)F.box('plain',[0xb8c6cd,0xc7a78c,0x9aa88f][j%3],c+d*.35,y+1.02,Z-.06,.62,.55,.05,{near:true,bevel:.02})
    }
    F.mark('runs1',-sx,sx,y-.5,y+.12,Z,{tint:0xcdbfb2})
   }
   F.mark('crack1',-11.4,-8.4,18.6,20.2,out)
  }
  for(const d of [-1,1]){F.mark('runs3',d*15-2.4,d*15+2.4,top-2.4,top,0,{tint:0xe6d9cc});F.mark('runs1',d*8-3,d*8+3,top-2,top,out,{tint:0xe6d9cc,flip:d>0})}
  // ------------------------------------------------------ ground floor
  const shops=park?[[-17.3,-14.2],[-12.9,-11.2],[-9.9,-4.9],[4.5,6.4],[7.1,9],[10.5,11.9],[14.2,17.3]]:[[-17.3,-13.6],[-12.6,-8.4],[-7.4,-3.2],[-2.2,2.2],[3.2,7.4],[8.4,12.6],[13.6,17.3]]
  const door=park?[[-1.35,1.35,.72,3.02,.3]]:[]
  F.wall('render',tan,-l/2,l/2,low,3.36,.03,{grid:1.4,holes:shops.map(([a,b])=>[a,b,.2,2.92,.2]).concat(door)})
  for(const [i,[a,b]] of shops.entries()){
   yield
   const wide=b-a,dark=i%3===1
   F.window((a+b)/2,1.56,wide,2.72,.03,{cols:max(1,round(wide/1.25)),rows:[.76],width:.06,depth:.2,frame:dark?0x5b6162:alu,sillColor:0x8b8f8e,room:{depth:2.6,wall:[0x9c958a,0x8f9490,0xa39a86][i%3],back:0x55534d,floor:0x6b6258,ceiling:0xb5b2a9},drape:i%4===2?[[.02,.98,0xdad6cb]]:null})
   if(i%3===0)F.mark(i%2?'papers':'poster'+(i%4+1),a+.14,a+min(wide-.14,1.1),.5,1.9,-.14)
   F.mark('runs2',a,b,2.94,3.34,.03,{tint:0xc4ad9e})
  }
  F.run('sheet',0xa9a49b,[[.03,3.3],[.1,3.3],[.105,3.33],[.05,3.4],[.03,3.4]],-l/2,l/2)
  F.run('cast',0x8f8a81,[[.03,low],[.075,low],[.075,.13],[.055,.16],[.03,.16]],-l/2,l/2)
  for(let x=-l/2,i=0;x<l/2-.2;x+=5,i++)F.mark(i%2?'foot1':'foot2',x,min(l/2,x+5),-.1,.75,.031)
  if(park){
   F.box('plain',0x7a2430,11.2,3.1,.09,3.3,.5,.08,{bevel:.012});F.box('plain',0xd9d2c4,11.2,3.1,.133,2.5,.2,.004,{near:true,bevel:0})
   entrance(F)
  }else for(const x of [-6,6])F.box('zinc',0xb9bbb8,x,2.6,.2,.5,.35,.3,{bevel:.02})
  // ------------------------------------------------------------ corners
  for(const d of [-1,1]){
   yield
   const c=orient(l/2+d*(l/2-r),park?0:-w,park?0:PI),K=at(c),sign=-d*s,W=12
   const arc=Array.from({length:W+1},(_,i)=>[sign*r*sin(i*PI/2/W),-r+r*cos(i*PI/2/W)])
   // The walls of the loggia meet the two facades in an inner corner.
   const right=sign>0
   for(const [j,y] of floors.entries()){
    const a=right?0:-r,b=right?r:0
    K.wall('render',clay,a,b,y-.02,y+2.98,-r,{grid:2});K.sheet('render',clay,...(right?[[0,y-.02,0],[0,y-.02,-r],[0,y+2.98,-r],[0,y+2.98,0]]:[[0,y-.02,-r],[0,y-.02,0],[0,y+2.98,0],[0,y+2.98,-r]]),{grid:2})
    c.box(glass[(j+d+3)%5],sign*.95,y+1.12,-r+.06,.84,2.06,.05,2)
    K.box('plain',sash,sign*.95,y+2.2,-r+.06,1,.09,.1,{bevel:0});for(const m of [-1,1])K.box('plain',sash,sign*.95+m*.46,y+1.12,-r+.06,.08,2.14,.1,{bevel:0})
    if((j*3+d+s)%4===0)K.box('plain',0xcfccc2,sign*.95,y+1.6,-r+.09,.84,1.1,.02,{bevel:0})
    railing(K,right?arc:arc.slice(),y,{side:right?-1:1})
    if((j+2*d+s)%4===0)K.condenser(sign*1.75,y+2.2,-r)
    if((j*2+d)%5===1){K.box('plain',0x9a6b4c,sign*1.5,y+.42,-r+.5,.5,.5,.45,{near:true,bevel:.03});K.tube('zinc',0xc9cac5,[[sign*.3,y+1.35,-.7],[sign*1.5,y+1.35,-1.4]],.012,{near:true,sides:4})}
   }
   const last=floors.at(-1)+2.98
   K.face('render',cream,[[0,last,-r],...arc.map(([x,z])=>[x,last,z])],{up:[0,-1,0]})
  }
  // ------------------------------------------------------------ short end
  {
   const g2=orient(s<0?0:l,-w/2,s<0?PI/2:-PI/2),E=at(g2),b=w/2-r,wins=[[-4.75,.8],[-1.65,1.4],[1.65,1.4],[4.75,.8]]
   E.wall('render',cream,-b,b,3.36,top,.02,{holes:wins.flatMap(([x,ww])=>floors.map(y=>[x-ww/2,x+ww/2,y+.94,y+2.18,.15]))})
   for(const [i,[x,ww]] of wins.entries())for(const [j,y] of floors.entries())sashWindow(g2,E,x,y+1.56,ww,1.24,.02,{key:i*3+j*5+(s>0?2:0),blind:[0,.98,.35,0,.7,.98,0,.2][(i*3+j*5)%8]})
   const bays=[[-7.9,-3.3],[-2.2,2.2],[3.3,7.9]]
   E.wall('render',tan,-w/2,w/2,low,3.36,.03,{grid:1.4,holes:bays.map(([a,c])=>[a,c,.16,2.95,.2])})
   for(const [i,[a,c]] of bays.entries()){E.window((a+c)/2,1.555,c-a,2.79,.03,{cols:4,rows:[.78],width:.06,depth:.2,frame:alu,sillColor:0x8b8f8e,room:{depth:3,wall:0x9d988e,back:0x4e4d49,floor:0x7b7164,ceiling:0xc0bdb4}});if(i!==1)E.mark(i?'poster3':'poster4',a+.2,a+1.1,.7,1.9,-.14)}
   E.run('sheet',0xa9a49b,[[.03,3.3],[.1,3.3],[.105,3.33],[.05,3.4],[.03,3.4]],-w/2,w/2)
   E.run('cast',0x8f8a81,[[.03,low],[.075,low],[.075,.1],[.055,.13],[.03,.13]],-w/2,w/2)
   for(let x=-w/2,i=0;x<w/2-.2;x+=5,i++)E.mark(i%2?'foot1':'foot2',x,min(w/2,x+5),-.1,.75,.031)
   E.downpipe(3.15,.02,.2,top-.1,{color:0x8d6b57,d:.1,step:2.9});E.downpipe(-3.15,.02,.2,top-.1,{color:0x8d6b57,d:.1,step:2.9})
   E.mark('runs3',-b,b,top-2.4,top,.02,{tint:0xe6d9cc})
  }
 }
 // Main door on the park side: canopy, landing, five steps and a ramp whose
 // outer wall bends with the pavement.
 function entrance(F){
  const y=.72,dark=0x393d3e
  // door set back in the wall
  F.box('plain',dark,0,y+2.24,-.22,2.7,.12,.09,{bevel:.01});for(const x of [-1.3,-.02,1.3])F.box('plain',dark,x,y+1.12,-.22,.1,2.24,.09,{bevel:.01})
  F.sheet('pane',0xffffff,[-1.25,y+.05,-.22],[1.25,y+.05,-.22],[1.25,y+2.2,-.22],[-1.25,y+2.2,-.22]);F.room(-1.35,1.35,y,y+2.3,-.28,{depth:3.4,wall:0xb8a992,back:0x6b6254,floor:0x8b857a,ceiling:0xc6c2b6})
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)F.box('sheet',0xb4b5b0,-1.12+i*.3,y+1.0+j*.22,-1.9,.27,.19,.12,{near:true,bevel:.006})
  F.tube('zinc',0xb9bbb8,[[.1,y+.9,-.17],[.1,y+.9,-.1],[.1,y+1.35,-.1],[.1,y+1.35,-.17]],.026,{near:true,sides:6});F.box('sheet',0xc6c8c4,1.62,y+1.5,.05,.2,.34,.05,{near:true,bevel:.008})
  // canopy: folded sheet on a steel frame, tilted to the wall
  F.box('sheet',0x8d8175,.1,3.33,.93,4.4,.05,1.9,{rot:[-.07,0,0],bevel:.008});for(let i=0;i<22;i++)F.box('sheet',0x9a8e81,-2+i*.2,3.37,.93,.05,.04,1.88,{rot:[-.07,0,0],near:true,bevel:.006})
  F.run('sheet',0x6d645b,[[1.86,3.2],[1.9,3.2],[1.9,3.46],[1.86,3.46]],-2.12,2.32)
  for(const x of [-1.9,.1,2.1]){F.box('zinc',0x7f7a72,x,3.24,.95,.05,.09,1.8,{rot:[-.07,0,0],bevel:.006});F.tube('zinc',0x7f7a72,[[x,2.66,.05],[x,3.18,1.5]],.035,{near:true,sides:6})}
  F.stain('leaves',[-1.8,3.38,1.7],[1.9,3.38,1.7],[1.9,3.3,.2],[-1.8,3.3,.2])
  F.box('plain',0xe4e1d5,0,3.12,.6,.34,.09,.34,{near:true,bevel:.03})
  // landing and steps, walking down towards the hall
  F.box('cast',0xa8a49b,.2,y/2-.3,.87,3.6,y+.6,1.68,{bevel:.014,grid:1.2})
  for(let i=1;i<=5;i++){const h=y-i*.12;F.box('cast',i%2?0xaeaaa0:0xa39f96,-1.6-i*.3+.15,h/2-.3,.87,.3,h+.6,1.68,{bevel:.012})}
  // ramp away from the hall
  const R=[[2,.03],[2,1.71],[4,1.71],[6,1.58],[7.9,1.2],[7.9,.03]],end=.05,ry=x=>y+(end-y)*(x-2)/5.9
  const cut=8;for(let i=0;i<cut;i++){const x=2+5.9*i/cut,X=2+5.9*(i+1)/cut,b=q=>q<4?1.71:q<6?1.71-.065*(q-4):1.58-.2*(q-6);F.sheet('cast',0xb1ada3,[x,ry(x),b(x)-.14],[X,ry(X),b(X)-.14],[X,ry(X),.03],[x,ry(x),.03]);
   const lo=[[x,-.6,b(x)],[X,-.6,b(X)],[X,ry(X)+.16,b(X)],[x,ry(x)+.16,b(x)]];F.sheet('render',tan,...lo);F.sheet('render',0xc9b4a2,[x,ry(x)+.16,b(x)],[X,ry(X)+.16,b(X)],[X,ry(X)+.16,b(X)-.14],[x,ry(x)+.16,b(x)-.14]);F.sheet('render',tan,[X,ry(X),b(X)-.14],[x,ry(x),b(x)-.14],[x,ry(x)+.16,b(x)-.14],[X,ry(X)+.16,b(X)-.14])}
  F.box('render',tan,7.87,.0,.62,.1,.36,1.16,{bevel:.01})
  F.mark('foot2',2,6.5,-.2,.5,1.722)
  const rail=[[-3.2,.12,1.64],[-1.6,y,1.64],[2,y,1.64],[4,ry(4)+.1,1.64],[6,ry(6)+.1,1.51],[7.7,ry(7.7)+.1,1.17]]
  for(const h of [.95,.55])F.tube('sheet',0x3b3f3f,rail.map(([a,b,c])=>[a,b+h,c]),h>.6?.05:.035,{sides:8})
  for(let i=1;i<rail.length;i++){const [a,b]=[rail[i-1],rail[i]],n=max(1,round(hypot(b[0]-a[0],b[2]-a[2])/1.1));for(let k=i>1?1:0;k<=n;k++){const t=k/n,p=[0,1,2].map(q=>a[q]+(b[q]-a[q])*t);F.tube('sheet',0x3b3f3f,[[p[0],p[1]-.02,p[2]],[p[0],p[1]+.95,p[2]]],.04,{sides:6,caps:false})}}
 }
}

// Roof of the tower (Drone 425 s): black felt with a pale seam down the middle
// and five raised laps, square black flues, a few white pipes and one hatch.
// The band below it is one tan strip that follows the rounded corners.
export function towerRoof({kit,f,l,w,r,top}){
 const F=kit.frame(f.pt),Y=top+1.41,q={near:true},m=l/2,out=.2,s=12.9,path=[]
 const arc=(x,z,a)=>{for(let i=0;i<=8;i++){const t=(a+i/8)*PI/2;path.push([x+r*sin(t),z+r*cos(t)])}}
 // counter-clockwise from above, starting on the park side
 path.push([m-s,0],[m-s,out],[m+s,out],[m+s,0]);arc(l-r,-r,0);arc(l-r,r-w,1)
 path.push([m+s,-w],[m+s,-w-out],[m-s,-w-out],[m-s,-w]);arc(r,r-w,2);arc(r,-r,3)
 F.trim('render',tan,path,[[0,top],[0,Y],[-.3,Y],[-.3,top]],{closed:true,side:-1,grid:1.4})
 F.trim('sheet',0x26282a,path,[[.055,Y-.1],[.06,Y+.02],[-.12,Y+.06],[-.36,Y+.02],[-.36,Y-.02],[-.12,Y+.03],[.035,Y],[.035,Y-.1]],{closed:true,side:-1})
 const inset=x=>{const d=min(x,l-x);return d<r?r-Math.sqrt(max(0,r*r-(r-d)**2)):0},n=30
 for(let i=0;i<n;i++){
  const a=.1+(l-.2)*i/n,b=.1+(l-.2)*(i+1)/n,A=inset(a)+.1,B=inset(b)+.1,k=[0x17191b,0x1b1d1f,0x151719,0x1d1f20][(i*7)%4]
  F.sheet('bitumen',k,[a,Y,-A],[b,Y,-B],[b,Y,B-w],[a,Y,A-w],{grid:1.5})
 }
 F.sheet('bitumen',0x666a60,[.4,Y+.012,-w/2+.15],[l-.4,Y+.012,-w/2+.15],[l-.4,Y+.012,-w/2-.15],[.4,Y+.012,-w/2-.15],{grid:2})
 for(let i=0;i<5;i++){
  const x=(i+.5)*l/5;F.box('bitumen',0x2c2f32,x,Y+.02,-w/2,.16,.05,w-.8,{bevel:.012,grid:2})
  for(const [k,z] of [-w*.27,-w*.73].entries()){
   const u=x+(k?-.95:.8)+.3*sin(i*2+k),h=.95+.35*((i*3+k)%3)/2,c=0x222527
   F.box('bitumen',0x1a1c1e,u,Y+.1,z,.78,.2,.78,{bevel:.03});F.box('sheet',c,u,Y+h/2,z,.52,h,.52,{bevel:.01})
   for(const d of [-1,1])for(const e of [-1,1])F.box('sheet',c,u+d*.2,Y+h+.07,z+e*.2,.04,.14,.04,q)
   F.box('sheet',0x2d3033,u,Y+h+.16,z,.68,.05,.68,{bevel:.012});if((i+k)%2)F.box('sheet',c,u+.6,Y+h*.36,z+.1,.4,h*.72,.42,{bevel:.01})
  }
  for(const [dx,z,h] of [[1.9,-w*.16,.42],[2.15,-w*.43,.3],[-1.7,-w*.6,.46]])F.lathe(i%2?'plain':'sheet',i%2?0xdedcd4:0x3a3d3f,x+dx,Y-.02,z,[[.16,0],[.09,.06],[.06,.1],[.06,h],[.11,h+.02],[.11,h+.07],[.01,h+.12]],{near:true,sides:10})
 }
 F.box('sheet',0x5d6366,m+4.4,Y+.16,-w*.36,1.7,.32,1.15,{bevel:.02});F.box('sheet',0x6d7376,m+4.4,Y+.34,-w*.36,1.84,.05,1.29,{bevel:.015})
 for(const [x,z,h] of [[6.2,-w*.34,2.9],[l-7.4,-w*.62,2.4]]){F.tube('zinc',0x9a9d9b,[[x,Y,z],[x,Y+h,z]],.05,{sides:7});for(let i=0;i<6;i++)F.tube('zinc',0xb5b7b4,[[x-.42+i*.17,Y+h-.18,z-.28+.03*i],[x-.42+i*.17,Y+h-.18,z+.28-.03*i]],.014,q);F.tube('zinc',0xb5b7b4,[[x-.5,Y+h-.18,z],[x+.5,Y+h-.18,z]],.022,q)}
 for(const [x,z,k] of [[4,-5,2.6],[13,-11,3.2],[21,-4.4,2.4],[29,-12,3],[l-3.6,-6.5,2.2]])F.stain('pond',[x-k,Y+.014,z+k*.7],[x+k,Y+.014,z+k*.7],[x+k,Y+.014,z-k*.7],[x-k,Y+.014,z-k*.7])
}
// Roof of the ochre block behind its white attic: dark felt in laps, two white
// stair houses, a lean-to with a light, plastered flues with a dark foot.
export function ochreRoof({kit,side,ring,top}){
 const F=kit.frame(side.pt),q={near:true},wash=0xe4e1d8,felt=0x24272a,Y=top
 F.face('bitumen',felt,ring.map(([x,z])=>[x,Y,z]),{up:[0,1,0]})
 // laps a metre apart, cut at the outline
 for(let z=-1.1;z>-42;z-=1.05){
  const hit=[];ring.forEach(([a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];if((b>z)!==(d>z))hit.push(a+(z-b)*(c-a)/(d-b))});hit.sort((a,b)=>a-b)
  for(let i=1;i<hit.length;i+=2)if(hit[i]-hit[i-1]>1)F.box('bitumen',round(z*10)%3?0x2f3336:0x1c1f21,(hit[i]+hit[i-1])/2,Y+.004,z,hit[i]-hit[i-1]-.7,.014,.13,{bevel:0,open:'b'})
 }
 for(const [x,z,k] of [[3,-9,2.8],[9.5,-6,2.2],[-4.6,-11.5,2],[20,-9,2.6]])F.stain('pond',[x-k,Y+.014,z+k*.7],[x+k,Y+.014,z+k*.7],[x+k,Y+.014,z-k*.7],[x-k,Y+.014,z-k*.7])
 function house(x,z,w,d,h,tilt,door){
  F.box('render',wash,x,Y+h/2,z,w,h,d,{bevel:.012,grid:1.2,open:'b'});F.box('bitumen',0x1d1f21,x,Y+.12,z,w+.08,.24,d+.08,{bevel:.02,open:'b'})
  F.box('sheet',0x2f3235,x,Y+h+.08,z,w+.36,.2,d+.4,{bevel:.012,rot:[0,0,tilt]})
  const X=x+door*w/2,k=door<0?-1:1,D=[X+k*.02,z+d*.18]
  F.box('sheet',0x55504a,D[0],Y+1.05,D[1],.06,2.06,.86,{bevel:.008});F.box('sheet',0x3d3a37,D[0]+k*.03,Y+1.04,D[1],.03,1.94,.74,{bevel:.006});F.box('zinc',0xa9aba8,D[0]+k*.07,Y+1.02,D[1]-.28,.05,.03,.12,q)
  F.mark('runs2',x-w/2,x+w/2,Y+h-1.5,Y+h-.05,z+d/2,{tint:0xd0cec8})
 }
 house(-10.9,-3.1,3.1,3.4,2.35,.05,1);house(-.4,-6.2,3.6,3.2,2.6,-.06,1);house(20.6,-12.4,3.4,3.2,2.4,.05,-1)
 // lean-to with a small light, low plastered shaft
 F.box('render',0xcfc3ab,-5.7,Y+.7,-5.6,3.2,1.4,2.4,{bevel:.012,grid:1.2,open:'b'});F.box('sheet',0x34373a,-5.7,Y+1.5,-5.6,3.7,.12,2.9,{bevel:.012,rot:[.09,0,0]});F.window(-5.2,Y+.8,.8,.7,-4.4,{depth:.02,frame:0xe2e0d8,sill:false,room:false});F.box('plain',0x23272a,-5.2,Y+.8,-4.41,.7,.6,.02,{bevel:0})
 F.box('render',0xc9b592,4.6,Y+.55,-9.4,3.1,1.1,1.7,{bevel:.012,grid:1.2,open:'b'});F.box('cast',0x8e8a81,4.6,Y+1.14,-9.4,3.3,.09,1.9,{bevel:.015})
 F.box('render',wash,9.4,Y+.75,-7.8,.24,1.5,3.6,{bevel:.012,grid:1.2,open:'b'});F.box('render',wash,10.4,Y+.55,-9.5,2.2,1.1,.24,{bevel:.012,grid:1.2,open:'b'})
 for(const [i,[x,z]] of [[-8.6,-2.4],[-7.4,-3.7],[-8.2,-5.2],[-2.9,-2.3],[2.2,-2.6],[7.2,-3.2],[12,-4.4],[5.8,-14.2],[-3.6,-14.6],[16.8,-6.8],[24.2,-19]].entries()){
  const h=1.05+.35*((i*5)%3)/2,c=i%4===3?wash:0xcbb596
  F.box('bitumen',0x1d1f21,x,Y+.2,z,.74,.42,.74,{bevel:.02,open:'b'});F.box('render',c,x,Y+.3+h/2,z,.6,h,.6,{bevel:.012})
  for(const d of [-1,1])for(const e of [-1,1])F.box('render',c,x+d*.23,Y+h+.38,z+e*.23,.1,.18,.1,q)
  F.box('cast',0x99948a,x,Y+h+.5,z,.8,.07,.8,{bevel:.015})
 }
 for(const [x,z,h] of [[-6.4,-1.8,2.6],[8.4,-12,3]]){F.tube('zinc',0x9a9d9b,[[x,Y,z],[x,Y+h,z]],.045,{sides:7});F.tube('zinc',0xb5b7b4,[[x-.6,Y+h-.15,z],[x+.6,Y+h-.15,z]],.022,q);for(let i=0;i<7;i++)F.tube('zinc',0xb5b7b4,[[x-.55+i*.18,Y+h-.15,z-.26],[x-.55+i*.18,Y+h-.15,z+.26]],.013,q)}
}

export function ochreFront(options){return inTurns(null,ochreFrontSteps(options))}
export function* ochreFrontSteps({kit,side,w,top}){
 const F=kit.frame(side.pt),brick=0xcdb693,apron=0xbfa785,course=0xe2dfd6,low=-1,Z=.03
 const floors=[0,1,2,3].map(j=>3.438+j*2.952),bays=[-8.46,-2.82,2.82,8.46],wins=[-5.64,0,5.64,11.55]
 const holes=[]
 for(const y of floors){for(const x of bays)holes.push([x-1.62,x+1.62,y+.1,y+2.62,.75]);for(const x of wins)holes.push([x-.6,x+.6,y+.96,y+2.36,.14])}
 F.wall('brick',brick,-w/2,w/2,3.3,top-.6,Z,{holes})
 for(const [j,y] of floors.entries()){
  yield
  F.run('render',course,[[Z-.02,y-.17],[Z+.045,y-.17],[Z+.05,y+.075],[Z+.02,y+.09],[Z-.02,y+.09]],-w/2-.05,w/2+.05)
  for(let x=-w/2;x<w/2-.5;x+=5.2)F.mark('runs2',x,x+5.2,y-.85,y-.17,Z,{tint:0x9b8b74,flip:j%2>0})
  for(const [k,x] of wins.entries()){
   sashWindow(side,F,x,y+1.66,1.2,1.4,Z,{key:j*3+k*5,blind:[.98,0,.4,.98,.2,0,.6][(j*3+k*2)%7]})
   if((j+k*2)%5===1)F.condenser(x+(k%2?.2:-.15),y+.55,Z)
  }
  for(const [k,x] of bays.entries()){
   const closed=k===2&&j===1,b=Z-.75
   // back of the loggia: brick apron, a door and two lights, dark or white
   F.box('brick',apron,x+.5,y+.52,b+.05,2.24,.86,.1,{bevel:.005,open:'k'})
   const fr=(j+k)%3===0?0x4a4038:sash
   side.box(glass[(j+2*k)%5],x,y+1.36,b+.012,3.2,2.46,.02,2)
   F.box('plain',fr,x-1.08,y+1.36,b+.05,.09,2.5,.08,{bevel:0});F.box('plain',fr,x-1.56,y+1.36,b+.05,.1,2.5,.08,{bevel:0});F.box('plain',fr,x-.62,y+1.36,b+.05,.09,2.5,.08,{bevel:0})
   for(const q of [.5,1.56])F.box('plain',fr,x+q,y+1.76,b+.05,.09,1.7,.08,{bevel:0})
   F.box('plain',fr,x,y+2.57,b+.05,3.2,.1,.08,{bevel:0});F.box('plain',fr,x+.5,y+.98,b+.06,2.2,.09,.1,{bevel:0})
   if((j*2+k)%3===0)F.box('plain',0xd5d3ca,x+.02,y+2.05,b+.075,.92,1,.02,{bevel:0})
   if((j+k)%4===2)F.condenser(x-1.0,y+2.15,b+.02)
   F.face('render',0xc9c5bb,[[x-1.62,y+2.62,Z],[x+1.62,y+2.62,Z],[x+1.62,y+2.62,b],[x-1.62,y+2.62,b]],{up:[0,-1,0]})
   // precast balcony, one corner clipped, front slightly curved
   const path=[[x-1.95,Z],[x-1.95,Z+.55],[x-1.55,Z+1.02],[x-.75,Z+1.18],[x+.2,Z+1.12],[x+1.1,Z+1.04],[x+1.95,Z+1.12],[x+1.95,Z]]
   F.trim('render',course,path.map(([a,c])=>[a,c,0]),[[0,y-.2],[0,y+.2],[-.02,y+.22],[-.1,y+.22],[-.12,y+.2],[-.12,y+.06]],{side:-1})
   F.trim('render',course,path.map(([a,c])=>[a,c,0]),[[.015,y+.88],[.02,y+1.02],[0,y+1.04],[-.12,y+1.04],[-.14,y+1.02],[-.135,y+.88]],{side:-1})
   F.face('cast',0xada79b,path.map(([a,c])=>[a,y+.06,c]),{up:[0,1,0]});F.face('render',0xcac6bc,path.map(([a,c])=>[a,y-.2,c]),{up:[0,-1,0]})
   for(let i=1;i<path.length;i++){
    const [a,c]=path[i-1],[d,e]=path[i],l=hypot(d-a,e-c),n=max(1,round(l/.145)),turn=-Math.atan2(e-c,d-a)
    for(let m=0;m<n;m++){const t=(m+.5)/n,X=a+(d-a)*t,Q=c+(e-c)*t,nx=(e-c)/l*.06,nz=-(d-a)/l*.06
     F.box('render',course,X+nx,y+.55,Q+nz,.06,.66,.07,{bevel:0,rot:[0,turn,0],open:'bt'});F.box('render',course,X+nx,y+.42,Q+nz,.095,.2,.1,{near:true,bevel:0,rot:[0,turn,0]})}
   }
   F.mark('runs3',x-1.4,x+1.8,y-.18,y+.18,Z+1.19,{tint:0xb9b2a6})
   if(closed){
    const post=(a,c)=>F.box('plain',sash,a,y+1.86,c-.06,.07,1.64,.07,{bevel:.008})
    for(let i=1;i<path.length;i++){const [a,c]=path[i-1],[d,e]=path[i];F.sheet('pane',0xffffff,[a,y+1.04,c-.05],[d,y+1.04,e-.05],[d,y+2.68,e-.05],[a,y+2.68,c-.05]);post(d,e)}
    F.trim('plain',sash,path.map(([a,c])=>[a,c,0]),[[-.02,y+2.62],[-.02,y+2.74],[-.12,y+2.74],[-.12,y+2.62]],{side:-1})
   }else if((j*3+k)%4===1){
    F.tube('zinc',0xb9bbb6,[[x-1.5,y+2.2,Z+.7],[x+1.6,y+2.2,Z+.7]],.012,{near:true,sides:4})
    for(let i=0;i<5;i++)F.box('plain',[0xd9d6cc,0x8d9cae,0xb96b5e,0xe0dccf,0x6f7f76][i],x-1.1+i*.52,y+1.86,Z+.7,.42,.66,.02,{near:true,bevel:.004})
   }
  }
 }
 // Attic: white panels with open joints and black streaks.
 const N=8
 for(let i=0;i<N;i++){const a=-w/2-.2+(w+.4)*i/N,b=-w/2-.2+(w+.4)*(i+1)/N;F.box('render',i%3?0xdedcd6:0xd2d1cc,(a+b)/2,top+.02,.3,b-a-.02,1.5,.16,{rot:[.05,0,0],bevel:.012,grid:1.5});F.mark(['runs1','runs3','runs2'][i%3],a+.04,b-.04,top-.68,top+.76,.418,{tint:0xb8b8b8,flip:i%2>0})}
 F.run('sheet',0x7d8080,[[.16,top+.74],[.46,top+.76],[.47,top+.8],[.3,top+.84],[.14,top+.8]],-w/2-.25,w/2+.25)
 F.face('render',0xb9b7b0,[[-w/2,top-.7,Z],[w/2,top-.7,Z],[w/2,top-.7,.3],[-w/2,top-.7,.3]],{up:[0,-1,0]})
 // Ground floor: brick piers, dark shopfronts, papers and prints inside.
 const gap=Array.from({length:9},(_,i)=>[-w/2+.55+i*(w-.55)/9,-w/2+(i+1)*(w-.55)/9])
 F.wall('brick',brick,-w/2,w/2,low,3.3,Z,{holes:gap.map(([a,b])=>[a,b,.12,2.98,.3]),grid:1.4})
 for(const [i,[a,b]] of gap.entries()){
  F.window((a+b)/2,1.55,b-a,2.86,Z,{cols:i%3?3:2,rows:[.8],width:.055,depth:.3,frame:0x33373a,sillColor:0x55585a,room:{depth:2.4,wall:0x7e7a70,back:0x3c3b38,floor:0x5d564c}})
  if(i%2)F.mark(i%4===1?'papers':'poster'+(i%4+1),a+.1,a+(b-a)*.62,.35,2.1,Z-.23,{tint:0xf2f0ea})
 }
 F.run('cast',0x8d897f,[[Z,low],[Z+.05,low],[Z+.05,.09],[Z,.12]],-w/2,w/2);F.mark('tag1',-w/2+.02,-w/2+.55,.3,1.2,Z);F.mark('tag2',w/2-.6,w/2-.02,.4,1.3,Z)
 for(let x=-w/2,i=0;x<w/2-.2;x+=5.2,i++)F.mark(i%2?'foot1':'foot2',x,min(w/2,x+5.2),-.1,.7,Z+.001)
 for(const x of [-11.95,-.0+2.0,12.6])F.downpipe(x>12?w/2-.12:x,Z,.05,top-.7,{color:0x8b8b86,d:.1,step:2.9})
}
