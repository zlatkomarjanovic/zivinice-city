// Edge collapse with quadric error for the cook's levels of detail (tiles.rs).
//
// Works on points (unique positions) that carry any number of corners with their
// own normal, uv, colour and material. A collapse moves a point onto one of its
// neighbours, so no new positions appear and tile borders stay closed. Corners are
// carried across: a corner that has a partner at the target takes the partner,
// any other keeps its normal and slides its uv along its own plane. Facetted
// objects therefore reduce as well as smooth ones.
//
// Kept: open edges, material borders and edges shared by more than two triangles
// only shorten along themselves, their ends and crossings stay. Every point tracks
// how far the surface has moved away from the original, and that distance, not the
// quadric average, is what the limit applies to.
//
// Ground lies in thin layers, so there the new surface is also measured where a new edge
// crosses an old one, and every triangle remembers how far it is from the original. Else a
// meadow with a dip in it rises over the yard that lies 5 cm above.
//
// Outlines have a limit of their own. In an inner corner of a pavement a removed point
// lies on the new triangle, so the surface has not moved at all, but the pavement now
// runs across the road. Therefore the line itself is measured: where open edges, material
// borders and the upper edge of kerbs and flat roofs went, and where they go now.
#[derive(Clone,Copy)]
pub struct Corner{pub p:u32,pub n:[f32;3],pub uv:[f32;2],pub c:[f32;4],pub m:u16}
pub struct Soup{pub pt:Vec<[f32;3]>,pub lock:Vec<bool>,pub lim:Vec<f32>,pub w:Vec<Corner>,pub t:Vec<[u32;3]>,pub tag:Vec<u32>}

type V=[f32;3];
#[inline]fn sub(a:V,b:V)->V{[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
#[inline]fn dot(a:V,b:V)->f32{a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
#[inline]fn cross(a:V,b:V)->V{[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
#[inline]fn len(a:V)->f32{dot(a,a).sqrt()}
#[inline]fn mul(a:V,s:f32)->V{[a[0]*s,a[1]*s,a[2]*s]}
#[inline]fn add(a:V,b:V)->V{[a[0]+b[0],a[1]+b[1],a[2]+b[2]]}

#[derive(Clone,Copy,Default)]
struct Q{a:[f64;10],w:f64}
impl Q{
 fn plane(n:V,p:V,w:f64)->Q{
  let (x,y,z)=(n[0] as f64,n[1] as f64,n[2] as f64);let d=-(x*p[0] as f64+y*p[1] as f64+z*p[2] as f64);
  Q{a:[x*x*w,x*y*w,x*z*w,x*d*w,y*y*w,y*z*w,y*d*w,z*z*w,z*d*w,d*d*w],w}
 }
 fn add(&mut self,o:&Q){for k in 0..10{self.a[k]+=o.a[k]}self.w+=o.w}
 fn at(&self,p:V)->f64{
  let (x,y,z,a)=(p[0] as f64,p[1] as f64,p[2] as f64,&self.a);
  (a[0]*x*x+2.*a[1]*x*y+2.*a[2]*x*z+2.*a[3]*x+a[4]*y*y+2.*a[5]*y*z+2.*a[6]*y+a[7]*z*z+2.*a[8]*z+a[9]).max(0.)
 }
}
// Distance from a point to a triangle.
pub fn reach(p:V,a:V,b:V,c:V)->f32{
 let (ab,ac,ap)=(sub(b,a),sub(c,a),sub(p,a));let (d1,d2)=(dot(ab,ap),dot(ac,ap));
 if d1<=0.&&d2<=0.{return len(ap)}
 let bp=sub(p,b);let (d3,d4)=(dot(ab,bp),dot(ac,bp));if d3>=0.&&d4<=d3{return len(bp)}
 let vc=d1*d4-d3*d2;if vc<=0.&&d1>=0.&&d3<=0.{return len(sub(ap,mul(ab,d1/(d1-d3).max(1e-20))))}
 let cp=sub(p,c);let (d5,d6)=(dot(ab,cp),dot(ac,cp));if d6>=0.&&d5<=d6{return len(cp)}
 let vb=d5*d2-d1*d6;if vb<=0.&&d2>=0.&&d6<=0.{return len(sub(ap,mul(ac,d2/(d2-d6).max(1e-20))))}
 let va=d3*d6-d5*d4;if va<=0.&&d4-d3>=0.&&d5-d6>=0.{let w=(d4-d3)/((d4-d3)+(d5-d6)).max(1e-20);return len(sub(bp,mul(sub(c,b),w)))}
 let s=va+vb+vc;if s.abs()<1e-20{return len(ap).min(len(bp)).min(len(cp))}
 len(sub(ap,add(mul(ab,vb/s),mul(ac,vc/s))))
}
// Triangles around every point, as one flat list.
fn rings(points:usize,t:&[[u32;3]],w:&[Corner])->(Vec<u32>,Vec<u32>){
 let mut at=vec![0u32;points+1];for f in t{for &c in f{at[w[c as usize].p as usize+1]+=1}}
 for k in 0..points{at[k+1]+=at[k]}
 let mut fill=at.clone();let mut list=vec![0u32;t.len()*3];
 for (k,f) in t.iter().enumerate(){for &c in f{let p=w[c as usize].p as usize;list[fill[p] as usize]=k as u32;fill[p]+=1}}
 (at,list)
}
struct Near{p:u32,count:u8,mat:u16,hard:bool,flat:bool,steep:bool}
// Distance from a point to a line between two points.
fn off(p:V,a:V,b:V)->f32{let (d,q)=(sub(b,a),sub(p,a));let l=dot(d,d);let k=if l>1e-12{(dot(d,q)/l).clamp(0.,1.)}else{0.};len(sub(q,mul(d,k)))}

// Height between two edges where they cross in plan, 0 when they do not.
fn lift(a:V,b:V,c:V,d:V)->f32{
 let (r,s,o)=([b[0]-a[0],b[2]-a[2]],[d[0]-c[0],d[2]-c[2]],[c[0]-a[0],c[2]-a[2]]);let k=r[0]*s[1]-r[1]*s[0];if k.abs()<1e-9{return 0.}
 let (i,j)=((o[0]*s[1]-o[1]*s[0])/k,(o[0]*r[1]-o[1]*r[0])/k);if i<=0.||i>=1.||j<=0.||j>=1.{return 0.}
 (a[1]+(b[1]-a[1])*i-c[1]-(d[1]-c[1])*j).abs()
}

// target: stop at this many triangles. error: largest distance from the original.
// tone: largest change of a colour or openness (0 to 1) at a removed point.
pub fn run(s:&mut Soup,target:usize,error:f32,tone:f32){
 let np=s.pt.len();if s.t.is_empty(){return}
 let mut q=vec![Q::default();np];let mut dev=vec![0f32;np];let mut rim=vec![0f32;np];let mut face=vec![0f32;s.t.len()];
 // Mean colour per point, for judging what a removal does to the shading.
 let mut tint=vec![[0f32;5];np];
 for f in &s.t{for &c in f{let w=&s.w[c as usize];let t=&mut tint[w.p as usize];for k in 0..4{t[k]+=w.c[k]}t[4]+=1.}}
 for t in &mut tint{if t[4]>0.{for k in 0..4{t[k]/=t[4]}}}
 let mut first=true;
 let mut near:Vec<Near>=Vec::new();let mut trial:Vec<(f32,u32)>=Vec::new();
 for _pass in 0..60{
  let (at,ring)=rings(np,&s.t,&s.w);
  let pid=|t:&[[u32;3]],w:&[Corner],f:u32,k:usize|w[t[f as usize][k] as usize].p;
  if first{
   first=false;
   for f in &s.t{
    let p=[s.w[f[0] as usize].p,s.w[f[1] as usize].p,s.w[f[2] as usize].p];
    let (a,b,c)=(s.pt[p[0] as usize],s.pt[p[1] as usize],s.pt[p[2] as usize]);
    let n=cross(sub(b,a),sub(c,a));let l=len(n);if l<1e-12{continue}
    let x=Q::plane(mul(n,1./l),a,l as f64*0.5);for k in p{q[k as usize].add(&x)}
   }
  }
  let mut picks:Vec<(f32,u32,u32,f32,f32)>=Vec::new(); // cost, from, to, distance the surface and the outline moved
  for u in 0..np{
   let r=&ring[at[u] as usize..at[u+1] as usize];
   if r.is_empty()||s.lock[u]{continue}
   near.clear();
   for &f in r{
    let m=s.w[s.t[f as usize][0] as usize].m;
    let p=[pid(&s.t,&s.w,f,0),pid(&s.t,&s.w,f,1),pid(&s.t,&s.w,f,2)].map(|p|s.pt[p as usize]);
    let n=cross(sub(p[1],p[0]),sub(p[2],p[0]));let y=n[1].abs()/len(n).max(1e-12);let (flat,steep)=(y>0.9,y<0.5);
    for k in 0..3{let p=pid(&s.t,&s.w,f,k);if p as usize==u{continue}
     match near.iter_mut().find(|e|e.p==p){Some(e)=>{e.count=e.count.saturating_add(1);if e.mat!=m{e.hard=true}e.flat|=flat;e.steep|=steep}
      None=>near.push(Near{p,count:1,mat:m,hard:false,flat,steep})}}
   }
   let mut hard=0;for e in near.iter_mut(){if e.count!=2{e.hard=true}if e.hard{hard+=1}}
   if hard!=0&&hard!=2{continue}
   let line:Vec<u32>=near.iter().filter(|e|e.hard||e.flat&&e.steep).map(|e|e.p).collect();
   let pu=s.pt[u];
   // Planes standing on the hard edges keep the line where it is.
   let mut qu=q[u];
   if hard==2{for e in near.iter().filter(|e|e.hard){
    for &f in r{let t=s.t[f as usize];let p=[s.w[t[0] as usize].p,s.w[t[1] as usize].p,s.w[t[2] as usize].p];
     if !p.contains(&e.p){continue}
     let n=cross(sub(s.pt[p[1] as usize],s.pt[p[0] as usize]),sub(s.pt[p[2] as usize],s.pt[p[0] as usize]));
     let d=sub(s.pt[e.p as usize],pu);let m=cross(n,d);let l=len(m);if l>1e-12{qu.add(&Q::plane(mul(m,1./l),pu,dot(d,d) as f64))}}}}
   trial.clear();
   for e in near.iter(){
    if hard==2&&!e.hard{continue}
    let v=e.p as usize;let pv=s.pt[v];
    let c=((qu.at(pv)+q[v].at(pv))/(qu.w+q[v].w).max(1e-12)).sqrt() as f32;
    if c>error{continue}
    // What interpolation will show at u once it is gone.
    let d=sub(pv,pu);let l=len(d);let mut best=(-0.2f32,v,0f32);
    for x in near.iter(){if x.p==e.p{continue}let g=sub(s.pt[x.p as usize],pu);let h=len(g);let k=-dot(d,g)/(l*h).max(1e-12);if k>best.0{best=(k,x.p as usize,h)}}
    let k=if best.2>0.{l/(l+best.2)}else{0.};
    let mut change=0f32;for i in 0..4{change=change.max((tint[u][i]-(tint[v][i]*(1.-k)+tint[best.1][i]*k)).abs())}
    if change>tone{continue}
    trial.push((c+change*error+l*1e-4,e.p));
   }
   trial.sort_by(|a,b|a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
   // How far the ground around u already is from where it was.
   let ground=s.lim[u]<error;let worn=if ground{r.iter().fold(dev[u],|a,&f|a.max(face[f as usize]))}else{dev[u]};
   'pick:for &(c,v) in trial.iter().take(6){
    let pv=s.pt[v as usize];let mut gap=f32::MAX;let mut left=0;
    for &f in r{
     let t=s.t[f as usize];let p=[s.w[t[0] as usize].p,s.w[t[1] as usize].p,s.w[t[2] as usize].p];
     if p.contains(&v){continue}
     let o=[s.pt[p[0] as usize],s.pt[p[1] as usize],s.pt[p[2] as usize]];let mut x=o;
     for k in 0..3{if p[k] as usize==u{x[k]=pv}}
     let (a,b)=(cross(sub(o[1],o[0]),sub(o[2],o[0])),cross(sub(x[1],x[0]),sub(x[2],x[0])));let (la,lb)=(len(a),len(b));
     if la>1e-7&&(lb<1e-7||dot(a,b)<0.35*la*lb){continue 'pick}
     gap=gap.min(reach(pu,x[0],x[1],x[2]));left+=1;
    }
    if left==0{gap=len(sub(pu,pv))}
    let mut moved=worn+gap;
    if ground{let mut top=0f32;for x in near.iter(){if x.p==v{continue}let px=s.pt[x.p as usize];for y in near.iter(){if y.p==v||y.p==x.p{continue}top=top.max(lift(pv,s.pt[y.p as usize],pu,px))}}moved=moved.max(worn+top)}
    if moved>error.min(s.lim[u]){continue}
    // The outline through u runs from its neighbour to the target now.
    let bend=rim[u]+match line.len(){
     0=>0.,
     2=>{let (a,b)=(s.pt[line[0] as usize],s.pt[line[1] as usize]);if line[0]==v||line[1]==v{off(pu,a,b)}else{off(pv,a,pu).min(off(pv,pu,b)).max(off(pu,a,pv).min(off(pu,pv,b)))}}
     _=>if line.contains(&v){line.iter().filter(|&&p|p!=v).map(|&p|off(pu,s.pt[p as usize],pv)).fold(0f32,f32::max)}else{len(sub(pu,pv))}};
    if bend>error{continue}
    picks.push((c,u as u32,v,moved,bend));break;
   }
  }
  if picks.is_empty(){break}
  picks.sort_by(|a,b|a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
  let mut touched=vec![false;np];let mut gone=vec![false;np];let mut dead=vec![false;s.t.len()];let mut alive=s.t.len();let mut done=0;
  // A pass takes the cheaper half first so that dear collapses wait for new costs.
  let cap=(picks.len()/2).max(64);
  for &(_,u,v,moved,bend) in picks.iter().take(cap.max(picks.len()/2)){
   if alive<=target{break}
   let (iu,iv)=(u as usize,v as usize);
   if touched[iu]||gone[iv]{continue}
   let r=&ring[at[iu] as usize..at[iu+1] as usize];
   // The partner of each corner at u, found in the triangles that vanish.
   let mut pair:Vec<(u32,u32)>=Vec::new();
   for &f in r{let t=s.t[f as usize];let (mut a,mut b)=(u32::MAX,u32::MAX);
    for c in t{let p=s.w[c as usize].p;if p==u{a=c}if p==v{b=c}}
    if b!=u32::MAX&&a!=u32::MAX{pair.push((a,b))}}
   let mut made:Vec<(u32,u32)>=Vec::new();
   for &f in r{
    let fi=f as usize;let t=s.t[fi];
    for c in t{touched[s.w[c as usize].p as usize]=true}
    if t.iter().any(|&c|s.w[c as usize].p==v){if !dead[fi]{dead[fi]=true;alive-=1}continue}
    let k=(0..3).find(|&k|s.w[t[k] as usize].p==u).unwrap();let c=t[k];
    let to=if let Some(x)=pair.iter().find(|x|x.0==c){x.1}else if let Some(x)=made.iter().find(|x|x.0==c){x.1}else{
     // No partner: same normal and material, uv carried on along the triangle.
     let old=s.w[c as usize];let (c1,c2)=(s.w[t[(k+1)%3] as usize],s.w[t[(k+2)%3] as usize]);
     let (p0,e1,e2)=(s.pt[iu],sub(s.pt[c1.p as usize],s.pt[iu]),sub(s.pt[c2.p as usize],s.pt[iu]));
     let d=sub(s.pt[iv],p0);let (a,b,g,x,y)=(dot(e1,e1),dot(e1,e2),dot(e2,e2),dot(d,e1),dot(d,e2));let det=a*g-b*b;
     let (i,j)=if det>1e-12{((g*x-b*y)/det,(a*y-b*x)/det)}else{(0.,0.)};
     let mut uv=old.uv;for z in 0..2{uv[z]+=i*(c1.uv[z]-old.uv[z])+j*(c2.uv[z]-old.uv[z])}
     let mut col=old.c;
     // Openness belongs to the place: take it from the corner at the target that looks the same way.
     let mut best=(0.5f32,old.c[3]);for x in &pair{let w=&s.w[x.1 as usize];let z=dot(w.n,old.n);if z>best.0{best=(z,w.c[3])}}col[3]=best.1;
     s.w.push(Corner{p:v,n:old.n,uv,c:col,m:old.m});let id=s.w.len() as u32-1;made.push((c,id));id
    };
    s.t[fi][k]=to;if s.lim[iu]<error{face[fi]=face[fi].max(moved)}
   }
   let x=q[iu];q[iv].add(&x);dev[iv]=dev[iv].max(moved);if bend>rim[iu]{rim[iv]=rim[iv].max(bend)}gone[iu]=true;touched[iu]=true;done+=1;
  }
  let mut o=0;for k in 0..s.t.len(){if !dead[k]{s.t[o]=s.t[k];s.tag[o]=s.tag[k];face[o]=face[k];o+=1}}
  s.t.truncate(o);s.tag.truncate(o);
  if done==0||s.t.len()<=target||(done*200<np&&_pass>24){break}
 }
 // Facets whose plane turned get their true normal again.
 for k in 0..s.t.len(){
  let t=s.t[k];let w=[s.w[t[0] as usize],s.w[t[1] as usize],s.w[t[2] as usize]];
  if dot(w[0].n,w[1].n)<0.9995||dot(w[1].n,w[2].n)<0.9995{continue}
  let n=cross(sub(s.pt[w[1].p as usize],s.pt[w[0].p as usize]),sub(s.pt[w[2].p as usize],s.pt[w[0].p as usize]));let l=len(n);
  if l<1e-9{continue}let mut n=mul(n,1./l);let mut d=dot(n,w[0].n);if d<0.{n=mul(n,-1.);d=-d}
  if d<0.985{for i in 0..3{let mut x=w[i];x.n=n;s.w.push(x);s.t[k][i]=s.w.len() as u32-1}}
 }
}
