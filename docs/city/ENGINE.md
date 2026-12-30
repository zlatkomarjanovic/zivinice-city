# Živinice 3D | Engine architecture (23 December 2026)

Owner of this document: the lead. Every engine worker builds against it.

## Why

Measured on the starting state (`LEDGER.md`): 47 s until playable, of which 31 s are
shader linking and first uploads; 319 to 390 shader programs; 1100 to 1500 draw calls on
average and up to 5346; 28 to 36 ms of main thread per frame; 17 to 19 ms of GPU at only
1280x720; freezes of up to 9.4 s when a new material comes into view.

The cause is structural: about 60 modules each create their own meshes, materials and
shader hooks at every start. The remedy is to construct the town once, offline, and ship
the result as compact spatial tiles that a small set of shaders can draw.

## The three parts

1. **Cook** (offline). The unchanged builder modules run once in headless Chrome. The
   finished scene is exported, sorted into tiles, reduced to levels of detail and packed.
   Builder modules stay the source of truth and stay editable. A new landmark is written
   as a builder or modelled in Blender, then cooked.
2. **Stream** (runtime). A tile manager loads, decodes in workers, uploads within a budget
   and shows tiles. Far tiles never disappear before their replacement is on the GPU.
3. **Surface** (runtime). One shared surface shader with texture arrays and a material
   table replaces hundreds of programs for static geometry. A material is a row of data.

Moving or time-dependent things (doors, trains, signals, water, wind, traffic, people,
player) stay live objects made by their own modules.

## Coordinates

Metres, x east, y up, z south, origin 44.448 N 18.650 E. Yaw equals compass heading.
Tile (i, j) covers x in [128 i, 128 (i+1)), z in [128 j, 128 (j+1)). Tile id `i_j`.
Triangles belong to the tile of their centroid.

## Files

| Path | Purpose |
|---|---|
| `engine/cook/bake.mjs` | runs the game in Chrome, saves the raw dump |
| `engine/cook/export.js` | in-page exporter, bundled only into cook builds |
| `engine/cook/tiles.rs` | raw dump to tiles: weld, sort, LOD, quantise, pack |
| `engine/cook/texpack.rs` | BC7 and BC5 material and atlas compression |
| `engine/cook/materials.mjs` | source scans to texture arrays and the material table |
| `engine/city.js` | runtime entry: tile manager, coverage, draw objects |
| `engine/tile-worker.js` | fetch, decompress, decode, transfer |
| `engine/surface.js` | the shared surface material (GLSL) |
| `engine/gate.js` | compiles programs off the critical path |
| `engine/cook/cook.mjs` | all steps in order, a new folder for every cook, the switch |
| `engine/cook/where.cjs`, `cooked.json` | which cooked town the game and the tools use |
| `engine/cook/simplify.rs` | reduction for levels 1 and 2 |
| `engine/live-rules.js` | what stays live although it stands still |
| `engine/old-cook.js` | the only door to corrections of the first cook |
| `engine/cook/live-list.mjs`, `lod-check.mjs`, `parity.mjs`, `engine/test-replace-tiles.mjs` | proofs, see "Cooking again" |
| `../Assets/Cooked/raw/`, `raw-2/` ... | raw dumps, not in Git |
| `../Assets/Cooked/city/`, `city-2/` ... | shipped tiles, arrays, tables, not in Git |

## Raw dump

`scene.json` plus `geo.bin` (little endian, every array 4-byte aligned).

```
scene.json {
 version:1, source:{hash,commit}, 
 geos:[{pos:[byteOffset,vertexCount], nor, uv, uv1, col, index:[byteOffset,count,bytesPerIndex]}],   // missing arrays are null
 //   pos f32x3, nor f32x3, uv f32x2, uv1 f32x2, col f32x3 linear, index u16 or u32
 materials:[MaterialRecord],
 textures:[{id, kind:"scan|image|canvas", name, file, w, h, srgb, wrap:[s,t]}],     // files next to scene.json
 meshes:[{geo, mat|groups:[[start,count,mat]], m:[16], cast, recv, order, owner, name, path, seed, near}],
 sets:[{geo, mat, count, matrices:byteOffset(f32x16 each), colors:byteOffset|null, cast, recv, owner, name, path}],
 fields:[{name, near, far, shadowFar, rows:byteOffset, count}],   // kit placements, one entry per kit field
 kit:[{name, levels:[[{geo,mat,m}]]}],                             // each kit model once, all levels
 trees:[...], logic:{...},                                         // plain data snapshots
 live:[path],                                                      // objects that must stay live
}
```

`MaterialRecord`: `{key, family, name, type, color:[r,g,b] linear, map, normalMap, roughnessMap,
aoMap, emissiveMap (texture ids), repeat, offset, roughness, metalness, normalScale, opacity,
transparent, alphaTest, side, emissive, emissiveIntensity, vertexColors, poly:[factor,units],
order, hooks:[names]}`. `family` is the key of `mats` or the name given to `pbr.get`.

`path` is a stable identity: the child indices from the scene root at the moment of export.
`near:false` marks geometry that is only ever visible from far (a hand-made proxy). It is
not exported into tiles; the cook builds its own levels.

## Tile file `<level>/<i>_<j>.zt`

gzip of: `u32 'ZVT1'`, `u32 jsonLength`, JSON padded to 4 bytes with spaces, binary sections.

```
{ i, j, level, base:[x,y,z], step:1/256, tris, verts,
  parts:[{cls, cell, i0, ni, v0, box:[minx,miny,minz,maxx,maxy,maxz], cast, small}],
  sec:{pos:[off,len], nor, uv, mat, col, idx}, sets:[{proto, count, off, box, cast}] }
```

| Section | Layout in the file | On the GPU |
|---|---|---|
| pos | 3 planes of u16, delta, zigzag, byte split | u16x3 in units of `step` from `base`, padded with `mat` |
| mat | u16 plane | fourth component of pos |
| nor | octahedral i16x2, delta, byte split | i16x2 normalised |
| uv | f32x2 as two planes of u32 delta, byte split | f32x2 |
| col | u8x4: tint rgb (sRGB encoded, 128 is neutral, factor 2), a = baked sky openness | u8x4 normalised |
| idx | u32 delta from the running maximum, zigzag, byte split | u16 when the tile allows it |

`cls`: 0 opaque, 1 cutout, 2 glass, 3 decal, 4 legacy. `cell` is the 32 m cell (0 to 15) used
for culling. Parts are sorted by class, then cell. A tile becomes one buffer and one draw
range list, so a street view should need fewer than 400 draws for all static geometry.

`cast` 0 is a surface that throws no shadow, such as paving, lawns and asphalt. The shadow pass has
to leave these ranges out (`collect` in city.js): a slab a few centimetres above the road otherwise
draws a black strip along its edge. Ground that fades into the one below stays live (export.js).

Levels: `0` full, within about 140 m. `1` reduced, 128 m tiles to about 640 m: small parts
removed, curved parts simplified. `2` far town, 512 m tiles, always resident, whole town
in under 5 MB.

## Prototypes

Repeated objects (street furniture, lamps, benches, shop kits, windows with many copies)
live once in `protos.zt` with up to three levels. Tiles hold rows of
`x y z yaw scale tint` (f32x5, u32) or full 3x4 matrices when a row needs shear or tilt.
Trees, people and vehicles have their own systems and only take placements from the dump.

Also in the dump:

- `fields[].rows` are world matrices, f32 x 16. `near` is the list of level distances,
  `shadowFar` 0 means no shadow. `groups` may stand in sets and kit parts too.
- `geos[].extra` and `sets[].extra`: `{name:[offset,count,size]}` for custom attributes.
- `trees:[{model,src,wood,count,rows}]`, one row is `treeRow` as f32.
- `lines`: static segments in world coordinates (wires, markings). They stay live objects.
- `textures[].flip`: the picture is flipped on load. `data`: made from a data texture.
- `liveWhy`, `skipped`: `[path,owner,name,reason]`. `hookSources`: `{hash:source}`.
- Material extras: `source`, `options`, `finish`, `metalnessMap`, `bumpMap`, `alphaMap`,
  `channels`, `depthWrite`, `flat`, `envMapIntensity`, `aoMapIntensity`, and `night` values.
- `logic.cars:[{model,variant,x,y,z,yaw,pitch,roll,bus,look,width,length}]`.

`replaced.json` lists the identities (`engine/identity.js`) of all objects that the tiles
contain. The game hides exactly these. `node engine/cook/cook.mjs` runs all steps in order,
`--from=tiles` continues from one. The step `rules` applies the live rules of `export.js`
(parked cars, Christmas, the BKC wear coat, the prayer room, garden trees after a new bake) to a finished
dump, guarded by `engine/test-rules.mjs`. The half width of a painted window carries the kind of
front in its whole part (1 bands, 2 bands and rail, `families.json` `front`). A build takes the tiles only when `city.json` and
`replaced.json` come from the same bake.

## Cooking again (27 December 2026)

Whoever changes a builder module changes nothing in the published town until the next cook. The
hash of the changed object no longer fits `replaced.json`, so the old form comes from the tiles and
the new one is drawn on top of it. `COOK-PARITY.md` has the list of all places, the switch and the way back.

- **A folder of its own.** `cook.mjs --new` writes `raw-2` and `city-2` (then `-3` ...). The town in use is never
  touched without `--over`. `cook.mjs --list` shows all towns and their faults, `--use=city-2` checks a town and writes
  `cooked.json`, the one line that all builds and tools read through `where.cjs`. For one build only:
  `node pack.cjs --preview neu --live --city=city-2`. The material map lies in the folder of its own town.
- **Before a cook** `node engine/cook/bake.mjs --check` (5 s, no Chrome): are all places in app.js, forest.js,
  life.js and courtyard.js still there that the bake hooks into?
- **Live or tiles.** The walk of `export.js` watches the scene by day and by night. What moves, changes its material
  or follows the visitor stays live. What stands still goes into the tiles, also when its module says `userData.live=true`
  (that was mostly a way around the missing cook) unless `live-rules.js` names it. A text is a reason and
  always counts: `mesh.userData.live='rampa'`. Use it for things that move only when somebody comes near, the walk cannot see that.
  `userData.tiled` has no effect any more.
- **Same form in the cook and in the game.** The bake runs the classic town, where `city.tileFacades` is false. A module that
  builds something else when `tileFacades` is true gives two forms at one place. Allowed is only to leave work out whose result
  is in the tiles. `city.oldTiles` is true with the first cook alone and is for its corrections.
- **Levels.** Levels 1 and 2 are always made from the triangles of the dump, so they cannot show another form than level 0.
  `simplify.rs` moves an outline (open edge, border of a material, upper edge of a kerb) by at most the error of the level, and
  checks the ground at crossings of old and new edges. `near:false` proxies are not cooked and are hidden like the rest.
- **Memory.** `export.js` waits until each part of the dump is on the disk before it takes the next (64 MB in flight), the pages
  let go of pictures that are only measured. The peak of the last bake lies in `../Assets/Cooked/bake-memory.json` and
  `room.mjs` asks for that much plus 4.5 GB. Without a measurement it asks for 12 GB, an estimate.
- **Proofs after a cook**

| Command | Has to say |
|---|---|
| `node engine/test-replace-tiles.mjs --fresh` | 0 objects of the tiles are missing in the scene |
| `node engine/cook/live-list.mjs --mode=tiles` | no static object outside the tiles, with triangles and draws |
| `node engine/cook/lod-check.mjs --city=city-2 --level=1` | how much ground shows another surface from far |
| `node engine/test-replace.mjs` | the same as the first, by node, with `engine=classic` |

## Material table

RGBA32F texture, 4 texels per material id:

| Texel | r | g | b | a |
|---|---|---|---|---|
| 0 | tint r | tint g | tint b | array layer, negative when untextured |
| 1 | 1 / tile size in metres | roughness factor | metalness | normal strength |
| 2 | flags | macro strength | wear strength | emission at night |
| 3 | tone contrast | brick or joint unit u | unit v | row shift |

Flags: 1 mesh uv in metres, 2 world projection, 4 structured (no random offsets),
8 atlas image, 16 glass, 32 ground, 64 roof, 128 facade, 256 wood, 512 metal,
1024 painted scan (tint replaces the scan mean), 2048 double sided, 4096 wall with interior,
8192 picture that repeats.
16384 LAWN: colour from the town, the scan gives only blade detail (set by tone.mjs).
32768 CLAY: the regional roof class is multiplied in by the shader (set by tone.mjs).

For carriageways `tone.mjs` also sets the roughness factor to the mean of the classic road (asphalt_main 0.67 instead of 0.92).
It reads the kind of surface from the key of daylight.js (`daylight15road`).

Atlas rows hold `u0 v0 du dv` in the fourth texel, `dv` may be negative. The first image row
is the bottom. `table.layerLine` is a line with two texels per layer: linear mean and height,
then roughness, occlusion, size in metres and the largest mip that is loaded. A device without
BC compression gets 256 px layers.

`material-map.json` belongs to one bake: the raw indices change every time. After a bake run
`node engine/cook/materials.mjs`, `node engine/test-materials.mjs`, then `pack-tiles.mjs`.

Scan arrays: `albedo` BC7 sRGB with height in alpha, `normal` BC5, `surface` BC5
(roughness, occlusion) at half size. Mips load from small to large. The table keeps a
minimum level per layer, so a surface is never sampled where nothing was uploaded yet.
`atlas`: signs, canvases and facade images as BC7 array pages of 2048 x 2048.
Fallback without BC support: the same arrays in RGBA8 at 512.

## Runtime states

`unloaded > requested > decoding > ready > uploading > resident > visible > retained > evicted`

- Priority: predicted distance along the current velocity (up to 5 s or 70 m, drone 160 m),
  level 1 before level 0, tiles in view first.
- Leave distances: 28 m beyond the enter distance for level 0, 56 m for level 1.
- Per frame: at most 1.2 ms and 1.5 MB of uploads in play, 8 MB after a jump, 16 MB before
  the first frame.
- A coverage texture (one texel per tile) fades level 1 against level 0 and far against
  level 1 with complementary dither over 0.7 s. Coverage rises only after upload.
- The program needed by a class is compiled before its first tile is shown (`gate.js`).

## Boot order

1. Page, core script, `city.json`, far town, material table, small mips, tiles around the
   start position. First frame. Budget 15 MB and 3 s.
2. Live modules (collision, doors, signals, water) in slices. Controls open when the ground
   and collision around the player answer.
3. Player, traffic, people, larger mips, remaining tiles by priority.

The old path stays available as `?engine=classic` until the new one passes every check, and
it remains the source for the cook.

## Acceptance

- `perf.mjs` with the fixed routes, same machine, same size, cold profile.
- `engine/test-tiles.mjs`: triangle count and area per material family, dump against tiles;
  no part outside its tile box; every material id known; two cooks give equal hashes.
- Matched views old against new for the hall, BKC, the stage, Alije Izetbegovića and the drone.
