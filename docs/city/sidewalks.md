# Browser footways and driveways

The geometry follows the project’s 16 December 2026 [OpenStreetMap](https://www.openstreetmap.org/copyright) extract from [Geofabrik](https://download.geofabrik.de/europe/bosnia-herzegovina/index.html). The source database is © OpenStreetMap contributors, ODbL 1.0. Coordinates use metres east and south of the project origin.

Explicit evidence includes two sections of Meše Selimovića marked with sidewalks on both sides ([230069836](https://www.openstreetmap.org/way/230069836), [230069839](https://www.openstreetmap.org/way/230069839)) and a [dedicated sidewalk](https://www.openstreetmap.org/way/886121762) near the station. In total 29 mapped footways informed this pass. The extract did not contain pedestrian crossing nodes within the playable rectangle. Painted crossings cannot be inferred from the sidewalk plan.

The remaining lengths and widths are estimates based on named streets, road class and building density in town. The algorithm drops unverified rural edge strips, excludes explicitly unpaved paths and retains independent mapped paths. Gaps at service streets are real geometric cuts. Nearby kerbs slope down where the footway meets the access road. The nominal top is 28 cm above the synthetic ground model and 14.5 cm above the street. The lower lip meets the street at an estimated 2.5 cm step. Mapped driveways and other service accesses influence the slope. Individual unmapped entrances, sidewalk widths and junction radii still need measurement.

From Source, run `python sidewalks.py` after `promenade.py`. The resulting `../Assets/Street/sidewalks.json` stores an indexed surface and rim coordinates in centimetres. The generator excludes the existing central promenade, nearby building outlines, carriageways, rail and water alignments and bridge approaches. Geometry batches use 190 m tiles. Kerbstones are instanced within 105 m, and distant risers use the same geometry with a shorter draw range. The player and grass query use a 12 m grid with barycentric triangle interpolation. Optional `hideTown` and `hideOuter` switches control legacy strip suppression independently.

The December asset test measured 295 paving islands and 69,378 m² of modelled surface outside the promenade. Every one of the 41,611 top triangle centroids agreed with the walk height query within 0.4 mm. Sampling non-bridge road centrelines at 60 cm spacing found no raised sidewalk over a through lane. These are internal geometry checks, not comparisons against surveyed street levels.

## Streets, corners, posts and paint, 24 December 2026

One chain now makes asphalt, kerb, footway, paint, collision and drains. Run it in this order from Source:

1. `node road-lines.mjs` rounds the mapped centre lines and writes `../Assets/Street/road-lines.json`. Every street is bent evenly inside a tube of 0.4 m around the mapped line. Junction points, ends, bridges, the M-18, the paved centre and 62 m around the surveyed Bingo junction stay exact.
2. `node road-lines.mjs --town` writes `.venv/scratch/road-town.json` (final roads, building outlines, Bingo forecourt).
3. `.venv/Scripts/python road-surface.py` writes `../Assets/Street/sidewalks.json` and `walk.json`. It takes about three minutes on a quiet machine. It replaces `sidewalks.py` for the streets.
4. `node road-check.mjs` counts what is wrong and lists the coordinates (`--only=<kind> --all` for a full list).

`roundLines()` in `road-overrides.js` puts the rounded lines into `D.roads` before any other module runs, so traffic drives on the same lines.

### Counts of road-check.mjs

The first column is the town as it was before the finished asphalt (scratch copy in `.venv/scratch/roads/old`), counted with the same script. That copy already had the rounded lines. With the mapped lines the script found 2340 bends.

| Kind | Before | Now |
|---|---|---|
| post-in-lane | 3 | 1 |
| post-at-kerb | 3 | 1 |
| walk-blocked | 13 | 10 |
| house-in-lane | 70 | 4 |
| part-in-lane | 59 | 23 |
| house-on-footway | 32 | 24 |
| square-corner | about 2579, not recorded in the old data | 8 |
| bend | 2340 as mapped, 40 with rounded lines | 40 |
| kerb-end | 368 | 7 |
| grass-sliver | 368 m | 76 m |
| street-hidden | 22 | 3 |
| double-surface | 739 | 588 |
| cable-end | 0 | 0 |
| cable-through-house | 133 | 0 |

The 40 bends that remain lie on fixed points. The largest is 22.6 degrees at (-1780.7, -2566.6), the one that is easiest to see is 12.7 degrees at (-576, -968) on the edge of the Bingo survey. The four houses in the lane are a street passage at (118.5, -245.9), a thin wall at (-20.2, 34.5), and two outlines at (230.4, -395.1) and (-131.9, 986.5). `part-in-lane` measures what is modelled, not the outline. The shop fronts of two buildings on Ulica Alije Izetbegovica are longer than their wall and stand in the lane there. The cause is `shopRow()` in `street-building-build.js`.

### Green streets beside Omega Home

Two faults of the road side, both fixed. The asphalt of a whole tile had been put into a small mesh part that the game hides, and the new faces ignored the raised bank of the Oskova (up to 1.89 m), so they lay under the lawn. `road-surface.py` now gives a tile's streets to its largest part and splits faces to 5 m on the bank, `road-surface.js` adds `oskova()`.

### Measured, estimated, unknown

- From the map: centre lines, street classes, building outlines.
- Estimated: street and footway widths, the corner radii (mostly 3 to 8 m, smaller where a house forces it), the place of posts 0.4 to 0.6 m behind the kerb, the sag of the cables. No survey shows them.
- Unknown: the real kerb line of most side streets, which corners are really square, the real place of single lamps and signs outside the filmed streets.

## Room to walk, 25 December 2026

`footway.js`: a pole, sign, cabinet or bin leaves 0.8 m on one side. On narrow pavements it goes to 0.32 m behind the kerb, and behind the paving when that is not enough. A place that allows neither gets none. walk-blocked fell from 9 to 1. The one left (344.9, 349.8) is the substation box read from the film, so it stays.

`openMouths()` in sidewalks.js drops the raised pavement where a drive crosses it (`D.walkMouths`).
