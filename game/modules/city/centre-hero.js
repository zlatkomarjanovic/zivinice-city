// Islamski centar: the Blender kit model replaces the base-mesh version.
// Same origin and orientation as centre.py (arch axis, game x 115.63, z -305.72);
// the kit geometry is already rotated into world axes, so yaw is 0.
// Status: estimated (see CENTRE.md). Falls back to the old meshes when the asset is missing.
export function centreHero(city,lm){
 return lm.place('landmark_islamski_centar',115.63,7.856,-305.72,0,{hide:city.centre,dist:[0,220,560],signDist:200})
}
