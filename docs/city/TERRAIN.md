# Shape of the land

- `world.json` holds the 20 m height field from Copernicus GLO-30, a surface model: roofs and tree tops are in it, and it is smoothed over 60 m.
- `relief.py` compares it with GEDTM30 v1.1 (bare ground, 30 m, CC BY 4.0) and writes the difference to `../Assets/Street/relief.json`. `--fetch` reads only the tiles around the town.
- `relief.js` gives that difference to everything through `oskova()` of `mobility.js`: ground, roads, rivers, houses (each moves in one piece, `geo-seat.js`), far hills, light. `?relief=0` with `?engine=classic` shows the old land.
- No change in the centre (x -850 to 650, z -1350 to 500, fading over 300 m) and along the M-18 (fading 110 to 340 m): these levels were set by hand.
- Roads and rails get a calmer change than the slopes beside them. Banks of mapped streams come down to a falling line, at most 3 m.
- Ten pieces of open drains from the map (2.0 km) are added. They end 7 m before every road and 3 m before every house. The covered Stari Vod stays out.
- The mapped river areas are wider than the water in the game (Oskova about 24 m against 9 m), because they include the bed and banks. The width of the water follows the drone film and was kept.

Limits: a 30 m model does not show kerbs, walls, ditches or terraces. The model is an estimate, not a survey, so this is not a 1:1 claim. After a change of relief.py the town must be cooked again.
