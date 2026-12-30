// The flight uses a pinned renderer. Replace its pre-survey model in the
// school builder, before the street batcher sees any of its triangles.
const esbuild=require('esbuild')
module.exports=s=>{
 const replace=(from,to,withText)=>{
  const a=s.indexOf(from),b=s.indexOf(to,a)
  if(a<0||b<a||a!==s.lastIndexOf(from))throw Error('Pinned chapel changed: '+from)
  s=s.slice(0,a)+withText+s.slice(b)
 }
 const source=esbuild.buildSync({
  stdin:{resolveDir:__dirname,contents:"export {flightChapel} from './chapel-render.js'"},
  bundle:true,format:'iife',globalName:'ChapelSurvey',minify:true,write:false,target:'es2022',legalComments:'none'
 }).outputFiles[0].text
 replace('let R=ce(-487.3,-752.6,1.543)','N("Kapelica sv. Ante Padovanskoga",',
  source+';ChapelSurvey.flightChapel(o,y,C);')
 // The new court owns both the slabs and the drain. Retain the fence
 // builder and its street colliders, with the wider measured opening.
 replace('N(-505.16,-490.038,-754.185,-750.548,.207);','let R=(U,V,q,X,G)=>','')
 replace('R(-508.34,-776.97,-506.008,-754.316,0)','R(-504.397,-740.211',
  'R(-508.34,-776.97,-506.11,-755.3,0),R(-505.68,-749.9,-505.239,-746.134,0),R(-505.239,-746.134,-481.1,-748,1),')
 const name='C("Ljetna omladinska scena",vs+15.89,es,vs,es,-.087)'
 if(s.split(name).length!==2)throw Error('Pinned stage changed')
 s=s.replace(name,()=>'('+summerStage.toString()+')(P,T,w1,Za,Vo,Ee),'+name)
 return s
}
// Reuse the flight's stage batches and the angles of the surveyed terraces.
// Fittings from civic-stage.js (drone 414.6 and 425 seconds).
function summerStage(box,pipe,seat,end,angle,peak){
 const metal=0x313436,zinc=0xb9bcbb
 const rail=(a,b,w=.042,fine=false)=>pipe(metal,a,b,w,1,fine)
 for(const side of [-1,1]){
  const c=Math.cos(angle),s=Math.sin(angle)
  const wall=(r,y)=>[side*(r*s+.094*c),y,r*c-.094*s]
  const a=seat+.12,b=end-.24,h=peak+.607
  rail(wall(a,1.09),wall(b,h));rail(wall(a,1.09),wall(a-.06,.96))
  const ring=t=>[(end+.07)*Math.sin(side*angle*t),h,(end+.07)*Math.cos(side*angle*t)]
  rail(wall(b,h),ring(1))
  for(let j=0;j<14;j++)rail(ring(j/14),ring((j+1)/14))
  for(let i=0;i<8;i++){
   const t=(i+.38)/8,r=a+t*(b-a),y=1.09+t*(h-1.09),p=ring(t)
   rail(wall(r,y-.129),wall(r,y),.022,true)
   rail([p[0],h-.106,p[2]],p,.022,true)
  }
 }
 // Translucent rain shield behind the stage, tilted away from the door.
 box(0xc2d4d4,0,3.01,-6.429,2.3,.022,1.08,2,false,0,-.1)
 for(let i=1;i<14;i++)box(0xe4eaea,-1.15+i*2.3/14,3.024,-6.429,.008,.006,1.08,1,true,0,-.1)
 for(const side of [-1,1]){
  const u=side*.966
  box(zinc,u,2.976,-6.429,.03,.05,1.07,1,false,0,-.1)
  pipe(zinc,[u,2.36,-5.898],[u,2.94,-6.83],.026,1,true)
  box(zinc,0,2.981+.054*side,-6.429+.54*side,2.34,.05,.03,1)
 }
 box(0x999e9e,-1.342,1.42,-5.925,.36,.48,.10,1,true)
 pipe(0x919693,[-1.342,1.66,-5.933],[-1.342,4.3,-5.933],.022,1,true)
 pipe(0x2f373b,[1.68,.16,-5.827],[1.68,4.41,-5.827],.09,1,false)
 box(0x444d51,1.68,4.355,-5.829,.15,.17,.128,1)
 box(0xdedcd3,1.02,2.45,-5.92,.16,.26,.09,1,true)
 box(0xf2ecd8,1.02,2.42,-5.971,.11,.16,.012,1,true)
}
