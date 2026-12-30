// Who plays whom. A person of the crowd keeps one body for good, whatever the weather
// does: nobody changes face or clothes in the street. Chosen by the part (waiter, seller, pupil), the place and the weather,
// weighted by how common such a figure is in a small Bosnian town.
const hash=i=>{const v=Math.sin(i*43.773+861)*19518.453;return v-Math.floor(v)}
// Parts that only certain bodies may play. Everybody else is a passer-by.
const PARTS={
 waiter:p=>p.role==='waiter',cook:p=>p.role==='cook',builder:p=>p.role==='builder',
 police:p=>p.role==='police',guard:p=>p.role==='guard',medic:p=>p.role==='medic'||p.role==='doctor',
 child:p=>p.role==='child',pupil:p=>p.role==='student'||p.role==='child',office:p=>p.role==='office',
 seller:p=>p.role==='town'&&p.age!=='young'&&p.age!=='teen',elder:p=>p.age==='elder'&&(p.role==='town'||p.id==='profesor'),
 florist:p=>p.role==='town'&&p.set==='f'&&p.age==='adult'
}
// Out on the pavement at any hour: mostly town people, now and then a uniform.
const SHARE={town:1,office:.7,student:.75,child:0,waiter:0,cook:.12,builder:.16,delivery:.5,medic:.16,doctor:.1,police:.3,guard:.18,gardener:.3,sport:.35}
import {clock} from './world-clock.js'
export const season=scene=>{
 const v=scene?.userData?.weather?.values
 return !v?'mild':v.snow>.5?'winter':v.rain>.5?'rain':v.fog>.5||v.cloud>.6?'cool':'warm'
}
// How gladly somebody wears this now. warm: 0 bare arms, 1 any season, 2 jacket.
export const fits=(p,when)=>p.role!=='town'&&p.role!=='student'&&p.role!=='sport'&&p.role!=='child'?1:
 when==='winter'?[0,.12,1][p.warm]:when==='rain'||when==='cool'?[.05,.7,1][p.warm]:when==='warm'?[1,1,.3][p.warm]:[.6,1,.8][p.warm]
export function castFor(people,part,when,seed){
 const all=PARTS[part]?people.filter(PARTS[part]):people.filter(p=>SHARE[p.role])
 const list=all.length?all:people
 // A pupil in snow would rather be a child in a coat than bare armed.
 const weight=p=>p.often*(PARTS[part]?1:SHARE[p.role])*Math.max(.004,fits(p,when))
 let sum=0
 for(const p of list)sum+=weight(p)
 let left=seed*sum
 for(const p of list)if((left-=weight(p))<=0)return p
 return list.at(-1)
}
// Machines with little memory get a smaller town: every part, and the common faces.
export function troupe(people,limit){
 if(limit>=people.length)return people
 const keep=new Set()
 for(const part in PARTS){const p=people.find(q=>PARTS[part](q)&&!keep.has(q));if(p)keep.add(p)}
 for(const p of [...people].sort((a,b)=>b.often*(SHARE[b.role]||0)+(b.warm===2?.6:0)-a.often*(SHARE[a.role]||0)-(a.warm===2?.6:0)))if(keep.size<limit)keep.add(p)
 return people.filter(p=>keep.has(p))
}
export function townCast(stock,scene){
 const people=troupe(stock.people,stock.stats.layers)
 // Read once per frame by crowd.js: everybody who asks within one frame gets one answer.
 let when='mild'
 function dress(a){
  // A mild day in autumn or winter is dressed for as a cool one.
  const year=(()=>{try{return scene?.userData?.season||clock.now().season}catch{return ''}})(),worn=(when==='mild'||when==='warm')&&(year==='winter'||year==='autumn'&&when==='mild')?'cool':when
  const p=castFor(people,a.part||(a.school?'pupil':a.known==='vendor'?'seller':a.known==='flowers'?'florist':''),worn,hash(a.id*1.37+5.1))
  a.dressed=when
  return p
 }
 function bodyOf(a){
  if(!a.body){a.body=dress(a);describe(a)}
  return a.body
 }
 function describe(a){a.female=a.body.female;a.elder=a.body.age==='elder';a.child=a.body.role==='child'}
 return {people,bodyOf,when:()=>when,look(){when=season(scene)}}
}
