// Shop and fascia signs of the street building generator. Every sign is drawn
// into one canvas atlas per building, so all signs of a building share one
// texture and one draw call. Text keeps the real spelling (č ć š ž đ).
export class SignAtlas{
 constructor(T){this.T=T;this.items=[]}
 // w,h in metres. Returns an index; call uvs(index) after build().
 add({text,bg='#ffffff',fg='#222222',w,h,sub,font}){
  this.items.push({text:String(text||''),bg,fg,w,h,sub,font})
  return this.items.length-1
 }
 get count(){return this.items.length}
 build(){
  const T=this.T,W=1024,rows=[]
  let y=0
  for(const it of this.items){
   const ph=Math.max(48,Math.min(256,Math.round(W*it.h/Math.max(.5,it.w))))
   rows.push({y,h:ph});y+=ph+2
  }
  const H=Math.min(2048,y)
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const g=canvas.getContext('2d')
  this.items.forEach((it,k)=>{
   const {y:oy,h:ph}=rows[k]
   g.fillStyle=it.bg;g.fillRect(0,oy,W,ph)
   // thin inner border so a sign reads as a physical board
   g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=3;g.strokeRect(2,oy+2,W-4,ph-4)
   const lines=it.sub?[it.text,it.sub]:[it.text]
   const family=it.font||'"Segoe UI","Arial Black",Arial,sans-serif'
   // The canvas is stretched over the sign, so letters are drawn with the
   // metric aspect of the board: one pixel is it.w/W metres across, and
   // it.h/ph metres up, which are equal by construction of ph.
   let size=ph*(it.sub?.5:.66)
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=it.fg
   for(let pass=0;pass<8;pass++){
    g.font=`700 ${size}px ${family}`
    if(g.measureText(lines[0]).width<=W*.92)break
    size*=.88
   }
   if(it.sub){
    g.fillText(lines[0],W/2,oy+ph*.36)
    g.font=`600 ${size*.5}px ${family}`
    g.fillText(lines[1],W/2,oy+ph*.78)
   }else g.fillText(lines[0],W/2,oy+ph/2+size*.03)
  })
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  this.texture=tex;this.rows=rows;this.height=H
  return tex
 }
 // uv corners for a sign quad whose corners go: left-bottom, right-bottom, right-top, left-top
 uvs(k){
  const {y,h}=this.rows[k],H=this.height
  const v1=1-(y+h)/H,v0=1-y/H
  return [[0,v1],[1,v1],[1,v0],[0,v0]]
 }
}
