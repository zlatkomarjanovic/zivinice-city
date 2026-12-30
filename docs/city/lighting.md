# Street lighting in Živinice

The browser draws three-dimensional street fittings in metres. The central model has a rectangular dark plinth, brass-coloured trims, textured lettering, raised LED strips along an asymmetric fork, a blue patterned grille, a circular ornament, ribbed lamp housings and two diffusers. The short arm projects toward the pavement. The long arm is normally aimed toward the nearest road centreline. The rural and secondary-road model has a tapered green-grey column, service cover, base bolts, angled arm and a flat lamp head. Daytime diffuser inserts use a separate material. These are visible fittings. The closest three heads use dynamic spotlights. The night pass integrates depth-clipped scattering lobes in the fog pass and evaluates eight nearby heads on the ground with wet specular response. The nearest dominant light gets a short screen-space contact trace. There are no individual lamp shadow maps. Fork depth and lettering are estimated from the [manufacturer photograph](https://nurkicbenz.ba/wp-content/uploads/2025/02/viber_image_2025-02-24_08-52-48-581-1.jpg).

## Sources and limits

- [RTV Živinice, 24 July 2024](https://rtvzivinice.tv/zivinice-ulica-alije-izetbegovica-uskoro-u-novom-sjaju-modernom-rasvjetom-do-ustede-troskova-potrosnje/) identifies reconstruction on Alije Izetbegovića. The [Nurkić Benz gallery](https://nurkicbenz.ba/en/) features the [Živinice 2024 pole](https://nurkicbenz.ba/wp-content/uploads/2025/02/viber_image_2025-02-24_08-52-48-581-1.jpg). The grille, ornament, proportions and relief letters were modelled for the project. The emblem is simplified. No photographic pixels are bundled.
- The [Bljesak street photograph](https://bljesak.info/magazin/putujte-s-nama/zivinice-od-dzebara-do-priluka/309014) in Reference/Architecture/mos2.jpg shows a green angled mast by the kiosk, paving-edge bollards, yellow and charcoal kerbs, seats and spherical barriers. The browser retains an angled mast for that approach. The [Čaršija Živinice gallery](https://enovosti.ba/carsija-zivinice/) shows a separate type of promenade lighting.
- Fixture locations follow the road and building geometry in the project and selected additions along Alije Izetbegovića and Oslobođenja. The reconstruction also tries the new fixtures just east of the crossroads on Oslobođenja. This extension, the 8.46 m peak height, exact colors, pole counts, bollard spacing, and slatted bins are estimates. No installation inventory or night photometry was available.

## Weather and how it shares the controls

`weather.js` holds four states that the player chooses: Sunčano, Kiša, Magla, Zima. A state is a row of seven numbers (rain, flakes, fog, snow, wet, wind, cloud). A change moves these numbers, so there is no reload and no new shader. The air turns in about four seconds, wet ground needs about ten seconds to darken and longer to dry.

**Rule of the season.** Without a choice the calendar month decides: December to February Zima, March and April Kiša, May to September Sunčano, October and November Magla. This is a simple rule for the game and not climate data. A choice stays in the browser (`zivinice-weather`) until "automatic" is chosen. The address `?weather=suncano`, `kisa`, `magla`, `zima` or `auto` wins and is not stored. Photographs with `?photo=1` are Sunčano without it.

**One owner for each value:**

| Control | What it does | How long it holds |
| --- | --- | --- |
| Weather buttons | set all seven numbers and let go of both sliders | until another choice or automatic |
| Wet surfaces slider, puddle button, `?wet=1`, `?dry=1` | hold only `wet`. The puddle button switches between dry and the last level of the slider | until the next weather choice |
| Clouds slider | holds only `cloud`. 0 to .37 is a clear sun, above that the sun dims and near 1 the deck is closed | until the next weather choice |
| Sunset and night buttons, clock | the hour only, never the weather | independent |

The weather never changes the hour. A wet slider without rain gives a wet street under a dry sky, as after a shower. Both sliders show the value that the weather is heading for. Other modules read `city.weather.values`, or `scene.userData.weather` when they must not import anything: `uniform.value` is (rain, fog, snow, wet), `wind.value` is the wind.

**Where it shows.** Clouds are a layer from 1.05 to 1.8 km and a thin veil at 4 and 8 km (`atmosphere.js`). `sky-render.rs` gives each its own sunlight, so clouds still burn after the street lies in shade. Fog is `scene.fog` with half of the light gone at about 98 m in Magla; the sky takes the same colour towards the horizon. In Zima the sun of the same hour stands lower (55 percent off its height, about 24 degrees at noon). The hours of sunrise and sunset do not move. In rain the exposure of the day drops by 24 percent (`night.js`), so a rainy noon is darker than a dry grey one. This number is judged by eye. Every lit material runs one weather block in `daylight.js`: film of water, pools, rings of drops, snow. The kind of surface decides (`lieOf`): lanes are cleared and wet with grey slush along the kerb, walks are trodden, lawns lie deep, people take none.

**Trees in Zima.** `weather-trees.js` changes the shaders of `tree-cards.js` from outside. On leaf trees each spray of leaves becomes bare twigs that are worked out in the shader, the limbs below are the real geometry. Conifers (cypress, juniper, pine, spruce, thuja) keep their needles and carry snow. Far tree pictures turn grey brown and open up. Shadows follow. When a line of `tree-cards.js` that this file replaces changes, `test-weather.mjs` fails and the tree keeps its leaves until the text is adapted. Hedges and shrubs of other modules keep their leaves under snow.

**Evening sky.** At a low sun a warm band lies over the hills, widest below the sun, and the clouds take the light of their own height. The ground plan of the clouds is bent before the noise is read, so no round balls show.

**Previews.** `node pack.cjs --preview <team>` takes `daylight.js` and the sky from the copy in `.venv/stable`. Until the lead refreshes that copy, only `--live` shows snow, wet ground and the sky of the four states.

**Cost, measured 24 December 2026.** 1600 x 900, preview built with `--live`, GPU milliseconds per frame, first and second round. The card was shared with other copies of the game, so single values stray by several milliseconds and some (47.5, 44.4) are clearly disturbed.

| Place | Sunčano | Kiša | Magla | Zima |
| --- | --- | --- | --- | --- |
| Square 12:00 | 12.5 / 14.4 | 11.9 / 10.9 | 12.1 / 15.2 | 13.4 / 19.2 |
| Square 22:00 | 12.8 / 11.8 | 47.5 / 12.0 | 22.9 / 11.5 | 12.3 / 12.0 |
| Alije Izetbegovića 12:00 | 21.0 / 15.3 | 18.2 / 14.2 | 17.6 / 13.5 | 24.1 / 16.8 |
| Alije Izetbegovića 22:00 | 14.2 / 13.6 | 18.2 / 17.4 | 16.2 / 14.7 | 14.6 / 15.0 |
| Bingo garage 12:00 | 13.5 / 25.9 | 17.9 / 44.4 | 13.7 / 12.9 | 10.2 / 13.3 |
| Bingo garage 22:00 | 15.4 / 11.3 | 16.9 / 9.6 | 18.3 / 10.0 | 17.1 / 10.5 |

Median difference to Sunčano in the same place, hour and round: Kiša +0.9, Magla 0.0, Zima +0.7 ms. That is inside the scatter, so a small cost cannot be excluded and a figure for a quiet computer is still missing. After the town had loaded, changing the state built no new shader program. The longest single frame in the seconds of a change was between 78 and 475 ms on this loaded computer; its cause is not known.

These runs used a repair of `street-people.js` laid over the script in the browser. Without it the picture stopped in several runs with "Cannot read properties of null (reading 'geometry')", because a change of weather can change the clothes of a person between two loops of one frame.

**Dry places.** `weather-shelter.js` draws the height of the topmost surface from straight above, 168 m wide with 40 cm steps, into the spare channels of the terrain texture. What lies lower than that picture says is under a roof: halls, shops, the Bingo garage, underpasses, canopies. Trees, people and cars are not in the picture. It is drawn again after 22 m of way and every 25 seconds, and only while something falls or lies.

Sources: fall speed of drops from Gunn and Kinzer, Journal of Meteorology 6, 1949 (from memory, not looked up again). Amounts of cover, wetness, pool size, slush and the numbers of each state are estimates judged by eye. No weather photographs of Živinice were compared.

## Modern lamps on II. ulica, 24 December 2026

`lampRow` puts one row of the 2024 fork with the blue grille along II. ulica, from Alije Izetbegovića (-59, -472) to Bingo (-534, -888): 22 lamps, 30 m apart, on the right side when walking to Bingo, 652 m. The owner asked for them. Side and spacing are those of the plain masts in Walk01, 14:28 to 22:05 (28 September 2024), 19 of which are replaced. The film shows no modern lamps there yet, so their exact places are an estimate. They use the light of the field like every other mast. `node test-lamp-row.mjs` checks the row.

## Verification

`lighting.js` uses two distance levels for the poles, with a separate short range for bins and bollards. It replaces the random-yaw lamp instances in the browser. The fixtures use nine instanced batches with the concept texture, with one common geometry per type, distance level and material. The factory accepts `{T,scene,D,ground}` and returns a visibility update function of horizontal camera coordinates `(x,z)`. Tests with the project world data checked finite vertex positions and instance counts. Additional fixture centres were compared with road widths and building footprints. The fixtures are visual props and have no collision mesh.

The 2024 city fixture uses the left elevation in Assets/Lighting/Zivinice2024/Concept.png. The two-sided enamel details use UV strips and the metal rails follow curves in source pixels.
