# Train, track and level crossings

25 December 2026. Files: `train-model.js`, `station.js` (gates, trains), `rail.js`, `blender/train_*.py`, kit files `train_661`, `train_wagon_a`, `train_wagon_b`, `train_crossing_post`, `train_crossing_house`, `test-train.mjs`.

## What the sources show
Photographs were only looked at. Nothing of them is in the project: shapes, paint and lettering are drawn by the scripts.

| fact | source, seen 25 December 2026 |
|---|---|
| 661-267 in ŽFBH colours with a long train of red-brown four-axle open waggons in Živinice station, 11 April 2016; pale ballast, dark wooden sleepers, rusty rails | railpictures.net/photo/577862 |
| 661-323 with a lignite train at Bosanska Poljana: nose, lamps, badge, buffers, plough, dirt | railpictures.net/photo/731754 |
| ŽFBH 661 at Banovići, 7 October 2003, beside open waggons that look two-axled, loaded with coal | railpictures.net/photo/769694 |
| 661-268 near Tuzla, freshly painted: dark green, yellow bands meeting in a V, yellow and black plough | railpictures.net/photo/415717 |
| EMD G16, 18.471 m long, Co'Co', 108 to 112 t, 1,800 bhp | en.wikipedia.org/wiki/EMD_G16 |
| 661-309 and 661-316 in local footage | STATION.md |
| 661-316 with three coaches Tuzla, Živinice, Banovići on 9 April 2014: an enthusiasts' charter | chiark.greenend.org.uk/~mwaller/travels/2014/2014-04-09.html |

## Passenger train
Not built. The only passenger train through Živinice that was found is that charter of 2014. No proof of a regular one today.

## Estimated
- Locomotive: all measures except length and number of axles (bogie centres 10.7 m, axles 1.83 m apart, wheels 1.016 m, roof 4.12 m). Fans, pipes and cab interior are plausible, not copied from a drawing.
- Long waggon: 14.04 m over the buffers, the usual length of the Eas kind and the value of the parked waggons. Short waggon: 10 m, two axles, by eye.
- Waggon numbers and load tables are invented. The number 267 of the locomotive is real.
- The order of the train (locomotive, five long, two short waggons) and one train in about 1.8 km of line belong to the game, not to a timetable.
- Crossings: a general European form (St Andrew's cross, two red lamps, bell, half barrier, relay cabinet). What stands at each real crossing in Živinice is unknown.

## Heights
The origin of each model is the rail head. `railHead()` in `train-model.js` gives its height: .32 m over the terrain on ballast, .17 m over a bridge deck, .18 m in a road, where `railDip()` lets the track sink over 18 m. `rail.js` reads the same dip through `D.railDip`. Change them together.

## Building
```
.venv/Scripts/python blender/train_paint.py
blender -b --factory-startup --python-exit-code 1 -P blender/train_661.py
blender -b --factory-startup --python-exit-code 1 -P blender/train_waggons.py
blender -b --factory-startup --python-exit-code 1 -P blender/train_crossing.py
```
The pictures of `train_paint.py` go to `.venv/scratch/train` and are packed into the GLB files. `blender/train_view.py` renders a kit file for looking at it.
Without the kit the old box train, masts and track furniture of `station.js` are used.
