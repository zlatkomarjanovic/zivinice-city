// One body, two skeletons. The man of the player (player.glb) and the people of the street
// (rigs.json) have the same bones and the same bind pose, and in both every turn can be read as a
// turn from that bind pose in the axes of the model (x to the person's left, y up, z ahead).
// So a pose is 22 turns and the place of the pelvis. ragdoll.js, body-moves.js and combat.js
// only know this form; the two adapters at the end carry it over to the real bones.
const {sin,cos,abs,min,max,sqrt,hypot,acos,PI}=Math
export const N=22
export const J={pelvis:0,spine:1,waist:2,chest:3,neck:4,head:5,clavL:6,armL:7,foreL:8,handL:9,clavR:10,armR:11,foreR:12,handR:13,
 thighL:14,calfL:15,footL:16,toeL:17,thighR:18,calfR:19,footR:20,toeR:21}
export const PARENT=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
// Row of rigs.json for each of the 22.
export const STREET=[0,1,2,3,4,5,6,7,8,9,16,17,18,19,26,27,28,29,30,31,32,33]
const PLAYER=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand',
 'LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']

// ---- turns [x,y,z,w] inside flat arrays, a: first index ----
export function qmul(A,a,B,b,O,o){
 const x=A[a],y=A[a+1],z=A[a+2],w=A[a+3],u=B[b],v=B[b+1],s=B[b+2],c=B[b+3]
 O[o]=w*u+x*c+y*s-z*v;O[o+1]=w*v-x*s+y*c+z*u;O[o+2]=w*s+x*v-y*u+z*c;O[o+3]=w*c-x*u-y*v-z*s
}
// The turn A undone, then B: conj(A)*B.
export function qrel(A,a,B,b,O,o){
 const x=-A[a],y=-A[a+1],z=-A[a+2],w=A[a+3],u=B[b],v=B[b+1],s=B[b+2],c=B[b+3]
 O[o]=w*u+x*c+y*s-z*v;O[o+1]=w*v-x*s+y*c+z*u;O[o+2]=w*s+x*v-y*u+z*c;O[o+3]=w*c-x*u-y*v-z*s
}
export function qnorm(A,a){const n=1/(hypot(A[a],A[a+1],A[a+2],A[a+3])||1);A[a]*=n;A[a+1]*=n;A[a+2]*=n;A[a+3]*=n}
export function turned(A,a,x,y,z,O,o){
 const u=A[a],v=A[a+1],s=A[a+2],w=A[a+3],p=2*(v*z-s*y),q=2*(s*x-u*z),r=2*(u*y-v*x)
 O[o]=x+w*p+v*r-s*q;O[o+1]=y+w*q+s*p-u*r;O[o+2]=z+w*r+u*q-v*p
}
export function unturned(A,a,x,y,z,O,o){
 const u=-A[a],v=-A[a+1],s=-A[a+2],w=A[a+3],p=2*(v*z-s*y),q=2*(s*x-u*z),r=2*(u*y-v*x)
 O[o]=x+w*p+v*r-s*q;O[o+1]=y+w*q+s*p-u*r;O[o+2]=z+w*r+u*q-v*p
}
// Yaw about y first, then pitch about x (forward), then roll about z.
export function euler(pitch,yaw,roll,O,o){
 const a=sin(pitch/2),b=cos(pitch/2),c=sin(yaw/2),d=cos(yaw/2),e=sin(roll/2),f=cos(roll/2)
 O[o]=d*a*f+c*b*e;O[o+1]=c*b*f-d*a*e;O[o+2]=d*b*e-c*a*f;O[o+3]=d*b*f+c*a*e
}
export function axis(x,y,z,t,O,o){const s=sin(t/2);O[o]=x*s;O[o+1]=y*s;O[o+2]=z*s;O[o+3]=cos(t/2)}
export function mix(A,a,B,b,t,O,o){
 const d=A[a]*B[b]+A[a+1]*B[b+1]+A[a+2]*B[b+2]+A[a+3]*B[b+3],s=d<0?-t:t,r=1-t
 // Far apart: at an even pace, near together the short way does.
 let p=r,q=s
 if(abs(d)<.94){const w=acos(min(1,abs(d))),k=1/sin(w);p=sin(r*w)*k;q=sin(t*w)*k*(d<0?-1:1)}
 for(let k=0;k<4;k++)O[o+k]=A[a+k]*p+B[b+k]*q
 qnorm(O,o)
}
// Turn that brings the pair of directions (a0,k0) to (a,k). Both pairs at right angles.
const M=new Float64Array(9)
function frames(a0,k0,a,k,O,o){
 const c0=[a0[1]*k0[2]-a0[2]*k0[1],a0[2]*k0[0]-a0[0]*k0[2],a0[0]*k0[1]-a0[1]*k0[0]]
 const cx=a[1]*k[2]-a[2]*k[1],cy=a[2]*k[0]-a[0]*k[2],cz=a[0]*k[1]-a[1]*k[0]
 for(let j=0;j<3;j++){M[j]=a[0]*a0[j]+k[0]*k0[j]+cx*c0[j];M[3+j]=a[1]*a0[j]+k[1]*k0[j]+cy*c0[j];M[6+j]=a[2]*a0[j]+k[2]*k0[j]+cz*c0[j]}
 fromMatrix(M[0],M[1],M[2],M[3],M[4],M[5],M[6],M[7],M[8],O,o)
}
// Rows of a turning matrix, any even scale.
export function fromMatrix(a,b,c,d,e,f,g,h,i,O,o){
 const n=1/(hypot(a,d,g)||1);a*=n;b*=n;c*=n;d*=n;e*=n;f*=n;g*=n;h*=n;i*=n
 const t=a+e+i
 if(t>0){const s=.5/sqrt(t+1);O[o+3]=.25/s;O[o]=(h-f)*s;O[o+1]=(c-g)*s;O[o+2]=(d-b)*s}
 else if(a>e&&a>i){const s=2*sqrt(max(1e-9,1+a-e-i));O[o+3]=(h-f)/s;O[o]=.25*s;O[o+1]=(b+d)/s;O[o+2]=(c+g)/s}
 else if(e>i){const s=2*sqrt(max(1e-9,1+e-a-i));O[o+3]=(c-g)/s;O[o]=(b+d)/s;O[o+1]=.25*s;O[o+2]=(f+h)/s}
 else{const s=2*sqrt(max(1e-9,1+i-a-e));O[o+3]=(d-b)/s;O[o]=(c+g)/s;O[o+1]=(f+h)/s;O[o+2]=.25*s}
 qnorm(O,o)
}

export const newPose=()=>{const Q=new Float64Array(N*4);for(let i=0;i<N;i++)Q[4*i+3]=1;return {Q,P:new Float64Array(3),curl:[.3,.3]}}
export function copyPose(from,to){to.Q.set(from.Q);to.P.set(from.P);to.curl[0]=from.curl[0];to.curl[1]=from.curl[1];return to}
export function blendPose(a,b,t,out){
 for(let i=0;i<N;i++)mix(a.Q,4*i,b.Q,4*i,t,out.Q,4*i)
 for(let k=0;k<3;k++)out.P[k]=a.P[k]+(b.P[k]-a.P[k])*t
 for(let k=0;k<2;k++)out.curl[k]=a.curl[k]+(b.curl[k]-a.curl[k])*t
 return out
}

// Bones in metres from the 37 or so rows of a bind pose: [x,y,z] of each of the 22, the finger joints
// and what follows from them. points: list of [x,y,z] in the order of J.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(...a)
const unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const square=(a,n)=>{const d=dot(a,n);return unit([a[0]-n[0]*d,a[1]-n[1]*d,a[2]-n[2]*d])}
export function skeleton(points,thumbs,fingers){
 const B=new Float64Array(N*3),O=new Float64Array(N*3)
 points.forEach((p,i)=>B.set(p,3*i))
 for(let i=1;i<N;i++)for(let k=0;k<3;k++)O[3*i+k]=B[3*i+k]-B[3*PARENT[i]+k]
 const limb=(a,b,c,side)=>{
  const u=sub(points[b],points[a]),l=sub(points[c],points[b]),du=unit(u),dl=unit(l)
  // Positive about the hinge bends the joint the way it can go.
  const h=side?unit(cross(u,l)):null
  return {a,b,c,A:len(u),B:len(l),u:du,l:dl,ku:side?square(h,du):square([1,0,0],du),kl:side?square(h,dl):square([1,0,0],dl)}
 }
 const limbs=[limb(J.armL,J.foreL,J.handL,1),limb(J.armR,J.foreR,J.handR,1),limb(J.thighL,J.calfL,J.footL,0),limb(J.thighR,J.calfR,J.footR,0)]
 const hands=[0,1].map(i=>{
  const w=points[i?J.handR:J.handL],f=unit(sub(fingers[i],w)),t=square(sub(thumbs[i],w),f),s=i?1:-1,n=i?cross(t,f):cross(f,t)
  return {f,t,n,bend:[s*t[0],s*t[1],s*t[2]],thumb:unit(cross(t,n))}
 })
 return {bind:B,offset:O,limbs,hands,hip:B[1]}
}
export const streetSkeleton=bind=>skeleton(STREET.map(j=>bind[j].slice(4)),[bind[10],bind[20]].map(b=>b.slice(4)),[bind[14],bind[24]].map(b=>b.slice(4)))

// Places of all joints in the space of the pose.
export function reach(s,pose,out=new Float64Array(N*3)){
 const {Q,P}=pose,o=s.offset
 out[0]=P[0];out[1]=P[1];out[2]=P[2]
 for(let i=1;i<N;i++){const p=PARENT[i];turned(Q,4*p,o[3*i],o[3*i+1],o[3*i+2],out,3*i);out[3*i]+=out[3*p];out[3*i+1]+=out[3*p+1];out[3*i+2]+=out[3*p+2]}
 return out
}
// Two bones to a place. from: joint place, to: goal, pole: where elbow or knee points.
const a=[0,0,0],p=[0,0,0],k=[0,0,0],u=[0,0,0],l=[0,0,0]
export function bend(s,limb,Q,fx,fy,fz,tx,ty,tz,px,py,pz){
 const g=s.limbs[limb],{A,B}=g
 let x=tx-fx,y=ty-fy,z=tz-fz,d=hypot(x,y,z)||1e-6
 a[0]=x/d;a[1]=y/d;a[2]=z/d
 // Never quite straight, never folded flat.
 d=min(A+B-.0012,max(abs(A-B)+.09,d))
 let h=px*a[0]+py*a[1]+pz*a[2]
 p[0]=px-a[0]*h;p[1]=py-a[1]*h;p[2]=pz-a[2]*h
 h=hypot(p[0],p[1],p[2])
 if(h<1e-4){p[0]=a[1];p[1]=-a[0];p[2]=0;h=hypot(p[0],p[1])||1}
 p[0]/=h;p[1]/=h;p[2]/=h
 const along=(A*A-B*B+d*d)/(2*d),across=sqrt(max(0,A*A-along*along))
 k[0]=p[1]*a[2]-p[2]*a[1];k[1]=p[2]*a[0]-p[0]*a[2];k[2]=p[0]*a[1]-p[1]*a[0]
 for(let i=0;i<3;i++){u[i]=(a[i]*along+p[i]*across)/A;l[i]=(a[i]*(d-along)-p[i]*across)/B}
 frames(g.u,g.ku,u,k,Q,4*g.a);frames(g.l,g.kl,l,k,Q,4*g.b)
}

// ---- the street people: matrices of rigs.json, 16 numbers a bone ----
export function readStreet(M,bind,pose){
 const {Q,P}=pose
 for(let i=0;i<N;i++){const m=16*STREET[i];fromMatrix(M[m],M[m+4],M[m+8],M[m+1],M[m+5],M[m+9],M[m+2],M[m+6],M[m+10],Q,4*i)}
 const b=bind[0]
 for(let q=0;q<3;q++)P[q]=M[q]*b[4]+M[q+4]*b[5]+M[q+8]*b[6]+M[q+12]
 return pose
}
function matrix(Q,q,px,py,pz,b,M,m){
 const x=Q[q],y=Q[q+1],z=Q[q+2],w=Q[q+3],A=1-2*(y*y+z*z),B=2*(x*y-z*w),C=2*(x*z+y*w),D=2*(x*y+z*w),E=1-2*(x*x+z*z),F=2*(y*z-x*w),G=2*(x*z-y*w),H=2*(y*z+x*w),I=1-2*(x*x+y*y)
 M[m]=A;M[m+1]=D;M[m+2]=G;M[m+3]=0;M[m+4]=B;M[m+5]=E;M[m+6]=H;M[m+7]=0;M[m+8]=C;M[m+9]=F;M[m+10]=I;M[m+11]=0
 M[m+12]=px-A*b[4]-B*b[5]-C*b[6];M[m+13]=py-D*b[4]-E*b[5]-F*b[6];M[m+14]=pz-G*b[4]-H*b[5]-I*b[6];M[m+15]=1
}
const at=new Float64Array(N*3),f1=new Float64Array(4),f2=new Float64Array(4),v3=new Float64Array(3)
export function writeStreet(s,pose,bind,M){
 const {Q,curl}=pose
 reach(s,pose,at)
 for(let i=0;i<N;i++)matrix(Q,4*i,at[3*i],at[3*i+1],at[3*i+2],bind[STREET[i]],M,16*STREET[i])
 // Jaw and lids go with the head.
 for(let j=34;j<37;j++){const b=bind[j],h=bind[5];turned(Q,4*J.head,b[4]-h[4],b[5]-h[5],b[6]-h[6],v3,0);matrix(Q,4*J.head,at[15]+v3[0],at[16]+v3[1],at[17]+v3[2],b,M,16*j)}
 for(let i=0;i<2;i++){
  const hand=i?19:9,w=i?J.handR:J.handL,g=s.hands[i],c=curl[i]
  for(let n=0;n<3;n++){
   const first=hand+1+2*n,ax=n?g.bend:g.thumb
   axis(ax[0],ax[1],ax[2],n?1.35*c:.55*c,f2,0);qmul(Q,4*w,f2,0,f1,0)
   let b=bind[first],h=bind[hand];turned(Q,4*w,b[4]-h[4],b[5]-h[5],b[6]-h[6],v3,0)
   const x=at[3*w]+v3[0],y=at[3*w+1]+v3[1],z=at[3*w+2]+v3[2]
   matrix(f1,0,x,y,z,b,M,16*first)
   h=b;b=bind[first+1];turned(f1,0,b[4]-h[4],b[5]-h[5],b[6]-h[6],v3,0)
   axis(ax[0],ax[1],ax[2],n?1.7*c:.8*c,f2,0);qmul(f1,0,f2,0,f1,0)
   matrix(f1,0,x+v3[0],y+v3[1],z+v3[2],b,M,16*(first+1))
  }
 }
}

// ---- the man of the player: bones of three.js ----
export function playerBones(model){
 const bones=PLAYER.map(n=>model.getObjectByName(n)),place=o=>[o.x,o.y,o.z]
 if(bones.some(b=>!b))return null
 const F=['Index','Middle','Ring','Pinky'],points=[]
 // Bind turns are identity: the places add up along the chain.
 bones.forEach((b,i)=>points.push(i?place(b.position).map((v,k)=>v+points[PARENT[i]][k]):place(b.position)))
 const ends=['Left','Right'].map((n,i)=>{const w=points[i?J.handR:J.handL],on=f=>place(model.getObjectByName(n+'Hand'+f).position).map((v,k)=>v+w[k]);return [on('Thumb1'),on('Middle1')]})
 const s=skeleton(points,ends.map(e=>e[0]),ends.map(e=>e[1]))
 const digits=['Left','Right'].map(n=>({thumb:[1,2,3].map(k=>model.getObjectByName(n+'HandThumb'+k)),rest:F.map(f=>[1,2,3].map(k=>model.getObjectByName(n+'Hand'+f+k)))}))
 return {bones,skeleton:s,digits,
  read(pose){
   const {Q,P}=pose
   for(let i=0;i<N;i++){const q=bones[i].quaternion;f1[0]=q.x;f1[1]=q.y;f1[2]=q.z;f1[3]=q.w;if(i)qmul(Q,4*PARENT[i],f1,0,Q,4*i);else Q.set(f1)}
   P[0]=bones[0].position.x;P[1]=bones[0].position.y;P[2]=bones[0].position.z
   return pose
  },
  // share: how much of the pose for the upper and the lower half.
  write(pose,fists=1){
   const {Q,P,curl}=pose
   bones[0].position.set(P[0],P[1],P[2])
   for(let i=0;i<N;i++){if(i)qrel(Q,4*PARENT[i],Q,4*i,f1,0);else f1.set(Q.subarray(0,4));bones[i].quaternion.set(f1[0],f1[1],f1[2],f1[3])}
   if(fists>0)for(let i=0;i<2;i++){
    const g=s.hands[i],c=curl[i],set=(b,ax,t)=>{if(!b)return;axis(ax[0],ax[1],ax[2],t,f1,0);const q=b.quaternion;f2[0]=q.x;f2[1]=q.y;f2[2]=q.z;f2[3]=q.w;mix(f2,0,f1,0,fists,f1,0);q.set(f1[0],f1[1],f1[2],f1[3])}
    digits[i].thumb.forEach((b,k)=>set(b,g.thumb,[.55,.5,.5][k]*c))
    for(const row of digits[i].rest)row.forEach((b,k)=>set(b,g.bend,[1.35,1.5,.9][k]*c))
   }
  }}
}
// From the space of the model to the town and back. turn: the way the game counts it.
const yq=new Float64Array(4)
export function toWorld(pose,x,y,z,turn,scale,out){
 axis(0,1,0,PI-turn,yq,0)
 for(let i=0;i<N;i++)qmul(yq,0,pose.Q,4*i,out.Q,4*i)
 turned(yq,0,pose.P[0]*scale,pose.P[1]*scale,pose.P[2]*scale,out.P,0)
 out.P[0]+=x;out.P[1]+=y;out.P[2]+=z;out.curl[0]=pose.curl[0];out.curl[1]=pose.curl[1]
 return out
}
export function toModel(pose,x,y,z,turn,scale,out){
 axis(0,1,0,PI-turn,yq,0)
 const px=pose.P[0]-x,py=pose.P[1]-y,pz=pose.P[2]-z
 for(let i=0;i<N;i++)qrel(yq,0,pose.Q,4*i,out.Q,4*i)
 unturned(yq,0,px/scale,py/scale,pz/scale,out.P,0)
 out.curl[0]=pose.curl[0];out.curl[1]=pose.curl[1]
 return out
}
// Bones of an average man, for bodies that nobody draws in detail.
const PLAIN=[[0,0.8952,0],[0,1.0154,-0.0016],[0,1.1685,-0.0086],[0,1.3212,-0.0197],[0,1.5208,-0.0122],[0,1.5871,0.0081],[0.0728,1.4594,-0.0236],[0.2104,1.4281,-0.0254],[0.4161,1.2299,-0.0192],[0.5876,1.0456,0.0809],[-0.0728,1.4594,-0.0236],[-0.2104,1.4281,-0.0254],[-0.4161,1.2299,-0.0192],[-0.5876,1.0456,0.0809],[0.0884,0.8952,0],[0.1095,0.497,0.0163],[0.117,0.1016,-0.0145],[0.1511,0.0024,0.1193],[-0.0884,0.8952,0],[-0.1095,0.497,0.0163],[-0.117,0.1016,-0.0145],[-0.1511,0.0024,0.1193],[0.5886,1.0267,0.1186],[-0.5886,1.0267,0.1186],[0.6464,0.9765,0.1112],[-0.6464,0.9765,0.1112]]
export const plainSkeleton=()=>skeleton(PLAIN.slice(0,N),[PLAIN[N],PLAIN[N+1]],[PLAIN[N+2],PLAIN[N+3]])
