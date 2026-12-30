// Same extinction colour on the two sides of the DEM cut. Work in
// display-linear light, using the view direction, never a screen-space band.
vec3 valleyMist(vec3 v,vec3 lightDir){
 float mu=max(0.,dot(v,lightDir));
 float west=smoothstep(-.35,.99,dot(v,lightDir));
 float low=exp(-abs(v.y+.008)*15.);
 float undulation=sin(v.x*61.+v.z*27.)*.28+sin(v.z*123.-v.x*51.)*.18;
 vec3 cool=mix(vec3(.121,.103,.139),vec3(.205,.165,.19),low);
 vec3 warm=mix(vec3(.207,.10,.084),vec3(.398,.196,.128),low);
 return mix(cool,warm,west*west)+vec3(.064,.025,.008)*pow(mu,9.)*low+undulation*.014;
}
