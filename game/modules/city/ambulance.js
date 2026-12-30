// The two ambulances of Dom zdravlja: the white van of the car fleet (openly licensed, see
// CREDITS.md) with a red belt and a blue light bar. Bays: health-centre.js.
const plain={r:.93,g:.93,b:.92,metal:0,dirt:.1}
export const ambulanceLook=i=>({...plain,plate:.31+.4*i,model:'van'})
// Body side of the van at belt height, measured on the first level of the model: [z, x], front to back.
const SIDE=[[-1.94,1.03],[-1.7,1.062],[-1.3,1.072],[-.7,1.068],[.3,1.072],[1.3,1.076],[1.7,1.09],[2.0,1.084],[2.33,1.07]]
const BACK=[[-.86,2.426],[0,2.436],[.86,2.426]],LOW=.93,HIGH=1.11,ROOF=2.285
let mats=null
export function ambulanceFittings(T){
 mats??={red:new T.MeshStandardMaterial({color:0xb5161b,roughness:.42,side:T.DoubleSide}),blue:new T.MeshStandardMaterial({color:0x1238a8,emissive:0x0a2fff,emissiveIntensity:.22,roughness:.18}),dark:new T.MeshStandardMaterial({color:0x24272a,roughness:.6})}
 const p=[],ix=[]
 const strip=row=>row.forEach(([x,z],i)=>{const a=p.length/3;p.push(x,LOW,z,x,HIGH,z);if(i)ix.push(a-2,a,a-1,a-1,a,a+1)})
 strip(SIDE.map(([z,x])=>[x,z]));strip(SIDE.map(([z,x])=>[-x,z]).reverse());strip(BACK.map(([x,z])=>[-x,z]).reverse())
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
 const mesh=(geo,m,name,...at)=>{const o=new T.Mesh(geo,m);o.name='Sanitet · '+name;o.position.set(...at);o.castShadow=o.receiveShadow=true;return o}
 return [mesh(g,mats.red,'crveni pojas',0,0,0),mesh(new T.BoxGeometry(1.34,.05,.3),mats.dark,'nosač',0,ROOF+.02,-.62),...[-.44,.44].map(x=>mesh(new T.BoxGeometry(.42,.115,.24),mats.blue,'plavo svjetlo',x,ROOF+.1,-.62)),mesh(new T.BoxGeometry(.42,.1,.2),mats.dark,'zvučnik',0,ROOF+.09,-.62)]
}
