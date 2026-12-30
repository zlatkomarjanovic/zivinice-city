// Cross-fade between the detail levels of the town.
// Every pixel has a fixed noise value n in 0..1. A draw keeps the pixels with
// low <= n < high, and the levels of one place share the same limits, so each
// pixel belongs to exactly one level at any moment of the fade: no hole, no
// double surface, no blending.
//   level 0: 0 .. R      level 1: R .. G      far town: max(R,G) .. 1
// R and G are the shares of level 0 and level 1 of one 128 m tile. city.js keeps
// them in a small texture (one texel per tile, zvCover) and passes the limits
// of a tile mesh per draw in zvFade, because triangles reach over tile borders
// and a lookup by world position would tear them.
//
// How a surface shader takes part (all of it is compiled only with ZV_DISSOLVE,
// which city.js defines on its own copies of the materials, so the solid
// versions keep early depth rejection):
//   vertex pars    ${coverVertexPars}     vertex main    zvCoverVertex();
//   fragment pars  ${coverFragmentPars}   fragment main  zvDissolve();   first line
//   uniforms       Object.assign(shader.uniforms,coverUniforms)
// zvFade, zvBand, zvEye, zvOrigin, zvTile and zvRise are written by city.js with
// plain GL calls right before each draw. They must not appear in the uniforms of
// a material.
//
// Seams. With a model matrix per tile the same border vertex comes out some
// 1e-5 m apart in two tiles, enough for a background pixel to flash now and then.
// With ZV_TILE, which city.js defines on the tile materials, the word position
// stands for lattice * step + tile origin, counted from an anchor near the camera
// that all tiles share. Those sums are exact in 32 bit, so both tiles run the
// same numbers through the same matrix. A shader has to do nothing for it but
// read position after coverVertexPars.
export const TILE=128
export const coverUniforms={zvCover:{value:null},zvCoverMap:{value:null}}
export const coverVertexPars=`
#if defined(ZV_TILE)&&!defined(USE_INSTANCING)
 uniform vec4 zvTile;             // origin of the tile from the anchor, step in x and z
 uniform float zvRise;            // step in y
 vec3 zvPosition(){return position.xyz*vec3(zvTile.w,zvRise,zvTile.w)+zvTile.xyz;}
 #define position zvPosition()
#endif
#ifdef ZV_DISSOLVE
 uniform vec4 zvFade;             // x lower limit, y 1 - upper limit, z 1: only as visible as level 0
 flat varying vec2 vZvFade;
 #ifdef USE_INSTANCING
  uniform vec4 zvBand;            // metres: fades in from x to y, fades out from z to w
  uniform vec4 zvEye;             // main camera, also during the shadow pass
  uniform vec3 zvOrigin;          // origin of the prototype in vertex units
  uniform highp sampler2D zvCover;// r level 0, g level 1
  uniform vec4 zvCoverMap;        // first tile i, first tile j, width, height
 #endif
#endif
void zvCoverVertex(){
#ifdef ZV_DISSOLVE
 vZvFade=zvFade.xy;
 #ifdef USE_INSTANCING
  vec3 at=(instanceMatrix*vec4(zvOrigin,1.)).xyz;
  vec2 tile=floor(at.xz/${TILE}.)-zvCoverMap.xy;
  vec2 share=vec2(0.);
  if(all(greaterThanEqual(tile,vec2(0.)))&&all(lessThan(tile,zvCoverMap.zw)))share=texelFetch(zvCover,ivec2(tile),0).rg;
  float d=distance(at,zvEye.xyz),seen=zvFade.z>.5?share.r:max(share.r,share.g);
  float enter=clamp((d-zvBand.x)/max(zvBand.y-zvBand.x,.001),0.,1.);
  vZvFade=vec2(clamp((d-zvBand.z)/max(zvBand.w-zvBand.z,.001),0.,1.),1.-min(seen,enter));
 #endif
#endif
}
`
export const coverFragmentPars=`
#ifdef ZV_DISSOLVE
 flat varying vec2 vZvFade;
#endif
void zvDissolve(){
#ifdef ZV_DISSOLVE
 if(vZvFade.x>0.||vZvFade.y>0.){
  float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(n<vZvFade.x||n>=1.-vZvFade.y)discard;
 }
#endif
}
`
