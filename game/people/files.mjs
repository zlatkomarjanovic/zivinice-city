// The files of the street people from the disk, for tests without a page.
import {readFileSync} from 'node:fs'
export const rigs=()=>JSON.parse(readFileSync('../Assets/Street/rigs.json'))
export const load=async url=>new Uint8Array(readFileSync('../Deliverables/Local'+url))
export const settle=()=>new Promise(done=>setImmediate(done))
// No picture decoder in Node: a stand-in, the tests read bodies and not colours.
globalThis.createImageBitmap??=async()=>({width:4,height:4,close(){}})
