import {readReview} from './review-store.mjs'
const notes=await readReview()
for(const o of notes)if(!o.done||process.argv.includes('--all')){
 console.log(JSON.stringify({...o,url:'http://127.0.0.1:8765/?admin=1&note='+o.number}))
}
console.log(notes.filter(n=>!n.done&&!n.tackled).length,'open /',notes.filter(n=>n.tackled).length,'partial /',notes.filter(n=>n.done).length,'done /',notes.length,'total')
