import {decode64 as bytes} from './engine/base64.js'
import * as T from 'three'
import {ownClips,SECONDS} from './forge-moves.js'
import {newPose,streetSkeleton,writeStreet,fromMatrix} from './body-rig.js'

// The motion of all street people in one integer texture array: a layer per
// skeleton (men, women, boys, girls), a row per picture, three texels (a 3x4
// matrix) per joint. The skinned walkers near the camera read the same rows on
// the CPU, so a person keeps the pose when the drawing method changes.
// Recordings: Microsoft Rocketbox (MIT), see people/motion.py for the choice. Behind them stand the
// whole-body clips of ActionForge (CC0) and the motions written for this town (forge-moves.js).
export const unpack=(s,C)=>{const b=bytes(s);return new C(b.buffer,b.byteOffset,b.byteLength/C.BYTES_PER_ELEMENT)}
const frac=x=>x-Math.floor(x)
export const UNIT=8191,JOINTS=37,WIDTH=JOINTS*12
export const JOINT={chest:3,neck:4,head:5,leftArm:7,leftFore:8,left:9,rightArm:17,rightFore:18,right:19,jaw:34,lidLeft:35,lidRight:36}
export const SETS=['m','f','b','g']
const hash=i=>{const v=Math.sin(i*43.773+861)*19518.453;return v-Math.floor(v)}

// Joint rotations of the recordings, hung on the bones of the four skeletons.
// Children move like grown-ups, on their own proportions.
// turns: the same rows as turns from the bind pose and the place of the pelvis, for the body that is
// put together on the CPU (forge-person.js).
export const TURNS=JOINTS*4+3
export function poseLibrary(doc,source){
 const raw=source||unpack(doc.motion,Int16Array),ROW=JOINTS*4+3,base=Math.max(doc.rows.m,doc.rows.f)
 const extra=ownClips(),height=base+extra.reduce((n,c)=>n+c.count+1,0)
 const all=new Int16Array(WIDTH*height*SETS.length),rigs={}
 const p=new Float64Array(JOINTS*3),D=new Float64Array(JOINTS*9)
 for(const [layer,set] of SETS.entries()){
  const from=set==='m'||set==='b'?'m':'f',bind=doc.bind[set],own=doc.bind[from],rows=doc.rows[from],first=from==='f'?doc.rows.m:0
  const lift=bind[0][5]/own[0][5]/1e4,out=all.subarray(WIDTH*height*layer,WIDTH*height*(layer+1)),turns=new Int16Array(TURNS*height)
  for(let r=0;r<rows;r++){
   const at=(first+r)*ROW,to=r*WIDTH
   for(let j=0;j<JOINTS;j++){
    // Turn from the bind pose: pose times the inverse of the bind rotation.
    const a=at+j*4,b=bind[j]
    let x=raw[a],y=raw[a+1],z=raw[a+2],w=raw[a+3]
    const n=1/Math.hypot(x,y,z,w),u=-b[0],v=-b[1],s=-b[2],c=b[3];x*=n;y*=n;z*=n;w*=n
    const X=x*c+w*u+y*s-z*v,Y=y*c+w*v+z*u-x*s,Z=z*c+w*s+x*v-y*u,W=w*c-x*u-y*v-z*s,d=j*9
    const g=r*TURNS+j*4,G=W<0?-32767:32767;turns[g]=X*G;turns[g+1]=Y*G;turns[g+2]=Z*G;turns[g+3]=W*G
    D[d]=1-2*(Y*Y+Z*Z);D[d+1]=2*(X*Y-Z*W);D[d+2]=2*(X*Z+Y*W)
    D[d+3]=2*(X*Y+Z*W);D[d+4]=1-2*(X*X+Z*Z);D[d+5]=2*(Y*Z-X*W)
    D[d+6]=2*(X*Z-Y*W);D[d+7]=2*(Y*Z+X*W);D[d+8]=1-2*(X*X+Y*Y)
    const up=doc.parent[j],t=j*3
    if(up<0)for(let k=0;k<3;k++)p[t+k]=raw[at+JOINTS*4+k]*lift
    else{
     const h=bind[up],e=up*9,q=up*3,A=b[4]-h[4],B=b[5]-h[5],C=b[6]-h[6]
     for(let k=0;k<3;k++)p[t+k]=p[q+k]+D[e+3*k]*A+D[e+3*k+1]*B+D[e+3*k+2]*C
    }
    for(let k=0;k<3;k++){
     const o=to+j*12+k*4,f=d+3*k
     out[o]=Math.round(D[f]*UNIT);out[o+1]=Math.round(D[f+1]*UNIT);out[o+2]=Math.round(D[f+2]*UNIT)
     out[o+3]=Math.round((p[t+k]-D[f]*b[4]-D[f+1]*b[5]-D[f+2]*b[6])*UNIT)
    }
   }
   for(let k=0;k<3;k++)turns[r*TURNS+JOINTS*4+k]=raw[at+JOINTS*4+k]*lift*1e4
  }
  const clips={}
  for(const [name,c] of Object.entries(doc.clips[from]))clips[name]={...c,name,stride:c.stride&&c.stride*bind[0][5]/own[0][5]}
  let next=base
  const body=streetSkeleton(bind),pose=newPose(),M=new Float64Array(JOINTS*16),q=new Float64Array(4)
  for(const c of extra){
   clips[c.name]={name:c.name,start:next,count:c.count,duration:c.duration,...c.once&&{once:1},...c.own&&{own:1},...c.stride&&{stride:c.stride*body.hip/.8952,strides:1}}
   for(let i=0;i<=c.count;i++,next++){
    writeStreet(body,c.pose(body,i,pose),bind,M)
    for(let j=0;j<JOINTS;j++){
     const m=16*j,o=next*WIDTH+12*j,g=next*TURNS+4*j
     for(let k=0;k<12;k++)out[o+k]=Math.round(M[m+(k%4)*4+(k>>2)]*UNIT)
     fromMatrix(M[m],M[m+4],M[m+8],M[m+1],M[m+5],M[m+9],M[m+2],M[m+6],M[m+10],q,0)
     const G=q[3]<0?-32767:32767;for(let k=0;k<4;k++)turns[g+k]=q[k]*G
    }
    for(let k=0;k<3;k++)turns[next*TURNS+JOINTS*4+k]=pose.P[k]*1e4
   }
  }
  for(const c of Object.values(clips))if(c.stride)c.speed=c.stride*(c.strides||1)/c.duration
  rigs[set]={set,layer,matrices:out,clips,joints:JOINTS,width:WIDTH,bind,turns,body,parent:doc.parent,pivots:pivotsOf(bind,doc.parent)}
 }
 const texture=new T.DataArrayTexture(all,JOINTS*3,height,SETS.length)
 texture.format=T.RGBAIntegerFormat;texture.type=T.ShortType;texture.internalFormat='RGBA16I'
 texture.minFilter=texture.magFilter=T.NearestFilter;texture.generateMipmaps=false;texture.unpackAlignment=2
 texture.needsUpdate=true
 return {rigs,texture,joints:JOINTS,height}
}
// Joints that expression.js turns on top of a recording, with all that hangs on them.
function pivotsOf(bind,parent){
 const below=j=>[j,...parent.flatMap((p,k)=>p===j?below(k):[])]
 return Object.fromEntries(Object.entries({Neck:JOINT.neck,Jaw:JOINT.jaw,LidLeft:JOINT.lidLeft,LidRight:JOINT.lidRight,
  LeftArm:JOINT.leftArm,RightArm:JOINT.rightArm,LeftForeArm:JOINT.leftFore,RightForeArm:JOINT.rightFore,LeftHand:JOINT.left,RightHand:JOINT.right}).map(([n,j])=>[n,{index:j,origin:bind[j].slice(4),chain:below(j)}]))
}

// Clothes. people/bake.py marks what each corner belongs to and how much of
// a texel is cloth that may be dyed. A dye keeps folds and weave through the
// luminance of the texel. Everyday colours of the town, darker in winter.
export const KIND={plain:0,top:1,legs:2,scarf:3,skin:4,cut:5}
const TOPS=[0xd9d6cc,0x23262b,0x31405a,0x7a2b2e,0x5e6f52,0x9aa3ab,0xc9b28f,0x3f5f73,0x8a5a3c,0xb7c3cf,0x4c3b55,0xa4483a,0x6b7f94,0xe7e2d6,0x2f4a3b]
const COATS=[0x1b1d21,0x27303f,0x4a3f34,0x3c4436,0x5a5d61,0x6e5c46,0x2c2a30,0x53272a,0x81796b,0x2b3b4a,0x5a2f26]
const LEGS=[0x2a3140,0x3d4f6b,0x5f7590,0x17181b,0x3a3b3e,0x55504a,0x8c7f69,0x232a35,0x6e7a86]
const SCARVES=[0xe4dfd4,0xc7b299,0x9b8a86,0x3b4358,0x6f2f3a,0x5d6d5e,0x8c6f93,0xb58d7a,0x2a2b30,0xa9b6bf]
const NONE=[0,0,0]
// Packed colours for top, legs and scarf. Zero keeps the garment as it is.
export function dyes(a,who){
 const key=who?who.id:''
 if(a.dye&&a.dyeOf===key)return a.dye
 a.dyeOf=key
 if(!who||!who.dyes)return a.dye=NONE
 const pick=(letter,list,n,share)=>who.dyes.includes(letter)&&hash(a.id*1.7+n)<share?list[Math.floor(hash(a.id*2.3+n*7)*list.length)]:0
 return a.dye=[pick('t',who.warm===2||who.age==='elder'?COATS:TOPS,11,.78),pick('l',LEGS,23,.74),pick('s',SCARVES,37,.85)]
}
export const WEAR_VERTEX=`
 varying vec4 clothDye;flat varying float clothCut;
 vec3 dyeColour(float p){
  vec3 c=vec3(floor(p/65536.),mod(floor(p/256.),256.),mod(p,256.))/255.;
  return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));
 }
 void wear(int kind,float gain,vec3 dye){
  float p=kind==1?dye.x:kind==2?dye.y:kind==3?dye.z:0.;
  clothCut=kind==5?1.:0.;
  clothDye=p>.5?vec4(dyeColour(p),gain):vec4(0.);
 }
`
export const WEAR_COMMON='\nvarying vec4 clothDye;flat varying float clothCut;\n'
// cloth holds the colour of the texel and its share of cloth, or the cut of hair.
export const WEAR_FRAGMENT=`
 if(clothCut>.5){if(cloth.a<.42)discard;}
 else if(clothDye.a>0.)cloth.rgb=mix(cloth.rgb,clothDye.rgb*clamp(dot(cloth.rgb,vec3(.2126,.7152,.0722))*clothDye.a,.16,2.4),cloth.a);
`
// Skinned walkers keep their three dyes behind the last bone of the palette.
export function dyeSkinned(material){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'/wear'
 material.onBeforeCompile=function(s,r){
  previous.call(this,s,r)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 garment;'+WEAR_VERTEX).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   int dyeWidth=textureSize(boneTexture,0).x;
   wear(int(garment.x+.5),garment.y,texelFetch(boneTexture,ivec2(${JOINTS*4}%dyeWidth,${JOINTS*4}/dyeWidth),0).xyz);`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>'+WEAR_COMMON).replace('#include <map_fragment>',`
   vec4 cloth=texture2D(map,vMapUv);
   ${WEAR_FRAGMENT}
   diffuseColor.rgb*=cloth.rgb;`)
 }
 return material
}

// The crowd beyond the skinned walkers has no vertex buffers. Every corner is
// read from the layer of that person, so one draw call shows everybody.
// aPose: two rows, the share of the second, the skeleton. aLook: layer, dyes.
export const CORNERS=512
const FLESH=`
 uniform highp isampler2DArray poses;uniform highp usampler2DArray flesh;uniform int fleshRow;
 attribute vec4 aPose,aLook;
 uvec2 fleshA,fleshB,fleshC;
 vec4 poseX=vec4(0.),poseY=vec4(0.),poseZ=vec4(0.);
 float half16(uint v){return float(int(v<<16)>>16);}
 float half8(uint v){return float(int(v<<24)>>24);}
 void poseRow(float row,int layer,float share){
  int r=int(row);float f=row-float(r);
  for(int k=0;k<4;k++){
   float w=float((fleshC.y>>uint(8*k))&255u)*share*${(1/255/UNIT).toExponential(8)};
   if(w<=0.)continue;
   int j=int((fleshC.x>>uint(8*k))&255u)*3;
   poseX+=w*mix(vec4(texelFetch(poses,ivec3(j,r,layer),0)),vec4(texelFetch(poses,ivec3(j,r+1,layer),0)),f);
   poseY+=w*mix(vec4(texelFetch(poses,ivec3(j+1,r,layer),0)),vec4(texelFetch(poses,ivec3(j+1,r+1,layer),0)),f);
   poseZ+=w*mix(vec4(texelFetch(poses,ivec3(j+2,r,layer),0)),vec4(texelFetch(poses,ivec3(j+2,r+1,layer),0)),f);
  }
 }
 vec4 fleshPoint(){
  ivec3 at=ivec3((gl_VertexID%${CORNERS})*3,fleshRow+gl_VertexID/${CORNERS},int(aLook.x+.5));
  fleshA=texelFetch(flesh,at,0).xy;fleshB=texelFetch(flesh,at+ivec3(1,0,0),0).xy;fleshC=texelFetch(flesh,at+ivec3(2,0,0),0).xy;
  int set=int(aPose.w+.5);
  poseRow(aPose.x,set,1.-aPose.z);
  if(aPose.z>.004)poseRow(aPose.y,set,aPose.z);
  return vec4(half16(fleshA.x),half16(fleshA.x>>16u),half16(fleshA.y),15000.)/15000.;
 }
`
const STAND='vec4 bindPoint=fleshPoint();\n'
const MOVE='\ntransformed=vec3(dot(poseX,bindPoint),dot(poseY,bindPoint),dot(poseZ,bindPoint));\n'
export function posedMaterial(material,{poses,flesh,skins,row}){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey(),depth=material.isMeshDepthMaterial
 material.customProgramCacheKey=()=>key+'/flesh'
 material.onBeforeCompile=function(s,r){
  previous.call(this,s,r)
  s.uniforms.poses={value:poses};s.uniforms.flesh={value:flesh};s.uniforms.fleshRow={value:row}
  let v=s.vertexShader.replace('#include <common>','#include <common>\n'+FLESH+(depth?'':WEAR_VERTEX+'varying vec3 skinAt;\n'))
  if(depth)v=v.replace('#include <begin_vertex>',STAND+'#include <begin_vertex>'+MOVE)
  else{
   v=v.replace('#include <beginnormal_vertex>',STAND+`#include <beginnormal_vertex>
    vec3 bindNormal=vec3(half8(fleshA.y>>16u),half8(fleshA.y>>24u),half8(fleshB.x))/127.;
    objectNormal=vec3(dot(poseX.xyz,bindNormal),dot(poseY.xyz,bindNormal),dot(poseZ.xyz,bindNormal));
`).replace('#include <begin_vertex>','#include <begin_vertex>'+MOVE+`
    skinAt=vec3(float(fleshB.y&65535u)/65535.,float(fleshB.y>>16u)/131070.,aLook.x);
    wear(int((fleshB.x>>8u)&255u),float(fleshB.x>>16u)/256.,aLook.yzw);`)
   s.uniforms.skins={value:skins}
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform highp sampler2DArray skins;varying vec3 skinAt;'+WEAR_COMMON).replace('#include <color_fragment>',`#include <color_fragment>
    vec4 cloth=texture(skins,vec3(skinAt.xy,floor(skinAt.z+.5)));
    ${WEAR_FRAGMENT}
    diffuseColor.rgb*=cloth.rgb;`)
  }
  s.vertexShader=v
 }
 return material
}

// One body, several builds. Both drawing methods take the size from here.
export const heightOf=a=>.972+.056*frac(a.id*.416)
export const breadthOf=a=>.95+.12*frac(a.id*.2719+.11)
// Weight of the recording at time t, including an interrupted transition.
const blendAt=(s,t)=>Math.min(1,Math.max(0,(t-s.at)/(s.over||.55)))
const smooth=x=>x*x*(3-2*x)
// The outgoing recording is still being sampled after a gesture ends or
// its reel advances. Keep its clock until the last frame of the dissolve.
const clipOrigin=(a,name)=>a.gesture===name?a.gestureAt:SECONDS[name]&&a.reel?.clip===name?a.reel.at:undefined
export function swap(a,kind,want,t){
 const rest=kind==='restClip'
 let s=a[kind]
 if(!s||t<s.at){
  const origin=rest?clipOrigin(a,want):undefined
  s=a[kind]={now:want,was:want,at:t-1,origin,previous:origin}
 }
 let x=blendAt(s,t)
 if(s.now!==want){
  const duration=kind==='stepClip'?(/Run|Sprint/.test(want)?.16:.24):
   want==='StandUp'||want==='SitDown'?.23:want==='Cough'?.35:.55
  if(want===s.was||x>=1||x===0){
   // Reverse the same dissolve at its current weight. A new clip at
   // weight zero can also be replaced without moving a single joint.
   const reverse=want===s.was
   const previous=s.previous
   if(reverse||x>=1){s.was=s.now;s.previous=s.origin}
   if(rest)s.origin=reverse&&x<1?previous:clipOrigin(a,want)
   s.now=want;s.over=duration;x=reverse?1-x:0;s.at=t-x*duration
  }else if(s.over>.085){
   // A third clip arrived before the last two finished. Complete that
   // blend quickly rather than jumping straight to its final pose.
   s.over=.085;s.at=t-x*s.over
  }
 }
 s.share=smooth(x)
 return s
}
const pick=(a,n,list)=>list[Math.floor(hash(a.id*1.9+n)*list.length)]
// ---- what somebody does for a while: a changing row of clips, never one loop ----
// A name alone is a recording and stays 5 to 11 seconds, a clip that is played through stays as long
// as it takes. Names that stand twice come twice as often.
const REELS={
 call:['Call','Call','ForgeCall'],
 bag:['Bag','Bag','LookB','Wait','IdleC','Look'],
 talk:['Talk','TalkB','TalkC','TalkE','TalkF','ForgeTalk'],hot:['TalkD','Talk','TalkE'],
 listen:['Listen','ListenB','Listen','Nod','ListenB','NodB','IdleE'],
 seat:['Sit','SitB','SitC','Sit','ForgeSit'],table:['Table','TableB'],seattalk:['SitTalk','SitTalkB']
}
// What nobody does all day: small things in between.
const SMALL=['Look','LookB','Look','Pocket','Watch','Leg','LookBack'],HIS=['Scratch','Stretch','Cough','ForgeFold'],HERS=['Hair','Hair','Cross','Cough']
const STANDS=['Idle','IdleB','IdleC','IdleD','Wait','IdleE','IdleF','Breathe','ForgeIdle','Cross','ForgeFold']
function own(a){
 // Each person has three ways to stand, the rest are the small things.
 if(a.stands)return a.stands
 const list=[];for(let i=0;list.length<3&&i<9;i++){const n=STANDS[Math.floor(hash(a.id*1.7+i*3.3)*STANDS.length)];if(!list.includes(n)&&!(a.female&&n==='ForgeIdle')&&!(a.child&&/Fold|Cross|Forge/.test(n)))list.push(n)}
 return a.stands=[...list,...list,...[0,1].map(i=>SMALL[Math.floor(hash(a.id*2.9+i)*SMALL.length)]),(a.female?HERS:HIS)[Math.floor(hash(a.id*3.7)*4)]]
}
export function reel(a,key,t,list=REELS[key]){
 let r=a.reel
 if(!r||r.key!==key||t<r.at-.5)r=a.reel={key,n:Math.floor(hash(a.id+key.length*3.1)*97),clip:'',at:t,until:0,first:!r}
 if(t>=r.until){
  r.n++
  let i=Math.floor(hash(a.id*1.9+r.n*7.31)*list.length)
  if(list[i]===r.clip&&list.length>1)i=(i+1+Math.floor(hash(r.n+a.id)*(list.length-1)))%list.length
  if(list[i]===r.clip)i=Math.max(0,list.findIndex(n=>n!==r.clip))
  r.clip=list[i];r.at=t
  const whole=SECONDS[r.clip],span=whole||5+6*hash(a.id*.7+r.n*2.3)
  // Seen for the first time: somewhere in the middle of it, not everybody at the start.
  if(r.first){r.first=false;r.at-=span*.8*hash(a.id*4.1)}
  r.until=r.at+span
 }
 return r.clip
}
// Which recording fits what a person is doing right now.
export function standing(a,t=0){
 if(a.seatBlend>0&&a.seatBlend<1||a.activity==='sit'&&a.seatBlend===0)return a.rising?'StandUp':'SitDown'
 if(a.activity==='sit'){
  const table=a.atCafe
  if(a.speaking)return table?'TableTalk':reel(a,'seattalk',t)
  if(a.listening)return table?'Table':reel(a,'seat',t,LISTENING)
  if(table)return a.drinks?reel(a,'drinks',t,DRINKING):reel(a,'table',t)
  if(a.manner==='news')return 'SitNews'
  return a.manner==='phone'?reel(a,'seatphone',t,TYPING):reel(a,'seat',t)
 }
 if(a.carries==='cart')return 'IdleCart'
 if(a.carries==='umbrella')return 'Umbrella'
 if(a.gesture)return a.gesture
 if(a.activity==='flowers'||a.speaking)return reel(a,a.excited?'hot':'talk',t)
 if(a.listening)return reel(a,'listen',t)
 if(a.activity==='news')return 'News'
 if(a.activity==='coffee')return reel(a,'coffee',t,COFFEE)
 if(a.activity==='bus')return reel(a,'bus',t,BUS)
 if(a.activity==='phone'&&!a.onRoad&&!a.crossing&&!a.waited)return a.id%3===1?reel(a,'call',t):reel(a,'texting',t,TEXTING)
 if(a.activity==='look')return reel(a,'look',t,a.female?LOOKS[0]:LOOKS[1])
 if(a.manner==='bag')return reel(a,'bag',t)
 return reel(a,'own',t,own(a))
}
const COFFEE=['Cup','Drink'],BUS=['Wait','Watch','LookB','LookBack','IdleC'],TEXTING=['Phone','Phone','Look','Phone','Wait']
const LISTENING=['Sit','SitC','SitB'],DRINKING=['Table','TableDrink','TableB','TableDrink'],TYPING=['SitPhone','SitB','SitPhone','Sit'],LOOKS=[['Look','LookB','Hair','IdleF','LookBack'],['Look','LookB','Scratch','IdleE','LookBack']]
// The way of walking follows from the speed: the recording whose own pace is
// closest, with some hold so that nobody changes step at the border.
const WAYS=['Amble','Slow','Stroll','WalkEasy','Walk','WalkB','Brisk','Fast','Run','Sprint','RunFast']
export function striding(a,rig,scale=1,t=0){
 const v=Math.max(.3,a.going??a.speed??1.2)/scale
 // A change of pace or starting a conversation must not release a handle.
 if(a.carries==='cart')return 'WalkCart'
 if(a.carries==='umbrella')return 'WalkUmbrella'
 if(v<1.75){
  if(a.speaking)return a.id%2?'WalkTalk':'WalkTalkB'
  // Put the phone away between calls, and always before crossing.
  if(a.manner==='phone'&&!a.onRoad&&!a.waited&&!a.crossing&&!a.act&&
     (a.tray||(t+a.id*17.3)%39<12))return a.id%3===1?'WalkCall':'WalkPhone'
  if(a.manner==='bag')return 'WalkBag'
 }
 // The pace hardly changed: still the same step. Asked for everybody in every picture.
 if(a.way&&a.wayOf===rig&&Math.abs(v-a.wayAt)<.05)return a.wayName
 let best='Walk',least=9
 const u=Math.log(v)
 for(const n of WAYS){
  if(n===(a.id%2?'WalkB':'Walk'))continue
  const c=rig.clips[n],d=Math.abs(u-(c.log??=Math.log(c.speed)))-(a.way===n?.09:0)
  if(d<least){least=d;best=n}
 }
 a.way=best;a.wayAt=v;a.wayOf=rig
 return a.wayName=best==='Walk'&&a.id%7===3&&!a.female?'Cool':best
}
// Adds the way since the last picture to the steps of a person. The step is the
// travelled distance over the length of the stride of the recording in use, so
// a foot on the ground stays where it is. Everybody starts at another point.
export function advance(a,rig,scale,t){
 const walked=a.distanceWalked||0
 if(a.stepAt===undefined||walked<a.stepAt||t<a.stepTime){a.stepAt=walked;a.stepTime=t;a.steps=frac(a.id*.754878)*12;a.going=a.speed||1.2}
 const moved=walked-a.stepAt,dt=t-a.stepTime
 if(dt>0){
  if(moved>1e-5&&dt<.6){
   const speed=Math.min(6.5,moved/dt)
   // Quick sidesteps and sprints need a faster transition than a stroll.
   a.going+=(speed-a.going)*(1-Math.exp(-dt*(speed>2.4||a.going>2.4?8:2.4)))
  }
  a.stepTime=t
 }
 const name=striding(a,rig,scale,t)
 if(!moved)return name
 // Mocap rows start on the same leading foot. During a speed change use
 // the stride of the actual blended stance, sampled halfway through the
 // last interval, so the planted shoe does not suddenly skate backwards.
 const change=a.stepClip,from=change&&rig.clips[change.was],to=change&&rig.clips[change.now]
 let stride=rig.clips[name].stride
 if(from?.stride&&to?.stride&&dt>0&&dt<.6)
  stride=change.share===1?to.stride:from.stride+(to.stride-from.stride)*smooth(blendAt(change,t-dt*.5))
 a.steps+=moved/(stride*scale);a.stepAt=walked
 return name
}
// Row of a walking clip.
export function strideRow(a,clips,name){
 const c=clips[name]||clips.Walk,n=c.strides||1
 return c.start+frac(a.steps/n)*c.count
}
export function restRow(a,clips,name,t){
 const c=clips[name]||clips[OTHER[name]]||clips.Idle
 if(name==='SitDown'||name==='StandUp'){
  const seated=a.seatBlend??(a.activity==='sit'?1:0)
  return c.start+Math.min(.999,Math.max(0,name==='SitDown'?seated:1-seated))*c.count
 }
 const s=a.restClip,from=s?.now===name?s.origin:s?.was===name?s.previous:clipOrigin(a,name)
 if(c.once){
  // Played through once and held: from the moment the move, the gesture or the turn of the reel began.
  return c.start+(from===undefined?.9999:Math.min(.9999,Math.max(0,(t-from)/c.duration)))*c.count
 }
 if(from!==undefined)return c.start+frac(Math.max(0,t-from)/c.duration)*c.count
 const rate=.93+.14*frac(a.id*.3319+.6)
 return c.start+frac(t/c.duration*rate+a.id*.6341)*c.count
}
const OTHER={SmokeWait:'IdleC'}
// A joint of a pose as a matrix, for things people carry.
export function jointMatrix(lib,row,joint,out,other=0,weight=0){
 const r=Math.floor(row),f=row-r,m=lib.matrices,a=r*lib.width+joint*12,b=a+lib.width
 const q=Math.floor(other),g=other-q,c=q*lib.width+joint*12,d=c+lib.width
 const v=k=>{
  const first=m[a+k]*(1-f)+m[b+k]*f
  if(!weight)return first/UNIT
  return (first*(1-weight)+(m[c+k]*(1-g)+m[d+k]*g)*weight)/UNIT
 }
 return out.set(v(0),v(1),v(2),v(3),v(4),v(5),v(6),v(7),v(8),v(9),v(10),v(11),0,0,0,1)
}
