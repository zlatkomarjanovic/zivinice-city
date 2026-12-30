// Rain and snow in the air around the viewer. Drawn at the resolution of the screen
// after the camera pass, because the temporal filter of the city would smear thin
// fast streaks. Depth of the city hides what falls behind a wall, and the picture
// from above (weather-shelter.js) keeps halls, garages and canopies dry.
//
// Every drop lives in a box that wraps around the viewer, so nothing is created or
// moved on the page: one uniform per layer carries wind and fall.
//   rain    three boxes of 13, 34 and 84 m. Terminal speed of drops of 1 to 3 mm is
//           4 to 8 m/s (Gunn and Kinzer 1949), a video frame of 1/60 s draws them as
//           lines of 7 to 14 cm. The far box holds longer, fainter lines for the
//           many drops that nobody can tell apart.
//   splash  small crowns where drops hit the topmost surface, up to 13 m away
//   halo    balls of light in fog around park lanterns, globes and lit signs, which the
//           pass of the street lamps (night.js) does not know
//   spray   what tyres throw up behind cars that move over a wet street
//   snow    clumps of flakes, about 1 m/s, boxes of 15, 44 and 110 m. The far ones are
//           drawn larger than they are and stand for the many between them
const LAYERS={
 rain:[{n:3400,box:13,speed:7.2,long:.12,wide:.0036,a:.54},{n:9000,box:34,speed:7.8,long:.27,wide:.0074,a:.50},{n:11000,box:84,speed:8.2,long:.75,wide:.020,a:.40}],
 snow:[{n:5200,box:15,speed:.95,wide:.0100,a:.95},{n:16000,box:44,speed:1.1,wide:.022,a:.92},{n:20000,box:110,speed:1.2,wide:.055,a:.7}]}
const SPLASH={n:1500,box:26}

const common=`
 uniform vec3 eye,drift,sky;uniform vec2 screen;uniform float box,amount,power,near_,expose;
 uniform vec4 lamps[8],zvShelter;uniform sampler2D landGrid;
 attribute vec4 seed;
 varying vec4 tint;varying vec2 at;varying float away;
 // Where the lens of print.glsl puts a point of the undistorted frame.
 vec4 lens(vec4 c){
  vec2 v=c.xy/c.w*.5,o=v;
  for(int i=0;i<2;i++)v=o/(1.+.055*power*(dot(v,v)-.5));
  c.xy=v*2.*c.w;return c;
 }
 // Height of the topmost surface at a place, -1e3 where nobody looked.
 float roof(vec2 p){
  vec2 g=(p-zvShelter.xy)*zvShelter.z;
  if(zvShelter.z<=0.||any(lessThan(g,vec2(.004)))||any(greaterThan(g,vec2(.996))))return -1e3;
  return textureLod(landGrid,g,0.).g*8.+zvShelter.w;
 }
 // The grey sky lights a drop from everywhere, a street lamp only close by.
 vec3 lightAt(vec3 p){
  vec3 c=sky;
  for(int i=0;i<8;i++){vec3 v=lamps[i].xyz-p;float d2=dot(v,v);if(lamps[i].w>.001&&v.y>-.5)c+=vec3(1.,.74,.44)*lamps[i].w*(3.4/(1.6+d2))*smoothstep(-.5,.8,v.y);}
  return c;
 }
 vec3 seen(vec3 c){c*=expose;return pow(clamp(c/(1.+c)*1.06,0.,1.),vec3(.4545));}
`
const place=`
  vec3 p=mod(seed.xyz*box+drift*(.86+.28*seed.w)-eye,box)-.5*box+eye;
`
const fragmentHead=`
 uniform sampler2D zbuffer;uniform vec2 screen,planes;uniform float power;
 varying vec4 tint;varying vec2 at;varying float away;
 // Metres to the drawn city behind this pixel of the screen.
 float wall(){
  vec2 v=gl_FragCoord.xy/screen-.5;
  float z=textureLod(zbuffer,.5+v*(1.+.055*power*(dot(v,v)-.5)),0.).r;
  return planes.x/(1.-z*(1.-planes.x/planes.y));
 }
`

export function createFall(city,{renderer,energy,sky}){
 const {T,scene}=city
 const stage=new T.Scene(),size=new T.Vector2();stage.matrixWorldAutoUpdate=false
 const none={value:new T.Vector4()},frame=globalThis.zvRender||null
 const lamps={value:Array.from({length:8},()=>new T.Vector4())}
 const shared={eye:{value:new T.Vector3()},sky:{value:new T.Vector3(.5,.55,.6)},screen:{value:size},power:{value:0},near_:{value:.5},expose:{value:1},lamps,
  zvShelter:energy.shelter||none,landGrid:energy.land||{value:null},zbuffer:frame?.zbuffer||{value:null},planes:{value:new T.Vector2(.1,1e4)}}
 let rng=77231
 const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296}
 const quad=new T.PlaneGeometry(1,1)
 // Small devices draw fewer drops.
 const share=scene.userData.webBudget?.45:1
 function field(n,vertex,fragment,own,name){
  const g=new T.InstancedBufferGeometry();g.index=quad.index;g.setAttribute('position',quad.attributes.position)
  g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},random),4));g.instanceCount=Math.round(n*share)
  const m=new T.ShaderMaterial({name,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{...shared,...own},vertexShader:common+vertex,fragmentShader:fragmentHead+fragment})
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;mesh.name=name;stage.add(mesh)
  return mesh
 }
 const gone='gl_Position=vec4(2.,2.,2.,1.);tint=vec4(0.);at=vec2(0.);away=0.;'
 const rain=LAYERS.rain.map((l,i)=>({...l,mesh:field(l.n,`
  uniform vec3 fall;uniform float wide,opaque;
  void main(){
   ${gone}
   if(seed.w*.999>amount)return;
   ${place}
   if(roof(p.xz)>p.y+.1)return;
   float d=distance(p,eye);
   vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(p-fall,1.);
   float entry=max(near_,box*.105);
   if(-a.z<entry||-b.z<entry)return;
   vec4 ca=lens(projectionMatrix*a),cb=lens(projectionMatrix*b);
   vec2 dir=(cb.xy/cb.w-ca.xy/ca.w)*screen;
   float limit=clamp(screen.y*.014,8.,22.);
   dir*=min(1.,2.*limit/max(length(dir),.001));
   cb.xy=(ca.xy/ca.w+dir/screen)*cb.w;
   vec2 side=normalize(vec2(-dir.y,dir.x)+vec2(1e-5,0.));
   // Never thinner than a pixel: a thinner line gets fainter instead.
   vec4 c=position.y>0.?ca:cb;
   float px=wide*projectionMatrix[1][1]*screen.y*.5/c.w,w=clamp(px,1.,1.6);
   c.xy+=side*position.x*2.*w/screen*c.w;
   float fade=min(1.,px/w*1.25)*(1.-smoothstep(box*.36,box*.5,d))*smoothstep(entry,entry*1.55,d);
   tint=vec4(seen(lightAt(p)*(.80+.5*seed.w)),opaque*fade);at=position.xy*2.;away=-a.z;gl_Position=c;gl_Position.z=0.;
  }`,`
  void main(){
   if(tint.a<.003||away>wall())discard;
   gl_FragColor=vec4(tint.rgb,tint.a*(1.-at.x*at.x)*(1.-at.y*at.y*at.y*at.y));
  }`,{box:{value:l.box},drift:{value:new T.Vector3()},fall:{value:new T.Vector3()},amount:{value:0},wide:{value:l.wide},opaque:{value:l.a}},'Rain '+i)}))
 const splash=field(SPLASH.n,`
  uniform float time;
  void main(){
   ${gone}
   if(seed.w*.999>amount)return;
   // Each place is hit again and again, every time somewhere else.
   float beat=time*(2.6+1.3*seed.w)+seed.z*7.,k=floor(beat),t=beat-k;
   vec2 q=fract(seed.xy+fract(vec2(k*.754877,k*.569840)));
   vec3 p=vec3(mod(q*box-eye.xz,box)-.5*box+eye.xz,0.).xzy;
   p.y=roof(p.xz);
   if(p.y<-900.||p.y>eye.y+3.)return;
   float d=distance(p,eye);
   float r=(.008+.016*seed.z)*(.35+t),h=(.007+.016*seed.w)*sin(3.1416*min(1.,t*1.15));
   vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
   vec4 v=viewMatrix*vec4(p+right*position.x*2.*r+vec3(0.,(position.y+.5)*h+.006,0.),1.);
   if(-v.z<near_)return;
   gl_Position=lens(projectionMatrix*v);gl_Position.z=0.;
   float px=h*projectionMatrix[1][1]*screen.y*.5/-v.z;
   tint=vec4(seen(lightAt(p)*1.15),.5*(1.-t)*min(1.,px*.4)*(1.-smoothstep(box*.32,box*.5,d)));at=vec2(position.x*2.,position.y+.5);away=-v.z-.05;
  }`,`
  void main(){
   if(tint.a<.003||away>wall())discard;
   // A thin crown: walls lean outwards, drops leave the rim.
   float x=abs(at.x)-.52-.30*at.y,rim=exp(-x*x*46.)*(1.-at.y*at.y),spray=exp(-at.x*at.x*5.-at.y*4.);
   float a=max(rim*.8,spray*.55);
   gl_FragColor=vec4(tint.rgb,tint.a*a);
  }`,{box:{value:SPLASH.box},drift:{value:new T.Vector3()},amount:{value:0},time:{value:0}},'Rain splashes')
 const snow=LAYERS.snow.map((l,i)=>({...l,mesh:field(l.n,`
  uniform float wide,opaque,time;
  void main(){
   ${gone}
   if(seed.w*.999>amount)return;
   ${place}
   p+=vec3(sin(time*.9+seed.x*40.)+.4*sin(time*2.3+seed.z*70.),.3*sin(time*1.7+seed.y*50.),cos(time*.8+seed.z*40.))*(.10+.16*seed.w);
   if(roof(p.xz)>p.y+.05)return;
   float d=distance(p,eye);
   vec4 v=viewMatrix*vec4(p,1.);
   if(-v.z<near_)return;
   vec4 c=lens(projectionMatrix*v);
   float r=wide*(.45+.75*fract(seed.w*9.7)),px=r*projectionMatrix[1][1]*screen.y*.5/c.w,w=max(px,1.0);
   c.xy+=position.xy*2.*w*1.6/screen*2.*c.w*.5;
   float fade=min(1.,px*px/(w*w)*1.5)*smoothstep(box*.5,box*.36,d)*smoothstep(near_,near_*2.4,d);
   vec3 lit=seen(lightAt(p)*1.25);
   // A flake that no lamp reaches is not seen at night, it is no dark speck.
   tint=vec4(lit,opaque*fade*smoothstep(.10,.42,max(lit.r,lit.b)));at=position.xy*2.;away=-v.z;gl_Position=c;gl_Position.z=0.;
  }`,`
  void main(){
   if(tint.a<.003||away>wall())discard;
   gl_FragColor=vec4(tint.rgb,tint.a*smoothstep(1.,.25,length(at)));
  }`,{box:{value:l.box},drift:{value:new T.Vector3()},amount:{value:0},wide:{value:l.wide},opaque:{value:l.a},time:{value:0}},'Snow '+i)}))
 // ---- halos ----
 const HALOS=48,at=new Float32Array(HALOS*4),hue=new Float32Array(HALOS*3)
 const halo=field(HALOS,`
  attribute vec4 lampAt;attribute vec3 lampHue;uniform float haze;
  void main(){
   ${gone}
   vec3 p=lampAt.xyz;float d=distance(p,eye),r=lampAt.w;
   float top=roof(p.xz);
   if(r<=0.||amount<=.002||top>p.y+2.6)return;
   vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*2.*r;
   if(-v.z<near_)return;
   gl_Position=lens(projectionMatrix*v);gl_Position.z=0.;
   tint=vec4(lampHue*amount*exp(-d*d*haze*haze)*smoothstep(1.2,5.,d),1.);at=position.xy*2.;away=-v.z;
  }`,`
  void main(){
   float r2=dot(at,at);if(r2>1.)discard;
   float open=clamp((wall()-away)/1.4+.6,0.,1.);
   // Tight lens glow, with mist scattered mostly below the visor.
   float below=1.-smoothstep(-.26,.08,at.y);
   vec2 shaft=vec2(at.x/(.18+.47*max(0.,-at.y)),at.y+.16);
   float a=(exp(-r2*114.)*.46+exp(-r2*10.)*.065
     +below*exp(-dot(shaft,shaft)*3.1)*.17)*(1.-r2)*open;
   gl_FragColor=vec4(tint.rgb*a,1.);
  }`,{box:{value:1},amount:{value:0},haze:{value:0}},'Fog halos')
 halo.material.blending=T.CustomBlending;halo.material.blendSrc=T.OneMinusDstColorFactor;halo.material.blendDst=T.OneFactor
 const lampAt=new T.InstancedBufferAttribute(at,4).setUsage(T.DynamicDrawUsage),lampHue=new T.InstancedBufferAttribute(hue,3).setUsage(T.DynamicDrawUsage)
 halo.geometry.setAttribute('lampAt',lampAt);halo.geometry.setAttribute('lampHue',lampHue)
 // ---- spray behind wheels ----
 const CARS=8,wheel={value:Array.from({length:CARS},()=>new T.Vector4())},run={value:Array.from({length:CARS},()=>new T.Vector4())},known=new WeakMap()
 const spray=field(CARS*46,`
  uniform vec4 wheel[${CARS}],run[${CARS}];uniform float time;
  void main(){
   ${gone}
   int i=int(seed.x*${CARS}.*.9999);vec4 w=wheel[i],r=run[i];
   if(w.w<=.01)return;
   // A puff leaves a tyre, hangs back in the wind of the car, rises and spreads.
   float beat=time*(1.5+.5*seed.w)+seed.z*9.,t=fract(beat),k=fract(floor(beat)*.618+seed.y),side=seed.y>.5?1.:-1.;
   vec2 dir=r.xy,right=vec2(-dir.y,dir.x);
   vec3 p=w.xyz;p.xz+=right*side*(.74+(k-.5)*.35)-dir*(1.5*step(.35,k)-1.2*step(k,.35)+t*(.55+.55*seed.w)*r.z*.55);
   p.y+=.10+t*(.40+.75*k)*min(1.4,r.z*.09);
   vec4 v=viewMatrix*vec4(p,1.);float size=(.13+.62*t)*(.7+.6*k)*min(1.35,.4+r.z*.06);v.xy+=position.xy*2.*size;
   if(-v.z<near_)return;
   gl_Position=lens(projectionMatrix*v);gl_Position.z=0.;
   tint=vec4(seen(lightAt(p)*1.05),.15*w.w*(1.-t)*smoothstep(0.,.10,t)*smoothstep(75.,45.,-v.z)*smoothstep(near_,near_*2.5,-v.z));at=position.xy*2.;away=-v.z;
  }`,`
  void main(){
   float r2=dot(at,at);if(r2>1.||tint.a<.002)discard;
   gl_FragColor=vec4(tint.rgb,tint.a*(1.-r2)*(1.-r2)*clamp((wall()-away)/.5+.35,0.,1.));
  }`,{box:{value:1},amount:{value:0},time:{value:0},wheel,run},'Wheel spray')
 let spraying=0
 function gatherSpray(dt,wet){
  const m=scene.userData.motionSources,list=m?[m.player,...(m.traffic||[])]:[],c=cam.position,near=[]
  for(const o of list){
   if(!o||o===m.player&&!o.visible)continue
   const q=o.position||{x:o.x,y:o.renderY,z:o.z};if(!Number.isFinite(q.x+q.y+q.z))continue
   const old=known.get(o)||{x:q.x,z:q.z,vx:0,vz:0};known.set(o,old)
   const vx=(q.x-old.x)/dt,vz=(q.z-old.z)/dt,e=1-Math.exp(-dt*6);old.x=q.x;old.z=q.z
   if(Math.hypot(vx,vz)>60){old.vx=old.vz=0;continue}
   old.vx+=(vx-old.vx)*e;old.vz+=(vz-old.vz)*e
   const speed=Math.hypot(old.vx,old.vz),d=(q.x-c.x)**2+(q.z-c.z)**2
   if(speed>3.5&&d<75**2)near.push([d,q,old,speed])
  }
  near.sort((a,b)=>a[0]-b[0])
  for(let i=0;i<CARS;i++){
   const n=near[i];if(!n){wheel.value[i].w=0;continue}
   const [,q,o,speed]=n
   wheel.value[i].set(q.x,q.y,q.z,wet*Math.min(1,(speed-3.5)/9));run.value[i].set(o.vx/speed,o.vz/speed,speed,0)
  }
  spray.material.uniforms.time.value=now;spray.visible=near.length>0;return near.length
 }
 let seenAt=[1e9,1e9],seenCount=-1
 function gatherHalos(x,z){
  const list=scene.userData.fixtures||[]
  if(list.length===seenCount&&Math.hypot(x-seenAt[0],z-seenAt[1])<8)return
  seenCount=list.length;seenAt=[x,z]
  // Lamps with a minimum burn by day: they are the ones inside rooms.
  const close=list.filter(l=>!(l.minimum>0)&&Math.abs(l.x-x)<95&&Math.abs(l.z-z)<95).map(l=>[(l.x-x)**2+(l.z-z)**2,l]).sort((a,b)=>a[0]-b[0]).slice(0,HALOS)
  at.fill(0)
  close.forEach(([,l],i)=>{const m=Math.max(l.r,l.g,l.b,1e-6);at.set([l.x,l.y,l.z,Math.min(3.4,1.3+.22*l.radius)],i*4);hue.set([l.r/m,l.g/m,l.b/m].map(v=>v**.6),i*3)})
  halo.geometry.instanceCount=Math.max(1,close.length);lampAt.needsUpdate=lampHue.needsUpdate=true
 }
 let now=0,cam=null,active=false,direction=2.802,rainy=0,snowy=0,misty=0
 return {
  get active(){return active},
  tick(dt,view,values){
   cam=view.cam||cam;rainy=values.rain;snowy=values.flakes||0
   // From a flight one looks down on the clouds of drops, nobody sees single ones.
   active=!!cam&&!!frame&&(view.alt||0)<70&&Math.max(rainy,snowy,misty=values.fog>.05?values.fog*(energy.night?.value||0)*(1-(view.inside||0)):0,spraying=(view.inside||0)<.5?Math.max(0,values.wet-.18)/.82:0)>.01
   if(!active)return
   dt=Math.min(dt,.1);now+=dt;direction+=dt*.03*Math.sin(now*.07)
   const gust=values.wind*(.75+.35*Math.sin(now*.41)+.2*Math.sin(now*1.13)),wx=Math.cos(direction),wz=Math.sin(direction)
   for(const l of rain){
    const u=l.mesh.material.uniforms,slip=2.7*gust
    // The factor of place() makes some drops faster. One period per box keeps numbers small.
    u.drift.value.x+=wx*slip*dt;u.drift.value.z+=wz*slip*dt;u.drift.value.y-=l.speed*dt
    u.fall.value.set(wx*slip,-l.speed,wz*slip).multiplyScalar(l.long/l.speed)
    if(u.drift.value.y<-2e4)u.drift.value.set(0,0,0)
    u.amount.value=rainy;l.mesh.visible=rainy>.01
   }
   splash.material.uniforms.amount.value=rainy;splash.material.uniforms.time.value=now;splash.visible=rainy>.01&&shared.zvShelter.value.z>0
   for(const l of snow){
    const u=l.mesh.material.uniforms
    u.drift.value.x+=wx*1.5*gust*dt;u.drift.value.z+=wz*1.5*gust*dt;u.drift.value.y-=l.speed*dt
    u.amount.value=snowy;u.time.value=now;l.mesh.visible=snowy>.01
   }
   spray.visible=false;if(spraying>.01)gatherSpray(Math.max(dt,1e-3),spraying)
   halo.visible=misty>.01
   if(halo.visible){gatherHalos(cam.position.x,cam.position.z);halo.material.uniforms.amount.value=Math.min(1,misty*1.05);halo.material.uniforms.haze.value=scene.userData.weather?.haze||0}
   shared.near_.value=view.driving?2.6:.45
  },
  draw(){
   if(!active||!(frame.power.value>=0)||!frame.zbuffer.value)return
   renderer.getDrawingBufferSize(size)
   shared.eye.value.copy(cam.position);shared.power.value=frame.power.value;shared.planes.value.set(cam.near,cam.far)
   shared.expose.value=frame.light.value
   const s=scene.userData.lightState,fog=scene.fog.color,n=s?s[17]:0
   if(s)shared.sky.value.set(...[0,1,2].map(i=>s[24+i]*.30+[fog.r,fog.g,fog.b][i]*.25+n*[.010,.011,.013][i]))
   const heads=scene.userData.streetEmitters||[]
   lamps.value.forEach((v,i)=>heads[i]?v.copy(heads[i]):v.set(0,0,0,0))
   const {autoClear,shadowMap}=renderer,target=renderer.getRenderTarget(),wanted=shadowMap.needsUpdate,auto=shadowMap.autoUpdate
   renderer.autoClear=false;shadowMap.needsUpdate=shadowMap.autoUpdate=false
   try{renderer.setRenderTarget(null);renderer.render(stage,cam)}
   finally{renderer.setRenderTarget(target);renderer.autoClear=autoClear;shadowMap.needsUpdate=wanted;shadowMap.autoUpdate=auto}
  },
  stage
 }
}
