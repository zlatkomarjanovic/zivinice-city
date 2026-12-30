// Shared between live materials and the compressed shader list from earlier builds.
const filter=`    // Aerial receivers use the actual depth layer. No block classification.
    if(zvSun0[1][3]>32.){
     vec2 uv=q.xy*size;
     vec2 base=floor(uv+.5),s=uv+.5-base;
     vec2 a0=3.-2.*s,a1=1.+2.*s;
     vec2 d0=(2.-s)/a0-1.-s,d1=s/a1+1.-s;
     vec2 t=rise*texel/R;
     float slot=floor(m[0][3]);
     float sum=0.;
     sum+=a0.x*a0.y*textureGrad(zvSunMap,vec4((uv+d0)/size,slot,q.z+dot(t,d0)),vec2(0.),vec2(0.));
     sum+=a1.x*a0.y*textureGrad(zvSunMap,vec4((uv+vec2(d1.x,d0.y))/size,slot,q.z+dot(t,vec2(d1.x,d0.y))),vec2(0.),vec2(0.));
     sum+=a0.x*a1.y*textureGrad(zvSunMap,vec4((uv+vec2(d0.x,d1.y))/size,slot,q.z+dot(t,vec2(d0.x,d1.y))),vec2(0.),vec2(0.));
     sum+=a1.x*a1.y*textureGrad(zvSunMap,vec4((uv+d1)/size,slot,q.z+dot(t,d1)),vec2(0.),vec2(0.));
     return sum*.0625;
    }`

export function sunReceiver(f){
 if(!f.includes('float zvSunShadow(')||!f.includes('if(q.z-texel*8.*steep/R>span.y)return 0.;'))return f
 return f.replace('    int k=turn==0?1:turn-1;', '    if(turn==0&&zvSun0[1][3]>32.)continue;\n    int k=turn==0?1:turn-1;')
 .replace('    if(q.z-texel*8.*steep/R>span.y)return 0.;',filter+'\n    if(q.z-texel*8.*steep/R>span.y){if(turn==0)continue;return 0.;}')
 .replace('    if(q.z<=span.x)', '    if(q.z+texel*8.*steep/R<=span.x)')
 .replace('    c.xy+=run;', '    vec2 margin=max(0.,7.5-clamp(width,2.,7.5))/size;\n    run=clamp(run,-margin,margin);\n    c.xy+=run;')
 .replace('width=clamp(width,2.,7.6);','width=clamp(width,2.,7.5);')
}
