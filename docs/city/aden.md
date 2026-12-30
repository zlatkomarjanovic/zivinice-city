# ADEN and the adjoining shopping row

## Two selectable exteriors

The default is a concept requested for the game. The [Klix interview and images](https://www.klix.ba/vijesti/bih/od-njemacke-do-zivinica-mladi-arhitekta-osmislio-savremenu-garazu-koja-bi-rijesila-problem-parkinga/260901137) present Šerif Brčaninović's Parkhaus study for 25. novembra by Omega and a possible adaptation for Meše Selimovića. Its siting here at ADEN is a game design decision. No evidence establishes approval or construction at ADEN.

The reference [exterior perspective](https://static.klix.ba/media/images/vijesti/260901137.1_xl.jpg?v=1788274180) informed the mustard end drum, repeated ivory fins with paired dark grilles, roof rail, charcoal lift tower with three light strips and taller glazed stairwell. The project report describes rooftop photovoltaics, EV charging and outdoor solar parking. The adaptation retains the two retail floors and adds four screened upper decks within the stepped ADEN footprint. A row of green charging bays, solar canopy, booth and hedge occupy the west end of the forecourt. The upper storeys, steps and chargers are exterior scenery. There is no drivable internal ramp or basement. The study's dimensions, exact facade rhythm, legal capacity and engineering have not been verified.

The owner confirmed on 19 December 2026, during the street-accurate rebuild of Ulica Alije Izetbegovića, that the concept stays the default.

Use `?aden=2024` or `city.adenConcept = false` before scene construction to show the frontage observed in the walk. Both versions keep the mounted ADEN letters, MELI shopping row and nine parked vehicles. No architect's rendering is bundled with the application.

## Evidence used

The local Merak Video Živinice walk in `Reference/Walk01/walk.webm` supplied the visible details. The game uses independently drawn lettering, materials and geometry. No image, video or audio from the walk is distributed in this module.

* Review 3 falls on [ADEN](https://www.openstreetmap.org/way/238961863). At 40:03, 40:05 and 40:07, the main elevation has smooth warm grey panels over a dusty pink lower wall. Corrugation is restricted to the cm bay. The footage shows individually mounted green letters, two tall banks of reflective glass, arched canopies, parking notices, a small mesnica doorway, steps and a single upper window. Flagpoles, a kerbed pavement and a row of perpendicular parking face Paše Gogića.
* Review 5 falls on [the adjacent retail building](https://www.openstreetmap.org/way/944846941). At 39:17, 39:23, 39:29, 39:35 and 39:40 the stairwell projects past the glazing. The model includes its raspberry returns, the blue upper storey, paler lower glazing, balcony planters, curtain shops, MELI displays and hair salon.

No separate ADEN redevelopment design attributed to Brčaninović could be verified. The [ADEN shop directory](https://aden.ba/nasi-marketi/) lists multiple branches. The 2024 option follows the recorded walk. Current facade, exact letterforms, roof equipment, heights, rear walls, parking dimensions and tenant occupancy still need independent confirmation.

## Checks

Run `node test-aden.mjs` from Source to compare both builds against the real map and review rays. Both builds passed the existing `node test-walk-end.mjs` checks with the real exported mesh. Separate checks cast rays from the stored review cameras to their original targets. The first new facade intersection differed from the old click by 1.30 m at the entrance and 0.14 m at MELI. These numbers describe changed game geometry only. They do not quantify accuracy against the physical site. All nine parked-car centers were on the asphalt. Nine sampled points per car were clear of building footprints and all spaces were at least 2.7 m apart center to center. The exported `adenCars` array is used by the existing parking simulation. The measured static scene cost in the walk-end module increased from 92 to 96 mesh batches when the concept was enabled. This count includes multiple streets and excludes render passes, actual camera culling and GPU timings.

## Shop names beside ADEN, 24 December 2026

`district-shops.js` adds the boards that the row was missing. The approved row in `walk-end.js` is unchanged. Names, colours and order are read from Walk01: iNovine (39:52), Boutique Couture (40:00), Mjenjačnica (40:01 to 40:03), Zlatar Begić and Satovi Begić (40:03). The place along the street is good to about 1.5 m, the letter shapes are not the makers' own. A sixth board between the exchange office and Zlatar Begić starts with ZLATARA, the rest cannot be read, so it is left out.

The film also shows steeper, mossy green shingle roofs than the model. This is not changed, because the row is approved line by line (`test-preserved.mjs`).

Media Sky d.o.o. is not in Ulica Paše Gogića. [Its own site](https://www.mediasky.ba/) and the [RIPE member list](https://ripe.net/membership/indices/data/ba.mediasky.html) give Druga ulica 59a. The map pin of the site falls on game x 234, z 192, 75 m from ADEN, at the front of the glass block at metre 728 to 750 of Ulica Alije Izetbegovića (`alije-4-data.js`). The survey of that street read a blue shop sign ending in SKY near there. An older document of the company gives II ulica 48.
