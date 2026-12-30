// Café canopies in the middle of Bulevar Nesiba Malkića and the terraces along
// both of its sides. Sources: Walk01 634 to 710 s (September 2024) for colours,
// order, fabrics and furniture, Drone01 176 to 182 s for the plan (camera solved
// on the map outlines, about 1 to 3 m). Heights are estimated from people and
// chairs beside them. In the drone the south tent is blue, in the film teal; the
// film is the later one. All names are typeset here, no picture is used.
import {builder} from './centre-build.js'
import {shopKit} from './shopkit.js'
import {addFixture} from './fixture-lights.js'
import {bag,sheet,tube,valance,through,geometry,weave,steps} from './cloth.js'
const {PI,sin,cos,sqrt,abs,round,floor,max,min,hypot,atan2}=Math
const A=atan2(6.78,2.61),C=cos(A),S=sin(A)
export const at=(s,v)=>[94.635+s*C+v*S,-437.2+s*S-v*C]
const local=(x,z)=>[(x-94.635)*C+(z+437.2)*S,(x-94.635)*S-(z+437.2)*C]
export const mid=-2.5,half=6.1,deck=.2
// South to north: [from, to, kind, cloth]. One roof line, five owners.
export const row=[
 [47.3,52.7,'gable',0x0b5a58],
 [36.9,47.3,'round',0xa79d92],
 [25.9,36.9,'round',0xd6a52c],
 [1,24.9,'pergola',0xcdb7a0],
 [-13.6,0,'barrel',0xe6d3a4]
]
// The terrace in the grass, on its own deck.
export const garden={s0:-33.5,s1:-21.5,v0:-7.4,v1:1.6}
// The café between the mosque and Optika Centar.
export const south={s0:113.6,s1:124.8,v0:-5.6,v1:2.5}
export const inSouth=(s,v,e=0)=>s>=south.s0-e&&s<=south.s1+e&&v>=south.v0-e&&v<=south.v1+e
export const inRow=(s,v,e=0)=>s>=-13.6-e&&s<=52.7+e&&abs(v-mid)<=half+e
export const inGarden=(s,v,e=0)=>s>=garden.s0-e&&s<=garden.s1+e&&v>=garden.v0-e&&v<=garden.v1+e
const milk=0xf0efea,brown=0x5b3429,board=0x65432f,slat=0x3f4447,iron=0x232628
const beige=0xe9e2d1
export function boulevardTerraces(city){
 const {T,D,scene,ground}=city
 const b=builder(city,'Bulevar · terase kafića'),{poly,beam,pipe,front,point,base}=b
 let sk={ready:()=>false}
 try{sk=shopKit(city)}catch(e){console.error('[boulevard]',e)}
 D.arcadeBeds=[]
 const stop=(s,v,r)=>D.circles.push([...at(s,v),r])
 const line=(s0,v0,s1,v1,r=.3)=>{const n=max(1,Math.ceil(hypot(s1-s0,v1-v0)/(r*1.3)));for(let i=0;i<=n;i++)stop(s0+(s1-s0)*i/n,v0+(v1-v0)*i/n,r)}
 let y=0
 const P=(s,v,h)=>point(s,v,y+h)
 const box=(mat,s0,s1,v0,v1,h0,h1,col,skip='')=>front(s0,v0,0,-1,y).box(mat,0,s1-s0,h0,h1,v0-v1,0,col,skip)
 const quad=(mat,p,col)=>{poly(mat,p,col);poly(mat,[...p].reverse(),col)}
 const twin=(s,v,h,k=1)=>{const [x,z]=at(s,v);addFixture(scene,{x,y:y+h,z},0xffdfad,6.2,k)}
 const seat=(s,v,h,o)=>{const [x,z]=at(s,v);return sk.ready()&&sk.setting(x,y+h,z,A,o)}
 // Sewn cloth of all terraces: one mesh, both layers, the normals run through the folds.
 const sewn=bag()
 // A strip between two level lines along s, hung in folds of the given depth.
 const folded=(s0,s1,va,vb,h,n,depth,colours,shift=.0)=>sheet(sewn,(s,t)=>P(s,va+(vb-va)*t,h(va+(vb-va)*t)-depth*(.5-.5*cos((t*n+shift)*PI))-.012*sin((s-s0)/(s1-s0)*PI)),steps(s0,s1,4),steps(0,1,n*4),{paint:(i,j)=>colours[floor(j/4)%2],thick:.005})
 // A dark slatted bench with a back, the edge of two of the terraces.
 function bench(s,v,ns,nv,h,l=1.7){
  const F=front(s,v,ns,nv,y+h)
  for(const u of [-l/2+.12,l/2-.18])F.box('metal',u,u+.06,0,.42,-.42,-.05,iron,'k')
  for(let i=0;i<4;i++)F.box('wood',-l/2,l/2,.42,.46,-.1-i*.11-.09,-.1-i*.11,slat,'')
  for(let i=0;i<4;i++)F.box('wood',-l/2,l/2,.52+i*.115,.62+i*.115,-.06,-.02+.0*i,slat,'')
 }
 function trough(s,v,l,h,hedge=1){
  const [x,z]=at(s,v);box('wood',s-l/2,s+l/2,v-.27,v+.27,.02,.58,brown)
  for(const k of [.16,.3,.44])for(const q of [-1,1])box('metal',s-l/2-.01,s+l/2+.01,q>0?v+.27:v-.275,q>0?v+.275:v-.27,k,k+.012,0x3f241d)
  box('stone',s-l/2+.05,s+l/2-.05,v-.22,v+.22,.5,.6,0x33291f,'u')
  if(hedge)D.arcadeBeds.push([hedge===2?1:0,x,y+.6,z,h,s*3+v])
  stop(s,v,.34)
 }
 for(const [s0,s1,kind,cloth] of row){
  y=max(base(s0,mid),base(s1,mid))
  const L=s1-s0,v0=mid-half,v1=mid+half
  // Deck of brown boards with a pale edge towards the lanes.
  box('wood',s0,s1,v0,v1,-.5,deck-.03,0x8a6a45)
  for(let i=0,n=round(L/.29);i<n;i++)box('wood',s0+i*L/n,s0+(i+1)*L/n-.012,v0+.02,v1-.02,deck-.03,deck,[board,0x5d3b29,0x6e4a36][i*7%3],'u')
  if(kind==='gable'||kind==='round'){
   // Portal frames, a cloth that bends over the eave, a white rail and a valance.
   const ridge=kind==='gable'?4.25:4.05,n=round(L/3.6),eave=2.92
   const curve=[[0,ridge],[half*.5,ridge-.42],[half*.86,ridge-.76],[half*.955,ridge-.93],[half,eave-.1],[half+.03,2.5]]
   const bent=through(curve)
   for(const k of [-1,1]){
    const v=q=>mid+k*q
    // Between two frames the cloth sinks, most in the middle of the slope.
    sheet(sewn,(s,t)=>{const [q,h]=bent(t),sag=.065*abs(sin((s-s0)/L*n*PI))*sin(PI*min(1,t/.78))**2;return P(s,v(q),h-sag)},steps(s0,s1+(kind==='gable'?.05:0),n*8),steps(0,1,22),{hex:cloth,out:([,y,z])=>[0,1,-k*.8],thick:.006})
    beam('metal',P(s0,v(half+.05),2.5),P(s1,v(half+.05),2.5),.07,.07,milk)
    const drop=cloth===0xd6a52c?2.02:kind==='gable'?2.22:2.3
    {const m=round((L-.1)/.33);valance(sewn,u=>P(s0+.05+(L-.1)*u/m,v(half+.052),2.48),m,2.48-drop+.03,[0,0,-k],{hex:cloth,deep:.16,wave:.006,trim:cloth})}
    for(let i=0;i<=n;i++){
     const s=min(s1-.08,max(s0+.08,s0+L*i/n))
     for(const d of i&&i<n?[-.09,.09]:[0]){box('metal',s+d-.055,s+d+.055,min(v(half-.02),v(half-.15)),max(v(half-.02),v(half-.15)),0,2.5,milk,'u')}
     for(let j=1;j<4;j++)beam('metal',P(s,v(curve[j-1][0]),curve[j-1][1]-.07),P(s,v(curve[j][0]),curve[j][1]-.07),.07,.09,milk)
     stop(s,v(half-.08),.16)
    }
    // Black steel railing between the posts, closed boards at the teal end.
    if(kind==='gable'){
     for(let h=.2;h<1.95;h+=.19)box('wood',s0+.1,s1-.1,v(half-.1)-.03,v(half-.1)+.03,h<1?h:h,h+.18,h<1?0x3a3a38:0x45291f)
     line(s0,v(half),s1,v(half),.25)
    }else{
     for(const h of [.62,1.18])beam('metal',P(s0+.15,v(half-.2),h),P(s1-.15,v(half-.2),h),.05,.05,iron)
     for(let s=s0+.3;s<s1;s+=.9)beam('metal',P(s,v(half-.2),.2),P(s,v(half-.2),1.18),.04,.04,iron)
     line(s0,v(half-.1),s1,v(half-.1),.25)
    }
   }
   beam('metal',P(s0,mid,ridge+.03),P(s1,mid,ridge+.03),.12,.08,milk)
   if(kind==='gable'){
    // South front: gable cloth, boards left and right, a wide opening in the middle.
    const F=front(s1,mid-half,1,0,y),W=2*half
    // Gable cloth, laced to the frame: it bellies a little and folds at the lower corners.
    // Its upper edge runs through the same points as the roof, so no light falls between them.
    const edge=(q,t)=>{const [u,h]=bent(abs(q)),top=max(2.53,h);return F.at(half+(q<0?-u:u),2.5+(top-2.5)*t,.045+.05*sin(PI*t)*sin(PI*(q+1)/2)+.012*sin(q*26)*(1-t)*t)}
    sheet(sewn,edge,steps(-1,1,44),steps(0,1,8),{hex:cloth,out:[1,0,0],thick:.005})
    F.box('metal',0,W,2.42,2.54,-.05,.05,milk)
    for(const [u0,u1] of [[.1,4.1],[W-4.1,W-.1]]){
     F.box('metal',u0,u1,.02,1.02,-.05,.02,0x35373a);for(let h=1.04;h<2.4;h+=.19)F.box('wood',u0,u1,h,h+.17,-.05,.015,0x45291f)
     line(s1,mid-half+u0,s1,mid-half+u1,.25)
    }
    for(const u of [4.1,W-4.2])F.box('metal',u,u+.1,0,2.5,-.06,.04,milk)
    // Step in front of the entrance.
    F.box('stone',4.2,W-4.2,-.3,.1,.02,.5,0x8d8b84,'k')
   }
   // Tables in two rows on each side of an aisle.
   const m=max(1,floor((L-.8)/2.5))
   for(let i=0;i<m;i++)for(const v of [mid-3.9,mid-1.55,mid+1.55,mid+3.9])seat(s0+(i+.5)*L/m,v,deck,{style:kind==='gable'?'wood':'rattan',seats:4})
   for(let s=s0+L/4;s<s1;s+=L/2)twin(s,mid,2.7,1.25)
   if(cloth===0xd6a52c)for(const k of [-1,1]){
    const F=front(k>0?s0:s1,mid+k*(half+.07),0,k,y),w=L
    F.text('I ♥ AVENIJA',w*.5-1.55,w*.5+1.55,2.12,2.42,.012,{fg:'#3a2323',font:'900 {}px Arial'})
    for(const u of [1.6,w-3.4]){F.box('metal',u,u+1.8,2.08,2.44,0,.008,0x7c1f22,'k');F.text('Kiseljak',u+.1,u+1.7,2.12,2.4,.012,{fg:'#fff',font:'italic bold {}px Georgia'})}
    // Planters stand outside, in the lane (film 658 and 664 s).
    for(let i=0;i<4;i++)trough(s0+1.4+i*(L-2.8)/3,mid+k*(half+.62),1.15,1+.18*((i*3)%4),i%3===1?2:1)
   }
  }
  if(kind==='pergola'){
   // White posts with a round shoulder, sloping rails and folded cloth between them.
   const n=6,step=L/n,ridge=3.6,eave=2.75
   for(let i=0;i<=n;i++){
    const s=s0+.08+(L-.16)*i/n
    for(const k of [-1,1]){
     box('metal',s-.07,s+.07,min(mid+k*(half-.02),mid+k*(half-.16)),max(mid+k*(half-.02),mid+k*(half-.16)),0,eave-.15,milk,'u')
     pipe('metal',[P(s,mid+k*(half-.09),eave-.3),P(s,mid+k*(half-.12),eave-.08),P(s,mid+k*(half-.32),eave+.07),P(s,mid,ridge)],.075,milk)
     box('metal',s-.045,s+.045,mid+k*2.9-.045,mid+k*2.9+.045,deck,ridge-.45,milk,'u')
     stop(s,mid+k*(half-.09),.16);stop(s,mid+k*2.9,.1)
    }
   }
   for(const k of [-1,1])for(const q of [.02,.3,.6,.96])beam('metal',P(s0,mid+k*(half-.15)*q,ridge-(ridge-eave)*q+.05),P(s1,mid+k*(half-.15)*q,ridge-(ridge-eave)*q+.05),.09,.07,milk)
   for(let i=0;i<n;i++)for(const k of [-1,1]){
    // Every bay is drawn out to a different length, the rest hangs in folds.
    const open=[.95,.8,.95,.6,.9,1][(i+(k>0?0:2))%6],a=s0+i*step+.012,c=a+step-.024,m=14
    const folds=round(m*open),reach=folds/m*(half-.35),fall=v=>ridge-(ridge-eave)*abs(v-mid)/(half-.15)-.1
    folded(a,c,mid,mid+k*reach,fall,folds,.1,[0xc0a78f,cloth])
    // What is not drawn out hangs as a bundle at the last rail.
    if(folds<m)for(let j=0;j<3;j++)sheet(sewn,(s,t)=>P(s,mid+k*(reach+.02+.05*j+.022*sin(t*PI)),fall(mid+k*reach)-(.2+.03*j)*sin(t*PI*.5+.0)),steps(a,c,4),steps(0,1,5),{hex:j%2?cloth:0xc0a78f,out:[0,0,-k],thick:.012})
    // Beige valance with the name on the northern bays.
    if(i<3){const m=round((c-a)/.32);valance(sewn,u=>P(a+(c-a)*u/m,mid+k*half,2.63),m,.46,[0,0,-k],{hex:beige,deep:.1,wave:0,thick:.012,trim:0x7a5a44})}
    if(i===1){const F=front(k>0?s0+i*step:s0+(i+1)*step,mid+k*(half+.01),0,k,y);F.text('ĆEVABDŽINICA  ★★★  Bulevar',.3,step-.3,2.26,2.56,.012,{fg:'#4b2f2a',font:'italic bold {}px Georgia'})}
    if(i===0||i===2){const F=front(k>0?s0+i*step:s0+(i+1)*step,mid+k*(half+.01),0,k,y);F.text('Kiseljak',1,step-1,2.24,2.58,.012,{fg:'#a3242b',font:'italic bold {}px Georgia'})}
   }
   for(const k of [-1,1])for(let s=s0+1.1,i=0;s<s1-.7;s+=1.95,i++){if(i%5===4)continue;bench(s,mid+k*(half-.28),0,k,deck);line(s-.8,mid+k*(half-.3),s+.8,mid+k*(half-.3),.3)}
   for(let i=0;i<9;i++)for(const v of [mid-3.95,mid-1.5,mid+1.5,mid+3.95])if(!(abs(v-mid)<2&&i%4===2))seat(s0+1.6+i*2.6,v,deck,{style:'rattan',seats:4})
   // Twin ball lamps along the middle (film 689 s).
   for(const s of [s0+6.8,s0+17.2]){
    pipe('metal',[P(s,mid,deck),P(s,mid,2.9)],.045,iron);box('metal',s-.02,s+.02,mid-.28,mid+.28,2.86,2.92,iron)
    for(const k of [-1,1]){globe(s,mid+k*.28,3.07,.17);twin(s,mid+k*.28,3.05,1)}
    stop(s,mid,.14)
   }
   for(const s of [s0+2,s0+12,s1-2])twin(s,mid,2.6,1)
  }
  if(kind==='barrel'){
   // Cream barrel roof over gabion walls with white flower boxes, a lower lean-to north.
   const arc=t=>[mid+cos(t)*(half-.1),2.72+sin(t)*1.05],m=14,r0=s0+3.6
   sheet(sewn,(s,t)=>{const [q,h]=arc(t*PI);return P(s,q,h-.035*sin(PI*t)*abs(sin((s-r0)/(s1-r0)*2*PI)))},steps(r0,s1,16),steps(0,1,m*3),{paint:(i,j)=>floor(j/3)%2?0xe0cb9a:cloth,out:[0,1,0],thick:.006})
   for(const s of [r0,(r0+s1)/2,s1-.05]){
    for(let j=0;j<m;j++){const [q,h]=arc(j*PI/m),[u,g]=arc((j+1)*PI/m);beam('metal',P(s,q,h-.04),P(s,u,g-.04),.07,.07,milk)}
    for(const k of [-1,1]){box('metal',s-.06,s+.06,mid+k*(half-.1)-.06,mid+k*(half-.1)+.06,0,2.72,milk,'u');stop(s,mid+k*(half-.1),.15)}
   }
   for(const k of [-1,1]){const m=round((s1-r0)/.32);valance(sewn,u=>P(r0+(s1-r0)*u/m,mid+k*(half-.04),2.75),m,.35,[0,0,-k],{hex:cloth,deep:.24,wave:.008,thick:.006,trim:0xb99f68})}
   sheet(sewn,(s,v)=>{const t=(r0-s)/(r0-s0);return P(s,v,2.7-.42*t-.07*sin(PI*t)*(.6+.4*abs(sin((v-v0)/(2*half)*3*PI))))},steps(s0,r0,10),steps(v0+.1,v1-.1,24),{hex:0xcfc6b3,thick:.006})
   {const m=round(2*half/.32);valance(sewn,u=>P(s0-.01,v0+.1+(2*half-.2)*u/m,2.285),m,.2,[-1,0,0],{hex:0xcfc6b3,trim:0xa99a7e})}
   for(const k of [-1,1])box('metal',s0,s0+.1,mid+k*(half-.1)-.05,mid+k*(half-.1)+.05,0,2.3,milk,'u')
   // Stone cages with one dark slab, open where the two entrances are.
   const wall=(a,q,c,r)=>{gabion(a,q,c,r,1.22);line(a,q,c,r,.27)}
   for(const k of [-1,1]){
    const v=mid+k*(half+.05)
    wall(s0,v,s0+4.4,v);wall(s0+6,v,s1,v)
    const F=front(k>0?s0+6.8:s0+9.6,v+k*.2,0,k,y);F.box('stone',0,2.8,0,1.5,0,.05,0x34393a,'k')
    for(let i=0;i<9;i++){const u=s0+.7+i*1.42;if(u>s0+4.1&&u<s0+6.3)continue;const h=i%2?.62:.94;box('plaster',u-.27,u+.27,v+k*.36-.1,v+k*.36+.1,h,h+.17,0xf2f2ee);const [x,z]=at(u,v+k*.36);D.arcadeBeds.push([2,x,y+h+.17,z,.42,u*3])}
    for(let s=s0+1;s<s1;s+=2.9)if(s<s0+3.8||s>s0+7)box('wood',s-.95,s+.95,v-.14,v+.14,1.22,1.5,0x6d4230)
   }
   wall(s0,v0,s0,mid-1.2);wall(s0,mid+1.2,s0,v1)
   for(let i=0;i<4;i++)for(const v of [mid-4,mid-1.5,mid+1.5,mid+4])seat(s0+2.4+i*3,v,deck,{style:'wood',seats:4})
   for(const s of [s0+3,s0+9.5])twin(s,mid,2.8,1.2)
   const F=front(s1+.02,mid-half,1,0,y);F.box('metal',half-1.9,half+1.9,2.75,3.25,0,.05,0x2c2a29,'k')
  }
 }
 function globe(s,v,h,r){
  // The bag of the builder holds the same streams as those of cloth.js.
  let lamp=b.bags.get('globe');if(!lamp)b.bags.set('globe',lamp=bag())
  const o=P(s,v,h);sheet(lamp,(a,e)=>P(s+r*sin(e)*cos(a),v+r*sin(e)*sin(a),h-r*cos(e)),steps(0,2*PI,22),steps(0,PI,12),{hex:0xf6f3ea,out:p=>[p[0]-o[0],p[1]-o[1],p[2]-o[2]]})
 }
 // Wire basket full of broken stone, drawn as a rough face of tilted pieces.
 function gabion(s0,v0,s1,v1,h,pale=0){
  const L=hypot(s1-s0,v1-v0),ds=(s1-s0)/L,dv=(v1-v0)/L
  for(const k of [-1,1]){
   const F=front(k>0?s0+dv*.2:s1-dv*.2,k>0?v0-ds*.2:v1+ds*.2,k*dv,-k*ds,y)
   F.rect('stone',0,L,-.1,h,-.03,pale?0x8d8178:0x5e6060)
   const nx=floor(L/.17),ny=floor(h/.14)
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const e=(i*37+j*91+(k>0?5:0))%17/17,u=(i+.5)*L/nx+(e-.5)*.06,q=(j+.5)*h/ny,w=.075+.03*e,g=.06+.02*((i*13+j*7)%5)/5
    poly('stone',[F.at(u-w,q-g*.7,-.01),F.at(u+w*.4,q-g,.03*e),F.at(u+w,q+g*.4,-.01),F.at(u-w*.3,q+g,.045*(1-e))],(pale?[0xe2d8cd,0xc4b3a6,0xd5cbc2,0xa99a90]:[0x9d9f9b,0x7e827f,0xb4b3ab,0x6c706f])[(i*5+j*3)%4])
   }
   for(let u=0;u<=L;u+=.5)F.box('metal',u-.006,u+.006,0,h,.05,.062,0x9ba09f,'ku')
   for(let q=0;q<=h;q+=.305)F.box('metal',0,L,q-.006,q+.006,.05,.062,0x9ba09f,'k')
  }
  poly('stone',[[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>P((s0+s1)/2+i*(L/2*ds)+j*.2*-dv,(v0+v1)/2+i*(L/2*dv)+j*.2*ds,h)),0x828582)
 }
 // Strings of small warm bulbs under the cloth, the light of the evening terraces.
 for(const [s0,s1,kind] of row){
  y=base((s0+s1)/2,mid);const h=kind==='barrel'?2.85:2.72
  for(const v of [mid-half+.45,mid-half*.45,mid+half*.45,mid+half-.45]){
   beam('metal',P(s0+.3,v,h+.05),P(s1-.3,v,h+.05),.012,.012,iron)
   for(let s=s0+.7;s<s1-.4;s+=1.1)box('globe',s-.035,s+.035,v-.035,v+.035,h-.05,h+.03,0xffd890)
  }
 }
 // --- Terrace in the grass (film 694 to 710 s) ---------------------------------
 {
  const {s0,s1,v0,v1}=garden;y=base((s0+s1)/2,(v0+v1)/2)-.13
  box('wood',s0,s1,v0,v1,-.5,.19,0x935f45)
  for(let i=0,n=round((s1-s0)/.29);i<n;i++)box('wood',s0+i*(s1-s0)/n,s0+(i+1)*(s1-s0)/n-.012,v0+.02,v1-.02,.19,.22,[0x70493a,0x654132,0x7a5240][i*5%3],'u')
  const roofs=[[s0+.3,(s0+s1)/2-.15],[(s0+s1)/2+.15,s1-.3]]
  for(const [a,c] of roofs){
   for(const s of [a,c])for(const v of [v0+.25,mid-.4,v1-.25]){box('metal',s-.06,s+.06,v-.06,v+.06,0,2.75+(v1-v)*.03,0x3a4046,'u');stop(s,v,.13)}
   for(const v of [v0+.05,mid-.4,v1-.05])beam('metal',P(a-.35,v,2.85+(v1-v)*.03),P(c+.35,v,2.85+(v1-v)*.03),.09,.16,0x4b535a)
   for(const s of [a-.3,(a+c)/2,c+.3])beam('metal',P(s,v0-.25,3.14),P(s,v1+.25,2.86),.09,.14,0x4b535a)
   // Retractable cloth, two thirds drawn out.
   folded(a-.2,c+.2,v0+.2,v0+5.96,v=>3-(v-v0)*.03,16,.13,[0xd8c6a6,0xc9b697])
   twin((a+c)/2,(v0+v1)/2,2.6,1.3)
  }
  for(let s=s0+1.1;s<s1-.5;s+=1.9){bench(s,v1-.12,0,1,.22,1.8);line(s-.8,v1-.15,s+.8,v1-.15,.28);if(!(s>s0+4&&s<s0+7)){bench(s,v0+.12,0,-1,.22,1.8);line(s-.8,v0+.15,s+.8,v0+.15,.28)}}
  for(let v=v0+1.2;v<v1-.6;v+=1.9){bench(s0+.12,v,-1,0,.22,1.8);line(s0+.15,v-.8,s0+.15,v+.8,.28)}
  for(let v=v0+3.1;v<v1-.6;v+=1.9){bench(s1-.12,v,1,0,.22,1.8);line(s1-.15,v-.8,s1-.15,v+.8,.28)}
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)seat(s0+1.9+i*2.8,v0+1.8+j*2.7,.22,{style:i%2?'rattan':'wood',seats:4})
 }
 // --- Terraces on the east side ------------------------------------------------
 y=base(30,9)
 const umbrella=(s,v,colour,seats=4)=>{
  y=base(s,v);const [x,z]=at(s,v);stop(s,v,.13)
  if(sk.ready())sk.parasol(x,y,z,colour,A)
  for(const k of seats?[-1,1]:[])for(const q of [-1,1]){seat(s+k*1.15,v+q*1.15,0,{style:'wood',seats:4});stop(s+k*1.15,v+q*1.15,.55)}
  twin(s,v,2.3,.9)
 }
 // Three red ones in front of New Snack, green ones beside them, dark ones further on.
 for(const s of [1.6,5.6,9.6])umbrella(s,s>7?12.9:11.2,'red')
 for(const s of [15.4,19.4])for(const v of [11,15.2])umbrella(s,v,'green',v<12?4:4)
 // White tables with black chairs along the brown wall of plants, film 645 to 658 s.
 for(let i=0;i<9;i++){const s=24.6+i*2.25;y=base(s,9.6);seat(s,9.6,0,{style:'rattan',seats:4});stop(s,9.6,.55)}
 for(const [a,c] of [[23.6,33.8],[35.6,45.4]]){
  y=base((a+c)/2,11.3);box('plaster',a,c,10.95,11.95,-.3,.72,0x6b3d33);box('stone',a+.1,c-.1,11.05,11.85,.7,.735,0x3a2e23,'u')
  line(a,11.45,c,11.45,.5)
  for(let s=a+.6,i=0;s<c-.3;s+=.92,i++){const [x,z]=at(s,11.4+.15*(i%2));D.arcadeBeds.push([i%4===3?1:0,x,y+.73,z,i%4===3?.95:1.15+.45*((i*5)%7)/7,s*2])}
 }
 // Glazed dark pergola of the café behind the plants, by the yellow block.
 {
  y=base(33,14)
  for(const s of [24.6,28.6,32.6,36.6])for(const v of [12.6,16.4]){box('metal',s-.06,s+.06,v-.06,v+.06,0,2.8+(v>14?.35:0),0x33383c);stop(s,v,.12)}
  for(const s of [24.6,28.6,32.6,36.6])beam('metal',P(s,12.4,2.82),P(s,16.6,3.2),.1,.14,0x33383c)
  for(const v of [12.6,16.4])beam('metal',P(24.4,v,2.86+(v>14?.35:0)),P(36.8,v,2.86+(v>14?.35:0)),.1,.14,0x33383c)
  sheet(sewn,(s,t)=>P(s,12.5+4*t,2.93+.37*t-.05*sin(PI*t)*abs(sin((s-24.6)/4*PI))),steps(24.5,36.7,24),steps(0,1,8),{hex:0xbfb39e,thick:.006})
  for(let i=0;i<5;i++){y=base(26+i*2.3,14.4);seat(26+i*2.3,14.4,0,{style:'wood',seats:4});stop(26+i*2.3,14.4,.55)}
  y=base(33,14);for(const s of [27,31,35])twin(s,14.4,2.5,1)
 }
 // Canvas awnings of the low house: yellow barrel, dark green PAN, black market umbrella.
 function cloth(s0,s1,v0,v1,h0,h1,col,label,fg='#f4f1e6'){
  // v1 is the wall, v0 the free edge over the walk.
  sheet(sewn,(s,t)=>P(s,v0+(v1-v0)*t,h0+(h1-h0)*t-.09*sin(PI*t)*(.45+.55*sin(PI*(s-s0)/(s1-s0)))),steps(s0,s1,20),steps(0,1,12),{hex:col,thick:.006})
  {const m=round((s1-s0)/.31);valance(sewn,u=>P(s0+(s1-s0)*u/m,v0-.002,h0+.004),m,.32,[0,0,1],{hex:col,deep:.13,wave:.004,trim:fg==='#f4f1e6'?0xd9d2bf:col})}
  for(const s of [s0+.1,s1-.1]){box('metal',s-.04,s+.04,v0+.02,v0+.1,0,h0,0x2f3336);stop(s,v0+.06,.12);beam('metal',P(s,v0,h0-.03),P(s,v1,h1-.03),.05,.06,0x9ea2a0)}
  if(label){
   const n=hypot(v1-v0,h1-h0),q=(u,t)=>P(s1-u,v0+(v1-v0)*t,h0+(h1-h0)*t+.03)
   const F=front(s1,v0-.012,0,-1,y),w=s1-s0
   F.text(label,w/2-.9,w/2+.9,h0-.25,h0-.03,.01,{fg})
  }
 }
 y=base(64,12.5)
 // Quarter barrel on five hoops, with closed cheeks.
 const hoop=(t,r=1)=>[13.75-1.55*r*sin(t*PI/2),2.55+r*cos(t*PI/2)]
 sheet(sewn,(s,t)=>{const [q,h]=hoop(t,1-.022*sin(PI*t)*abs(sin((s-60.6)/6.8*4*PI)));return P(s,q,h)},steps(60.6,67.4,32),steps(0,1,21),{paint:(i,j)=>floor(j/3)%2?0xd9a640:0xe2b34e,out:[0,.7,.7],thick:.006})
 for(const [s,e] of [[60.6,-1],[67.4,1]])sheet(sewn,(r,t)=>{const [q,h]=hoop(t,r);return P(s+e*.012*sin(PI*r),q,h)},steps(0,1,4),steps(0,1,14),{hex:0xd9a640,out:[e,0,0],thick:.005})
 for(let i=0;i<5;i++)tube(sewn,steps(0,1,12).map(t=>{const [q,h]=hoop(t,.985);return P(60.63+i*1.685,q,h)}),.014,0xb9bcba,{sides:8})
 valance(sewn,u=>P(60.6+6.8*u/22,12.198,2.555),22,.34,[0,0,1],{hex:0xd9a640,trim:0xf0e2b8})
 y=base(77,11.5);cloth(74.2,81.6,9.9,14,2.6,3.15,0x173c33,'PAN')
 for(const s of [75.6,78,80.4]){seat(s,11.6,0,{style:'wood',seats:4});stop(s,11.6,.55)}
 twin(78,11.8,2.4,1.1)
 umbrella(70.6,12.2,'green',4);umbrella(49.5,11.6,'green',4);umbrella(45.8,13.1,'green',0)
 // --- Ćevabdžinica Bulevar in the west row, s -7.3 to .7 ------------------------
 {
  y=base(-3,-13.6)
  const s0=-6.9,s1=.7,v0=-14.05,v1=-11.1,F=front(s1,-14.02+.0,0,1,y)
  for(const s of [s0+.1,(s0+s1)/2,s1-.1]){box('metal',s-.05,s+.05,v1-.1,v1,0,2.75,iron,'u');stop(s,v1-.05,.12);beam('metal',P(s,v0,3.02),P(s,v1,2.78),.07,.12,iron)}
  beam('metal',P(s0,v1-.05,2.8),P(s1,v1-.05,2.8),.08,.14,iron)
  for(let i=0;i<=12;i++){const v=v0+.1+i*(v1-v0-.2)/12;beam('wood',P(s0,v,2.99-(v-v0)*.08),P(s1,v,2.99-(v-v0)*.08),.05,.09,0x5a3a2a)}
  const G=front(s0,v1+.01,0,1,y),w=s1-s0
  G.box('plaster',0,w,2.12,2.68,0,.03,0xe6dcc6)
  G.text('ĆEVABDŽINICA ★★★',.25,w*.55,2.2,2.6,.04,{fg:'#4a2a26',font:'900 {}px Arial'})
  G.text('Bulevar',w*.58,w-.3,2.16,2.64,.04,{fg:'#7a2c63',font:'italic bold {}px Georgia'})
  // Violet and turquoise letters on the dark board over the door, seen on bulevar.ba.
  const W=front(s0,-14.0,0,1,y);W.box('metal',.1,w-.1,3.05,3.65,0,.12,0x1f1c1f,'k')
  W.text('ĆEVABDŽINICA',.3,w*.56,3.13,3.57,.13,{fg:'#3fd0c6',font:'900 {}px Arial'});W.text('Bulevar',w*.6,w-.3,3.1,3.6,.13,{fg:'#b45ac8',font:'italic bold {}px Georgia'})
  for(let i=0;i<14;i++){const s=s0+.4+i*(w-.8)/13,h=2.55-.12*abs(sin(i*PI/4.5));beam('metal',P(s,v1-.35,2.8),P(s,v1-.35,h),.012,.012,iron);box('globe',s-.035,s+.035,v1-.385,v1-.315,h-.08,h,0xffe3a6)}
  for(let i=0;i<3;i++)seat(s0+1.3+i*2.5,-12.45,0,{style:'rattan',seats:4}),stop(s0+1.3+i*2.5,-12.45,.55)
  for(const s of [s0+.3,s1-.3])if(sk.ready()){const [x,z]=at(s,v1+.25);sk.cypress(x,y,z,1);stop(s,v1+.25,.28)}
  for(const s of [s0+2,s1-2])twin(s,-12.5,2.5,1.2)
  if(sk.ready()){const [x,z]=at(s1+.5,-11.4);sk.board(x,y,z,atan2(S,-C));stop(s1+.5,-11.4,.35)}
 }
 // The fenced pavilion opposite Magnolia is no longer standing (local report).
 // Keep the linden next to the former decking and leave the crossing open.
 if(city.kit?.has?.('tree_linden_a')){
  const s=south.s0-1.6,v=south.v0+1.2,[x,z]=at(s,v)
  scene.add(city.kit.field('tree_linden_a',[[x,ground(x,z)+.25,z,1.3,.6]],{near:[63,169],far:328,shadowFar:121,placed:true}).group)
  stop(s,v,.3)
 }
 // Raw concrete planters with thujas and creeping juniper, film 634 to 642 s.
 for(const [a,c,q,r,h,kinds] of [[51.4,53.1,7.4,9.2,.75,[1,0]],[56.2,58.3,7.2,9.4,.95,[0,0,0]]]){
  y=base((a+c)/2,(q+r)/2);box('stone',a,c,q,r,-.1,h,0xb7b2a5);box('stone',a+.12,c-.12,q+.12,r-.12,h-.02,h+.01,0x33291f,'u')
  for(const s of [a,(a+c)/2,c])line(s,q+.2,s,r-.2,.3)
  kinds.forEach((k,i)=>{const [x,z]=at(a+(i+.5)*(c-a)/kinds.length,(q+r)/2+.3*(i%2?1:-1));D.arcadeBeds.push([k,x,y+h,z,k?1.9:.8,a+i])})
 }
 // --- Furniture of the walk ----------------------------------------------------
 // Dark planters by the car park, steel notice board, bollards, bins, bicycle stands.
 const tub=(s,v)=>{y=base(s,v);box('wood',s-.42,s+.42,v-.42,v+.42,.05,.62,0x3a3d3f);box('stone',s-.36,s+.36,v-.36,v+.36,.58,.63,0x33291f,'u');const [x,z]=at(s,v);D.arcadeBeds.push([0,x,y+.6,z,.8+.3*abs(sin(s)),s]);stop(s,v,.5)}
 for(const [s,v] of [[-1.5,13],[-6,12.8],[-10.5,12.6],[-14.6,12.4]])tub(s,v)
 {
  y=base(-14.2,2.9);const F=front(-14.4,4.4,1,0,y)
  F.box('metal',0,1.05,.28,2.1,-.02,.02,0x4a4f55,'');for(const u of [0,1.05])F.box('metal',u-.03,u+.03,0,2.18,-.03,.03,0xb3b7b9,'u')
  line(-14.4,4.4,-14.4,5.4,.18)
 }
 function litter(s,v){
  y=base(s,v);const n=14
  for(let i=0;i<n;i++){const a=i*2*PI/n,c=(i+1)*2*PI/n,q=(t,r,h)=>P(s+cos(t)*r,v+sin(t)*r,h);poly('stone',[q(a,.23,0),q(c,.23,0),q(c,.25,.72),q(a,.25,.72)],0xd9d7cf);poly('metal',[q(a,.26,.72),q(c,.26,.72),q(c,.24,.9),q(a,.24,.9)],0x3b3f42)}
  stop(s,v,.27)
 }
 for(const [s,v] of [[53.9,-9.6],[24.4,8.2],[-14.4,7.6],[-9.6,-11.6],[13.4,-11.7],[33.6,-11.7],[57.2,8.5],[88.6,7.4],[-30,-9.9]])litter(s,v)
 function walkBench(s,v,ns,nv){
  y=base(s,v);const F=front(s,v,ns,nv,y)
  for(const u of [-.82,.76]){F.box('metal',u,u+.06,0,.44,-.44,0,iron,'');F.box('metal',u,u+.06,.44,.86,-.46,-.4,iron,'')}
  for(let i=0;i<5;i++)F.box('wood',-.9,.9,.44,.475,-.4+i*.082,-.33+i*.082,0x8a5a38,'');for(let i=0;i<3;i++)F.box('wood',-.9,.9,.53+i*.12,.62+i*.12,-.44,-.41,0x8a5a38,'')
  const t=[-nv,ns];for(const k of [-.6,0,.6])stop(s+t[0]*k,v+t[1]*k,.33)
 }
 for(const [s,v,k] of [[-4,8.9,-1],[-8.6,8.9,-1],[13.4,8.8,-1],[3.4,-11.9,1],[17.5,-12,1],[23,-12,1],[37,-12,1],[-20,-12.2,1],[-27,-12.4,1],[-34,-12.6,1]])walkBench(s,v,0,k)
 function stands(s,v,n){
  y=base(s,v)
  for(let i=0;i<n;i++){const a=s+i*.85;pipe('metal',[P(a,v-.38,0),P(a,v-.38,.7),P(a,v-.3,.8),P(a,v+.3,.8),P(a,v+.38,.7),P(a,v+.38,0)],.028,0xaeb3b5);stop(a,v-.2,.26);stop(a,v+.2,.26)}
 }
 stands(40.4,-12,4);stands(67.8,9.5,4)
 // Two rows of steel posts keep cars off the south square (film 634 s).
 for(const s of [55.4,57.3,59.2,61.1])for(const v of [-5.4,.5]){y=base(s,v);pipe('metal',[P(s,v,0),P(s,v,.62)],.045,0xb4b9bb);stop(s,v,.1)}
 // The west row of notice panels between the doors.
 for(const s of [6.2,25.3]){
  y=base(s,-12.6);const F=front(s,-12.55,0,1,y)
  F.box('metal',-.62,.62,.75,2,-.05,.05,0x37423e,'');F.box('stone',-.55,.55,.83,1.92,.05,.056,0xe9e6da,'k')
  for(const u of [-.56,.52])F.box('metal',u,u+.05,0,.75,-.03,.03,0x37423e,'u')
  for(let i=0;i<6;i++)F.box('plaster',-.48+(i%3)*.34,-.2+(i%3)*.34,i<3?1.42:.92,i<3?1.82:1.32,.056,.06,[0xc84b3f,0xf4f1e2,0x3f6da3,0xe6b13f,0xf4f1e2,0x5a8a4c][i],'k')
  line(s-.5,-12.55,s+.5,-12.55,.2)
 }
 try{sk.flush&&sk.flush()}catch(e){console.error('[boulevard]',e)}
 b.finish()
 {const o=new T.Mesh(geometry(T,sewn),weave(city));o.name='Bulevar · platno';o.castShadow=o.receiveShadow=true;b.root.add(o);o.updateMatrixWorld(true)}
 // The streamed town retains the other terraces. The revised batch has a different vertex count.
 for(const child of b.root.children)if(child.isMesh)child.userData.tiled=true
 // Read by the people of the town: walking lines, posts of the staff, share of taken seats.
 D.boulevardPaths=strolls;D.boulevardWaiters=waiters;D.boulevardEvening=evening
 return {root:b.root,height:floorAt}
}
// Level of the decks above the terrain, null beside them.
export function floorAt(x,z){
 if(x<60||x>150||z< -480||z> -300)return null
 const [s,v]=local(x,z)
 return inRow(s,v)?.284+deck+.01:inGarden(s,v)?.374:null
}
// Where people sit, walk up and serve, with the share of taken seats by hour. For
// the crowd (crowd.js reads the chairs of the kit; this adds the hours).
export const evening=h=>h<7||h>=24?0:h<9?.2:h<12?.45:h<16?.5:h<18?.65:h<22.5?.95:.5
export const waiters=[[10,-2.5],[31,-2.5],[42,-2.5],[-7,-2.5],[-27,-3],[5.6,8.9],[17.4,13.1],[-3,-11.9],[30,13],[78,10.2]].map(([s,v])=>at(s,v))
export const strolls=[[[96,6],[76,6.1],[54,6.05],[30,6.05],[4,6.1],[-14,6.4],[-18,9],[-24,13.4],[-50,13.4]],[[80,-9.6],[56,-9.9],[30,-10.2],[4,-10.2],[-14,-10.6],[-36,-10.6],[-50,-8.4]]].map(l=>l.map(q=>at(...q)))
