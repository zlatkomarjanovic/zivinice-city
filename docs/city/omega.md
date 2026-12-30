# Omega

## Omega Home

Apartment building of the developer Omega at the roundabout Cvijet Srebrenice, II krajiške 23,
opposite Prva osnovna škola. Not the building with the Sinsay sign on the boulevard.
Files: `omega-home-data.js` (frame, outlines, solids, prepare step), `omega-home.js` (building),
`omega-home-site.js` (plot, ramp, bays), `test-omega-home.mjs`.

### Sources

| Source | Date | Used for |
| --- | --- | --- |
| Developer's plans: basement, ground floor, typical floors 1 to 5 ("IZMJENE 2"), sixth floor, omeganekretnine.ba | uploaded November 2022 | every outline, all openings, balconies, ramp, 0.00 = 214.35 m |
| FB01, FB02, two drone pictures | May 2025 according to `Reference/Omega/OPUS.md`, the files carry no date. Finished outside, ground still a building site | heights, colours, yellow bands, penthouse, roof with vents |
| FB05, street picture from the south-west | after FB01 and FB02 by the state of the work | south-west recess, ramp wall, west windows |
| Reel 1693121704694844 | undated, later than FB01 by the state of the work | black ventilation band in the south-east |
| Fasada-noc.jpg | February 2025 (upload folder) | north side: yellow band, single grilles, white core |
| FB15, FB17, FB18 | undated, during the pergola work | timber pergolas, ceiling lamps, sixth floor terraces |
| Drone orbit of the shell, 16 frames | 2024 | cameras, position in the town, west and north shape |

The developer's rendering was only used for materials of the outside area. No picture is
used as a texture and nothing from these sources is stored in the game.

### Measured

Frame: origin x -459.849, z -666.218, turned 11.2 degrees, s along the building, t to the south.
The plans fit the solved drone cameras within about 0.3 m, the worst point 0.7 m. The model laid
over FB01 and FB02 covers the building edge on edge. FB05 was solved on 14 corners: twelve of
them fit within 15 of 1440 pixels, eight within 5. The other two showed that the block over the passage
reaches lower than the rest, see below.

- Floors 1 to 5: 59.7 m long and 32.4 m deep over the balcony towers. Ground floor 57.9 m long.
- Floors at 4.5, 7.4, 10.3, 13.2, 16.1 and 19.0 m above the ground floor. Parapets 20.0, roof
  edge 23.2, stair towers 25.4 (0.3 m).
- The block over the passage in the south-west ends at 3.45 m, solved from eleven points of FB05 between
  3.38 and 3.53. The other parts end at 3.95. The white wall is flush with the corner pier, which is
  1.9 m wide. Plinths end at 0.39 m.
- Balcony fronts are 0.48 m high with a thin black channel on top, glass up to 1.1 m over the floor.
- The recesses have one grey. The near black strip in FB05 and in the reel runs parallel to pier and lintel:
  it is their shadow. The pictures under a cloudy sky show one even tone.
- Yellow bands: 4.0 to 5.05, 9.8 to 10.75, 12.65 to 13.65, 18.45 to 19.45 m. The tall leg
  changes the end on the third floor and leaves the balcony open to the side there. South-west starts at the left, south-east at the right.
- 49 vents on the roof read from the straightened drone pictures, 0.4 m. Their size and height vary
  as in FB02, the value of each single one is an estimate.
- The slanted side wall in FB05 is not slanted in reality. The plans are square and the wide lens
  alone gives exactly that line when the model is seen from the solved camera.

### Estimated

- 0.00 of the building at 6.55 m of the game. The town ground is 6.2 to 6.5 m in the west and
  5.5 m in the east, so the plinth shows 0.2 m in the west and 0.6 m in the east.
- Ramp: 14 percent from the pavement of II krajiške down to -3.43 m. Bottom, door and walls are
  from the basement plan, the upper end is not drawn there.
- Paving, drive, eight bays, lawns and young trees. All photographs show the plot before
  this work. The drive follows the way the cars use in FB01 and FB02.
- Edges beside the way down to the garage: low kerb walls from the paving to the old ground.
- North-west and west pergola by the pattern of the other corners.
- Curtains, outdoor units behind the screens of the plans, which homes are lit at night.

### Unknown

- The finished west recess of the north-west wing. It was behind a scaffold in every picture,
  it is dark here like the other recesses.
- Name signs of shops on the ground floor. No picture shows one, so there is none.
- Whether the north grilles got a black band like the south ones after February 2025.

### In the game

The old hall of the map (238965760) is retired and cleared. The walls push back, the passage under
the south-west corner and the ramp down to the garage door can be walked, the garage door is shut.
Far group about 36000 triangles, near group (sills, lamps, screens, slats of the grilles)
about 17000, shown within 130 m. Panes named "Omega Home" get flats behind them in the cooked town,
panes named "izlog" get shops. The classic town lights about a third of the
homes after dark, half of those with the cloth partly open, and both stairs as in Fasada-noc.jpg.
The cooked tiles still hold the old hall until the next cook.

# TC Omega (formerly Robna kuća Živinice), Bulevar

Files: omega-mall-data.js (frame, outline, ground cover, bays, trees), omega-mall.js (building), omega-mall-site.js (surroundings), test-omega-mall.mjs. Wired in app.js next to Omega Home. The former generic five storey house with OMEGA and Mercator signs in landmark-gallery.js is gone.

## Which outline is the mall

Map outline 198669889, centre 108,-500. Reasons: the film (Walk 696 to 706 s) looks at its south wall from the parking, with the flat block 238965718 behind the camera and the glazed stair tower on the west side exactly where the outline has its south-west block. The evening photograph has the minaret in the south-west, the front photograph the balconies of the flat block behind the west side. Five cameras solved together on this outline fit within a few pixels. Only the old facade and its side (144,-517) were wrong. The two houses that stood in the middle of the boulevard, -114011 (89.5,-435) and -135392 (84.3,-451), are guessed footprints from a building file, not from the map, and have nothing to do with the mall. Team boulevard decides about them.

## Sources, newest first

- night.png, evening photograph with the Sinsay sign, undated: front with terrace, sign panel, light and dark sheet, canopy, flood lamps on the roof edge.
- Film 01-Bulevar Walk, 28 September 2024, 696 to 706 s (south wall, stair tower, parking, planters) and 757 to 761 s (west wall, café, paving).
- Drone 180 to 184: roof, south-west block.
- front.jpg, older state with ROBNA KUĆA ŽIVINICE and the three row window: heights, lean of the front, round tower, lawn, bushes, conifers, globe lamps. The letters on the roof and the window are not built, the newer photograph no longer has them.
- Chat 13 to 20 and AI pictures: materials only.

## Measured (joint solution of five cameras, metres, frame s east, t south from the south-west corner)

- Roof edge 14.2 above the ground, foot of the cladding 3.4, front leans back 2.3 over that height.
- Hall from s 7.5 to 35.4, front foot at t -40.8. South-west block to t -14.4. Round tower s 2 to 4.95, tip at t -20.8. Glazed tower 2.4 wide, 14.5 high. The map gives 9.65 and -39.5 for the hall corner, the photographs win.
- Yellow west wall from t -22.3 to -14.4, folds in the south at 1.47 + 2.63 n and 1.18 beside them, seam to the brown sheet at s 12.1.
- Front: panel s 18.55 to 26.4, letters s 20 to 25.1 with the base at 6.1, terrace s 12.9 to 31.7 from 9.65 to 13.35, sheet strips read one by one, canopy s 18.9 to 28.6.
- Globe lamps 3.2 high, air conditioners, window and door in the yellow west wall, seven yellow planters, white bay lines at the west end.

## Estimated

- East side with the lower volume (only its silhouette is in front.jpg), delivery gate and doors there, door sizes of the south wall behind the parked cars.
- Length of the glazed tower (4.3), its stairs, everything inside the shops and behind the terrace glass.
- Bays along the south wall east of s 16, path from the round place to the entrance, exact trees and bushes on the north lawn, raised box on the roof (15.9), flag texts left out.
- The two cream parasols of the café on one mast come from the dated film of 2024. Their size (5.4 by 5.3) is estimated and their lettering, not readable in the film, is left out. The evening photograph seems to have a dark cover there.
- The old lawn conifers of front.jpg are not built close to the front: the evening photograph no longer shows them.
- The baked town had an awning of the old shell in the ground material "sand" and paths under the new paving. `tidy` in omega-mall-site.js takes them out.

## Unknown

- Date of night.png, look of the east side, inside of the café and the upper shops.

## Border with the boulevard

Omega mall owns x 84 to 150 and z -548 to -458. Paving and asphalt end there, the boulevard continues from x 84 westward and from z -458 southward.

## Dropped kerbs, 25 December 2026

The pavement of the town ran across the garage ramp, the south drive and the way to Školska. `mouths` in omega-home-data.js takes it out there (`openMouths()` in sidewalks.js) and the asphalt of the plot goes down to the edge of the carriageway. Width and slope are estimated, no photograph shows the finished kerb.

## Ground floor to walk into, 26 December 2026

`room-sites.js` (site `tc-omega`) opens the way through the glass porch and sets up a clothes shop of 21.6 x 9.6 m behind it (`room-enter.js`, kind `clothes`). The layout, goods and prices are invented: no picture shows the inside. Hours 9 to 21.
