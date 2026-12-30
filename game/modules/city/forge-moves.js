// Motions of the everyday that no recording on this machine has, written as pictures in the way of
// body-moves.js: places of hands, feet and hips in metres, two bones follow each of them, so the
// whole body takes part and shoes stay where they are put. Together with the ActionForge clips they
// are baked behind the recordings (people-pose.js), one version for each of the four skeletons, so
// that people beyond the skinned walkers do the same things.
//   loop   the last picture is the first one       once  played through, stays at the end
//   o      way of the person itself (forge-act.js moves the person along it)
import {STAND,row,mirror,WAY,sample,solve,AT} from './body-moves.js'
import {forgeClips,fitPose} from './forge-motion.js'
const BASE={...STAND,p:[0,.885,0],c:[.03,0,0]}
const FOLD={L:[-.09,1.255,.205],R:[.015,1.215,.225],l:[.5,-.5,.8],r:[-.8,-.6,.35],t:[.3,-.3],f:[.6,.6]}
// name: {base, loop or once, fps, keys: [seconds, way there, what differs from the picture before]}
// Anchor both wrists to the edges of a folded newspaper. Eyes scan, pause, then lift.
function reading(sit){
 const y=sit?.84:1.22,z=sit?.49:.38
 const base={...BASE,...sit&&{p:[0,.505,-.05],A:[.142,.102,.43],B:[-.13,.102,.38]},
  L:[.18,y,z],R:[-.18,y,z],l:[.42,-1,-.2],r:[-.42,-1,-.2],t:[-.42,.42],f:[.48,.48],
  c:[sit?.15:.055,0,0],h:[.45,.12,.02]}
 return {base,loop:6.2,fps:9,keys:[[0,'',{}],[1.25,'',{h:[.48,-.11,.02]}],
  [1.52,'',{h:[.5,.11,0]}],[3.2,'',{h:[.53,-.12,0],L:[.175,y-.02,z+.015],R:[-.18,y-.01,z]}],
  [3.9,'',{h:[.09,-.27,0],L:[.18,y-.07,z],R:[-.18,y-.08,z]}],[5,'',{h:[.04,.04,0]}],[6.2,'',base]]}
}
const OWN={
 News:reading(false),SitNews:reading(true),
 LookBack:{base:BASE,once:2.6,fps:10,keys:[[0,'',{}],[.45,'',{q:[0,.30,0],c:[.03,.72,0],h:[.0,.62,0],p:[.02,.88,0],L:[.31,.92,-.12],R:[-.19,.9,.20]}],[1.5,'',{q:[0,.33,0],c:[.03,.78,0],h:[.02,.72,0]}],[2.6,'',BASE]]},
 Watch:{base:BASE,once:2.8,fps:10,keys:[[0,'',{}],[.55,'',{L:[.05,1.20,.315],l:[1,-.65,-.1],t:[-1.1,0],h:[.38,.06,0],c:[.07,.05,0],f:[.4,.35]}],[1.7,'',{L:[.045,1.215,.31],h:[.40,.05,0]}],[2.1,'',{h:[.0,.3,0],L:[.12,1.1,.28]}],[2.8,'',BASE]]},
 Pocket:{base:BASE,once:3.2,fps:10,keys:[[0,'',{}],[.5,'',{R:[-.235,.93,-.02],r:[-.9,.1,-.7],h:[.3,-.35,0],c:[.06,-.08,.05]}],[1.1,'',{R:[-.225,.89,.0]}],[1.5,'',{R:[-.23,.96,.0]}],[2.0,'',{R:[-.13,1.10,.28],r:[-.8,-1,-.3],h:[.38,-.06,0],c:[.05,0,0],f:[.35,.6]}],[2.6,'',{R:[-.13,1.10,.28]}],[3.2,'',BASE]]},
 Cross:{base:BASE,once:7.5,fps:8,keys:[[0,'',{}],[.7,'',{...FOLD,p:[-.02,.883,0],h:[.03,.1,0]}],[2.4,'',{h:[.02,-.3,0],c:[.02,-.05,0]}],[4.2,'',{h:[.06,.15,0],p:[.02,.883,0]}],[5.9,'',{h:[.02,.3,0],c:[.02,.04,0]}],[6.7,'',{L:[.2,1.0,.2],R:[-.2,1.0,.2],h:[.03,0,0]}],[7.5,'',BASE]]},
 Stretch:{base:BASE,once:3.6,fps:9,keys:[[0,'',{}],[.7,'',{L:[.16,1.5,.26],R:[-.16,1.5,.26],l:[1,-.3,0],r:[-1,-.3,0],f:[.8,.8],c:[.02,0,0]}],[1.4,'',{p:[0,.9,.02],q:[-.05,0,0],c:[-.17,0,0],h:[-.24,0,0],L:[.20,1.93,.02],R:[-.20,1.93,.02],l:[1,.1,.3],r:[-1,.1,.3],u:[.12,.13],v:[.12,-.13]}],[2.2,'',{c:[-.19,.08,.07],L:[.24,1.93,-.02],R:[-.16,1.94,.0]}],[2.9,'',{p:[0,.885,0],q:[0,0,0],c:[.05,0,0],h:[.08,0,0],L:[.36,1.2,.12],R:[-.36,1.2,.12],u:[0,.13],v:[0,-.13],f:[.4,.4]}],[3.6,'',BASE]]},
 Cough:{base:BASE,once:2.7,fps:14,keys:[[0,'',{}],[.4,'',{R:[-.055,1.435,.215],r:[-.9,-.8,.1],f:[.35,1],h:[.16,.1,0],c:[.1,0,0]}],[.55,'<',{c:[.24,0,0],h:[.32,.1,0],p:[0,.872,-.02],R:[-.05,1.40,.26]}],[.8,'',{c:[.12,0,0],h:[.18,.1,0],p:[0,.88,0],R:[-.055,1.43,.22]}],[.95,'<',{c:[.27,0,0],h:[.34,.1,0],R:[-.05,1.39,.27]}],[1.25,'',{c:[.12,0,0],h:[.18,.1,0],R:[-.055,1.43,.22]}],[1.4,'<',{c:[.2,0,0],h:[.27,.1,0],R:[-.05,1.41,.24]}],[1.9,'',{c:[.06,0,0],h:[.05,0,0],R:[-.12,1.3,.25]}],[2.7,'',BASE]]},
}
export const written=Object.fromEntries(Object.entries(OWN).map(([name,m])=>{
 let now={...m.base};const keys=m.keys.map(([t,way,o])=>{now={...now,...o};return {t,way:WAY[way],v:row(now)}})
 return [name,{name,keys,duration:m.once||m.loop,loop:0,once:!!m.once,fps:m.fps}]
}))
// Seconds of every clip that is played through once, for the behaviour (forge-act.js, people-pose.js).
export const SECONDS=Object.fromEntries(Object.values(written).filter(m=>m.once).map(m=>[m.name,m.duration]))
const v=new Float64Array(200)
// Way of the person at a moment of such a clip, for legs of the average length: [left, ahead].
export function wayAt(name,t,out=[0,0]){sample(written[name],Math.min(t,written[name].duration),v);out[0]=v[AT.o];out[1]=v[AT.o+1];return out}
// Everything that is baked behind the recordings: {name,count,duration,once,stride,pose(skeleton,i,out)}.
export function ownClips(){
 const list=[]
 for(const c of Object.values(forgeClips()))list.push({name:c.name,count:c.count,duration:c.duration,...c.once&&{once:1},...c.stride&&{stride:c.stride},pose:(s,i,out)=>fitPose(c.poses[i],s,out)})
 for(const m of Object.values(written)){
  const count=Math.max(2,Math.round(m.duration*m.fps))
  list.push({name:m.name,count,duration:m.duration,...m.once&&{once:1},own:1,pose:(s,i,out)=>solve(s,sample(m,m.duration*i/count,v),out)})
 }
 return list
}
