// Street-facing gallery above ADEN. In the December cook this secondary
// fascia rises 4.8 m, in front of the taller, separate auditorium roof.
// Retain the main shell, rear wall, masonry frame on the left and shop.
const c=Math.cos(.585),s=Math.sin(.585),base=5.7412862125
export function levelGallery(tile,p){
 const sy=tile.stepY||tile.step
 let count=0
 for(let i=0;i<p.length;i+=12){
  const m=p[i+3]
  if(m<596||m>603||m===597||m===602)continue
  const x=tile.base[0]+p[i]*tile.step+167.55,z=tile.base[2]+p[i+2]*tile.step+683.49
  const u=x*c+z*s,v=z*c-x*s,h=tile.base[1]+p[i+1]*sy-base
  if(u< -19.21||u>= -5.9||v< -13.66||v> -9.46||h<=4.45)continue
  if(m===600&&v< -13.62)continue
  const rise=4.8*Math.min(1,(-5.9-u)/11.5)
  if(m!==603&&h>6.9+rise+.24)continue
  // The flues retain their height. Keep the gallery sill level while
  // compressing the wall and glazing up to the underside of the fascia.
  const shift=m===603?4.8:rise*Math.min(1,(h-4.45)/(1.21+rise))
  p[i+1]=Math.max(0,p[i+1]-Math.round(shift/sy))
  count++
 }
 if(tile.index)removeLeanTo(tile,p)
 return count
}

// The sports hall has a different origin and bearing from the gallery.
// Remove the old projecting roof, gutters and lower infill as a unit. The
// intact wall behind is exactly at v = 12.276. Do not move its sill, the
// high windows, the entrance terrace or the paths. Match both packed LODs.
export function removeLeanTo(tile,p){
 const ix=tile.wide?new Uint32Array(tile.index):new Uint16Array(tile.index)
 const C=Math.cos(.543),S=Math.sin(.543),sy=tile.stepY||tile.step
 const x0=tile.base[0]+144,z0=tile.base[2]+755
 let n=0
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i]*12,m=p[a+3]
  if(m<596||m>603||m===597||m===598)continue
  const b=ix[i+1]*12,d=ix[i+2]*12
  const h=tile.base[1]+(p[a+1]+p[b+1]+p[d+1])*sy/3
  if(h>8.68||h<4)continue
  const x=x0+(p[a]+p[b]+p[d])*tile.step/3,z=z0+(p[a+2]+p[b+2]+p[d+2])*tile.step/3
  const u=C*x+S*z,v=C*z-S*x
  if(u< -28||u>25.2||v<10.76||v>14.76)continue
  if(m===600&&(Math.abs(v-12.276)<.006||u>9.7&&u<10.8&&v<13.14))continue
  const front=13.3925+(u-2.38)*.0421
  const lining=m===599&&h<7.6&&h>6.3&&v>=front-1.32&&v<=front
  const sheet=h>8.1&&v>=12.25&&v<front+.3
  if(!lining&&!sheet&&Math.abs(v-front)>.38)continue
  ix[i+1]=ix[i+2]=ix[i];n++
 }
 return n
}
