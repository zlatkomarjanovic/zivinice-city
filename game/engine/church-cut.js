// City 7 only. The four approaches, bronze, scattered leaves and two
// corrected wall batches now come from the live parish. The white loggia
// has the same bounds as the old one, but different winding at the return.
const revisions=new Map([
 ['paved',['1gzgqsj.11glk7r','rs25ff.jafq4n']],
 ['drive',['1w5j9lb.1r7s8fn','1sdzv84.1dgi2vk']],
 ['driveEdge',['wp4xr9.54fsgx','1yr89nm.18to792']],
 ['curb',['1gdy2qm.17taeqy','40hqkm.1jlhsje']],
 ['Kip zaštitnika',['1drac2w.1stpkgc','195ua0j.1nt6rjz']],
 ['Listovi ispod lipa',['aoookl.1u6lv7t','7fzgu4.jmu8l4']],
 ['Dvor · lilac',['1ote2p.1kw1yhh','16nowq.u2njbi']],
 ['Dvor · white',['14kfk08.okoe5o','14kfk08.okoe5o']]
])
export const churchUpdates=source=>source==='4ab5f5fd83b0865d'?revisions:null
// Verify the ordered triangle coordinates, material numbers and offsets.
// A material alone cannot distinguish the paving from roofs elsewhere.
const signatures={
 '0/-10':[324981,226044,135968936],
 '0/-11':[77839,50794,506307109],
 '1/-10':[96061,53327,618423573],
 '1/-11':[52173,27109,2883693662],
 '2/-3':[17905,8553,1049848770]
}
const parish=m=>(m>=473&&m<=476)||m===479||m===492||m===503
export function churchCut(decoded){
 const {head:h}=decoded
 if(h.i!==(h.level===2?-2:-6))return decoded
 const expected=signatures[h.level+'/'+h.j]
 if(!expected||h.verts!==expected[0]||h.tris!==expected[1])return decoded
 const q=new Uint16Array(decoded.vertex),ix=decoded.wide?new Uint32Array(decoded.index):new Uint16Array(decoded.index)
 let hash=2166136261
 for(let j=0;j<ix.length;j+=3){
  const k=ix[j]*12,mat=q[k+3]
  if(!parish(mat))continue
  const x=h.base[0]+q[k]*h.step,z=h.base[2]+q[k+2]*h.step
  if(x<-746||x>-666||z<-1298||z>-1211)return decoded
  hash=Math.imul(hash^j,16777619)
  for(let p=j;p<j+3;p++)for(let a=ix[p]*12;a<ix[p]*12+4;a++)hash=Math.imul(hash^q[a],16777619)
 }
 if((hash>>>0)!==expected[2])return decoded
 for(let j=0;j<ix.length;j+=3){
  if(parish(q[ix[j]*12+3]))ix[j+1]=ix[j+2]=ix[j]
 }
 return decoded
}
