# Main city road clearance

Run `python clearance.py --output ../Deliverables/Zivinice-provjera.csv` from Source with NumPy and Shapely 2. The script reads local data only. It does not modify the map. Its default window matches the main city inset in app.js, x from −1,000 to 550 m, z from −1,200 to 350 m. Coordinates increase east and south. It audits the base export before browser overlays.

## Findings

The audit checked 1,919 solid footprints and 237 roads, including a search margin. It detected 77 overlapping road and footprint pairs over 0.001 m², involving 73 solids. Of these, 60 pairs involve residential roads and 17 involve service roads. There are 23 additional near misses within the pedestrian collision margin. A separate intersection of each footprint with the union of the actual road triangles confirmed the same 73 solids and 351.39 m² of overlap. Pair areas in the CSV can include the same junction twice.

The only centreline obstruction occupies the full 13.87 m of service way 238953638 under building 238953781. Both ends meet other mapped service ways. This supports a passage at street level. Its height, interior details and facade treatment are estimates. The browser now separates the two ground-floor solids and cuts the corresponding facade, plinth, window and canopy triangles. The original upper levels and street surface remain. The passage is 3.6 m across before trim. It is aligned to the existing west jamb, 5.6 cm off the asphalt centre, with a low skirting at each side.

A separate geometry check with only that opening applied removed 49.94 m² from the ground footprint. Deduplicated road overlap across the inset dropped to 302.38 m². A 0.98 m² strip of paving remains under the jamb and end returns, without blocking the driving line. Other street-edge conflicts still require review. The audit does not assess roofs, decorative overhangs, user-made scene additions, vertical separation at bridges or the condition of the actual streets.

## Browser correction

Run `python roadedges.py` after industrial grading and before packing. The resulting local roadedges.json contains barycentric weights for 226 triangles in five chunks. The renderer removes asphalt under closed ground-level footprints and uses the same trimmed positions for tyre contact. On this snapshot the cut covers about 303.47 m² with duplicate triangle layers included. The area left inside the masks on those triangles is under 0.001 m² at build precision. This check covers asphalt intersections in the inset. Markings, sidewalk ends and turning clearances require independent checks. The minimap and path planner still use the original road centrelines.

## Verification

Run `node test-passage.mjs` from Source. The test loads the local exported mesh and generates the facade fixtures, without painting the facade texture atlas. It checks the original obstruction, ray clearance in five lateral positions and at four heights, uncut upper floors and walls, the intact road surface, collision margins and repeatable setup. It is a geometric check independent of browser rendering.

## Priority field checks

The street widths for these roads are generated defaults. Confirm the street edges on a recent ground-level reference before relocating any wall. These trial centre positions cleared all mapped solids in a 6.5 m straight sample with a 0.15 m margin. They are local tests only. The entire alignment and both approaches still need checking.

| Block, road | Road overlap | Current centre (x, z) | Trial centre (x, z) | Trial width |
| --- | ---: | --- | --- | ---: |
| 175, 1075 | 20.46 m² | −105.94, −267.81 | −106.92, −268.01 | 5 m |
| 74, 9 | 15.16 m² | 66.30, −416.12 | 67.12, −416.48 | 5 m |
| 753, 259 | 14.85 m² | −154.64, −620.35 | −154.25, −620.04 | 3.6 m |
| 458, 104 | 14.73 m² | 417.46, −569.12 | 417.91, −567.38 | 5 m |
| 147, 1081 | 12.56 m² | −29.50, −506.84 | −28.64, −507.13 | 5 m |

For block 753 a full 5 m strip could not fit at the test point with up to 2.5 m of lateral adjustment. If the real street is narrower, set its local width from a measured reference and retest passing room. Any confirmed change needs the same alignment in the source road geometry, pavement boundaries, driving surface, NPC routes, markings and minimap. No trial adjustment above has been applied.
