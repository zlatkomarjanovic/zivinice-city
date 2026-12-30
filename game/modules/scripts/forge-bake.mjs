// The whole bodies of the ActionForge clips on our skeleton, written to forge-clips.js.
//   node forge-bake.mjs ../Assets/People/actionforge_13_clips.glb
// Source: export of https://actionforge.app/ (Quaternius mannequin and motion, CC0 1.0, noted in the
// file itself under asset.copyright and extras.license). Only motion is kept, no mesh.
// Until 26 December 2026 only the directions of the shoulders and arms were taken over.
// Now: hips, spine, neck, head, collar bones, arms, hands, legs, feet, toes and fingers.
//  hips, spine, head   the turn away from the rest pose of the mannequin (upright in both)
//  arms and legs       direction of both bones and the hinge of elbow and knee, so that the T-pose of
//                      the mannequin and the hanging arms of our people do not matter
//  hands, feet         fingers and thumb, sole and toes
// The three fights and the two punches stay out: body-moves.js has better ones for our bodies.
import {readFileSync,writeFileSync} from 'node:fs'
import {Vector3,Quaternion,AnimationMixer} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {plainSkeleton,newPose,reach,bend,fromMatrix,turned,J,N} from './body-rig.js'
const data=readFileSync(process.argv[2])
const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
const S=plainSkeleton(),bone=n=>scene.getObjectByName(n),at=n=>bone(n).getWorldPosition(new Vector3()),turnOf=n=>bone(n).getWorldQuaternion(new Quaternion())
// name here: clip there, pictures, loop, stride (walking on the spot)
const WANT={ForgeWalk:['walk_loop',24,1,1],ForgeFormal:['walk_formal_loop',24,1,1],ForgeJog:['jog_fwd_loop',24,1,1],ForgeIdle:['idle_loop',20,1],ForgeFold:['idle_foldarms_loop',20,1],
 ForgeTalk:['idle_talking_loop',32,1],ForgeCall:['idle_talkingphone_loop',32,1],ForgeSit:['sitting_idle_loop',12,1],ForgeDrive:['driving_loop',12,1],ForgeRoll:['roll',30,0]}
const TRUNK=[[J.pelvis,'pelvis'],[J.spine,'spine_01'],[J.waist,'spine_02'],[J.chest,'spine_03'],[J.neck,'neck_01'],[J.head,'Head'],[J.clavL,'clavicle_l'],[J.clavR,'clavicle_r']]
scene.updateMatrixWorld(true)
const rest=Object.fromEntries(TRUNK.map(([,n])=>[n,turnOf(n).invert()])),hipHigh=at('pelvis').y,restFoot={},restToe={}
for(const s of ['l','r'])for(const [o,a,b] of [[restFoot,'foot_','ball_'],[restToe,'ball_','ball_leaf_']]){const d=at(b+s).sub(at(a+s));d.y=0;o[s]={inv:turnOf(a+s).invert(),dir:d.normalize()}}
const mixer=new AnimationMixer(scene)
const each=(clip,n,loop,fn)=>{const a=mixer.clipAction(clip).reset().play();for(let i=0;i<n;i++){mixer.setTime(clip.duration*i/(loop?n:n-1)*.99999);scene.updateMatrixWorld(true);fn(i)}a.stop();mixer.uncacheAction(clip)}
// The axis elbow and knee turn about, seen from the bone above: from all pictures with a clear bend.
const hinges={}
for(const s of ['l','r'])for(const [a,b,c] of [['upperarm_','lowerarm_','hand_'],['thigh_','calf_','foot_']]){
 const sum=new Vector3()
 for(const clip of animations)each(clip,12,true,()=>{const u=at(b+s).sub(at(a+s)).normalize(),l=at(c+s).sub(at(b+s)).normalize(),k=a[0]==='u'?u.clone().cross(l):l.clone().cross(u).negate();if(k.length()>.35)sum.add(k.applyQuaternion(turnOf(a+s).invert()))})
 hinges[a+s]=sum.normalize()
}
const M=(a0,k0,a,k,Q,o)=>{
 const c0=new Vector3().crossVectors(a0,k0),c=new Vector3().crossVectors(a,k),m=[]
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)m.push(a.getComponent(i)*a0.getComponent(j)+k.getComponent(i)*k0.getComponent(j)+c.getComponent(i)*c0.getComponent(j))
 fromMatrix(...m,Q,o)
}
const V=a=>new Vector3(...a),square=(k,a)=>k.addScaledVector(a,-k.dot(a)).normalize(),flat=v=>v.setY(0).normalize(),UP=new Vector3(0,1,0)
const out={},p=new Float64Array(N*3)
for(const [name,[from,n,loop,walks]] of Object.entries(WANT)){
 const clip=animations.find(c=>c.name===from),poses=[],lift=S.hip/hipHigh
 if(!clip)throw Error('Missing '+from)
 each(clip,n,loop,()=>{
  const pose=newPose(),{Q,P}=pose,put=(j,q)=>q.toArray(Q,4*j)
  for(const [j,b] of TRUNK)put(j,turnOf(b).multiply(rest[b]))
  for(const [i,s] of ['l','r'].entries()){
   // Legs: the hinge of the knee points to the left of the person on both sides.
   for(const [limb,a,b,c] of [[i,'upperarm_','lowerarm_','hand_'],[2+i,'thigh_','calf_','foot_']]){
    const g=S.limbs[limb],u=at(b+s).sub(at(a+s)).normalize(),l=at(c+s).sub(at(b+s)).normalize(),k=hinges[a+s].clone().applyQuaternion(turnOf(a+s))
    if(limb>1&&k.clone().applyQuaternion(turnOf('pelvis').multiply(rest.pelvis).invert()).x<0)k.negate()
    M(V(g.u),V(g.ku),u,square(k.clone(),u),Q,4*g.a);M(V(g.l),V(g.kl),l,square(k,l),Q,4*g.b)
   }
   const h=S.hands[i],w=at('hand_'+s),f=at('middle_01_'+s).sub(w).normalize(),t=square(at('thumb_01_'+s).sub(w),f)
   M(V(h.f),V(h.t),f,t,Q,4*(i?J.handR:J.handL))
   for(const [j,table,b,own] of [[i?J.footR:J.footL,restFoot,'foot_',i?[J.footR,J.toeR]:[J.footL,J.toeL]],[i?J.toeR:J.toeL,restToe,'ball_',i?[J.footR,J.toeR]:[J.footL,J.toeL]]]){
    const D=turnOf(b+s).multiply(table[s].inv),mine=flat(new Vector3(...[0,1,2].map(k=>S.bind[3*own[1]+k]-S.bind[3*own[0]+k])))
    M(mine,UP,table[s].dir.clone().applyQuaternion(D),UP.clone().applyQuaternion(D),Q,4*j)
   }
   const c=at('middle_02_'+s).sub(at('middle_01_'+s)).normalize();pose.curl[i]=Math.min(1,Math.acos(Math.min(1,Math.max(-1,c.dot(f))))/1.35)
  }
  const hip=at('pelvis');P[0]=hip.x*lift;P[1]=hip.y*lift;P[2]=(hip.z+.05)*lift
  poses.push(pose)
 })
 // Soles on the ground: the lowest of heel and ball over the whole clip decides.
 const low=q=>{reach(S,q,p);let y=9;const v=new Float64Array(3);for(const j of [J.footL,J.footR]){turned(q.Q,4*j,0,-.1016,-.05,v,0);y=Math.min(y,p[3*j+1]+v[1]);y=Math.min(y,p[3*(j+1)+1]-.002)}return y}
 const lows=poses.map(low)
 if(name==='ForgeRoll')poses.forEach((q,i)=>{q.P[1]-=Math.min(0,lows[i])})
 else{const y=Math.min(...lows);for(const q of poses)q.P[1]-=y}
 let first=0,stride
 if(walks){
  // The left foot far in front begins the step, as in the recordings of people/motion.py.
  const z=poses.map(q=>{reach(S,q,p);return [p[3*J.footL+2]-q.P[2],p[3*J.footR+2]-q.P[2],Math.min(p[3*J.toeL+1],p[3*J.footL+1]-.1),Math.min(p[3*J.toeR+1],p[3*J.footR+1]-.1)]})
  first=z.reduce((a,b,i)=>z[a][0]<b[0]?i:a,0)
  // The clip walks on: the way of the hips from one step to the same step is the stride, out it goes.
  const way=poses[n-1].P[2]-poses[0].P[2];stride=way*n/(n-1)
  // The loop does not hold its last picture twice, so the pace of the first half decides the rest.
  poses.forEach((q,i)=>q.P[2]-=stride*i/n)
  const middle=poses.reduce((a,q)=>a+q.P[2],0)/n;for(const q of poses)q.P[2]-=middle
 }
 // The roll goes along the ground: its way is kept beside the pictures, metres after each of them.
 const path=[]
 if(!loop){const a=poses[0].P[2];for(const q of poses){path.push(+(q.P[2]-a).toFixed(2));q.P[2]=0}}
 // The mannequin stands like a fighter. Our people stand with the feet below the hips.
 if(/Idle|Fold|Talk|Call/.test(name))for(const q of poses){
  reach(S,q,p)
  const feet=[J.footL,J.footR].map(j=>[p[3*j]*.56,p[3*j+1],p[3*j+2]*.7]),knees=[J.calfL,J.calfR].map((j,i)=>[p[3*j]-(p[3*(j-1)]+p[3*(j+1)])/2,0,p[3*j+2]-(p[3*(j-1)+2]+p[3*(j+1)+2])/2+.02])
  q.P[1]=Math.min(S.hip*.99,q.P[1]+.035);reach(S,q,p)
  feet.forEach((f,i)=>{const h=i?J.thighR:J.thighL;bend(S,2+i,q.Q,p[3*h],p[3*h+1],p[3*h+2],...f,knees[i][0]*.5,0,knees[i][2]+.1)})
 }
 const cells=[],m=loop?n+1:n
 for(let i=0;i<m;i++){
  const q=poses[loop?(first+i)%n:i]
  // The smaller three numbers of each turn, the fourth is positive.
  for(let j=0;j<N;j++){const s=q.Q[4*j+3]<0?-1:1;for(let k=0;k<3;k++)cells.push(Math.round(q.Q[4*j+k]*s*32767))}
  cells.push(...Array.from(q.P,x=>Math.round(x*1e4)),Math.round(q.curl[0]*1e4),Math.round(q.curl[1]*1e4))
 }
 out[name]={count:m-1,duration:+clip.duration.toFixed(4),...loop?{}:{once:1},...stride?{stride:+stride.toFixed(4)}:{},...path.length?{path}:{},data:Buffer.from(Int16Array.from(cells).buffer).toString('base64')}
 console.log(name,m,'pictures',clip.duration.toFixed(2)+' s',stride?'stride '+stride.toFixed(2)+' m, '+(stride/clip.duration).toFixed(2)+' m/s':'',path.length?'way '+path.at(-1)+' m':'','lowest sole before',Math.min(...lows).toFixed(3))
}
const text='// CC0 1.0: motion by Quaternius, exported from https://actionforge.app/. See forge-bake.mjs for the source and the way it is written.\nexport default '+JSON.stringify(out).replace(/("Forge)/g,'\n $1')+'\n'
writeFileSync('forge-clips.js',text);console.log('forge-clips.js',(text.length/1024).toFixed(0)+' KB')
