// Park and promenade elevations. Ground plans follow the local block edges.
// Heights are estimated from counted storeys, bay widths from the frontage.
export function streetElevations({box,loc,local,base,A,anchor}){
 const ivory=0xe8e5db, trim=0xf4f1e8, dark=0x35363b, rail=0x313438, buff=0xceac7d
 // p = station along this edge, r = projection towards the viewer.
 const edge=([x,z],[u,v])=>{
   const a=Math.atan2(v-z,u-x), c=Math.cos(a), s=Math.sin(a)
   return (p,r,y,w,d,h,col,material='stone')=>
     box(...local(x+c*p-s*r,z+s*p+c*r),y,w,d,h,col,material,a-A)
 }
 const glass=[0x45535c,0x677986,0x344047,0x617079,0x79858b]
 function window(b,p,r,y,w,h,i,frame=ivory,n=2){
   b(p,r,y,w,.104,h,frame)
   b(p,r+.063,y+.072,w-.144,.04,h-.144,glass[i%5],'glass')
   for(let j=1;j<n;j++)b(p+w*(j/n-.5),r+.092,y+.055,.054,.052,h-.11,frame)
   b(p,r+.04,y-.052,w+.12,.236,.057,0xbcbab1,'micro')
   if(i%7<3){
     const drop=h*[.31,.79,.53][i%7]
     b(p,r+.12,y+h-drop,w-.106,.036,drop,i%3===2?0xd1b09a:0xc3beb1)
     b(p,r+.13,y+h-drop,w-.092,.044,.046,0x88837d,'micro')
   }
 }
 function cooler(b,x,y){
   b(x,.562,y,.79,.335,.48,0xcac9bd)
   for(let k=0;k<5;k++)b(x-.09,.739,y+.076*k+.072,.49,.021,.035,0x545759,'micro')
   for(const k of [-1,1])b(x+.27*k,.535,y-.05,.045,.43,.055,rail,'micro')
 }
 // Walk01 07:54 to 08:35. Pale six-level slab, alternating enclosed and
 // open galleries, roll-down shades, turquoise and terracotta balcony panels.
 function apartments(a,e,north,index){
   const b=edge(a,e),w=Math.hypot(e[0]-a[0],e[1]-a[1])
   const courses=north?4:1, span=w/courses, ground=north?3.16:3.42,
     pitch=north?3:3.08, h=ground+5*pitch, wall=north?0xe6d3af:[0xdbc39d,0xe5d2b3,0xe0c08e][index]
   b(w/2,.14,-.26,w+.06,.482,ground+.26,0x968576,'render')
   b(w/2,.11,ground,w+.06,.53,h-ground,wall,'render')
   if(north){
     // Fill the extra upper level above the original five-level shell.
     b(w/2,-6.32,15.36,w+.08,12.64,h-15.36,wall,'render')
     b(w/2,-6.26,h,w+.19,13.26,.11,0x787772)
     b(2.72,-7.3,h+.08,5.42,6.1,1.54,dark)
     for(let i=0;i<22;i++)b(1.5+i*(w-3)/21,-12.72,h-2.18,1.45,.15,1.46,glass[i%5],'glass')
   }
   b(w/2,.31,h-.13,w+.29,.59,.19,0x807c72)
   b(w/2,.34,ground-.12,w+.25,.87,.16,ivory)
   for(let j=0;j<courses;j++){
     const start=j*span,mid=start+span/2
     b(mid,.46,-.23,2.69,.15,2.85,dark)
     window(b,mid,.59,.015,2.16,2.4,j+3,0x6a655b)
     b(mid,1.01,2.58,3.52,1.71,.175,0xcac1ad)
     for(const k of [-1,1])window(b,mid+span*.294*k,.45,.75,3.12,1.59,7+j+k,0x746d63,3)
     for(let level=0;level<5;level++){
       const y=ground+pitch*level, seed=level*13+j*29+index*43
       const x=mid+(j%2?-.17:.17)*span, enclosed=(seed%4!==1)&&level!==4
       for(const k of [-2,-1,0,1,2]){
         const p=mid+span*.188*k
         if(k===(j%2?-1:1))continue
         const width=k===0?1.64:2.1
         window(b,p,.438,y+.805,width,1.61,seed+k+4,trim,Math.abs(k)===2?3:2)
       }
       b(x,.415,y+.11,3.21,.1,2.73,0x44403c)
       b(x,.848,y,3.45,1.13,.154,ivory)
       b(x,1.315,y+.128,3.34,.148,.834,level===4&&j%2===0?0xb97150:ivory,'render')
       for(const k of [-1,1])b(x+1.635*k,.885,y,.127,1.04,pitch,0xd8c8b0,'render')
       if(enclosed){
         window(b,x,1.308,y+.99,3.17,1.81,seed+3,trim,4)
         if(north&&j===0&&level===1)b(x,1.397,y+1.09,3.01,.025,1.48,0x368887,'glass')
       }else{
         window(b,x,.57,y+.18,2.13,2.28,seed+2)
         b(x,1.374,y+1.079,3.19,.06,.058,rail)
         b(x,1.244,y+2.53,3.19,.16,.31,level===4?0xa94d3d:ivory)
       }
       if(seed%4===0)cooler(b,mid+(j%2?1:-1)*1.53,y+.31)
     }
     b(mid+(j%2?-1:1)*.17*span,.93,h-.062,3.58,1.22,.178,ivory)
   }
 }
 anchor('Park sjever',7.01)
 apartments([-24.87,-448.46],[40.95,-472.3],true,0)
 anchor('Park istok',6.98)
 const steps=[[25.81,-456.42,31.96,-438.93],[37.14,-440.73,43.95,-421.36],[48.78,-423.05,55.43,-404.12]]
 steps.forEach(([x,z,u,v],k)=>{
   apartments([x,z],[u,v],false,k)
   const f=edge([u,v],[u+4.84,v-1.7])
   f(2.56,.113,.03,5.16,.54,18.82,0xd5b888,'render')
   for(let i=0;i<5;i++){
     f(2.56,.412,3.42+i*3.08,5.19,.12,.092,ivory)
     window(f,2.14,.46,4.16+i*3.08,1.32,1.61,i+5)
   }
 })
 // The olive, the yellow and the low dark block are in boulevard-blocks.js.
 // Walk01 09:39. Charcoal shop plinth, two curved white balconies
 // with a thin black rail and a deep fascia. No residential tower here.
 anchor('trg',base(94.49,9.32))
 for(const y of [0,3.19]){
   const c=y?ivory:dark,h=y?6.34:3.19
   box(93.41,14.66,y-.21,13.54,10.63,h+.21,c,'render')
   box(101.22,15.72,y-.21,2.12,8.54,h+.21,c,'render')
 }
 const strip=(from,to,glazing)=>{
   const b=edge(loc(...from),loc(...to)),d=Math.hypot(to[0]-from[0],to[1]-from[1])
   b(d/2,-.54,-.1,d+.077,1.1,3.31,dark)
   b(d/2,-.77,3.18,d+.03,1.28,6.43,ivory,'render')
   for(let i=0;i<2;i++){
     const y=3.19+3.04*i
     b(d/2,-.034,y,d+.08,.241,2.89,0x665e56)
     if(glazing)for(let k=0;k<3;k++)window(b,d*(k+.5)/3,.15,y+.126,d/3-.13,2.39,4)
     b(d/2,.46,y,d+.06,1.13,.148,0xcac8bc)
     b(d/2,.925,y,d+.072,.187,.958,ivory,'render')
     for(const h of [.978,1.145])b(d/2,.984,y+h,d+.03,.06,.057,rail)
     if(glazing)for(let k=0;k<=6;k++)b(d*k/6,.976,y+.91,.042,.043,.26,rail)
   }
   b(d/2,.46,9.242,d+.078,1.18,.694,ivory,'render')
   b(d/2,.49,9.932,d+.07,1.23,.067,rail)
 }
 strip([88.39,9.32],[93.24,9.32],true)
 strip([95.03,9.32],[100.18,9.32],true)
 let prev=[100.18,9.32]
 for(let i=1;i<=10;i++){
   const a=i*Math.PI/20,next=[100.18+2.1*Math.sin(a),11.42-2.1*Math.cos(a)]
   strip(prev,next,false)
   prev=next
 }
 strip(prev,[102.28,14.36],true)
 for(const s of [87.5,94.12]){
   box(s,8.87,3.19,1.79,1.21,6.795,ivory,'render')
   for(const y of [3.99,7.03])box(s,8.224,y,.91,.113,1.26,0x425158,'glass')
 }
 for(const s of [88.39,93.24,95.03])box(s,8.853,3.15,.21,1.22,6.26,ivory,'render')
 // The end towards the passage was one bare charcoal face and stood pitch black in its own shadow.
 // Render over a stone plinth, a shop window, a door, a light and the frame of a poster (estimated).
 {
  const f=edge(loc(86.64,19.98),loc(86.64,9.35)),L=10.63
  f(L/2,.03,-.2,L,.06,3.36,0xc9bda9,'render');f(L/2,.05,-.2,L,.1,.62,0x8d8478);f(L/2,.07,3.02,L+.06,.16,.16,0xa79c8c)
  window(f,3.6,.06,.5,3.4,2.05,1,rail,3);window(f,8.4,.06,.5,2.2,2.05,4,rail,2)
  f(6.4,.08,-.05,1.12,.1,2.6,rail);f(6.4,.14,.06,.92,.04,2.36,0x59676f,'glass');f(6.4,.16,.85,.92,.04,.05,rail,'micro');f(6.76,.2,.95,.04,.06,.4,0xb9bbbb,'micro')
  f(6.4,.3,-.12,1.5,.6,.1,0x9b9387)
  for(const p of [1.2,9.9]){f(p,.13,2.3,.16,.14,.24,rail);f(p,.21,2.33,.1,.04,.16,0xffe7b5,'glow')}
  f(.62,.07,1.15,.62,.05,.9,0xd8d5cc);f(.62,.1,1.2,.54,.02,.8,0x7d8f99)
 }
 const side=edge(loc(102.28,14.36),loc(102.28,20))
 side(2.82,.06,.01,5.63,.24,3.14,dark)
 side(2.82,.05,3.15,5.67,.24,6.8,ivory,'render')
 for(let i=0;i<3;i++)window(side,2.78,.23,.924+i*3,3.46,1.62,i+3,i?ivory:rail,3)
 box(93.41,14.62,9.49,13.54,10.56,.21,0x919189)
 box(101.22,15.72,9.49,2.12,8.54,.21,0x919189)
 // Infill beneath the arc without leaving a square roof corner over it.
 for(let k=0;k<10;k++){
   const d=2.1*Math.sqrt(1-((k+.5)/10)**2)
   box(100.18+.21*(k+.5),11.42-d/2,0,.211,d,9.59,0x837f78)
 }
}
