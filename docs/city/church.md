# Župa sv. Ivana Krstitelja and the school grounds

The WebGL scene replaces the closed church mesh at [way 198670558](https://www.openstreetmap.org/way/198670558). Its outline remains available to the map and directory. The separate chapel by Prva osnovna remains sv. Ante Padovanskoga.

## References and uncertainty

The sanctuary follows the [24 June 2026 dedication photographs by Marin Petrović, KTA](https://www.ktabkbih.net/hr/foto-galerija/112712), particularly views 4 to 8. Compare the blue Baptism window and triangular dove, the paired white candlesticks, pale stone altar and ambo, tabernacle at left, polished red risers and cream aisle. The [wide video view at 35:10](https://www.youtube.com/watch?v=whDpcl4IFvY&t=2110s) and [later view at 52:49](https://www.youtube.com/watch?v=whDpcl4IFvY&t=3169s) informed the congregation, side glass, palm and portable equipment. Seating density, proportions, shade, sacristy partitions, equipment positions and parts of the nave outside these angles remain estimates. Seasonal decorations were requested separately.

The [Katolički tjednik parish report](https://www.nedjelja.ba/hr/iz-zivota/reportaza/zivinice-prostrana-zupa-pod-zastitom-svetoga-ive/5863) describes the two chandeliers, the liturgical painting and the statues. The [exterior photograph](https://www.nedjelja.ba/upload/image/fotogalerija/4869/ziv.jpg) shows the folded green roof, separate belfry with exposed bells, glazed triangular frontage, white cross, broad staircase, pale rectory and timber shelter. The [altar photograph](https://www.nedjelja.ba/upload/image/fotogalerija/4869/ziv7.jpg) and [side view](https://www.nedjelja.ba/upload/image/fotogalerija/4869/ziv4.jpg) are older views. They informed the pew profiles and globe lights. The June 2026 sources take precedence for the chancel. No reference photography or video is embedded.

The [south entrance in Street View](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.45890,18.64154&heading=326) in September 2024 shows a broad drive on the right, narrower fork to the left, trees in the middle, low eastern fence and a blue-grey central gable on the rectory. The [overhead view](https://www.google.com/maps/@44.45930,18.64094,155m/data=!3m1!1e3) informs relative spacing. The 0.12.0 model adjusts the rectory centre to roughly 24.6 m right and 6.8 m forward in the church frame. The southern apron ends at the existing road at (26.922, 70.218). Gate, path widths, lawn connector, planting, rear elevations, heights and folded roof pitches remain estimates. Only the nave is enterable.

## December 2026: shapes from the drone film

Roof, belfry, cross, terraces, steps, rectory, shelter, paths, hedges and lot outline now follow measured frames of the drone film. The figures live in tables: `church-parts.js` (shell, with the values it replaced in `before`), `church-shell.js` (windows, steps, terraces, belfry), `parish-house.js` and `garden.js`. The four ridges climb 0.47 m from the pyramid to the gable tip, as the owner asked. The drive on the west side, several benches and the lettering plates are gone because the film shows none. The side stained glass, the lower rectory windows behind trees and the statue remain interpretations.

`church-light.js` holds one description of the window openings. Floor pattern, light shafts and dust all use it, so light falls only where a pane lets it in. `christmas.js` adds the crib, garlands, wreaths and outdoor bulbs to the two firs, built only when `city.christmas` is true.

## 24 December 2026: flicker, garage, drive, copper

Reference: Drone.mp4 4:48 to 5:26.

* The house beside the church flickered for three reasons, all removed. Bands, plinth and frames of the parish house lay 4 to 14 mm in front of the wall, which a depth buffer cannot separate beyond about 100 m (63 places). The garage (way 198926090) had two roofs of different pitch inside each other. The same double roof sat on 81 houses of the exported map, ten of them round the church (parish-roofs.js drops the inner one). The snow stops, dots of 5 cm, now show near only.
* The reveals of all windows of the parish house faced the wrong way, so each frame had an open slit with the garden behind it. test-church.mjs now looks at both buildings from 2100 directions.
* parish-garage.js: one storey, orange tiles to the south, dark ones to the north, lean-to at the west gable, three dark red double doors with white piers. Plan from the map, heights estimated against the doors (about 10 percent). Handles and wood pile are estimated.
* The roof of the parish house is laid in real courses of tiles (0.29 m, estimated from the film).
* The drive follows a curve instead of straight pieces, its asphalt ends in the grass without a kerb and it runs out level with the street.
* The roof of the church is copper with standing seams, not tiles. church-copper.js gives each pan its own green, buckles, staggered cross joints and run-off. Shape and seams are unchanged. The tones are read from the film, the size of the buckles is an estimate.

## Standalone model

Keep the local Bor.png, Jordan.png, Sveti.png, Slike.png, Vrt.png, Kora.png and Trava.png originals and ImageGen.txt in Assets/Church. The generated glass and the two small paintings are interpretations. The paintings share one atlas split by UV. The fir uses 18 sampled widths from Bor.png and 20 marked ornament centres. Its side and back branches are inferred. The stand, bulbs, star, wire and foliage have separate geometry.

With the local city asset folders present, run the following in Source.

```
npm ci
node prepare-parish.mjs
node prepare-standing.mjs
node prepare-glass.mjs
node pack.cjs
node export-church.mjs
blender -b --factory-startup --python-exit-code 1 -P build-church.py
blender -b ../Assets/Church/Sv-Ivan.blend --python-exit-code 1 -P render-nave.py -- 14 84 Bozic Detalj Klupe Lađa
```

Rebuild the two JSON caches explicitly after changing the PNGs or poses. Blender 4.5 imports the metre-scale GLB, preserves door pivots and packs the textures. Cycles uses procedural oak, glossy tiles and studio lighting. Deliverables/Sv-Ivan-Jelka.glb contains just one tree at the origin. The [fir viewer](http://127.0.0.1:8765/?library=1&model=fir) reuses the in-game geometry. The editable scene is in Assets/Church/Sv-Ivan.blend and the static interchange asset in Deliverables/Sv-Ivan.glb. Hide Božić and Vjernici separately for the undecorated nave. The separate Sv-Ivan-Vrt.glb contains the rectory and grounds at matching origin. The Blender scene imports both GLBs. Short grass and clover are a real-time detail layer in WebGL. The static export retains textured turf, shrubs, trees, paved approaches and fencing. The city beyond the property is excluded. The library opens on the isolated church at [localhost](http://127.0.0.1:8765/?library=1). Choose Župni dvor for the separate house.

[Inside the nave](http://127.0.0.1:8765/?site=la%C4%91a&dry=1) the browser adds simulated shafts and drifting particles, contact shading and analytic reflections of the window shapes. These runtime effects and automatic door behaviour are separate from the GLB. The [Christmas setting](http://127.0.0.1:8765/?site=la%C4%91a&dry=1&christmas=1) enables both firs and their collision. The ordinary WebGL and Blender views hide them. The full GLB includes both.

The 27 seated and three standing people share eight adult character meshes and texture atlases, one instanced set each, with their own coat and hair colour. No bench holds two of a kind. They breathe, look about, turn pages and stand for one minute in three. `prepare-standing.mjs` adds the standing pose to `congregation.json`. Their poses use MakeHuman CC0 character data from ara3d-data and CMU chair movement as the starting point, followed by custom spine and hand placement. See node_modules/ara3d-data/assets/LICENSE.txt and the notices in the browser build. Only posed geometry and textures ship. All motion runs in the vertex shader. No attendees were scanned or identified. The adjoining buildings beyond the property remain part of the city.

The school annex at [way 198669888](https://www.openstreetmap.org/way/198669888) replaces the tall generic block east of Gimnazija. Its low pale roof follows the [campus aerial photograph](https://zivinice.info/wp-content/uploads/2024/03/Screenshot_20240327_174809_Facebook.jpg). The exact purpose and elevations remain unverified. [Park 238692317](https://www.openstreetmap.org/way/238692317) anchors the park paths, benches and planted beds near Prva osnovna. The layout of this furniture is illustrative.

The chancel uses two original illustrated panels and sculptural approximations. The browser creates a 256 by 256 single-channel ambient occlusion map for the floor, pew contacts and wall junctions, and one shared 512 by 128 mipmapped timber texture. Both chandelier positions supply local illumination without introducing additional scene lights.

## Garden and visual comparison

Open the [front garden](http://127.0.0.1:8765/?site=%C5%BDupni%20vrt&dry=1) and [rear path](http://127.0.0.1:8765/?site=Iza%20crkve&dry=1). The annotated screenshot showed edge-on tree planes, polygonal shrubs and a featureless lawn. The new trees combine tapered roots and forks, four branch structures, bent and textured leaf sprays and separate bark. Box shrubs use their own leaflets. Close grass combines tapered blades and textured tufts with scattered clover. The lawn follows local terrain. Distances control the grass detail. The planting species, density, exact fence boundaries and rear treatment are inferred. Site-specific changes stop at the church property.

[Nocturne v0.1.1](https://patch.gg/play/blendi/nocturne) credits blendi, Codex and Three.js under Studio. Picture lists Nano Banana 3 via fal, Meshy 7.5, Blender, glTF Transform, Sharp, Poly Haven, ambientCG, Mixamo and CMU. Its Display menu describes automatic resolution adjustment. Those credits do not disclose its shaders. This project already used adaptive resolution and Three.js. The parish work uses its own generated artwork, Blender, local motion-derived poses and custom foliage. No Nocturne assets were imported.

## Validation

Run `node test-church.mjs`, `node test-parish-entry.mjs` and `node test-schools.mjs` from Source. These tests load the production meshes. They check stable indices, route clearance, door opening, stair elevations, sightlines, finite geometry and paving. They do not measure rendered similarity or frame rate.
