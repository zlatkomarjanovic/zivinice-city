// The shader of the tiles for the first seconds.
//
// The full one takes Direct3D 6 to 8 s of processor time per variant, 34 s for the set on a first
// visit. This text is the same without what the start does not show: the relief of the scans at
// arm's length, by day the street lamps, without snow the coat of snow. It links in half the time.
// city.js draws with it until the full programs are there and then changes over.
//   quickText(fragmentShader,{night,snow})
function empty(f,name,answer=''){
 const m=new RegExp('^[ \\t]*(float|vec2|vec3|vec4|void)\\s+'+name+'\\s*\\(([^)]*)\\)\\s*\\{','m').exec(f)
 if(!m)return f
 let depth=1,i=m.index+m[0].length;const from=i
 while(depth&&i<f.length){const c=f[i++];if(c==='{')depth++;else if(c==='}')depth--}
 if(depth)return f
 const outs=[...m[2].matchAll(/\bout (float|vec\d) (\w+)/g)].map(o=>o[2]+'='+o[1]+'(0.);').join('')
 return f.slice(0,from)+outs+(m[1]==='void'?'':'return '+m[1]+'('+(answer||'0.')+');')+f.slice(i-1)
}
export function quickText(f,{night=true,snow=true}={}){
 // The short shader has no relief. Remove the complete branch in shadeSun,
 // including the orphaned condition from older cached preview sources.
 f=f.replace(/if\(all\(equal\(src\.direction,directionalLights\[0\]\.direction\)\)\)(?:light\.color\*=zvVisibility;|(?=\s*\}))/,'')
 if(!night)for(const n of ['zvTown','zvStreaks'])f=empty(f,n)
 if(!snow)f=empty(f,'zsSnowCoat')
 return f
}
export const DROPPED=['ZS_POM','ZV_FINE']
