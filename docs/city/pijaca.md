# Gradska pijaca Živinice

## Site and evidence

The review point (121.32, 94.17) sits inside [OpenStreetMap way 944846883](https://www.openstreetmap.org/way/944846883), the Gradska pijaca polygon in the project extract. The centre is (116.905, 90.55) in the local east and south metre grid. The [Alije Izetbegovića directory location](https://ba.near-place.com/gradska-pijaca-alije-izetbegovica-zivinice-grad) also falls inside this polygon. The old map shortcut landed on Alije Izetbegovića, around 80 m north. The new stop looks into the main aisle from its western end.

The [City of Živinice urban project, pages 2 to 4](https://gradzivinice.ba/wp-content/uploads/2019/07/1T.pdf#page=2) identifies the site between businesses backing onto Alije Izetbegovića and Pašage Gogića, with access from Prva ulica. The city's survey found about 3,640 m² in use. The supplied map boundary encloses roughly 2,930 m². This model stays within the smaller mapped perimeter and leaves delivery lanes clear. The 2019 project proposed a roughly 32 by 40 m selling area, one by two metre counters, modular kiosks, separate product groups and covered space in a later phase. Its proposed counts and elevations are planning evidence only. [RTV Živinice's market report](https://rtvzivinice.tv/gradska-pijaca-u-zivinicama-pocela-sa-radom-radnici-i-kupci-ne-kriju-zadovoljstvo/) documents local sales of vegetables, fruit, clothing, dairy, meat, shoes and toys.

The current roof layout, colours and equipment were not confirmed from a measured elevation or contemporary interior image. The design interprets four open-sided rows of painted steel trusses and corrugated roofing divided by a cross aisle. It has forty vendor bays with paired counters, sample produce, scales, jars, hanging clothes and four shuttered kiosks. All lettering and goods are generated locally. No external imagery or named traders are included. The yellow arcade on the street remains part of walk-start.js.

## Integration and checks

Call preparePijaca(D,housingData,corridorData) before building the static collision index. Four machine-detected sheds in the sales area retain their IDs as perimeter kiosks. The render pass hides the corresponding shell triangles and preserves the street surfaces. Call pijaca(city) before assembling static colliders. Include its paved and height tests in foot and vegetation handling. Its tick function hides near detail separately from the roof structure.

For the walking routes, use the local frame rotated by atan2(-23.99,48.44) about the centre above. Along the rows, u runs from -21 to 21 at v = -10, 0, 10. Across them, v runs from -20 to 20 at u = -21, 0, 21. The stalls array supplies vendor centres in world metres. NPC behaviour is integrated separately.

Run `node test-pijaca.mjs` in Source with the local Street export. It tests vendor locations, all six aisles at 10 cm spacing, destination clearance, finite geometry, distance culling, block index stability and preservation of road and path vertices. A mock canvas allows this to run in Node. It does not test WebGL shading or browser performance.
