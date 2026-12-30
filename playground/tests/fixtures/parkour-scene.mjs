// A small invented yard for the Node tests of climbing: a house with a pitched roof that sticks out,
// sills, a balcony, a fence, a low wall and a second house beside it.
import {solidOf} from '../../src/parkour/parkour-tile.js'
import {createGround} from '../../src/parkour/parkour-ground.js'
export function yard(more={}){
 const tri=[],kind=[]
 const quad=(a,b,c,d,k=0)=>{tri.push(...a,...b,...c,...a,...c,...d);kind.push(k,k)}
 const box=(x0,y0,z0,x1,y1,z1,k=0)=>{
  quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],k);quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],k);quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],k)
  quad([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],k);quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],k);quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],k)}
 const homes=[]
 // walls from 20..28, front at z=20 looks to -z
 const house=(x0,z0,x1,z1,h,out=.55)=>{
  homes.push([x0,z0,x1,z1]);const m=(x0+x1)/2,r=h+(m-x0)*.6,lo=h-out*.6
  quad([x0,0,z0],[x1,0,z0],[x1,h,z0],[x0,h,z0]);quad([x0,0,z1],[x1,0,z1],[x1,h,z1],[x0,h,z1]);quad([x0,0,z0],[x0,0,z1],[x0,h,z1],[x0,h,z0]);quad([x1,0,z0],[x1,0,z1],[x1,h,z1],[x1,h,z0])
  tri.push(x0,h,z0,x1,h,z0,m,r,z0, x0,h,z1,x1,h,z1,m,r,z1);kind.push(0,0)
  quad([x0-out,lo,z0-out],[m,r,z0-out],[m,r,z1+out],[x0-out,lo,z1+out]);quad([x1+out,lo,z0-out],[m,r,z0-out],[m,r,z1+out],[x1+out,lo,z1+out])}
 house(20,20,30,29,5.6);house(32.4,20,40,29,5.6)
 for(const x of [22,25,28])for(const y of [.95,3.75])box(x-.6,y-.08,19.88,x+.6,y,20.02,3)
 // side wall without anything but a balcony
 box(18.8,2.9,23,20,3.05,26,3);box(18.8,3.05,23,18.88,4.05,26,3)
 box(10,0,12,30,1.05,12.12,1);box(10,0,8,30,.8,8.3);box(4,0,12,4.1,1.9,30,1);box(-8,0,10,-2,1.1,14,2)
 // a tall smooth block with a flat roof
 homes.push([44,20,54,30]);box(44,0,20,54,12,30)
 const P=new Float32Array(tri),n=kind.length,vertex=new ArrayBuffer(24),SIDE=80
 const base={vertex,index:new ArrayBuffer(0),wide:false,base:[0,0,0],step:1,stepY:1,list:[],flag:[],part:[],sets:[],i:0,j:0}
 // Through the real sorting: every triangle as a placement of its own would be slow, so by hand here.
 const s=solidOf(base),cells=Array.from({length:SIDE*SIDE},()=>[])
 for(let k=0;k<n;k++){const o=k*9,X=[P[o],P[o+3],P[o+6]],Z=[P[o+2],P[o+5],P[o+8]];for(let j=Math.floor((Math.min(...Z)+16)/2);j<=Math.floor((Math.max(...Z)+16)/2);j++)for(let i=Math.floor((Math.min(...X)+16)/2);i<=Math.floor((Math.max(...X)+16)/2);i++)cells[j*SIDE+i].push(k)}
 const start=new Uint32Array(SIDE*SIDE+1);cells.forEach((c,i)=>start[i+1]=start[i]+c.length)
 const g=createGround(more);g.add('0,0',{...s,tris:P,kind:new Uint8Array(kind),start,list:new Uint32Array(cells.flat())})
 const indoors=(x,z)=>homes.some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d),blocked=(x,z)=>homes.some(([a,b,c,d])=>x>a-.48&&x<c+.48&&z>b-.48&&z<d+.48)
 return {ground:g,indoors,blocked,base:()=>0}
}
