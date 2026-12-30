// Winter for the trees of tree-cards.js. Leaf trees drop their leaves, conifers keep the
// needles and carry snow. The snow of trees is laid here and not by daylight.js: it lies on
// the upper side of every bough, in clumps with green between them, and not where one looks
// at a bough from below. A crown that is white by its height alone looks like blue lumps on
// black ones.
//
// tree-cards.js draws a spray of leaves on a small folded sheet. In winter the same
// sheet shows bare twigs instead: a stem, side twigs and their shoots, worked out in
// the shader from the place on the sheet, so no picture, triangle or program is added.
// The branches below are real geometry and were there all the time. Far trees are
// pictures: a second sheet of the atlas shows the same tree without its leaves.
//
// Which tree is an evergreen: in the leaf atlas the lower quarter holds needles
// (cypress, juniper, pine, spruce, thuja), among the cards the name of the tree says it.
// The shader is changed by replacing lines of tree-cards.js. Where a line is not found
// (team nature may rewrite it) the tree keeps its leaves, test-weather.mjs then fails.
import {ShaderChunk} from 'three'
import {zvYear,yearPars} from './sky-year.js'
// Fresh snow, linear and neutral, the same as on roofs and lawns.
export const SNOW='vec3(.872,.874,.878)'
export const EVERGREEN=/cypress|juniper|pine|spruce|thuja|fir_|yew|cedar/

const twigs=`
 // Distance to bare twigs on one sheet, p from its lower left corner, 0 to 1.
 float zvTwig(vec2 p){
  p.x+=.018*sin(p.y*11.)-.5;
  float side=p.x<0.?.5:0.,x=abs(p.x);
  float d=x-.0062*(1.15-p.y);
  if(p.y>.95)d=1.;
  // Side twigs leave the stem under 45 degrees, left and right in turn.
  float up=p.y-x*(.92-.25*x),k=floor(up/.155-side),from=(k+side)*.155,above=up-from;
  for(int i=0;i<2;i++){
   float root=from+float(i)*.155,reach=.47*sin(3.1416*clamp(.20+root*.82,0.,1.));
   if(root>.03&&root<.86&&x<reach)d=min(d,abs(up-root)*.73-.0042*(1.1-x/reach));
   // Short shoots on the side twigs, all growing up.
   float t=up-root,j=floor(x/.082-.25*t/.082+.5),sx=(j*.082+.25*t);
   if(i==0&&root>.03&&root<.86&&j>.5&&sx<reach&&t<.115)d=min(d,abs(x-sx)*.97-.0026);
  }
  return d;
 }
 // Share of a pixel that twigs cover. A twig thinner than a pixel becomes a dither
 // that changes with every frame, so the temporal pass turns it into grey.
 float zvTwigs(vec2 uv,vec2 dx,vec2 dy){
  vec2 s=vec2(4.,8.),p=fract(uv*s);p.y=1.-p.y;
  float px=clamp(max(length(dx*s),length(dy*s)),.0004,.09);
  float d=zvTwig(p);
  return px>.05?.15:clamp(.5-d/px,0.,1.);
 }
 // Leaves go one by one while the winter comes.
 bool zvFallen(vec2 uv,float w){return uv.y<.75&&w>.02&&fract(sin(dot(floor(uv*vec2(44.,88.)),vec2(12.9898,78.233)))*43758.547)<w*1.04;}
`
const swap=(s,key,a,b)=>{if(!s[key].includes(a))return false;s[key]=s[key].replace(a,()=>b);return true}

const nearSnow=`
 if(zvWeather.z+zvWeather.w>.002){
  float zvTop=inverseTransformDirection(nonPerturbedNormal,viewMatrix).y;
  diffuseColor.rgb*=1.-.22*zvWeather.w*(1.-zvWeather.z);
  if(zvWeather.z>.002){
   vec2 q=streetPoint.xz+streetPoint.y*vec2(.31,-.23);
   float zvClump=.55*patchNoise(q*6.3)+.45*patchNoise(q*17.);
   // Seen from above a bough is white with green tips, seen from below it is green.
   float zvLay=zvLeaf>.5?smoothstep(.10,.55,zvTop)*smoothstep(.12,.40,zvOpen):smoothstep(.35,.80,zvTop+(zvClump-.5)*.4);
   vec2 zvAt=fract(vMapUv*vec2(4.,8.));zvAt.y=1.-zvAt.y;
   float zvTip=zvLeaf>.5?smoothstep(.12,.50,length((zvAt-vec2(.5,.42))*vec2(1.,.8))):0.;
   float zvCover=zvLay*smoothstep(.30,.56,zvClump+.42*zvWeather.z-.34*zvTip-.12)*min(1.,zvWeather.z*1.4);
   if(zvBare>.5)zvCover=.55*smoothstep(-.2,.5,zvTop)*step(.45,zvClump)*zvWeather.z;
   if(zvCover>.003)zvCover*=zvAloft(streetPoint).x;
   // Needles keep a grey green, old leaves a dull brown.
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.02,1.02,.90),.30*zvWeather.z*zvLeaf);
   diffuseColor.rgb=mix(diffuseColor.rgb,${SNOW}*(.92+.10*zvClump),zvCover);
   normal=normalize(mix(normal,normalize(normal*.8+mat3(viewMatrix)*vec3(0.,1.,0.)),.6*zvCover));
   zvFrost=zvSnow=zvCover;zvGlow=.75*zvWeather.z*(.5-.5*zvTop)*(1.-zvCover);zvLeaf*=1.-.85*zvCover;
  }
 }
`
const farSnow=`
 if(zvWeather.z>.002){
  float zvTop=mix(inverseTransformDirection(normal,viewMatrix).y,zvBareTop,zvBareK),zvWide=max(length(zvX*zvSize),length(zvY*zvSize));
  vec2 g=floor(zvUv*zvSize*.42);float zvFleck=mix(fract(sin(dot(g,vec2(12.9898,78.233)))*43758.547),.5,smoothstep(1.2,3.5,zvWide));
  float zvCover=smoothstep(.06,.66,zvTop+(zvFleck-.5)*.62+(zvOpen-.25)*.4)*zvWeather.z*mix(.74,.42,zvBareK);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.02,1.02,.90),.30*zvWeather.z*(1.-zvBareK));
  diffuseColor.rgb=mix(diffuseColor.rgb,${SNOW},zvCover);
  zvFrost=zvCover;zvGlow=.6*zvWeather.z*(.5-.5*zvTop)*(1.-zvCover);
 }
 zvLeaf*=(1.-.85*zvFrost)*(1.-zvBareK);
`
// Laid in the place where daylight.js would add its own coat; that finds nothing to replace.
const lay=(s,snow)=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_lambert_fragment>',()=>snow+ShaderChunk.lights_lambert_fragment)}

// Leaves near the viewer. Runs after the material's own onBeforeCompile and expects
// zvWeather and zvBare in the shader (daylight.js declares both).
export function bareLeaves(s){
 if(!swap(s,'fragmentShader','if(zvTexel.a<.5)discard;',`if(zvFallen(vMapUv,zvYear.y)){
      if(zvTwigs(vMapUv,zvX,zvY)<=.02+.96*zvNoise(gl_FragCoord.xy+5.588238*floor(mod(zvClock*60.,64.))))discard;
      zvTexel=vec4(vec3(.088,.071,.058)*(.75+.5*fract(vMapUv.x*4.)),1.);zvBare=1.;
     }else if(zvTexel.a<.5)discard;`))return false
 swap(s,'fragmentShader','diffuseColor*=zvTexel;','if(zvBare>.5)zvLeaf=0.;\n    diffuseColor*=zvTexel;')
 lay(s,nearSnow)
 const at=s.fragmentShader.lastIndexOf('void main()')
 s.fragmentShader=s.fragmentShader.slice(0,at)+twigs+s.fragmentShader.slice(at)
 return true
}

// The pictures of far trees. names: the trees of the atlas in the order of the cards.
export function bareCards(s,names){
 const green=names.map((n,i)=>EVERGREEN.test(n)?i:-1).filter(i=>i>=0)
 if(!s.vertexShader.includes('vStand=vec4('))return false
 s.vertexShader='varying vec3 vBare;\n'+s.vertexShader.replace('vStand=vec4(',`{
     int zvKind=int(aForm.x+.5);
     vBare=vec3(position.x,position.y*.5+.5,${green.length?green.map(i=>'zvKind=='+i).join('||'):'false'}?0.:1.);
    }
    vStand=vec4(`)
 s.uniforms.zvYear=zvYear
 s.fragmentShader='uniform vec4 zvWeather;uniform float zvClock;uniform vec2 zvSize;uniform sampler2D zvBareMap;varying vec3 vBare;\n'+yearPars+s.fragmentShader
 const sheet=!!s.uniforms.zvBareMap?.value
 const done=swap(s,'fragmentShader','diffuseColor=vec4(zvTexel.rgb*vTint,1.);',`
    float zvBareK=vBare.z*zvYear.y,zvBareTop=.2;
    vec3 zvWood=vec3(.105,.088,.074)*(.7+.6*zvOpen);
    if(zvBareK>.02){
     // A changing dither, which the temporal pass turns into the thin grey of twigs.
     float zvStill=zvNoise(gl_FragCoord.xy+5.588238*floor(mod(zvClock*60.,64.))),zvKeep;
     ${sheet?`vec3 zvBark=textureGrad(zvBareMap,zvUv,zvX,zvY).rgb;zvKeep=min(1.,zvBark.r*1.12);zvBareTop=zvBark.b*2.-1.;zvWood=vec3(1.04,1.,.94)*(.028+.42*zvBark.g*zvBark.g+.10*zvBark.g);`:`vec2 q=vec2(vBare.x,(vBare.y-.12)*1.6);float r=length(q),a=atan(q.x,q.y),limb=.5+.5*sin(a*21.+sin(r*7.+a*5.)*1.7);
     zvKeep=vBare.y>.16?mix(.62,.16,smoothstep(.15,1.1,r))+.34*limb*limb*limb:1.;`}
     if(zvStill>mix(1.,zvKeep,zvBareK))discard;
    }
    diffuseColor=vec4(mix(zvTexel.rgb*vTint,zvWood,zvBareK),1.);`)
 if(done)lay(s,farSnow)
 return done
}

// Shadows of both. They are drawn again when the light changes, night.js counts the
// snow as such a change.
export function bareShade(d,weather,names){
 if(!d||d.userData.snowed)return
 const old=d.onBeforeCompile,key=d.customProgramCacheKey?.()||''
 d.userData.snowed=true
 d.customProgramCacheKey=()=>key+'bare2'
 d.onBeforeCompile=function(s,r){
  old?.call(this,s,r);s.uniforms.zvWeather=weather;s.uniforms.zvYear=zvYear
  const head='uniform vec4 zvWeather;\n'+yearPars
  if(swap(s,'fragmentShader','if(vLayer>200.)diffuseColor.a*=texture2D(map,vMapUv).a;',`if(vLayer>200.){
    if(zvFallen(vMapUv,zvYear.y))diffuseColor.a=step(.4,zvTwigs(vMapUv,dFdx(vMapUv),dFdy(vMapUv)));
    else diffuseColor.a*=texture2D(map,vMapUv).a;
   }`))s.fragmentShader=head+twigs+s.fragmentShader
  else if(names&&s.vertexShader.includes('vec3 body,transformed=zvCard(body);')){
   const green=names.map((n,i)=>EVERGREEN.test(n)?i:-1).filter(i=>i>=0)
   s.vertexShader='varying float vBare;\n'+s.vertexShader.replace('vec3 body,transformed=zvCard(body);',`vec3 body,transformed=zvCard(body);{int zvKind=int(aForm.x+.5);vBare=${green.length?green.map(i=>'zvKind=='+i).join('||'):'false'}?0.:1.;}`)
   s.fragmentShader=head+'varying float vBare;\n'+s.fragmentShader.replace('diffuseColor.a*=texture2D(map,vCard.xy).a;',`diffuseColor.a*=texture2D(map,vCard.xy).a;
    if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<.62*vBare*zvYear.y)diffuseColor.a=0.;`)
  }
 }
 d.needsUpdate=true
}
