// A grid of small number rows in three flat arrays instead of a Map of lists of lists.
// The lookups of the pavements and streets hold some 200,000 triangles for the whole visit.
// As arrays of their own they took four times the memory and the garbage collector walked
// through every one of them.
//   const g=flatCells(9)
//   g.add(key,row)                 row: number of a row from g.row([...]), key: whole number
//   g.close()                      after the last add
//   const at=g.find(key)           -1, or the slot: rows are g.list[g.from[at]] to g.list[g.from[at+1]-1]
//   g.data[row*9+k]
export function flatCells(width,Kind=Float64Array){
 let data=new Kind(1<<14),n=0,keys=new Int32Array(1<<12),rows=new Int32Array(1<<12),m=0
 const grow=(a,size)=>{const b=new a.constructor(size);b.set(a);return b}
 const slots=new Map()
 const g={data:null,list:null,from:null,
  row(values){if((n+1)*width>data.length)data=grow(data,data.length*2);for(let k=0;k<width;k++)data[n*width+k]=values[k];return n++},
  add(key,row){if(m===keys.length){keys=grow(keys,m*2);rows=grow(rows,m*2)}let s=slots.get(key);if(s===undefined)slots.set(key,s=slots.size);keys[m]=s;rows[m++]=row},
  // The order inside a cell stays the order of add().
  close(){
   const from=new Int32Array(slots.size+1),list=new Int32Array(m)
   for(let i=0;i<m;i++)from[keys[i]+1]++
   for(let i=1;i<from.length;i++)from[i]+=from[i-1]
   const next=from.slice();for(let i=0;i<m;i++)list[next[keys[i]]++]=rows[i]
   g.data=data.slice(0,n*width);g.list=list;g.from=from;data=keys=rows=null;return g
  },
  find(key){const s=slots.get(key);return s===undefined?-1:s}}
 return g
}
