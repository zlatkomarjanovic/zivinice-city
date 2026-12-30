// Cook, second half: the raw dump of bake.mjs becomes spatial tiles (ENGINE.md).
//   rustc --edition=2021 -O -C target-cpu=native tiles.rs -o tiles.exe
//   tiles <raw folder> <out folder> [--rays=64] [--threads=n] [--only=x0,z0,x1,z1] [--no-sky] [--no-split]
//         [--materials=file] [--plain=40000] [--plan] [--why]
// --plan lists the repeated objects and stops, --why shows which part sizes and materials
// the triangles of level 1 and 2 are spent on.
// Writes <out>/.raw/*.bin (uncompressed ZVT1 containers) and .raw/index.json.
// pack-tiles.mjs builds and runs this program, compresses the files and writes
// city.json. No crates. Every parallel step returns its results by position and no
// hash table is ever walked, so two runs give the same bytes.
//
// 1  read scene.json and geo.bin, material rules, repeated objects
// 2  world triangles into 128 m tiles by centroid, on a lattice of 1/256 m in x and
//    z and 1/1024 m in y that all tiles share
//    (soil under the live hills of fields.js stays out: the hills draw that ground)
// 3  per tile: drop collapsed and duplicate triangles, weld corners
// 4  one tree of boxes over all solid triangles, sky rays, extra vertices on large
//    ground and wall faces where the openness changes
// 5  level 0, prototypes and their rows
// 6  level 1: small parts go, copies become triangles of a coarse stand in, windows one
//    dark card, walls are cut again around their holes, the rest is simplified
// 7  level 2: every wall one flat shape without openings, roofs, roads and soil
mod simplify;
use simplify::{Corner,Soup};
use std::{cmp::Ordering as Cmp,collections::HashMap,env,fmt::Write as _,fs,hash::{BuildHasherDefault,Hasher},sync::{atomic::{AtomicUsize,Ordering},Mutex},thread,time::Instant};

const TILE:f64=128.;
const LX:f64=256.;           // lattice steps per metre, x and z
const YK:i32=4;              // y is this much finer
const LY:f64=LX*YK as f64;
type V=[f32;3];
type P=[i32;3];
#[inline]fn sub(a:V,b:V)->V{[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
#[inline]fn dot(a:V,b:V)->f32{a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
#[inline]fn cross(a:V,b:V)->V{[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
#[inline]fn unit(a:V)->V{let l=dot(a,a).sqrt();if l>1e-20{[a[0]/l,a[1]/l,a[2]/l]}else{[0.,1.,0.]}}
#[inline]fn mix(h:u64,v:u64)->u64{(h.rotate_left(26)^v).wrapping_mul(0x9e37_79b9_7f4a_7c15)}
#[inline]fn fin(h:u64)->u64{let h=(h^(h>>32)).wrapping_mul(0xd6e8_feb8_6659_fd93);h^(h>>32)}
#[inline]fn hash_p(p:P)->u64{fin(mix(mix(p[0] as u32 as u64,p[1] as u32 as u64),p[2] as u32 as u64))}
#[derive(Default)]struct Fast(u64);
impl Hasher for Fast{
 fn finish(&self)->u64{fin(self.0)}
 fn write(&mut self,b:&[u8]){for c in b{self.0=mix(self.0,*c as u64)}}
 fn write_u32(&mut self,v:u32){self.0=mix(self.0,v as u64)}
 fn write_u64(&mut self,v:u64){self.0=mix(self.0,v)}
 fn write_i32(&mut self,v:i32){self.0=mix(self.0,v as u32 as u64)}
 fn write_usize(&mut self,v:usize){self.0=mix(self.0,v as u64)}
}
type Map<K,T>=HashMap<K,T,BuildHasherDefault<Fast>>;
fn map<K,T>()->Map<K,T>{HashMap::with_hasher(BuildHasherDefault::default())}

// f(0..n) on all threads, results in order.
fn par<T:Send,F:Fn(usize)->T+Sync>(threads:usize,n:usize,f:F)->Vec<T>{
 let next=AtomicUsize::new(0);let mut out:Vec<Option<T>>=(0..n).map(|_|None).collect();
 let parts:Vec<Vec<(usize,T)>>=thread::scope(|s|{
  let hs:Vec<_>=(0..threads.min(n.max(1))).map(|_|s.spawn(||{let mut v=Vec::new();loop{let k=next.fetch_add(1,Ordering::Relaxed);if k>=n{break}v.push((k,f(k)))}v})).collect();
  hs.into_iter().map(|h|h.join().expect("worker")).collect()});
 for p in parts{for (k,v) in p{out[k]=Some(v)}}
 out.into_iter().map(|v|v.unwrap()).collect()
}

// ---- JSON -------------------------------------------------------------------
enum J{Null,Bool(bool),Num(f64),Str(String),Arr(Vec<J>),Obj(Vec<(String,J)>)}
static NULL:J=J::Null;
impl J{
 fn get(&self,k:&str)->&J{if let J::Obj(v)=self{for (n,x) in v{if n==k{return x}}}&NULL}
 fn arr(&self)->&[J]{if let J::Arr(v)=self{v}else{&[]}}
 fn num(&self)->Option<f64>{if let J::Num(v)=self{Some(*v)}else{None}}
 fn f(&self,d:f64)->f64{self.num().unwrap_or(d)}
 fn u(&self)->usize{self.f(0.) as usize}
 fn str(&self)->&str{if let J::Str(v)=self{v}else{""}}
 fn yes(&self,d:bool)->bool{match self{J::Bool(b)=>*b,J::Num(v)=>*v!=0.,_=>d}}
 fn none(&self)->bool{matches!(self,J::Null)}
 fn at(&self,k:usize)->&J{self.arr().get(k).unwrap_or(&NULL)}
}
struct Parse<'a>{b:&'a [u8],at:usize}
impl<'a> Parse<'a>{
 fn ws(&mut self){while self.at<self.b.len()&&self.b[self.at]<=32{self.at+=1}}
 fn value(&mut self)->J{
  self.ws();
  match self.b[self.at]{
   b'{'=>{self.at+=1;let mut v=Vec::new();loop{self.ws();if self.b[self.at]==b'}'{self.at+=1;break}if self.b[self.at]==b','{self.at+=1;continue}
     let k=self.string();self.ws();self.at+=1;let x=self.value();v.push((k,x))}J::Obj(v)}
   b'['=>{self.at+=1;let mut v=Vec::new();loop{self.ws();if self.b[self.at]==b']'{self.at+=1;break}if self.b[self.at]==b','{self.at+=1;continue}v.push(self.value())}J::Arr(v)}
   b'"'=>J::Str(self.string()),
   b't'=>{self.at+=4;J::Bool(true)}b'f'=>{self.at+=5;J::Bool(false)}b'n'=>{self.at+=4;J::Null}
   _=>{let s=self.at;while self.at<self.b.len()&&matches!(self.b[self.at],b'0'..=b'9'|b'-'|b'+'|b'.'|b'e'|b'E'){self.at+=1}
    if s==self.at{panic!("JSON: unexpected byte {} at {}",self.b[s],s)}
    J::Num(std::str::from_utf8(&self.b[s..self.at]).unwrap().parse().expect("number"))}
  }
 }
 fn string(&mut self)->String{
  self.at+=1;let mut o:Vec<u8>=Vec::new();
  loop{let c=self.b[self.at];self.at+=1;match c{
   b'"'=>break,
   b'\\'=>{let e=self.b[self.at];self.at+=1;match e{b'n'=>o.push(10),b't'=>o.push(9),b'r'=>o.push(13),b'b'=>o.push(8),b'f'=>o.push(12),
     b'u'=>{let mut h=self.hex();if (0xd800..0xdc00).contains(&h)&&self.b[self.at]==b'\\'{self.at+=2;h=0x10000+((h-0xd800)<<10)+(self.hex().wrapping_sub(0xdc00)&0x3ff)}
      let mut t=[0;4];o.extend(char::from_u32(h).unwrap_or('?').encode_utf8(&mut t).bytes())}
     x=>o.push(x)}}
   c=>o.push(c)}}
  String::from_utf8_lossy(&o).into_owned()
 }
 fn hex(&mut self)->u32{let v=u32::from_str_radix(std::str::from_utf8(&self.b[self.at..self.at+4]).unwrap(),16).unwrap_or(63);self.at+=4;v}
}
fn json(file:&str)->Option<J>{let b=fs::read(file).ok()?;Some(Parse{b:&b,at:0}.value())}
fn quote(s:&str)->String{let mut o=String::from("\"");for c in s.chars(){match c{'"'=>o.push_str("\\\""),'\\'=>o.push_str("\\\\"),c if (c as u32)<32=>{let _=write!(o,"\\u{:04x}",c as u32);}c=>o.push(c)}}o.push('"');o}
fn list<T:std::fmt::Display>(v:&[T])->String{let mut o=String::from("[");for (k,x) in v.iter().enumerate(){if k>0{o.push(',')}let _=write!(o,"{}",x);}o.push(']');o}
fn r3(v:f64)->f64{(v*1000.).round()/1000.}

// ---- the dump ---------------------------------------------------------------
struct Geo{pos:usize,n:usize,nor:Option<usize>,uv:Option<usize>,col:Option<usize>,idx:Option<(usize,usize,usize)>}
struct Bin(Bytes);
// The dump is a gigabyte. On Windows it is mapped, so its pages belong to the file and the
// system takes them back when it needs them. Elsewhere it is read.
enum Bytes{Own(Vec<u8>),#[cfg(windows)]Map(*const u8,usize)}
unsafe impl Send for Bytes{} unsafe impl Sync for Bytes{} // Nobody writes to it.
impl std::ops::Deref for Bytes{type Target=[u8];#[inline]fn deref(&self)->&[u8]{match self{Bytes::Own(v)=>v,#[cfg(windows)]Bytes::Map(p,n)=>unsafe{std::slice::from_raw_parts(*p,*n)}}}}
#[cfg(windows)]impl Drop for Bytes{fn drop(&mut self){if let Bytes::Map(p,_)=self{unsafe{UnmapViewOfFile(*p);}}}}
#[cfg(windows)]#[link(name="kernel32")]extern "system"{
 fn CreateFileMappingW(file:*mut std::ffi::c_void,safety:*const u8,protect:u32,high:u32,low:u32,name:*const u16)->*mut std::ffi::c_void;
 fn MapViewOfFile(map:*mut std::ffi::c_void,access:u32,high:u32,low:u32,n:usize)->*const u8;
 fn UnmapViewOfFile(at:*const u8)->i32;fn CloseHandle(h:*mut std::ffi::c_void)->i32;
}
fn bytes(path:&str)->std::io::Result<Bytes>{
 #[cfg(windows)]{
  use std::os::windows::io::AsRawHandle;let f=fs::File::open(path)?;let n=f.metadata()?.len() as usize;
  if n>0{unsafe{let h=CreateFileMappingW(f.as_raw_handle() as _,std::ptr::null(),2,0,0,std::ptr::null());if !h.is_null(){let p=MapViewOfFile(h,4,0,0,0);CloseHandle(h);if !p.is_null(){return Ok(Bytes::Map(p,n))}}}}
 }
 fs::read(path).map(Bytes::Own)
}
impl Bin{
 #[inline]fn f(&self,at:usize)->f32{f32::from_le_bytes(self.0[at..at+4].try_into().unwrap())}
 #[inline]fn v3(&self,at:usize,k:usize)->V{let o=at+k*12;[self.f(o),self.f(o+4),self.f(o+8)]}
 #[inline]fn v2(&self,at:usize,k:usize)->[f32;2]{let o=at+k*8;[self.f(o),self.f(o+4)]}
}
impl Geo{
 fn corners(&self)->usize{self.idx.map_or(self.n,|i|i.1)}
 #[inline]fn at(&self,b:&Bin,k:usize)->usize{match self.idx{None=>k,Some((o,_,2))=>u16::from_le_bytes(b.0[o+k*2..o+k*2+2].try_into().unwrap()) as usize,
  Some((o,_,1))=>b.0[o+k] as usize,Some((o,_,_))=>u32::from_le_bytes(b.0[o+k*4..o+k*4+4].try_into().unwrap()) as usize}}
}
#[derive(Clone,Copy,PartialEq)]enum Uv{None,Raw,Metres,Atlas}
struct Mat{id:u16,flat:bool,turn:f64,family:String,name:String,cls:u8,two:bool,back:bool,tones:bool,uv:Uv,rep:[f64;2],off:[f64;2],scale:[f64;2],rect:[f64;4],ground:bool,soft:bool,pane:bool,sink:f32,ends:[bool;2]}
fn material(k:usize,r:&J,rule:&J,wrap:&J)->Mat{
 let (family,name,kind)=(r.get("family").str().to_string(),r.get("name").str().to_string(),r.get("type").str());
 let has=|n:&str|!r.get(n).none();
 let clear=r.get("transparent").yes(false);let see=r.get("opacity").f(1.);
 let text=(family.clone()+" "+&name).to_lowercase();
 let glassy=text.contains("glass")||text.contains("pane")||text.contains("vitrin")||text.contains("glazing")||has("transmission");
 let cls=if let Some(c)=rule.get("cls").num(){c as u8}
  else if kind=="ShaderMaterial"{4}
  else if clear{if glassy||(!has("map")&&!has("alphaMap")&&see<0.99){2}else if !has("map")&&!has("alphaMap"){0}else{3}}
  else if r.get("alphaTest").f(0.)>0.{1}else{0};
 let any=["map","normalMap","roughnessMap","aoMap","emissiveMap","metalnessMap","alphaMap","bumpMap"].iter().any(|n|has(n));
 let uv=match rule.get("uv").str(){"metres"=>Uv::Metres,"world"=>Uv::None,"atlas"=>Uv::Atlas,"none"=>Uv::None,"raw"=>Uv::Raw,_=>if any||cls==4{Uv::Raw}else{Uv::None}};
 let two2=|j:&J,d:f64|if let Some(v)=j.num(){[v,v]}else{[j.at(0).f(d),j.at(1).f(d)]};
 // Base materials that lie on the ground in thin layers. The first group is terrain.
 let key=family.split('|').next().unwrap_or("").to_string();
 let soil=["grass","forest","field","meadow","soil_field","grass_lawn","earth","park"].contains(&key.as_str());
 let paved=["yard","pitch","square","plaza","road","path","rail","water","stripe","paved","sand"].contains(&key.as_str())||key.starts_with("asphalt")||key.starts_with("paver");
 let ground=soil||paved||rule.get("ground").yes(false);
 let side=match r.get("side"){J::Str(v)=>match v.as_str(){"back"=>1,"double"=>2,_=>0},v=>v.u()};
 Mat{id:rule.get("id").num().map_or(k,|v|v as usize) as u16,flat:r.get("flat").yes(false),turn:r.get("rotation").f(0.),family,name,cls,two:side==2,back:side==1,tones:r.get("vertexColors").yes(false),uv,rep:two2(r.get("repeat"),1.),off:two2(r.get("offset"),0.),
  scale:two2(rule.get("scale"),1.),rect:[rule.get("rect").at(0).f(0.),rule.get("rect").at(1).f(0.),rule.get("rect").at(2).f(1.),rule.get("rect").at(3).f(1.)],ground,soft:cls==1,pane:cls==2||r.get("roughness").f(1.)<0.12&&!any,sink:if soil{0.45}else if key=="yard"||key=="path"||key=="water"{0.2}else{0.},ends:[0,1].map(|z|wrap.at(z).str()=="clamp")}
}
type M=[f64;12]; // rows of a 3x4 matrix
fn from_three(m:impl Fn(usize)->f64)->M{[m(0),m(4),m(8),m(12),m(1),m(5),m(9),m(13),m(2),m(6),m(10),m(14)]}
fn times(a:&M,b:&M)->M{let mut o=[0.;12];for r in 0..3{for c in 0..4{o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+if c==3{a[r*4+3]}else{0.}}}o}
const ONE:M=[1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.,0.];
fn det(m:&M)->f64{m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])}
// Cofactors: the inverse transpose times the determinant.
fn cof(m:&M)->[f64;9]{[m[5]*m[10]-m[6]*m[9],m[6]*m[8]-m[4]*m[10],m[4]*m[9]-m[5]*m[8],m[2]*m[9]-m[1]*m[10],m[0]*m[10]-m[2]*m[8],m[1]*m[8]-m[0]*m[9],m[1]*m[6]-m[2]*m[5],m[2]*m[4]-m[0]*m[6],m[0]*m[5]-m[1]*m[4]]}
fn inverse(m:&M)->Option<M>{let d=det(m);if d.abs()<1e-15{return None}let c=cof(m);let mut o=[0.;12];for r in 0..3{for k in 0..3{o[r*4+k]=c[k*3+r]/d}o[r*4+3]=0.}
 for r in 0..3{o[r*4+3]=-(o[r*4]*m[3]+o[r*4+1]*m[7]+o[r*4+2]*m[11])}Some(o)}
fn move_p(m:&M,p:[f64;3])->[f64;3]{[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]]}
fn column(m:&M,c:usize)->f64{(m[c]*m[c]+m[4+c]*m[4+c]+m[8+c]*m[8+c]).sqrt()}
// Retired objects were scaled to nothing or sent below the ground by the builders.
fn retired(m:&M)->bool{(column(m,0)<1e-6&&column(m,1)<1e-6&&column(m,2)<1e-6)||m[7]< -4000.||m.iter().any(|v|!v.is_finite())}

fn d_soil(m:&Mat)->bool{m.sink>0.4&&m.cls==0}

// ---- triangles --------------------------------------------------------------
// Tint: sRGB encoded, 128 is one. Octahedral normals on a grid of 13 bits: enough
// for a hundredth of a degree, and few different values compress well.
fn tint(v:f32)->u8{let v=v.max(0.);let s=if v<=0.0031308{v*12.92}else{1.055*v.powf(1./2.4)-0.055};(s*128.).round().clamp(0.,255.) as u8}
fn untint(b:u8)->f32{let c=b as f32/128.;if c<=0.04045{c/12.92}else{((c+0.055)/1.055).powf(2.4)}}
fn oct(n:V)->[i16;2]{
 let l=n[0].abs()+n[1].abs()+n[2].abs();if !(l>1e-20){return [0,32767]}
 let (mut a,mut b)=(n[0]/l,n[1]/l);
 if n[2]<0.{let p=a;a=(1.-b.abs())*if p<0.{-1.}else{1.};b=(1.-p.abs())*if b<0.{-1.}else{1.}}
 let q=|v:f32|((v*4095.).round()/4095.*32767.).round() as i16;[q(a),q(b)]
}
fn unoct(o:[i16;2])->V{let (mut a,mut b)=(o[0] as f32/32767.,o[1] as f32/32767.);let z=1.-a.abs()-b.abs();let t=(-z).max(0.);a+=if a>=0.{-t}else{t};b+=if b>=0.{-t}else{t};unit([a,b,z])}
#[derive(Clone,Copy)]struct Tri{p:[P;3],n:[[i16;2];3],uv:[[f32;2];3],c:[[u8;4];3],m:u16,cast:bool,comp:u32}
#[derive(Clone)]struct Item{geo:usize,start:usize,count:usize,mat:usize,m:M,tint:[f32;3],cast:bool,cell:Option<[f32;2]>}
#[derive(Clone,Copy,Default)]struct Comp{e:[f32;3],area:f32}
struct Dump{bin:Bin,geos:Vec<Geo>,mats:Vec<Mat>}
// Every triangle of an item on a lattice: f(number in the geometry, triangle, area, world corners).
fn faces(d:&Dump,it:&Item,steps:[f64;3],shift:[f64;3],mut f:impl FnMut(usize,Tri,f64,[[f64;3];3])){
 let (g,m,b)=(&d.geos[it.geo],&d.mats[it.mat],&d.bin);
 let flip=(det(&it.m)<0.)!=m.back;let c=cof(&it.m);let turn=if det(&it.m)<0.{-1.}else{1.};
 let mirror=if m.back{-turn}else{turn};
 let end=(it.start+it.count).min(g.corners());let mut k=it.start-it.start%3;
 while k+3<=end{
  let mut v=[g.at(b,k),g.at(b,k+1),g.at(b,k+2)];let face=k/3;k+=3;
  if v.iter().any(|&i|i>=g.n){continue}
  if flip{v.swap(1,2)}
  let w=v.map(|i|{let p=b.v3(g.pos,i);move_p(&it.m,[p[0] as f64,p[1] as f64,p[2] as f64])});
  if w.iter().any(|p|p.iter().any(|x|!x.is_finite())){continue}
  let (e1,e2)=([w[1][0]-w[0][0],w[1][1]-w[0][1],w[1][2]-w[0][2]],[w[2][0]-w[0][0],w[2][1]-w[0][1],w[2][2]-w[0][2]]);
  let x=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
  let area=0.5*(x[0]*x[0]+x[1]*x[1]+x[2]*x[2]).sqrt();
  let flat=oct([x[0] as f32,x[1] as f32,x[2] as f32]);
  let n=v.map(|i|match g.nor{None=>flat,Some(_) if m.flat=>flat,Some(o)=>{let q=b.v3(o,i);let q=[q[0] as f64,q[1] as f64,q[2] as f64];
   let r=[c[0]*q[0]+c[1]*q[1]+c[2]*q[2],c[3]*q[0]+c[4]*q[1]+c[5]*q[2],c[6]*q[0]+c[7]*q[1]+c[8]*q[2]];
   let l=(r[0]*r[0]+r[1]*r[1]+r[2]*r[2]).sqrt();if l<1e-30{flat}else{oct([(r[0]/l*mirror) as f32,(r[1]/l*mirror) as f32,(r[2]/l*mirror) as f32])}}});
  let mut uv=[[0f64;2];3];
  if m.uv!=Uv::None{if let Some(o)=g.uv{
   let (co,si)=(m.turn.cos(),m.turn.sin());
   for q in 0..3{let t=b.v2(o,v[q]);let t=[t[0] as f64*co+t[1] as f64*si,t[1] as f64*co-t[0] as f64*si];for z in 0..2{uv[q][z]=(t[z]*m.rep[z]+m.off[z])*if m.uv==Uv::Metres{m.scale[z]}else{1.}}
    if let Some(c)=it.cell{let n=g.nor.map_or([0.,0.,1.],|o|b.v3(o,v[q]));let c=if n[2].abs()<0.9&&(n[1].abs()<0.9||c[1]>0.1||c[0]<1.9){[0.,3.]}else{c};for z in 0..2{uv[q][z]=(c[z] as f64+0.025+0.95*t[z])*0.25}}}
   if m.uv==Uv::Atlas{for z in 0..2{let s=if m.ends[z]{0.}else{((uv[0][z]+uv[1][z]+uv[2][z])/3.).floor()};for q in 0..3{let t=(uv[q][z]-s).clamp(0.,1.);uv[q][z]=m.rect[z]+(m.rect[z+2]-m.rect[z])*t}}}
  }}
  // Fewer random low bits. Painted windows need exact steps of 1/256.
  let grid=match m.uv{Uv::Metres=>2048.,Uv::Atlas=>65536.,_=>16384.};
  let uv=uv.map(|t|t.map(|x|{let r=((x*grid).round()/grid) as f32;if r.is_finite(){r+0.}else{0.}}));
  let col=v.map(|i|{let t=if m.tones{g.col.map_or([1.;3],|o|b.v3(o,i))}else{[1.;3]};[tint(t[0]*it.tint[0]),tint(t[1]*it.tint[1]),tint(t[2]*it.tint[2]),255]});
  let p=w.map(|p|[((p[0]-shift[0])*steps[0]).round() as i32,((p[1]-shift[1])*steps[1]).round() as i32,((p[2]-shift[2])*steps[2]).round() as i32]);
  f(face,Tri{p,n,uv,c:col,m:it.mat as u16,cast:it.cast,comp:0},area,w);
 }
}
// Separate parts of a geometry: triangles joined through equal positions.
fn separate(d:&Dump,g:&Geo)->(Vec<u32>,u32){
 let mut first:Map<[u32;3],u32>=map();let mut of=vec![0u32;g.n];let mut root:Vec<u32>=(0..g.n as u32).collect();
 for i in 0..g.n{let p=d.bin.v3(g.pos,i);of[i]=*first.entry(p.map(|v|(v+0.).to_bits())).or_insert(i as u32)}
 fn find(r:&mut [u32],mut a:u32)->u32{while r[a as usize]!=a{r[a as usize]=r[r[a as usize] as usize];a=r[a as usize]}a}
 let n=g.corners()/3;let v=|k:usize|g.at(&d.bin,k).min(g.n.max(1)-1);
 for t in 0..n{let a=find(&mut root,of[v(t*3)]);for q in 1..3{let b=find(&mut root,of[v(t*3+q)]);let a=find(&mut root,a);if a!=b{let (l,h)=(a.min(b),a.max(b));root[h as usize]=l}}}
 let mut name=vec![u32::MAX;g.n];let mut count=0;
 let of=(0..n).map(|t|{let r=find(&mut root,of[v(t*3)]) as usize;if name[r]==u32::MAX{name[r]=count;count+=1}name[r]}).collect();
 (of,count)
}
// Largest, middle and smallest extent along the main axes of a set of points.
struct Cloud{n:f64,s:[f64;3],q:[f64;6],o:[f64;3],area:f64,axes:[[f64;3];3],lo:[f64;3],hi:[f64;3]}
impl Cloud{
 fn new(o:[f64;3])->Self{Cloud{n:0.,s:[0.;3],q:[0.;6],o,area:0.,axes:[[1.,0.,0.],[0.,1.,0.],[0.,0.,1.]],lo:[1e30;3],hi:[-1e30;3]}}
 fn put(&mut self,p:[f64;3]){let d=[p[0]-self.o[0],p[1]-self.o[1],p[2]-self.o[2]];self.n+=1.;for k in 0..3{self.s[k]+=d[k]}
  self.q[0]+=d[0]*d[0];self.q[1]+=d[0]*d[1];self.q[2]+=d[0]*d[2];self.q[3]+=d[1]*d[1];self.q[4]+=d[1]*d[2];self.q[5]+=d[2]*d[2]}
 fn solve(&mut self){
  let n=self.n.max(1.);let m=self.s.map(|v|v/n);
  let mut a=[[self.q[0]/n-m[0]*m[0],self.q[1]/n-m[0]*m[1],self.q[2]/n-m[0]*m[2]],[0.;3],[0.;3]];
  a[1]=[a[0][1],self.q[3]/n-m[1]*m[1],self.q[4]/n-m[1]*m[2]];a[2]=[a[0][2],a[1][2],self.q[5]/n-m[2]*m[2]];
  let mut e=[[1.,0.,0.],[0.,1.,0.],[0.,0.,1.]];
  for _ in 0..12{for (i,j) in [(0,1),(0,2),(1,2)]{
   if a[i][j].abs()<1e-14{continue}
   let t={let th=(a[j][j]-a[i][i])/(2.*a[i][j]);th.signum()/(th.abs()+(th*th+1.).sqrt())};let c=1./(t*t+1.0f64).sqrt();let s=t*c;
   for k in 0..3{let (x,y)=(a[k][i],a[k][j]);a[k][i]=c*x-s*y;a[k][j]=s*x+c*y}
   for k in 0..3{let (x,y)=(a[i][k],a[j][k]);a[i][k]=c*x-s*y;a[j][k]=s*x+c*y}
   for k in 0..3{let (x,y)=(e[i][k],e[j][k]);e[i][k]=c*x-s*y;e[j][k]=s*x+c*y}}}
  self.axes=e;
 }
 fn reach(&mut self,p:[f64;3]){let d=[p[0]-self.o[0],p[1]-self.o[1],p[2]-self.o[2]];for k in 0..3{let a=self.axes[k];let v=a[0]*d[0]+a[1]*d[1]+a[2]*d[2];self.lo[k]=self.lo[k].min(v);self.hi[k]=self.hi[k].max(v)}}
 fn comp(&self)->Comp{let mut e=[0f32;3];for k in 0..3{e[k]=(self.hi[k]-self.lo[k]).max(0.) as f32}e.sort_by(|a,b|b.total_cmp(a));Comp{e,area:self.area as f32}}
}
// Triangles of an item with the sizes of its separate parts appended to comps.
fn whole(d:&Dump,labels:&(Vec<u32>,u32),it:&Item,steps:[f64;3],shift:[f64;3],comps:&mut Vec<Comp>,area:&mut [f64],mut out:impl FnMut(Tri)){
 let mut name=vec![u32::MAX;labels.1 as usize];let mut clouds:Vec<Cloud>=Vec::new();let mut tris:Vec<Tri>=Vec::new();let mut world:Vec<[[f64;3];3]>=Vec::new();
 faces(d,it,steps,shift,|face,mut t,a,w|{
  let l=labels.0[face] as usize;if name[l]==u32::MAX{name[l]=clouds.len() as u32;clouds.push(Cloud::new(w[0]))}
  let c=&mut clouds[name[l] as usize];for p in w{c.put(p)}c.area+=a;area[it.mat]+=a;
  t.comp=name[l];tris.push(t);world.push(w)});
 for c in &mut clouds{c.solve()}
 for (t,w) in tris.iter().zip(&world){for p in w{clouds[t.comp as usize].reach(*p)}}
 let base=comps.len() as u32;comps.extend(clouds.iter().map(|c|c.comp()));
 for mut t in tris{t.comp+=base;out(t)}
}
fn key_of(p:&[P;3])->(i32,i32){
 let t=(TILE*LX) as i64*3;((p[0][0] as i64+p[1][0] as i64+p[2][0] as i64).div_euclid(t) as i32,(p[0][2] as i64+p[1][2] as i64+p[2][2] as i64).div_euclid(t) as i32)
}
const EDGE:i32=128*256;
const HANG:i32=64*256-2;
fn hangs(p:&[P;3],k:(i32,i32))->bool{p.iter().any(|v|v[0]<k.0*EDGE-HANG||v[0]>(k.0+1)*EDGE+HANG||v[2]<k.1*EDGE-HANG||v[2]>(k.1+1)*EDGE+HANG)}
// Cuts a triangle along the tile lines. Cut points are computed from the edge in a
// fixed direction, so the neighbour on that edge gets the same ones.
#[derive(Clone,Copy)]struct Cv{p:P,n:V,uv:[f32;2],c:[f32;4]}
fn cut(poly:&[Cv],axis:usize,line:i32,keep_less:bool,out:&mut Vec<Cv>){
 out.clear();
 for k in 0..poly.len(){
  let (a,b)=(poly[k],poly[(k+1)%poly.len()]);let (da,db)=(a.p[axis] as i64-line as i64,b.p[axis] as i64-line as i64);
  let inside=|d:i64|if keep_less{d<=0}else{d>=0};
  if inside(da){out.push(a)}
  if (da<0&&db>0)||(da>0&&db<0){
   let swap=a.p>b.p;let (a,b,da,db)=if swap{(b,a,db,da)}else{(a,b,da,db)};
   let t=da as f64/(da-db) as f64;let s=t as f32;
   let mut p=[0;3];for q in 0..3{p[q]=(a.p[q] as f64+(b.p[q] as f64-a.p[q] as f64)*t).round() as i32}p[axis]=line;
   let l=|x:f32,y:f32|x+(y-x)*s;
   out.push(Cv{p,n:[l(a.n[0],b.n[0]),l(a.n[1],b.n[1]),l(a.n[2],b.n[2])],uv:[l(a.uv[0],b.uv[0]),l(a.uv[1],b.uv[1])],c:[l(a.c[0],b.c[0]),l(a.c[1],b.c[1]),l(a.c[2],b.c[2]),l(a.c[3],b.c[3])]});
  }
 }
}
fn slice(t:&Tri,mut put:impl FnMut((i32,i32),Tri)){
 let v=|k:usize|Cv{p:t.p[k],n:unoct(t.n[k]),uv:t.uv[k],c:t.c[k].map(|x|x as f32)};
 let whole=[v(0),v(1),v(2)];let (mut a,mut b,mut c)=(Vec::new(),Vec::new(),Vec::new());
 let span=|q:usize|{let (l,h)=(t.p.iter().map(|p|p[q]).min().unwrap(),t.p.iter().map(|p|p[q]).max().unwrap());(l.div_euclid(EDGE),(h-1).div_euclid(EDGE).max(l.div_euclid(EDGE)))};
 let ((i0,i1),(j0,j1))=(span(0),span(2));
 for i in i0..=i1{
  cut(&whole,0,i*EDGE,false,&mut a);cut(&a,0,(i+1)*EDGE,true,&mut b);if b.len()<3{continue}let strip=b.clone();
  for j in j0..=j1{
   cut(&strip,2,j*EDGE,false,&mut a);cut(&a,2,(j+1)*EDGE,true,&mut c);if c.len()<3{continue}
   let o=|x:&Cv|(x.p,oct(unit(x.n)),x.uv,x.c.map(|q|q.round() as u8));
   for k in 1..c.len()-1{let (x,y,z)=(o(&c[0]),o(&c[k]),o(&c[k+1]));put((i,j),Tri{p:[x.0,y.0,z.0],n:[x.1,y.1,z.1],uv:[x.2,y.2,z.2],c:[x.3,y.3,z.3],m:t.m,cast:t.cast,comp:t.comp})}
  }
 }
}

// ---- meshes -----------------------------------------------------------------
#[derive(Clone,Copy,PartialEq)]struct Vx{p:P,n:[i16;2],uv:[u32;2],c:[u8;4],m:u16}
impl Vx{fn hash(&self)->u64{fin(mix(mix(mix(mix(hash_p(self.p),(self.n[0] as u16 as u64)<<16|self.n[1] as u16 as u64),(self.uv[0] as u64)<<32|self.uv[1] as u64),u32::from_le_bytes(self.c) as u64),self.m as u64))}}
#[derive(Default,Clone)]struct Mesh{v:Vec<Vx>,t:Vec<[u32;3]>,comp:Vec<u32>,cast:Vec<bool>}
struct Weld{slot:Vec<u32>,mask:usize}
impl Weld{
 fn new(n:usize)->Self{let c=(n*2).next_power_of_two().max(16);Weld{slot:vec![u32::MAX;c],mask:c-1}}
 fn put(&mut self,v:&mut Vec<Vx>,x:Vx)->u32{
  let mut h=x.hash() as usize&self.mask;
  loop{let s=self.slot[h];if s==u32::MAX{let id=v.len() as u32;self.slot[h]=id;v.push(x);return id}if v[s as usize]==x{return s}h=(h+1)&self.mask}
 }
}
fn area_of(p:&[P;3],yk:f64)->f64{
 let e=|a:P,b:P|[(b[0]-a[0]) as f64/LX,(b[1]-a[1]) as f64/LX/yk,(b[2]-a[2]) as f64/LX];let (a,b)=(e(p[0],p[1]),e(p[0],p[2]));
 let c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];0.5*(c[0]*c[0]+c[1]*c[1]+c[2]*c[2]).sqrt()
}
fn flat(p:&[P;3])->bool{
 if p[0]==p[1]||p[1]==p[2]||p[0]==p[2]{return true}
 let e=|a:P,b:P|[(b[0]-a[0]) as i128,(b[1]-a[1]) as i128,(b[2]-a[2]) as i128];let (a,b)=(e(p[0],p[1]),e(p[0],p[2]));
 a[1]*b[2]==a[2]*b[1]&&a[2]*b[0]==a[0]*b[2]&&a[0]*b[1]==a[1]*b[0]
}
// Joins triangles into an indexed mesh. gone[material]=[collapsed, duplicate] in m2, counts the triangles.
fn weld(tris:impl Iterator<Item=Tri>,hint:usize,mats:&[Mat],gone:&mut Vec<[f64;2]>,lost:&mut [usize;2],yk:f64)->Mesh{
 let mut m=Mesh::default();m.t.reserve(hint);m.v.reserve(hint*2);let mut w=Weld::new(hint*3);
 let mut seen:Map<(u64,u64,u64,u16),u8>=HashMap::with_capacity_and_hasher(hint,BuildHasherDefault::default());
 for t in tris{
  if flat(&t.p){gone[t.m as usize][0]+=area_of(&t.p,yk);lost[0]+=1;continue}
  let h=t.p.map(hash_p);let mut o=h;o.sort_unstable();
  // Same three corners and material: 1 same way round, 2 the other way round.
  let turn=if (h[0]<h[1])as u8+(h[1]<h[2])as u8+(h[2]<h[0])as u8==2{1}else{2};
  let e=seen.entry((o[0],o[1],o[2],t.m)).or_insert(0);
  if *e&turn!=0||(*e!=0&&mats[t.m as usize].two){gone[t.m as usize][1]+=area_of(&t.p,yk);lost[1]+=1;continue}
  *e|=turn;
  let mut f=[0;3];for k in 0..3{f[k]=w.put(&mut m.v,Vx{p:t.p[k],n:t.n[k],uv:t.uv[k].map(f32::to_bits),c:t.c[k],m:t.m})}
  m.t.push(f);m.comp.push(t.comp);m.cast.push(t.cast);
 }
 m.trim();m
}
impl Mesh{
 fn trim(&mut self){self.v.shrink_to_fit();self.t.shrink_to_fit();self.comp.shrink_to_fit();self.cast.shrink_to_fit()}
 fn corners(&self,k:usize)->[P;3]{self.t[k].map(|i|self.v[i as usize].p)}
 fn sift(&mut self,keep:impl Fn(usize)->bool){let mut n=0;for k in 0..self.t.len(){if keep(k){self.t[n]=self.t[k];self.comp[n]=self.comp[k];self.cast[n]=self.cast[k];n+=1}}self.t.truncate(n);self.comp.truncate(n);self.cast.truncate(n)}
 fn mat(&self,k:usize)->usize{self.v[self.t[k][0] as usize].m as usize}
}
fn metres(p:P)->V{[(p[0] as f64/LX) as f32,(p[1] as f64/LY) as f32,(p[2] as f64/LX) as f32]}

// ---- rays -------------------------------------------------------------------
// Boxes in groups of eight, triangles in groups of four, laid out for the compiler
// to turn the loops into vector instructions.
#[derive(Clone)]struct Node{b:[[f32;8];6],c:[u32;8]}
#[derive(Clone)]struct Leaf{a:[[f32;4];3],u:[[f32;4];3],w:[[f32;4];3],soft:[bool;4]}
const EMPTY:u32=u32::MAX;const LEAF:u32=1<<31;
#[derive(Default)]struct Tree{nodes:Vec<Node>,leaves:Vec<Leaf>}
#[derive(Clone,Copy)]struct Bx{lo:V,hi:V}
impl Bx{
 const NIL:Bx=Bx{lo:[f32::MAX;3],hi:[f32::MIN;3]};
 fn add(&mut self,o:&Bx){for k in 0..3{self.lo[k]=self.lo[k].min(o.lo[k]);self.hi[k]=self.hi[k].max(o.hi[k])}}
 fn pt(&mut self,p:V){for k in 0..3{self.lo[k]=self.lo[k].min(p[k]);self.hi[k]=self.hi[k].max(p[k])}}
 fn half(&self)->f32{let d=sub(self.hi,self.lo);if d[0]<0.{0.}else{d[0]*d[1]+d[1]*d[2]+d[2]*d[0]}}
}
struct Two{b:Bx,l:u32,r:u32,s:u32,n:u32} // n>0: leaf with refs s..s+n
fn split(refs:&[Bx],ord:&mut [u32],max:usize)->Vec<Two>{
 let mut out:Vec<Two>=Vec::new();let mut stack=vec![(0usize,ord.len(),u32::MAX,false)];
 while let Some((s,e,parent,right))=stack.pop(){
  let id=out.len() as u32;if parent!=u32::MAX{if right{out[parent as usize].r=id}else{out[parent as usize].l=id}}
  let mut b=Bx::NIL;let mut c=Bx::NIL;for &k in &ord[s..e]{let r=&refs[k as usize];b.add(r);c.pt([r.lo[0]+r.hi[0],r.lo[1]+r.hi[1],r.lo[2]+r.hi[2]])}
  if e-s<=max{out.push(Two{b,l:0,r:0,s:s as u32,n:(e-s) as u32});continue}
  let mut best=(f32::MAX,0usize,0usize);const BINS:usize=16;
  for ax in 0..3{
   let w=c.hi[ax]-c.lo[ax];if !(w>1e-6){continue}
   let mut bins=[(Bx::NIL,0u32);BINS];
   for &k in &ord[s..e]{let r=&refs[k as usize];let q=(((r.lo[ax]+r.hi[ax]-c.lo[ax])/w*BINS as f32) as usize).min(BINS-1);bins[q].0.add(r);bins[q].1+=1}
   let mut left=[(0f32,0u32);BINS];let mut a=Bx::NIL;let mut n=0;for q in 0..BINS{a.add(&bins[q].0);n+=bins[q].1;left[q]=(a.half(),n)}
   let mut a=Bx::NIL;let mut n=0;for q in (1..BINS).rev(){a.add(&bins[q].0);n+=bins[q].1;let l=left[q-1];if n==0||l.1==0{continue}let cost=l.0*l.1 as f32+a.half()*n as f32;if cost<best.0{best=(cost,ax,q)}}
  }
  let mid=if best.0<f32::MAX{
   let (ax,q)=(best.1,best.2);let w=c.hi[ax]-c.lo[ax];let mut i=s;let mut j=e;
   while i<j{let r=&refs[ord[i] as usize];if (((r.lo[ax]+r.hi[ax]-c.lo[ax])/w*BINS as f32) as usize).min(BINS-1)<q{i+=1}else{j-=1;ord.swap(i,j)}}i}else{(s+e)/2};
  // Few left: cut at a multiple of the leaf size, so that no leaf stays half empty.
  let mid=if max>1&&e-s<=64{let ax=best.1;ord[s..e].sort_unstable_by(|&a,&b|{let (p,q)=(&refs[a as usize],&refs[b as usize]);(p.lo[ax]+p.hi[ax]).total_cmp(&(q.lo[ax]+q.hi[ax])).then(a.cmp(&b))});
   s+((mid-s+max/2)/max*max).clamp(max,(e-s-1)/max*max)}else{mid};
  out.push(Two{b,l:0,r:0,s:0,n:0});stack.push((mid,e,id,true));stack.push((s,mid,id,false));
 }
 out
}
// Collapses pairs into groups of eight. leaf(range) gives the child word of a leaf.
fn widen(two:&[Two],nodes:&mut Vec<Node>,leaf:&mut impl FnMut(u32,u32)->u32)->u32{
 let first=nodes.len() as u32;nodes.push(Node{b:[[0.;8];6],c:[EMPTY;8]});let mut work=vec![(0u32,first)];
 while let Some((t,at))=work.pop(){
  let mut kids=vec![t];
  while kids.len()<8{
   let mut big=(-1f32,0);for (k,&c) in kids.iter().enumerate(){let x=&two[c as usize];if x.n==0&&x.b.half()>=big.0{big=(x.b.half(),k)}}
   if big.0<0.{break}let c=kids[big.1];kids[big.1]=two[c as usize].l;kids.push(two[c as usize].r);
  }
  let mut n=Node{b:[[f32::MAX;8],[f32::MAX;8],[f32::MAX;8],[f32::MIN;8],[f32::MIN;8],[f32::MIN;8]],c:[EMPTY;8]};
  for (k,&c) in kids.iter().enumerate(){
   let x=&two[c as usize];for q in 0..3{n.b[q][k]=x.b.lo[q]-1e-3;n.b[q+3][k]=x.b.hi[q]+1e-3}
   n.c[k]=if x.n>0{leaf(x.s,x.n)}else{let id=nodes.len() as u32;nodes.push(Node{b:[[0.;8];6],c:[EMPTY;8]});work.push((c,id));id};
  }
  nodes[at as usize]=n;
 }
 first
}
type Solid=([V;3],bool);
fn grow(tris:&[Solid])->(Tree,Bx){
 let mut tree=Tree::default();let mut all=Bx::NIL;if tris.is_empty(){return (tree,all)}
 let refs:Vec<Bx>=tris.iter().map(|t|{let mut b=Bx::NIL;for p in t.0{b.pt(p)}all.add(&b);b}).collect();
 let mut ord:Vec<u32>=(0..tris.len() as u32).collect();let two=split(&refs,&mut ord,4);
 let Tree{nodes,leaves}=&mut tree;
 widen(&two,nodes,&mut |s,n|{
  let mut l=Leaf{a:[[f32::NAN;4];3],u:[[0.;4];3],w:[[0.;4];3],soft:[false;4]};
  for k in 0..n as usize{let (t,soft)=&tris[ord[s as usize+k] as usize];let (u,w)=(sub(t[1],t[0]),sub(t[2],t[0]));for q in 0..3{l.a[q][k]=t[0][q];l.u[q][k]=u[q];l.w[q][k]=w[q]}l.soft[k]=*soft}
  leaves.push(l);LEAF|(leaves.len() as u32-1)});
 tree.nodes.shrink_to_fit();tree.leaves.shrink_to_fit();(tree,all)
}
// The trees of all tiles under a small tree of their boxes. They stay where they are:
// joining them would need the memory twice.
#[derive(Default)]struct Wood{top:Vec<Node>,trees:Vec<Tree>}
fn plant(parts:Vec<(Tree,Bx)>)->Wood{
 let mut w=Wood::default();let mut refs=Vec::new();for (t,b) in parts{if !t.nodes.is_empty(){refs.push(b);w.trees.push(t)}}
 if refs.is_empty(){return w}
 let mut ord:Vec<u32>=(0..refs.len() as u32).collect();let two=split(&refs,&mut ord,1);
 widen(&two,&mut w.top,&mut |s,_|LEAF|ord[s as usize]);w
}
impl Wood{
 fn hit(&self,o:V,d:V,far:f32,any:bool,seed:u32)->Option<(f32,f32)>{
  if self.top.is_empty(){return None}
  let inv=d.map(|v|1./if v.abs()<1e-9{1e-9}else{v});let mut stack=[(0u32,0f32);96];let mut top=1;let mut best=far;let mut got=None;
  while top>0{
   top-=1;let (c,near)=stack[top];if near>best{continue}
   if c&LEAF!=0{let h=self.trees[(c&!LEAF) as usize].hit(0,o,d,best,any,seed);if let Some((t,_))=h{best=t;got=h;if any{return got}}continue}
   let (a,b)=self.top[c as usize].enter(o,inv,best);
   for k in 0..8{if a[k]<=b[k]&&self.top[c as usize].c[k]!=EMPTY{stack[top]=(self.top[c as usize].c[k],a[k]);top+=1}}
  }
  got
 }
}
impl Node{
 #[inline(always)]fn enter(&self,o:V,inv:V,best:f32)->([f32;8],[f32;8]){
  let n=self;let mut a=[0f32;8];let mut b=[0f32;8];
  for k in 0..8{
   let (x0,x1)=((n.b[0][k]-o[0])*inv[0],(n.b[3][k]-o[0])*inv[0]);let (y0,y1)=((n.b[1][k]-o[1])*inv[1],(n.b[4][k]-o[1])*inv[1]);let (z0,z1)=((n.b[2][k]-o[2])*inv[2],(n.b[5][k]-o[2])*inv[2]);
   a[k]=x0.min(x1).max(y0.min(y1)).max(z0.min(z1)).max(0.);b[k]=x0.max(x1).min(y0.max(y1)).min(z0.max(z1)).min(best);
  }
  (a,b)
 }
}
impl Tree{
 // Nearest hit within far (any: the first one found), with the upward part of the face normal.
 fn hit(&self,root:u32,o:V,d:V,far:f32,any:bool,seed:u32)->Option<(f32,f32)>{
  if root==EMPTY{return None}
  let inv=d.map(|v|1./if v.abs()<1e-9{1e-9}else{v});let mut stack=[(0u32,0f32);96];let mut top=1;stack[0]=(root,0.);let mut best=far;let mut got=None;
  while top>0{
   top-=1;let (c,near)=stack[top];if near>best{continue}
   if c&LEAF!=0{
    let l=&self.leaves[(c&!LEAF) as usize];let mut ts=[0f32;4];let mut ok=[false;4];
    for k in 0..4{
     let (ux,uy,uz,wx,wy,wz)=(l.u[0][k],l.u[1][k],l.u[2][k],l.w[0][k],l.w[1][k],l.w[2][k]);
     let (px,py,pz)=(d[1]*wz-d[2]*wy,d[2]*wx-d[0]*wz,d[0]*wy-d[1]*wx);let e=1./(ux*px+uy*py+uz*pz);
     let (tx,ty,tz)=(o[0]-l.a[0][k],o[1]-l.a[1][k],o[2]-l.a[2][k]);let u=(tx*px+ty*py+tz*pz)*e;
     let (qx,qy,qz)=(ty*uz-tz*uy,tz*ux-tx*uz,tx*uy-ty*ux);let v=(d[0]*qx+d[1]*qy+d[2]*qz)*e;let t=(wx*qx+wy*qy+wz*qz)*e;
     ts[k]=t;ok[k]=(u>= -1e-5)&(v>= -1e-5)&(u+v<=1.00001)&(t>1e-4)&(t<best);
    }
    for k in 0..4{if ok[k]&&ts[k]<best{
     // Leaves and lattices let half of the rays through.
     if l.soft[k]&&(c.wrapping_mul(0x9e3779b1)>>7^seed^k as u32)&1==0{continue}
     best=ts[k];let ny=l.u[2][k]*l.w[0][k]-l.u[0][k]*l.w[2][k];got=Some((best,ny));if any{return got}}}
    continue
   }
   let n=&self.nodes[c as usize];let (a,b)=n.enter(o,inv,best);
   for k in 0..8{if a[k]<=b[k]&&n.c[k]!=EMPTY{stack[top]=(n.c[k],a[k]);top+=1}}
  }
  got
 }
}
struct Sky{tree:Wood,rays:Vec<(V,f32)>,few:Vec<(V,f32)>,dozen:Vec<(V,f32)>,up:Vec<(V,f32)>}
const FAR:f32=40.;const REACH:f32=2.5;
fn pattern(n:usize)->Vec<(V,f32)>{(0..n).map(|k|{
 let u=(k as f32+0.5)/n as f32;let f=k as f32*2.399_963_2;let r=u.sqrt();
 // Lengths from 20 to 40 m in a shuffled order: far objects fade in instead of switching.
 let l=(k as f32*0.754_877_7).fract();([r*f.cos(),r*f.sin(),(1.-u).sqrt()],FAR*(0.5+0.5*l))}).collect()}
impl Sky{
 // Openness 0..255 at p. Upward rays ask for open sky. The rest of the half space
 // ends on the ground at best, there the free distance counts, up to REACH.
 fn open(&self,p:V,n:V)->u8{self.look(p,n,&self.rays)}
 // Share of the upward rays that reach the sky. Starts 12 cm away, plinths and strips of
 // another paint lie closer than that on both sides of a wall.
 fn above(&self,p:V,n:V)->f32{
  let o=[p[0]+n[0]*0.12,p[1]+n[1]*0.12,p[2]+n[2]*0.12];
  let s=if n[2]<0.{-1f32}else{1.};let a=-1./(s+n[2]);let b=n[0]*n[1]*a;let (x,y)=([1.+s*n[0]*n[0]*a,s*b,-s*n[0]],[b,s+n[1]*n[1]*a,-n[1]]);let (mut free,mut all)=(0,0);
  for (k,(r,far)) in self.up.iter().enumerate(){
   let d=[x[0]*r[0]+y[0]*r[1]+n[0]*r[2],x[1]*r[0]+y[1]*r[1]+n[1]*r[2],x[2]*r[0]+y[2]*r[1]+n[2]*r[2]];
   if d[1]>0.1{all+=1;if self.tree.hit(o,d,*far,true,k as u32).is_none(){free+=1}}}
  if all==0{0.}else{free as f32/all as f32}
 }
 fn look(&self,p:V,n:V,rays:&[(V,f32)])->u8{
  // The ground lies in layers up to 5 cm thick. A corner beside such a layer is not in its
  // shade, so ground looks from above them.
  let h=if n[1]>0.9{0.07}else{0.03};let mut o=[p[0]+n[0]*h,p[1]+n[1]*h,p[2]+n[2]*h];
  // A point under a surface that faces up is buried (wall feet, layers): look from above it.
  // The winding of thin ground layers is arbitrary, so a flat cover close above counts too.
  for _ in 0..3{match self.tree.hit(o,[0.,1.,0.],3.,false,1){Some((t,ny)) if (ny>0.||t<0.25&&ny< -0.7&&n[1]>0.7)&&n[1]> -0.5=>{o[1]+=t+0.05}_=>break}}
  let s=if n[2]<0.{-1f32}else{1.};let a=-1./(s+n[2]);let b=n[0]*n[1]*a;let (x,y)=([1.+s*n[0]*n[0]*a,s*b,-s*n[0]],[b,s+n[1]*n[1]*a,-n[1]]);
  let mut sum=0f32;
  for (k,(r,far)) in rays.iter().enumerate(){
   let d=[x[0]*r[0]+y[0]*r[1]+n[0]*r[2],x[1]*r[0]+y[1]*r[1]+n[1]*r[2],x[2]*r[0]+y[2]*r[1]+n[2]*r[2]];
   if d[1]>0.015{if self.tree.hit(o,d,*far,true,k as u32).is_none(){sum+=1.}}
   else{sum+=match self.tree.hit(o,d,REACH,false,k as u32){None=>1.,Some((t,_))=>{let q=t/REACH;0.4+0.6*q*(2.-q)}}}
  }
  (sum/rays.len() as f32*255.).round() as u8
 }
}

// ---- openness of a tile -------------------------------------------------------
#[derive(Clone,Copy)]struct Spot{p:P,n:[i16;2]}
fn spot_hash(s:&Spot)->u64{fin(mix(hash_p(s.p),(s.n[0] as u16 as u64)<<16|s.n[1] as u16 as u64))}
// Alpha for every corner from vertex `from` on. Equal places share one bundle of rays.
// Corners of a small part (under 70 cm) share what a corner within 15 cm that looks the
// same way has measured. A town has millions of them, and no eye finds the difference.
fn shine(m:&mut Mesh,sky:&Sky,from:usize,comps:&[Comp]){
 let mut tiny=vec![false;m.v.len()];for (f,c) in m.t.iter().zip(&m.comp){if comps[*c as usize].e[0]<0.7{for &i in f{tiny[i as usize]=true}}}
 let mut lean:Map<u64,(V,Spot)>=map();
 for f in &m.t{
  if f.iter().all(|&i|(i as usize)<from){continue}
  let q=f.map(|i|metres(m.v[i as usize].p));let c=[(q[0][0]+q[1][0]+q[2][0])/3.,(q[0][1]+q[1][1]+q[2][1])/3.,(q[0][2]+q[1][2]+q[2][2])/3.];
  for k in 0..3{let v=&m.v[f[k] as usize];let s=Spot{p:v.p,n:v.n};let d=unit(sub(c,q[k]));let e=lean.entry(spot_hash(&s)).or_insert(([0.;3],s));for z in 0..3{e.0[z]+=d[z]}}
 }
 let mut done:Map<u64,u8>=map();
 for (v,tiny) in m.v.iter_mut().zip(&tiny).skip(from){
  let s=Spot{p:v.p,n:v.n};let h=spot_hash(&s);
  let key=if *tiny{let n=unoct(v.n).map(|x|(x*3.).round() as i32);fin(mix(hash_p([v.p[0].div_euclid(38),v.p[1].div_euclid(38*YK),v.p[2].div_euclid(38)]),((n[0]+4)*81+(n[1]+4)*9+n[2]+4) as u64|1<<40))}else{h};
  let a=*done.entry(key).or_insert_with(||{
   // A corner looks from slightly inside its own faces, not from the wall it touches.
   let mut p=metres(s.p);if let Some((d,_))=lean.get(&h){let l=dot(*d,*d).sqrt();if l>0.05{for z in 0..3{p[z]+=d[z]/l*0.04}}}
   sky.open(p,unoct(s.n))});
  v.c[3]=a;
 }
}
// Ground corners inside a house are black and would bleed a shadow several metres
// wide into the street: give them half of what their neighbours in the open have.
fn unbleed(m:&mut Mesh){
 let mut near:Vec<(f32,f32)>=vec![(0.,0.);m.v.len()];
 for f in &m.t{for k in 0..3{let (a,b)=(f[k] as usize,f[(k+1)%3] as usize);for (a,b) in [(a,b),(b,a)]{
  if m.v[a].c[3]<14&&m.v[b].c[3]>50{let (p,q)=(metres(m.v[a].p),metres(m.v[b].p));let w=1./dot(sub(p,q),sub(p,q)).max(0.01);near[a].0+=w*m.v[b].c[3] as f32;near[a].1+=w}}}}
 for (v,n) in m.v.iter_mut().zip(&near){if n.1>0.&&unoct(v.n)[1]>0.7{v.c[3]=v.c[3].max((n.0/n.1*0.5) as u8)}}
}
fn edge_key(a:&Vx,b:&Vx)->u64{let (x,y)=if a.p<=b.p{(a,b)}else{(b,a)};let n=if a.n==b.n{(a.n[0] as u16 as u64)<<16|a.n[1] as u16 as u64}else{1<<40};fin(mix(mix(hash_p(x.p),hash_p(y.p)),n))}
// The same edge for every face and every tile that touches it. All of them split it
// together, or hairline gaps open along creases and tile borders.
fn edge_spot(a:&Vx,b:&Vx)->u64{let (x,y)=if a.p<=b.p{(a,b)}else{(b,a)};fin(mix(hash_p(x.p),hash_p(y.p)))}
// A face that is drawn from both sides has an arbitrary front. Turn it so the front is
// the side that sees more sky: it looks the same and gets the light of the side people see.
// Only rays that go up count for walls. In an empty house the way down is as free as on
// the street, and half of the old houses kept a front that looks into their rooms.
fn face_out(m:&mut Mesh,sky:&Sky,mats:&[Mat])->usize{
 let mut made:Map<u32,u32>=map();let mut n=0;
 for k in 0..m.t.len(){
  let f=m.t[k];if !mats[m.mat(k)].two{continue}
  let q=f.map(|i|metres(m.v[i as usize].p));let x=cross(sub(q[1],q[0]),sub(q[2],q[0]));let l=dot(x,x).sqrt();if l<1e-9{continue}
  let g=[x[0]/l,x[1]/l,x[2]/l];let c=[0,1,2].map(|z|(q[0][z]+q[1][z]+q[2][z])/3.);
  // Ground that faces down: its top is what people see. Only the bottom of a closed
  // thing, dark on the inside, stays as it is.
  let back=||sky.look(c,[-g[0],-g[1],-g[2]],&sky.dozen) as i32;
  // What faces up stays, also under a road or a roof: the void below it only looks open.
  if g[1]>0.5{continue}
  if g[1]< -0.5{if back()<90{continue}}else{
   // A large wall may have a balcony or a sign in front of its middle: ask at three more places.
   let ask=|n:V|{let mid=sky.above(c,n);if l<6.{return mid}
    (mid+[0,1,2].map(|w|sky.above([0,1,2].map(|z|c[z]*0.4+q[w][z]*0.6),n)).iter().sum::<f32>())/4.};
   let front=ask(g);if front>0.7{continue}let other=ask([-g[0],-g[1],-g[2]]);
   if other<front+0.17&&!(other>=front&&other<0.17&&back()>=sky.look(c,g,&sky.dozen) as i32+40){continue}}
  let t=f.map(|i|*made.entry(i).or_insert_with(||{let mut v=m.v[i as usize];let u=unoct(v.n);v.n=oct([-u[0],-u[1],-u[2]]);m.v.push(v);m.v.len() as u32-1}));
  m.t[k]=[t[0],t[2],t[1]];n+=1;
 }
 if n>0{m.trim()}n
}
const SPLIT:f32=6.;
// Edges of large faces along which the openness does not follow the straight line
// between its ends: (gain, edge). known remembers what earlier rounds measured.
fn uneven(m:&Mesh,sky:&Sky,mats:&[Mat],known:&mut Map<u64,f32>)->Vec<(f32,u64)>{
 let mut out:Vec<(f32,u64)>=Vec::new();let mut mark:Map<u64,usize>=map();
 for k in 0..m.t.len(){
  let f=m.t[k];if mats[m.mat(k)].cls>1{continue}
  let v=f.map(|i|m.v[i as usize]);let p=v.map(|x|metres(x.p));
  let l=[0,1,2].map(|q|{let d=sub(p[(q+1)%3],p[q]);dot(d,d).sqrt()});let long=if l[0]>=l[1]&&l[0]>=l[2]{0}else if l[1]>=l[2]{1}else{2};
  if l[long]<=SPLIT{continue}
  let x=cross(sub(p[1],p[0]),sub(p[2],p[0]));let area=0.5*dot(x,x).sqrt();if area<2.{continue}
  let n=v.map(|x|unoct(x.n));
  let mut put=|key:u64,gain:f32|match mark.get(&key){Some(&i)=>{let o:&mut (f32,u64)=&mut out[i];o.0+=gain}None=>{mark.insert(key,out.len());out.push((gain,key))}};
  let mut any=false;
  for q in 0..3{
   if l[q]<=SPLIT{continue}
   let (a,b)=(q,(q+1)%3);let key=edge_spot(&v[a],&v[b]);
   let e=*known.entry(edge_key(&v[a],&v[b])).or_insert_with(||{
    let (a,b)=if v[a].p<=v[b].p{(a,b)}else{(b,a)};let c=((l[q]/SPLIT) as usize).clamp(1,9);let mut worst=0f32;
    for i in 1..=c{let t=i as f32/(c+1) as f32;let s=[0,1,2].map(|z|p[a][z]+(p[b][z]-p[a][z])*t);let w=unit([0,1,2].map(|z|n[a][z]+(n[b][z]-n[a][z])*t));
     let e=v[a].c[3] as f32*(1.-t)+v[b].c[3] as f32*t;worst=worst.max((sky.look(s,w,&sky.few) as f32-e).abs())}
    worst/255.});
   if e>0.1{put(key,e*area.min(400.));any=true}
  }
  if !any{
   // The edges agree, something may still stand in the middle.
   let h=v.map(|x|hash_p(x.p));let e=*known.entry(fin(h[0]^h[1]^h[2]^v[0].n[0] as u64)).or_insert_with(||{
   let c=((area/40.) as usize).clamp(1,6);let mut worst=0f32;
   for i in 0..c{let (a,b)=if c==1{(1./3.,1./3.)}else{let r=((i as f32+0.5)/c as f32).sqrt();let t=(i as f32*0.618_034+0.3).fract();(1.-r,r*t)};let w=[a,b,1.-a-b];
    let s=[0,1,2].map(|z|p[0][z]*w[0]+p[1][z]*w[1]+p[2][z]*w[2]);let g=unit([0,1,2].map(|z|n[0][z]*w[0]+n[1][z]*w[1]+n[2][z]*w[2]));
    let e=v[0].c[3] as f32*w[0]+v[1].c[3] as f32*w[1]+v[2].c[3] as f32*w[2];worst=worst.max((sky.look(s,g,&sky.few) as f32-e).abs())}
   worst/255.});if e>0.14{put(edge_spot(&v[long],&v[(long+1)%3]),e*area.min(400.))}
  }
 }
 out
}
// Splits the chosen edges at their middle, for every face that has them.
type Chosen=std::collections::HashSet<u64,BuildHasherDefault<Fast>>;
fn divide(m:&mut Mesh,set:&Chosen)->usize{
 let mut mids:Map<(u32,u32),u32>=map();let mut added=0;let n=m.t.len();
 for k in 0..n{
  let f=m.t[k];let mut h=[u32::MAX;3];let mut c=0;
  for q in 0..3{
   let (a,b)=(f[q],f[(q+1)%3]);let (va,vb)=(m.v[a as usize],m.v[b as usize]);
   if !set.contains(&edge_spot(&va,&vb)){continue}
   let v=&mut m.v;
   h[q]=*mids.entry((a.min(b),a.max(b))).or_insert_with(||{
    let p=[0,1,2].map(|z|(va.p[z]+vb.p[z])>>1);let (x,y)=(unoct(va.n),unoct(vb.n));let n=if va.n==vb.n{va.n}else{oct(unit([x[0]+y[0],x[1]+y[1],x[2]+y[2]]))};
    let uv=[0,1].map(|z|((f32::from_bits(va.uv[z])+f32::from_bits(vb.uv[z]))*0.5).to_bits());let c=[0,1,2,3].map(|z|((va.c[z] as u16+vb.c[z] as u16+1)/2) as u8);
    v.push(Vx{p,n,uv,c,m:va.m});v.len() as u32-1});
   c+=1;
  }
  if c==0{continue}
  let r=(0..3).find(|&q|match c{1=>h[q]!=u32::MAX,2=>h[(q+2)%3]==u32::MAX,_=>true}).unwrap();
  let (a,b,d,x,y,z)=(f[r],f[(r+1)%3],f[(r+2)%3],h[r],h[(r+1)%3],h[(r+2)%3]);
  let new:Vec<[u32;3]>=match c{1=>vec![[a,x,d],[x,b,d]],2=>vec![[a,x,d],[x,y,d],[x,b,y]],_=>vec![[a,x,z],[x,b,y],[z,y,d],[x,y,z]]};
  let (co,ca)=(m.comp[k],m.cast[k]);m.t[k]=new[0];for t in &new[1..]{m.t.push(*t);m.comp.push(co);m.cast.push(ca);added+=1}
 }
 added
}

// ---- output -----------------------------------------------------------------
fn zig(v:i32)->u32{((v<<1)^(v>>31)) as u32}
fn plane16(o:&mut Vec<u8>,n:usize,f:impl Fn(usize)->i32){let s=o.len();o.resize(s+n*2,0);let mut last=0i32;for k in 0..n{let v=f(k);let d=((v-last) as i16) as i32;last=v;let z=(zig(d)&0xffff) as u16;o[s+k]=z as u8;o[s+n+k]=(z>>8) as u8}}
fn plane32(o:&mut Vec<u8>,n:usize,f:impl Fn(usize)->u32){let s=o.len();o.resize(s+n*4,0);let mut last=0i32;for k in 0..n{let v=f(k) as i32;let z=zig(v.wrapping_sub(last));last=v;for b in 0..4{o[s+k+b*n]=(z>>(8*b)) as u8}}}
#[derive(Default)]struct Out{pos:Vec<[u16;3]>,mat:Vec<u16>,nor:Vec<[i16;2]>,uv:Vec<[u32;2]>,col:Vec<[u8;4]>,idx:Vec<u32>,rows:Vec<u8>}
impl Out{
 // The container of format.js. head is the start of the JSON object without its end.
 fn pack(&self,head:&str)->Vec<u8>{
  let n=self.mat.len();let mut body:Vec<u8>=Vec::with_capacity(n*22+self.idx.len()*4);let mut sec=String::new();
  let mut add=|name:&str,body:&mut Vec<u8>,f:&mut dyn FnMut(&mut Vec<u8>)|{let s=body.len();f(body);let l=body.len()-s;while body.len()%4!=0{body.push(0)}if !sec.is_empty(){sec.push(',')}let _=write!(sec,"\"{}\":[{},{}]",name,s,l);};
  add("pos",&mut body,&mut |o|for c in 0..3{plane16(o,n,|k|self.pos[k][c] as i32)});
  add("mat",&mut body,&mut |o|plane16(o,n,|k|self.mat[k] as i32));
  add("nor",&mut body,&mut |o|for c in 0..2{plane16(o,n,|k|self.nor[k][c] as i32)});
  add("uv",&mut body,&mut |o|for c in 0..2{plane32(o,n,|k|self.uv[k][c])});
  add("col",&mut body,&mut |o|for c in 0..4{for v in &self.col{o.push(v[c])}});
  add("idx",&mut body,&mut |o|{let m=self.idx.len();let s=o.len();o.resize(s+m*4,0);let mut top=0i64;for (k,&i) in self.idx.iter().enumerate(){let z=zig((top-i as i64) as i32);if i as i64>=top{top=i as i64+1}for b in 0..4{o[s+k+b*m]=(z>>(8*b)) as u8}}});
  if !self.rows.is_empty(){add("rows",&mut body,&mut |o|o.extend_from_slice(&self.rows))}
  let mut js=format!("{},\"verts\":{},\"tris\":{},\"sec\":{{{}}}}}",head,n,self.idx.len()/3,sec).into_bytes();while js.len()%4!=0{js.push(32)}
  let mut out=Vec::with_capacity(8+js.len()+body.len());out.extend(0x3154565au32.to_le_bytes());out.extend((js.len() as u32).to_le_bytes());out.extend(js);out.extend(body);out
 }
}
// Order of triangles that reuses recent vertices (Sander, Nehab and Barczak 2007).
fn fan_order(t:&[[u32;3]],n:usize)->Vec<u32>{
 const SIZE:u32=20;let mut at=vec![0u32;n+1];for f in t{for &i in f{at[i as usize+1]+=1}}for k in 0..n{at[k+1]+=at[k]}
 let mut fill=at.clone();let mut ring=vec![0u32;t.len()*3];for (k,f) in t.iter().enumerate(){for &i in f{ring[fill[i as usize] as usize]=k as u32;fill[i as usize]+=1}}
 let mut live:Vec<u32>=(0..n).map(|k|at[k+1]-at[k]).collect();let mut stamp=vec![0u32;n];let mut time=SIZE+1;let mut dead:Vec<u32>=Vec::new();let mut done=vec![false;t.len()];let mut out=Vec::with_capacity(t.len());
 let mut scan=0usize;let mut cur=if t.is_empty(){-1}else{t[0][0] as i64};let mut near:Vec<u32>=Vec::new();
 while cur>=0{
  near.clear();let c=cur as usize;
  for &k in &ring[at[c] as usize..at[c+1] as usize]{let k=k as usize;if done[k]{continue}
   for &v in &t[k]{dead.push(v);near.push(v);live[v as usize]-=1;if time-stamp[v as usize]>SIZE{stamp[v as usize]=time;time+=1}}
   done[k]=true;out.push(k as u32)}
  let mut best=(-1i64,-1i64);
  for &v in &near{let i=v as usize;if live[i]>0{let mut p=0i64;if time-stamp[i]+2*live[i]<=SIZE{p=(time-stamp[i]) as i64}if p>best.0{best=(p,v as i64)}}}
  cur=best.1;
  if cur<0{while let Some(v)=dead.pop(){if live[v as usize]>0{cur=v as i64;break}}}
  // The next open triangle in the original order keeps neighbours together.
  if cur<0{while scan<t.len(){if !done[scan]{cur=t[scan][0] as i64;break}scan+=1}}
 }
 out
}
struct Tile{level:u8,i:i32,j:i32,tris:usize,verts:usize,rows:usize,bx:[f64;6],raw:usize,file:String,parts:usize}
struct Frame{base:[f64;3],sx:i32,sy:i32} // sx and sy: lattice steps per stored step
struct Class{cls:u8,two:bool}
// Sorts the triangles of a mesh into parts and appends them. cell(centroid) and small(triangle) come from the caller.
fn parts(o:&mut Out,m:&Mesh,fr:&Frame,step:[f64;3],ids:&[u16],class:impl Fn(usize)->Class,cell:impl Fn(&[P;3])->u8,small:impl Fn(usize)->bool,boxes:bool)->(String,[f64;6],usize){
 let mut keys:Vec<(u32,u32)>=Vec::with_capacity(m.t.len());
 let base=[(fr.base[0]*step[0]).round() as i32,(fr.base[1]*step[1]).round() as i32,(fr.base[2]*step[2]).round() as i32];
 let snap=|p:P|[(p[0]-base[0]+fr.sx/2)/fr.sx,(p[1]-base[1]+fr.sy/2)/fr.sy,(p[2]-base[2]+fr.sx/2)/fr.sx];
 let mut tally:Map<u32,u32>=map();
 for k in 0..m.t.len(){
  let p=m.corners(k);if fr.sx>1&&flat(&p.map(snap)){continue}
  let c=class(m.mat(k));let key=(c.cls as u32)<<16|(cell(&p) as u32)<<8|(c.two as u32)<<4|(!m.cast[k] as u32)<<1|small(k) as u32;
  if key&1==1{*tally.entry(key).or_insert(0)+=1}keys.push((key,k as u32));
 }
 // A handful of small things is not worth a range of its own.
 for k in &mut keys{if k.0&1==1&&tally[&k.0]<96{k.0&=!1}}
 keys.sort_unstable();
 let mut js=String::from("[");let mut all=[1e30f64,1e30,1e30,-1e30,-1e30,-1e30];let mut a=0;let mut count=0;let mut local=vec![u32::MAX;m.v.len()];
 while a<keys.len(){
  let key=keys[a].0;let mut b=a;while b<keys.len()&&keys[b].0==key{b+=1}
  let mut used:Vec<u32>=Vec::new();let mut t:Vec<[u32;3]>=Vec::with_capacity(b-a);
  for &(_,k) in &keys[a..b]{t.push(m.t[k as usize].map(|i|{if local[i as usize]==u32::MAX{local[i as usize]=used.len() as u32;used.push(i)}local[i as usize]}))}
  let (v0,i0)=(o.mat.len(),o.idx.len());let mut name=vec![u32::MAX;used.len()];let mut bx=[i32::MAX,i32::MAX,i32::MAX,i32::MIN,i32::MIN,i32::MIN];
  for k in fan_order(&t,used.len()){for i in t[k as usize]{
   if name[i as usize]==u32::MAX{
    name[i as usize]=o.mat.len() as u32;let v=&m.v[used[i as usize] as usize];let p=snap(v.p);
    for z in 0..3{assert!((0..=65535).contains(&p[z]),"vertex outside its tile: {:?}",v.p);bx[z]=bx[z].min(p[z]);bx[z+3]=bx[z+3].max(p[z])}
    o.pos.push(p.map(|x|x as u16));o.mat.push(ids[v.m as usize]);o.nor.push(v.n);o.uv.push(v.uv);o.col.push(v.c);
   }
   o.idx.push(name[i as usize])}}
  for &i in &used{local[i as usize]=u32::MAX}
  let mut w=[0f64;6];for z in 0..6{let s=if z%3==1{fr.sy}else{fr.sx} as f64/step[z%3];w[z]=fr.base[z%3]+bx[z] as f64*s}
  for z in 0..3{all[z]=all[z].min(w[z]);all[z+3]=all[z+3].max(w[z+3])}
  if count>0{js.push(',')}
  let _=write!(js,"{{\"cls\":{},\"cell\":{},\"i0\":{},\"ni\":{},\"v0\":{},\"nv\":{},\"two\":{},\"cast\":{},\"small\":{}",key>>16,key>>8&255,i0,o.idx.len()-i0,v0,o.mat.len()-v0,key>>4&1,1-(key>>1&1),key&1);
  if boxes{let _=write!(js,",\"box\":{}",list(&if fr.sx>1{[(w[0]*10.).floor()/10.,(w[1]*10.).floor()/10.,(w[2]*10.).floor()/10.,(w[3]*10.).ceil()/10.,(w[4]*10.).ceil()/10.,(w[5]*10.).ceil()/10.]}else{w}));}js.push('}');
  count+=1;a=b;
 }
 js.push(']');(js,all,count)
}
fn height(m:&Mesh)->(i32,i32){m.v.iter().fold((i32::MAX,i32::MIN),|a,v|(a.0.min(v.p[1]),a.1.max(v.p[1])))}

// ---- levels of detail ---------------------------------------------------------
struct Cut<'a>{part:Box<dyn Fn(&Comp,usize)->bool+Sync+'a>,error:f32,layer:f32,soil:f32,tone:f32,keep:f32}
fn open_edges(m:&Mesh)->Vec<u64>{
 let mut e:Vec<(u64,u64,u64)>=Vec::with_capacity(m.t.len()*3);
 for k in 0..m.t.len(){let h=m.corners(k).map(hash_p);for q in 0..3{let (a,b)=(h[q],h[(q+1)%3]);e.push((a.min(b),a.max(b),0))}}
 e.sort_unstable();let mut out=Vec::new();let mut a=0;while a<e.len(){let mut b=a;while b<e.len()&&e[b]==e[a]{b+=1}if b-a==1{out.push(e[a].0);out.push(e[a].1)}a=b}
 out.sort_unstable();out.dedup();out
}
// Places that open edges of two different tiles share. They must not move.
fn seams(threads:usize,lists:&[Vec<u64>])->Vec<u64>{
 let mut out:Vec<u64>=par(threads,64,|b|{let mut v:Vec<u64>=Vec::new();for l in lists{let a=l.partition_point(|h|((h>>58) as usize)<b);let e=l.partition_point(|h|((h>>58) as usize)<=b);v.extend(&l[a..e])}
  v.sort_unstable();let mut o:Vec<u64>=Vec::new();for k in 1..v.len(){if v[k]==v[k-1]&&o.last()!=Some(&v[k]){o.push(v[k])}}o}).concat();out.sort_unstable();out
}
fn reduce(m:&Mesh,comps:&[Comp],mats:&[Mat],locks:&[u64],c:&Cut)->Mesh{
 // Many small panels that cover a wall together are a wall: count what each 4 m block would lose.
 // Crumbs count less, or the goods in every shop window would stay.
 let block=|p:&[P;3]|{let s=4*256*3;(p[0][0]+p[1][0]+p[2][0]).div_euclid(s) as i64&0xfffff|((p[0][1]+p[1][1]+p[2][1]).div_euclid(s*YK) as i64&0xfffff)<<20|((p[0][2]+p[1][2]+p[2][2]).div_euclid(s) as i64&0xfffff)<<40};
 let mut cover:Map<(u64,u32),f32>=map();let mut lit:Map<u32,u8>=map();
 for k in 0..m.t.len(){
  let a=m.t[k].iter().map(|&i|m.v[i as usize].c[3]).max().unwrap();let e=lit.entry(m.comp[k]).or_insert(0);*e=(*e).max(a);
  let q=&comps[m.comp[k] as usize];if !(c.part)(q,m.mat(k))&&q.e[0]>c.error*3.{let p=m.corners(k);*cover.entry((block(&p) as u64,m.mat(k) as u32)).or_insert(0.)+=area_of(&p,YK as f64) as f32*if q.e[0]<0.45{0.35}else{1.}}
 }
 let mut s=Soup{pt:Vec::new(),lock:Vec::new(),lim:Vec::new(),w:Vec::new(),t:Vec::new(),tag:Vec::new()};
 let mut at:Vec<P>=Vec::new();let mut point:Map<P,u32>=map();let mut name=vec![u32::MAX;m.v.len()];
 let o=m.v.first().map_or([0;3],|v|v.p);
 for k in 0..m.t.len(){
  let i=m.mat(k);let q=&comps[m.comp[k] as usize];
  if lit[&m.comp[k]]<9&&!mats[i].ground{continue} // Nothing of it ever sees daylight: an interior.
  if !(c.part)(q,i){let p=m.corners(k);if cover.get(&(block(&p) as u64,i as u32)).map_or(true,|a|*a<c.keep){continue}}
  // Sides in the dark and the undersides of small things.
  if !mats[i].ground&&m.t[k].iter().all(|&v|{let v=&m.v[v as usize];v.c[3]<9||q.e[0]<4.&&v.n[0].unsigned_abs() as u32+v.n[1].unsigned_abs() as u32>0&&unoct(v.n)[1]< -0.9}){continue}
  let up=unoct(m.v[m.t[k][0] as usize].n)[1].abs()>0.9;let lim=if up&&mats[i].ground{if mats[i].sink>0.4{c.soil}else{c.layer}}else{c.error};
  let f=m.t[k].map(|v|{
   let v=v as usize;let x=&m.v[v];
   if name[v]==u32::MAX{
    let p=*point.entry(x.p).or_insert_with(||{at.push(x.p);s.pt.push([((x.p[0]-o[0]) as f64/LX) as f32,((x.p[1]-o[1]) as f64/LY) as f32,((x.p[2]-o[2]) as f64/LX) as f32]);
     s.lock.push(locks.binary_search(&hash_p(x.p)).is_ok());s.lim.push(f32::MAX);at.len() as u32-1});
    name[v]=s.w.len() as u32;s.w.push(Corner{p,n:unoct(x.n),uv:x.uv.map(f32::from_bits),c:x.c.map(|c|c as f32/255.),m:x.m});
   }
   let p=s.w[name[v] as usize].p as usize;s.lim[p]=s.lim[p].min(lim);name[v]});
  s.t.push(f);s.tag.push(m.comp[k]<<1|m.cast[k] as u32);
 }
 simplify::run(&mut s,0,c.error,c.tone);
 // From 140 m on nobody sees 8 mm of a texture or a 64th of the light: fewer different values, smaller files.
 let (w,at)=(&s.w,&at);let mut gone=vec![[0.;2];mats.len()];
 weld(s.t.iter().zip(&s.tag).map(|(t,&g)|{let c=t.map(|i|w[i as usize]);Tri{p:c.map(|c|at[c.p as usize]),n:c.map(|c|oct(c.n)),uv:c.map(|c|{let g=if mats[c.m as usize].uv==Uv::Metres{128.}else{2048.};c.uv.map(|v|(v*g).round()/g+0.)}),c:c.map(|c|[0,1,2,3].map(|z|{let g=if z<3{2.}else{4.};((c.c[z]*255./g).round()*g).clamp(0.,255.) as u8})),m:c[0].m,cast:g&1==1,comp:g>>1}}),s.t.len(),mats,&mut gone,&mut [0;2],YK as f64)
}

// ---- repeated objects ---------------------------------------------------------
// cell: south.js keeps 16 pictures in one and says per copy which one its front and back show
// (attribute surfaceTile, see faces). Copies with another cell are another kind.
struct Piece{geo:usize,start:usize,count:usize,mat:usize,rel:M,cell:Option<[f32;2]>}
struct Row{m:M,tint:[f32;3]}
struct Kind{name:String,levels:Vec<Vec<Piece>>,near:Vec<f64>,far:f64,shadow:f64,cast:bool,rows:Vec<Row>,kit:bool,bx:[f64;6],tris:usize,crews:Vec<u32>}
// behind: stands behind an opaque pane of the same window and is not seen from far.
struct Proto{levels:Vec<(Mesh,f64,[f64;3])>,stand:Mesh,behind:bool,lost:Vec<(usize,[f64;2])>}
// Faces of the box around a mesh with its most used material and mean colour: all but the
// bottom, or only the two wide ones of a flat thing. step: lattice steps per metre.
fn crate_of(m:&Mesh,thin:Option<usize>,step:f64,mats:&[Mat])->Mesh{
 let (mut lo,mut hi)=([i32::MAX;3],[i32::MIN;3]);let mut by:Map<u16,f64>=map();let mut sum=[0f64;7];
 for v in &m.v{for z in 0..3{lo[z]=lo[z].min(v.p[z]);hi[z]=hi[z].max(v.p[z])}}
 for k in 0..m.t.len(){*by.entry(m.mat(k) as u16).or_insert(0.)+=area_of(&m.corners(k),1.)}
 let mut l:Vec<(u16,f64)>=by.into_iter().collect();l.sort_by(|a,b|b.1.total_cmp(&a.1).then(a.0.cmp(&b.0)));let best=l[0].0;
 for k in 0..m.t.len(){if m.mat(k) as u16==best{let a=area_of(&m.corners(k),1.);for &i in &m.t[k]{let v=&m.v[i as usize];for z in 0..4{sum[z]+=a*v.c[z] as f64}for z in 0..2{sum[4+z]+=a*f32::from_bits(v.uv[z]) as f64}sum[6]+=a}}}
 let w=sum[6].max(1e-9);let c=[0,1,2,3].map(|z|(sum[z]/w).round() as u8);let metric=mats[best as usize].uv==Uv::Metres;let mut o=Mesh::default();
 for a in 0..3{for up in [false,true]{if thin.map_or(a==1&&!up,|t|t!=a){continue}
  if thin.is_some()&&!up&&mats[best as usize].two{continue}
  let (b,e)=((a+1)%3,(a+2)%3);let mut n=[0f32;3];n[a]=if up{1.}else{-1.};let v0=o.v.len() as u32;
  for (x,y) in [(0,0),(1,0),(1,1),(0,1)]{let mut p=[0;3];p[a]=if up{hi[a]}else{lo[a]};p[b]=if x==1{hi[b]}else{lo[b]};p[e]=if y==1{hi[e]}else{lo[e]};
   let uv=if metric{[(p[if b==1{e}else{b}] as f64/step) as f32,(p[if b==1{b}else{e}] as f64/step) as f32]}else{[(sum[4]/w) as f32,(sum[5]/w) as f32]};o.v.push(Vx{p,n:oct(n),uv:uv.map(f32::to_bits),c,m:best})}
  for t in if up{[[0,1,2],[0,2,3]]}else{[[0,2,1],[0,3,2]]}{o.t.push(t.map(|i|i+v0));o.comp.push(0);o.cast.push(m.cast.iter().any(|c|*c))}}}
 o
}
// Walls for the far levels. They are built of strips around their windows; each flat piece is
// replaced by its outline in as few triangles as possible, and the reveals go. The holes stay
// for level 1, where panes stand in them. fill: they are closed as well, and the wall takes a
// part of the shade of the windows that are lost.
fn plain_walls(m:&mut Mesh,mats:&[Mat],fill:bool)->usize{
 let mut id:Map<P,u32>=map();let mut at:Vec<V>=Vec::new();let o=m.v.first().map_or([0;3],|v|v.p);
 let pt:Vec<u32>=m.v.iter().map(|v|*id.entry(v.p).or_insert_with(||{at.push([((v.p[0]-o[0]) as f64/LX) as f32,((v.p[1]-o[1]) as f64/LY) as f32,((v.p[2]-o[2]) as f64/LX) as f32]);at.len() as u32-1})).collect();
 // Triangles of one part, material and direction, by the distance of their plane.
 let mut l:Vec<(u32,u16,[i16;2],f32,u32)>=(0..m.t.len()).filter(|&k|!mats[m.mat(k)].ground).map(|k|{let v=&m.v[m.t[k][0] as usize];(m.comp[k],v.m,v.n.map(|x|x>>7),dot(unoct(v.n),at[pt[m.t[k][0] as usize] as usize]),k as u32)}).collect();
 l.sort_by(|a,b|(a.0,a.1,a.2).cmp(&(b.0,b.1,b.2)).then(a.3.total_cmp(&b.3)).then(a.4.cmp(&b.4)));
 let mut group=vec![u32::MAX;m.t.len()];let mut span:Vec<(usize,usize)>=Vec::new();let mut a=0;
 while a<l.len(){let mut b=a+1;while b<l.len()&&(l[b].0,l[b].1,l[b].2)==(l[a].0,l[a].1,l[a].2)&&l[b].3-l[b-1].3<0.02{b+=1}for q in &l[a..b]{group[q.4 as usize]=span.len() as u32}span.push((a,b));a=b}
 let mut dead=vec![false;m.t.len()];let mut rims:Map<u32,(V,f32)>=map();let mut fresh:Vec<([u32;3],u32,bool)>=Vec::new();let mut closed=0;
 for &(a,b) in &span{
  if b-a<4{continue}
  let n=unoct(m.v[m.t[l[a].4 as usize][0] as usize].n);if n[1].abs()>0.5{continue}
  let mut edge:std::collections::BTreeMap<(u32,u32),i32>=Default::default();let mut corner:Map<u32,u32>=map();
  for q in &l[a..b]{let t=m.t[q.4 as usize];for z in 0..3{let (x,y)=(pt[t[z] as usize],pt[t[(z+1)%3] as usize]);corner.entry(x).or_insert(t[z]);if x<y{*edge.entry((x,y)).or_insert(0)+=1}else{*edge.entry((y,x)).or_insert(0)-=1}}}
  // Loops of the outline. Where several meet, turn as sharply as possible to keep them apart.
  let (ux,uy)={let u=unit([n[2],0.,-n[0]]);(u,cross(n,u))};let flat2=|i:u32|{let p=at[i as usize];(dot(p,ux),dot(p,uy))};
  // Walls are built of strips that meet in the middle of each other's edges. Cut every open
  // edge at the corners that lie on it, then what two strips share cancels out.
  if corner.len()>3000{continue}
  let mut dots:Vec<(u32,(f32,f32))>=corner.keys().map(|&i|(i,flat2(i))).collect();dots.sort_by_key(|q|q.0);
  let mut bits:std::collections::BTreeMap<(u32,u32),i32>=Default::default();
  for (&(x,y),&c) in &edge{if c==0{continue}
   let (p,q)=(flat2(x),flat2(y));let (dx,dy)=(q.0-p.0,q.1-p.1);let len=dx.hypot(dy);if len<1e-5{continue}
   let mut on:Vec<(f32,u32)>=dots.iter().filter_map(|&(i,o)|{let t=((o.0-p.0)*dx+(o.1-p.1)*dy)/len;let e=((o.0-p.0)*dy-(o.1-p.1)*dx).abs()/len;if i!=x&&i!=y&&e<0.009&&t>0.004&&t<len-0.004{Some((t,i))}else{None}}).collect();
   on.sort_by(|a,b|a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));let mut last=x;
   for i in on.iter().map(|q|q.1).chain([y]){if last<i{*bits.entry((last,i)).or_insert(0)+=c}else{*bits.entry((i,last)).or_insert(0)-=c}last=i}}
  let mut next:std::collections::BTreeMap<u32,Vec<u32>>=Default::default();for (&(x,y),&c) in &bits{for _ in 0..c.abs(){if c>0{next.entry(x).or_default().push(y)}else{next.entry(y).or_default().push(x)}}}
  let mut loops:Vec<Vec<u32>>=Vec::new();
  while let Some((&s,_))=next.iter().find(|e|!e.1.is_empty()){
   let mut way=vec![s];let mut prev=s;let mut cur=next.get_mut(&s).unwrap().pop().unwrap();
   while cur!=s&&way.len()<4000{
    way.push(cur);let Some(c)=next.get_mut(&cur)else{break};if c.is_empty(){break}
    let q=if c.len()==1{0}else{let (p,o)=(flat2(prev),flat2(cur));let back=(p.1-o.1).atan2(p.0-o.0);let mut best=(f32::MAX,0);for (k,&i) in c.iter().enumerate(){let e=flat2(i);let mut d=back-(e.1-o.1).atan2(e.0-o.0);while d<=1e-4{d+=std::f32::consts::TAU}if d<best.0{best=(d,k)}}best.1};
    prev=cur;cur=c.remove(q)}
   if cur==s{loops.push(way)}else{loops.clear();break}
  }
  let size=|w:&[u32]|{let p:Vec<(f32,f32)>=w.iter().map(|&i|flat2(i)).collect();(0..p.len()).map(|k|{let (a,b)=(p[k],p[(k+1)%p.len()]);(a.0-p[0].0)*(b.1-p[0].1)-(b.0-p[0].0)*(a.1-p[0].1)}).sum::<f32>()*0.5};
  let areas:Vec<f32>=loops.iter().map(|w|size(w)).collect();
  let whole_:f32=areas.iter().filter(|a|**a>0.).sum();let holes:f32=-areas.iter().filter(|a|**a<0.).sum::<f32>();
  if whole_<1.||fill&&(holes<0.05||areas.iter().any(|a|*a< -9.)){continue}
  let mut cut:Vec<[u32;3]>=Vec::new();let mut good=true;let mut had=0f32;
  let straight:Vec<Vec<(u32,(f32,f32))>>=loops.iter().map(|w|straighten(w.iter().map(|&i|(i,flat2(i))).collect())).collect();
  for (w,a) in straight.iter().zip(&areas){if *a<=0.{continue}
   let mine:Vec<&Vec<(u32,(f32,f32))>>=if fill{vec![]}else{straight.iter().zip(&areas).filter(|(h,b)|**b< -0.01&&h.len()>2&&within(h[0].1,w)).map(|h|h.0).collect()};
   let Some(ring)=stitch(w.clone(),mine)else{good=false;break};let p:Vec<(f32,f32)>=ring.iter().map(|q|q.1).collect();
   if !clip_ears(&p,&mut |t|{let (a,b,c)=(p[t[0]],p[t[1]],p[t[2]]);had+=((b.0-a.0)*(c.1-a.1)-(c.0-a.0)*(b.1-a.1))*0.5;cut.push(t.map(|i|corner[&ring[i].0]))}){good=false;break}}
  // Not simple, or no gain: the wall stays as it was built.
  let due=if fill{whole_}else{whole_-holes};if (had-due).abs()>0.02*due+0.02||cut.len()>=b-a{good=false}
  if !good{continue}
  for q in &l[a..b]{dead[q.4 as usize]=true}
  for (w,a) in loops.iter().zip(&areas){if *a<0.{for &i in w{rims.insert(i,(n,dot(n,at[i as usize])));}}}
  let dim=if fill{(1.-0.6*(holes/whole_).min(0.6)).powf(1./2.2)}else{1.};let (co,ca)=(l[a].0,m.cast[l[a].4 as usize]);let mut own:Map<u32,u32>=map();
  for t in cut{let t=t.map(|i|*own.entry(i).or_insert_with(||{let mut v=m.v[i as usize];for z in 0..3{v.c[z]=(v.c[z] as f32*dim).round() as u8}m.v.push(v);m.v.len() as u32-1}));fresh.push((t,co,ca))}
  closed+=1;
 }
 // Reveals start at the rim of a closed hole, stand across the wall and end behind it.
 for k in 0..m.t.len(){if dead[k]||group[k]==u32::MAX{continue}
  let t=m.t[k].map(|i|pt[i as usize]);let Some((n,e))=t.iter().find_map(|i|rims.get(i))else{continue};
  if dot(*n,unoct(m.v[m.t[k][0] as usize].n)).abs()<0.3&&t.iter().all(|&i|{let h=dot(*n,at[i as usize])-e;h<0.02&&h> -0.5}){dead[k]=true}}
 let keep:Vec<usize>=(0..m.t.len()).filter(|&k|!dead[k]).collect();
 let (mut t,mut c,mut s)=(Vec::new(),Vec::new(),Vec::new());for k in keep{t.push(m.t[k]);c.push(m.comp[k]);s.push(m.cast[k])}for (x,y,z) in fresh{t.push(x);c.push(y);s.push(z)}
 m.t=t;m.comp=c;m.cast=s;closed
}
// Walls of the far town as one flat shape each: pieces of one paint in one plane (15 cm, so a
// plinth counts as wall) between their highest and lowest line. Windows and doors are closed
// and darken the paint by their share. Takes the pieces out of m and returns the new shapes.
fn facades(m:&mut Mesh,mats:&[Mat])->Mesh{
 struct W{k:u32,m:u16,turn:i32,n:V,mid:V,area:f32,c:[f32;4],p:[V;3]}
 let o=m.v.first().map_or([0;3],|v|v.p);let at=|p:P|[((p[0]-o[0]) as f64/LX) as f32,((p[1]-o[1]) as f64/LY) as f32,((p[2]-o[2]) as f64/LX) as f32];
 let mut l:Vec<W>=Vec::new();
 for k in 0..m.t.len(){let g=&mats[m.mat(k)];if g.ground||g.cls>2||g.uv==Uv::Atlas{continue}
  let p=m.corners(k).map(at);let n=cross(sub(p[1],p[0]),sub(p[2],p[0]));let a=dot(n,n).sqrt();if a<1e-3||n[1].abs()>0.08*a{continue}
  let mut c=[0f32;4];for &i in &m.t[k]{for z in 0..4{c[z]+=m.v[i as usize].c[z] as f32/3.}}
  let n=unit([n[0],0.,n[2]]);l.push(W{k:k as u32,m:m.mat(k) as u16,turn:(n[0].atan2(n[2]).to_degrees()/2.).round() as i32,n,mid:[0,1,2].map(|z|(p[0][z]+p[1][z]+p[2][z])/3.),area:a*0.5,c,p})}
 // Pieces that touch, in cells of 4 m.
 let mut up:Vec<u32>=(0..l.len() as u32).collect();fn root(r:&mut [u32],mut a:u32)->u32{while r[a as usize]!=a{r[a as usize]=r[r[a as usize] as usize];a=r[a as usize]}a}
 let reach=|w:&W,z:usize|(w.p.iter().map(|p|p[z]).fold(f32::MAX,f32::min)-0.15,w.p.iter().map(|p|p[z]).fold(f32::MIN,f32::max)+0.15);
 let bx:Vec<[(f32,f32);3]>=l.iter().map(|w|[0,1,2].map(|z|reach(w,z))).collect();let mut cell:std::collections::BTreeMap<(i32,i32,i32),Vec<u32>>=Default::default();
 for (k,b) in bx.iter().enumerate(){let q=|v:f32|(v/4.).floor() as i32;for x in q(b[0].0)..=q(b[0].1){for y in q(b[1].0)..=q(b[1].1){for z in q(b[2].0)..=q(b[2].1){cell.entry((x,y,z)).or_default().push(k as u32)}}}}
 for list in cell.values(){for (i,&a) in list.iter().enumerate(){for &b in &list[i+1..]{
  let (x,y)=(&l[a as usize],&l[b as usize]);let turn=(x.turn-y.turn).rem_euclid(180);if x.m!=y.m||turn>1&&turn<179||(0..3).any(|z|(x.c[z]-y.c[z]).abs()>26.){continue}
  if (0..3).any(|z|bx[a as usize][z].0>bx[b as usize][z].1||bx[b as usize][z].0>bx[a as usize][z].1)||dot(x.n,sub(y.mid,x.mid)).abs()>0.15{continue}
  let (p,q)=(root(&mut up,a),root(&mut up,b));if p!=q{up[p.max(q) as usize]=p.min(q)}}}}
 let mut group:std::collections::BTreeMap<u32,Vec<u32>>=Default::default();for k in 0..l.len() as u32{let g=root(&mut up,k);group.entry(g).or_default().push(k)}
 let mut dead=vec![false;m.t.len()];let mut out=Mesh::default();
 struct Face{n:V,open:u8,at:Vec<V>,size:f32,v:(usize,usize),t:(usize,usize)}
 let mut made:Vec<Face>=Vec::new();
 for list in group.values(){
  let area:f32=list.iter().map(|&k|l[k as usize].area).sum();if area<4.{continue}
  let mean=|f:&dyn Fn(&W)->f32|list.iter().map(|&k|f(&l[k as usize])*l[k as usize].area).sum::<f32>()/area;
  let n=unit([mean(&|w|w.n[0]),0.,mean(&|w|w.n[2])]);let c=[mean(&|w|w.mid[0]),mean(&|w|w.mid[1]),mean(&|w|w.mid[2])];let ux=[n[2],0.,-n[0]];
  let tri:Vec<[(f32,f32);3]>=list.iter().map(|&k|l[k as usize].p.map(|p|{let q=sub(p,c);(dot(q,ux),q[1])})).collect();
  let mut us:Vec<f32>=tri.iter().flat_map(|t|t.iter().map(|p|p.0)).collect();us.sort_by(f32::total_cmp);let end=*us.last().unwrap();let mut keep:Vec<f32>=Vec::new();for u in us{if keep.last().map_or(true,|v|u-v>0.2){keep.push(u)}}if end-keep[keep.len()-1]>0.02{keep.push(end)}let us=keep;if us.len()<2{continue}
  // Highest and lowest point of the pieces at both ends of every strip.
  let mut line=vec![[(f32::MAX,f32::MIN);2];us.len()-1];
  for t in &tri{let (a,b)=(t.iter().map(|p|p.0).fold(f32::MAX,f32::min),t.iter().map(|p|p.0).fold(f32::MIN,f32::max));let from=us.partition_point(|u|*u<=a).saturating_sub(1);
   for s in from..line.len(){if us[s]>=b{break}let (x0,x1)=(us[s].max(a),us[s+1].min(b));if x1-x0<0.4*(us[s+1]-us[s]){continue}
    for (e,x) in [(0,x0+0.002),(1,x1-0.002)]{for z in 0..3{let (p,q)=(t[z],t[(z+1)%3]);if (p.0-x)*(q.0-x)<=0.&&(p.0-q.0).abs()>1e-5{let y=p.1+(q.1-p.1)*(x-p.0)/(q.0-p.0);line[s][e].0=line[s][e].0.min(y);line[s][e].1=line[s][e].1.max(y)}}}}}
  // Runs without a gap wider than a garage door.
  let empty=|s:usize|line[s][0].1<line[s][0].0||line[s][1].1<line[s][1].0;let mut runs:Vec<Vec<usize>>=Vec::new();
  for s in 0..line.len(){if empty(s){continue}match runs.last_mut(){Some(r) if us[s]-us[*r.last().unwrap()+1]<3.=>r.push(s),_=>runs.push(vec![s])}}
  let mut rings:Vec<Vec<(f32,f32)>>=Vec::new();let mut full=0f32;
  for r in &runs{
   let (mut low,mut high)=(Vec::new(),Vec::new());for &s in r{for e in 0..2{low.push((us[s+e],line[s][e].0));high.push((us[s+e],line[s][e].1))}}
   let (low,high)=(calm(&low,0.6),calm(&high,0.35));let mut ring=low;ring.extend(high.into_iter().rev());ring.dedup_by(|a,b|(a.0-b.0).hypot(a.1-b.1)<0.05);while ring.len()>2&&{let (a,b)=(ring[0],ring[ring.len()-1]);(a.0-b.0).hypot(a.1-b.1)<0.05}{ring.pop();}
   if ring.len()<3{continue}
   full+=(0..ring.len()).map(|k|{let (a,b)=(ring[k],ring[(k+1)%ring.len()]);a.0*b.1-b.0*a.1}).sum::<f32>()*0.5;rings.push(ring)}
  // Bars and lattices are no wall.
  if full<area*0.5||area<full*0.35{continue}
  for &k in list{dead[l[k as usize].k as usize]=true}
  let dim=(1.-0.6*(1.-area/full).clamp(0.,0.6)).powf(1./2.2);let tone=[0,1,2,3].map(|z|(mean(&|w|w.c[z])*if z<3{dim}else{1.}).round().clamp(0.,255.) as u8);
  let (mat,first)=(l[list[0] as usize].m,l[list[0] as usize].k as usize);let cast=list.iter().any(|&k|m.cast[l[k as usize].k as usize]);
  for mut ring in rings{
   let (w,h)=(ring.iter().map(|p|p.0).fold(f32::MIN,f32::max)-ring.iter().map(|p|p.0).fold(f32::MAX,f32::min),ring.iter().map(|p|p.1).fold(f32::MIN,f32::max)-ring.iter().map(|p|p.1).fold(f32::MAX,f32::min));
   if w<3.||h<1.5||w*h<18.{continue}
   // Down through the plinth that the far town leaves out.
   let deep=ring.iter().map(|p|p.1).fold(f32::MAX,f32::min);for p in &mut ring{if p.1<deep+0.3{p.1-=0.7}}
   // A picture lies on the whole wall as it lay on its largest piece.
   let lay=if mats[mat as usize].uv==Uv::Raw{let k=(0..list.len()).max_by(|&a,&b|l[list[a] as usize].area.total_cmp(&l[list[b] as usize].area).then(b.cmp(&a))).unwrap();let p=tri[k];let q=m.t[l[list[k] as usize].k as usize].map(|i|m.v[i as usize].uv.map(f32::from_bits));
    let e=(p[1].0-p[0].0)*(p[2].1-p[0].1)-(p[2].0-p[0].0)*(p[1].1-p[0].1);let slope=|f:&dyn Fn(usize)->f32|{let (x,y)=(f(1)-f(0),f(2)-f(0));let a=(x*(p[2].1-p[0].1)-y*(p[1].1-p[0].1))/e;let b=(y*(p[1].0-p[0].0)-x*(p[2].0-p[0].0))/e;(a,b,f(0)-a*p[0].0-b*p[0].1)};
    let (u,v)=(slope(&|i|q[i][0]),slope(&|i|q[i][1]));Some(([u.0,v.0],[u.1,v.1],[u.2-u.2.floor(),v.2-v.2.floor()]))}else{None};
   let left=ring.iter().map(|p|p.0).fold(f32::MAX,f32::min);
   let v=out.v.len() as u32;let mut t:Vec<[u32;3]>=Vec::new();if !clip_ears(&ring,&mut |q|t.push(q.map(|i|i as u32+v))){continue}
   let corners:Vec<V>=ring.iter().map(|p|[c[0]+ux[0]*p.0,c[1]+p.1,c[2]+ux[2]*p.0]).collect();
   made.push(Face{n,open:tone[3],size:(0..ring.len()).map(|k|{let (a,b)=(ring[k],ring[(k+1)%ring.len()]);a.0*b.1-b.0*a.1}).sum::<f32>()*0.5,at:corners.clone(),v:(out.v.len(),out.v.len()+ring.len()),t:(out.t.len(),out.t.len()+t.len())});
   for (p,w) in ring.iter().zip(&corners){out.v.push(Vx{p:[o[0]+(w[0] as f64*LX).round() as i32,o[1]+(w[1] as f64*LY).round() as i32,o[2]+(w[2] as f64*LX).round() as i32],n:oct(n),uv:if mats[mat as usize].uv==Uv::Metres{[(p.0-left).to_bits(),(p.1-deep+0.7).to_bits()]}else if let Some((a,b,c))=lay{[0,1].map(|z|(a[z]*p.0+b[z]*p.1+c[z]).to_bits())}else{[0,0]},c:tone,m:mat})}
   for q in t{out.t.push(q);out.comp.push(m.comp[first]);out.cast.push(cast)}}
 }
 m.sift(|k|!dead[k]);
 // Two skins of one wall end up on the same lattice point. The hidden one goes, a small panel
 // on a large wall goes, and what is left of such pairs moves apart by 35 cm.
 let mut order:Vec<usize>=(0..made.len()).collect();
 let mut gone=vec![false;out.t.len()];let mut off=vec![false;made.len()];let mut push=vec![false;made.len()];
 let wide:Vec<(f32,f32)>=made.iter().map(|f|(f.at.iter().map(|p|p[0]).fold(f32::MAX,f32::min),f.at.iter().map(|p|p[0]).fold(f32::MIN,f32::max))).collect();
 order.sort_by(|&a,&b|wide[a].0.total_cmp(&wide[b].0).then(a.cmp(&b)));
 for (i,&a) in order.iter().enumerate(){for &b in &order[i+1..]{
  if wide[b].0>wide[a].1+0.4{break}if off[a]{break}if off[b]||dot(made[a].n,made[b].n).abs()<0.996{continue}
  let (x,y)=(&made[a],&made[b]);let gap=dot(x.n,sub(y.at[0],x.at[0]));if gap.abs()>0.45{continue}
  let ux=[x.n[2],0.,-x.n[0]];let rect=|f:&Face|{let mut r=[f32::MAX,f32::MIN,f32::MAX,f32::MIN];for p in &f.at{let u=dot(sub(*p,x.at[0]),ux);r=[r[0].min(u),r[1].max(u),r[2].min(p[1]),r[3].max(p[1])]}r};
  let (p,q)=(rect(x),rect(y));let both=(p[1].min(q[1])-p[0].max(q[0])).max(0.)*(p[3].min(q[3])-p[2].max(q[2])-0.7).max(0.);if both<4.{continue}
  if dot(x.n,y.n)<0.{ // The inside of a thin wall. From this far one side stands for both.
   let less=if x.size>2.*y.size||x.open>=y.open&&y.size<2.*x.size{b}else{a};if both>0.6*made[less].size{off[less]=true}continue}
  let (front,back)=if gap<=0.{(a,b)}else{(b,a)};
  if both>0.7*made[back].size{off[back]=true}else if both>0.7*made[front].size&&made[front].size<0.4*made[back].size{off[front]=true}else if gap.abs()<0.35{push[front]=true}}}
 for (k,f) in made.iter().enumerate(){if off[k]{for t in f.t.0..f.t.1{gone[t]=true}}
  if push[k]{for v in &mut out.v[f.v.0..f.v.1]{v.p[0]+=(f.n[0]*0.35*LX as f32) as i32;v.p[2]+=(f.n[2]*0.35*LX as f32) as i32}}}
 out.sift(|k|!gone[k]);out
}
// A line with fewer points, right to e metres in height. Steps stay.
fn calm(l:&[(f32,f32)],e:f32)->Vec<(f32,f32)>{
 fn part(l:&[(f32,f32)],a:usize,b:usize,e:f32,o:&mut Vec<(f32,f32)>){
  let (p,q)=(l[a],l[b]);let d=((q.0-p.0).powi(2)+(q.1-p.1).powi(2)).sqrt().max(1e-6);let mut best=(e,0);
  for k in a+1..b{let v=if d<1e-3{(l[k].0-p.0).hypot(l[k].1-p.1)}else{((l[k].0-p.0)*(q.1-p.1)-(l[k].1-p.1)*(q.0-p.0)).abs()/d};if v>best.0{best=(v,k)}}
  if best.1>0{part(l,a,best.1,e,o);part(l,best.1,b,e,o)}else{o.push(q)}}
 let mut o=vec![l[0]];part(l,0,l.len()-1,e,&mut o);o
}
// Without the corners on a straight line, to 1.2 cm.
fn straighten(mut w:Vec<(u32,(f32,f32))>)->Vec<(u32,(f32,f32))>{
 let mut k=0;let mut still=0;while w.len()>3&&still<w.len(){let n=w.len();k%=n;let (a,b,c)=(w[(k+n-1)%n].1,w[k].1,w[(k+1)%n].1);let (dx,dy)=(c.0-a.0,c.1-a.1);let l=dx.hypot(dy);
  if l>1e-4&&((b.0-a.0)*dy-(b.1-a.1)*dx).abs()<0.012*l&&(b.0-a.0)*dx+(b.1-a.1)*dy>0.&&(c.0-b.0)*dx+(c.1-b.1)*dy>0.{w.remove(k);still=0}else{k+=1;still+=1}}
 w
}
fn within(p:(f32,f32),w:&[(u32,(f32,f32))])->bool{let mut o=false;for k in 0..w.len(){let (a,b)=(w[k].1,w[(k+1)%w.len()].1);if (a.1>p.1)!=(b.1>p.1)&&p.0<(b.0-a.0)*(p.1-a.1)/(b.1-a.1)+a.0{o=!o}}o}
// Cuts from the outline to every hole, so that one ring goes around both.
fn stitch(mut w:Vec<(u32,(f32,f32))>,mut holes:Vec<&Vec<(u32,(f32,f32))>>)->Option<Vec<(u32,(f32,f32))>>{
 let far=|h:&Vec<(u32,(f32,f32))>|(0..h.len()).max_by(|&a,&b|h[a].1.0.total_cmp(&h[b].1.0).then(b.cmp(&a))).unwrap();
 holes.sort_by(|a,b|b[far(b)].1.0.total_cmp(&a[far(a)].1.0).then(a[0].0.cmp(&b[0].0)));
 let turn=|a:(f32,f32),b:(f32,f32),c:(f32,f32)|(b.0-a.0)*(c.1-a.1)-(c.0-a.0)*(b.1-a.1);
 let cross=|a:(f32,f32),b:(f32,f32),c:(f32,f32),d:(f32,f32)|{if a==c||a==d||b==c||b==d{return false}turn(a,b,c)*turn(a,b,d)<=0.&&turn(c,d,a)*turn(c,d,b)<=0.};
 for q in 0..holes.len(){
  let h=holes[q];let m=far(h);let p=h[m].1;let mut l:Vec<(f32,usize)>=w.iter().enumerate().map(|(k,v)|((v.1.0-p.0).hypot(v.1.1-p.1),k)).collect();l.sort_by(|a,b|a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
  // The cut leaves the outline between its two neighbours there, and crosses nothing.
  let k=l.iter().map(|x|x.1).find(|&k|{let n=w.len();let (a,v,c)=(w[(k+n-1)%n].1,w[k].1,w[(k+1)%n].1);
   let inside=if turn(a,v,c)>=0.{turn(a,v,p)>1e-6&&turn(v,c,p)>1e-6}else{!(turn(a,v,p)<=1e-6&&turn(v,c,p)<=1e-6)};
   inside&&!(0..n).any(|e|cross(p,v,w[e].1,w[(e+1)%n].1))&&!holes[q..].iter().any(|h|(0..h.len()).any(|e|cross(p,v,h[e].1,h[(e+1)%h.len()].1)))})?;
  let mut add:Vec<(u32,(f32,f32))>=(0..=h.len()).map(|e|h[(m+e)%h.len()]).collect();add.push(w[k]);w.splice(k+1..k+1,add);
 }
 Some(w)
}
// Triangles of a simple outline that runs against the clock. False when it is not simple.
fn clip_ears(p:&[(f32,f32)],f:&mut dyn FnMut([usize;3]))->bool{
 if p.len()<3||p.len()>600{return false}
 let mut l:Vec<usize>=(0..p.len()).collect();let turn=|a:usize,b:usize,c:usize|(p[b].0-p[a].0)*(p[c].1-p[a].1)-(p[c].0-p[a].0)*(p[b].1-p[a].1);
 while l.len()>3{
  let n=l.len();let mut best=(f32::MAX,n);
  for k in 0..n{let (a,b,c)=(l[(k+n-1)%n],l[k],l[(k+1)%n]);let t=turn(a,b,c);
   if t.abs()<1e-5{best=(-1.,k);break} // On a straight line: no area, just leave it out.
   if t<0.{continue}
   if l.iter().any(|&q|q!=a&&q!=b&&q!=c&&turn(a,b,q)>1e-5&&turn(b,c,q)>1e-5&&turn(c,a,q)>1e-5){continue}
   let d=(p[c].0-p[a].0).hypot(p[c].1-p[a].1);if d<best.0{best=(d,k)}}
  if best.1==n{return false}
  let k=best.1;if best.0>=0.{f([l[(k+n-1)%n],l[k],l[(k+1)%n]])}l.remove(k);
 }
 if turn(l[0],l[1],l[2])>0.{f([l[0],l[1],l[2]])}
 true
}
fn ranges(j:&J,g:&Geo)->Vec<(usize,usize,usize)>{ // start, count, material
 let gs=j.get("groups");if !gs.arr().is_empty(){return gs.arr().iter().map(|r|(r.at(0).u(),r.at(1).f(1e18).min(g.corners() as f64) as usize,r.at(2).u())).collect()}
 vec![(0,g.corners(),j.get("mat").u())]
}

// What a far level is made of: triangles by the length of their part and by family.
fn why(name:&str,l:&[Mesh],comps:&[Comp],mats:&[Mat]){
 let edge=[0.7f32,1.5,3.,6.,12.,30.,1e9];let mut by:[[usize;4];7]=[[0;4];7];let mut f:std::collections::BTreeMap<String,[usize;7]>=Default::default();
 for m in l{for k in 0..m.t.len(){let c=&comps[m.comp[k] as usize];let a=edge.iter().position(|e|c.e[0]<*e).unwrap();let b=if c.e[1]<0.3{0}else if c.e[1]<1.{1}else if c.e[1]<3.{2}else{3};by[a][b]+=1;let i=m.mat(k);f.entry(mats[i].family.clone()+if mats[i].ground{" (ground)"}else{""}).or_default()[a]+=1}}
 println!("{}: longest side below 0.7 1.5 3 6 12 30 m and more; second side below 0.3 1 3 m and more",name);for (e,r) in edge.iter().zip(&by){println!("  {:>6} {:?}",if *e>1e8{0.}else{*e},r)}
 let mut v:Vec<_>=f.into_iter().collect();v.sort_by_key(|x|std::cmp::Reverse(x.1.iter().sum::<usize>()));for (n,c) in v.iter().take(16){println!("  {:>7} {:?} {}",c.iter().sum::<usize>(),c,n)}
}
fn main(){
 let args:Vec<String>=env::args().collect();if args.len()<3{eprintln!("tiles <raw folder> <out folder> [--rays=64] [--threads=n] [--only=x0,z0,x1,z1] [--no-sky] [--no-split]");std::process::exit(2)}
 let opt=|k:&str|args.iter().find_map(|a|a.strip_prefix(&format!("--{}=",k)).map(|s|s.to_string()));let flag=|k:&str|args.iter().any(|a|a==&format!("--{}",k));
 let (raw,out)=(args[1].clone(),args[2].clone());let threads=opt("threads").map_or_else(||thread::available_parallelism().map_or(8,|n|n.get()),|v|v.parse().unwrap());
 let rays:usize=opt("rays").map_or(64,|v|v.parse().unwrap());
 let only:Option<Vec<f64>>=opt("only").map(|s|s.split(',').map(|v|v.parse().unwrap()).collect());
 let clock=Instant::now();let say=|s:String|println!("{:6.1} s  {}",clock.elapsed().as_secs_f64(),s);

 // ---- 1: read -----------------------------------------------------------------
 let scene=json(&format!("{}/scene.json",raw)).expect("scene.json");
 let rule_file=opt("materials").unwrap_or_default();let rules=json(&rule_file);
 let bin=Bin(bytes(&format!("{}/geo.bin",raw)).expect("geo.bin"));
 let place=|j:&J|if j.none(){None}else{Some(if let Some(v)=j.num(){v as usize}else{j.at(0).u()})};
 let geos:Vec<Geo>=scene.get("geos").arr().iter().map(|g|{let i=g.get("index");
  Geo{pos:g.get("pos").at(0).u(),n:g.get("pos").at(1).u(),nor:place(g.get("nor")),uv:place(g.get("uv")),col:place(g.get("col")),idx:if i.none(){None}else{Some((i.at(0).u(),i.at(1).u(),i.at(2).f(4.) as usize))}}}).collect();
 let none=J::Null;
 let mats:Vec<Mat>=scene.get("materials").arr().iter().enumerate().map(|(k,m)|material(k,m,rules.as_ref().map_or(&none,|r|r.get(&k.to_string())),m.get("map").num().map_or(&none,|t|scene.get("textures").at(t as usize).get("wrap")))).collect();
 let mut d=Dump{bin,geos,mats};let nm=d.mats.len();
 say(format!("read {} geometries, {} materials, {} MB",d.geos.len(),nm,d.bin.0.len()>>20));

 let mut items:Vec<Item>=Vec::new();let mut hidden=vec![0f64;nm];let mut skipped=0usize;
 for j in scene.get("meshes").arr(){
  if !j.get("near").yes(true){skipped+=1;continue}
  let g=j.get("geo").u();let m=j.get("m");let m=from_three(|k|m.at(k).f(if k%5==0{1.}else{0.}));if retired(&m){skipped+=1;continue}
  for (start,count,mat) in ranges(j,&d.geos[g]){items.push(Item{geo:g,start,count,mat,m,tint:[1.;3],cast:j.get("cast").yes(true),cell:None})}
 }
 let single=items.len();
 // Instanced sets. Sets that stand side by side with the same placements are parts of one object.
 struct Set<'a>{j:&'a J,rows:Vec<M>,tint:Option<usize>,parent:String,cells:Option<usize>}
 let sets:Vec<Set>=scene.get("sets").arr().iter().filter(|j|j.get("near").yes(true)).map(|j|{let at=j.get("matrices").u();let n=j.get("count").u();
  let path=match j.get("path"){J::Arr(v)=>v.iter().map(|x|x.u().to_string()).collect::<Vec<_>>().join("/"),p=>p.str().to_string()};let cut=path.rfind(|c|c=='/'||c=='.'||c==',').unwrap_or(0);
  Set{j,rows:(0..n).map(|k|from_three(|q|d.bin.f(at+k*64+q*4) as f64)).collect(),tint:place(j.get("colors")),parent:path[..cut].to_string(),cells:place(j.get("extra").get("surfaceTile"))}}).collect();
 let mut kinds:Vec<Kind>=Vec::new();let mut known:Map<u64,usize>=map();
 let push_kind=|kinds:&mut Vec<Kind>,known:&mut Map<u64,usize>,k:Kind|{
  let mut h=k.cast as u64;for l in &k.levels{h=mix(h,77);for p in l{h=mix(mix(mix(h,p.geo as u64),(p.start as u64)<<32|p.count as u64),p.mat as u64);if let Some(c)=p.cell{h=mix(h,(c[0].to_bits() as u64)<<32|c[1].to_bits() as u64)}for v in p.rel{h=mix(h,(v*4096.).round() as i64 as u64)}}}
  let h=fin(h);match known.get(&h){Some(&i)=>{let o:&mut Kind=&mut kinds[i];o.rows.extend(k.rows);if !o.crews.contains(&k.crews[0]){o.crews.push(k.crews[0])}o.far=o.far.max(k.far);o.shadow=o.shadow.max(k.shadow)}None=>{known.insert(h,kinds.len());kinds.push(k)}}
 };
 let mirror:M=[-1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.,0.];
 let mut a=0;let mut crew=0u32;
 while a<sets.len(){
  let s=&sets[a];let live:Vec<bool>=s.rows.iter().map(|m|!retired(m)).collect();let lead=s.rows.iter().position(|m|!retired(m)&&inverse(m).is_some());
  // Parts of one window with colours of their own (frame, pane, room behind it) form a crew.
  let mate=a>0&&{let t:&Set=&sets[a-1];t.parent==s.parent&&t.rows.len()==s.rows.len()&&[0,s.rows.len()/2,s.rows.len()-1].iter().all(|&k|(0..3).all(|z|(t.rows[k][z*4+3]-s.rows[k][z*4+3]).abs()<0.6))};
  if !mate{crew+=1}
  let colour=|s:&Set,k:usize|s.tint.map_or([1.;3],|o|d.bin.v3(o,k));
  let mut b=a+1;let mut rel=vec![ONE];
  if let (Some(l),None)=(lead,s.cells){let inv=inverse(&s.rows[l]).unwrap();
   while b<sets.len()&&b-a<24{let t=&sets[b];if t.cells.is_some(){break}
    if t.parent!=s.parent||t.rows.len()!=s.rows.len()||t.j.get("cast").yes(true)!=s.j.get("cast").yes(true){break}
    if (0..s.rows.len()).any(|k|{let (x,y)=(colour(s,k),colour(t,k));(0..3).any(|z|(x[z]-y[z]).abs()>0.004)}){break}
    let r=times(&inv,&t.rows[l]);
    let same=(0..s.rows.len()).all(|k|{if !live[k]{return retired(&t.rows[k])}let e=times(&s.rows[k],&r);let big=column(&t.rows[k],0).max(column(&t.rows[k],1)).max(column(&t.rows[k],2)).max(1e-3);
     (0..12).all(|z|(e[z]-t.rows[k][z]).abs()<if z%4==3{0.002}else{0.002*big})});
    if !same{break}rel.push(r);b+=1}}
  let cell=|k:usize|s.cells.map(|o|d.bin.v2(o,k));let mut cells:Vec<Option<[f32;2]>>=(0..s.rows.len()).map(cell).collect();cells.sort_by_key(|c|c.map(|c|c.map(f32::to_bits)));cells.dedup();
  for cell_ in cells{for flip in [false,true]{
   let rows:Vec<Row>=(0..s.rows.len()).filter(|&k|live[k]&&(det(&s.rows[k])<0.)==flip&&cell(k)==cell_).map(|k|Row{m:if flip{times(&s.rows[k],&mirror)}else{s.rows[k]},tint:colour(s,k)}).collect();
   if rows.is_empty(){continue}
   let pieces:Vec<Piece>=(a..b).flat_map(|q|{let j=sets[q].j;let g=j.get("geo").u();let r=if flip{times(&mirror,&rel[q-a])}else{rel[q-a]};ranges(j,&d.geos[g]).into_iter().map(move |(start,count,mat)|Piece{geo:g,start,count,mat,rel:r,cell:cell_}).collect::<Vec<_>>()}).collect();
   push_kind(&mut kinds,&mut known,Kind{name:s.j.get("name").str().to_string(),levels:vec![pieces],near:vec![],far:0.,shadow:0.,cast:s.j.get("cast").yes(true),rows,kit:false,bx:[0.;6],tris:0,crews:vec![crew]});
  }}
  for q in a..b{for k in 0..sets[q].rows.len(){if !live[k]{hidden[sets[q].j.get("mat").u().min(nm.max(1)-1)]+=1.}}}
  a=b;
 }
 drop(sets);
 // Kit fields: placements of a named model with levels made by hand.
 for j in scene.get("fields").arr(){
  let model=scene.get("kit").arr().iter().find(|k|k.get("name").str()==j.get("name").str());let Some(model)=model else{eprintln!("field without a model: {}",j.get("name").str());continue};
  let levels:Vec<Vec<Piece>>=model.get("levels").arr().iter().map(|l|l.arr().iter().flat_map(|p|{let g=p.get("geo").u();let m=p.get("m");let rel=from_three(|k|m.at(k).f(if k%5==0{1.}else{0.}));
   ranges(p,&d.geos[g]).into_iter().map(move |(start,count,mat)|Piece{geo:g,start,count,mat,rel,cell:None}).collect::<Vec<_>>()}).collect()).collect();
  if levels.is_empty(){continue}
  let at=j.get("rows").u();let n=j.get("count").u();let stride=j.get("stride").f(16.) as usize;
  let tints=place(j.get("colors"));
  let all:Vec<Row>=(0..n).map(|k|Row{m:if stride==16{from_three(|q|d.bin.f(at+k*64+q*4) as f64)}else{
    let v=|q:usize|d.bin.f(at+(k*stride+q)*4) as f64;let s=if stride>4{v(4)}else{1.};let (c,n)=(v(3).cos()*s,v(3).sin()*s);[c,0.,n,v(0),0.,s,0.,v(1),-n,0.,c,v(2)]},tint:tints.map_or([1.;3],|o|d.bin.v3(o,k))}).filter(|r|!retired(&r.m)).collect();
  let near:Vec<f64>=match j.get("near"){J::Arr(v)=>v.iter().map(|x|x.f(55.)).collect(),x=>vec![x.f(55.)]};
  for flip in [false,true]{
   let rows:Vec<Row>=all.iter().filter(|r|(det(&r.m)<0.)==flip).map(|r|Row{m:if flip{times(&r.m,&mirror)}else{r.m},tint:r.tint}).collect();if rows.is_empty(){continue}
   let levels=levels.iter().map(|l|l.iter().map(|p|Piece{rel:if flip{times(&mirror,&p.rel)}else{p.rel},..*p}).collect()).collect();
   push_kind(&mut kinds,&mut known,Kind{name:j.get("name").str().to_string(),levels,near:near.clone(),far:j.get("far").f(520.),shadow:j.get("shadowFar").f(170.),cast:j.get("cast").yes(j.get("shadowFar").f(170.)>0.),rows,kit:true,bx:[0.;6],tris:0,crews:vec![0]});
  }
 }
 // Size of each kind, then: which tile gets rows, which gets the triangles themselves.
 let sized:Vec<([f64;6],usize)>=par(threads,kinds.len(),|k|{let mut b=[1e30f64,1e30,1e30,-1e30,-1e30,-1e30];let mut n=0;
  // The size takes in the coarser levels too: a model made by hand may be wider there.
  for (q,l) in kinds[k].levels.iter().enumerate(){for p in l{faces(&d,&Item{geo:p.geo,start:p.start,count:p.count,mat:p.mat,m:p.rel,tint:[1.;3],cast:true,cell:p.cell},[1.;3],[0.;3],|_,_,_,w|{if q==0{n+=1}for q in w{for z in 0..3{b[z]=b[z].min(q[z]);b[z+3]=b[z+3].max(q[z])}}})}}(b,n)});
 for (k,(b,n)) in kinds.iter_mut().zip(sized){k.bx=b;k.tris=n}
 let centre=|k:&Kind,r:&Row|move_p(&r.m,[(k.bx[0]+k.bx[3])/2.,(k.bx[1]+k.bx[4])/2.,(k.bx[2]+k.bx[5])/2.]);
 let tile_at=|p:[f64;3]|((p[0]/TILE).floor() as i32,(p[2]/TILE).floor() as i32);
 // Rule for repeated objects, per kind for the whole town (T triangles, N copies):
 //   triangles in the tiles when N < 6 or T*N <= PLAIN, a row per copy otherwise.
 // A kind that is drawn from rows somewhere costs its draws anyway, so it uses rows everywhere.
 // Copies with a flattened matrix have no inverse for their normals and are always written out.
 let plain:usize=opt("plain").map_or(40_000,|v|v.parse().unwrap());
 let mut placed:Vec<(usize,(i32,i32),Vec<u32>)>=Vec::new();let mut kept:Map<(i32,i32),Vec<usize>>=map();let mut is_proto=vec![false;kinds.len()];let mut spread=(0usize,0usize);
 for (k,kind) in kinds.iter().enumerate(){
  if kind.tris==0{continue}
  let mut by:Vec<((i32,i32),u32)>=kind.rows.iter().enumerate().map(|(q,r)|(tile_at(centre(kind,r)),q as u32)).collect();by.sort();
  let mut a=0;while a<by.len(){
   let mut b=a;while b<by.len()&&by[b].0==by[a].0{b+=1}
   let (t,n,all)=(kind.tris,b-a,kind.rows.len());let flat=by[a..b].iter().any(|x|inverse(&kind.rows[x.1 as usize].m).is_none());
   if all<6||t*all<=plain||flat{
    spread.0+=n;spread.1+=t*n;
    for x in &by[a..b]{let r=&kind.rows[x.1 as usize];for p in &kind.levels[0]{items.push(Item{geo:p.geo,start:p.start,count:p.count,mat:p.mat,m:times(&r.m,&p.rel),tint:r.tint,cast:kind.cast,cell:p.cell})}}
   }else{kept.entry(by[a].0).or_default().push(placed.len());placed.push((k,by[a].0,by[a..b].iter().map(|x|x.1).collect()));is_proto[k]=true}
   a=b;
  }
 }
 say(format!("{} meshes, {} retired or far, {} kinds of repeated objects: {} copies written out ({} triangles), {} kinds stay prototypes in {} groups",single,skipped,kinds.len(),spread.0,spread.1,is_proto.iter().filter(|v|**v).count(),placed.len()));

 if flag("plan"){
  for limit in [10_000,20_000,40_000,80_000,160_000,320_000]{let (mut n,mut t)=(0,0);for k in &kinds{if k.rows.len()<6||k.tris*k.rows.len()<=limit{t+=k.tris*k.rows.len()}else{n+=1}}println!("limit {:>7}: {:>4} prototypes, {:.2} M triangles written out",limit,n,t as f64/1e6)}
  let mut l:Vec<&Kind>=kinds.iter().collect();l.sort_by_key(|k|std::cmp::Reverse(k.tris*k.rows.len()));
  for k in l.iter().take(70){println!("{:>7} x {:>5} = {:>6.2} M  parts {:>2} size {:?} {}",k.rows.len(),k.tris,(k.rows.len()*k.tris) as f64/1e6,k.levels[0].len(),[0,1,2].map(|z|((k.bx[z+3]-k.bx[z])*100.).round()/100.),k.name.split(" < ").next().unwrap())}
  return
 }

 // ---- 2: triangles into tiles ---------------------------------------------------
 let mut used=vec![false;d.geos.len()];for i in &items{used[i.geo]=true}for (k,q) in kinds.iter().enumerate(){if is_proto[k]{for l in &q.levels{for p in l{used[p.geo]=true}}}}
 let labels:Vec<(Vec<u32>,u32)>=par(threads,d.geos.len(),|k|if used[k]{separate(&d,&d.geos[k])}else{(vec![],0)});
 // ---- prototypes ------------------------------------------------------------------
 let proto_ids:Vec<usize>=(0..kinds.len()).filter(|&k|is_proto[k]).collect();let mut proto_of=vec![usize::MAX;kinds.len()];for (n,&k) in proto_ids.iter().enumerate(){proto_of[k]=n}
 let no_sky=flag("no-sky");
 let mut protos:Vec<Proto>=par(threads,proto_ids.len(),|n|{
  let kind=&kinds[proto_ids[n]];let b=kind.bx;let size=(0..3).map(|z|b[z+3]-b[z]).fold(0.,f64::max).max(0.01)*1.05+0.02;
  // The finest power of two that still fits 16 bits, for level 0 to 3.
  let mut step=8192f64;while (size+0.12)*step>65000.{step/=2.}let shift=[b[0]-0.06,b[1]-0.06,b[2]-0.06];
  let mut gone=vec![[0.;2];nm];let mut area=vec![0.;nm];let mut first:Option<Vec<[f64;2]>>=None;
  let mut levels:Vec<(Mesh,Vec<Comp>)>=kind.levels.iter().take(3).map(|l|{
   let mut c=Vec::new();let mut t=Vec::new();for p in l{whole(&d,&labels[p.geo],&Item{geo:p.geo,start:p.start,count:p.count,mat:p.mat,m:p.rel,tint:[1.;3],cast:kind.cast,cell:p.cell},[step;3],shift,&mut c,&mut area,|x|t.push(x))}
   let n=t.len();let m=weld(t.into_iter(),n,&d.mats,&mut gone,&mut [0;2],1.);if first.is_none(){first=Some(gone.clone())}(m,c)}).collect();
  // Doubles and slivers of the first level in square metres, for the balance per family.
  let lost:Vec<(usize,[f64;2])>=first.unwrap_or_default().iter().enumerate().filter(|(_,g)|g[0]+g[1]>0.).map(|(k,g)|(k,g.map(|v|v*(LX/step).powi(2)))).collect();
  // Shade from the object on itself.
  if !no_sky{for (m,_) in &mut levels{
   let at=|p:P|[(p[0] as f64/step) as f32,(p[1] as f64/step) as f32,(p[2] as f64/step) as f32];
   let solid:Vec<Solid>=(0..m.t.len()).filter(|&k|d.mats[m.mat(k)].cls<2).map(|k|(m.corners(k).map(at),d.mats[m.mat(k)].soft)).collect();
   let tree=plant(vec![grow(&solid)]);let sky=Sky{tree,rays:pattern(rays),few:vec![],dozen:vec![],up:vec![]};let mut done:Map<u64,u8>=map();
   for v in &mut m.v{let s=Spot{p:v.p,n:v.n};v.c[3]=*done.entry(spot_hash(&s)).or_insert_with(||sky.open(at(s.p),unoct(s.n)))}}}
  let reduced=|m:&Mesh,c:&[Comp],cut:f32,bar:f32,target:usize,error:f32,tone:f32|->Mesh{
   let mut s=Soup{pt:vec![],lock:vec![],lim:vec![],w:vec![],t:vec![],tag:vec![]};let mut point:Map<P,u32>=map();let mut at:Vec<P>=vec![];let mut name=vec![u32::MAX;m.v.len()];
   for k in 0..m.t.len(){let q=&c[m.comp[k] as usize];if q.e[0]<cut||q.e[1]<bar&&q.e[0]<size as f32*0.3{continue}
    let f=m.t[k].map(|v|{let v=v as usize;let x=&m.v[v];if name[v]==u32::MAX{let p=*point.entry(x.p).or_insert_with(||{at.push(x.p);s.pt.push(x.p.map(|c|(c as f64/step) as f32));s.lock.push(false);s.lim.push(f32::MAX);at.len() as u32-1});
      name[v]=s.w.len() as u32;s.w.push(Corner{p,n:unoct(x.n),uv:x.uv.map(f32::from_bits),c:x.c.map(|c|c as f32/255.),m:x.m})}name[v]});s.t.push(f);s.tag.push(m.comp[k]<<1|m.cast[k] as u32)}
   simplify::run(&mut s,target,error,tone);
   let mut g=vec![[0.;2];nm];let (w,at)=(&s.w,&at);
   weld(s.t.iter().zip(&s.tag).map(|(t,&g)|{let c=t.map(|i|w[i as usize]);Tri{p:c.map(|c|at[c.p as usize]),n:c.map(|c|oct(c.n)),uv:c.map(|c|c.uv),c:c.map(|c|c.c.map(|v|(v*255.).round().clamp(0.,255.) as u8)),m:c[0].m,cast:g&1==1,comp:g>>1}}),s.t.len(),&d.mats,&mut g,&mut [0;2],1.)
  };
  // Objects without levels of their own get one: small parts go, the rest is simplified.
  if levels.len()==1&&kind.tris>60{
   let (m,c)=&levels[0];let cut=(size as f32*0.06).min(0.2);let low=reduced(m,c,cut,cut*0.12,m.t.len()/8,(size as f32*0.02).min(0.05),0.3);
   if !low.t.is_empty()&&low.t.len()*10<m.t.len()*8{let c=c.clone();levels.push((low,c))}
  }
  // The stand in for rays and for the far levels: right to 7 cm in the town, colours may blend.
  let big=kind.rows.iter().take(64).map(|r|(0..3).map(|z|column(&r.m,z)).fold(0.,f64::max)).fold(0.,f64::max).max(0.01) as f32;
  let (m,c)=levels.last().unwrap();let mut stand=m.clone();
  // Things that stand around in tens of thousands get a coarser one, up to 30 cm.
  if m.t.len()>12{let aim=(300_000/kind.rows.len().max(1)).max(12);let mut e=0.07f32;loop{let s=reduced(m,c,0.3/big,0.06/big,2,e/big,1.);if !s.t.is_empty()&&s.t.len()<stand.t.len(){stand=s}if stand.t.len()<=aim||e>0.29{break}e*=1.6}
   // Of loose leaves a few are left, larger by as much as the others covered.
   let n=c.len();if d.mats[m.mat(0)].cls==1&&n>=8&&m.t.len()>aim*2{
    let left=(aim*n/m.t.len()).max(5);let grow=((n as f64/left as f64).sqrt()*0.85).max(1.);let mut mid=vec![[0f64;4];n];
    for (q,&c) in m.t.iter().zip(&m.comp){for &i in q{for z in 0..3{mid[c as usize][z]+=m.v[i as usize].p[z] as f64}mid[c as usize][3]+=1.}}
    let mut o=Mesh::default();for k in 0..m.t.len(){let g=m.comp[k] as usize;if (g+1)*left/n==g*left/n{continue}
     let at=o.v.len() as u32;for &i in &m.t[k]{let mut v=m.v[i as usize];for z in 0..3{let c=mid[g][z]/mid[g][3];v.p[z]=((c+(v.p[z] as f64-c)*grow).round() as i32).clamp(0,65535)}o.v.push(v)}
     o.t.push([at,at+1,at+2]);o.comp.push(g as u32);o.cast.push(m.cast[k])}
    stand=o}
   // A heap of small things (firewood, leaves) stays a heap of small things: a box in its colours.
   let b=kind.bx;let w=[0,1,2].map(|z|(b[z+3]-b[z])*big as f64);if stand.t.len()>aim.max(40)&&w.iter().all(|v|*v>0.3){stand=crate_of(m,None,step,&d.mats)}}
  // Flat things: a card with two sides when they are mostly closed. Of open frames only bars
  // of 9 cm and more are left, that is half a pixel at 140 m, and only their wide faces.
  {let b=kind.bx;let w=[0,1,2].map(|z|(b[z+3]-b[z])*big as f64);let a=if w[0]<=w[1]&&w[0]<=w[2]{0}else if w[1]<=w[2]{1}else{2};let (x,y)=(w[(a+1)%3],w[(a+2)%3]);
   if w[a]<0.35&&x.min(y)>=0.3&&stand.t.len()>if d.mats[levels[0].0.mat(0)].pane{2}else{4}{
    let m=&levels[0].0;let mut face=[0f64;2];let scale=(big as f64/step).powi(2);
    for k in 0..m.t.len(){let p=m.corners(k);let q=p.map(|p|p.map(|v|v as f32));let n=unit(cross(sub(q[1],q[0]),sub(q[2],q[0])));if n[a].abs()>0.8{face[(n[a]>0.) as usize]+=area_of(&p,1.)*n[a].abs() as f64*LX*LX*scale}}
    let front=face[0].max(face[1]);
    if front>=0.5*x*y{stand=crate_of(m,Some(a),step,&d.mats)}
    else if x.max(y)>4.{} // A pole with its arms is not a frame.
    else if front/(2.*(x+y))<0.09{stand=Mesh::default()}
    else{let keep:Vec<bool>=(0..stand.t.len()).map(|k|{let q=stand.corners(k).map(|p|p.map(|v|v as f32));unit(cross(sub(q[1],q[0]),sub(q[2],q[0])))[a].abs()>0.5}).collect();
     let mut o=Mesh{v:stand.v.clone(),..Default::default()};for k in 0..stand.t.len(){if keep[k]{o.t.push(stand.t[k]);o.comp.push(stand.comp[k]);o.cast.push(stand.cast[k])}}stand=o}
   }}
  Proto{levels:levels.into_iter().map(|(m,_)|(m,step,shift)).collect(),stand,behind:false,lost}
 });
 // Where a card stands for the opaque glass of a window, nobody sees the room behind it.
 {let mut glass:Vec<u32>=Vec::new();let all_pane=|p:&Proto|!p.stand.t.is_empty()&&(0..p.stand.t.len()).all(|k|d.mats[p.stand.mat(k)].pane);
  for (n,p) in protos.iter().enumerate(){if all_pane(p){glass.extend(&kinds[proto_ids[n]].crews)}}glass.sort();
  for n in 0..protos.len(){let q=&kinds[proto_ids[n]];if !q.kit&&!all_pane(&protos[n])&&q.bx[0].max(q.bx[1]).is_finite()&&q.crews.iter().any(|c|glass.binary_search(c).is_ok()){protos[n].behind=true}}}
 say(format!("{} prototypes, {} triangles in their first level",protos.len(),protos.iter().map(|p|p.levels[0].0.t.len()).sum::<usize>()));
 let dir=format!("{}/.raw",out);let _=fs::remove_dir_all(&dir);fs::create_dir_all(&dir).expect("out folder");
 let save=|name:&str,data:&[u8]|fs::write(format!("{}/{}",dir,name),data).expect("write");
 // Wires stay lines: pairs of points, one run per object. After them the dump is not needed.
 let mut wires=String::new();
 {let mut data:Vec<u8>=Vec::new();let mut n=0;
  for l in scene.get("lines").arr(){let (at,c)=(l.get("pos").at(0).u(),l.get("pos").at(1).u());let from=data.len()/12;let mut put=|k:usize|data.extend_from_slice(&d.bin.0[at+k*12..at+k*12+12]);
   if l.get("pairs").yes(true){for k in 0..c-c%2{put(k)}}else{for k in 1..c{put(k-1);put(k)}}
   let count=data.len()/12-from;if count==0{continue}if n>0{wires.push(',')}n+=1;
   let c=l.get("color");let _=write!(wires,"\n{{\"name\":{},\"color\":{},\"opacity\":{},\"from\":{},\"count\":{}}}",quote(l.get("name").str()),list(&[c.at(0).f(0.),c.at(1).f(0.),c.at(2).f(0.)]),l.get("opacity").f(1.),from,count);}
  if !data.is_empty(){save("lines.bin",&data)}}
 // fields.js draws the hills around the town itself, on the same heights as the coarse soil of
 // the base mesh. In both at once they flicker through each other, so the soil ends where the
 // live hills have reached their full height: its constants 4000, 3000 and 540.
 let outer=scene.get("liveWhy").arr().iter().any(|w|w.at(2).str().contains("outer terrain"));
 let beyond=|t:&Tri|outer&&d_soil(&d.mats[t.m as usize])&&{let c=|z:usize|((t.p[0][z] as i64+t.p[1][z] as i64+t.p[2][z] as i64) as f64/3./LX).abs();c(0)>4540.||c(2)>3540.};
 let from={let f=scene.get("source");(f.get("hash").str().to_string(),f.get("commit").str().to_string())};drop(scene);
 {let mut l:Vec<(usize,usize,usize)>=(0..protos.len()).map(|n|{let k=&kinds[proto_ids[n]];(protos[n].stand.t.len()*k.rows.len(),n,k.rows.len())}).collect();l.sort_by_key(|a|std::cmp::Reverse(*a));
  say(format!("stand ins would be {:.2} M triangles in all, most: {}",l.iter().map(|a|a.0).sum::<usize>() as f64/1e6,l.iter().take(8).map(|a|{let p=&protos[a.1];format!("{} {}x{} of {}",kinds[proto_ids[a.1]].name.split(" < ").next().unwrap().trim_start_matches("House part "),a.2,p.stand.t.len(),p.levels[0].0.t.len())}).collect::<Vec<_>>().join(", ")))}
 let mut chunks:Vec<(usize,usize)>=Vec::new();{let (mut s,mut n)=(0,0);for k in 0..items.len(){n+=items[k].count/3+40;if n>30000{chunks.push((s,k+1));s=k+1;n=0}}if s<items.len(){chunks.push((s,items.len()))}}
 let steps=[LX,LY,LX];
 struct Sorted{tiles:Vec<((i32,i32),Vec<Tri>)>,comps:Vec<Comp>,area:Vec<f64>,outer:Vec<f64>,cuts:usize}
 let mut sorted:Vec<Sorted>=par(threads,chunks.len(),|k|{
  let mut o=Sorted{tiles:vec![],comps:vec![],area:vec![0.;nm],outer:vec![0.;nm],cuts:0};let mut at:Map<(i32,i32),usize>=map();
  for it in &items[chunks[k].0..chunks[k].1]{
   let Sorted{tiles,comps,area,outer,cuts}=&mut o;
   let mut put=|key:(i32,i32),t:Tri|{if let Some(b)=&only{let (x,z)=(key.0 as f64*TILE,key.1 as f64*TILE);if x+TILE<b[0]||x>b[2]||z+TILE<b[1]||z>b[3]{return}}
    let i=*at.entry(key).or_insert_with(||{tiles.push((key,vec![]));tiles.len()-1});tiles[i].1.push(t)};
   whole(&d,&labels[it.geo],it,steps,[0.;3],comps,area,|t|{if beyond(&t){outer[t.m as usize]+=area_of(&t.p,YK as f64);return}let key=key_of(&t.p);if hangs(&t.p,key){*cuts+=1;slice(&t,&mut put)}else{put(key,t)}});
  }
  for t in &mut o.tiles{t.1.shrink_to_fit()}
  o});
 d.bin.0=Bytes::Own(vec![]);drop(labels);drop(items);
 let mut comps:Vec<Comp>=Vec::new();let mut offs=Vec::new();let mut area=vec![0f64;nm];let mut hills=vec![0f64;nm];let mut cuts=0;
 for s in &mut sorted{offs.push(comps.len() as u32);comps.append(&mut s.comps);cuts+=s.cuts;for k in 0..nm{area[k]+=s.area[k];hills[k]+=s.outer[k]}}
 let mut where_:Vec<((i32,i32),usize,usize)>=Vec::new();for (c,s) in sorted.iter().enumerate(){for (q,t) in s.tiles.iter().enumerate(){where_.push((t.0,c,q))}}where_.sort();
 let mut keys:Vec<(i32,i32)>=where_.iter().map(|w|w.0).collect();keys.extend(placed.iter().map(|p|p.1));keys.sort();keys.dedup();
 if let Some(b)=&only{keys.retain(|k|{let (x,z)=(k.0 as f64*TILE,k.1 as f64*TILE);!(x+TILE<b[0]||x>b[2]||z+TILE<b[1]||z>b[3])})}
 let slots:Vec<Vec<Mutex<Vec<Tri>>>>=sorted.into_iter().map(|s|s.tiles.into_iter().map(|t|Mutex::new(t.1)).collect()).collect();
 let n0:usize=slots.iter().flatten().map(|m|m.lock().unwrap().len()).sum();
 say(format!("{} triangles in {} tiles, {} separate parts, {} oversize triangles cut",n0,keys.len(),comps.len(),cuts));

 // Far country: tiles that hold nothing but coarse soil, with no neighbour that holds
 // more, are drawn from level 2 alone. They get no files of their own.
 let near_town:Vec<bool>={
  let rich:Vec<bool>=par(threads,keys.len(),|k|{if kept.contains_key(&keys[k]){return true}let a=where_.partition_point(|w|w.0<keys[k]);let b=where_.partition_point(|w|w.0<=keys[k]);
   where_[a..b].iter().any(|w|slots[w.1][w.2].lock().unwrap().iter().any(|t|{let m=&d.mats[t.m as usize];let e=comps[(t.comp+offs[w.1]) as usize].e;!(m.ground&&e[0]>300.)}))});
  let at:Map<(i32,i32),usize>={let mut m=map();for (k,v) in keys.iter().enumerate(){m.insert(*v,k);}m};
  keys.iter().map(|k|(-2..=2).any(|i|(-2..=2).any(|j|at.get(&(k.0+i,k.1+j)).map_or(false,|&q|rich[q])))).collect()};
 say(format!("{} tiles are far country",near_town.iter().filter(|v|!**v).count()));

 // ---- 3: weld -------------------------------------------------------------------
 // Only the materials that lost something: 50 000 tiles times 1000 materials are a gigabyte.
 let made:Vec<(Mesh,Vec<(usize,[f64;2])>,[usize;2])>=par(threads,keys.len(),|k|{
  let a=where_.partition_point(|w|w.0<keys[k]);let b=where_.partition_point(|w|w.0<=keys[k]);let mut gone=vec![[0.;2];nm];let mut lost=[0;2];
  let mine:Vec<(u32,Vec<Tri>)>=where_[a..b].iter().map(|w|(offs[w.1],std::mem::take(&mut *slots[w.1][w.2].lock().unwrap()))).collect();let hint=mine.iter().map(|m|m.1.len()).sum();
  let m=weld(mine.into_iter().flat_map(|(o,v)|v.into_iter().map(move |mut t|{t.comp+=o;t})),hint,&d.mats,&mut gone,&mut lost,YK as f64);(m,gone.into_iter().enumerate().filter(|g|g.1!=[0.;2]).collect(),lost)});
 drop(slots);
 let mut meshes=Vec::with_capacity(made.len());let mut gone=vec![[0f64;2];nm];let mut lost=[0usize;2];
 for (m,g,l) in made{meshes.push(m);for (k,g) in g{gone[k][0]+=g[0];gone[k][1]+=g[1]}lost[0]+=l[0];lost[1]+=l[1]}
 for (k,_,rows) in &placed{let p=&protos[proto_of[*k]];if p.lost.is_empty(){continue}
  let size:f64=rows.iter().map(|&r|{let m=&kinds[*k].rows[r as usize].m;let c=[0,1,2].map(|z|column(m,z));(c[0]*c[1]+c[1]*c[2]+c[0]*c[2])/3.}).sum();
  for (m,g) in &p.lost{gone[*m][0]+=g[0]*size;gone[*m][1]+=g[1]*size}}
 let n1:usize=meshes.iter().map(|m|m.t.len()).sum();let v1:usize=meshes.iter().map(|m|m.v.len()).sum();
 say(format!("welded: {} triangles, {} vertices; dropped {} collapsed and {} duplicate",n1,v1,lost[0],lost[1]));

 // A row written out as triangles of its stand in, for rays and for the far levels.
 let far_tris=|k:usize,r:&Row,comp:u32,alpha:u8,f:&mut dyn FnMut(Tri)|{
  let p=&protos[proto_of[k]];let ((_,step,shift),m)=(&p.levels[0],&p.stand);let c=cof(&r.m);let turn=if det(&r.m)<0.{-1f64}else{1.};let t:[f32;3]=r.tint;
  let at:Vec<P>=m.v.iter().map(|v|{let w=move_p(&r.m,[shift[0]+v.p[0] as f64/step,shift[1]+v.p[1] as f64/step,shift[2]+v.p[2] as f64/step]);[(w[0]*LX).round() as i32,(w[1]*LY).round() as i32,(w[2]*LX).round() as i32]}).collect();
  let nor:Vec<[i16;2]>=m.v.iter().map(|v|{let n=unoct(v.n).map(|x|x as f64*turn);oct(unit([0,1,2].map(|z|(c[z*3]*n[0]+c[z*3+1]*n[1]+c[z*3+2]*n[2]) as f32)))}).collect();
  let white=t==[1.;3];
  for q in 0..m.t.len(){let i=m.t[q].map(|x|x as usize);
   f(Tri{p:i.map(|x|at[x]),n:i.map(|x|nor[x]),uv:i.map(|x|m.v[x].uv.map(f32::from_bits)),c:i.map(|x|{let c=m.v[x].c;let a=(c[3] as u16*alpha as u16/255) as u8;if white{[c[0],c[1],c[2],a]}else{[tint(untint(c[0])*t[0]),tint(untint(c[1])*t[1]),tint(untint(c[2])*t[2]),a]}}),m:m.v[i[0]].m,cast:m.cast[q],comp})}
 };

 // ---- 4: openness ---------------------------------------------------------------
 let mut extra=0usize;let mut rows_open:Vec<Vec<u8>>=placed.iter().map(|p|vec![255;p.2.len()]).collect();
 if !no_sky{
  let trees=par(threads,keys.len(),|k|{
   let m=&meshes[k];let mut solid:Vec<Solid>=(0..m.t.len()).filter(|&q|d.mats[m.mat(q)].cls<2&&comps[m.comp[q] as usize].e[0]>0.25).map(|q|(m.corners(q).map(metres),d.mats[m.mat(q)].soft)).collect();
   if let Some(l)=kept.get(&keys[k]){for &g in l{let (kind,_,rows)=&placed[g];let p=&protos[proto_of[*kind]];
    // Tiny repeated things throw no shade worth the memory.
    let b=kinds[*kind].bx;let n=p.stand.t.len()*rows.len();
    for &r in rows{let r=&kinds[*kind].rows[r as usize];let mut e=[0,1,2].map(|z|(b[z+3]-b[z])*column(&r.m,z));e.sort_by(|a,b|b.total_cmp(a));if n>400_000||e[1]<0.5||e[2]<0.1{continue}
     far_tris(*kind,r,0,255,&mut |t|if d.mats[t.m as usize].cls<2{solid.push((t.p.map(metres),d.mats[t.m as usize].soft))})}}}
   grow(&solid)});
  let tree=plant(trees);{let (n,l)=tree.trees.iter().fold((0,0),|a,t|(a.0+t.nodes.len(),a.1+t.leaves.len()));say(format!("ray trees: {} groups, {} triangle blocks, {} MB",n,l,(n*std::mem::size_of::<Node>()+l*std::mem::size_of::<Leaf>())>>20))}
  let sky=Sky{tree,rays:pattern(rays),few:pattern(rays/2),dozen:pattern(12),up:pattern(22)};
  let shared:Vec<Mutex<Mesh>>=meshes.into_iter().map(Mutex::new).collect();
  // Heavy tiles first, so that no thread is left alone with one at the end.
  let mut order:Vec<usize>=(0..keys.len()).collect();order.sort_by_key(|&k|(std::cmp::Reverse(shared[k].lock().unwrap().v.len()),k));
  let turned:usize=par(threads,keys.len(),|q|face_out(&mut shared[order[q]].lock().unwrap(),&sky,&d.mats)).iter().sum();
  say(format!("{} two sided faces turned to the open side",turned));
  par(threads,keys.len(),|q|shine(&mut shared[order[q]].lock().unwrap(),&sky,0,&comps));
  say("openness at the original corners".into());
  if !flag("no-split"){
   let budget=n1*28/100;let known:Vec<Mutex<Map<u64,f32>>>=keys.iter().map(|_|Mutex::new(map())).collect();let mut quiet=vec![false;keys.len()];
   for round in 0..10{
    let want:Vec<Vec<(f32,u64)>>=par(threads,keys.len(),|q|{let k=order[q];if quiet[k]{return vec![]}uneven(&shared[k].lock().unwrap(),&sky,&d.mats,&mut known[k].lock().unwrap())});
    let mut all:Vec<(f32,u32,u64)>=want.iter().enumerate().flat_map(|(q,l)|{let k=order[q] as u32;l.iter().map(move |e|(e.0,k,e.1))}).collect();
    all.sort_by(|a,b|b.0.total_cmp(&a.0).then(a.1.cmp(&b.1)).then(a.2.cmp(&b.2)));
    // An edge between two coplanar triangles costs two more triangles, any other one.
    let room=(budget-extra.min(budget))/2;let asked=all.len();all.truncate(room);if all.len()<asked.min(200).max(1){break}
    let set:Chosen=all.iter().map(|e|e.2).collect();let mut asks=vec![false;keys.len()];for e in &all{asks[e.1 as usize]=true}
    let n:usize=par(threads,keys.len(),|q|{let k=order[q];let mut m=shared[k].lock().unwrap();let v=m.v.len();let n=divide(&mut m,&set);if n>0{m.trim();shine(&mut m,&sky,v,&comps)}n}).iter().sum();
    if asked==all.len(){for k in 0..keys.len(){quiet[k]=!asks[k]}}
    extra+=n;say(format!("round {}: {} uneven edges, {} split, {} triangles added",round+1,asked,all.len(),n));
   }
  }
  par(threads,keys.len(),|k|unbleed(&mut shared[k].lock().unwrap()));
  rows_open=par(threads,placed.len(),|g|{let (kind,_,rows)=&placed[g];let k=&kinds[*kind];rows.iter().map(|&r|{
   // The most open side of the box around a copy, without its underside.
   let r=&k.rows[r as usize];let mut b=Bx::NIL;for c in 0..8{let p=move_p(&r.m,[k.bx[if c&1==0{0}else{3}],k.bx[if c&2==0{1}else{4}],k.bx[if c&4==0{2}else{5}]]);b.pt(p.map(|v|v as f32))}
   let m=[0,1,2].map(|z|(b.lo[z]+b.hi[z])/2.);let mut best=0;
   for (n,p) in [([0f32,1.,0.],[m[0],b.hi[1]+0.05,m[2]]),([1.,0.,0.],[b.hi[0]+0.05,m[1],m[2]]),([-1.,0.,0.],[b.lo[0]-0.05,m[1],m[2]]),([0.,0.,1.],[m[0],m[1],b.hi[2]+0.05]),([0.,0.,-1.],[m[0],m[1],b.lo[2]-0.05])]{best=best.max(sky.look(p,n,&sky.few))}best}).collect()});
  meshes=shared.into_iter().map(|m|m.into_inner().unwrap()).collect();
  say(format!("openness done, {} triangles added ({:.1} percent)",extra,extra as f64*100./n1.max(1) as f64));
 }

 // ---- 5: files --------------------------------------------------------------------
 let ids:Vec<u16>=d.mats.iter().map(|m|m.id).collect();
 let class=|k:usize|Class{cls:d.mats[k].cls,two:d.mats[k].two};
 let step_y=|yr:i32|{let mut s=1;while yr/s>65000&&s<YK{s*=2}s};
 let head=|i:i32,j:i32,level:u8,f:&Frame,parts:&str,sets:&str|{let (s,y)=(f.sx as f64/LX,f.sy as f64/LY);format!("{{\"i\":{},\"j\":{},\"level\":{},\"base\":{},\"step\":{}{},\"parts\":{},\"sets\":{}",i,j,level,list(&f.base),s,if y!=s{format!(",\"stepY\":{}",y)}else{String::new()},parts,sets)};
 let frame=|key:(i32,i32),m:&Mesh|{let (lo,hi)=height(m);let b=if lo>hi{0.}else{(lo as f64/LY).floor()-1.};let sy=if lo>hi{1}else{step_y(hi-(b*LY) as i32)};Frame{base:[key.0 as f64*TILE-64.,b,key.1 as f64*TILE-64.],sx:1,sy}};
 let mut outland=hills;for k in 0..keys.len(){if !near_town[k]{let m=&meshes[k];for t in 0..m.t.len(){outland[m.mat(t)]+=area_of(&m.corners(t),YK as f64)}}}
 let mut tiles:Vec<Tile>=par(threads,keys.len(),|k|{
  if !near_town[k]{return None}
  let (key,m)=(keys[k],&meshes[k]);let fr=frame(key,m);let mut o=Out::default();
  let (js,mut bx,np)=parts(&mut o,m,&fr,steps,&ids,class,|p|{let q=|z:usize,t:i32|((p[0][z]+p[1][z]+p[2][z])/3-t*EDGE).clamp(0,EDGE-1)/(EDGE/4);(q(2,key.1)*4+q(0,key.0)) as u8},|t|comps[m.comp[t] as usize].e[0]<0.35,true);
  let mut sj=String::from("[");let mut rows=0;
  if let Some(l)=kept.get(&key){for (n,&g) in l.iter().enumerate(){
   let (kind,_,list_)=&placed[g];let q=&kinds[*kind];
   let slim=|m:&M|{let s=column(m,1);let e=1e-4*s.max(1e-3);(m[1].abs()<e&&m[4].abs()<e&&m[6].abs()<e&&m[9].abs()<e&&(m[0]-m[10]).abs()<e&&(m[2]+m[8]).abs()<e&&((m[0]*m[0]+m[2]*m[2]).sqrt()-s).abs()<e&&m[5]>0.).then(||(m[2].atan2(m[0]),s))};
   let full=list_.iter().any(|&r|slim(&q.rows[r as usize].m).is_none());let off=o.rows.len();let mut b=[1e30f64,1e30,1e30,-1e30,-1e30,-1e30];
   for (z,&r) in list_.iter().enumerate(){let r=&q.rows[r as usize];
    if full{for v in r.m{o.rows.extend((v as f32).to_le_bytes())}}else{let (yaw,s)=slim(&r.m).unwrap();for v in [r.m[3],r.m[7],r.m[11],yaw,s]{o.rows.extend((v as f32).to_le_bytes())}}
    o.rows.extend([tint(r.tint[0]),tint(r.tint[1]),tint(r.tint[2]),rows_open[g][z]]);
    for c in 0..8{let p=move_p(&r.m,[q.bx[if c&1==0{0}else{3}],q.bx[if c&2==0{1}else{4}],q.bx[if c&4==0{2}else{5}]]);for z in 0..3{b[z]=b[z].min(p[z]);b[z+3]=b[z+3].max(p[z])}}}
   for z in 0..3{bx[z]=bx[z].min(b[z]);bx[z+3]=bx[z+3].max(b[z+3])}
   if n>0{sj.push(',')}let _=write!(sj,"{{\"proto\":{},\"count\":{},\"off\":{},\"full\":{},\"cast\":{},\"box\":{}}}",proto_of[*kind],list_.len(),off,full as u8,q.cast as u8,list(&b.map(r3)));rows+=list_.len();
  }}sj.push(']');
  let data=o.pack(&head(key.0,key.1,0,&fr,&js,&sj));let file=format!("0_{}_{}.bin",key.0,key.1);save(&file,&data);
  Some(Tile{level:0,i:key.0,j:key.1,tris:o.idx.len()/3,verts:o.mat.len(),rows,bx,raw:data.len(),file,parts:np})}).into_iter().flatten().collect();
 let shown:usize=placed.iter().filter(|p|keys.binary_search(&p.1).is_ok()).map(|p|kinds[p.0].tris*p.2.len()).sum::<usize>()+tiles.iter().map(|t|t.tris).sum::<usize>();
 say(format!("level 0: {} tiles, {} MB before compression, {:.1} M triangles with all copies",tiles.len(),tiles.iter().map(|t|t.raw).sum::<usize>()>>20,shown as f64/1e6));
 // Distances at which the coarser levels take over. Own levels wait until their error falls below a pixel.
 let near_of=|n:usize|{let k=&kinds[proto_ids[n]];let size=(0..3).map(|z|k.bx[z+3]-k.bx[z]).fold(0.,f64::max);
  let mut v=if k.kit&&!k.near.is_empty(){k.near.clone()}else{vec![(size*14.).clamp(12.,60.).round()]};v.truncate(protos[n].levels.len()-1);v};
 {
  let mut o=Out::default();let mut js=String::from("[");
  for (n,p) in protos.iter().enumerate(){
   let k=&kinds[proto_ids[n]];if n>0{js.push(',')}
   let _=write!(js,"{{\"name\":{},\"count\":{},\"box\":{},\"near\":{},\"far\":{},\"shadowFar\":{},\"levels\":[",quote(&k.name),k.rows.len(),list(&k.bx.map(r3)),list(&near_of(n)),k.far,k.shadow);
   for (q,(m,step,shift)) in p.levels.iter().enumerate(){
    let (v0,i0)=(o.mat.len(),o.idx.len());let shift=shift.map(|v|(v*step).round()/step);let fr=Frame{base:shift,sx:1,sy:1};
    // The mesh already counts from the shift, so it is packed from zero.
    let (pj,_,_)=parts(&mut o,m,&Frame{base:[0.;3],..fr},[*step;3],&ids,class,|_|0,|_|false,false);
    if q>0{js.push(',')}let _=write!(js,"{{\"base\":{},\"step\":{},\"v0\":{},\"nv\":{},\"i0\":{},\"ni\":{},\"tris\":{},\"parts\":{}}}",list(&p.levels[q].2),1./step,v0,o.mat.len()-v0,i0,o.idx.len()-i0,m.t.len(),pj);
   }
   js.push_str("]}");
  }
  js.push(']');let data=o.pack(&format!("{{\"i\":0,\"j\":0,\"level\":-1,\"base\":[0,0,0],\"step\":1,\"parts\":[],\"protos\":{}",js));save("protos.bin",&data);
 }

 // Level 1 and 2.
 let edges=par(threads,keys.len(),|k|open_edges(&meshes[k]));let locks=seams(threads,&edges);drop(edges);
 let mat_of=&d.mats;
 // 140 m: one pixel of a 1080 line picture is about 0.16 m wide.
 let one=Cut{part:Box::new(|c,m|{let g=&mat_of[m];if g.ground&&c.area>4.{return true}if g.cls==3&&c.e[1]<0.3{return false}c.area>0.5&&(c.e[0]>=0.9&&c.e[1]>=0.25||c.e[0]>=7.&&c.e[1]>=0.08)||g.pane&&c.e[1]>=0.45}),error:0.1,layer:0.006,soil:0.03,tone:0.18,keep:3.};
 let base=comps.len() as u32;
 // Rows count as one part each, with the size of the whole object.
 let mut row_comps:Vec<Comp>=Vec::new();let mut row_at=Vec::new();for (k,_,rows) in &placed{row_at.push(base+row_comps.len() as u32);let q=&kinds[*k];for &r in rows{let r=&q.rows[r as usize];let mut e=[0,1,2].map(|z|((q.bx[z+3]-q.bx[z])*column(&r.m,z)) as f32);e.sort_by(|a,b|b.total_cmp(a));row_comps.push(Comp{e,area:2.*(e[0]*e[1]+e[1]*e[2]+e[0]*e[2])})}}
 comps.append(&mut row_comps);
 let n2:usize=meshes.iter().map(|m|m.t.len()).sum();let meshes:Vec<Mutex<Mesh>>=meshes.into_iter().map(Mutex::new).collect();
 let ones:Vec<Mesh>=par(threads,keys.len(),|k|{
  let src=std::mem::take(&mut *meshes[k].lock().unwrap());let mut own=None;
  if let Some(l)=kept.get(&keys[k]){
   let mut t:Vec<Tri>=Vec::new();for &g in l{let (kind,_,rows)=&placed[g];for (n,&r) in rows.iter().enumerate(){let c=row_at[g]+n as u32;let q=&comps[c as usize];
    if rows_open[g][n]<9||protos[proto_of[*kind]].behind||q.e[0]*q.e[1]<if protos[proto_of[*kind]].stand.t.first().map_or(false,|t|d.mats[protos[proto_of[*kind]].stand.v[t[0] as usize].m as usize].pane){0.3}else{0.7}||q.e[1]<0.3||(kinds[*kind].kit&&kinds[*kind].far<200.){continue}
    far_tris(*kind,&kinds[*kind].rows[r as usize],c,rows_open[g][n],&mut |x|t.push(x))}}
   if !t.is_empty(){let mut m=src.clone();let n=t.len();let add=weld(t.into_iter(),n,&d.mats,&mut vec![[0.;2];nm],&mut [0;2],YK as f64);let v=m.v.len() as u32;m.v.extend(add.v);m.t.extend(add.t.iter().map(|t|t.map(|i|i+v)));m.comp.extend(add.comp);m.cast.extend(add.cast);own=Some(m)}}
  let mut m=own.unwrap_or(src);plain_walls(&mut m,&d.mats,false);
  reduce(&m,&comps,&d.mats,&locks,&one)});
 drop(meshes);
 tiles.extend(par(threads,keys.len(),|k|{
  let (key,m)=(keys[k],&ones[k]);if m.t.is_empty()||!near_town[k]{return None}
  // Triangles of repeated objects may hang over further than the frame allows; none of them is that large.
  let fr=frame(key,m);let mut o=Out::default();let (js,bx,np)=parts(&mut o,m,&fr,steps,&ids,class,|_|0,|_|false,true);
  let data=o.pack(&head(key.0,key.1,1,&fr,&js,"[]"));let file=format!("1_{}_{}.bin",key.0,key.1);save(&file,&data);
  Some(Tile{level:1,i:key.0,j:key.1,tris:o.idx.len()/3,verts:o.mat.len(),rows:0,bx,raw:data.len(),file,parts:np})}).into_iter().flatten());
 if flag("why"){why("level 1",&ones,&comps,&d.mats)}
 let n3:usize=ones.iter().map(|m|m.t.len()).sum();say(format!("level 1: {} of {} triangles ({:.1} percent)",n3,n2,n3 as f64*100./n2.max(1) as f64));

 let two=Cut{part:Box::new(|c,m|{let g=&mat_of[m];if g.cls>2{return false}if g.ground{return c.e[1]>3.&&c.area>30.}c.e[0]>=6.&&c.e[1]>=3.&&c.area>=55.&&(c.e[2]>1.3||c.area>0.6*c.e[0]*c.e[1])}),error:1.2,layer:0.2,soil:1.6,tone:0.5,keep:40.};
 let mut far:Vec<(i32,i32)>=keys.iter().map(|k|(k.0.div_euclid(4),k.1.div_euclid(4))).collect();far.sort();far.dedup();
 let index:Map<(i32,i32),usize>={let mut m=map();for (k,v) in keys.iter().enumerate(){m.insert(*v,k);}m};
 let four:Vec<Mesh>=par(threads,far.len(),|q|{let mut m=Mesh::default();for j in 0..4{for i in 0..4{if let Some(&k)=index.get(&(far[q].0*4+i,far[q].1*4+j)){let s=&ones[k];let v=m.v.len() as u32;m.v.extend_from_slice(&s.v);m.t.extend(s.t.iter().map(|t|t.map(|x|x+v)));m.comp.extend_from_slice(&s.comp);m.cast.extend_from_slice(&s.cast)}}}m});drop(ones);
 let town:Vec<(i32,i32)>={let mut v:Vec<(i32,i32)>=keys.iter().zip(&near_town).filter(|k|*k.1).map(|k|(k.0.0.div_euclid(4),k.0.1.div_euclid(4))).collect();v.sort();v.dedup();v};
 // Empty country in pieces of 2 km: a tile there has no near levels, so only its box counts.
 // It is listed under its first 512 m tile.
 let (far,four)={let mut l:Vec<((i32,i32),Mesh)>=Vec::new();let mut at:Map<(i32,i32),usize>=map();
  for (f,m) in far.into_iter().zip(four){if town.binary_search(&f).is_ok(){l.push((f,m));continue}
   match at.entry((f.0.div_euclid(4),f.1.div_euclid(4))){std::collections::hash_map::Entry::Vacant(e)=>{e.insert(l.len());l.push((f,m))}std::collections::hash_map::Entry::Occupied(e)=>{let o=&mut l[*e.get()].1;let v=o.v.len() as u32;o.v.extend(m.v);o.t.extend(m.t.iter().map(|t|t.map(|x|x+v)));o.comp.extend(m.comp);o.cast.extend(m.cast)}}}
  let (a,b):(Vec<_>,Vec<_>)=l.into_iter().unzip();(a,b)};
 let edges=par(threads,far.len(),|k|open_edges(&four[k]));let four:Vec<Mutex<Mesh>>=four.into_iter().map(Mutex::new).collect();let locks=seams(threads,&edges);drop(edges);
 // Tiles without near levels have no cells to swap, and nobody comes close: one part,
 // and an error that grows with the distance from the last tile people can stand on.
 let away:Vec<f32>=far.iter().map(|f|if town.is_empty()||town.binary_search(f).is_ok(){0.}else{town.iter().map(|t|(((t.0-f.0) as f32).hypot((t.1-f.1) as f32)-1.).max(0.)*512.).fold(f32::MAX,f32::min)}).collect();
 let twos:Vec<Mesh>=par(threads,far.len(),|k|{let e=away[k]*0.002;let mut near=std::mem::take(&mut *four[k].lock().unwrap());
  // From this far nobody sees an underside or the inside of anything.
  {let keep:Vec<bool>=(0..near.t.len()).map(|q|d.mats[near.mat(q)].ground||{let t=near.t[q].map(|i|near.v[i as usize]);unoct(t[0].n)[1]> -0.5&&t.iter().any(|v|v.c[3]>40)}).collect();
   near.sift(|q|keep[q])}
  let walls=facades(&mut near,&d.mats);plain_walls(&mut near,&d.mats,true);
  let mut m=reduce(&near,&comps,&d.mats,&locks,&Cut{part:Box::new(|c,m|(two.part)(c,m)),error:two.error+e,layer:two.layer+e,soil:two.soil+e,tone:if e>0.{1.}else{two.tone},keep:two.keep});
  // What is left of trims and ledges: strips under 35 cm and crumbs.
  {let keep:Vec<bool>=(0..m.t.len()).map(|q|d.mats[m.mat(q)].ground||{let p=m.corners(q);let c=p.map(metres);let l=(0..3).map(|z|{let e=sub(c[z],c[(z+1)%3]);dot(e,e).sqrt()}).fold(0f32,f32::max);let a=area_of(&p,YK as f64) as f32;a>0.4&&2.*a/l>0.35}).collect();
   m.sift(|q|keep[q]);
   let v=m.v.len() as u32;m.v.extend(walls.v);m.t.extend(walls.t.iter().map(|t|t.map(|i|i+v)));m.comp.extend(walls.comp);m.cast.extend(walls.cast)}
  for v in &mut m.v{let g=&d.mats[v.m as usize];
   // Soft soil lies lower, so that a coarse hill never covers the road on it.
   if g.sink>0.{v.p[1]-=(g.sink as f64*LY) as i32}
   v.uv=v.uv.map(|u|(f32::from_bits(u).round()+0.).to_bits());v.n=v.n.map(|x|((x as f32/2048.).round()*2048.).clamp(-32767.,32767.) as i16);v.c=[v.c[0]&0xf8|4,v.c[1]&0xf8|4,v.c[2]&0xf8|4,v.c[3]&0xe0|v.c[3]>>3]}m});
 if flag("why"){why("level 2",&twos,&comps,&d.mats)}
 let last:Vec<Tile>=par(threads,far.len(),|k|{
  let (key,m)=(far[k],&twos[k]);if m.t.is_empty(){return None}
  let (lo,_)=height(m);let o4=if town.binary_search(&key).is_ok(){[key.0,key.1]}else{[key.0.div_euclid(4)*4,key.1.div_euclid(4)*4]};let fr=Frame{base:[o4[0] as f64*512.-256.,(lo as f64/LY).floor()-1.,o4[1] as f64*512.-256.],sx:64,sy:64*YK};let mut o=Out::default();
  let (js,bx,np)=parts(&mut o,m,&fr,steps,&ids,|k|Class{cls:if d.mats[k].cls==2{0}else{d.mats[k].cls},two:true},|p|{let q=|z:usize,t:i32|((p[0][z] as i64+p[1][z] as i64+p[2][z] as i64)/3-t as i64*4*EDGE as i64).clamp(0,4*EDGE as i64-1)/EDGE as i64;if town.binary_search(&key).is_err(){0}else{(q(2,key.1)*4+q(0,key.0)) as u8}},|_|false,true);
  let data=o.pack(&head(key.0,key.1,2,&fr,&js,"[]"));let file=format!("2_{}_{}.bin",key.0,key.1);save(&file,&data);
  Some(Tile{level:2,i:key.0,j:key.1,tris:o.idx.len()/3,verts:o.mat.len(),rows:0,bx,raw:data.len(),file,parts:np})}).into_iter().flatten().collect();
 say(format!("level 2: {} triangles in {} tiles",last.iter().map(|t|t.tris).sum::<usize>(),last.len()));tiles.extend(last);
 tiles.sort_by(|a,b|a.level.cmp(&b.level).then(a.i.cmp(&b.i)).then(a.j.cmp(&b.j)).then(Cmp::Equal));

 // ---- index -----------------------------------------------------------------------
 let mut js=format!("{{\"source\":{{\"hash\":{},\"commit\":{}}},\"tiles\":[",quote(&from.0),quote(&from.1));
 for (k,t) in tiles.iter().enumerate(){if k>0{js.push(',')}let _=write!(js,"\n{{\"level\":{},\"i\":{},\"j\":{},\"raw\":{},\"tris\":{},\"verts\":{},\"rows\":{},\"parts\":{},\"box\":{},\"from\":{}}}",t.level,t.i,t.j,t.raw,t.tris,t.verts,t.rows,t.parts,list(&t.bx.map(r3)),quote(&t.file));}
 js.push_str("],\"protos\":[");
 for (n,p) in protos.iter().enumerate(){let k=&kinds[proto_ids[n]];if n>0{js.push(',')}let _=write!(js,"\n{{\"name\":{},\"count\":{},\"tris\":{},\"box\":{},\"near\":{},\"far\":{},\"shadowFar\":{}}}",quote(&k.name),k.rows.len(),list(&p.levels.iter().map(|l|l.0.t.len()).collect::<Vec<_>>()),list(&k.bx.map(r3)),list(&near_of(n)),k.far,k.shadow);}
 js.push_str("],\"lines\":[");js.push_str(&wires);
 // Per material family: area in the dump and what was dropped on purpose.
 js.push_str("],\"families\":{");let mut names:Vec<&str>=d.mats.iter().map(|m|m.family.as_str()).collect();names.sort();names.dedup();
 for (n,f) in names.iter().enumerate(){let mut a=[0f64;5];for (k,m) in d.mats.iter().enumerate(){if m.family==*f{a[0]+=area[k];a[1]+=gone[k][0];a[2]+=gone[k][1];a[3]+=hidden[k];a[4]+=outland[k]}}
  if n>0{js.push(',')}let _=write!(js,"\n{}:{{\"written\":{},\"collapsed\":{},\"duplicate\":{},\"retired\":{},\"far\":{}}}",quote(f),r3(a[0]),r3(a[1]),r3(a[2]),a[3],r3(a[4]));}
 let _=write!(js,"}},\"materials\":{},\"classes\":{},\"names\":[{}],\"stats\":{{\"triangles\":{},\"welded\":{},\"collapsed\":{},\"duplicate\":{},\"cut\":{},\"added\":{},\"copies\":{},\"rows\":{},\"seconds\":{:.1}}}}}",
  nm,list(&d.mats.iter().map(|m|m.cls).collect::<Vec<_>>()),d.mats.iter().map(|m|quote(&m.name)).collect::<Vec<_>>().join(","),n0,n1,lost[0],lost[1],cuts,extra,spread.0,placed.iter().map(|p|p.2.len()).sum::<usize>(),clock.elapsed().as_secs_f64());
 fs::write(format!("{}/index.json",dir),js).expect("index");say("done".into());
}
