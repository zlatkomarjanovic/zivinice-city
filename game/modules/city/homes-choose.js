// Which of the 100 designs a building gets: by its storeys, front width, floor area, entrance, street and
// place in the town. No design comes twice within 75 m, direct neighbours also differ in roof and period
// where they can. Fixed by the building number, so the town is the same every time. All estimates.
import {inTurns} from './engine/in-turns.js'
import {DESIGNS} from './homes-designs.js'
const {min,max,hypot,floor,log,abs}=Math
const hash=(a,b)=>{let h=Math.imul(a|0,0x9E3779B1)^Math.imul(b+77,0x85EBCA6B);h=Math.imul(h^h>>>15,0x2C1B3C6D);h=Math.imul(h^h>>>12,0x297A2D39);return ((h^h>>>15)>>>0)/4294967296}
const NEARBY=75,CELL=40
const WEIGHT={'starija porodična kuća':.75,'kuća iz sedamdesetih':1.1,'kuća iz osamdesetih':1.6,'kuća iz devedesetih':1.1,'poslijeratna obnovljena kuća':1.05,'obnovljena savremena fasada':1.1,'savremena vila':.5,
 'kuća sa poslovnim prostorom':1,'nedovršena kuća':.5,'manja stara gradska kuća':.5,'porodična kuća, niz i varijante':.95,'pomoćni objekat':1}
const silhouette=d=>d.roof+(d.ridge||'')+(d.zabat?'z':'')+(d.dor?'d':'')

// h: {id,x,z,floors,W,area,short,garage,entry,road (distance),roadW,narrow (attached side walls),centre (distance)}
export function chooseHouses(list){return inTurns(null,chooseHouseSteps(list))}
export function* chooseHouseSteps(list){
 const roofs=DESIGNS.map(silhouette)
 let count=0
 const at=new Map(),key=(x,z)=>floor(x/CELL)*8192+floor(z/CELL),used=new Array(DESIGNS.length).fill(0),out=new Map()
 const near=(x,z,f)=>{const n=Math.ceil(NEARBY/CELL),a=floor(x/CELL),b=floor(z/CELL);for(let i=a-n;i<=a+n;i++)for(let j=b-n;j<=b+n;j++)for(const q of at.get(i*8192+j)||[])f(q)}
 for(const h of list){
  if(!(count++&31))yield
  const n=max(1,min(4,h.floors)),aux=n===1&&!h.entry&&(h.area<42||h.short<4.3)||n===1&&h.area<30,dist=new Map(),close=[]
  near(h.x,h.z,q=>{const l=hypot(q.x-h.x,q.z-h.z);if(l<(dist.get(q.d)??NEARBY))dist.set(q.d,l);if(l<24)close.push(q.d)})
  let best=null,bs=-1e9
  for(const strict of [2,1,0]){
   for(let k=0;k<DESIGNS.length;k++){
    const d=DESIGNS[k];if(!!d.aux!==aux)continue
    if(!d.fl.includes(min(3,n)))continue
    if(d.need==='garage'&&!h.garage)continue
    if(d.need==='street'&&!(h.road<14&&h.roadW>=5&&h.W>7))continue
    if(d.gar&&!d.aux&&!h.garage)continue
    let w=WEIGHT[d.type]
    if(strict===2&&(h.W<d.w[0]-.4||h.W>d.w[1]+.6||h.area<d.a[0]*.9||h.area>d.a[1]*1.12))continue
    if(strict<2)w*=.02+1/(1+(max(0,d.w[0]-h.W)+max(0,h.W-d.w[1]))*1.5+(max(0,d.a[0]-h.area)+max(0,h.area-d.a[1]))*.04)
    const l=dist.get(k);if(l!==undefined){if(strict>0)continue;w*=.02+l/NEARBY*.2}
    if(d.type==='manja stara gradska kuća')w*=h.narrow>1?4:h.narrow?1.8:h.centre<700?1:.35
    else if(h.narrow>1)w*=d.ridge==='f'||d.roof==='hip'?.45:1.4
    if(d.type==='starija porodična kuća')w*=h.centre>1500?1.3:.7
    if(d.type==='savremena vila'&&h.narrow)w*=.4
    if(d.need==='street')w*=h.centre<900?1.6:.3
    if(d.aux){if(d.gar)w*=h.garage?6:h.road<14?1.5:.35;if(d.gar===2)w*=h.W>6.4?2:0;if(!d.gar&&h.garage)w*=.1}
    for(const c of close){const e=DESIGNS[c];if(roofs[c]===roofs[k])w*=.55;if(e.type===d.type)w*=.7;if(d.tile[0]===e.tile[0])w*=.85}
    if(!(w>0))continue
    w/=1+used[k]/140
    const s=log(max(1e-9,hash(h.id,d.n)))/w;if(s>bs){bs=s;best=k}
   }
   if(best!==null)break
  }
  if(best===null)continue
  used[best]++;out.set(h.i,DESIGNS[best])
  const q={x:h.x,z:h.z,d:best},c=key(h.x,h.z);if(!at.has(c))at.set(c,[]);at.get(c).push(q)
 }
 return {of:out,used}
}
