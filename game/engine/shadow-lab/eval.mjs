// Runs one expression from a file in a playable preview and prints the result.
//   node engine/shadow-lab/eval.mjs <name> "<preview>?<query>" <file.js>
import {readFileSync} from 'node:fs'
import {visit} from './page.mjs'
const [name,url,...files]=process.argv.slice(2)
await visit({name,url},async page=>{for(const f of files)console.log(JSON.stringify(await page.run(readFileSync(f,'utf8')),null,1))})
process.exit(process.exitCode||0)
