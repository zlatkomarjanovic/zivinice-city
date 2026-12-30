uniform float syncWave;
vec3 assembleCity(vec3 c,vec3 point,float distanceM){
 if(syncWave>=1.||distanceM>13000.)return c;
 vec3 w=eyeSite+eyeBasis*point;
 float range=length(w.xz-vec2(-411.37,-452.67));
 float travel=syncWave*syncWave*(3.-2.*syncWave);
 float pulse=range-(travel*travel*990.+travel*230.-5.);
 float gridScale=1.6;
 vec3 grid=abs(fract(w/gridScale+.5)-.5)*gridScale;
 vec3 wpx=clamp(fwidth(w),vec3(.006),vec3(.55));
 vec3 lines=1.-smoothstep(vec3(0.),wpx*.72,grid);
 float wire=max(lines.x,max(lines.y,lines.z));
 float scan=exp(-abs(pulse)*.19);
 float reveal=smoothstep(-19.,11.,pulse)*(1.-smoothstep(.72,1.,syncWave));
 vec3 frost=mix(c,vec3(.68,.775,.844),.69);
 frost+=vec3(.29,.28,.23)*wire*(1.-smoothstep(90.,250.,range));
 float rangeFade=1.-smoothstep(430.,1350.,distanceM);
 return mix(c,frost,reveal*rangeFade)+vec3(.69,.79,.90)*scan*rangeFade;
}
