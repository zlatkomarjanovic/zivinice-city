# ARCHITECTURE-OPTIMIZATION

How the city loads and runs after the performance round of 27 December 2026.

1. The tour (`/`) and the city (`/igra`) are separate pages. The tour never loads the code of the city.
2. The city is exported offline (`engine/cook/cook.mjs`) into tiles with a start index, a walk field and a list of shader programs. The page reads finished geometry instead of building it.
3. `engine/first-view.js` draws the tiles around the start point first, with short shader programs. The rest streams in by distance and direction. Full programs replace the short ones when they are ready.
4. `engine/file-desk.js` is the one place for requests: parallel, shared, cancellable, nearest first.
5. Things with their own state stay live and are not in the tiles: traffic, people, trees, weather, sky, street lamps, garden objects.
6. Cars, people, interiors and sound arrive near the visitor or after the first picture.
7. Large files are served from the files host with content names and a one year cache. The site itself holds only pages and code.

Consequence for later work: a change to static geometry is invisible, or drawn twice, until the next export. Order: export with `--new`, `--use`, `fit-homes.mjs`, `yard-spots.mjs`, build, ship files, push.

Known cost: about 120 classic builder modules still run at the start, because the live systems use their data. This is the largest item left for load time and memory.
