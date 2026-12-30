# I ulica to Paše Gogića

The game uses new geometry, procedural materials and locally drawn signage. The project reference is the Merak Video Živinice walk in `Reference/Walk01/walk.webm`. The preview supplied the initial route, followed by inspection of selected frames in the silent 4K source. Neither frames nor audio are included in the game.

| Time in the reference | Visible feature and reconstruction |
| --- | --- |
| 30:00 to 32:23 | Moving southeast on I ulica, past the previously modeled Konjuh entrance. The tree line and open iron mesh lead to the next intersection. The fence is cutout geometry with tension wire, uprights and vegetation. |
| 32:46 to 32:50 | APOTEKA BIOPHARM direction board. The blue-grey paneled building opposite has a stepped parapet and a pitched roof. The board alone does not identify the occupier of that building. |
| 33:00 to 36:24 | Repeated chain link and utility poles. The temporary fairground visible inside the site around 35:15 was excluded. |
| 36:25 to 37:12 | IN VIVO canopy, rooftop display, CAFFE BAR, pink pump columns and the distant AUTOPRAONICA wall. This extends the existing pump site. The screen uses original static lettering. |
| 38:28 to 39:10 | Crossing I ulica toward the salmon-colored Izbor trgovine corner. Three balcony tiers, paired arches, projecting turquoise glazing, dormers, yellow half-ball bollards and the streetlight are visible. |
| 39:10 to 39:36 | Turquoise and brick-red storefronts, Formula, DAFIS, a glazed upper storey across the street and the red stairwell projection. |
| 39:37 to 40:00 | U.R. Zdravljak Rafaelo, green shingle roof, covered seating, planters, display racks and the retail glazing across Paše Gogića. |
| 40:00 to 40:40 | ADEN and cm set behind perpendicular parking, Zlatara Nidal Gold, Boutique Pink, the barber, a fenced green plot with pale markers and the final junction. No personal inscriptions or contact details are reproduced. |

## Geometry and limits

The alignment uses [OpenStreetMap](https://www.openstreetmap.org/copyright) geometry in the project export. The street frame starts at the I ulica junction and ends at Alije Izetbegovića. Replacement volumes use [the shopping row](https://www.openstreetmap.org/way/238982415), [the corner](https://www.openstreetmap.org/way/238982417), [the glass-fronted building](https://www.openstreetmap.org/way/944846941), [the last shop](https://www.openstreetmap.org/way/238961858), [the retail center](https://www.openstreetmap.org/way/238961863) and [the blue-grey corner](https://www.openstreetmap.org/way/944714996).

These are exterior interpretations. Upper-storey heights, concealed roof faces, exact setback, parking geometry, furniture count, spacing, individual shop boundaries and the estimated camera path are inferred from perspective. A passing view does not establish a measured survey or the current list of tenants. The original directory indices are preserved.

## Validation

Run `node test-walk-end.mjs` from Source. This checks the real game export for finite geometry, five approximate lines of sight, preserved building indices, road and sidewalk classification and distance culling. It does not measure GPU frame rate or visual agreement with the footage.
