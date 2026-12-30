// Offline release check. Usage: node scripts/glb/verify.mjs <directory-or-file>
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { loadImage } from '@napi-rs/canvas'
import { LoadingManager } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const totals = { files: 0, bytes: 0, meshes: 0, triangles: 0, instances: 0, materials: 0, images: 0, animations: 0 }
const decoded = new Map()
const signatures = {
  'image/png': Buffer.from('89504e470d0a1a0a', 'hex'),
  'image/jpeg': Buffer.from('ffd8ff', 'hex'),
  'image/webp': Buffer.from('RIFF')
}

// Repeated textures across tiles are decoded once. Keep only dimensions in memory.
async function imageInfo(bytes, mime) {
  const signature = signatures[mime]
  assert(signature && bytes.subarray(0, signature.length).equals(signature), 'Invalid embedded ' + mime)
  if (mime === 'image/webp') assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  const hash = createHash('sha256').update(bytes).digest('hex')
  if (!decoded.has(hash)) {
    const { width, height } = await loadImage(bytes)
    assert(width > 0 && height > 0, 'Empty image')
    decoded.set(hash, { width, height })
  }
  return decoded.get(hash)
}

// Three resolves embedded image bufferViews to temporary local Blob URLs in Node.
globalThis.self = globalThis
globalThis.createImageBitmap = async blob => imageInfo(Buffer.from(await blob.arrayBuffer()), blob.type)
const manager = new LoadingManager()
manager.setURLModifier(url => {
  assert(url.startsWith('blob:nodedata:'), 'External dependency: ' + url)
  return url
})

function* models(path) {
  if (!statSync(path).isDirectory()) {
    if (/\.glb$/i.test(path)) yield path
    return
  }
  for (const e of readdirSync(path, { withFileTypes: true })) {
    if (e.isDirectory()) yield* models(join(path, e.name))
    else if (e.isFile() && /\.glb$/i.test(e.name)) yield join(path, e.name)
  }
}

async function verify(path) {
  const bytes = readFileSync(path)
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', 'Expected GLB bytes. Check for an unexpanded Git LFS pointer.')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON')
  const end = 20 + bytes.readUInt32LE(12)
  assert.equal(end % 4, 0)
  const doc = JSON.parse(bytes.toString('utf8', 20, end))
  assert.equal(doc.asset.version, '2.0')
  assert.equal(bytes.readUInt32LE(end + 4), 0x004e4942, 'Missing BIN chunk')
  const bin = bytes.subarray(end + 8)
  assert.equal(bytes.readUInt32LE(end), bin.length)
  assert.equal(bin.length % 4, 0)
  assert(doc.buffers.length === 1 && doc.buffers[0].uri === undefined, 'Expected one embedded buffer')
  const size = doc.buffers[0].byteLength
  assert(size > 0 && size <= bin.length && size + 3 >= bin.length, 'Wrong BIN length')
  for (const [i, view] of doc.bufferViews.entries()) {
    const start = view.byteOffset ?? 0
    assert(view.buffer === 0 && Number.isSafeInteger(start) && start >= 0 &&
      Number.isSafeInteger(view.byteLength) && view.byteLength > 0 && start + view.byteLength <= size,
      'Invalid bufferView ' + i)
  }
  for (const [i, image] of (doc.images ?? []).entries()) {
    const view = doc.bufferViews[image.bufferView]
    assert(image.uri === undefined && view, 'Image ' + i + ' must be embedded')
    const start = view.byteOffset ?? 0
    await imageInfo(bin.subarray(start, start + view.byteLength), image.mimeType)
  }

  // Load the default scene and all dependencies, including unreferenced resources.
  const data = bytes.byteLength === bytes.buffer.byteLength ? bytes.buffer :
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)
  const { scene, parser, animations } = await new GLTFLoader(manager).parseAsync(data, '')
  let visible = 0
  scene.updateMatrixWorld(true)
  scene.traverseVisible(node => {
    if (!node.isMesh && !node.isLine && !node.isPoints) return
    assert(node.matrixWorld.elements.every(Number.isFinite), 'Non-finite node transform')
    visible++
  })
  assert(visible, 'No geometry in the default scene')
  for (const [i, texture] of (await parser.getDependencies('texture')).entries()) {
    assert(texture?.image?.width, 'Texture ' + i + ' could not be loaded')
  }
  const accessors = await parser.getDependencies('accessor')
  for (const [i, a] of accessors.entries()) {
    assert(a && a.count > 0 && a.count === doc.accessors[i].count, 'Invalid accessor ' + i)
    const array = a.array
    if (!(array instanceof Float32Array)) continue
    const stride = a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize
    const start = a.isInterleavedBufferAttribute ? a.offset : 0
    for (let j = start; j < start + stride * a.count; j += stride) {
      for (let k = 0; k < a.itemSize; k++) {
        if (!Number.isFinite(array[j+k])) throw Error('Non-finite value in accessor ' + i)
      }
    }
  }
  for (const node of doc.nodes) {
    const inst = node.extensions?.EXT_mesh_gpu_instancing
    if (!inst) continue
    const attrs = Object.entries(inst.attributes)
    assert(attrs.length && doc.meshes[node.mesh], 'Missing instancing data')
    const count = accessors[attrs[0][1]].count
    for (const [name, id] of attrs) {
      assert.equal(accessors[id].count, count, 'Wrong number of instance ' + name + ' values')
      if (name === 'TRANSLATION' || name === 'SCALE') assert.equal(accessors[id].itemSize, 3)
      if (name === 'ROTATION') assert.equal(accessors[id].itemSize, 4)
    }
    totals.instances += count
  }
  for (const mesh of doc.meshes) for (const p of mesh.primitives) {
    const pos = accessors[p.attributes.POSITION]
    assert(pos?.itemSize === 3, 'Missing VEC3 position')
    if (p.material !== undefined) assert(doc.materials?.[p.material], 'Missing material')
    for (const [name, id] of Object.entries(p.attributes)) {
      assert.equal(accessors[id]?.count, pos.count, 'Wrong number of ' + name + ' values')
    }
    let count = pos.count
    if (p.indices !== undefined) {
      const index = accessors[p.indices]
      assert(index?.itemSize === 1 && !index.normalized && [5121, 5123, 5125].includes(doc.accessors[p.indices].componentType),
        'Invalid triangle index type')
      count = index.count
      for (let j = 0; j < count; j++) {
        if (!(index.getX(j) < pos.count)) throw Error('Index out of range at ' + j + ' in accessor ' + p.indices)
      }
    }
    const mode = p.mode ?? 4
    assert(Number.isInteger(mode) && mode >= 0 && mode <= 6, 'Invalid primitive mode')
    if (mode === 1) assert.equal(count % 2, 0, 'Incomplete line')
    if (mode === 4) {
      assert.equal(count % 3, 0, 'Incomplete triangle')
      totals.triangles += count / 3
    } else if (mode === 5 || mode === 6) {
      assert(count >= 3, 'Incomplete triangle strip or fan')
      totals.triangles += count - 2
    }
  }
  totals.files++
  totals.bytes += bytes.length
  totals.meshes += doc.meshes.length
  totals.materials += doc.materials?.length ?? 0
  totals.images += doc.images?.length ?? 0
  totals.animations += animations.length
}

if (!process.argv[2]) throw Error('Usage: node scripts/glb/verify.mjs <directory-or-file>')
for (const path of models(process.argv[2])) {
  try {
    await verify(path)
  } catch (error) {
    throw Error(path + ': ' + error.message, { cause: error })
  }
}
assert(totals.files > 0, 'No GLB files found')
console.log(JSON.stringify({ ...totals, uniqueImages: decoded.size }))
