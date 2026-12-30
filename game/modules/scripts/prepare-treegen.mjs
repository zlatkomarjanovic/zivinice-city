// Source of the trees: TreeGen Studio by SamG-Coder, MIT, see treegen-license.txt. It is the
// tool behind https://blendereverything.com/download.php?id=291.
//   git clone --depth 1 --filter=blob:none --sparse https://github.com/SamG-Coder/ProcThreeTree .venv/scratch/proctree
//   git -C .venv/scratch/proctree sparse-checkout set src docs/phenology
//   Revision 478bc102ddba6151a5f59dba212fcb350ad288f1
// This file hands over the sizes of the town (blender/tree_species.py) and grown trees that fit them.
import {execFileSync} from 'node:child_process'
import {copyFileSync} from 'node:fs'
import {growth} from './treegen-data.js'
import {limbsOf,extent} from './treegen.js'
const root='./.venv/scratch/proctree/'
const {grow}=await import(root+'src/grow.js'),{presets,limits}=await import(root+'src/rules.js')
export const specs=JSON.parse(execFileSync('.venv/Scripts/python.exe',['-c',`import sys,json
sys.path.insert(0,'blender')
from tree_species import SPECIES
print(json.dumps({k:dict(H=v['H'],R=v['R'],r0=v['r0'],tile=v['tile'],bark=v['bark'],clear=v.get('clear',0),title=v['title']) for k,(v,_) in SPECIES.items()}))`]))
const OWN=['branches','forks','lift','bend','droop','twist','start','spread','irregularity','lean','flare']
// The spread is searched so that the grown crown has the asked shape by itself: a squeezed
// tree would show flat limbs.
export function grown(name){
 const k=growth[name],s=specs[name],base=presets[k.species];if(!base)throw Error('No species '+k.species)
 const p={species:k.species,seed:k.seed*977+13,height:Math.max(limits.height[0],s.H),radius:s.r0};for(const o of OWN)if(k[o]!==undefined)p[o]=k[o]
 let spread=k.spread??base.spread??.4,best=null
 for(let i=0;i<(k.keep?1:7);i++){
  const tree=grow({...p,spread}),limbs=limbsOf(tree),{H,R}=extent(limbs),off=(R/H)/(s.R/s.H)
  if(!best||Math.abs(Math.log(off))<Math.abs(Math.log(best.off)))best={tree,limbs,off,spread,H,R}
  if(Math.abs(off-1)<.05)break
  spread=Math.min(limits.spread[1],Math.max(limits.spread[0],spread/off**.9))
 }
 // Creeping plants lie on the ground instead of standing on a stem.
 if(k.low)for(const l of best.limbs){const f=v=>Math.max(.01*best.H,(v-k.low*best.H)/(1-k.low));if(l.i)for(const c of l.c)c[1]=f(c[1]);for(const v of l.leaves)v[2]=f(v[2])}
 return {...best,spec:{...s,...k,wood:best.tree.wood.attributes.position.array}}
}
if(process.argv[1]?.endsWith('prepare-treegen.mjs')){
 copyFileSync(root+'LICENSE','treegen-license.txt')
 for(const n of process.argv.length>2?process.argv.slice(2):Object.keys(growth)){const g=grown(n);console.log(n.padEnd(12),growth[n].species.padEnd(22),'limbs',g.limbs.length,'shape',g.off.toFixed(2),'spread',g.spread.toFixed(2),'H',g.H.toFixed(1))}
}
