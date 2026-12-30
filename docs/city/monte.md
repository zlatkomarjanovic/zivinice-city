# Monte and PZC

The model replaces the generated shopping block and the independent terrace previously placed on the park side. The same mesh is available in the library under `monte`.

## Sources and uncertainty

* The local copy of the [Merak Video walk](https://www.youtube.com/watch?v=eOtKJPRiXvM&t=310s) shows the corner from across Oslobođenja at 05:10 to 05:25. The Monte lightbox, cream awnings and café seating belong above the red storefront. The corner has a further glazed level and covered loggia. The east return has green parasols and a blue travel sign.
* At 05:29 to 05:49 the camera passes the stair, red structure, exposed gallery rails, Butik Sana, Formula and Hari. The 2025 street notes in `../Reference/Alije Izetbegovica/survey-1.md` record Bingo and plus further north. Tenant names refer to these dates. No photo pixels enter the game.
* [OSM way 944704830](https://www.openstreetmap.org/way/944704830) supplies nine edges from the local world data. The Alije and Oslobođenja wings measure 31.63 and 33.90 m in the game. The 3.6 m gallery height, 25 risers, window spacing, roof service equipment, glazing, furniture, corner tree pit, stock and park elevations are estimates. The back offices use shallow interiors. Only the outside stair and gallery are walkable upstairs. The old indirect light field has not been rebaked.

## Present state, 23 December 2026

* **Monte** is built in code: `monte-plan.js` (street line, stair, floors, walk heights), `monte-build.js` (masonry, bow, loggia, gallery, stair, junction, tones), `monte-signs.js` (boards). The former GLB `Assets/Kit/monte_studio.glb` is no longer drawn. The upper gallery no longer hangs 3.42 m over the pavement and the stair leads onto the terrace, as in the 2025 walk. Boards that cannot be read in the film are left neutral. The survey found no ASA Banka there, so `legacyCouncilDetail` in `council.js` retires that text.
* **Gradska uprava**: `council.js` (mass, curtain wall, portal), `council-front.js` (ground floor windows, grilles, boards, door foils), `council-paving.js` (pavement .20 at the wall to .28 near the kerb, red band, kerb, single yellow-headed blocks). `levelCouncil` lowers the general walk sheet there and `retireKerb` takes the baked black and yellow kerb out of the town model. The old 7.6 m ramp is gone, a short one lies between the two flights.
* **Fountain square**: `civic-garden.js` and `fountain-paths.js`. Ring path, four diagonal paths, lawns on the four sides, planted ring at the basin. The gates and `gardenYaw` are unchanged. The old corner beds are noted in `civic-garden.js`. Basin radius is still 4.3 m, the satellite suggests about 2.7 m.
* **Lane** (`lane-paving.js`): plain grey stones, no bands. **Passage and island** (`monte-island.js`): fitted on the drone view `Reference/Architecture/cen6.jpg` to about 1 m, oval lawn with a clipped bush and two lamps at 60.9, -360.7, moved 2.5 m from the measured 58.6, -359.6 so the parked cars keep their bays. The pale strip of `sidewalks.json` there is not drawn.
* **Parking** (`monte-parking.js`): neutral asphalt with tyre lanes and oil spots.
* Stones use the tones `GREY` and `RED` of `fountain-paths.js`, darker than the shared ones of `brick-paving.js`, which are almost white at noon.

## Ground around Monte, 24 December 2026

* **The broken patch**: the general pedestrian sheet (`Assets/Street/walk.json`, .275 to .28 m above the terrain) lay through the pavers of Monte (.196 to .30 m). It covered them near the kerb and cut through them further in, x 19 to 68, z -266 to -248. Measured in the running game with a raster of all surfaces. `sinkSheet` (`monte-walk.js`) now lowers the sheet 5 cm under the pavers, and `paving` meets the kerb at .281 m.
* **One pavement**: `centreWalk` (`monte-walk.js`) draws the footways of Oslobođenja and all four corners with red and grey interlocking pavers and a low kerb of light concrete. Source: Walk01, 28 September 2024, seconds 300 to 345, 372 to 395 and 518. White slabs and a dark granite strip lay there before. The tone is estimated by eye, the camera of the film changes its exposure.
* Along Alije Izetbegovića the zone ends 11 m north (62 m on the side of Monte) and 17 m south of the axis of Oslobođenja (estimated). Beyond it `alije-ground.js` draws the pavement.
* The links between Monte, Gradska uprava and the gate (`civic-walk.js`) use the same pavers instead of white slabs (second 500 of the film).
* `node test-monte-ground.mjs` fails when a sheet reaches through the pavers again.

## Yard behind HT Eronet and the pharmacy, 24 December 2026

* `monte-yard.js`: a paved walk along the back shops of block 238956302 from Maršala Tita to Ulica Alije Izetbegovića, a seat place, a hedge and three lindens. House outlines come from the map. The layout is an estimate, no photograph of the yard was found. "Hateranet" in the brief is read as HT Eronet, the sign beside the pharmacy. The driving school was not found in the film, the notes or a web search, so no sign was invented.
* `node test-monte-yard.mjs` keeps the walk and the trees out of the houses.

## Local checks

* `?camera=first&site=Monte&time=15:15` faces the junction from the estimated 05:14 walk position. `?camera=first&site=Monte%20%C2%B7%20galerija` faces the stair. `?camera=first&site=Monte%20%C2%B7%20fontana` faces the back. The model viewer uses `/lib?model=monte`.
* `node test-monte-people.mjs` checks both directions up and down the stair, floor, underside clearance, guests and the fitted paving against game terrain. Its model uses 25 meshes with 68,320 triangles. It does not measure GPU frame time.
* `node test-district.mjs` covers the Sebilj and mosque. `npm run test:city` covers the wider build. The existing church and civic Node harnesses still log missing browser or kit stubs.
