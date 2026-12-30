// Smooth circumsolar scattering, no angular spokes.
if(mu>.77 && d.y>.002){
 float rad=sqrt(max(0.,1.-mu*mu));
 col+=vec3(.103,.039,.008)*exp(-rad*13.)*clearGold*(1.-.77*lowCloud);
 // Keep a luminous amber rim on both the LDR intro and the HDR city pass.
 vec3 amber=mix(vec3(1.,.217,.007),vec3(1.48,.76,.156),1.-smoothstep(.001,.0106,rad));
 col=mix(col,amber,core*disc*(1.-.52*lowCloud));
}
