// Restore daytime architectural meshes excluded from the static bake because
// they move, hide when entered, or only appear close to a building.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { createCanvas } from '@napi-rs/canvas'
import * as T from 'three'
import { prayerHall } from '../../.build/game/prayer-hall.js'
import { church } from '../../.build/game/church.js'
import { finishOf } from '../../.build/game/church-parts.js'
import { oskova } from '../../.build/game/mobility.js'
import { streetCut } from '../../.build/game/highway.js'

function terrain(grid) {
  // Same 20 m bilinear sampling and road grade corrections as app.js.
  return (x, z) => {
    const u = T.MathUtils.clamp(x / 20 + 210, 0, 419.999)
    const v = T.MathUtils.clamp(z / 20 + 210, 0, 419.999)
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j
    const row = k => grid[k][i] * (1 - a) + grid[k][i + 1] * a
    return oskova(x,z) + streetCut(x,z) + row(j) * (1 - b) + row(j + 1) * b
  }
}

function materialTable({ materials, textures }) {
  const directory = resolve('.build/live-textures')
  mkdirSync(directory, { recursive: true })
  const ids = new Map(), images = new Map()
  const parishFinish = finishOf({ T, pbr: { get: (name, options) => ({ name, options }) } })
  function picture(t) {
    if (images.has(t)) return images.get(t)
    const id = textures.length
    const file = join(directory, 'live-' + id + '.png')
    const wrap = [t.wrapS, t.wrapT].map(w => w === T.RepeatWrapping ? 'repeat' :
      w === T.MirroredRepeatWrapping ? 'mirror' : 'clamp')
    writeFileSync(file, t.image.toBuffer('image/png'))
    textures.push({ id, file, name: 'live-' + id, kind: 'canvas', w: t.image.width,
      h: t.image.height, flip: !!t.flipY, srgb: t.colorSpace === T.SRGBColorSpace, wrap })
    images.set(t, id)
    return id
  }
  function append(m, owner) {
    if (owner === 'mosque-mesh') {
      const existing = materials.findIndex(r => r.name === m.name)
      if (existing >= 0) return existing
    }
    const id = materials.length
    const key = owner + '-live-' + id
    if (owner === 'church-parts') {
      // The headless church uses finish labels. Resolve back to the PBR scans.
      const { name, options } = parishFinish(m.name)
      const donors = materials.filter(r => r.family === name)
      const donor = donors.find(r => r.options?.color === options.color) ?? donors[0]
      if (!donor) throw Error('Missing parish finish ' + name)
      materials.push({ ...donor, key, color: m.color.toArray(),
        side: ['front', 'back', 'double'][options.side ?? T.FrontSide] })
      return id
    }
    const row = { key, color: m.color.toArray(), opacity: m.opacity, transparent: m.transparent,
      alphaTest: m.alphaTest, roughness: m.roughness ?? 1, metalness: m.metalness ?? 0,
      side: ['front', 'back', 'double'][m.side], emissive: m.emissive?.toArray(),
      emissiveIntensity: m.emissiveIntensity, normalScale: m.normalScale?.toArray() }
    for (const slot of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'aoMap']) {
      const t = m[slot]
      if (!t) continue
      row[slot] = picture(t)
      row.repeat = t.repeat.toArray()
      row.offset = t.offset.toArray()
    }
    materials.push(row)
    return id
  }
  return (m, owner) => {
    if (!ids.has(m)) ids.set(m, append(m, owner))
    return ids.get(m)
  }
}

export async function addLive(scene, assets = process.env.ZV_ASSETS ?? '../../Assets') {
  const { grid } = JSON.parse(readFileSync(join(assets, 'world.json'), 'utf8'))
  const root = new T.Scene()
  // Seasonal ornaments, parish art and crowds are not inputs to the architectural
  // batches below. Keep those layers empty, with no external image requests.
  const parishAssets = {
    figures: [], tree: { profile: [], ornaments: [] }, icons: null, jordan: null, saints: null,
    lawn: new T.Texture(), bark: new T.Texture(), garden: new T.Texture()
  }
  const city = { T, scene: root, ground: terrain(grid), parishAssets, tex: {}, mats: {}, chunks: [],
    D: { openSites: [], blocks: [], circles: [], trees: [] } }
  const previous = globalThis.document
  try {
    globalThis.document = { createElement: () => createCanvas(1,1) }
    prayerHall(city)
    await church(city)
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
  root.updateMatrixWorld(true)
  const material = materialTable(scene)
  const owners = new Set(['mosque-mesh', 'mosque-wing', 'portico', 'prayer-hall', 'church', 'church-parts'])
  const rows = scene.liveWhy.filter(([,owner]) => owners.has(owner))
  for (const [path, owner, name] of rows) {
    // The root slots change between bakes. Match named roots and descend by
    // relative path to distinguish pairs of identically named doors.
    const parts = name.split(' < ')
    const group = root.children.find(o => o.name === parts.at(-1))
    const obj = path.split('/').slice(1).reduce((p, index) => p?.children[index], group)
    if (!obj?.isMesh || (obj.name && obj.name !== parts[0])) {
      throw Error('Live geometry differs from bake at ' + path + ' (' + name + ')')
    }
    const q = { path, owner, name, near: true, geometry: obj.geometry,
      mat: material(obj.material, owner), m: obj.matrixWorld.toArray() }
    if (obj.isInstancedMesh) {
      q.count = obj.count
      q.transforms = new Float32Array(q.count * 16)
      q.instanceColors = obj.instanceColor?.array
      const matrix = new T.Matrix4()
      for (let i = 0; i < q.count; i++) {
        obj.getMatrixAt(i, matrix)
        matrix.premultiply(obj.matrixWorld).toArray(q.transforms, 16*i)
      }
    }
    scene.meshes.push(q)
  }
  console.log('Restored live architecture', rows.length)
}
