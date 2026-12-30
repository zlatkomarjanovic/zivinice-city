// Corrections of finished tiles, for one cook only: 8fcbeeeff867bd9e of 26 December 2026.
// After that cook the modules were changed several times without a new one, and the tiles
// were bent into shape while they are decoded. This file is the only door to those patches:
//   district-edits.js boulevard-edits.js ../school-cuts.js ../civic-fork.js (civicCuts)
//   edit-tile.js with aden-gallery.js paving-folds.js kerb-data.js grade-data.js,
//   ../refit-lots.js and ../lot-insets.js, the Limex underpass; lot-seam.js;
//   streetLots() of tile-worker.js; clearPerimeter() of ../m18-clearance.js
// With any other cook corrections() gives null and the tiles are drawn as they were cooked.
// COOK-PARITY.md lists every patch with its place and says which module makes it right now.
// Never add a patch here: change the module, the next cook shows it.
import {districtEdits} from './district-edits.js'
import {forTile} from './edit-tile.js'
import {touchesM18} from '../m18-clearance.js'
export const OLD=districtEdits.cook
// hash: city.json source.hash. t: a tile with level, i, j and its box x0 z0 x1 z1.
export function corrections(hash,t){
 if(hash!==OLD||t.level>=2)return null
 const out=forTile(districtEdits,t)
 out.rows=districtEdits.rows.filter(([,x,,z])=>x>=t.x0-34&&x<=t.x1+34&&z>=t.z0-34&&z<=t.z1+34)
 if(t.x0-34< -103&&t.x1+34> -184&&t.z0-34< -790&&t.z1+34> -923)out.limex=true
 out.streetLots=true
 if(touchesM18(t))out.m18=true
 return out
}
