// Offline C++ ray-traced baked global illumination for the web build.
// This is a CPU ray tracer over a BVH, not real-time or hardware ray tracing.
// Output ../Assets/Street/daylight.dat holds two parts:
//  1. the fine central volume (768 x 384 x 6 probes, fixed-sun bounce)
//  2. a city-wide tiled tier: ambient-cube sky visibility plus a sun-bounce
//     basis for 8 sun directions along the summer sun path. Only visibility and
//     directional occlusion are stored; the runtime multiplies by the live sun
//     and sky colours so everything follows the time-of-day slider.
// Metres: X east, Y up, Z south. Compile with MSVC /O2 /openmp /std:c++20.
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <vector>
#include <string>
#include <stdexcept>
#include <omp.h>
using namespace std;
struct V{
 float x,y,z;
 float operator[](int i)const{return i?i==1?y:z:x;}
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float s)const{return {x*s,y*s,z*s};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1.f/sqrtf(max(1.e-20f,dot(*this))));}
};
enum{LEAF=1,GROUND=2};
struct Triangle{V a,e,f,albedo,c;int flags;};
vector<Triangle> tris;
struct Node{V lo,hi; int start,end,r=0,axis=0;};
vector<Node> nodes;
void tri(V a,V b,V c,V colour,int flags=0){
 V n=(b-a).cross(c-a);
 if(n.dot(n)>1.e-10f)tris.push_back({a,b-a,c-a,colour,(a+b+c)*(1.f/3),flags});
}
int split(int lo,int hi){
 int id=int(nodes.size());nodes.emplace_back();
 V mn{1e6f,1e6f,1e6f},mx=mn*(-1);
 for(int i=lo;i<hi;i++){
  auto& t=tris[i];
  for(V p:{t.a,t.a+t.e,t.a+t.f}){
   mn={min(mn.x,p.x),min(mn.y,p.y),min(mn.z,p.z)};
   mx={max(mx.x,p.x),max(mx.y,p.y),max(mx.z,p.z)};
  }
 }
 nodes[id].lo=mn;nodes[id].hi=mx;nodes[id].start=lo;nodes[id].end=hi;
 if(hi-lo>6){
  V d=mx-mn;int k=d.x>d.y?0:1;if(d.z>d[k])k=2;
  int mid=(lo+hi)/2;
  nth_element(tris.begin()+lo,tris.begin()+mid,tris.begin()+hi,[=](auto& a,auto& b){return a.c[k]<b.c[k];});
  split(lo,mid);int r=split(mid,hi);nodes[id].r=r;nodes[id].axis=k;
 }
 return id;
}
// opt bit0: any hit. bit1: ignore ground-like triangles (terrain, road surfaces).
// rs: random state for stochastic canopy transparency; null makes canopies invisible.
constexpr float LEAF_OPACITY=.42f;
inline float rand01(uint32_t& s){s=1664525*s+1013904223;return float(s>>8)*(1.f/16777216);}
int trace(V origin,V dir,float& best,int opt=0,uint32_t* rs=nullptr){
 int stack[64],top=1,hit=-1;stack[0]=0;
 V inv={1/(dir.x+1.e-18f),1/(dir.y+1.e-18f),1/(dir.z+1.e-18f)};
 while(top){
  int id=stack[--top];const auto& n=nodes[id];
  V a=(n.lo-origin)*inv,b=(n.hi-origin)*inv;
  float nearT=max(max(min(a.x,b.x),min(a.y,b.y)),max(0.f,min(a.z,b.z)));
  float farT=min(min(max(a.x,b.x),max(a.y,b.y)),min(best,max(a.z,b.z)));
  if(nearT>farT+1.e-4f)continue;
  if(n.r){int l=id+1,r=n.r;if(dir[n.axis]<0)swap(l,r);stack[top++]=r;stack[top++]=l;continue;}
  for(int i=n.start;i<n.end;i++){
   auto& t=tris[i];
   V p=dir.cross(t.f);float det=t.e.dot(p);if(fabsf(det)<1.e-8f)continue;
   V s=origin-t.a;float u=s.dot(p)/det;if(u<0||u>1)continue;
   V q=s.cross(t.e);float v=dir.dot(q)/det;if(v<0||u+v>1)continue;
   float h=t.f.dot(q)/det;
   if(h>.014f&&h<best){
    if(t.flags&LEAF){if(!rs||rand01(*rs)>LEAF_OPACITY)continue;}
    if((opt&2)&&(t.flags&GROUND))continue;
    best=h;hit=i;if(opt&1)return i;
   }
  }
 }
 return hit;
}
V linearRGB(int c){
 V a={float((c>>16)&255)/255,float((c>>8)&255)/255,float(c&255)/255};
 return a*a;
}
float elevation[421][421];
double Ground(double x,double z){
 double u=x*.05+210,v=z*.05+210;int i=int(u),j=int(v);u-=i;v-=j;
 return (elevation[j][i]*(1-u)+elevation[j][i+1]*u)*(1-v)+(elevation[j+1][i]*(1-u)+elevation[j+1][i+1]*u)*v;
}
// The facade recipes are shared with Unreal. Exclude the old box trees and lamps.
using uint32=uint32_t;using TCHAR=char;
#define TEXT(x) x
struct FMath{
 static double Cos(double a){return cos(a);}static double Sin(double a){return sin(a);}
 static double Sqrt(double a){return sqrt(a);}static double Atan(double a){return atan(a);}
 static double Atan2(double a,double b){return atan2(a,b);}
};
struct FVector2D{
 double X,Y;
 double Size()const{return hypot(X,Y);}
 FVector2D operator+(FVector2D b)const{return {X+b.X,Y+b.Y};}
 FVector2D operator-(FVector2D b)const{return {X-b.X,Y-b.Y};}
 FVector2D operator*(double d)const{return {X*d,Y*d};}
 FVector2D operator/(double d)const{return {X/d,Y/d};}
};
FVector2D Right2(FVector2D v){return {-v.Y,v.X};}
ofstream shops;
void Box(double x,double z,double y,double w,double d,double h,double rot,uint32 c){
 shops<<"["<<x<<","<<z<<","<<y<<","<<w<<","<<d<<","<<h<<","<<rot<<","<<c<<"],\n";
 if(max(w*d,max(w*h,d*h))<.036)return;
 V pts[8],colour=linearRGB(c);
 for(int i=0;i<8;i++){
  double a=(i&1?.5:-.5)*w,b=(i&2?.5:-.5)*d;
  pts[i]={float(x+a*cos(rot)-b*sin(rot)),float(y+(i&4?h:0.)),float(z+a*sin(rot)+b*cos(rot))};
 }
 for(auto face:{"0123","4567","0145","2367","0246","1357"}){
  auto v=[&](int i){return pts[face[i]-'0'];};
  tri(v(0),v(1),v(2),colour);tri(v(2),v(1),v(3),colour);
 }
}
void Sign(double x,double z,double y,double r,double h,uint32 c,const char* label){
 shops<<"["<<x<<","<<z<<","<<y<<","<<r<<","<<h<<","<<c<<",\""<<label<<"\"],\n";
}
void detail(){
#include "Unreal/Source/Zivinice/Frontages.inl"
#include "WestWeb.inl"
#include "Unreal/Source/Zivinice/Junction.inl"
}
constexpr int W=768,H=384,L6=6;
const V sun=V{475,465,355}.unit();
struct Probe{V bounce; float sky;};
vector<Probe> light(W*H*L6);
void solve(int z,int layer){
 for(int x=0;x<W;x++){
  float X=-248+(x+.5f)*.625f,Z=-395+(z+.5f)*.625f;
  float heights[]={.43f,1.68f,4.25f,8.5f,15.f,25.f};
  V p={X,float(Ground(X,Z))+heights[layer],Z};
  V total{};float sky=0;const int N=(X>12&&X<215&&Z< -225)?96:28;
  uint32 seed=uint32(17+x*4099+z*5107+layer*2311)*2654435761u;
  auto rnd=[&](){seed=1664525*seed+1013904223;return float(seed>>8)*(1.f/16777216);};
  const float shift=6.28318f*rnd();
  for(int j=0;j<N;j++){
   float v=(j+.5f)*2/N-1,t=shift+j*2.399963f,r=sqrtf(1-v*v);
   V dir{r*cosf(t),v,r*sinf(t)};
   float range=60.f;int id=trace(p,dir,range);
   if(id<0){if(dir.y>0)sky+=2;continue;}
   auto& hit=tris[id];V n=hit.e.cross(hit.f).unit();if(n.dot(dir)>0)n=n*(-1);
   V q=p+dir*range+n*.038f;
   float nl=n.dot(sun);
   float limit=95.f;
   V value=hit.albedo*(.048f+.054f*max(0.f,n.y));
   if(nl>0&&trace(q,sun,limit,1)<0)value=value+hit.albedo*V{1,.826f,.64f}*(nl*1.68f);
   // A second diffuse hit accounts for light from the other side of the street.
   if(j%3==0){
    V nd=(n+V{rnd()*2-1,rnd()*2-1,rnd()*2-1}.unit()).unit();
    limit=22.f;int b=trace(q,nd,limit);
    if(b>=0){
     auto& t2=tris[b];V n2=t2.e.cross(t2.f).unit();if(n2.dot(nd)>0)n2=n2*(-1);
     V q2=q+nd*limit+n2*.04f;limit=70;
     if(n2.dot(sun)>0&&trace(q2,sun,limit,1)<0)value=value+hit.albedo*t2.albedo*V{1,.826f,.64f}*(n2.dot(sun)*2.1f);
    }
   }
   total=total+value*(1/(1+.036f*range));
  }
  light[(layer*H+z)*W+x]={total*(1.f/N),sky/N};
 }
}
// ---------------------------------------------------------------------------
// Part 2. City-wide tiled tier.
// ---------------------------------------------------------------------------
constexpr int TILE=64,N1=16,N2=8,LV=3,K=8;
constexpr double OX=-4096,OZ=-3072;
constexpr int TW=128,TH=96;
constexpr int G1W=TW*N1,G1H=TH*N1,G2W=TW*N2,G2H=TH*N2;
const float LVH[LV]={.7f,3.f,8.5f};
const V AX[6]={{1,0,0},{-1,0,0},{0,0,1},{0,0,-1},{0,1,0},{0,-1,0}};
V sunBin[K];
vector<uint8_t> occ(TW*TH,0);
vector<uint8_t> g1a,g1b,g2,v1,v2; // dense work arrays, [layer][z][x][ch]

bool solidAt(V p){
 // Parity of surface crossings. Open air is even. Ground-like surfaces are ignored.
 auto crossings=[&](V dir,float range){
  int n=0;V o=p;float left=range;
  for(int i=0;i<14;i++){
   float t=left;int id=trace(o,dir,t,2);
   if(id<0)break;
   n++;o=o+dir*(t+.03f);left-=t+.03f;if(left<=0)break;
  }
  return n;
 };
 if(!(crossings({0,1,0},90)&1))return false;
 int odd=0;
 for(V d:{V{1,0,0},V{-1,0,0},V{0,0,1},V{0,0,-1}})odd+=crossings(d,100)&1;
 return odd>=3;
}
inline V fib(int j,int N,float shift){
 float v=(j+.5f)*2/N-1,t=shift+j*2.399963f,r=sqrtf(max(0.f,1-v*v));
 return {r*cosf(t),v,r*sinf(t)};
}
inline uint8_t byteOf(float v){return uint8_t(clamp(v,0.f,1.f)*255+.5f);}
void cellG1(int gx,int gz,int lv){
 double X=OX+(gx+.5)*(TILE/double(N1)),Z=OZ+(gz+.5)*(TILE/double(N1));
 V p={float(X),float(Ground(X,Z))+LVH[lv],float(Z)};
 size_t at=(((size_t)lv*G1H+gz)*G1W+gx);
 if(solidAt(p)){v1[at]=0;return;}
 const int N=(X>12&&X<215&&Z> -545&&Z< -225)?256:96;
 uint32_t rs=uint32_t(gx*73856093u^gz*19349663u^lv*83492791u)*2654435761u+7;
 float shift=6.28318f*rand01(rs);
 float num[6]={},den[6]={};V tint{0,0,0};float tw=0;
 for(int j=0;j<N;j++){
  V d=fib(j,N,shift);
  float range=150;int id=trace(p,d,range,0,&rs);
  float vs=0,vd=1;
  if(id<0)vs=d.y>-.02f?1.f:0.f;
  else{
   auto& h=tris[id];V n=h.e.cross(h.f).unit();if(n.dot(d)>0)n=n*(-1);
   vd=n.y>.5f?1.f:0.f;
   if(range<60){float w=1/(1+.05f*range);tint=tint+h.albedo*w;tw+=w;}
  }
  for(int a=0;a<6;a++){float w=max(0.f,d.dot(AX[a]));num[a]+=w*(a==5?vd:vs);den[a]+=w;}
 }
 float vis[6];for(int a=0;a<6;a++)vis[a]=num[a]/max(1.e-6f,den[a]);
 float tr=.5f,tb=.5f;
 if(tw>0){tint=tint*(1/tw);float g=max(1.e-4f,tint.y);tr=clamp(tint.x/g*.5f,0.f,1.f);tb=clamp(tint.z/g*.5f,0.f,1.f);}
 uint8_t* a=&g1a[at*4];uint8_t* b=&g1b[at*4];
 a[0]=byteOf(vis[0]);a[1]=byteOf(vis[1]);a[2]=byteOf(vis[2]);a[3]=byteOf(vis[3]);
 b[0]=byteOf(vis[4]);b[1]=byteOf(vis[5]);b[2]=byteOf(tr);b[3]=byteOf(tb);
 v1[at]=1;
}
void cellG2(int gx,int gz,int lv){
 double X=OX+(gx+.5)*(TILE/double(N2)),Z=OZ+(gz+.5)*(TILE/double(N2));
 V p={float(X),float(Ground(X,Z))+LVH[lv],float(Z)};
 size_t at=(((size_t)lv*G2H+gz)*G2W+gx);
 if(solidAt(p)){v2[at]=0;return;}
 const int N=(X>12&&X<215&&Z> -545&&Z< -225)?256:96;
 uint32_t rs=uint32_t(gx*19349663u^gz*73856093u^lv*83492791u)*2246822519u+11;
 float shift=6.28318f*rand01(rs);
 float Q[K][5]={}; // 0 down, 1 +x, 2 -x, 3 +z, 4 -z
 for(int j=0;j<N;j++){
  V d=fib(j,N,shift);
  float range=45;int id=trace(p,d,range,0,&rs);
  if(id<0)continue;
  auto& h=tris[id];V n=h.e.cross(h.f).unit();if(n.dot(d)>0)n=n*(-1);
  V q=p+d*range+n*.05f;
  float A=h.albedo.dot({.2126f,.7152f,.0722f});
  float w[5]={max(0.f,-d.y),max(0.f,d.x),max(0.f,-d.x),max(0.f,d.z),max(0.f,-d.z)};
  for(int k=0;k<K;k++){
   float c=n.dot(sunBin[k]);if(c<=.02f)continue;
   float lim=140;if(trace(q,sunBin[k],lim,1,&rs)>=0)continue;
   float e=A*c;
   for(int a=0;a<5;a++)Q[k][a]+=e*w[a];
  }
 }
 for(int k=0;k<K;k++){
  float q[5];for(int a=0;a<5;a++)q[a]=Q[k][a]*(4.f/N);
  float m=(q[1]+q[2]+q[3]+q[4])*.25f,bx=(q[1]-q[2])*.5f,bz=(q[3]-q[4])*.5f;
  uint8_t* o=&g2[((((size_t)(k*LV+lv))*G2H+gz)*G2W+gx)*4];
  o[0]=byteOf(sqrtf(max(0.f,q[0])/1.2f));o[1]=byteOf(sqrtf(max(0.f,m)/1.2f));
  o[2]=byteOf(.5f+bx/1.2f);o[3]=byteOf(.5f+bz/1.2f);
 }
 v2[at]=1;
}
// Weighted blur on valid cells (x and z), then nearest-valid fill of solid cells.
void cleanup(vector<uint8_t>& data,vector<uint8_t>& valid,int Wd,int Hd,int cells,int groups){
 size_t layer=(size_t)Wd*Hd,stack=layer*LV;
 auto ok=[&](int x,int z){return x>=0&&z>=0&&x<Wd&&z<Hd&&occ[(z/cells)*TW+(x/cells)];};
 for(int axis=0;axis<2;axis++){
  vector<uint8_t> src=data;
  #pragma omp parallel for schedule(dynamic,2)
  for(int tz=0;tz<TH;tz++)for(int tx=0;tx<TW;tx++){
   if(!occ[tz*TW+tx])continue;
   for(int lv=0;lv<LV;lv++)for(int zz=0;zz<cells;zz++)for(int xx=0;xx<cells;xx++){
    int x=tx*cells+xx,z=tz*cells+zz;size_t c=(size_t)lv*layer+(size_t)z*Wd+x;
    if(!valid[c])continue;
    float ws=0;int nb[3]={-1,0,1};size_t idx[3];float wt[3];int cnt=0;
    for(int o:nb){
     int X=x+(axis==0?o:0),Z=z+(axis==1?o:0);
     if(!ok(X,Z))continue;size_t s=(size_t)lv*layer+(size_t)Z*Wd+X;
     if(!valid[s])continue;idx[cnt]=s;wt[cnt]=o?1.f:2.f;ws+=wt[cnt];cnt++;
    }
    for(int g=0;g<groups;g++)for(int ch=0;ch<4;ch++){
     float acc=0;for(int i=0;i<cnt;i++)acc+=wt[i]*src[((size_t)g*stack+idx[i])*4+ch];
     data[((size_t)g*stack+c)*4+ch]=uint8_t(acc/ws+.5f);
    }
   }
  }
 }
 vector<uint8_t> fresh(valid.size(),0);
 for(int pass=0;pass<40;pass++){
  long changed=0;
  #pragma omp parallel for schedule(dynamic,2) reduction(+:changed)
  for(int tz=0;tz<TH;tz++)for(int tx=0;tx<TW;tx++){
   if(!occ[tz*TW+tx])continue;
   for(int lv=0;lv<LV;lv++)for(int zz=0;zz<cells;zz++)for(int xx=0;xx<cells;xx++){
    int x=tx*cells+xx,z=tz*cells+zz;size_t c=(size_t)lv*layer+(size_t)z*Wd+x;
    if(valid[c])continue;
    size_t idx[6];int cnt=0;
    int d[6][3]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};
    for(auto& o:d){
     int X=x+o[0],Z=z+o[1],Lv=lv+o[2];
     if(Lv<0||Lv>=LV||!ok(X,Z))continue;
     size_t s=(size_t)Lv*layer+(size_t)Z*Wd+X;if(valid[s])idx[cnt++]=s;
    }
    if(!cnt)continue;
    for(int g=0;g<groups;g++)for(int ch=0;ch<4;ch++){
     int acc=0;for(int i=0;i<cnt;i++)acc+=data[((size_t)g*stack+idx[i])*4+ch];
     data[((size_t)g*stack+c)*4+ch]=uint8_t((acc+cnt/2)/cnt);
    }
    fresh[c]=1;changed++;
   }
  }
  for(size_t i=0;i<valid.size();i++)if(fresh[i]){valid[i]=1;fresh[i]=0;}
  if(!changed)break;
 }
}
// Quantise to 6 bits, then horizontal delta along x per channel so gzip finds runs.
uint8_t qs(uint8_t v,int step){return uint8_t(min(255,int(v/float(step)+.5f)*step));}
void emitTile(ofstream& out,const vector<uint8_t>& data,int Wd,int Hd,int tx,int tz,int cells,int layers,const int* steps){
 vector<uint8_t> row(cells*4);
 for(int l=0;l<layers;l++)for(int zz=0;zz<cells;zz++){
  int z=tz*cells+zz;
  for(int xx=0;xx<cells;xx++)for(int ch=0;ch<4;ch++){
   uint8_t v=data[(((size_t)l*Hd+z)*Wd+tx*cells+xx)*4+ch];row[xx*4+ch]=qs(v,steps[ch]);
  }
  for(int i=cells*4-1;i>=4;i--)row[i]=uint8_t(row[i]-row[i-4]);
  out.write((const char*)row.data(),row.size());
 }
}
int main(){
 using clk=chrono::steady_clock;auto t0=clk::now();
 auto lap=[&](const char* s){printf("[%6.1fs] %s\n",chrono::duration<double>(clk::now()-t0).count(),s);fflush(stdout);};
 ifstream meta("../Assets/Street/geometry.txt"),mesh("../Assets/Street/mesh.bin",ios::binary);
 if(!meta||!mesh)return 2;
 for(auto& row:elevation)for(float& g:row)meta>>g;
 int count,color,flag;
 while(meta>>count>>color>>flag){
  if(color<0){mesh.seekg(16LL*count,ios::cur);continue;}
  V rgb=linearRGB(color);
  for(int i=0;i<count;i+=3){
   V p[3];for(auto& v:p){int t[4];mesh.read((char*)t,16);v={t[0]*.001f,t[1]*.001f,t[2]*.001f};}
   tri(p[0],p[1],p[2],rgb,flag?GROUND:0);
  }
 }
 if(!mesh||tris.size()<1000)return 3;
 ifstream extra("../Assets/Street/prom-light.bin",ios::binary);
 if(!extra)return 6;
 float row[12];size_t first=tris.size();
 while(extra.read((char*)row,sizeof(row))){
  V p[4];for(int j=0;j<4;j++)p[j]={row[j*3],row[j*3+1],row[j*3+2]};
  tri(p[0],p[1],p[2],p[3]);
 }
 if(tris.size()-first<1000||extra.gcount()!=0)return 7;
 printf("Promenade and mosque %zu additional triangles\n",tris.size()-first);
 shops.open("../Assets/Street/details-next.json");shops.precision(9);shops<<"[\n";detail();shops<<"null]";shops.close();
 size_t solid=tris.size();
 // Tree canopies: icosahedra with stochastic opacity.
 {
  ifstream tf("../Assets/Street/trees.txt");double x,z,h;
  static const float t=(1+sqrtf(5.f))/2;
  const V iv[12]={{-1,t,0},{1,t,0},{-1,-t,0},{1,-t,0},{0,-1,t},{0,1,t},{0,-1,-t},{0,1,-t},{t,0,-1},{t,0,1},{-t,0,-1},{-t,0,1}};
  const int ix[20][3]={{0,11,5},{0,5,1},{0,1,7},{0,7,10},{0,10,11},{1,5,9},{5,11,4},{11,10,2},{10,7,6},{7,1,8},{3,9,4},{3,4,2},{3,2,6},{3,6,8},{3,8,9},{4,9,5},{2,4,11},{6,2,10},{8,6,7},{9,8,1}};
  V leafAlbedo=linearRGB(0x4f7a3c);
  while(tf>>x>>z>>h){
   float R=clamp(float(h)*.32f,1.2f,5.5f),cy=float(Ground(x,z)+h*.66);
   V c={float(x),cy,float(z)};
   for(auto& f:ix){
    V a=iv[f[0]].unit(),b=iv[f[1]].unit(),d=iv[f[2]].unit();
    auto P=[&](V u){return c+V{u.x*R,u.y*R*1.05f,u.z*R};};
    tri(P(a),P(b),P(d),leafAlbedo,LEAF);
   }
  }
 }
 printf("solid %zu, canopy %zu triangles\n",solid,tris.size()-solid);
 {ifstream uf("../Assets/Street/urban.txt");double x,z;
  while(uf>>x>>z){int tx=int((x-OX)/TILE),tz=int((z-OZ)/TILE);
   for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){int X=tx+a,Z=tz+b;if(X>=0&&Z>=0&&X<TW&&Z<TH)occ[Z*TW+X]=1;}}}
 vector<int> tiles;for(int i=0;i<TW*TH;i++)if(occ[i])tiles.push_back(i);
 if(tiles.empty())return 5;
 const double lat=44.45*M_PI/180,dec=18.*M_PI/180;
 const double has[K]={-100,-70,-42,-14,14,42,70,100};
 for(int k=0;k<K;k++){double ha=has[k]*M_PI/180;
  sunBin[k]=V{float(-sin(ha)*cos(dec)),float(sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(ha)),float(sin(lat)*cos(dec)*cos(ha)-cos(lat)*sin(dec))}.unit();}
 split(0,int(tris.size()));
 lap("BVH built");
 printf("Tracing %zu triangles, %zu tiles, %d fine probes\n",tris.size(),tiles.size(),W*H*L6);fflush(stdout);
 omp_set_num_threads(omp_get_max_threads());
 #pragma omp parallel for schedule(dynamic,2)
 for(int i=0;i<L6*H;i++)solve(i%H,i/H);
 lap("fine volume done");
 ofstream out("../Assets/Street/daylight-next.dat",ios::binary);
 auto byte=[&](float v){out.put(char(int(clamp(v,0.f,1.f)*255+.5f)));};
 for(int i=0;i<W*H*L6;i++){
  int x=i%W,z=(i/W)%H;
  V col{0,0,0};float sky=0,w=0;
  for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++){
   if(x+a<0||x+a>=W||z+b<0||z+b>=H)continue;
   auto& f=light[i+a+b*W];float k=1.f/(1+a*a+b*b+14*abs(f.sky-light[i].sky));
   sky+=f.sky*k;col=col+f.bounce*k;w+=k;
  }
  byte(col.x/w*2);byte(col.y/w*2);byte(col.z/w*2);byte(sky/w);
 }
 // City tier
 g1a.assign((size_t)G1W*G1H*LV*4,0);g1b=g1a;v1.assign((size_t)G1W*G1H*LV,0);
 g2.assign((size_t)G2W*G2H*LV*K*4,0);v2.assign((size_t)G2W*G2H*LV,0);
 int nt=int(tiles.size());
 #pragma omp parallel for schedule(dynamic,1)
 for(int i=0;i<nt*LV;i++){
  int t=tiles[i/LV],lv=i%LV,tx=t%TW,tz=t/TW;
  for(int zz=0;zz<N1;zz++)for(int xx=0;xx<N1;xx++)cellG1(tx*N1+xx,tz*N1+zz,lv);
 }
 lap("sky visibility tier done");
 #pragma omp parallel for schedule(dynamic,1)
 for(int i=0;i<nt*LV;i++){
  int t=tiles[i/LV],lv=i%LV,tx=t%TW,tz=t/TW;
  for(int zz=0;zz<N2;zz++)for(int xx=0;xx<N2;xx++)cellG2(tx*N2+xx,tz*N2+zz,lv);
 }
 lap("sun bounce tier done");
 {long a=0,b=0;for(int i=0;i<nt;i++){}for(uint8_t v:v1)a+=v;for(uint8_t v:v2)b+=v;printf("valid cells %ld / %ld\n",a,b);}
 {vector<uint8_t> vv=v1;cleanup(g1a,vv,G1W,G1H,N1,1);vv=v1;cleanup(g1b,vv,G1W,G1H,N1,1);}
 {vector<uint8_t> vv=v2;cleanup(g2,vv,G2W,G2H,N2,K);}
 lap("filtered");
 int SX=int(ceil(sqrt(double(nt)))),SY=(nt+SX-1)/SX;
 vector<int32_t> hdr(64,0);
 auto setf=[&](int i,float f){memcpy(&hdr[i],&f,4);};
 hdr[0]=0x31545a52;hdr[1]=TILE;hdr[2]=N1;hdr[3]=N2;hdr[4]=LV;hdr[5]=K;hdr[6]=int(OX);hdr[7]=int(OZ);hdr[8]=TW;hdr[9]=TH;hdr[10]=nt;hdr[11]=SX;hdr[12]=SY;
 for(int i=0;i<LV;i++)setf(16+i,LVH[i]);
 for(int k=0;k<K;k++){setf(24+k*3,sunBin[k].x);setf(25+k*3,sunBin[k].y);setf(26+k*3,sunBin[k].z);}
 out.write((const char*)hdr.data(),hdr.size()*4);
 out.write((const char*)occ.data(),occ.size());
 static const int sA[4]={8,8,8,8},sB[4]={8,8,32,32},sC[4]={16,16,16,16};
 for(int t:tiles)emitTile(out,g1a,G1W,G1H,t%TW,t/TW,N1,LV,sA);
 for(int t:tiles)emitTile(out,g1b,G1W,G1H,t%TW,t/TW,N1,LV,sB);
 for(int t:tiles)emitTile(out,g2,G2W,G2H,t%TW,t/TW,N2,LV*K,sC);
 lap("written");
 return out?0:4;
}
