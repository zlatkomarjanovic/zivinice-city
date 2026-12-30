// Continuous room per street frontage. At a moving viewpoint, intersect
// the view ray with the floor, ceiling, counters and rear display wall.
// Shop fittings are illustrative. No tenant photos or copied ads.
export function showroom(T,root,box,start,end,base,pharmacy){
 const [x,z]=start,dx=end[0]-x,dz=end[1]-z,a=Math.atan2(dz,dx)
 const C=Math.cos(a),S=Math.sin(a),len=Math.hypot(dx,dz)
 const pos=(u,v,h)=>[x+C*u-S*v,base+h,z+S*u+C*v]
 const part=(u,v,h,w,d,y,c,m='solid')=>{
  const [xx,yy,zz]=pos(u,v,h);box(xx,zz,yy,w,d,y,a,c,m)
 }
 const glass=new T.MeshStandardMaterial({color:0x192024,roughness:.109,metalness:.45,envMapIntensity:1.35})
 glass.customProgramCacheKey=()=>'showcase006'
 glass.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{basis:{value:new T.Vector2(C,S)},roomSize:{value:len-.34},rx:{value:+pharmacy}})
  s.vertexShader='varying vec3 ray;varying vec2 panel;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
    panel=uv;`)
  s.fragmentShader=`
   varying vec3 ray;
   varying vec2 panel;
   uniform vec2 basis;
   uniform float rx,roomSize;
   float seed(vec2 p){
    vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
   }
   vec3 shelf(vec2 p,vec3 brand){
    vec2 cell=p*vec2(mix(4.6,7.8,rx),3.14);
    vec2 f=fract(cell);
    float n=seed(floor(cell));
    vec3 product=mix(vec3(.54,.52,.44),mix(brand,vec3(.048,.14,.19),n),step(.45,n));
    vec3 wall=vec3(.17,.157,.132)*(.82+.18*sin(p.x*3.91));
    if(f.y<.08)return vec3(.32,.305,.28);
    if(f.y>.95)return vec3(.086,.065,.052);
    if(f.x>.073&&f.x<.73+.15*n&&f.y<.49+n*.47){
     wall=product*(.63+.37*step(.18,f.x));
     if(abs(f.y-.365)<.064)wall=vec3(.78,.71,.57);
    }
    if(fract(p.x*.708)<.023)wall=vec3(.055,.042,.035);
    return wall;
   }
   vec3 interior(){
    vec3 view=normalize(ray);
    vec2 slope=vec2(dot(view.xz,basis),view.y)/max(.01,dot(view.xz,vec2(basis.y,-basis.x)));
    vec2 p=panel*vec2(roomSize,2.39)+vec2(0.,.16);
    float t=4.55;
    if(abs(slope.y)>.0001)t=min(t,((slope.y>0.?2.59:0.)-p.y)/slope.y);
    if(abs(slope.x)>.0001)t=min(t,((slope.x>0.?roomSize:0.)-p.x)/slope.x);
    vec2 farP=p+slope*t;
    vec3 brand=mix(vec3(.48,.018,.023),vec3(.007,.33,.157),rx);
    bool side=farP.x<.005||farP.x>roomSize-.005;
    vec3 col=vec3(.27,.241,.198);
    if(farP.y>2.58){
     vec2 f=fract(vec2(farP.x*.75,t*.84));
     col*=.72+.25*step(.025,min(f.x,f.y));
     if(abs(f.x-.5)<.31&&abs(f.y-.5)<.092)col=vec3(2.7,2.43,2.14);
    }else if(farP.y<.01){
     vec2 f=fract(vec2(farP.x,t)*1.5);
     col*=.21+.23*step(.021,min(f.x,f.y))+.2*seed(floor(vec2(farP.x,t)*1.5));
    }else{
     float u=side?t:farP.x;
     col=shelf(vec2(u,farP.y),brand);
     if(farP.y>2.22)col=brand;
     if(abs(farP.y-2.2)<.023)col=vec3(1.61,1.38,1.05);
     if(side)col*=.58;
    }
    for(int i=0;i<2;i++){
     float d=i==0?2.65:.93;
     vec2 q=p+slope*d;
     if(d>t)continue;
     vec2 f=vec2(fract(q.x*.293+float(i)*.24),q.y);
     if(f.x<.075||f.x>.85)continue;
     if(f.y<.96){
      col=mix(vec3(.235,.221,.196),brand,step(.81,f.y));
      if(f.y<.15||f.x<.088)col*=.32;
      if(f.y>.903)col=vec3(.71,.68,.6);
      if(f.y<.72&&fract(q.x*2.)<.016)col*=.31;
     }else if(f.y<1.38&&f.x>.16&&f.x<.28){
      col=f.y<1.11?vec3(.07):vec3(.014,.021,.027);
     }else if(f.y<1.174&&f.x>.36&&f.x<.78&&fract(q.x*3.2)<.41){
      col=rx>.5?vec3(.6,.6,.51):vec3(.036,.065,.073);
     }
    }
    float trim=smoothstep(0.,.21,min(min(p.x,roomSize-p.x),min(2.59-p.y,p.y)));
    return col*vec3(.79,.85,.9)*(.48+.52*trim)*(.28+.56*pow(clamp(1.-abs(panel.y-.58),0.,1.),2.))/(1.+dot(slope,slope)*.14);
   }
  `+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=interior();')
 }
 const shop=new T.Mesh(new T.PlaneGeometry(len-.34,2.39),glass)
 shop.position.set(...pos(len*.5,.259,1.505));shop.rotation.y=-a;shop.receiveShadow=true;root.add(shop)
 const bays=pharmacy?7:10,step=(len-.34)/bays
 const brand=pharmacy?0x007748:0xb62435
 for(let i=0;i<bays;i++){
  const u=.17+(i+.5)*step
  part(u,.316,.289,step,.18,.036,0xb9b6ae,'steel')
  part(u,.34,3.51,step,.09,.045,0x858586,'steel')
  part(u-step*.5,.317,.27,.026,.03,2.43,0x666862,'steel')
  part(u,.412,2.713,.54,.05,.029,0xfbf0d6)
  if(i===(pharmacy?1:5)){
   for(const s of [-1,1]){
    part(u+s*step*.457,.365,.19,.092,.186,2.51,0xadb0ae,'steel')
    part(u+s*.14,.451,.863,.031,.042,.86,0xc7c6bc,'steel')
    for(const y of [.902,1.68])part(u+s*.14,.361,y,.038,.147,.029,0x55585b,'steel')
   }
   part(u,.346,2.441,step-.06,.152,.194,0x303436)
   part(u,.423,2.49,.26,.058,.104,0x151c22)
   part(u,.303,.27,.043,.058,2.2,0xd8d9d2,'steel')
  }else if(!(i%3)){
   // Replace draft text bars with miniature product displays.
   part(u,.337,.708,.711,.019,1.165,pharmacy?0xf5f0ec:0x9b142d)
   part(u,.349,1.792,.711,.011,.057,brand)
   if(pharmacy){
    part(u,.352,1.01,.148,.018,.52,brand)
    part(u,.352,1.193,.526,.018,.148,brand)
   }else{
    for(const [k,c] of [0xb6a6b9,0x292b32].entries()){
     const x=u-.102+k*.202,y=.906+.167*k
     part(x,.352+k*.027,y,.298,.025,.599,c)
     part(x,.367+k*.027,y+.052,.251,.01,.51,k?0x6487ac:0x39323c)
     if(k)for(let j=0;j<6;j++)part(x,.398,y+.061+j*.071,.242,.006,.064,[0x22204e,0x483b86,0x745ead,0x9c92e3,0xabc8f5,0xd4bed8][j])
    }
   }
  }
 }
 for(const u of [.07,len-.063]){
  part(u,.336,.11,.093,.112,3.51,0xe0ded1,'steel')
  part(u,.141,3.46,.116,.166,3.07,0x79736a,'steel')
  for(const y of [3.8,5.99])part(u,.15,y,.13,.194,.054,0x414447,'steel')
 }
}
