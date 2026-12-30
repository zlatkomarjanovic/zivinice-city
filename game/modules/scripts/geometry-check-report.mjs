// Writes VISUAL-QA-REPORT.md for geometry-check.mjs.
import {writeFileSync} from 'node:fs'
// x, z, radius of the places the ledger names (P01..P31), from the list of places in the game.
export const PLACES=[['P01','Konjuh water tower / chimney',-372,-350,60],['P02','Konjuh industrial area',-310,-330,130],['P03','Industrijska zona Ciljuge',560,560,260],['P04','Prva osnovna škola',-434,-733,70],['P05','Kapelica',-501,-753,40],['P06','Church',-721,-1255,90],['P07','Mosque',134,-288,40],['P08','Monte',10,-300,45],['P09','Gradska uprava',-18,-327,50],['P10','BKC',-207,-741,60],['P11','Aden',159,123,50],['P12','Gradska sportska dvorana',-125,-750,70],['P13','Ljetna scena',-95,-700,45],['P14','Stari gater',-126,-690,40],['P15','Ljiljan park',-11,-411,55],['P16','Nesib Malkić',1,-406,20],['P17','Bulevar',110,-390,110],['P18','Bezistan',80,-95,50],['P19','Pošta',72,-132,40],['P20','Omega',73,-529,70],['P21','Alije Izetbegovića',50,-150,130],['P22','Limex',-152,-860,60],['P23','Nadvožnjak M-18',355,-304,80],['P24','Hifa',348,-299,50],['P25','Bingo',-590,-905,90],['P26','Željeznička stanica',-33,221,60],['P27','Autobuska stanica',-54,178,50],['P28','Dom zdravlja',8,-125,60],['P29','Srednjoškolski centar',212,-79,90],['P30','Mješovita srednja škola',127,-39,50],['P31','Residential districts',null]]
const NAME={G01:'Duplicate building footprints',G02:'Overlapping building volumes',G03:'Buildings in roads and footways',G04:'Fences in roads',G05:'Lamps in roads and houses',G06:'Sidewalk breaks',G07:'Pavement gaps and holes',G08:'Grass through asphalt',G09:'Floating or sunk',G10:'Duplicate geometry',G11:'Z-fighting',G12:'Missing markings',G13:'LOD transitions',G14:'Picture against collision',G15:'Entrances',G16:'Inaccessible places'}
const cut=s=>String(s).replace(/\|/g,'/').slice(0,170)
export function report({found,count,G,seen,noteOf,live,inTown,walk,tiles,cook}){
 const L=[],p=s=>L.push(s),town=found.filter(f=>inTown(f.x,f.z)),false_=f=>noteOf(f)?.verdict==='false alarm'
 p('# Visual QA report: geometry\n')
 p(`Written by \`geometry-check.mjs\` on ${new Date().toISOString().slice(0,16)}Z, cook ${cook?.hash||cook}, ${tiles} squares of 128 m. Coordinates are x,z in metres; open one with \`?at=x,z,0,0\`.`)
 p('Sources: the finished tiles with the fitted houses (TILE_, LEVEL_, WALL_), the running game (PLACE_, DOOR_CLOSED) and the source audit (all other kinds). A finding is a machine finding until the column "Seen" says what a picture showed.\n')
 const b=live?.balance;if(b)p(`Cooked objects in the running game: ${b.cooked} listed, ${b.hidden} replaced, ${b.skipped} never built on purpose, ${b.left} left to the tiles on purpose, ${b.open} open (${Object.entries(b.modules||{}).map(([k,n])=>k+' '+n).join(', ')||'none'}).\n`)
 p('## Checks\n\n| Row | Check | In town | Whole map | Seen as false alarm |\n|---|---|---:|---:|---:|')
 for(const [g,c] of Object.entries(G)){const l=found.filter(f=>c.includes(f.cat));p(`| ${g} | ${NAME[g]} (${c.join(', ')}) | ${l.filter(f=>inTown(f.x,f.z)).length} | ${l.length} | ${l.filter(false_).length} |`)}
 if(walk)p(`\nWalking: ${(walk.open*100).toFixed(1)} % of the free ground is connected with the start; ${walk.shut} of ${walk.tried} house and shop doors have no walkable spot within 2 m.`)
 p('\n## Seen in pictures\n\n| Place | Kind | Verdict | What the picture shows | Picture |\n|---|---|---|---|---|')
 for(const s of seen)p(`| ${s.x},${s.z} | ${s.cat} | ${s.verdict} | ${cut(s.note)} | ${s.pic||''} |`)
 p('\n## Most visible first (town)\n\n| Score | Kind | x,z | Finding | Near | Modules | Seen |\n|---:|---|---|---|---|---|---|')
 for(const f of town.filter(f=>!false_(f)).slice(0,250))p(`| ${f.score} | ${f.cat} | ${f.x},${f.z} | ${cut(f.what)} | ${cut(f.near)} ${f.far} m | ${(f.mods||[]).join(', ')} | ${noteOf(f)?.verdict||''} |`)
 p('\n## Places of the ledger\n\n| Row | Place | Findings | Kinds | Worst |\n|---|---|---:|---|---|')
 for(const [id,name,x,z,r] of PLACES){
  if(x==null){p(`| ${id} | ${name} | | | ${id==='P31'?'covered by the checks above, whole town':'not in the data'} |`);continue}
  const l=found.filter(f=>Math.hypot(f.x-x,f.z-z)<r&&!false_(f)),k={};for(const f of l)k[f.cat]=(k[f.cat]||0)+1
  p(`| ${id} | ${name} (${x},${z}, ${r} m) | ${l.length} | ${Object.entries(k).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([a,n])=>a+' '+n).join(', ')} | ${l.slice(0,3).map(f=>`${f.cat} ${f.x},${f.z}`).join('; ')} |`)
 }
 p('\n## All kinds\n\n| Kind | Town | Whole map |\n|---|---:|---:|');for(const [k,v] of Object.entries(count).sort((a,b)=>b[1][1]-a[1][1]))p(`| ${k} | ${v[1]} | ${v[0]} |`)
 writeFileSync('VISUAL-QA-REPORT.md',L.join('\n')+'\n')
}
