// What a building is, for the rooms behind its walls. Pure, Node can run it.
//
//   const kinds=roomKinds({blocks,shops,corridor,links})
//   kinds.of(poly,{storeys,shop})  -> {kind,name,why}   poly is a row of D.blocks, kind one of KINDS
//   kinds.count()                  -> {home:8000, school:7, ...}
//
// Order of trust: numbers of known buildings, the names and tags of the map (shops.json,
// corridor.json), the kind of facade that was drawn, then size and floors.
export const KINDS=['home','block','school','kindergarten','health','pharmacy','shop','market','cafe','restaurant','bakery','bank','office','townhall','police','mosque','church','hall','workshop','garage','station','sports','library','culture','salon','barn','shed']
export const NAMES={home:'kuća',block:'stambena zgrada',school:'škola',kindergarten:'vrtić',health:'dom zdravlja ili ambulanta',pharmacy:'apoteka',shop:'prodavnica',market:'samoposluga',cafe:'kafić',restaurant:'restoran',bakery:'pekara',bank:'banka',office:'kancelarije',townhall:'gradska uprava',police:'policija',mosque:'džamija',church:'crkva',hall:'hala',workshop:'radionica',garage:'garaža',station:'pumpa',sports:'sportska dvorana',library:'biblioteka',culture:'kulturni centar',salon:'frizerski salon',barn:'štala',shed:'šupa'}
// Landmarks by the number of their outline.
export const KNOWN=new Map([
 [198669882,['school','Prva osnovna škola']],[198669884,['school','Gimnazija']],[198669880,['school','Mješovita srednja škola']],[198669888,['school','Katolička škola']],
 [238690823,['school','Druga osnovna škola']],[464376108,['school','OŠ Živinice Gornje']],[455118495,['school','OŠ Dubrave']],
 [-201231,['health','Dom zdravlja']],[-7660427,['health','Dom zdravlja']],['Dom zdravlja · zapadno krilo',['health','Dom zdravlja']],
 [198669875,['mosque','Islamski centar']],[550397502,['mosque','Džamija Ciljuge']],[1157744346,['mosque','Džamija Šarenjak']],[222765623,['mosque','Mekteb']],
 [198670558,['church','Crkva sv. Ivana Krstitelja']],[-64407,['office','Župni ured']],[238691771,['church','Kapela sv. Ante']],
 [198669873,['townhall','Gradska uprava']],[198669886,['townhall','Gradska uprava']],[-9001187,['townhall','Gradska uprava']],
 [198669879,['culture','BKC']],[238953628,['sports','Sportska dvorana']],[238953629,['police','Policijska stanica Živinice']],
 [238952408,['bank','Intesa Sanpaolo Banka']],[944704830,['bank','ASA Banka']],[944704844,['cafe','Kafić']],[238959778,['shop','Bezistan']],
 [238958083,['hall','Autobuska stanica']],[944846880,['hall','Željeznička stanica']],[835820898,['market','TC Bingo']],
 [123452436,['station','IN VIVO M-18']],[885024105,['station','IN VIVO Željeznička']],[885025216,['station','HIFA Petrol']],[222765620,['station','Pumpa Istočni prilaz']],[966830326,['station','Bingo Petrol']]
])
const TAG={supermarket:'market',mall:'market',kiosk:'shop',bakery:'bakery',restaurant:'restaurant',fast_food:'restaurant',pharmacy:'pharmacy',car_wash:'garage',car_repair:'workshop',florist:'shop',pub:'cafe',cafe:'cafe',nightclub:'cafe',hairdresser:'salon',bank:'bank',convenience:'shop',greengrocer:'shop',cinema:'culture',clinic:'health',veterinary:'health',trade:'shop',car_parts:'shop',furniture:'shop',radiotechnics:'shop',bookmaker:'shop',bicycle:'shop',car:'shop',telecommunication:'shop',yes:'shop',fuel:'station',
 school:'school',kindergarten:'kindergarten',place_of_worship:null,townhall:'townhall',police:'police',library:'library',train_station:'hall',bus_station:'hall',office:'office',industrial:'hall',commercial:'office',manufacture:'hall',warehouse:'hall'}
const FRONT={market:'market',hall:'hall',trade:'shop',factory:'hall',school:'school',retail:'shop',garage:'workshop'}
const WORDS=[[/ba[sš][cč]ar[sš]ija|[cć]evab|restoran|fast[ -]?food|new snack|pizzer|burger|a[sš][cč]inic/i,'restaurant'],[/d[zž]amij|mekteb|islamsk/i,'mosque'],[/crkv|kapel|samostan/i,'church'],[/škol|gimnazij/i,'school'],[/vrti[cć]/i,'kindergarten'],[/dom zdrav|ambulant|poliklin|bolnic/i,'health'],[/apotek/i,'pharmacy'],[/bank/i,'bank'],[/caff?e|kafi[cć]|kafan/i,'cafe'],[/pekar/i,'bakery'],[/polic/i,'police'],[/bibliot/i,'library'],[/sportsk|fitnes/i,'sports'],[/servis|električar|vulkaniz/i,'workshop'],[/hala|konjuh|pogon/i,'hall'],[/uprav|općin/i,'townhall']]
export const word=name=>WORDS.find(([w])=>w.test(name||''))?.[1]||null

const areaOf=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(s)/2}
const within=(p,x,z)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)r=!r}return r}
const away=(p,x,z)=>{if(within(p,x,z))return 0;let best=1e9;for(let i=0;i<p.length;i++){const [a,b]=p[i],[c,d]=p[(i+1)%p.length],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));best=Math.min(best,Math.hypot(x-a-t*u,z-b-t*v))}return best}

export function roomKinds({blocks=[],shops=[],corridor=null,links=[]}={}){
 const sure=new Map(),set=(poly,kind,name,why)=>{if(poly&&kind&&!sure.has(poly))sure.set(poly,{kind,name:name||NAMES[kind],why})}
 const byId=new Map(blocks.map(b=>[b[1],b[0]]))
 for(const [id,[kind,name]] of KNOWN)set(byId.get(id),kind,name,'poznata zgrada')
 for(const [p,id] of blocks){
  const s=String(id);if(/^fuel|^pumpa/.test(s))set(p,'station','Pumpa','pumpa');else if(/^hala|^m18-hala/.test(s))set(p,'hall','Hala','hala')
 }
 // Rows of the corridor list count the outlines of world.json, which come first and in order.
 for(const m of corridor?.major||[])if(Number.isInteger(m.building)&&blocks[m.building])set(blocks[m.building][0],word(m.name)||TAG[m.kind],m.name,'popis M-18')
 for(const f of corridor?.facades||[])if(blocks[f[0]])set(blocks[f[0]][0],word(f[6])||FRONT[f[5]],f[6],'fasada')
 // A shop on the map stands at a point: the outline below it, or the nearest one by the door.
 const grid=new Map(),key=(x,z)=>Math.floor(x/50)+','+Math.floor(z/50)
 for(const [p] of blocks){
  let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
  for(let i=Math.floor(a/50);i<=Math.floor(c/50);i++)for(let j=Math.floor(b/50);j<=Math.floor(d/50);j++){const k=i+','+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p)}
 }
 const nearest=(x,z,most)=>{let best=null,q=most;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of grid.get(key(x+i*50,z+j*50))||[]){const d=away(p,x,z);if(d<q&&areaOf(p)>14){q=d;best=p}}return best}
 const fronts=new Map()
 // A mixed-use block needs a separate decision for each storefront.
 const foodBays=new Map()
 for(const [id,x,z,name] of [[238965718,108.66,-438.23,'New Snack'],[238961851,131.11,4.57,'Baščaršija']]){
  const p=byId.get(id)
  if(p)foodBays.set(p,{x,z,name,kind:'restaurant',why:'izlog na šetnici'})
 }
 for(const [name,tag,x,z] of shops){
  if(tag==='atm'||tag==='fuel')continue
  const kind=word(name)||TAG[tag],p=nearest(x,z,9);if(!p||!kind)continue
  if(!fronts.has(p))fronts.set(p,[]);fronts.get(p).push({x,z,kind,name:name||NAMES[kind],why:'mapa'})
 }
 const houses=new Set(links.map(l=>blocks[l[0]]?.[0]))
 const memo=new WeakMap()
 function plain(p,{storeys=0,shop=false}={}){
  const a=areaOf(p)
  if(a<16)return {kind:'shed',name:NAMES.shed,why:'manje od 16 m²'}
  if(shop)return {kind:'shop',name:NAMES.shop,why:'izlog'}
  if(storeys>3)return {kind:'block',name:NAMES.block,why:storeys+' etaža'}
  if(houses.has(p))return {kind:'home',name:NAMES.home,why:'popis kuća'}
  if(a<34)return {kind:storeys>1?'home':'garage',name:NAMES[storeys>1?'home':'garage'],why:'mala prizemnica'}
  if(a>900)return storeys>=3?{kind:'block',name:NAMES.block,why:'velika, '+storeys+' etaže'}:{kind:'hall',name:NAMES.hall,why:'preko 900 m²'}
  if(a>420)return {kind:'block',name:NAMES.block,why:'preko 420 m²'}
  return {kind:'home',name:NAMES.home,why:'veličina kuće'}
 }
 // x,z is where the wall was hit or where the door is: a block of flats has several shops.
 function of(p,{storeys=0,shop=false,x=NaN,z=NaN}={}){
  const bay=foodBays.get(p)
  if(bay&&Math.hypot(x-bay.x,z-bay.z)<4.1)return bay
  const s=sure.get(p);if(s&&s.why!=='fasada')return s
  const l=fronts.get(p)
  if(l){let best=null,q=1e9;for(const f of l){const d=Number.isFinite(x+z)?Math.hypot(f.x-x,f.z-z):0;if(d<q){q=d;best=f}}if(areaOf(p)<500||q<11)return best}
  if(s)return s
  if(storeys||shop||Number.isFinite(x+z))return plain(p,{storeys,shop})
  let r=memo.get(p);if(!r)memo.set(p,r=plain(p));return r
 }
 return {of,fronts,sure,nearest,byId,count(){const n={};for(const [p] of blocks){const k=of(p).kind;n[k]=(n[k]||0)+1}return n}}
}
