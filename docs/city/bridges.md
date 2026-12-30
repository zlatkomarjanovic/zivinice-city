# Živinice crossings, browser build

The browser uses the December 16, 2026 [Geofabrik extract](https://download.geofabrik.de/europe/bosnia-herzegovina/index.html) of [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL 1.0. The model reads 25 bridge-tagged ways and their connected approaches from the local world data. A linking railway embankment runs continuously between the two nearby southern bridges. No panorama pixels or street-level Google data were copied.

## Key crossings

| Upper way | Lower way | Approximate local intersection X, Z in metres |
| --- | --- | --- |
| [M-18, east](https://www.openstreetmap.org/way/30755439) | [Residential continuation east of Oslobođenja](https://www.openstreetmap.org/way/30732653) | 327, -351 |
| [M-18, north](https://www.openstreetmap.org/way/30755437) | [Local road near sports hall](https://www.openstreetmap.org/way/30754877) | -145, -830 |
| [Rail bridge](https://www.openstreetmap.org/way/31061390) | [M-18](https://www.openstreetmap.org/way/452677429) | 605, 1111 |
| [Rail bridge](https://www.openstreetmap.org/way/31061389) | [Armije BiH](https://www.openstreetmap.org/way/30355534) | 493, 1006 |
| [R-455a west of centre](https://www.openstreetmap.org/way/30755440) | [Oskova river](https://www.openstreetmap.org/way/30355510) | -656, -644 |

Other railway spans over local roads include [31736767](https://www.openstreetmap.org/way/31736767), [761356824](https://www.openstreetmap.org/way/761356824) and [761549267](https://www.openstreetmap.org/way/761549267). Projected intersections were checked against the local extract. A future bypass and roadways under construction are excluded.

## Model and limitations

The full in-map M-18 length uses a smooth profile over the terrain, including both urban crossings and the northern river crossing. The lower streets run in a separate cut, leaving the Limex forecourt and driveway at road level. Compare [Bosanska](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.4554682,18.6481727&heading=302), [Limex](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.4556082,18.6478596&heading=340) and [Oslobođenja](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.451143,18.6540887&heading=326). [Shoulder notes](shoulder.md) cover pedestrian routes. The 7.30 km profile, approach slopes, heights, beam sizes, parapet styles and clearances are model estimates. The openings may still be taller than the real ones.

The travel layer is selected by continuity from the previous simulation step. The player can stay on a lower local road under the bridge or approach its upper deck by ramp. The two short M-18 spans are joined to the adjacent traffic routes so vehicles do not turn around on the joints. NPCs choose their level by heading. A direct teleport in the middle of an overlap may choose the upper layer.

## Footbridge and Oslobođenja underpass (23 December 2026)

* footbridge.js, way 938 beside the station, measured in Drone.mp4 1:16: two leaning blades with the walkway between them, tie slab, closed head 8.2 m above the deck, two pairs of stays, baluster rail. The far pier (FAR_PIER) is not in the film and is estimated. In the film the ground below lies about 3 m lower than in the terrain of the model.
* underpass.js, Drone.mp4 8:23 to 8:27: concrete wing walls NW, NE and SW, kerbs of .12 m, footways of 1.5 m, paving to the abutments, garden wall with pickets. The south-east side keeps its mown slope. Wall heights, footway width and the place of the gate are estimates. Edge of the deck LEDGE 1.3 m, before .49 m. Clearances are unchanged: 5.11, 5.19, 5.53 and 6.60 m.
* The Bosanska underpass is unchanged, there is no close reference for it.
* rivers.js: gravel bars inside the bends of the Oskova, steep dark bank outside, greener water.

## Reproduction

From Source run `node test-bridges.mjs` with the matching world.json and mesh.bin in the sibling Assets folder. The test checks both directions along two M-18 decks, a continuous pair of railway decks and four lower streets. It samples the centreline and two lateral offsets every 25 cm. It also casts vertical rays into the bridge geometry at the four main crossings and checks the original road-height lookup under elevated road bridges. It checks the Limex drive against the upper road once per metre. The script uses the local way ordering of the December 2026 asset build. Review these fixtures if the map extract changes.
