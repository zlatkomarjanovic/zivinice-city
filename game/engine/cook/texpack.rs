// Offline block compression for the streamed material library. No crates.
//   rustc --edition=2021 -O -C target-cpu=native texpack.rs -o texpack.exe
//   texpack material <size> <in.raw> <out.bin>
//     in.raw : size*size*8 bytes, per texel  R G B (sRGB)  height  nx ny (OpenGL)  roughness  ao
//     out.bin: for each mip from the largest down to 4x4 blocks:
//              BC7 albedo+height, BC5 normal xy, BC5 roughness+ao (the last at half size)
//   texpack image <w> <h> <in.rgba> <out.bin> [linear]
//     BC7 mip chain of one RGBA image, sRGB filtering unless "linear"
// Mips are filtered in linear light, normals are averaged as vectors and the
// variance they lose is moved into roughness, so distant surfaces keep the
// width of their highlight instead of sparkling.
use std::{env,fs,thread};
const W4:[i32;16]=[0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64];
fn lin(c:f32)->f32{if c<=0.04045{c/12.92}else{((c+0.055)/1.055).powf(2.4)}}
fn srgb(c:f32)->f32{let c=c.clamp(0.,1.);if c<=0.0031308{c*12.92}else{1.055*c.powf(1./2.4)-0.055}}

// BC7 mode 6: one subset, RGBA 7 bits + shared low bit, 16 levels.
fn bc7(p:&[[f32;4];16])->[u8;16]{
 let mut mean=[0f32;4];for t in p{for c in 0..4{mean[c]+=t[c]/16.}}
 let mut cov=[[0f32;4];4];
 for t in p{for a in 0..4{for b in 0..4{cov[a][b]+=(t[a]-mean[a])*(t[b]-mean[b])}}}
 let mut axis=[1f32,1.,1.,0.4];
 for _ in 0..8{let mut n=[0f32;4];for a in 0..4{for b in 0..4{n[a]+=cov[a][b]*axis[b]}}
  let l=n.iter().map(|v|v*v).sum::<f32>().sqrt();if l<1e-6{break}for a in 0..4{axis[a]=n[a]/l}}
 let (mut lo,mut hi)=(f32::MAX,f32::MIN);
 for t in p{let d:f32=(0..4).map(|c|(t[c]-mean[c])*axis[c]).sum();lo=lo.min(d);hi=hi.max(d)}
 let mut e0=[0f32;4];let mut e1=[0f32;4];
 for c in 0..4{e0[c]=(mean[c]+axis[c]*lo).clamp(0.,255.);e1[c]=(mean[c]+axis[c]*hi).clamp(0.,255.)}
 let mut best=(f32::MAX,[0i32;4],[0i32;4],[0u8;16]);
 for round in 0..3{
  for pb in 0..4{
   let q=|v:f32,p:i32|->i32{(((v-p as f32)*0.5).round() as i32).clamp(0,127)*2+p};
   let (p0,p1)=(pb&1,pb>>1);let mut a=[0i32;4];let mut b=[0i32;4];
   for c in 0..4{a[c]=q(e0[c],p0);b[c]=q(e1[c],p1)}
   let mut pal=[[0f32;4];16];
   for i in 0..16{for c in 0..4{pal[i][c]=(((64-W4[i])*a[c]+W4[i]*b[c]+32)>>6) as f32}}
   let mut err=0f32;let mut ix=[0u8;16];
   for (k,t) in p.iter().enumerate(){
    let mut m=(f32::MAX,0u8);
    for i in 0..16{let mut d=0f32;for c in 0..4{let v=t[c]-pal[i][c];d+=v*v}if d<m.0{m=(d,i as u8)}}
    err+=m.0;ix[k]=m.1;if err>=best.0{break}
   }
   if err<best.0{best=(err,a,b,ix)}
  }
  if round==2||best.0<4.{break}
  // Least squares endpoints for the chosen indices.
  let (mut aa,mut ab,mut bb)=(0f32,0f32,0f32);let mut xa=[0f32;4];let mut xb=[0f32;4];
  for k in 0..16{let w=W4[best.3[k] as usize] as f32/64.;let v=1.-w;aa+=v*v;ab+=v*w;bb+=w*w;for c in 0..4{xa[c]+=v*p[k][c];xb[c]+=w*p[k][c]}}
  let det=aa*bb-ab*ab;if det.abs()<1e-5{break}
  for c in 0..4{e0[c]=((xa[c]*bb-xb[c]*ab)/det).clamp(0.,255.);e1[c]=((xb[c]*aa-xa[c]*ab)/det).clamp(0.,255.)}
 }
 let (_,mut a,mut b,mut ix)=best;
 if ix[0]>=8{std::mem::swap(&mut a,&mut b);for i in ix.iter_mut(){*i=15-*i}}
 let mut out=0u128;let mut at=0;
 let mut put=|v:u32,n:u32|{out|=(v as u128)<<at;at+=n};
 put(64,7);
 for c in 0..4{put((a[c]>>1) as u32,7);put((b[c]>>1) as u32,7)}
 put((a[0]&1) as u32,1);put((b[0]&1) as u32,1);
 put(ix[0] as u32,3);for k in 1..16{put(ix[k] as u32,4)}
 out.to_le_bytes()
}
fn bc4(p:&[f32;16])->[u8;8]{
 let lo=p.iter().cloned().fold(f32::MAX,f32::min).round();let hi=p.iter().cloned().fold(f32::MIN,f32::max).round();
 let (a,b)=(hi.clamp(0.,255.) as i32,lo.clamp(0.,255.) as i32);
 let mut out=[0u8;8];out[0]=a as u8;out[1]=b as u8;if a==b{return out}
 let mut bits=0u64;
 for k in 0..16{
  let mut m=(f32::MAX,0u64);
  for i in 0..8u64{let v=match i{0=>a as f32,1=>b as f32,_=>((8-i as i32)*a+(i as i32-1)*b) as f32/7.};let d=(p[k]-v).abs();if d<m.0{m=(d,i)}}
  bits|=m.1<<(3*k)
 }
 out[2..8].copy_from_slice(&bits.to_le_bytes()[0..6]);out
}
fn blocks<const N:usize,F:Fn(usize,usize)->[u8;N]+Sync>(w:usize,h:usize,f:F)->Vec<u8>{
 let (bw,bh)=(w.div_ceil(4),h.div_ceil(4));let mut out=vec![0u8;bw*bh*N];
 let n=thread::available_parallelism().map(|n|n.get()).unwrap_or(8).min(12);let rows=bh.div_ceil(n);
 thread::scope(|s|{for (i,part) in out.chunks_mut((rows*bw*N).max(1)).enumerate(){let f=&f;s.spawn(move||{
  for (j,o) in part.chunks_mut(N).enumerate(){let k=i*rows*bw+j;o.copy_from_slice(&f(k%bw,k/bw))}
 });}});out
}
struct Img{w:usize,h:usize,n:usize,d:Vec<f32>}
impl Img{
 fn at(&self,x:usize,y:usize,c:usize)->f32{self.d[(y.min(self.h-1)*self.w+x.min(self.w-1))*self.n+c]}
 fn half(&self)->Img{
  let (w,h)=((self.w/2).max(1),(self.h/2).max(1));let mut d=vec![0f32;w*h*self.n];
  for y in 0..h{for x in 0..w{for c in 0..self.n{
   d[(y*w+x)*self.n+c]=(self.at(2*x,2*y,c)+self.at(2*x+1,2*y,c)+self.at(2*x,2*y+1,c)+self.at(2*x+1,2*y+1,c))*0.25}}}
  Img{w,h,n:self.n,d}
 }
}
fn main(){
 let a:Vec<String>=env::args().collect();
 match a.get(1).map(|s|s.as_str()){
  Some("material")=>{
   let n:usize=a[2].parse().unwrap();let raw=fs::read(&a[3]).unwrap();assert_eq!(raw.len(),n*n*8,"input size");
   // linear rgb, height, unit normal xyz, roughness squared (alpha), ao
   let mut d=vec![0f32;n*n*9];
   for i in 0..n*n{let t=&raw[i*8..i*8+8];let f=|k:usize|t[k] as f32/255.;
    let (x,y)=(f(4)*2.-1.,f(5)*2.-1.);let z=(1.-x*x-y*y).max(0.02).sqrt();let l=(x*x+y*y+z*z).sqrt();
    let o=&mut d[i*9..i*9+9];for c in 0..3{o[c]=lin(f(c))}o[3]=f(3);o[4]=x/l;o[5]=y/l;o[6]=z/l;o[7]=f(6)*f(6);o[8]=f(7)}
   let mut m=Img{w:n,h:n,n:9,d};let mut out=Vec::new();
   loop{
    let g=&m;
    out.extend(blocks::<16,_>(m.w,m.h,|bx,by|{let mut p=[[0f32;4];16];for k in 0..16{let (x,y)=(bx*4+k%4,by*4+k/4);for c in 0..3{p[k][c]=srgb(g.at(x,y,c))*255.}p[k][3]=g.at(x,y,3)*255.}bc7(&p)}));
    out.extend(blocks::<16,_>(m.w,m.h,|bx,by|{let mut r=[0f32;16];let mut q=[0f32;16];for k in 0..16{let (x,y)=(bx*4+k%4,by*4+k/4);
     let v=[g.at(x,y,4),g.at(x,y,5),g.at(x,y,6)];let l=(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]).sqrt().max(1e-4);r[k]=(v[0]/l*0.5+0.5)*255.;q[k]=(v[1]/l*0.5+0.5)*255.}
     let mut o=[0u8;16];o[..8].copy_from_slice(&bc4(&r));o[8..].copy_from_slice(&bc4(&q));o}));
    let s=m.half();let g=&s;
    out.extend(blocks::<16,_>(s.w,s.h,|bx,by|{let mut r=[0f32;16];let mut q=[0f32;16];for k in 0..16{let (x,y)=(bx*4+k%4,by*4+k/4);
     let l=(g.at(x,y,4).powi(2)+g.at(x,y,5).powi(2)+g.at(x,y,6).powi(2)).sqrt().clamp(0.2,1.);
     // Toksvig style: shortened mean normal widens the lobe.
     let var=((1.-l)/l).min(0.5);let alpha=g.at(x,y,7);let rough=(alpha*alpha+var).min(1.).sqrt().sqrt();
     r[k]=rough*255.;q[k]=g.at(x,y,8)*255.}
     let mut o=[0u8;16];o[..8].copy_from_slice(&bc4(&r));o[8..].copy_from_slice(&bc4(&q));o}));
    if m.w<=4{break}
    m=s;
   }
   fs::write(&a[4],out).unwrap();
  }
  Some("image")=>{
   let (w,h):(usize,usize)=(a[2].parse().unwrap(),a[3].parse().unwrap());let linear=a.get(6).is_some_and(|v|v=="linear");
   let raw=fs::read(&a[4]).unwrap();assert_eq!(raw.len(),w*h*4,"input size");
   let mut m=Img{w,h,n:4,d:raw.iter().enumerate().map(|(i,v)|{let f=*v as f32/255.;if i%4==3||linear{f}else{lin(f)}}).collect()};
   let mut out=Vec::new();
   loop{let g=&m;
    out.extend(blocks::<16,_>(m.w,m.h,|bx,by|{let mut p=[[0f32;4];16];for k in 0..16{let (x,y)=(bx*4+k%4,by*4+k/4);for c in 0..4{let v=g.at(x,y,c);p[k][c]=if c==3||linear{v}else{srgb(v)}*255.}}bc7(&p)}));
    if m.w<=4&&m.h<=4{break}
    m=m.half()}
   fs::write(&a[5],out).unwrap();
  }
  _=>eprintln!("usage: texpack material <size> <in.raw> <out.bin> | image <w> <h> <in.rgba> <out.bin> [linear]")
 }
}
