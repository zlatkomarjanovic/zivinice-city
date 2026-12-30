# Trees, hedges, lawn, basin

State 24 December 2026, team nature.

**Sources.** Colour and habit of the planes and lindens: walk video of 28 September 2024 and the drone film (looked at, no frame copied). Tree positions as before. Shape, root, earth and leaf cloud sizes: estimated. Basin outline: map data. Its rim, depth and water colour: estimated, no photograph or film frame of it was found.

**Growing.** `blender/tree_species.py` holds per species leaf clouds (`CLOUDS`) and per variant another habit (`SHAPES`); `blender/tree_grow.py` fills the clouds and leaves air between them, and gives the trunk root ridges. Old state: `../Archive/trees-20261224`.

    .venv/Scripts/python.exe blender/tree_species.py <new dir>
    TREE_KIT=<new dir>/ node prepare-impostors.mjs

Then copy `tree_*.glb` to `../Assets/Kit`. The far pictures are taken from the same models, so colour and size agree.

**Shared values in `tree-cards.js`.**
- `treeBlow.value`: strength of the wind, 1 on a fair day, from `weather.values.wind`. Whoever uses `gustGLSL` binds it as `zvWindy` (`test-nature.mjs` checks).
- `treeSeason.value`: 0 green, 1 autumn. Follows Magla. `treeSeason.hold=.5` sets it by hand, `null` gives it back. Bare crowns and snow in Zima stay in `weather-trees.js`.
- `town.footing(land)`: bare earth and fallen leaves under trees in grass, one draw, at most 48 trees. `scene.userData.lawnAt(x,z)` and `trunkAt(x,z)` connect lawn and trunks.
- After a lost graphics context the shadow maps are asked for again for 25 s, otherwise crowns stay without shadow.

**Hedges.** `nature-hedge.js` makes garden hedges from the leaf atlas of the trees: `hedgeGeometry`, `hedgeDress`, `hedgeBed` (hedges and small conifers in one draw).

**Basin.** `nature-pond.js`: rim, joints, water, a few leaves. It also sets the tone of `mats.water`.

**Not known or not checked.** Popping and shimmer were judged from stills only. Flags are static geometry.

## Beds with blossoms, moving flags, hedges (25 December 2026)

- flower-beds.js: six bedding plants (red and pink pelargonium, orange and yellow marigold, violet and white petunia), up to 174 triangles each, instanced, own geometry, no texture. Beds: ring of the fountain, both round beds of Trg veterana policije, both planters of Gradska uprava. The troughs of the Bulevar keep the flowers they had.
- Estimated: which kind stands where, and that the beds are in bloom. The film of 28 September 2024 shows the fountain bed with low dry perennials (these stay between the flowers) and the drone film shows junipers on Trg veterana policije (fewer and lower now, or they cover the flowers).
- flags.js: one grid per flag, moved in the vertex shader by the shared wind of tree-cards.js. Instanced geometry with one instance, so the cook leaves it to the running game. Flags: BKC, Gradska dvorana, three at Gradska uprava, three at the lily. The flag region of district-wear.js is no longer drawn.
- nature-hedge.js, hedgeLine: hedges on open ground out of the tree leaves. In use at Alije Izetbegovića (alije-1, 3, 4, 5) and at the Konjuh gate instead of plant_hedge_1m pulled to height. Layers of tall hedges are laid like bricks. The clipped thujas of Gradska uprava use the same shoots.
- Unknown: species of each hedge. Dark gaps remain in tall hedges seen from two metres.
- Tests: test-town-details.mjs, test-council.mjs, test-culture.mjs.
