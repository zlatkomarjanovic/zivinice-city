// Curved glass over the live render target. All spatial dimensions in CSS pixels.
uniform vec2 glassView;
uniform vec4 glassBox[5];
vec3 liquid(vec3 base,sampler2D src,vec2 uv,vec2 st){
 vec2 pt=vec2(st.x,1.-st.y)*glassView;
 for(int i=0;i<5;i++){
  vec4 b=glassBox[i];
  vec2 q=pt-b.xy;
  if(b.w<1.||any(greaterThan(abs(q),b.zw+1.)))continue;
  float r=min(b.z,b.w);
  vec2 n=vec2(q.x-clamp(q.x,r-b.z,b.z-r),q.y);
  float inset=r-length(n);
  if(inset<-.5)continue;
  vec2 N=n/max(.001,length(n));
  float rim=1.-smoothstep(0.,.74*r,inset);
  vec2 dx=1./glassView;
  vec2 axis=vec2(1.,-1.)*N;
  vec2 p=uv-(axis*(.64*r*rim)+vec2(q.x,-q.y)*.082)*dx;
  vec2 split=axis*dx*rim*1.16;
  vec3 val=vec3(textureLod(src,p+split,0.).r,textureLod(src,p,0.).g,textureLod(src,p-split,0.).b)*2.;
  vec2 tap=vec2(.87,.5);
  for(int j=0;j<6;j++){
   val+=textureLod(src,p+dx*tap*(.93+float(j)*.32),0.).rgb;
   tap=mat2(-.737,.676,-.676,-.737)*tap;
  }
  val*=.125;
  val/=max(1.,max(val.r,max(val.g,val.b)));
  float glint=pow(abs(dot(N,vec2(-.61,-.7924))),5.);
  vec3 lens=mix(val,base,.18)*(vec3(.77,.84,.88)-.12*rim);
  lens+=vec3(.37,.39,.42)*glint*exp(-abs(inset-.66)*1.47);
  lens+=vec3(.031,.036,.042)*smoothstep(.1,.99,-N.y)*rim;
  return mix(base,lens,smoothstep(-.5,.65,inset));
 }
 return base;
}
