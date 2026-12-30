// The terrain grid extends kilometres beyond the last city tile.
// Use the same optical depth on the last fields and the first foothills.
float aerial=1.-nave;
float rangeM=length(p);
float westLight=pow(max(0.,dot(ray,keyLight)),4.);
float backlit=gold*aerial*westLight;
float skyWeight=smoothstep(20700.,21900.,d);
if(rangeM<245. && aerial>.01 && gold>.1){
 vec3 surfaceWorld=eyeSite+eyeBasis*p;
 float visibleSun=sunVisibility(surfaceWorld+vec3(0.,.074,0.));
 float strength=direct*gold*aerial*(1.-smoothstep(135.,245.,rangeM));
 // Leave the factory roofs to their receiver-plane shadow filter.
 float factoryMask=(1.-smoothstep(160.,215.,length(surfaceWorld.xz-vec2(-412.,-406.))))*smoothstep(10.,13.,surfaceWorld.y);
 visibleSun=mix(visibleSun,.64,factoryMask);
 // Open surfaces pick up amber skylight. Occluded surfaces keep a cooler fill.
 vec3 bounceTint=mix(vec3(.57,.596,.696),vec3(1.22,1.,.826),visibleSun);
 rgb*=mix(vec3(1.),bounceTint,strength);
}
// The original terrain mesh ends on a rectangle. Approach its four
// edges continuously before reaching the azimuthal mountains.
vec2 localXZ=abs(eyeSite.xz+ray.xz*rangeM)/vec2(4200.,3240.);
float outerAir=max(smoothstep(.31,.89,max(localXZ.x,localXZ.y)),.9*smoothstep(800.,2200.,rangeM))*(1.-skyWeight);
float distant=smoothstep(215.,2220.,rangeM);
float extinction=1.-exp(-max(0.,rangeM-180.)*.00056);
vec3 hazeRGB=mix(vec3(.093,.085,.118),vec3(.244,.082,.038),westLight);
vec3 faded=rgb*vec3(.61,.58,.62);
faded=mix(faded,hazeRGB,extinction*.63);
float rim=exp(-abs(ray.y-.035)*19.);
faded+=rim*westLight*vec3(.062,.023,.007);
rgb=mix(rgb,faded,distant*(1.-skyWeight));
rgb*=mix(vec3(1.),vec3(.70,.70,.76),backlit);
rgb*=mix(vec3(1.),vec3(1.13,.95,.804),aerial*gold*(1.-skyWeight));
