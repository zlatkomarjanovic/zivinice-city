# Interface

The picture `../Reference/HUD/hud-target.webp` (given by the owner) is the measure for the three corners, the wheel and the prompt. All lengths of the display are written in `--u`, one pixel of that 941 px high picture, so it keeps its proportions from a phone to 4K. Rewritten on 25 December 2026. What stood here before (bars at the top, panels) is gone from the screen; its controls live in the menu under their old ids.

## Files

| File | What |
| --- | --- |
| `street-hud.js` | the display: `city.hud`. The head of the file lists what others may call: `notice(text)`, `prompt(key,text)`, `ammo(magazine,reserve)`, `armour(0..100)`, `radio(name)`, `route(x,z,name)` |
| `hud-map.js` | the round map, a WebGL picture of its own: houses from `D.blocks`, streets from the lanes, colours by hour, weather and season |
| `hud-heights.js` | mapped or estimated height of every row of `D.blocks`, in quarter metres |
| `hud-route.js` | the way over the street graph, with one way streets for a car, turns and distance |
| `hud-icons.js` | all symbols, drawn here |
| `hud-tank.js` | fuel, the numbers behind `city.fuel` (room-live.js), which is the only store: 55 l, price of the game in `PRICE`. Consumption is made for play, not measured from a car |
| `hud-touch.js` | buttons for a phone; they send the same keys as a keyboard |
| `hud-settings.js` | what is remembered in the browser under `zv-settings-v1`. Sjene, teksture, odrazi and zagladjivanje are read by the engine only at the start: the menu offers to load again |
| `hud-menu.js` | Tab: the menu with its ten entries |

## Keys

Escape only frees the mouse. While it is free no key reaches the game, a click on the picture takes it back. Tab opens and closes the menu, M opens it at the map. Q held is the weapon wheel (mouse, 1 to 8, wheel of the mouse), Q short changes the shoulder. F or C is the car, J the drone (was F), E at a fuel station fills the tank. The keys 1 to 0 no longer jump to places: these are in the list beside the map.

## Shared world

Time, weather, clouds and wet surfaces are closed (`fieldset[data-world]`) as long as others are in the world. Graphics are always one's own. The wheel slows the world to 0.3 of its speed only alone. Okolina also sets the season and gives the day back to the world clock.

## For other modules

`createUI()` returns `mode(name)` ('walk', 'drive', 'fly'), `weather(w)` (the object of `weather.js`), `close()` and `open`.

Sound: `#soundToggle` is a button whose `aria-pressed` "true" means sound is on; `#soundVolume` is a slider 0 to 100. The module that makes the sound sets both when it starts and writes `aria-pressed` on every change.

## Rules

- A focused control keeps its own keys (arrows, PageUp, letters in a text field). Shortcuts such as M, N, H and Esc still work on a slider. After a mouse click the focus returns to the game.
- On the clock slider an arrow is 1 minute, PageUp and PageDown 60. The wheel over the clock bar is 5 minutes, with Shift 1.
- On touch every button is at least 44 px.
- On the city map the walked route lies under the names.

## Checks

`node test-ui.mjs` covers ids, icons, names for screen readers, build marks, key ownership and the panels. Layout: `.venv/scratch/interface/layout.mjs` draws the real page over a still picture in ten window sizes and lists overlaps, clipped text and small touch targets; `act.mjs` beside it sends real mouse, wheel and key events. Both are local tools and not in Git.

`game.mjs` in the same folder does it once in the real game: every state at 1600x900, then the seven window sizes, with real mouse, touch, wheel and key events (`node .venv/scratch/interface/game.mjs <prefix> [step,step]`, it continues after a stop for short memory).

Measured on 24 December 2026:

- Test page: 360x740, 390x844, 768x1024, 844x390, 640x560, 1100x760, 1366x768, 1920x1080, 2560x1080 and 3440x1440, eighteen states each, no overlaps. On a phone held sideways the panel scrolls.
- Real game (preview build, 24 December, 17:45 to 18:15; sunny, fog, winter, night, walking, driving, aerial, map, guided walk, menu, room, controls, 3D models): 360x740, 390x844, 768x1024, 1366x768, 1920x1080, 2560x1080 and 3440x1440, no overlaps, all looked at. Escape in a panel and the shortcuts M, K, T, H, N, Y and Esc behave as written above. The wheel over the bars and the keys on a slider were checked with real events on the test page.
- A click on the clock slider sets the minute under the pointer, normal and enlarged (five points each, at most one minute off).

Not checked: a real phone, a screen reader, Firefox and Safari. The comment bar of the owner only starts on the owner's address; its look was checked with test content, its function by `test-review.mjs`.
