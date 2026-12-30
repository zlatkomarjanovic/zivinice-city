# M-18 through Živinice

The browser uses five connected road ways from the project OpenStreetMap extract. Follow them northwest from the railway crossing to the city bridges.

- [South approach](https://www.openstreetmap.org/way/452677429)
- [Oslobođenja overpass](https://www.openstreetmap.org/way/30755439)
- [Between the bridges](https://www.openstreetmap.org/way/30755438)
- [Western overpass](https://www.openstreetmap.org/way/30755437)
- [Northwest approach](https://www.openstreetmap.org/way/30755436)

The plan follows the imported OSM geometry. Heights are estimates informed by the resident's description of the road and industrial district. They have not been surveyed. The local grade covers 2.39 km, with approximately 0.5 to 1.2 m of added rise along most elevated stretches, shallow shoulders and higher bridge approaches. Underpass roads stay clear of the elevated carriageway. A separate industrial adjustment runs before road grading. Future survey data can replace the station heights in gradeM18. The station origin is the southeast end of the eastern road span.

The bridge module adjusts the existing road, markings and path vertex arrays once during startup. Call bridges(city) before constructing sidewalks, grass or traffic. Use span.land as the terrain function for vegetation, lights and sidewalks. Keep the original ground function for traffic and the camera. Their bridge height and wheel samplers include the adjusted grade. Terrain and asphalt use different material finishes in daylight.js.

Run node test-bridges.mjs from Source. It traces the main road along D.roads entries 0, 320, 67, 66, 65, 64, 229 and 230 in both directions at offsets of 0 and ±1.8 m. It checks upper and lower routes, traffic, four ray clearances and rail pair alignments.

The local test across the entire route recorded no blocked samples and at most 0.0343 m change in lift per 0.25 m of travel. Four lower-road ray casts retained 5.09 m or 5.60 m clearance measured from 0.20 m above terrain. These numbers describe the simulation only.

## Industrial terrain

The browser copy adjusts the two mapped Konjuh polygons and the M-18 areas 944714990 and 606171443. The smooth falloff is constrained near the centre, rivers and main road. The grid correction peaks at 0.728 m below the smoothed terrain. It moves 235 foundations in the transition area, including 90 within the industrial inventory. Windows, cladding and door anchors follow the corresponding foundation. The underlying map, Blender export and native package remain unchanged. The values are estimates based on the relative relief described by a local resident.

The original outline of [way 238964241](https://www.openstreetmap.org/way/238964241) is 3.495 m from the highway centreline in this extract. The earlier industrial.py correction moved the forward corners away from the road. WebGL 0.10.0 separately replaces this generic shell with the Hifa shop and open canopy, removes the inferred longitudinal footway, and aligns the forecourt with M-18. See [fuel.md](fuel.md) and [bridges.md](bridges.md).
