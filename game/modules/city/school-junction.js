// II. ulica in front of the parking of Prva osnovna. Until December 2026 this module laid patches
// over the junction: a second asphalt, brown paving and a slab across the exit. They were the pale
// field, the triangles and the broken kerb of the owner's pictures S01 and S02. Footway, kerbstones
// and crossings now come out of the street data itself, see openLot() in school-lot.js.
import {turned} from './school-kit.js'
export const junctionFrame=turned(-346.08,-777.71,-Math.atan2(.53735,.84336))
// Nothing lies on the street any more, sidewalks.js knows the height of the footway.
export const junctionHeight=()=>0
