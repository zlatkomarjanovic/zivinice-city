# BKC Živinice, Gradska sportska dvorana and the open-air stage

The two permanent building shells retain the survey polygons from [OpenStreetMap way 198669879](https://www.openstreetmap.org/way/198669879) and [way 238953628](https://www.openstreetmap.org/way/238953628). Their existing indices in the city directory stay unchanged. The municipal hall is a separate location from AP Arena. A single local metric frame follows the front of BKC. The older doorway surfaces from the exported mesh are removed at load time.

## What could be checked

* [City photographs of the build](https://gradzivinice.ba/radovi-na-izgradnji-ljetne-scene-u-gradu-zivinice-privode-se-kraju/) and the [reverse view of the seating](https://gradzivinice.ba/wp-content/uploads/gallery/24072020dva-1/2.jpg) show the splayed stage, narrow rear door, metal roof, curved stepped concrete banks, narrow stair aisles and high rectangular frame. The [RTV Živinice opening gallery](https://rtvzivinice.tv/otvorena-ljetna-omladinska-scena-u-zivinicama/) shows a white proscenium, dark drape, three blue light strips and timber deck. Looking toward the stage puts BKC on the left and the sports hall on the right. That fixes the approximate direction. The center follows the former [playing field](https://www.openstreetmap.org/way/238961500).
* The [city roof reconstruction](https://gradzivinice.ba/zavrseni-radovi-na-rekonstrukciji-krova-bosanskog-kulturnog-centra-u-zivinicama/nggallery/slideshow) and [BKC insulation work](https://zivinice.ba/arhiva/ju-bkcu-toku-zavrsni-radovi-na-utopljavanju-zgrade-90355.html) inform the upper theatre and narrow glazed slit on the pale side elevation. The entry signage, windows and cultural posters are interpretive. The posters do not announce current events.
* The [view across the stage](https://rtvzivinice.tv/wp-content/uploads/2020/09/DF50ED38-9CE6-433C-B204-ED239AE615F6-300x225.jpeg) shows the sports hall entrance in warm orange. The project review of September 2024 street imagery also informed the red-orange eaves, sienna lower panels, bronze window bands, pale curtains, door frames and the nearby wing motif. The building has an external model only.
* [RTV Živinice](https://rtvzivinice.tv/dodijeljeno-priznanje-dzenan-brcaninovic/) identifies Dženan Brčaninović. A [local remembrance and portraits](https://senzacija.ba/2025/06/02/dobri-nas-dzeno-prijatelji-se-oprastaju-od-dzenana-brcaninovica/) confirm the nickname Dženo. [KUD Živinice](https://www.facebook.com/kudzivinice/posts/1166761742160821/) shows the painted portrait, fez, embroidered vest, grey background and handwritten dedication. The rear wall uses a perspective-corrected texture crop of [the KUD photograph](https://www.facebook.com/photo/?fbid=1166760542160941). The post credits Ela Klopić, Šejla Ramić, Umihana Jerlagić and Šaban Šerifović. Wall dimensions are estimated.
* [RTV Živinice](https://rtvzivinice.tv/konjuhov-gater-izmjesten-na-lokaciju-pored-bkc-zivinice/) documents the transfer of the old saw to BKC. The machine and support are modelled from the article image. The user's Drone.mp4 at 07:12 and 07:20 places the saw beside the open-air stage. Its offsets are estimates.
* The same aerial views show two staggered rows of cars behind the hall. The rear row follows the slope of the two lanes in the city export. The walk from 16:58 to 17:07 shows parking at the BKC / ADEN frontage. Bay counts, the new short-stay spaces, crossings, bins and thresholds are design estimates. The entrance views are centered on the modeled door groups.

## Integration and checks

Run `prepareCulture(D)` before constructing the collision grid. Construct `culture(city)` after the baked mesh loads, then use its `height`, `paved`, `tick` and `places` in the shared walking, vegetation and tour systems. The original BKC and hall tour entries remain in `schools.js`. The signs and wings use a local atlas. The separate mural texture preserves the original face and lettering.

Run `node test-culture.mjs` and `node test-schools.mjs` from Source. The culture test checks instance and mesh data, preserved building indices, repeated preparation, six camera rays, walking heights and distance culling against the local city export. It does not evaluate visual fidelity or frame rate.

## Civic approach revision

The hall now has a continuous red fascia across the front and both returns. The two BKC entrance types follow [the municipal accessibility report, page 23](https://gradzivinice.ba/wp-content/uploads/2025/06/2024-Izvje%C5%A1taj-o-LNOB-socijalnom-mapiranju-%C5%BDivinice-KONA%C4%8CNO-web.pdf#page=23). The level entrance faces the western parking area. The raised doorway and four risers face the hall. Their locations on the footprint are estimates. The ADEN canopy is on the projecting right part of the retail facade. The mural is textured directly onto the curved retaining wall, starting at its left edge as seen from behind. These projections and depths remain to be checked on site.

The reference set in Reference/CivicStudy/Survey52 includes 32 successive drone views around 06:50 to 07:21, 40 walk views around 16:15 to 18:12 and 16 walk views around 08:00 to 10:30. Neighbouring frames have correlated viewpoints. They do not provide independent camera calibration or a measured survey of hidden surfaces.

Run node civic-export.mjs and Blender 4.5 in background with civic-blender.py from Source. The grouped Blender study is written to Assets/Civic/BKC.blend. It incorporates original building triangles, theatre, stands, canopy hardware and door trim. The shared web meshes use the exported details and 8-bit shading modulation from a short-range BVH visibility pass on the narrowest axis of solid instances. This is ambient occlusion. It supplements the existing daylight probes and dynamic shadows. It now also stores vertex visibility on civic panels. The cast seating, side stairs and stage deck use the concrete_weathered scan, while the parallel standing seam roof uses the galvanized normal and roughness channels. The wide plaster and enamel walls use indexed grids with separate corner normals. Their shadow weights come from 36 deterministic hemisphere samples at each unique oriented corner, limited to 2.1 m. These values affect diffuse pigment, so they are a contact approximation, not a time-specific sun bake.

The [2025 overhead photograph](https://preporod.info/bs/article/65743/hafiz-ammar-ef-basic-odrzao-tribinu-u-zivinicama) shows a continuous grey stage surface, parallel roof ribs, a pale sloping parapet and benches on the access walk. The grey finish replaces the opening-night timber appearance. The exact substrate and metal alloy are unverified. The [municipal construction shot](https://gradzivinice.ba/wp-content/uploads/gallery/24072020dva-1/2.jpg) resolves stepped aisles and the curved rim. Drone footage at 06:58 and 07:12 informs the grass boundary, frames and adjacent parking. New paving over excavated ground follows the resident's description. The parking entrance pad and yellow bowls use the axis of OSM corners 5 and 6 and the city LNOB report, figure 5. All railing, planting, coping and bench dimensions are estimates. Run node test-park-terraces.mjs to verify the bake, materials, 77 seating and aisle heights and support under all six planters.

The full Blender study stays outside the web bundle. Regenerate after editing the source transforms. Gater has its own Blender source and two separate levels of detail.

## Rebuilt from the drone frames, December 2026

Drone.mp4, 414 to 444 s, and Survey52 are the reference for everything below. Camera poses for five frames were solved from the mapped footprints of the tower, the hall, the BKC and the ochre block.

| Module | Holds |
| --- | --- |
| `district-kit.js` | Builder for bevelled boxes, walls with recessed openings, mitred trims, tubes, windows with rooms, rainwater pipes. Ten shared finishes from the city's PBR library, metric UV, one mesh per finish and distance group. |
| `district-wear.js`, `district-letters.js` | One 2048 atlas of stains, cracks, paint, papers and graffiti, laid as decals. Extruded letters. |
| `civic-bkc.js` | BKC shell, two gravel roofs, bitumen strip, masts, cinema porch. |
| `civic-hall.js` | Sports hall. |
| `civic-foyer.js`, `civic-lobby.js` | Foyer glass and the furnished rooms behind it. Material `district-room` is unlit: its light is worked out per vertex once. |
| `civic-blocks.js`, `civic-flats.js` | Tower 942777932 and the front of 238952188. |
| `civic-stage.js` | Rear canopy, door hardware and the black tube on the stands. |
| `civic-pavilions.js` | Six low huts of way 185944. The generic five-storey block on that outline is removed. |
| `district-ground.js` | Kerbs, worn paint, bay numbers, manholes, gullies, stains, street lamps. |

Decisions and open measurements:

* Heights of the BKC. The drone solve gives about 6, 9 and 14 m for terrace, deck and upper roof, the street frames 8, 10.9 and 17.3 m. The real ground probably falls about 2 m towards II ulica, while the terrain of the model is flat there. The shell uses 4.45 m for the terrace, 9.6 m for the deck and 15.2 m for the upper roof.
* The hall is one continuous red with two cream bands. The south-east gable stays red by decision of the owner.
* Lobbies are set dressing. No photograph of either interior was used.
* The Gater podium is 7.2 m square at the lowest step, fitted against the surveyed fence at 419 s. Change `gater-blender.py` and `sawHeight` in `culture.js` together.
* The stage house, the portal frame and the service cabin are clean white in the frames. They use the render finish of the kit, because finish 0 of `culture.js` takes the streaked stone wear of the city.

Town light: the baked sky visibility of `daylight.js` still holds the BKC as one solid block, which turned its set-back upper walls black. `civic-sky.js` opens the sky there. It has to wrap `userData.mtCore` of a library material, because a later `pbr.extend` rebuilds `onBeforeCompile` from it. Remove the module once the town light is baked again.

Shading: `node civic-ao.mjs` casts sky visibility in plain JavaScript and writes `civic-bake.js`. It takes a few minutes and must be the last step after any change of geometry. Every batch is stored under a hash of its shape, so a stale entry is ignored instead of shading the wrong wall. `civic-surface.dat` keeps only the marks on the seats of the stage: `node civic-surface-cut.mjs <original> civic-surface.dat` removed the others, which were fitted to walls that no longer exist.
