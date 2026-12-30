import {beds,avenueBeds} from './avenue-beds.js'
import {locate} from './alije-data.js'
import {dressTrees, treeTown} from './tree-cards.js'

// Which tree stands where, for the whole map. Species follow context: river banks,
// streets and parks, yards, hills. Every choice comes from the position alone, so
// all visitors see the same wood. Drawing is the business of tree-cards.js.
const hs = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }

const pick = (table, r) => {
  let s = 0
  for (const [, w] of table) s += w
  r *= s
  for (const [k, w] of table) { if ((r -= w) <= 0) return k }
  return table[0][0]
}
const URBAN_SMALL = [['plum', 24], ['apple', 24], ['redplum', 6], ['thuja', 12], ['walnut', 8], ['birch', 9], ['maple', 8], ['linden', 9]]
const URBAN_MID = [['linden', 24], ['maple', 20], ['birch', 14], ['spruce', 14], ['apple', 7], ['plum', 5], ['walnut', 7], ['poplar', 3], ['oak', 4], ['beech', 2]]
const URBAN_BIG = [['linden', 29], ['maple', 16], ['spruce', 19], ['birch', 9], ['oak', 9], ['beech', 6], ['poplar', 5], ['walnut', 4], ['pine', 3]]
const RIVER = [['willow', 46], ['poplar', 30], ['maple', 10], ['birch', 8], ['walnut', 3], ['linden', 3]]
const HILL = [['beech', 35], ['oak', 25], ['spruce', 20], ['pine', 8], ['birch', 6], ['maple', 6]]
const WOOD = [
  [['oak', 28], ['beech', 14], ['poplar', 10], ['walnut', 4], ['maple', 10], ['birch', 12], ['pine', 11], ['spruce', 11]],
  [['beech', 38], ['oak', 20], ['spruce', 20], ['pine', 10], ['maple', 6], ['birch', 6]],
  [['spruce', 48], ['beech', 34], ['pine', 10], ['birch', 4], ['maple', 4]]
]
// Garden species do not grow to the height that a survey of roofs and crowns gives.
const LIMIT = {thuja: [2.2, 5], juniper: [.8, 1.3], plum: [3.6, 7], redplum: [3.6, 6.2], apple: [3.9, 7.4], walnut: [5, 13], cypress: [5, 9]}

// placed: finished rows [{model, rows}] of the cooked town, x y z yaw sxz sy r g b.
export function forest(city, {trees = [], woods = [], wet = () => false, extra = 2, placed = null}) {
  const kit = city.kit, ground = city.ground
  if (!dressTrees(kit, {reduced: city.reduced, time: city.scene.userData.surfaceTime})) return null
  const town = treeTown(city.scene, kit, {reduced: city.reduced})
  // The lawn and the trees meet at the foot of the trunk (nature.js).
  const settle = city.scene.userData.lawnChanged = () => { if (city.scene.userData.lawnAt) town.footing(city.scene.userData.lawnAt) }
  settle()
  city.scene.userData.trunkAt = town.trunk
  // One tree that a car can hit (crash-trees.js).
  city.scene.userData.treeAt = town.treeAt
  const models = new Map()
  for (const v of town.variants) {
    const m = /^tree_([a-z]+)_([a-z])$/.exec(v.name)
    if (!m || !kit.has(v.name)) continue
    if (!models.has(m[1])) models.set(m[1], [])
    models.get(m[1]).push(v)
  }
  // Tables name only what the kit has.
  const known = t => t.filter(([k]) => models.has(k))
  const small = known(URBAN_SMALL), mid = known(URBAN_MID), big = known(URBAN_BIG), river = known(RIVER), hills = known(HILL), wood = WOOD.map(known)

  // Species by context.
  const q = []
  for (let i = 0; i < woods.length; i += 37) q.push(ground(woods[i][0], woods[i][1]))
  q.sort((a, b) => a - b)
  const lo = q[Math.floor(q.length * .35)] || 0, hi = q[Math.floor(q.length * .72)] || 100
  const hill = q[Math.floor(q.length * .5)] || 80
  const choose = (x, y, z, h, i, band) => {
    const r = hs(i * 1.7 + x * .01)
    if (band >= 0) {
      const stand = pick(wood[band], hs(Math.floor(x / 110) * 7.3 + Math.floor(z / 110) * 3.1))
      return hs(i + .37) < .66 ? stand : pick(wood[band], r)
    }
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047
      if (wet(x + Math.cos(a) * 14, z + Math.sin(a) * 14)) return pick(river, r)
    }
    if (y > hill + 25 && h > 7) return pick(hills, r)
    return pick(h <= 6.8 ? small : h <= 10 ? mid : big, r)
  }
  const byte = c => Math.max(0, Math.min(255, Math.round(c * 127.5)))
  const pack = (r, g, b) => byte(r) | byte(g) << 8 | byte(b) << 16
  function add(out, x, z, h, i, band, species) {
    const y = ground(x, z), sp = species && models.has(species) ? species : choose(x, y, z, h, i, band), list = models.get(sp)
    if (!list) return
    const limit = LIMIT[sp]
    if (limit && band < 0) h = Math.min(limit[1], Math.max(limit[0], h * (.72 + hs(i + .52) * .4)))
    // The variant whose own height fits best, with some variety.
    let best = list[0], score = 1e9
    for (const m of list) { const s = Math.abs(Math.log(h / m.H)) + hs(i * 3.3 + m.H) * .35; if (s < score) { score = s; best = m } }
    const s = Math.min(1.7, Math.max(.45, h / best.H)), w = s * (.88 + hs(i + .3) * .24)
    const v = .86 + hs(i + .8) * .26, warm = hs(i + .45)
    out.push(x, y, z, hs(i + .6) * 6.2832, best.v, w, s, pack(v * (.92 + warm * .18), v, v * (1 - warm * .18)), Math.floor(hs(i + .15) * 256))
  }
  // The surveyed street places its own trees: no generic ones within 18 m of its centreline.
  const urban = (out, t, j) => {
    const d = locate(t[0], t[1]).distance
    if (d >= 18) add(out, t[0], t[1], Math.max(d < 45 ? 11 : 6.5, t[2] || 8), t[0] * 3.1 + t[1] * 1.7 + j, -1, t[3])
  }
  const wooded = (out, w) => {
    if (locate(w[0], w[1]).distance < 18) return
    const y = ground(w[0], w[1]), band = y < lo ? 0 : y < hi ? 1 : 2, h = w[2] > 2 ? w[2] : 11
    for (let r = 0; r < extra; r++) {
      const seed = w[0] * 1.3 + w[1] * .7 + r * 17.1
      const dx = r ? (hs(seed) - .5) * 15 : 0, dz = r ? (hs(seed + 1) - .5) * 15 : 0
      add(out, w[0] + dx, w[1] + dz, h * (r ? .72 + .5 * hs(seed + 2) : 1) * 1.15, seed, band)
    }
  }

  // Work by tile: [what, row, number], in the order of the lists. `rows` holds the
  // trees that others placed, they stay when a tile is built again.
  const tiles = new Map()
  const tile = (x, z) => {
    const k = town.key(x, z)
    let t = tiles.get(k)
    if (!t) tiles.set(k, t = {k, x: (Math.floor(x / town.TILE) + .5) * town.TILE, z: (Math.floor(z / town.TILE) + .5) * town.TILE, jobs: [], own: [], rows: [], at: 0, done: false})
    return t
  }
  if(city.D?.roads){
    avenueBeds(city)
    for(const b of beds)(tile(b.x,b.z).beds??=[]).push(b)
  }
  const count = new Map()
  for (const t of trees) {
    // The seed of a tree holds its number within a cell of 64 m, as it always did.
    const c = Math.floor(t[0] / 64) * 65536 + Math.floor(t[1] / 64), j = count.get(c) || 0
    count.set(c, j + 1)
    tile(t[0], t[1]).jobs.push([urban, t, j])
  }
  for (const w of woods) tile(w[0], w[1]).jobs.push([wooded, w])
  const plant = (model, x, y, z, yaw, sx, sy, r, g, b) => {
    const v = town.index(model)
    if (v === undefined || !kit.has(model)) return null
    const t = tile(x, z)
    t.rows.push(x, y, z, yaw, v, sx, sy, pack(r, g, b), Math.floor(hs(x * 1.3 + z * 2.1) * 256))
    return t
  }
  for (const {model, rows} of placed || []) for (let i = 0; i + 8 < rows.length; i += 9) plant(model, ...rows.slice(i, i + 9))

  // Avenues, squares and car parks placed kit trees of their own with kit.field.
  // They join the same tiles: one set of draws, cards and shadows for all trees.
  let taken = 0, todo = null
  const M = new city.T.Matrix4()
  const again = t => { if (todo && t?.done) { t.done = false; todo.push(t) } }
  function adopt() {
    const changed = new Set()
    for (; taken < kit.fields.length; taken++) {
      const f = kit.fields[taken]
      if (!/^tree_/.test(f.name) || town.index(f.name) === undefined) continue
      let on = true
      for (let p = f.group; p; p = p.parent) if (p.userData.retired || p.userData.replaced) on = false
      f.group.updateWorldMatrix(true, false)
      if (on) for (const c of f.cells.values()) for (const one of c.matrices) {
        const e = M.multiplyMatrices(f.group.matrixWorld, one).elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6])
        if (sx < .01 || sy < .01) continue
        const i = e[12] * 3.1 + e[14] * 1.7, v = .90 + hs(i + .8) * .2, warm = hs(i + .45)
        changed.add(plant(f.name, e[12], e[13], e[14], Math.atan2(-e[2], e[0]), sx, sy, v * (.94 + warm * .12), v, v * (1 - warm * .12)))
      }
      // The cells stay for the cook, only the drawing moves here.
      f.update = () => {}
      for (const c of f.group.children.slice()) f.group.remove(c)
    }
    changed.forEach(again)
  }

  // Gardens are furnished street by street while the visitor walks. Their trees
  // come through here once each and stay, with a card like every other tree.
  const gardens = new Map(), kept = new Set()
  city.scene.userData.plantTree = (model, x, y, z, yaw, size = 1) => {
    const key = Math.round(x * 5) + ',' + Math.round(z * 5)
    if (kept.has(key)) return true
    const v = .92 + hs(x * 3.1 + z * 1.7) * .16, row = [x, y, z, yaw, size, size, v * 1.02, v, v * .96], t = plant(model, ...row)
    if (!t) return false
    kept.add(key)
    if (!gardens.has(model)) gardens.set(model, [])
    gardens.get(model).push(...row)
    again(t)
    return true
  }

  // A street that was surveyed tree by tree knows better than the list for the
  // whole town: no generic tree within two metres of a placed one.
  const spare = (own, rows) => {
    if (!rows.length) return own
    const taken = new Set(), out = [], cell = (x, z) => Math.floor(x) * 65536 + Math.floor(z)
    for (let i = 0; i < rows.length; i += 9) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b < 6) taken.add(cell(rows[i] + a, rows[i + 2] + b))
    for (let i = 0; i < own.length; i += 9) if (!taken.has(cell(own[i], own[i + 2]))) for (let k = 0; k < 9; k++) out.push(own[i + k])
    return out
  }

  function grow(t, until) {
    while (t.at < t.jobs.length) {
      const j = t.jobs[t.at++]
      j[0](t.own, j[1], j[2])
      if (!(t.at & 63) && performance.now() > until) return false
    }
    let rows=t.rows.length ? spare(t.own, t.rows).concat(t.rows) : t.own
    if(t.beds){
      rows=rows.slice()
      for(const b of t.beds){
        let found=false
        for(let i=0;i<rows.length;i+=9)if(Math.hypot(rows[i]-b.x,rows[i+2]-b.z)<.42){found=true;break}
        if(!found)add(rows,b.x,b.z,b.h||9,b.x*2+b.z,-1,'plane')
      }
    }
    town.build(t.k,rows)
    t.done = true
    return true
  }
  const away = (t, x, z) => Math.hypot(Math.max(0, Math.abs(t.x - x) - town.TILE / 2), Math.max(0, Math.abs(t.z - z) - town.TILE / 2))
  const api = {
    // The billboards of app.js stay empty: every tree has a card up to the horizon.
    far: 1e5,
    species: [...models.keys()],
    submit(camera) { town.submit(camera); city.scene.userData.lawnView?.(camera) },
    stats: town.stats,
    // For the cook: all generated trees as matrices, without the adopted ones.
    placements() {
      const groups = new Map()
      for (const t of tiles.values()) {
        const lists = [[[], false], [[], true]]
        for (const j of t.jobs) j[0](lists[j[0] === wooded ? 1 : 0][0], j[1], j[2])
        for (const [all, isWood] of lists) for (let rows = spare(all, t.rows), i = 0; i < rows.length; i += 9) {
          const model = town.variants[rows[i + 4]].name, key = model + isWood
          let g = groups.get(key)
          if (!g) groups.set(key, g = {model, n: 0, m: [], col: [], wood: isWood})
          const c = Math.cos(rows[i + 3]), s = Math.sin(rows[i + 3]), w = rows[i + 5], h = rows[i + 6], p = rows[i + 7]
          g.m.push(c * w, 0, -s * w, 0, 0, h, 0, 0, s * w, 0, c * w, 0, rows[i], rows[i + 1], rows[i + 2], 1)
          g.col.push((p & 255) / 127.5, (p >> 8 & 255) / 127.5, (p >> 16 & 255) / 127.5)
          g.n++
        }
      }
      return [...groups.values()].map(g => ({...g, m: new Float32Array(g.m), col: new Float32Array(g.col)}))
    },
    // The garden trees so far, in the form that `placed` takes.
    gardens() { return [...gardens].map(([model, rows]) => ({model, rows})) },
    // Trees of other modules: rows x y z yaw sxz sy r g b, colours around 1.
    plant(model, rows) {
      for (let i = 0; i + 8 < rows.length; i += 9) again(plant(model, ...rows.slice(i, i + 9)))
    },
    update(x, z, alt = 0, air = false) {
      if (taken < kit.fields.length) adopt()
      if (!todo) todo = [...tiles.values()]
      if (todo.length) {
        // The tiles around the viewer at once, the rest in slices of a few
        // milliseconds, nearest first.
        const until = performance.now() + 3.5
        for (;;) {
          let best = -1, d = 1e9
          for (let i = 0; i < todo.length; i++) { const a = away(todo[i], x, z); if (a < d) { d = a; best = i } }
          if (best < 0 || d >= 130 && performance.now() > until) break
          if (grow(todo[best], d < 130 ? Infinity : until)) todo.splice(best, 1)
        }
      }
      town.update(x, z, alt, air)
    }
  }
  city.scene.userData.kitTrees = true
  return api
}
