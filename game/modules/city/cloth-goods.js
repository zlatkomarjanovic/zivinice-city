// Shapes of the market: slatted crates and tables, garments on hangers, folded clothes, scales,
// jars and eight sorts of fruit and vegetables. Each function gives a bag of cloth.js. White parts
// take the colour of the instance. Fruit fills a unit box, everything else is in metres and
// stands on y 0 with its front towards +z.
import {bag,sheet,tube,block,turned,loft,steps,rgb} from './cloth.js'
const {PI,sin,cos,abs,max,min,hypot,floor,sqrt}=Math
// A closed round body: r(a,h) scales the ball at angle a and height h (-1 to 1).
function body(b,r,{sides=14,rows=8,hex=0xffffff,size=[.5,.5,.5],at=[0,0,0],paint=null}={}){
 return sheet(b,(s,t)=>{const h=-cos(t*PI),q=sin(t*PI),k=r(s,h);return [at[0]+q*cos(s)*k*size[0],at[1]+h*k*size[1],at[2]+q*sin(s)*k*size[2]]},steps(0,2*PI,sides),steps(0,1,rows),{hex,paint,out:p=>[p[0]-at[0],p[1]-at[1],p[2]-at[2]]})
}
// A plain board for places where no edge is seen: 12 triangles.
function plank(b,x,y,z,w,h,d,hex){
 const c=rgb(hex)
 for(let ax=0;ax<3;ax++)for(const s of [-1,1]){
  const [u,v]=[(ax+1)%3,(ax+2)%3],H=[w/2,h/2,d/2],at=b.p.length/3
  for(const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0],n=[0,0,0];p[ax]=s*H[ax];p[u]=e*H[u];p[v]=f*H[v];n[ax]=s;b.p.push(p[0]+x,p[1]+y,p[2]+z);b.n.push(...n);b.c.push(...c);b.t.push(p[u],p[v])}
  b.i.push(...(s>0?[at,at+1,at+2,at,at+2,at+3]:[at,at+2,at+1,at,at+3,at+2]))
 }
 return b
}
// Open crate .52 by .69 m, .135 high: boards with gaps, corner posts inside.
function crate(){
 const b=bag(),w=.514,d=.682,t=.011
 for(let i=0;i<5;i++)plank(b,-w/2+.055+i*(w-.11)/4,.008,0,.088,.011,d-.03,0xe8e8e8)
 for(const s of [-1,1])for(let j=0;j<2;j++){const y=.036+j*.062;block(b,s*(w/2-t/2),y,0,t,.05,d,0xffffff,{r:.003});block(b,0,y,s*(d/2-t/2),w-2*t,.05,t,0xf4f4f4,{r:.003})}
 for(const x of [-1,1])for(const z of [-1,1])plank(b,x*(w/2-.026),.066,z*(d/2-.026),.028,.128,.028,0xdadada)
 return b
}
// Stall table 2.08 by 1.02 m, top at .078: seven boards on two cross bars.
function table(){
 const b=bag(),n=7,d=1.016/n
 for(let i=0;i<n;i++)block(b,0,.056,-.508+(i+.5)*d,2.078,.042,d-.009,[0xffffff,0xefefef,0xf8f8f8][i%3],{r:.006})
 for(const x of [-.82,0,.82])block(b,x,.018,0,.07,.034,.98,0xdedede,{r:.005})
 return b
}
// Trestle under one end of the table: two splayed legs with rails, .87 high, .7 deep.
function trestle(){
 const b=bag()
 for(const z of [-1,1]){tube(b,[[0,0,z*.33],[0,.45,z*.312],[0,.862,z*.29]],.019,0xffffff,{sides:12});turned(b,0,0,z*.33,[[0,0],[.027,0],[.028,.02],[.021,.03]],0xffffff,{sides:12})}
 for(const y of [.2,.8])tube(b,[[0,y,-.32+.03*y],[0,y,.32-.03*y]],.013,0xffffff,{sides:10,caps:false})
 return b
}
// The hook and shoulders of a hanger. The rail is at y 0.
function hanger(){
 const b=bag()
 tube(b,[[.018,.004,0],[.012,.02,0],[-.004,.025,0],[-.018,.012,0],[-.016,-.008,0],[0,-.024,0],[0,-.06,0]],.0026,0xffffff,{sides:6,smooth:3})
 loft(b,[[-.19,-.118,0,.007,.008],[-.1,-.085,0,.01,.01],[0,-.062,0,.011,.012],[.1,-.085,0,.01,.01],[.19,-.118,0,.007,.008]],0xffffff,{sides:8,e:2,axis:'x'})
 return b
}
// A cloth tube hanging from y0 to y1. wide, deep: half sizes at 0..1, folds open towards the hem.
function hung(b,y0,y1,wide,deep,{x=0,z=0,folds=6,deepest=.16,sides=36,rows=12,phase=0,slant=0,hex=0xffffff}={}){
 return sheet(b,(s,t)=>{
  const c=cos(s),q=sin(s),k=(abs(c)**2.6+abs(q)**2.6)**(-1/2.6),f=1+deepest*t**1.4*(sin(s*folds+phase+t*.6)*.7+.3*sin(s*(folds+3)-phase))
  return [x+slant*t+c*k*wide(t)*(1+(f-1)*.35),y0+(y1-y0)*t-(t>.96?.004*sin(s*5):0),z+q*k*deep(t)*f]
 },steps(0,2*PI,sides),steps(0,1,rows),{hex,thick:.0025,out:p=>[p[0]-x-slant*.5,0,p[2]-z]})
}
// A shirt or jacket on the hanger, .8 m long, with sloping shoulders and two sleeves.
function shirt(){
 const b=bag(),top=-.082,hem=-.77
 hung(b,top-.012,hem,t=>.052+.143*min(1,(t/.085))**.55+.012*t,t=>.036+.034*min(1,t/.16)+.012*t,{folds:5,deepest:.24,rows:11,sides:26})
 // Collar, button band, pocket.
 sheet(b,(s,t)=>[.058*cos(s)*(1+.14*t),top+.028-.034*t+.012*cos(s*2),.042*sin(s)*(1+.24*t)+.004],steps(0,2*PI,20),[0,.5,1],{hex:0xe4e4e4,thick:.003,out:p=>[p[0],0,p[2]]})
 for(const s of [-1,1]){
  const at=[[.168,-.13,0],[.206,-.2,.004],[.224,-.34,.012],[.23,-.48,.02],[.226,-.63,.03]],rows=at.map((p,i)=>[s*p[0],p[1],p[2],.047-.004*i,.052-.004*i])
  sheet(b,(a,t)=>{const i=min(rows.length-2,floor(t)),q=t-i,r=rows[i].map((v,k)=>v+(rows[i+1][k]-v)*q),f=1+.11*sin(a*3+t*2.4)+.07*sin(t*7+a);return [r[0]+cos(a)*r[3]*f,r[1]+.012*sin(a)*s,r[2]+sin(a)*r[4]*f]},steps(0,2*PI,10),steps(0,4,8),{hex:0xf4f4f4,thick:.0025,out:p=>[p[0]-s*.215,0,p[2]-.015]})
 }
 return b
}
// Trousers over a hanger bar: two legs with a crease.
function trousers(){
 const b=bag()
 hung(b,-.085,-.27,t=>.165+.012*t,t=>.034+.02*t,{folds:4,deepest:.08,rows:4,sides:28})
 for(const s of [-1,1])hung(b,-.25,-.8,t=>.088-.014*t,t=>.047-.004*t,{x:s*.088,folds:3,deepest:.13,rows:8,sides:16,phase:s,slant:s*.006,hex:0xf2f2f2})
 return b
}
// Five folded pieces, .29 by .5 m, .17 high, not quite straight on each other.
function stack(){
 const b=bag();let y=0
 for(let i=0;i<5;i++){
  const h=.026+.012*((i*7)%3)/2,w=.134+.006*((i*5)%3),d=.246-.008*((i*3)%2),x=.006*((i*4)%3-1),k=[0xffffff,0xd8d8d8,0xf0f0f0,0xc4c4c4,0xffffff][i]
  loft(b,[[x,y+h/2,-d,w*.94,h*.36],[x,y+h/2,-d*.96,w,h/2],[x,y+h/2+.002,0,w*1.01,h*.54],[x,y+h/2,d*.93,w,h/2],[x,y+h/2,d,w*.97,h*.42]],k,{sides:12,e:4})
  // The open fold at the front.
  tube(b,[[x-w*.93,y+h*.5,d+.001],[x,y+h*.44,d+.004],[x+w*.93,y+h*.5,d+.001]],.0022,0x8c8c8c,{sides:5,smooth:3,caps:false})
  y+=h+.001
 }
 return b
}
// Market scale: rounded body, sloping display with keys, raised steel dish. Colours are its own.
function scale(){
 const b=bag(),cream=0xc6c0aa,steel=0xb4bdbc
 loft(b,[[0,.053,-.121,.184,.043],[0,.055,-.112,.192,.05],[0,.055,.06,.192,.05],[0,.047,.112,.19,.042],[0,.042,.124,.183,.034]],cream,{sides:28,e:6})
 for(const x of [-.15,.15])for(const z of [-.09,.09])turned(b,x,-.004,z,[[0,0],[.013,0],[.013,.012]],0x2a2c2c,{sides:10})
 // Dish with a turned up rim on four pins.
 sheet(b,(s,t)=>{const c=cos(s),q=sin(s),k=(abs(c)**7+abs(q)**7)**(-1/7),u=t<.8?t/.8:1+.03*(t-.8)/.2;return [c*k*u*.19,.122+(t>.8?.016*(t-.8)/.2:0)-.004*(1-u*u),q*k*u*.11-.012]},steps(0,2*PI,36),[0,.4,.76,.84,.92,1],{hex:steel,thick:.0025})
 for(const x of [-.12,.12])for(const z of [-.07,.05])tube(b,[[x,.1,z],[x,.122,z]],.008,0x8b9290,{sides:8,caps:false})
 block(b,-.03,.052,.123,.21,.05,.012,0x193433,{r:.003,lean:-.22});block(b,-.03,.052,.1305,.18,.03,.002,0x7fae8d,{r:.0006,lean:-.22})
 for(let i=0;i<6;i++)block(b,.105+(i%3)*.024,.064-floor(i/3)*.021,.124,.017,.013,.009,[0xe8e4d6,0xe8e4d6,0xb8452f][i%3],{r:.003,lean:-.22})
 return b
}
// Glass jar with contents, label and lid as three bodies, .24 wide and .38 high.
const jar=()=>turned(bag(),0,0,0,[[0,.004],[.09,.004],[.108,.012],[.117,.032],[.12,.06],[.12,.225],[.115,.256],[.099,.285],[.09,.298],[.09,.33],[0,.33]],0xffffff,{sides:20})
const label=()=>turned(bag(),0,0,0,[[.1195,.098],[.1218,.1],[.1218,.218],[.1195,.22]],0xffffff,{sides:20})
const lid=()=>turned(bag(),0,0,0,[[.09,.31],[.098,.311],[.1,.317],[.1,.345],[.097,.353],[.088,.356],[.084,.352],[0,.352]],0xffffff,{sides:20,lobes:(s,h)=>h>.315&&h<.348?1+.012*cos(s*14):1})
// ---- fruit and vegetables, within a unit box ---------------------------------------------------
function cabbage(){
 const b=bag();body(b,(a,h)=>.9+.02*(1-h*h)*sin(a*5+h*3),{sides:14,rows:7,hex:0xf0ffe0})
 // Six wrapping leaves with a pale rib and a wavy lip.
 for(let i=0;i<6;i++){const m=i*PI/3+.2*(i%2),lean=.12*(i%3)
  sheet(b,(u,t)=>{const w=(.25+.62*sin(PI*min(1,.12+.8*t)))*u,a=m+w,h=-.94+t*(1.62-lean),q=sqrt(max(.03,1-h*h)),r=.465+.03*t+.035*max(0,t-.6)*(1+sin(u*9+i))-.008*abs(u)**.5;return [cos(a)*q*r,h*.485,sin(a)*q*r]},steps(-1,1,7),steps(0,1,4),{paint:c=>c===3?0xffffff:[0xdcefc4,0xc8e2ae][i%2],out:p=>p,thick:.006,rim:false})}
 return b
}
function lettuce(){
 const b=bag()
 for(let i=0;i<14;i++){const ring=i<7?0:i<12?1:2,m=i*2.39996,tilt=[1.12,.7,.3][ring],L=[.5,.5,.46][ring]
  sheet(b,(u,t)=>{const w=u*(.09+.2*t)*(1-.25*t*t),ruff=.05*t*t*abs(u)*sin(u*8+t*5+i),r=.03+sin(tilt)*L*(t-.12*t*t)+.04*t*t,y=-.44+cos(tilt)*L*1.65*t+ruff+.05*u*u;return [cos(m)*r-sin(m)*w,y,sin(m)*r+cos(m)*w]},steps(-1,1,5),steps(0,1,3),{hex:[0xd4e8b0,0xeaf6c8,0xffffe0][ring],thick:.006,rim:false})}
 return b
}
const carrot=()=>{const b=bag();loft(b,[[-.5,0,0,.012,.012],[-.42,0,.004,.05,.05],[-.2,.004,.006,.1,.1],[.1,0,0,.13,.13],[.3,0,0,.145,.145],[.37,0,0,.12,.12],[.39,0,0,.05,.05]],0xffffff,{sides:12,e:2,axis:'x'});for(const x of [-.25,-.08,.12,.22])sheet(b,(s,t)=>[x+.006*t,cos(s)*.135*(1+(x-.3)*.42),sin(s)*.135*(1+(x-.3)*.42)],steps(-.9,.9,4),[0,1],{hex:0xb07850,out:p=>[0,p[1],p[2]]});return b}
const tuft=()=>{const b=bag();for(let i=0;i<6;i++){const a=i*2.4,r=.05+.02*(i%3);tube(b,[[.38,0,0],[.44,.03+cos(a)*r*.6,sin(a)*r*.6],[.5,.03+cos(a)*r*1.4,sin(a)*r*1.4]],t=>.014*(1-.6*t),0x5d8038,{sides:4,caps:false})}return b}
const pepper=()=>{
 const b=bag();sheet(b,(s,t)=>{const h=t,k=[[0,.0],[.1,.2],[.24,.38],[.5,.45],[.76,.47],[.92,.38],[1,.16],[.965,.02]],x=t*7,i=min(6,floor(x)),q=x-i,y=k[i][0]+(k[i+1][0]-k[i][0])*q,r=(k[i][1]+(k[i+1][1]-k[i][1])*q)*(1+.09*cos(s*4)*min(1,.4+y));return [r*cos(s),y-.52,r*sin(s)]},steps(0,2*PI,20),steps(0,1,7),{out:p=>[p[0],p[1]*.6,p[2]]})
 return b}
const stalk=()=>tube(bag(),[[0,.42,0],[.01,.5,0],[.05,.58,.02]],t=>.045-.018*t,0x55722f,{sides:7,smooth:2})
const cucumber=()=>{const b=bag();loft(b,[[-.5,.0,.02,.04,.04],[-.46,.0,.016,.09,.09],[-.36,.0,.0,.13,.13],[-.1,0,-.022,.142,.142],[.15,0,-.02,.142,.142],[.38,0,.002,.128,.128],[.47,0,.016,.085,.085],[.5,0,.022,.035,.035]],0xffffff,{sides:14,e:2.3,axis:'x'});return b}
const tomato=()=>{
 const b=bag();sheet(b,(s,t)=>{const h=-cos(t*PI),q=sin(t*PI),l=1+.035*cos(s*5)*max(0,h+.3),dip=.12*max(0,h-.55)*(1-q);return [q*cos(s)*.5*l,(h*.41-dip*1.6),q*sin(s)*.5*l]},steps(0,2*PI,15),steps(0,1,8),{out:p=>p})
 for(let i=0;i<5;i++){const a=i*PI*2/5;sheet(b,(u,t)=>{const w=.05*sin(PI*min(1,.15+.85*t))*u;return [cos(a)*.24*t-sin(a)*w,.345+.075*sin(t*2.4)-.02*t,sin(a)*.24*t+cos(a)*w]},[-1,0,1],[0,.5,1],{hex:0x4f8a30,thick:.004,rim:false})}
 return b}
const potato=()=>body(bag(),(a,h)=>1+(1-h*h)*(.07*sin(a*2+h*2.2)+.045*sin(a*3-h*4)+.03*cos(h*6+a)),{sides:16,rows:9,size:[.48,.36,.4]})
// ---- counters of the kiosks ----------------------------------------------------------------------
// Loaf with three cuts, a wheel of cheese with a rind, a smoked ham in its string, a wrapped bunch.
const loaf=()=>{const b=bag();sheet(b,(s,t)=>{const u=2*t-1,w=sqrt(max(0,1-abs(u)**3)),h=sin(s),cut=h>.4?.012*max(0,cos(u*10.5+.8*cos(s)))**6:0;return [cos(s)*.075*w,.052+h*(h>0?.062:.05)*w-cut*w,u*.14]},steps(0,2*PI,20),steps(0,1,18),{paint:(i,j)=>i>3&&i<7&&j%6===2?0xfff4d8:0xffffff,out:p=>[p[0],p[1]-.05,p[2]*.4]});return b}
const cheese=()=>{const b=bag();turned(b,0,0,0,[[0,0],[.1,0],[.118,.012],[.122,.045],[.118,.08],[.1,.092],[0,.092]],0xffffff,{sides:28});turned(b,.012,.093,.02,[[0,0],[.085,0],[.1,.01],[.102,.035],[.096,.058],[.084,.066],[0,.066]],0xeed9a0,{sides:24});return b}
const ham=()=>{const b=bag();loft(b,[[0,.05,-.14,.018,.018],[0,.052,-.12,.034,.032],[0,.056,-.06,.062,.05],[0,.058,.02,.076,.056],[0,.056,.09,.064,.05],[0,.052,.13,.034,.03]],0xffffff,{sides:18,e:2.2});for(const [z,w,h] of [[-.06,.064,.052],[.0,.075,.057],[.06,.073,.055]])tube(b,steps(0,2*PI,18).map(a=>[cos(a)*w,.057+sin(a)*h,z]),.0022,0xf4e6c8,{sides:4,caps:false});return b}
const bunch=()=>{
 const b=bag();sheet(b,(s,t)=>{const r=.022+.075*t**1.3+.01*t*sin(s*6);return [cos(s)*r,.0+.2*t+.016*t*sin(s*3),sin(s)*r]},steps(0,2*PI,24),steps(0,1,5),{hex:0xe9dfc8,thick:.002,out:p=>[p[0],0,p[2]]})
 const col=[0xd8455a,0xf2c14b,0xf4efe4,0xb068b8,0xe88a4a]
 for(let i=0;i<11;i++){const a=i*2.4,r=.026*sqrt(i),x=cos(a)*r,z=sin(a)*r,y=.235-.25*r+.012*(i%3)
  for(let k=0;k<7;k++){const m=k*PI*2/7+i,c=cos(m),s=sin(m);sheet(b,(u,t)=>{const w=.0095*sin(PI*min(1,.15+.85*t))*u,q=.026*t;return [x+c*q-s*w,y+.013*sin(t*2)+.004*u*u,z+s*q+c*w]},[-1,0,1],[0,.5,1],{hex:col[i%5],thick:.0008,rim:false})}
  turned(b,x,y+.002,z,[[.008,0],[.007,.006],[0,.009]],0xd9a13a,{sides:7})}
 for(let i=0;i<9;i++){const a=i*.7,c=cos(a),s=sin(a);sheet(b,(u,t)=>{const w=.017*sin(PI*min(1,.12+.88*t))*u,q=.045+.07*t;return [c*q-s*w,.15+.09*t-.05*t*t,s*q+c*w]},[-1,0,1],steps(0,1,3),{hex:0x4f7a38,thick:.0008,rim:false})}
 return b}
export const goods={loaf,cheese,ham,bunch,crate,table,trestle,hanger,shirt,trousers,stack,scale,jar,label,lid,cabbage,lettuce,carrot,tuft,pepper,stalk,cucumber,tomato,potato}
