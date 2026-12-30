// Within each original face, carry the height and all texture coordinates
// across the polygon cut. The same triangles are used for tyre contact.
export function roadEdges(T,g,patches){
 if(!patches)return
 const old=g.attributes.position.count
 const length=old+patches.reduce((n,[i,out])=>n+out.length-3,0)
 for(const [key,attr] of Object.entries(g.attributes)){
  const n=attr.itemSize,values=attr.array,buffer=new values.constructor(length*n)
  let src=0,dst=0
  for(const [i,rows] of patches){
   if(i<src||i+3>old||rows.length%3)throw Error('Stale road overlay')
   if(src<i){
    buffer.set(values.subarray(src*n,i*n),dst)
    dst+=(i-src)*n
   }
   for(let t=0;t<rows.length;t++){
    const a=rows[t][0],b=rows[t][1],c=1-a-b
    for(let j=i*n;j<(i+1)*n;j++)buffer[dst++]=values[j]*a+values[j+n]*b+values[j+2*n]*c
   }
   src=i+3
  }
  buffer.set(values.subarray(n*src),dst)
  g.setAttribute(key,new T.BufferAttribute(buffer,n,attr.normalized))
 }
 g.computeBoundingSphere()
}
