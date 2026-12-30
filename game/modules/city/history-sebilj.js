// Coordinates and stone profile follow the baked harem in mosque-rows.js.
// Water, drain hardware and the lining below the open roof share one mesh.
const {sin,cos,PI}=Math
const U=-24.3,V=-22.1,yaw=.354,c=cos(yaw),s=sin(yaw),X=115.63+c*U+s*V,Z=-305.72-s*U+c*V
const active=new WeakMap(),commission=.919
export function setCourtyardPhase(scene,phase){
 const current=active.get(scene)
 if(current)current.visible=phase>=commission
}
export function courtyardWater(T,scene,ground){
 const old=active.get(scene)
 if(old)return old
 const points=[],kind=[],indices=[]
 function vertex(x,y,z,k){
  points.push(x,y,z);return kind.push(k)-1
 }
 const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d)
 function sheet(R,r,h,k,angle=0,x=0,z=0){
  for(let i=0;i<8;i++){
   const a=angle+i*PI/4,b=a+PI/4
   const p=(r,a)=>vertex(x+r*sin(a),h,z+r*cos(a),k)
   quad(p(r,a),p(R,a),p(R,b),p(r,b))
  }
 }
 function stream(a,origin,y,dx,fall,k,r){
  // Orthogonal sections along a ballistic arc. The stream narrows with speed.
  const segments=12,n=6,start=kind.length
  for(let i=0;i<=segments;i++){
   const t=i/segments,slope=.039-2*fall*t,normal=1/Math.hypot(dx,slope)
   for(let j=0;j<n;j++){
    const angle=j*2*PI/n,radius=r*(1-.36*t),tangent=cos(angle)*radius,off=sin(angle)*radius
    const radial=origin+dx*t-slope*normal*off
    vertex(radial*sin(a)+tangent*cos(a),y+.039*t-fall*t*t+dx*normal*off,
     radial*cos(a)-tangent*sin(a),k)
    if(i){
     const p=start+n*i,q=(j+1)%n
     quad(p-n+j,p+j,p+q,p-n+q)
    }
   }
  }
 }
 sheet(.899,.202,.668,0)
 for(let i=0;i<8;i++){
  const a=(i+.5)*PI/4
  stream(a,.165,1.24,.499,.625,1,.021)
  stream(a,1.168,.525,.159,.559,2,.014)
  const x=1.327*sin(a),z=1.327*cos(a)
  sheet(.093,.006,.013,3,a,x,z)
  sheet(.106,.093,.014,4,a,x,z)
 }
 // Close the roof from below. Recess the timber panels above the soffit,
 // and fold each rib to catch the light along the octagonal drum.
 for(let i=0;i<8;i++){
  const a=(i+.5)*PI/4,b=a+PI/4
  const at=(r,h,t,k)=>vertex(r*sin(t),h,r*cos(t),k)
  function band(R,H,r,h,k){
   quad(at(R,H,a,k),at(R,H,b,k),at(r,h,b,k),at(r,h,a,k))
  }
  band(1.46,2.836,1.37,2.836,5)
  band(1.37,2.836,1.33,2.899,4)
  band(1.33,2.899,.271,3.279,5)
  band(.281,3.264,.219,3.24,4)
  band(.219,3.24,0,3.226,5)
  for(const side of [-1,1]){
   quad(at(1.37,2.85,a,6),at(.264,3.197,a,6),at(.264,3.28,a+.108*side,6),at(1.37,2.89,a+.023*side,6))
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('jet',new T.Float32BufferAttribute(kind,1))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.16,metalness:.23,envMapIntensity:1.5})
 material.onBeforeCompile=shader=>{
  shader.uniforms.jetTime=scene.userData.surfaceTime||{value:0}
  shader.vertexShader='attribute float jet; varying vec4 basin;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   basin=vec4(position,jet);
  `)
  shader.fragmentShader='uniform float jetTime; varying vec4 basin;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float r=length(basin.xz);
   vec3 aqua=vec3(.138,.29,.298);
   if(basin.w<.5){
    // Fold into one eighth of the basin to resolve all eight impact points.
    vec2 q=abs(basin.xz);
    q=vec2(max(q.x,q.y),min(q.x,q.y))-vec2(.61345,.2541);
    float d=length(q);
    float ring=sin(d*81.-jetTime*12. + sin(r*24.+jetTime*2.7));
    float froth=(1.-smoothstep(.0,.091,d))*(.63+.37*ring);
    aqua=mix(aqua*(.67+.24*ring),vec3(.81,.97,.99),froth);
   }else if(basin.w<2.5){
    float glint=sin(basin.y*104.+21.*jetTime+r*43.);
    aqua=mix(vec3(.28,.50,.57),vec3(.97,1.,1.),.52+.43*glint);
   }else if(basin.w<4.5){
    aqua=basin.w<3.5?vec3(.033,.067,.065):vec3(.4,.251,.108);
   }else{
    float a=atan(basin.z,basin.x);
    float grain=sin(99.*r+1.5*sin(a*8.+r*7.));
    float groove=smoothstep(.973,.997,cos(a*48.));
    aqua=basin.w<5.5?vec3(.43,.195,.093)*(.95+.055*grain-.33*groove):vec3(.20,.078,.031);
   }
   diffuseColor.rgb*=aqua;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   if(basin.w>4.5)roughnessFactor=.83;
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   if(basin.w<.5){
    vec2 ripple=sin(basin.xz*23.+vec2(jetTime*3.,-4.*jetTime))*.075;
    normal=normalize(normal+vec3(ripple,0.));
   }
  `)
 }
 const mesh=new T.Mesh(geometry,material)
 mesh.position.set(X,ground(X,Z)+.284,Z);mesh.rotation.y=yaw
 mesh.name='Harem · voda šadrvana';mesh.receiveShadow=true
 active.set(scene,mesh);scene.add(mesh)
 return mesh
}

// Rebuild in the same street axes as the surveyed pavilion. Timing of the
// individual construction operations is illustrative, not a claim of dates.
export function buildCourtyard(f){
 const {panel,beam,put}=f,g=f.height(U,V)+.284,step=PI/4
 const stone=0xbeb7aa,ivory=0xece9dd,metal=0x395750,seam=0x576762,brass=0xba8b48
 const at=(a,r,h)=>[U+r*sin(a),g+h,V+r*cos(a)]
 function band(day,tint,a,b,r,h,R,H){
  const A=at(a,r,h),B=at(b,r,h)
  if(!R)panel(day,tint,A,B,at(a,0,H))
  else panel(day,tint,A,B,at(b,R,H),at(a,R,H))
 }
 function turn(day,tint,P,n=8,spread=.0){
  for(let j=1;j<P.length;j++){
   const [r,h]=P[j-1],[R,H]=P[j]
   for(let i=0;i<n;i++)band(day+spread*(j+i/n),tint,2*PI*i/n,2*PI*(i+1)/n,r,h,R,H)
  }
 }
 const column=(day,color,x,h,z,d,H)=>put(day,color,x,g+h+H/2,z,d,H,d,0,'tube')
 // Buried pipe, inward fall and a radial stone paving pattern.
 column(.413,stone,U,-.4,V,2.45,.327)
 column(.417,brass,U,-.085,V,.116,.71)
 for(let k=0;k<8;k++){
  const a=(k+.5)*step,b=a+step,t=.43+k*.006
  const [x,,z]=at(a,2.78,0)
  band(t,stone,a,b,3.46,-.25,3.46,-.004)
  for(const [i,r,R] of [[0,.03,1.04],[1,1.04,1.57],[2,1.57,2.25],[3,2.25,3.22],[4,3.22,3.31],[5,3.31,3.46]]){
   const tint=i===4?seam:(k+i)%2?0xddd5c5:0xd0caba
   band(t+.001*i,tint,a,b,r,0,R,0)
  }
  column(t+.026,stone,x,-.25,z,.34,.37)
  column(.567+k*.008,ivory,x,.12,z,.203,2.364)
  column(.57+k*.008,ivory,x,2.46,z,.322,.16)
  const lintel=.661+.006*k
  beam(lintel,ivory,at(a,2.78,2.715),at(b,2.78,2.715),.221,.212)
  beam(lintel+.009,0x87563b,at(a,3.41,2.72),at(a,1.43,2.72),.105,.099)
  band(.726+k*.004,0x87563b,a,b,1.4,2.83,3.4,2.8)
  band(.765+k*.004,k%2?metal:0x427361,a,b,3.42,2.82,1.5,3.44)
  band(.765+k*.004,metal,a,b,3.42,2.71,3.42,2.83)
  beam(.768+k*.004,seam,at(a,3.44,2.84),at(a,1.5,3.46),.06)
  const [tx,,tz]=at(a,1.13,.525),[sx,,sz]=at(a,1.72,0)
  put(.895+k*.002,brass,tx,g+.525,tz,.05,.05,.13,a)
  put(.901+k*.002,stone,sx,g+.085,sz,.42,.17,.36,a)
 }
 turn(.489,stone,[[1.1,-.25],[1.1,.62],[1.16,.64],[1.16,.72],[.9,.72],[.86,.5],[0,.48]],8,.007)
 turn(.551,stone,[[.24,.4],[.2,1.25],[.27,1.3],[.2,1.4],[0,1.5]],8,.003)
 column(.806,metal,U,3.4,V,3.04,.24)
 const profile=[[1.09,0],[1.11,.05],[1.1,.13],[1,.15],[1.015,.32],[.99,.52],[.9,.75],[.74,.97],[.53,1.14],[.3,1.26],[.12,1.34],[.05,1.42]]
  .map(([r,h])=>[1.34*r,3.62+1.34*.86*h])
 turn(.811,metal,profile,40,.005)
 for(let i=0;i<20;i++){
  const a=(i+.5)*PI/10
  for(let j=4;j<profile.length;j++)beam(.872+i*.0009,seam,at(a,...profile[j-1]),at(a,...profile[j]),.034,.041)
 }
 const h=profile.at(-1)[1]
 turn(.894,brass,[[.113,h-.05],[.113,h],[.045,h+.1],[.1,h+.17],[.115,h+.23],[.05,h+.31],[.035,h+.38],[.07,h+.43],[.065,h+.49],[.015,h+.6],[0,h+.75]])
}
