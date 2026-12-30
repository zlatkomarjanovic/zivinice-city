// Daylight in the nave. One description of the glazed openings serves the coloured pattern
// on floor and benches, the reflection in the tiles, the shafts and the dust, so none of
// them can drift away from the windows that are really there.
import {F,inset} from './church-parts.js'
import {glazing} from './church-shell.js'
// Wall 0 south, 1 west, 2 north, 3 east. p runs to the right seen from outside, y above the
// floor. North carries the Baptism, west and east one saint in each pane, south is clear.
const lowTop=5.33,sill=2.6,high=4.54
export function glassUV(k,p,y){
 const x=-p
 if(k===2)return ['jordan',Math.abs(x>0?.415+(x-.11)*.327:.387+(x+.11)*.2665),(y-sill)/high]
 // Rays of the Baptism window without figures fill the triangles above the saints.
 if(y>5.6)return ['jordan',.37-.23*(Math.abs(p)-.13),.74+.19*(y-5.8)]
 const left=p>0,third=k===1?(left?0:1):left?2:1,t=left?(1.9-p)/1.79:(-.11-p)/1.79
 return ['saints',(third+.012+.976*t)/3,.006+.988*(y-sill)/(lowTop-sill)]
}
export const windowGLSL=`
 float paneIn(vec2 q,vec2 a,vec2 b,float s){vec2 d=min(q-a,b-q);return smoothstep(-s,s,min(d.x,d.y));}
 // Clear opening of wall k at q, with frames and bars. s softens the edge.
 float naveOpening(vec2 q,int k,float s){
  float a=abs(q.x);
  if(k==0){
   float low=max(paneIn(q,vec2(-.795,2.755),vec2(.795,5.375),s),
    min(paneIn(vec2(a,q.y),vec2(1.205,2.755),vec2(2.815,5.375),s),smoothstep(-s,s,8.10-q.y-1.25*a)));
   low*=mix(1.,smoothstep(.045-s*.5,.045+s,abs(q.y-4.15)),.05/(.05+s*.35));
   float top=max(paneIn(q,vec2(-.795,5.975),vec2(.795,9.),s),paneIn(vec2(a,q.y),vec2(1.205,5.975),vec2(9.),s));
   return max(low,min(top,smoothstep(-s,s,8.16-q.y-1.253*a)));
  }
  float low=paneIn(vec2(a,q.y),vec2(.185,2.675),vec2(1.825,5.255),s);
  low*=mix(1.,smoothstep(.045-s*.5,.045+s,abs(q.y-4.08)),.05/(.05+s*.35));
  float top=min(paneIn(vec2(a,q.y),vec2(.205,5.875),vec2(9.),s),smoothstep(-s,s,7.145-q.y-.905*a));
  return max(low,top);
 }
 // Wall that a ray from inside reaches first: q along the wall and height, distance.
 vec3 naveHit(vec3 from,vec3 dir,out int k){
  vec2 t=(vec2(9.)-sign(dir.xz)*from.xz)/max(abs(dir.xz),vec2(.0001));
  float d=min(t.x,t.y);vec3 h=from+dir*d;h.y-=${F.toFixed(2)};
  if(t.x<t.y){k=dir.x>0.?3:1;return vec3(dir.x>0.?-h.z:h.z,h.y,d);}
  k=dir.z>0.?0:2;return vec3(dir.z>0.?h.x:-h.x,h.y,d);
 }`
export const colourGLSL=`
 vec3 naveColour(vec2 q,int k,float lod){
  if(k==0)return vec3(.94,.91,.85);
  float x=-q.x;
  if(k==2)return textureLod(jordan,vec2(abs(x>0.?.415+(x-.11)*.327:.387+(x+.11)*.2665),(q.y-${sill})/${high}),lod).rgb;
  if(q.y>5.6)return textureLod(jordan,vec2(.37-.23*(abs(q.x)-.13),.74+.19*(q.y-5.8)),lod).rgb;
  bool left=q.x>0.;
  float third=k==1?(left?0.:1.):(left?2.:1.),t=clamp(left?(1.9-q.x)/1.79:(-.11-q.x)/1.79,0.,1.);
  return textureLod(parishSaints,vec2((third+.012+.976*t)/3.,.006+.988*(q.y-${sill})/${(lowTop-sill).toFixed(2)}),lod).rgb;
 }`
// The panes themselves, seen from inside.
export function stainedGlass({T,inside,assets}){
 for(let k=1;k<4;k++){
  const sets={jordan:[[],[]],saints:[[],[]]}
  for(const pane of glazing.side){
   const o=inset(pane,.05)
   for(let i=2;i<o.length;i++)for(const [p,y] of [o[0],o[i],o[i-1]]){
    const [u,v]=[[p,9],[-9,p],[-p,-9],[9,-p]][k],[name,a,b]=glassUV(k,p,y)
    sets[name][0].push(u,F+y,v);sets[name][1].push(a,b)
   }
  }
  for(const [name,[pos,uv]] of Object.entries(sets)){
   if(!pos.length)continue
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
   const map=assets[name],m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:1.04,roughness:.37,envMapIntensity:.21})
   const o=new T.Mesh(g,m);o.name=k===2?'Krštenje na Jordanu':name==='saints'?'Bočni vitraž':'Bočni vitraž · vrh';inside.add(o)
  }
 }
}
// Shafts: two families of slices through every pane, one upright and one lying, both along
// the sun. Each slice counts by how squarely it is seen, so the volume has no visible sheets.
export function shafts({T,layer,assets}){
 const at=[],along=[],uniforms={parishSun:{value:new T.Vector3(0,.5,1)},parishSunFlux:{value:1},shaftTime:{value:0},
  jordan:{value:assets.jordan},parishSaints:{value:assets.saints},strength:{value:.07}}
 const N=9
 for(let k=0;k<4;k++){
  if(k===2)continue
  const boxes=k?[[-1.83,-.18,2.67,5.26],[.18,1.83,2.67,5.26]]:[[-2.8,-1.2,2.75,5.2],[-.8,.8,2.75,5.38],[1.2,2.8,2.75,5.2],[-.8,.8,5.97,7.5]]
  for(const [p,P,y,Y] of boxes)for(let family=0;family<2;family++)for(let i=0;i<N;i++){
   const t=(i+.5)/N,step=(family?Y-y:P-p)/N
   for(const [e,s] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){
    at.push(family?p+(P-p)*e:p+(P-p)*t,family?y+(Y-y)*t:y+(Y-y)*e,s)
    along.push(k,family,step)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('slice',new T.Float32BufferAttribute(along,3))
 const head=`uniform vec3 parishSun;uniform float parishSunFlux,shaftTime;`
 const beams=new T.Mesh(g,new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`${head}
  attribute vec3 slice;varying vec3 vPos,vEye,vNormalA,vNormalB;varying vec4 vPane;varying float vLit,vRun,vStep;
  void main(){
   int k=int(slice.x+.5);
   vec3 out_=k==0?vec3(0.,0.,1.):k==1?vec3(-1.,0.,0.):vec3(1.,0.,0.),axis=k==0?vec3(1.,0.,0.):k==1?vec3(0.,0.,1.):vec3(0.,0.,-1.);
   vec3 start=out_*8.98+axis*position.x+vec3(0.,position.y+${F.toFixed(2)},0.);
   float run=min(18.,(start.y-${(F+.02).toFixed(2)})/max(.03,parishSun.y));
   vRun=position.z*run;vPos=start-vRun*parishSun;
   vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
   vNormalA=normalize(cross(parishSun,vec3(0.,1.,0.)));vNormalB=normalize(cross(parishSun,axis));
   // Slices lie closer together when the sun strikes the wall at an angle.
   vStep=slice.z*(slice.y<.5?abs(dot(axis,vNormalA)):abs(vNormalB.y));
   vPane=vec4(position.xy,slice.x,slice.y);
   vLit=parishSunFlux*smoothstep(.04,.24,dot(parishSun,out_));
   gl_Position=vLit>.001?projectionMatrix*modelViewMatrix*vec4(vPos,1.):vec4(2.,2.,2.,1.);
  }`,
  fragmentShader:`${head}uniform float strength;uniform sampler2D jordan,parishSaints;
  varying vec3 vPos,vEye,vNormalA,vNormalB;varying vec4 vPane;varying float vLit,vRun,vStep;
  ${colourGLSL}
  void main(){
   if(abs(vPos.x)>8.98||abs(vPos.z)>8.98)discard;
   vec3 ray=vPos-vEye;float far=length(ray);ray/=far;
   float a=abs(dot(ray,vNormalA)),b=abs(dot(ray,vNormalB));
   float own=vPane.w<.5?a:b,share=own*own/(a*a+b*b+.0001);
   // Slow drifting dust density.
   vec3 q=vPos+vec3(.021,-.012,.017)*shaftTime;
   float cloud=.82+.18*sin(q.x*1.7+sin(q.y*2.3+q.z*.8))*sin(q.z*1.9+q.y*1.1);
   float fade=exp(-.055*vRun)*smoothstep(.0,1.2,far);
   vec3 tint=mix(vec3(.93),naveColour(vPane.xy,int(vPane.z+.5),5.5),vPane.z<.5?1.:.8);
   gl_FragColor=vec4(vec3(1.,.9,.72)*tint,min(.5,strength*vLit*share*cloud*fade*vStep/max(own,.12)));
  }`}))
 beams.name='Snopovi';beams.material.forceSinglePass=true;beams.frustumCulled=false;beams.raycast=()=>{};layer.add(beams)
 // Dust shows only where a grain hangs in the sun: each one looks back to the windows.
 const M=900,grains=new Float32Array(M*3);let seed=1909
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<M;i++)grains.set([rnd(),rnd(),rnd()],i*3)
 const d=new T.BufferGeometry();d.setAttribute('position',new T.BufferAttribute(grains,3))
 const dust=new T.Points(d,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`${head}varying float vGlow;
  ${windowGLSL}
  void main(){
   vec3 r=position;
   vec3 at=vec3(-8.8,${(F+.1).toFixed(2)},-8.)+vec3(17.6,5.4,16.6)*fract(r+vec3(.0031,-.0017,.0024)*shaftTime*(.6+r.zxy)+.012*sin(shaftTime*.19*(1.+r.yzx)+r.zxy*40.));
   int k;vec3 h=naveHit(at,parishSun,k);
   vGlow=parishSunFlux*naveOpening(h.xy,k,.12);
   vec4 eye=modelViewMatrix*vec4(at,1.);
   float glint=.55+.45*sin(shaftTime*(.5+r.x)+r.y*50.);
   vGlow*=glint*smoothstep(.25,.9,-eye.z)*(1.-smoothstep(9.,14.,-eye.z));
   gl_PointSize=clamp(9./-eye.z*(.6+.7*r.z),1.2,5.);
   gl_Position=vGlow>.01?projectionMatrix*eye:vec4(2.,2.,2.,1.);
  }`,
  fragmentShader:`varying float vGlow;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.9,.72,.42*vGlow*smoothstep(.5,.12,r));}`}))
 dust.name='Prašina';dust.frustumCulled=false;dust.raycast=()=>{};layer.add(dust)
 return uniforms
}
// Warm light of the two floods and the open doors on landing, steps and front wall. A thin
// additive skin, drawn only at night, so the paving keeps the shared scanned materials.
export function porchLight({T,layer,quads,dusk}){
 const p=[],n=[],c=[]
 for(const [albedo,...q] of quads){
  const a=new T.Vector3(...q[1]).sub(new T.Vector3(...q[0])).cross(new T.Vector3(...q[2]).sub(new T.Vector3(...q[0]))).normalize()
  for(let i=1;i<q.length-1;i++)for(const v of [q[0],q[i],q[i+1]]){p.push(v[0]+a.x*.012,v[1]+a.y*.012,v[2]+a.z*.012);n.push(...a.toArray());c.push(albedo)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('albedo',new T.Float32BufferAttribute(c,1))
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{porchDusk:dusk},transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:'attribute float albedo;varying vec3 at,nl;varying float tone;void main(){at=position;nl=normal;tone=albedo;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float porchDusk;varying vec3 at,nl;varying float tone;
  void main(){
   vec3 front=vec3(abs(at.x),at.yz),n=vec3(nl.x*sign(at.x),nl.yz);
   vec3 sconce=vec3(3.35,${(F+3.3).toFixed(2)},9.5)-front;
   float sconceLux=1./(.34+dot(sconce,sconce))*(1.-smoothstep(.76,3.08,abs(sconce.x)/max(.91,.55*sconce.y)))*(.2+.8*max(0.,dot(n,normalize(sconce))))*smoothstep(-.4,1.8,sconce.y);
   float depth=max(0.,front.z-9.2);
   float doors=step(.03,depth)*exp(-depth*.29)*(1.-smoothstep(1.6,4.4,front.x))*(.21+.79*max(0.,n.y));
   gl_FragColor=vec4((vec3(1.,.642,.336)*2.6*sconceLux+vec3(1.,.624,.327)*.36*doors)*tone*porchDusk,1.);
  }`}))
 m.name='Svjetlo ulaza';m.raycast=()=>{};layer.add(m);return m
}
