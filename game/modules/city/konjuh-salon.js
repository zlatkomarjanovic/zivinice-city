// Furniture salon of the Konjuh works beside the gate, block 944706657. Seen from the
// street in Walk01 seconds 1780 to 1828: a low dark pavilion, glazed over its full length,
// under a sheet metal canopy with yellow bands; a steel fence with the sign of the salon
// before it. Of the letters on the roof only TESY can be read, the others are left out.
import {plate,GATE} from './konjuh-gate.js'
const {sin,cos,atan2,hypot,PI,round}=Math
export const SALON=944706657
// Frame: origin in the middle of the street front, u to the gate's right, v to the street.
export const FRONT=[-297.725,-359.535,GATE[2]+.0026],WIDE=28.1,DEEP=22.3
export const FENCE=[[14.9,1.15],[31.5,1.15]],DOOR=-6.2
const post=2.35
export function salonBarrier(point){
 const [[a,v],[b]]=FENCE,list=[]
 for(let u=a;u<=b+.01;u+=.6)list.push([...point(u,v),.24])
 return list
}
export function konjuhSalon(city,section,F,view){
 const {T,ground}=city,S=section(F,'Konjuh · salon namještaja',230),{add:put,block,metal,fine,pipe,finish,group,pad}=S
 const glass=city.pbr?.get?.('glass_dark',{side:T.DoubleSide}),pane=(c,u,y,v,w,h,d)=>glass?put(glass,0xffffff,u,y,v,w,h,d,0,0,0,true):S.pane(c,u,y,v,w,h,d)
 const base=ground(F.x,F.z),W=WIDE,D=DEEP,wall=0x3b4246,band=0x50565a,frame=0x24282a,black=0x141617,yellow=0xc9a81d,sheet=0x8f979b,roof=0xb3babf
 const low=Math.min(...[-1,1].flatMap(s=>[0,-D].map(v=>ground(...F.point(s*W/2,v)))))-base-.2
 // Plinth of washed concrete, dark body behind the glass, parapet and light roof.
 block(0x8c877c,0,low,-D/2,W,.36-low,D);block(wall,0,.36,-D/2-.2,W-.1,4.2,D-.5);block(roof,0,4.5,-D/2,W-.3,.06,D-.4)
 for(const s of [-1,1]){block(wall,s*(W/2-.08),.36,-D/2,.16,4.24,D);metal(sheet,s*(W/2-.02),4.5,-D/2,.22,.13,D+.1)}
 block(wall,0,.36,-D+.08,W,4.24,.16);metal(sheet,0,4.5,-D,W+.1,.13,.22)
 // Shop windows: fourteen bays with an upper light, one of them the entrance.
 const n=14,w=W/n
 block(band,0,3.42,.02,W,1.1,.14)
 for(let i=0;i<n;i++){
  const u=-W/2+w*(i+.5),door=Math.abs(u-DOOR)<w/2
  pane(0x5c686a,u,.42,-.02,w-.1,2.28,.03);pane(0x657275,u,2.78,-.02,w-.1,.62,.03)
  metal(frame,u-w/2,.36,.03,.1,3.08,.14);metal(frame,u,2.68,.03,w,.1,.12);metal(frame,u,.36,.03,w,.07,.12);metal(frame,u,3.36,.03,w,.08,.12)
  if(door){metal(frame,u,.42,.03,.07,2.26,.12);for(const s of [-.12,.12])fine(0xaeb3b5,u+s,1.1,.12,.03,.9,.04)}
  // White goods stand behind the glass of the first windows.
  else if(i>7)for(let k=0;k<2;k++)block(0xbfc2bf,u-.45+k*.9,.42,-.032,.62,.86+.5*((i*3+k)%2),.012)
 }
 metal(frame,W/2,.36,.03,.12,3.08,.16)
 // Landing of two granite steps at the entrance.
 block(0x85847e,DOOR,low,.85,4.4,.2-low,1.7);block(0x908f89,DOOR,.2,.62,3.6,.16,1.24)
 // Canopy: ribbed sheet, black below, a yellow band between every second frame.
 const out=2.3,tilt=.13,len=out/cos(tilt),mid=out/2+.05,y=3.98
 metal(black,0,y+out*Math.tan(tilt)/2-.03,mid,W+.5,.06,len,0,-tilt)
 for(let i=0;i<Math.floor((W+.4)/.2);i++)fine(0x202324,-W/2-.15+i*.2,y+out*Math.tan(tilt)/2-.055,mid,.06,.03,len-.05,0,-tilt)
 for(let i=0;i<6;i++){const u=-W/2+2.4+i*4.66;metal(yellow,u,y+out*Math.tan(tilt)/2-.068,mid,.62,.03,len-.04,0,-tilt);for(const k of [-.2,0,.2])fine(0xa88b16,u+k,y+out*Math.tan(tilt)/2-.08,mid,.03,.02,len-.06,0,-tilt)}
 const e=out+.08;metal(sheet,0,4.24,e,W+.56,.5,.04)
 for(let i=0;i<=round((W+.5)/.22);i++)fine(0x7a8286,-W/2-.25+i*.22,4.25,e+.03,.05,.48,.03)
 metal(roof,0,4.62,e/2-.02,W+.5,.05,e+.1)
 for(const s of [-1,1])metal(sheet,s*(W/2+.26),4.15,e/2,.04,.55,e)
 // Wall towards the fence with its high ribbon windows.
 for(const v of [-4.2,-8.6,-13]){pane(0x5c6a70,W/2+.01,2.1,v,.03,1.15,3.3);for(const h of [2.06,3.24])metal(frame,W/2+.03,h,v,.08,.06,3.4);for(const k of [-1.7,-.57,.57,1.7])metal(frame,W/2+.03,2.1,v+k,.08,1.15,.06)}
 // Outline letters on the corner of the roof.
 const add=(o,u,h,v)=>{const [x,z]=F.point(u,v);o.position.set(x,base+h,z);group.add(o);return o}
 const tesy=letters(T);if(tesy){const o=new T.Mesh(tesy,new T.MeshStandardMaterial({color:0x7d4c8c,roughness:.5,emissive:0x3a1746,emissiveIntensity:.35}));o.name='TESY';o.rotation.y=-F.r+PI/2;add(o,W/2+.2,4.66,-2.6)}
 // Fence with flat bars on a low wall and the sign of the salon at its end.
 const [[a,v],[b]]=FENCE,run=b-a,green=0x2f4430,worn=0x4b3a2b
 for(let i=0;i<16;i++){const u=a+run*(i+.5)/16,h=ground(...F.point(u,v))-base;block(0x7d796e,u,h-.25,v,run/16+.01,.5,.22)}
 for(let i=0;i<=round(run/post);i++){const u=a+run*i/round(run/post),h=ground(...F.point(u,v))-base;metal(i%3?green:worn,u,h+.1,v,.09,1.98,.09)}
 for(let i=0;i<Math.floor(run/.135);i++){const u=a+.07+i*.135,h=ground(...F.point(u,v))-base;fine(i%7===3?worn:green,u,h+.32,v,.05,1.62,.012)}
 const g=ground(...F.point((a+b)/2,v))-base;for(const h of [.42,1.78])metal(green,(a+b)/2,g+h,v+.02,run,.05,.03)
 for(const s of [-1.02,1.02])pipe(worn,a+1.35+s,g-.1,v-.18,.04,3.55)
 const sign=plate(T,1.95,1.12,(c,X,Y)=>{c.fillStyle='#e6e6e3';c.fillRect(0,0,X,Y);c.strokeStyle='#55585a';c.lineWidth=8;c.strokeRect(5,5,X-10,Y-10);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#a35a34';c.font=`900 ${Y*.3}px Arial`;c.fillText('KONJUH',X/2,Y*.27,X*.78);c.fillRect(X*.14,Y*.45,X*.72,Y*.022)
  c.fillStyle='#1d1e20';c.font=`bold ${Y*.15}px Arial`;c.fillText('SALON NAMJEŠTAJA',X/2,Y*.62,X*.86);c.fillRect(X*.3,Y*.82,X*.36,Y*.035);c.beginPath();c.moveTo(X*.66,Y*.76);c.lineTo(X*.74,Y*.837);c.lineTo(X*.66,Y*.915);c.fill()})
 // It is read by people who come along the street, so it stands across the pavement edge.
 sign.rotation.y=-F.r+PI/2;add(sign,a+1.4,g+2.85,v-.35)
 metal(0xb9bbb9,a+1.36,g+2.28,v-.35,.04,1.16,2);for(const s of [-.95,.95])pipe(worn,a+1.33,g-.1,v-.35+s,.04,3.6)
 pad(-W/2,.02,W/2,5.4,.06,0x8b8781)
 view('Konjuh · salon namještaja',F,24,9,4,0,.05)
 finish()
}
// TESY from bars, in the plane of the wall: width 2.1 m, height .55 m.
function letters(T){
 const B=[],h=.55,t=.075,bar=(x,y,X,Y)=>{const l=hypot(X-x,Y-y);B.push(new T.BoxGeometry(l+t,t,.06).rotateZ(atan2(Y-y,X-x)).translate((x+X)/2,(y+Y)/2+t/2,0))}
 bar(0,h,.44,h);bar(.22,0,.22,h)
 bar(.62,0,.62,h);for(const y of [0,h/2,h])bar(.62,y,1,y)
 bar(1.18,h,1.56,h);bar(1.18,h/2,1.18,h);bar(1.18,h/2,1.56,h/2);bar(1.56,0,1.56,h/2);bar(1.18,0,1.56,0)
 bar(1.72,h,1.94,h/2);bar(2.16,h,1.94,h/2);bar(1.94,0,1.94,h/2)
 const p=[],q=[],m=[];for(const g of B){const o=p.length/3;p.push(...g.attributes.position.array);m.push(...g.attributes.normal.array);q.push(...[...g.index.array].map(i=>i+o));g.dispose()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(m,3));g.setIndex(q);return g.translate(-1.08,0,0)
}
