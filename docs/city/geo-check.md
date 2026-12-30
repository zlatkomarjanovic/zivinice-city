# Geographic validator

`geo-check.mjs` replays the town as the game builds it, in Node, without a browser or a GPU, and measures geographic faults in metres and square metres. It fails when a fault is new or more than 10 percent worse than the stored baseline. Existing faults are listed, they do not block.

```
node geo-check.mjs                     whole town after every module, about 25 s
node geo-check.mjs --base              data only, before a build, about 6 s
node geo-check.mjs --ratchet           also lowers the baseline where a fault got smaller or went away
node geo-check.mjs --accept            takes the current numbers as the new baseline (needs a reason in the ledger)
node geo-check.mjs --roads=file.json   tries other road overrides in memory (--roads=off for none)
node geo-check.mjs --seeds             rewrites ../Assets/Street/forest-bad-seeds.json
node geo-check.mjs --with-seeds        counts as if forest.js used that file
node geo-roads.mjs [--dry]             recomputes ../Assets/Street/road-overrides.json
node engine/provenance.mjs             writes ../Deliverables/provenance.json
```

`--out=dir` writes the reports elsewhere, `--no-files` writes none. Exit code 1 means a new or worse fault, or a module that failed in the replay.

Output: `../Deliverables/geo-check.json` (everything, with coordinates and the modules that ran) and `geo-check.csv` (semicolons, opens in Excel). The 40 worst are printed. Coordinates: x east, z south, in metres. "Town" is x -1060 to 920, z -1460 to 1140.

## Files

| File | Purpose |
|---|---|
| geo-state.mjs | The replay. `base()` runs every prepare step, `full()` also builds the mesh and all world modules with a stand-in kit |
| geo-check.mjs | Checks, allow list, baseline, reports |
| geo-math.mjs | Plane geometry without dependencies |
| geo-allow.json | Findings that are right as they are, each with a reason and a highest accepted value |
| geo-baseline.json | Known faults. Kept in Git, so a change shows up in review |
| geo-roads.mjs | Computes the road overrides from the footprints |
| road-overrides.js | Applies them in the game (and in the replay) |

The replay does not copy app.js. It cuts the statements between fixed anchor lines out of app.js and runs them, so it follows every change there. If an anchor line disappears, or a section needs a new name, it stops with a message that says what to update in geo-state.mjs.

## Checks

| Check | Measures | Fails from |
|---|---|---|
| R1 | centreline inside a solid footprint, metres | 0.05 m |
| R2 | footprint inside the carriageway, depth from the kerb | 0.25 m and 0.5 m2. Warning: gap under 0.48 m, the margin of the player car |
| R3 | narrowest free width across the road, in town | under 3.0 m |
| L1 | distance from the driving line of the traffic to a wall | under 0.95 m |
| R4 | asphalt, paving or sidewalk triangles under a building | 0.5 m2 |
| R5 | sidewalk triangles on a carriageway | 2 m2 |
| B1 | overlap of two buildings | 0.05 m2 when a module made or changed one, 1 m2 and 0.3 m depth between two map rows |
| S1 | old wall that is still drawn where the collision is gone | 4 m2 |
| S2 | solid without anything drawn in it | footprint over 9 m2 with less than 4 m2 of visible faces |
| T1 | tree, hedge, lamp, bench or bin in a building or on a carriageway | any depth |
| T2 | the same for the 83,910 wood trees and their second copies | any depth |
| N1 | parts of the road and path network that are cut off, ends just short of another way, crossings without a common vertex | under 3 m gap |
| E1 | garden walk or door that leads through another building | 0.05 m2 |
| H1 | floor line below the terrain | 1.1 m. Warning from 0.4 m |
| H2 | air under a wall | 0.02 m. Warning: plinth higher than 0.9 m |
| H3 | floor line of one building tilted by the terrain cut | 0.15 m |
| H4 | dressed facade apart from the shell behind it | 0.2 m |
| D1 | one id on two rows, rows no longer at their map index | any |
| O1 | window behind a door, or its frame through a dressed wall | 0.02 m2 |

Section 09 of the brief asks for these detections:

| Brief | Check |
|---|---|
| Buildings intersecting roads | R1, R2, R3 |
| Floating buildings, buildings below terrain | H1, H2, H3, H4 |
| Buildings intersecting sidewalks | R4 |
| Overlapping landmark replacements | B1, S1, S2 |
| Broken road connections, incorrect intersections, disconnected pedestrian paths | N1 |
| Misaligned sidewalks | R4, R5 |
| Incorrect entrances | E1, only the geometry. Whether a door is at the right wall is not checked |
| Trees inside buildings | T1, T2 |
| Floating vegetation | not covered |
| Vehicles entering inaccessible areas | L1 and R3 for the lines traffic follows. Free driving is not covered |
| NPCs walking through walls | not covered, their routes are made at run time |

## Limits

- It compares the game with its own data. A house that is missing in OpenStreetMap or stands in the wrong place on the map is not found.
- Road widths are assumed from the class of the way. R2, R3 and L1 are only as good as that width.
- The kit is a stand-in: boxes at the right place without their real size. Overhanging crowns, signs and balconies are not measured. Landmarks drawn from the kit are in the allow list for S2.
- The replay runs with `?merge=0&traffic=0` and without the parts that start after loading: traffic, pedestrians, forest drawing, parked cars.
- H1 to H4 read the shell of the base mesh. Buildings made entirely by a module are not measured in height.

## Allow list

A finding belongs in `geo-allow.json` when the town is right and the rule is too strict: parts of one model that overlap, a landmark drawn from the kit, paving that runs on under a building. Approved landmarks are never moved to please a check. Always give `max`, so that a growing overlap is reported again. A row that no longer matches anything is printed at the end of a run and can go.

## Road overrides

`road-overrides.json` moves the centrelines of 12 roads that ran through houses, leads three service roads around two halls and joins one footpath to its street. geo-roads.mjs measures the walls every 0.5 m, moves the line by the overlap plus up to 0.5 m, eases over 15 m and keeps junctions fixed. Where two walls stand closer than the road is wide, only that stretch gets narrower, never under 3.2 m. A road under 4.8 m carries no simulated two-way traffic.

These positions are estimates from the footprints, not a survey. Ulica Alije Izetbegovića and the M-18 are never touched. To add a road, put its row number in `ROADS` in geo-roads.mjs, run it, then run the validator.

## Provenance

`../Deliverables/provenance.json` lists every footprint and road with source, OSM way or detection number, the module that shapes it, cited evidence, position, bearing, height and a confidence value. The rule behind each value is in the file under `rule`. An open fault from the last validator run lowers the value by 0.15. The lists `corrections` and `unknown` name what a person decided and what nobody knows. Run it after geo-check.mjs.
