// Cloth flags in the shared wind of the trees (zvGust in tree-cards.js).
// Each flag is one grid that hangs from its hoist. It is drawn as an instanced geometry with one
// instance on purpose: the cook of the streamed town leaves such meshes to the running game, a
// merged one would stand still.
import {gustGLSL,treeBlow} from './tree-cards.js'
const {cos,sin,PI}=Math
const star=(g,x,y,r,turn=0)=>{g.beginPath();for(let i=0;i<10;i++){const a=i*PI/5+turn,q=i%2?r*.40:r;g[i?'lineTo':'moveTo'](x+sin(a)*q,y-cos(a)*q)}g.closePath();g.fill()}
// State flag of Bosnia and Herzegovina, 1 to 2, seven whole stars and two cut ones.
const state=(g,w,h)=>{
 g.fillStyle='#0b2f7d';g.fillRect(0,0,w,h)
 g.fillStyle='#f6c700';g.beginPath();g.moveTo(w*.265,0);g.lineTo(w*.765,0);g.lineTo(w*.765,h);g.closePath();g.fill()
 g.fillStyle='#fff';for(let i=0;i<9;i++){const t=(i-.0)/8;star(g,w*(.185+.5*t),h*(-.0+t),h*.068)}
}
// Hanging banners at Gradska uprava as the walk film shows them: field, slanted panel, small stars.
const banner=(field,panel,stars)=>(g,w,h)=>{
 g.fillStyle=field;g.fillRect(0,0,w,h)
 g.fillStyle=panel;g.beginPath();g.moveTo(0,h*.307);g.lineTo(w,h*.307);g.lineTo(w,h*.616);g.closePath();g.fill()
 g.fillStyle=stars;for(let k=0;k<7;k++){const u=(k+.5)/7;star(g,w*u,h*(.307+.309*u+.046),w*.056)}
}
const PAINT={state,blue:banner('#304581','#e9b841','#e3e3dc'),white:banner('#e3e3dc','#293e83','#344c8a')}
const pictures=new Map()
function picture(T,kind,wide){
 if(pictures.has(kind))return pictures.get(kind)
 let map=null
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=wide?512:256;c.height=wide?256:704
  const g=c.getContext('2d')
  if(g?.beginPath){PAINT[kind](g,c.width,c.height);map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8}
 }
 pictures.set(kind,map);return map
}
// at: top corner at the hoist, yaw: direction of the fly, w and h in metres.
// hang 'fly' streams from a pole, 'rod' hangs from a crossbar and is free at the bottom.
export function flag({T,scene},parent,{at,yaw=0,w,h,kind='state',map,hang='fly',name='Zastava',phase=0}){
 const grid=new T.PlaneGeometry(1,1,18,hang==='fly'?6:12).translate(.5,-.5,0),geo=new T.InstancedBufferGeometry()
 for(const k of ['position','normal','uv'])geo.setAttribute(k,grid.attributes[k])
 const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setXY(i,p.getX(i)*w,p.getY(i)*h)
 geo.setIndex(grid.index);geo.instanceCount=1
 geo.boundingSphere=new T.Sphere(new T.Vector3(w/2,-h/2,0),Math.hypot(w,h)*.5+.5);geo.boundingBox=new T.Box3(new T.Vector3(-.1,-h-.7,-.5),new T.Vector3(w+.1,.1,.5))
 const m=new T.MeshStandardMaterial({map:map||picture(T,kind,hang==='fly'),side:T.DoubleSide,roughness:.86,envMapIntensity:.5})
 m.name='flag_cloth';m.customProgramCacheKey=()=>'flagCloth1'+hang+h.toFixed(2)+'_'+phase.toFixed(2)
 m.onBeforeCompile=s=>{
  s.uniforms.flagTime=scene.userData.surfaceTime||{value:0};s.uniforms.zvWindy=treeBlow
  // z is the offset out of the cloth, its slopes give the normal: folds are what one sees of a flag.
  s.vertexShader='uniform float flagTime;\n'+gustGLSL+`
   vec3 flagWave(vec2 q,float t,float gust,out vec2 slope){
    ${hang==='fly'?`float x=q.x,a=(.045+.075*gust)*smoothstep(0.,.55,x),k=6.6;
     float f=k*x-t*(4.2+2.4*gust)+q.y*1.1,e=k*1.9*x-t*(6.7+3.*gust)-q.y*2.1;
     slope=vec2(a*(k*cos(f)+.34*k*1.9*cos(e)),a*(1.1*cos(f)-.34*2.1*cos(e)));
     return vec3(-.05*x*gust,-(.30-.20*gust)*x*sqrt(x),a*(sin(f)+.34*sin(e)));`
    :`float d=-q.y,free=smoothstep(.0,${h.toFixed(2)},d),a=(.022+.085*gust)*free+.018,k=5.2;
     float f=k*q.x-t*1.5+d*.9,e=1.7*d-t*(1.2+gust);
     slope=vec2(a*k*cos(f),-a*.9*cos(f)-.09*gust*free*1.7*cos(e));
     return vec3(0.,0.,a*sin(f)+.09*gust*free*(sin(e)+.6));`}
   }
  `+s.vertexShader
   .replace('#include <beginnormal_vertex>',`
    vec3 flagRoot=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;float flagClock=flagTime+${phase.toFixed(2)};
    float flagGust=clamp(zvGust(flagRoot,flagTime),0.,1.6);vec2 flagSlope;
    vec3 flagMove=flagWave(position.xy,flagClock,flagGust,flagSlope);
    vec3 objectNormal=normalize(vec3(-flagSlope,1.));`)
   .replace('#include <begin_vertex>','vec3 transformed=position+flagMove;')
 }
 const o=new T.Mesh(geo,m);o.name=name;o.position.set(...at);o.rotation.y=yaw;o.castShadow=true
 parent.add(o);return o
}
