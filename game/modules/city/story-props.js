import * as T from 'three'
// Costume props only. Follow the animated hand instead of hovering at a world coordinate.
export function storyProps(scene,stories,peers){
 const coat=new T.MeshStandardMaterial({color:0x373738,roughness:.56,metalness:.48})
 const black=new T.MeshStandardMaterial({color:0x242526,roughness:.78})
 const cigar=new T.Group(),prop=new T.Group()
 function part(group,material,shape,x,y,z){const m=new T.Mesh(shape,material);m.position.set(x,y,z);group.add(m);return m}
 part(cigar,new T.MeshStandardMaterial({color:0x623920}),new T.CylinderGeometry(.009,.011,.135,10).rotateX(Math.PI/2),0,0,.028)
 part(cigar,new T.MeshBasicMaterial({color:0xf65d26}),new T.SphereGeometry(.008,8,5),0,0,.097)
 const block=(m,x,y,z,w,h,d)=>part(prop,m,new T.BoxGeometry(w,h,d),x,y,z)
 block(coat,0,.062,.1,.082,.105,.35)
 block(black,0,-.04,0,.044,.13,.059)
 block(black,0,.048,-.187,.064,.108,.24)
 block(coat,0,-.048,.146,.115,.146,.107)
 block(black,0,.063,.33,.062,.076,.18)
 part(prop,coat,new T.CylinderGeometry(.015,.015,.24,12).rotateX(Math.PI/2),0,.071,.523)
 for(const o of [cigar,prop]){scene.add(o);o.visible=false;o.matrixAutoUpdate=false}
 function pose(o,id,me){
  const a=stories.actors.get(id)?.a
  o.visible=!!(a?.body&&a.act?.mode==='go'&&Math.hypot(a.x-me.x,a.z-me.z)<24&&peers.handOf(a,o.matrix,false))
  if(o.visible)o.matrixWorldNeedsUpdate=true
 }
 return me=>{pose(cigar,'bilal',me);pose(prop,'bak',me)}
}
