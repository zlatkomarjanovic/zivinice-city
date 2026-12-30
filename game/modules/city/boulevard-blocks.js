// The three buildings opposite the café canopies: the olive block with New Snack
// (way 238965718), the yellow brick block (198669899) and the low dark house behind
// the ŽIVINICE sign (238964246). Ground plans are the map outlines, storeys and
// colours are read from Walk01 634 to 685 s and Drone01 176 to 182 s. Heights are
// counted storeys times an estimated 2.85 m, balcony positions away from the
// boulevard are an estimate. Before: grey baked shells with a painted front, and
// an eighteen metre tower on the low house.
import {builder,litTone} from './centre-build.js'
import {replaced} from './sebilj-site.js'
const {hypot,floor,round,max,min,PI}=Math
const white=0xe9e9e4,film=0x2a3338,dark=0x2f3133
const styles={
 238965718:{levels:5,wall:0xd8d2c6,mat:'brick',band:0x65634b,panel:0x6c6a50,panel2:0x8a805a,end:0x77755c,base:0x62795a,cap:0x5f5d4a,frame:white},
 198669899:{levels:5,wall:0xe9dcc0,mat:'brick',band:0xc4ad80,panel:0xc4cbd4,panel2:0xdfe0dc,end:0xdedbd0,base:0xb59c74,cap:0xb9b7ae,frame:white},
 238964246:{levels:1,low:true}
}
// Outline in promenade metres, counter-clockwise, so every wall looks outwards.
export function ring(p){
 const a=p.reduce((k,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return k+x*v-u*y},0)
 return a<0?[...p].reverse():p
}
export function boulevardBlocks(city){
 const b=builder(city,'Bulevar · zgrade uz istočnu stranu'),{poly,base}=b
 let seed=2207
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const roofAt=(p,y,col)=>poly('plaster',p.map(([s,v])=>b.point(s,v,y)),col)
 // Pane, frame and an often half closed blind.
 function pane(F,u0,u1,h0,h1,d,{n=2,frame=white,blind=0}={}){
  const f=.055,lit=h1-h0>.7?F.evening((u0+u1)/2,h0,d):''
  F.rect(lit||'film',u0,u1,h0,h1,d,lit?litTone:film)
  // Curtains at both sides of a bright room.
  if(lit==='litA'){const w=(u1-u0)*(.14+.1*Math.abs(Math.sin(u0*7+h0)));F.rect('litB',u0+f,u0+w,h0+f,h1-f,d+.02,litTone);F.rect('litB',u1-w,u1-f,h0+f,h1-f,d+.02,litTone)}
  F.box('metal',u0,u1,h1-f,h1,d,d+.05,frame,'k');F.box('metal',u0,u1,h0,h0+f,d,d+.05,frame,'k')
  for(let i=0;i<=n;i++){const u=u0+(u1-u0-f)*i/n;F.box('metal',u,u+f,h0+f,h1-f,d,d+.05,frame,'ktu')}
  if(blind>.02)F.rect('plaster',u0+f,u1-f,h1-f-(h1-h0-2*f)*blind,h1-f,d+.03,[0xd9d3c4,0xa89f8d,0xcfc7b4][floor(rnd()*3)])
 }
 function cooler(F,u,h){
  F.box('metal',u-.4,u+.4,h,h+.52,.08,.4,0xd3d3cd,'k');F.rect('film',u-.32,u+.06,h+.08,h+.44,.405,0x4a4d4f)
 }
 for(const [id,{outline}] of replaced){
  const st=styles[id];if(!st||!outline)continue
  const p=ring(outline),n=p.length,y=base(...p.reduce((q,r)=>r[1]<q[1]?r:q))
  if(st.low){lowHouse(p,y);continue}
  const g0=3.25,step=2.85,top=g0+st.levels*step
  for(let e=0;e<n;e++){
   const [s,v]=p[e],[t,w]=p[(e+1)%n],L=hypot(t-s,w-v)
   if(L<.05)continue
   const ns=(w-v)/L,nv=-(t-s)/L,F=b.front(s,v,ns,nv,y)
   const street=max(v,w)<20,narrow=L<2.4,near=min(v,w)<45
   // End walls to the boulevard are plain render, the long ones brick with bands.
   const plain=street&&L>4&&L<5.5||narrow,mat=plain?'plaster':st.mat,col=plain?st.end:st.wall
   const bays=narrow?0:max(1,round(L/3.05)),w1=L/max(1,bays),holes=[]
   const kind=Array.from({length:bays},(_,i)=>street&&id===238965718&&plain?'loggia':L>5&&(i+e)%3===1||L>4.2&&L<5.6&&!street?'loggia':'window')
   for(let l=0;l<st.levels;l++)for(let i=0;i<bays;i++){
    const m=(i+.5)*w1,h=g0+l*step
    if(kind[i]==='loggia')holes.push({u0:m-min(1.35,w1/2-.2),u1:m+min(1.35,w1/2-.2),h0:h+.12,h1:h+2.45,i,l,kind:1})
    else holes.push({u0:m-.72,u1:m+.72,h0:h+.95,h1:h+2.35,i,l})
   }
   F.wall(mat,[[0,g0],[L,g0],[L,top],[0,top]],0,col,near?holes:[],.18,st.end)
   if(!near)for(const q of holes){const lit=F.evening((q.u0+q.u1)/2,q.h0);F.rect(lit||'film',q.u0,q.u1,q.h0,q.h1,.02,lit?litTone:film)}
   else for(const q of holes){
    const blind=rnd()<.45?.2+.7*rnd():0
    if(!q.kind){pane(F,q.u0,q.u1,q.h0,q.h1,-.12,{frame:st.frame,blind});F.box('stone',q.u0-.05,q.u1+.05,q.h0-.05,q.h0,-.02,.07,0xcfcabd,'k');if(rnd()<.16)cooler(F,q.u1+.5>L-.4?q.u0-.5:q.u1+.5,q.h0-.1);continue}
    const a=q.u0-.12,c=q.u1+.12,h=q.h0-.12,o=1.15,shade=rnd()<.24?st.panel2:st.panel
    F.box('plaster',a,c,h-.08,h+.1,0,o,0xb9b5a8,'k')
    if(id===198669899){
     // Precast railing with upright slats, pale blue in the film.
     F.box('plaster',a,c,h+.92,h+1.06,o-.12,o,shade);for(let u=a+.05;u<c-.08;u+=.17)F.box('plaster',u,u+.07,h+.1,h+.92,o-.1,o-.03,shade,'ktu')
     for(const u of [a,c-.1])F.box('plaster',u,u+.1,h+.1,h+1.06,0,o,shade,'ku')
    }else{F.box('plaster',a,c,h+.1,h+1.02,o-.1,o,shade);for(const u of [a,c-.1])F.box('plaster',u,u+.1,h+.1,h+1.02,0,o-.1,shade,'ku')}
    if(rnd()<.55){
     // Glazed in by the tenants.
     pane(F,a+.02,c-.02,h+1.03,h+2.5,o-.09,{n:4,frame:rnd()<.8?white:0x5a5148,blind:rnd()<.4?.25+.4*rnd():0})
     for(const u of [a+.02,c-.05])F.box('metal',u,u+.03,h+1.03,h+2.5,0,o-.09,white,'k')
    }else pane(F,q.u0,q.u1,q.h0,q.h1,-.16,{n:3,frame:st.frame,blind})
    if(q.l===st.levels-1)F.box('plaster',a-.05,c+.05,h+2.52,h+2.66,0,o+.1,st.cap,'k')
   }
   // Storey bands and the deep olive or pale parapet with its overhang.
   if(near)for(let l=0;l<=st.levels;l++)F.box('plaster',-.03,L+.03,g0+l*step-.1,g0+l*step+.1,0,.05,st.band,'k')
   F.box('plaster',-.4,L+.4,top+.08,top+.95,-.3,.42,st.cap,'')
   if(near)F.box('metal',-.42,L+.42,top+.95,top+1,-.32,.46,0x5d5c56,'k')
   // Ground floor: painted plinth with doors, small windows and shops.
   const gh=[]
   if(!narrow&&near)for(let i=0;i<bays;i++){const m=(i+.5)*w1,door=(i+e)%3===0;gh.push(door?{u0:m-.75,u1:m+.75,h0:.1,h1:2.35,door}:{u0:m-1,u1:m+1,h0:.95,h1:2.35})}
   const shop=street&&(id===238965718?s<7&&L>4.5&&L<5:L>12)
   F.wall('plaster',[[0,-.8],[L,-.8],[L,g0],[0,g0]],0,v+w<62&&id===238965718?(v+w<29?0xa3305a:st.base):near?0xa79a86:0xb5ab98,shop?[]:gh,.16)
   if(!shop)for(const q of gh)pane(F,q.u0,q.u1,q.h0,q.h1,-.1,{n:q.door?2:3,frame:q.door?0x55504a:white,blind:!q.door&&rnd()<.4?.5:0})
  }
  roofAt(p,y+top+.3,0x7d7a74)
  // Stair heads, chimneys and dishes on the flat roof.
  for(let i=0;i<9;i++){
   const v=22+i*8.6,s=(p[0][0]+(id===238965718?3:0))
   const c=id===238965718?7+((i*37)%5)-2:46+((i*37)%5)-2
   const F=b.front(c,v,0,-1,y+top)
   F.box('plaster',-1.1,1.1,.3,i%3?1.25:2.5,-.9,.9,i%3?0x9c968a:0xb4ada0,'u')
   F.box('metal',-1.25,1.25,i%3?1.25:2.5,i%3?1.33:2.58,-1.05,1.05,0x5b5a56,'')
  }
 }
 // Two storeys, dark render and brown timber windows to the south, a white part with
 // a yellow barrel awning to the north. The awnings are in boulevard-terraces.js.
 function lowHouse(p,y){
  const n=p.length,g0=3.35,top=6.6
  for(let e=0;e<n;e++){
   const [s,v]=p[e],[t,w]=p[(e+1)%n],L=hypot(t-s,w-v),ns=(w-v)/L,nv=-(t-s)/L,F=b.front(s,v,ns,nv,y)
   const pale=max(s,t)<70&&min(v,w)<20,col=pale?0xd9d6cd:0x4a4b4c,street=max(v,w)<18.5&&L>3
   const bays=L<2.6?0:max(1,round(L/3.4)),w1=L/max(1,bays),up=[],down=[]
   for(let i=0;i<bays;i++){
    const m=(i+.5)*w1,a=min(1.35,w1/2-.22)
    up.push({u0:m-a,u1:m+a,h0:g0+.75,h1:g0+2.5})
    const arch=street&&!pale&&i===0
    down.push(arch?{u0:m-a,u1:m+a,h0:.15,h1:2.75,arch:.9}:{u0:m-a,u1:m+a,h0:street?.12:1,h1:2.6})
   }
   F.wall('plaster',[[0,g0],[L,g0],[L,top],[0,top]],0,col,up,.14,0x3a3532)
   F.wall('plaster',[[0,-.8],[L,-.8],[L,g0],[0,g0]],0,street?pale?0xc9c4b8:0x5a5552:0x8d887f,down,.16)
   for(const q of up)pane(F,q.u0,q.u1,q.h0,q.h1,-.1,{n:4,frame:pale?0x6a5138:0x59402c,blind:rnd()<.3?.4:0})
   for(const q of down)F.window(q,{d:-.1,f:.07,col:q.arch?white:0xd9d8d2,cols:[(q.u0+q.u1)/2],rows:q.arch?[1.9]:[2.05],shade:street?0x3a3a36:film})
   F.box('plaster',-.04,L+.04,g0-.14,g0+.16,0,.07,pale?0xe4e1d8:0x3b3c3d,'k')
   // Leaning dark fascia around the flat roof.
   const out=street?.75:.25,A=F.at(-out*.0,top-.05,.02),B=F.at(L,top-.05,.02),C=F.at(L,top+1.5,-.35),D=F.at(0,top+1.5,-.35)
   poly('plaster',[A,B,C,D],pale?0xc9c6bd:0x3c3d3f)
   F.box('metal',-.02,L+.02,top+1.48,top+1.56,-.6,-.3,0x6c6d6d,'')
   if(street)F.lamp(L/2,2.6,.5)
  }
  roofAt(p,y+top+1.1,0x6f6b66)
  for(const [s,v] of [[64,20],[66,27],[73,24],[77,22],[78,30],[63,33],[70,31]]){
   const F=b.front(s,v,0,-1,y+top+1.1)
   F.box('metal',-.8,.8,0,.45,-.8,.8,0xb9b6ad,'u');F.box('film',-.7,.7,.45,.5,-.7,.7,0x8fa0a8,'u')
  }
 }
 b.finish()
 return b
}
