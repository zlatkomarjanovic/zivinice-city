// Calibrated for the last few degrees above the valley. Linear RGB.
// Relative azimuth controls the orange band, not the position on the screen.
float west=smoothstep(-.35,.99,dot(star,d));
float warm=west*west;
float disc=smoothstep(-.015,.012,star.y);
float clearGold=gold*(1.-over)*(1.-night);
vec3 tint=vec3(1.,.334,.065);
float height=h+.018*(noise3(d*5.+vec3(clock*.004,0.,1.))-.5);
vec3 highBlue=mix(vec3(.048,.145,.313),vec3(.012,.05,.149),smoothstep(.28,.84,h));
vec3 violet=mix(vec3(.32,.28,.368),vec3(.216,.179,.277),warm);
vec3 rose=mix(vec3(.51,.227,.225),vec3(.83,.124,.067),warm);
vec3 orange=mix(vec3(.68,.262,.142),vec3(.93,.113,.012),warm);
vec3 col=mix(orange,rose,smoothstep(.031,.143,height));
col=mix(col,violet,smoothstep(.10,.255,height));
col=mix(col,highBlue,smoothstep(.196,.382,height));
float belt=exp(-pow(abs(height-.057)*33.,2.));
col+=vec3(.265,.095,.004)*belt*(.15+.85*warm);
float radius2=dot(d-star,d-star);
// Restrict the bright core to the disc. A small amber aureole survives
// as the sun passes behind the edge of a roof or the tank.
float halo=1./(1.+radius2*275.);
float sunRadius=sqrt(radius2);
float edgeSun=max(.00056,.82*fwidth(sunRadius));
float core=1.-smoothstep(.0106-edgeSun,.0106+edgeSun,sunRadius);
col=mix(col,vec3(1.,.168,.009),halo*.68*disc);
col+=disc*vec3(.093,.039,.002)*halo;
float mistBand=1.-smoothstep(.0,.043,abs(h-.023));
float wisps=density(vec3(d.xz*7.2,h*71.)+vec3(clock*.011,0.,0.));
float lowCloud=smoothstep(.435,.69,wisps)*mistBand;
vec3 valleyAir=mix(vec3(.36,.189,.188),vec3(.882,.226,.046),warm);
col=mix(col,valleyAir,mistBand*(.51+.19*lowCloud));
col=mix(col,vec3(.286,.095,.09),lowCloud*.26*(1.-core));
col=mix(col,vec3(.092,.098,.151),smoothstep(-.01,.05,-d.y));
