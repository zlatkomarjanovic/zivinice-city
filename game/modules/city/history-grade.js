// Display-encoded footage only. The current city and the HUD retain their colours.
export function gradePrint(source,year='storyYear'){
 const entry=/\bvoid\s+main\s*\(\s*(?:void)?\s*\)/
 if(!entry.test(source))throw Error('Missing print shader entry')
 const uniform=year==='storyYear'?'uniform float storyYear;':''
 return source.replace(entry,'void storyPrint()')+`
 ${uniform}
 void main(){
  storyPrint();
  if(${year}<2026.){
   vec3 c=gl_FragColor.rgb;
   float y=dot(c,vec3(.2126,.7152,.0722));
   float mono=1.-smoothstep(1945.,1975.,${year});
   float vintage=1.-smoothstep(1982.,2026.,${year});
   float silver=1.-smoothstep(1890.,1940.,${year});
   vec3 split=mix(vec3(-.025,.003,.028),vec3(.032,.011,-.019),smoothstep(.08,.86,y));
   vec3 film=mix(vec3(y),c,.83)+split;
   vec3 paper=vec3(y)*(vec3(1.018,1.,.975)+silver*vec3(.071,.008,-.114));
   vec3 toned=mix(film,paper,mono);
   gl_FragColor.rgb=clamp(mix(c,toned*(.97-.08*mono)+.024+.043*mono,vintage),0.,1.);
  }
 }`
}
