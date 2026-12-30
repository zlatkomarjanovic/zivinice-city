// Storey outlines in world space. Ground colliders leave entrances and passages open.
import {place} from '../school-kit.js'
import {frame as home,BASE as homeBase,body,sixth,roof} from '../omega-home-data.js'
import {frame as mall,BASE as mallBase,TOP,east,lift,solids} from '../omega-mall-data.js'

const plan=(frame,outline)=>outline.map(p=>place(frame,...p))
export const landmarkShells=[
 [plan(home,body),homeBase+sixth],
 [plan(home,roof),homeBase+23.25],
 ...solids.slice(0,7).map((p,i)=>[plan(mall,p),mallBase+(i===6?east.top:i===5?lift.top:TOP)])
]
