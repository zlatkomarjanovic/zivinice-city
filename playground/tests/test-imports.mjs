import {readdir} from 'node:fs/promises'
import {test} from 'node:test'
const base=new URL('../src/',import.meta.url)
for(const name of await readdir(base,{recursive:true})){
 if(!/\.m?js$/.test(name))continue
 test('load '+name,async()=>{await import(new URL(name.replaceAll('\\','/'),base))})
}
