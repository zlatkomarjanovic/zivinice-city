// Shared state between homes.js (door data, per frame tick), the residential dressing started
// from boundaries.js and the wall openings planned in windows.js. Module level so no shared
// application file has to change, and because homes.js gets a copy of the city object: what it
// writes on that copy never reaches windows.js.
export const homeHooks={data:null,rows:null,dress:null,openings:null}
