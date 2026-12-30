// What people remember of the player.
// One record for each person, kept in the browser (zv-ljudi), at most MOST of them:
//   {met, used:[what was told], like:-5..5, d:[[what,when,extra,settled]...], last, said:[thread,when]}
// The first two were there before, so an old memory stays valid.
//   const mind=createMind(storage)
//   mind.of(key)  mind.deed(key,'near',extra)  mind.open(key)  mind.settle(key)
export const KEEP='zv-ljudi',MOST=140,DEEDS=7,TOLD=90
const {min,max,round}=Math
const clamp=(v,a=-5,b=5)=>max(a,min(b,v))
// How each thing changes the opinion. grudge: it comes up at the next meeting until it is settled.
export const DEED={
 talked:{like:.15},friendly:{like:.4},
 near:{like:-.5,grudge:1},
 sorry:{like:.5}
}
export function createMind(memory=null,{now=()=>Date.now()/1000}={}){
 let known={},dirty=0
 try{const o=JSON.parse(memory?.getItem(KEEP)||'{}');if(o&&typeof o==='object'&&!Array.isArray(o))known=o}catch{}
 // Whatever was written there by hand or by an older game must not stop a talk.
 for(const [k,r] of Object.entries(known))if(!r||typeof r!=='object')delete known[k];else{r.met=+r.met||0;if(!Array.isArray(r.used))r.used=[];if(r.d&&!Array.isArray(r.d))delete r.d;if(r.like!==undefined&&!Number.isFinite(r.like))delete r.like}
 // What an older game wrote about blows and thefts is forgotten, and so is the anger about it.
 for(const r of Object.values(known))if(r.d){const kept=r.d.filter(d=>Array.isArray(d)&&Object.hasOwn(DEED,d[0])&&Number.isFinite(d[1]));if(kept.length<r.d.length){r.d=kept;r.like=Math.max(0,r.like||0)}}
 const weight=r=>(r.d?.some(d=>DEED[d[0]].grudge&&!d[3])?6:0)+Math.abs(r.like||0)+min(3,r.met*.3)+((r.last||0)/1e6)*1e-3
 function save(){
  const keys=Object.keys(known)
  if(keys.length>MOST){keys.sort((a,b)=>weight(known[a])-weight(known[b])||(known[a].last||0)-(known[b].last||0));for(const k of keys.slice(0,keys.length-MOST))delete known[k]}
  dirty=0;try{memory?.setItem(KEEP,JSON.stringify(known))}catch{}
 }
 const of=key=>known[key]??={met:0,used:[]}
 const like=key=>known[key]?.like||0
 function put(r,what,extra,settled){
  const at=round(now()),same=r.d?.find(d=>d[0]===what&&!d[3]&&at-d[1]<90)
  if(same){same[1]=at;if(extra!==undefined&&extra!==null)same[2]=extra;return false}
  ;(r.d??=[]).push(settled?[what,at,extra??0,1]:extra===undefined||extra===null?[what,at]:[what,at,extra])
  if(r.d.length>DEEDS){const k=r.d.findIndex(d=>d[3]||!DEED[d[0]]?.grudge);r.d.splice(k<0?0:k,1)}
  r.last=at;return true
 }
 function deed(key,what,extra,{times=1}={}){
  if(!key||!Object.hasOwn(DEED,what))return null
  const r=of(key),w=DEED[what]?.like||0
  // The third blow of the same quarrel weighs less than the first.
  const fresh=put(r,what,extra)
  r.like=round(clamp((r.like||0)+w*times*(fresh?1:.12))*100)/100
  save();return r
 }
 // The heaviest thing that stands between the two, or null.
 function open(key){
  const l=(known[key]?.d||[]).filter(d=>!d[3]&&DEED[d[0]]?.grudge).sort((a,b)=>DEED[b[0]].grudge-DEED[a[0]].grudge||b[1]-a[1])
  return l.length?{what:l[0][0],at:l[0][1],ago:max(0,now()-l[0][1]),extra:l[0][2],n:l.length}:null
 }
 function settle(key){for(const d of known[key]?.d||[])if(!d[3]&&DEED[d[0]]?.grudge){d.length=Math.max(3,d.length);d[2]??=0;d[3]=1}
  save()}
 const count=(key,what,within=1e9)=>(known[key]?.d||[]).filter(d=>d[0]===what&&now()-d[1]<within).length
 function told(key,id){const r=of(key);if(!r.used.includes(id))r.used.push(id);if(r.used.length>TOLD)r.used.splice(0,r.used.length-TOLD);save()}
 return {get known(){return known},of,like,deed,open,settle,count,told,save,
  has:(key,id)=>!!known[key]?.used.includes(id),
  nudge(key,n){const r=of(key);r.like=round(clamp((r.like||0)+n)*100)/100;save()},
  forget(){for(const k in known)delete known[k];save()}}
}
