// Writes the material section of CREDITS.md from the indexes of the scans.
//   node engine/materials/credits.mjs
import {readFileSync,writeFileSync} from 'node:fs'
const json=f=>JSON.parse(readFileSync(f,'utf8')),classic=json('../Assets/PBR/index.json'),{scans}=json('../Assets/PBR/scans/index.json')
const sites={polyhaven:['Poly Haven','https://polyhaven.com/a/'],ambientcg:['ambientCG','https://ambientcg.com/a/']}
const link=s=>{const [site,id]=s.split(':');return sites[site]?'['+id+']('+sites[site][1]+id+'), '+sites[site][0]:'own work, `'+id+'`'}
const table=(head,rows)=>'| '+head.join(' | ')+' |\n|'+head.map(()=>' --- |').join('')+'\n'+rows.map(r=>'| '+r.join(' | ')+' |').join('\n')
const text=`## materials

All scans are CC0 1.0, from [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/), downloaded by \`node pbr-fetch.mjs\` (sources in \`pbr-sources.json\` and \`engine/materials/scans.json\`). Both sites publish everything under CC0; their licence pages were read at download, the date is in the index of the scans. The set marked as own work was made for this project with a script. Named materials made of these scans are in \`engine/materials/library.json\`.

Sets of the classic renderer (\`../Assets/PBR\`), ${Object.keys(classic).length}:

${table(['Key','Source','Tile size (m)'],Object.entries(classic).map(([k,d])=>[k,link(d.source),d.size]))}

Scans of the material library (\`../Assets/PBR/scans\`), ${Object.keys(scans).length}:

${table(['Scan','Source','Tile size (m)'],Object.entries(scans).map(([k,d])=>[k,link(d.source),d.size]))}

`
const file=readFileSync('CREDITS.md','utf8'),a=file.indexOf('## materials'),b=file.indexOf('\n## ',a+5)+1
if(a<0||b<1)throw Error('No material section')
writeFileSync('CREDITS.md',file.slice(0,a)+text+file.slice(b))
console.log(Object.keys(classic).length+' classic sets, '+Object.keys(scans).length+' scans')
