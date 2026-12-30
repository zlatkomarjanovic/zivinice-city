// What stays out of the cooked tiles although it stands still while the cook looks at it.
//
// A module that draws a thing itself marks it, or a group above it, with userData.live.
//   userData.live='vrata'   the text is the reason. It always counts: doors, goods one can take,
//                           things of a season, anything that moves only when somebody comes.
//   userData.live=true      was mostly a way around the missing cook. It counts only for the names
//                           below. Everything else is watched like the rest of the town: what does
//                           not move by day or night goes into the tiles, and the game hides it.
// Used by engine/cook/export.js (the cook), engine/town.js (the game) and engine/cook/live-list.mjs.
export const STAYS=[
 [/^(Kapija|Vrata)$/,'vrata'],
 [/^Prednja (školjka|kupola)|prednja kupola$/,'sklanja se za namaz'],
 [/^duhan/,'kiosk: roba se uzima'],
 [/^Street optic$/,'semafor'],
 [/^Ptice i avlije$/,'ptice'],
 [/^(Vrtovi po godišnjem dobu|Jaslice)/,'godišnje doba'],
 // Thresholds, small gardens and gates of the houses around the visitor, refilled while one walks.
 [/^Kućni pragovi i bašte/,'puni se oko igrača'],
 // Leaves in the wind with a near and a far form of their own (shrubs.js).
 [/^(Grmlje i živice|Bulevar · grmlje)/,'grmlje na vjetru'],
 // They are knocked over by a car: their module turns them (sign-plan.js).
 [/^field:prop_sign_/,'saobraćajni znak, obara se']
]
// The reason why an object stays, or '' when the cook may take it.
export function stays(o){
 let marked=false
 for(let p=o;p;p=p.parent){const v=p.userData.live;if(typeof v==='string'&&v)return v;if(v)marked=true}
 if(!marked)return ''
 for(let p=o;p;p=p.parent)if(p.name)for(const [n,why] of STAYS)if(n.test(p.name))return why
 return ''
}
export const marked=o=>{for(let p=o;p;p=p.parent)if(p.userData.live)return true;return false}
