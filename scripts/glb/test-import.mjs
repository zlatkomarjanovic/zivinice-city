// Exercise the same public API that consumers use. No outside hosts are allowed.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { loadImage } from '@napi-rs/canvas'
import { Box3, Vector3 } from 'three'
import { loadModel } from '../../models/load.mjs'

globalThis.self = globalThis
globalThis.ProgressEvent ??= class extends Event {}
globalThis.createImageBitmap = async blob => {
  const {width,height}=await loadImage(Buffer.from(await blob.arrayBuffer()))
  return {width,height}
}
const request = globalThis.fetch
globalThis.fetch = async input => {
  const url = new URL(input.url || input)
  if (url.protocol === 'blob:') return request(input)
  assert.equal(url.origin,'http://local.test')
  assert(url.pathname.startsWith('/models/'))
  return new Response(await readFile('.'+url.pathname))
}

const base='http://local.test/models/'
for (const name of ['islamski-centar','omega-home','hotel-konjuh','crkva']) {
  const {root}=await loadModel('city/landmarks/'+name+'.glb',{base,local:true})
  const box=new Box3().setFromObject(root)
  const mid=box.getCenter(new Vector3())
  assert(!box.isEmpty() && Math.hypot(mid.x,box.min.y,mid.z)<0.001)
  console.log(name,box.getSize(new Vector3()).toArray().map(n=>n.toFixed(1)).join(' x '))
}
const {mixer,animations}=await loadModel('library/people/player.glb',{base})
const action=mixer.clipAction(animations.find(c=>c.name==='Walk')).play()
mixer.update(.1)
assert(action.time>0)
await assert.rejects(loadModel('city/../private.glb',{base}))
console.log('Offline actor and landmark import passed')
