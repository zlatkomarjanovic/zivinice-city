// Hand-placed wear and print for the first district: one transparent atlas,
// one draw. Noise spread evenly over a wall reads as a texture. A run below
// one sill, a repair beside one door and a tag on one corner read as a place.
// Every region is drawn once from a fixed seed and is placed by the modules
// that build the walls (kit.mark and kit.stain in district-kit.js).
const {min,max,sin,cos,PI,floor,abs}=Math
const size=2048

// name: [x, y, width, height] in pixels of the atlas
export const wearRegions={
 peel:[0,0,1024,512],
 runs1:[1026,2,252,508],runs2:[1282,2,252,508],runs3:[1538,2,252,508],soot:[1794,2,252,508],
 foot1:[0,514,1024,124],foot2:[1024,514,1024,124],
 tag1:[2,642,508,252],tag2:[514,642,508,252],crack1:[1026,642,508,252],moss:[1538,642,508,252],
 pond:[2,898,508,508],patch1:[514,898,252,252],patch2:[770,898,252,252],flake:[514,1154,508,252],
 rust:[1026,898,252,508],drip:[1282,898,252,508],
 oil1:[1538,898,252,252],oil2:[1794,898,252,252],crack2:[1538,1154,508,252],
 arrow:[2,1538,252,252],stop:[258,1538,508,252],
 flag:[770,1538,508,252],papers:[1282,1538,508,252],notice:[1794,1538,252,252],
 poster1:[2,1794,188,250],poster2:[194,1794,188,250],poster3:[386,1794,188,250],poster4:[578,1794,188,250],
 plate:[770,1794,508,124],leaves:[1282,1794,508,250],menu:[1794,1794,252,122],bare:[1794,1920,252,124],
 line:[1026,1926,252,30],zebra:[1026,1962,252,80],
 house:[770,1922,252,122]
}
for(let i=0;i<16;i++)wearRegions['n'+(i+1)]=[i*128+2,1410,124,124]

const cache=new WeakMap()
export function wearAtlas(T){
 if(cache.has(T))return cache.get(T)
 if(typeof document==='undefined')return null
 // Drawn ahead of time by prepare-wear.mjs from paint() below. Until it arrives the marks are clear.
 const map=new T.Texture()
 if(document.createElementNS){
  const loader=new T.ImageLoader()
  Promise.all([loader.loadAsync('/district-wear.webp'),loader.loadAsync('/street-art.webp').catch(()=>null)]).then(([base,art])=>{
   map.image=base
   if(art){
    const page=document.createElement('canvas')
    page.width=base.width;page.height=base.height
    const ctx=page.getContext('2d')
    if(ctx){
     ctx.drawImage(base,0,0)
     const w=art.width/3,h=art.height/2
     for(const [i,region] of ['poster1','poster2','poster3','poster4','tag1','tag2'].entries()){
      ctx.drawImage(art,i%3*w+4,Math.floor(i/3)*h+4,w-8,h-8,...wearRegions[region])
     }
     map.image=page
    }
   }
   map.needsUpdate=true
  }).catch(e=>console.warn('[street art]',e))
 }
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 cache.set(T,map)
 return map
}
export function paint(c){
 let seed=77
 const rnd=(a=1,b=0)=>{seed=(seed*16807)%2147483647;return b+(a-b)*(seed/2147483647)}
 const inside=(name,draw)=>{
  const [x,y,w,h]=wearRegions[name]
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y)
  draw(w,h);c.restore();c.filter='none'
 }
 const blob=(x,y,rx,ry,a=0)=>{c.beginPath();c.ellipse(x,y,max(.2,rx),max(.2,ry),a,0,2*PI);c.fill()}
 // Ragged outline around a centre.
 const rag=(x,y,rx,ry,n=26,k=.3)=>{
  c.beginPath()
  for(let i=0;i<n;i++){const a=2*PI*i/n,r=1-k*rnd();const p=[x+rx*r*cos(a),y+ry*r*sin(a)];i?c.lineTo(...p):c.moveTo(...p)}
  c.closePath()
 }
 const walk=(x,y,a,l,step,bend)=>{
  c.beginPath();c.moveTo(x,y)
  for(let i=0;i<l;i+=step){a+=rnd(bend,-bend);x+=cos(a)*step;y+=sin(a)*step;c.lineTo(x,y)}
  c.stroke();return [x,y,a]
 }

 // Rear wall of the BKC above the pink block (Drone 441.3 s): coat gone down
 // to the yellow blocks beside the fold, a round patch, black runs under the
 // coping towards the north-west. 21 m by 8.6 m.
 inside('peel',(w,h)=>{
  const M=w/21
  // general grey weather, heavier at the top right
  for(let i=0;i<420;i++){
   const x=rnd(w),y=h*(rnd()**1.8)
   c.fillStyle=`rgba(${70+rnd(30)|0},${74+rnd(28)|0},${80+rnd(26)|0},${.02+.05*rnd()})`
   blob(x,y,10+rnd(46),8+rnd(26),rnd(.4,-.4))
  }
  const wall=()=>{
   rag(0,0,0,0)
   c.beginPath()
   const top=[[4.9,1.9],[6.2,1.2],[7.6,1.5],[9.1,.7],[10.6,.55],[11.9,.7],[12.7,1.5],[13.4,1.7],[13.1,2.9],[12.2,3.1],[11.8,4.2],[11.5,5.3],[11.7,6.4],[10.9,7.1],[9.8,8.55],[4.9,8.55],[4.6,7.2],[5.1,6.6],[4.7,5.2],[5.6,4.1],[5.1,3.1]]
   for(let i=0;i<top.length;i++){
    const [a,b]=top[i],[d,e]=top[(i+1)%top.length]
    if(!i)c.moveTo(a*M,b*M)
    for(let j=1;j<=7;j++){const t=j/7;c.lineTo((a+(d-a)*t+(j<7?rnd(.16,-.16):0))*M,(b+(e-b)*t+(j<7?rnd(.16,-.16):0))*M)}
   }
   c.closePath()
  }
  // The coat that holds is cloudy: pale lime wash with dark weather between.
  c.save();c.filter='blur(9px)'
  for(let i=0;i<46;i++){const x=rnd(w),y=rnd(h);c.fillStyle=`rgba(${rnd()<.55+.3*(y/h-.5)?'206,209,214':'74,78,86'},${.07+rnd(.13)})`;rag(x,y,rnd(120,36),rnd(54,16),24,.6);c.fill()}
  c.restore()
  // dirty edge of the broken coat, then the blocks
  c.save();c.filter='blur(5px)';wall();c.lineWidth=16;c.strokeStyle='rgba(66,68,72,.6)';c.stroke();c.restore()
  c.save();wall();c.fillStyle='#c5bf8d';c.fill();c.clip()
  for(let j=0;j<48;j++)for(let i=0;i<34;i++){
   const bw=.4*M,bh=.2*M,x=(i+(j%2)*.5)*bw+3.5*M,y=j*bh
   const k=rnd(16,-16)
   c.fillStyle=`rgb(${197+k|0},${190+k|0},${142+k*1.2|0})`;c.fillRect(x+.8,y+.8,bw-1.6,bh-1.4)
   // Washed-out joints: single dark lines, a few courses long, no grid.
   if(rnd()<.13){c.fillStyle=`rgba(70,64,52,${.3+rnd(.4)})`;c.fillRect(x-1,y-1,bw*rnd(1,.4),1.8)}
   if(rnd()<.05){c.fillStyle='rgba(70,64,52,.5)';c.fillRect(x-.6,y,1.5,bh)}
  }
  c.save();c.filter='blur(7px)'
  for(let i=0;i<60;i++){c.fillStyle=`rgba(${rnd()<.6?'98,94,82':'222,218,186'},${.05+rnd(.1)})`;blob(rnd(13.6*M,4.6*M),rnd(h),rnd(54,14),rnd(34,9),rnd(.5,-.5))}
  c.restore()
  // islands of the old coat that still hold
  for(const [x,y,r] of [[5.5,3.6,.42],[12.3,2.2,.5],[10.9,5.7,.46],[5.3,6.7,.34]]){rag(x*M,y*M,r*M,r*.66*M,22,.4);c.fillStyle='#b9bbb8';c.fill();c.strokeStyle='rgba(60,60,60,.5)';c.lineWidth=1.5;c.stroke()}
  c.restore()
  // The film shows a pale round repair left of it. The owner wants it gone, so
  // only its outline is walked, which keeps the rest of the drawing unchanged.
  rag(2.3*M,5.6*M,1.5*M,1.46*M,40,.05)
  // soaked band and runs below the coping to the right
  c.save();c.filter='blur(3px)'
  for(let i=0;i<150;i++){
   const x=rnd(w,12.4*M),l=rnd(3.4,.5)*M
   c.fillStyle=`rgba(46,49,54,${.05+rnd(.11)})`;c.fillRect(x,-4,rnd(15,3),l)
  }
  for(let i=0;i<60;i++){c.fillStyle=`rgba(42,45,50,${.05+rnd(.1)})`;blob(rnd(w,12*M),rnd(1.4*M),rnd(70,20),rnd(20,6))}
  c.restore()
  c.strokeStyle='rgba(60,60,60,.42)';c.lineWidth=1.3
  for(let i=0;i<9;i++)walk(rnd(w),rnd(h),rnd(6),rnd(150,40),7,.5)
 })
 // Rain runs below a coping or a sill.
 for(const [name,n,tone] of [['runs1',46,[58,54,48]],['runs2',30,[70,66,58]],['runs3',64,[48,46,44]]])inside(name,(w,h)=>{
  c.filter='blur(1.6px)'
  for(let i=0;i<n;i++){
   const x=rnd(w),q=rnd(9,1.5),l=h*(.18+.8*rnd()**1.7),a=.05+rnd(.13)
   for(let k=0;k<6;k++){c.fillStyle=`rgba(${tone},${a*(1-k/6)})`;c.fillRect(x+sin(k*1.7+i)*1.6,l*k/6-1,q*(1-k*.09),l/6+1)}
  }
  c.filter='blur(5px)';c.fillStyle=`rgba(${tone},.2)`;c.fillRect(-9,-8,w+18,17)
 })
 inside('soot',(w,h)=>{
  c.filter='blur(11px)'
  for(let i=0;i<60;i++){const t=rnd();c.fillStyle=`rgba(28,26,25,${.05+.1*t})`;blob(w*.5+rnd(26,-26)+t*22,h*(1-t)*.94+12,rnd(38,10)*(.5+t),rnd(52,16))}
 })
 // Splash zone: dust below, broken edge above. The strip repeats.
 for(const name of ['foot1','foot2'])inside(name,(w,h)=>{
  c.filter='blur(2.2px)'
  for(let i=0;i<520;i++){
   const x=rnd(w),y=h*(1-.92*rnd()**2.4),s=rnd(26,4),a=.03+.1*(y/h)**2
   c.fillStyle=`rgba(${70+rnd(24)|0},${61+rnd(20)|0},${48+rnd(18)|0},${a})`
   for(const o of [-w,0,w])blob(x+o,y,s,s*.5)
  }
  c.filter='none'
  for(let i=0;i<260;i++){c.fillStyle=`rgba(60,52,42,${.2+rnd(.4)})`;const y=h*(1-.7*rnd()**2);c.fillRect(rnd(w),y,rnd(2.4,.6),rnd(2.4,.6))}
  for(let i=0;i<26;i++){c.fillStyle=`rgba(72,82,48,${.1+rnd(.2)})`;blob(rnd(w),h-rnd(7),rnd(18,4),rnd(7,2))}
 })
 // Bubble letters, black outline over a hollow fill, as on the pink wall.
 inside('tag1',(w,h)=>{
  c.lineJoin=c.lineCap='round'
  for(const [k,col,l] of [[0,'rgba(24,24,30,.9)',15],[1,'rgba(186,146,158,1)',7]]){
   c.strokeStyle=col;c.lineWidth=l
   const s=[[[70,70],[150,52],[126,190],[72,196],[62,150]],[[168,72],[176,186],[232,190],[244,74]],[[340,66],[270,62],[262,120],[330,130],[322,194],[256,196]],[[360,64],[436,60],[394,120],[446,140],[404,196],[352,190]]]
   for(const p of s){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.quadraticCurveTo(p[i-1][0]+14,p[i][1]-12,...p[i]);c.stroke()}
  }
  c.strokeStyle='rgba(24,24,30,.85)';c.lineWidth=5
  c.beginPath();c.moveTo(40,222);c.bezierCurveTo(180,206,300,236,474,212);c.stroke()
  for(let i=0;i<9;i++){c.fillStyle='rgba(24,24,30,.6)';c.fillRect(rnd(430,80),196,2.2,rnd(44,8))}
 })
 inside('tag2',(w,h)=>{
  c.lineJoin=c.lineCap='round';c.strokeStyle='rgba(38,54,112,.82)';c.lineWidth=8
  c.beginPath();c.moveTo(46,172);c.bezierCurveTo(60,40,120,52,112,176);c.moveTo(60,126);c.lineTo(150,112)
  c.moveTo(168,70);c.lineTo(186,176);c.bezierCurveTo(270,170,262,78,186,88)
  c.moveTo(300,170);c.bezierCurveTo(280,60,350,60,352,122);c.bezierCurveTo(352,190,420,176,430,72);c.stroke()
  c.strokeStyle='rgba(150,40,40,.7)';c.lineWidth=5
  c.beginPath();c.moveTo(60,214);c.lineTo(440,200);c.stroke()
 })
 const net=(w,h,n,tone)=>{
  c.strokeStyle=tone;c.lineCap='round'
  for(let i=0;i<n;i++){
   c.lineWidth=rnd(2.8,.8)
   let [x,y,a]=[rnd(w),rnd(h),rnd(2*PI)]
   for(let k=0;k<3;k++){[x,y,a]=walk(x,y,a+rnd(1.1,-1.1),rnd(150,40),6,.38);c.lineWidth*=.74}
  }
 }
 inside('crack1',(w,h)=>net(w,h,5,'rgba(48,45,42,.62)'))
 inside('crack2',(w,h)=>{net(w,h,11,'rgba(34,34,35,.6)');for(let i=0;i<34;i++){c.fillStyle='rgba(38,38,39,.3)';blob(rnd(w),rnd(h),rnd(6,1),rnd(4,1))}})
 inside('moss',(w,h)=>{for(let i=0;i<360;i++){const y=h*(1-rnd()**2.2);c.fillStyle=`rgba(${66+rnd(26)|0},${76+rnd(26)|0},${42+rnd(14)|0},${.1+rnd(.34)})`;blob(rnd(w),y,rnd(11,1.5),rnd(6,1.2))}})
 inside('pond',(w,h)=>{
  // Dried puddle: hardly darker in the middle, a broken rim of pale silt.
  c.filter='blur(5px)'
  for(let k=0;k<11;k++){const x=rnd(.72,.28)*w,y=rnd(.72,.28)*h,r=rnd(.17,.06)*w;rag(x,y,r*1.4,r,40,.34);c.fillStyle='rgba(52,49,44,.075)';c.fill();if(k%3===0){c.strokeStyle='rgba(150,143,128,.2)';c.lineWidth=5;c.stroke()}}
  c.globalCompositeOperation='destination-out'
  for(let k=0;k<26;k++){c.fillStyle=`rgba(0,0,0,${.15+rnd(.35)})`;blob(rnd(w),rnd(h),rnd(26,6),rnd(18,5),rnd(3))}
  c.globalCompositeOperation='source-over';c.filter='none'
  for(let i=0;i<110;i++){c.fillStyle=`rgba(${120+rnd(40)|0},${114+rnd(30)|0},100,${.08+rnd(.22)})`;blob(rnd(.86,.14)*w,rnd(.86,.14)*h,rnd(2.4,.5),rnd(1.8,.5))}
 })
 inside('patch1',(w,h)=>{rag(w/2,h/2,w*.43,h*.36,30,.14);c.fillStyle='rgba(158,156,150,.86)';c.fill();c.strokeStyle='rgba(80,76,70,.4)';c.lineWidth=2;c.stroke();for(let i=0;i<30;i++){c.fillStyle='rgba(120,118,112,.16)';blob(rnd(.8,.2)*w,rnd(.78,.22)*h,rnd(24,6),rnd(8,3))}})
 inside('patch2',(w,h)=>{c.fillStyle='rgba(176,172,162,.8)';c.beginPath();c.moveTo(24,40);c.lineTo(226,30);c.lineTo(232,190);c.lineTo(150,206);c.lineTo(142,232);c.lineTo(30,224);c.closePath();c.fill();c.strokeStyle='rgba(70,66,60,.42)';c.lineWidth=2.4;c.stroke()})
 // Paint lifted off concrete or render, with a shaded lower lip.
 inside('flake',(w,h)=>{
  for(let i=0;i<38;i++){
   const x=rnd(w),y=h*(1-.85*rnd()**1.5),r=rnd(34,4)
   rag(x,y+1.6,r,r*.6,18,.5);c.fillStyle='rgba(40,38,34,.5)';c.fill()
   rag(x,y,r,r*.6,18,.5);c.fillStyle=`rgba(${142+rnd(20)|0},${136+rnd(18)|0},${124+rnd(16)|0},.95)`;c.fill()
  }
 })
 inside('rust',(w,h)=>{
  c.filter='blur(1.4px)'
  for(let i=0;i<44;i++){const x=w/2+rnd(66,-66)*rnd(),l=h*(.25+.72*rnd());for(let k=0;k<8;k++){c.fillStyle=`rgba(${128+rnd(30)|0},${66+rnd(16)|0},30,${(.06+rnd(.12))*(1-k/8)})`;c.fillRect(x,l*k/8,rnd(6,1.4),l/8+1)}}
 })
 inside('drip',(w,h)=>{for(let i=0;i<20;i++){const x=rnd(w),l=h*rnd(.7,.12);c.fillStyle=`rgba(226,222,206,${.2+rnd(.4)})`;c.fillRect(x,0,rnd(3.4,1),l);blob(x+1,l,rnd(3.4,1.4),rnd(7,2))}})
 for(const [name,n] of [['oil1',14],['oil2',26]])inside(name,(w,h)=>{
  c.filter='blur(3px)'
  for(let i=0;i<n;i++){const r=rnd(34,3);c.fillStyle=`rgba(20,20,21,${.1+rnd(.24)})`;blob(w/2+rnd(74,-74),h/2+rnd(74,-74),r,r*.8)}
 })
 // Road paint, worn through where the wheels cross.
 const worn=(w,h,n)=>{c.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){c.fillStyle=`rgba(0,0,0,${.2+rnd(.6)})`;const r=rnd(7,.8);blob(rnd(w),rnd(h),r*rnd(2.4,.8),r*.6,rnd(3))}c.strokeStyle='rgba(0,0,0,.8)';for(let i=0;i<8;i++){c.lineWidth=rnd(2.4,.8);walk(rnd(w),rnd(h),rnd(6),rnd(130,40),7,.5)}c.globalCompositeOperation='source-over'}
 // Zebra stripes: grit-size chips in clusters and two pale wheel tracks. Long
 // strokes made them look like marble.
 const chipped=(w,h,n)=>{
  c.globalCompositeOperation='destination-out'
  c.fillStyle='rgba(0,0,0,.065)';for(const x of [.27,.7])for(let i=1;i<7;i++)c.fillRect(w*(x-.027*i),0,w*.054*i,h)
  for(let i=0;i<n;i++){const x=rnd(),y=rnd(),k=.5+.5*Math.sin(x*11+2*Math.sin(y*7))*Math.sin(y*13+x*5);if(rnd()>k*k)continue;c.fillStyle=`rgba(0,0,0,${.3+rnd(.6)})`;const r=rnd(1.9,.4);blob(x*w,y*h,r*rnd(1.5,.8),r,rnd(3))}
  c.globalCompositeOperation='source-over'
 }
 inside('arrow',(w,h)=>{c.fillStyle='rgba(218,216,206,.92)';c.beginPath();c.moveTo(126,8);c.lineTo(176,92);c.lineTo(140,92);c.lineTo(140,246);c.lineTo(112,246);c.lineTo(112,92);c.lineTo(76,92);c.closePath();c.fill();worn(w,h,150)})
 inside('stop',(w,h)=>{c.fillStyle='rgba(218,216,206,.92)';c.font='bold 220px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('STOP',w/2,h/2+10,w-20);worn(w,h,240)})
 for(let i=0;i<16;i++)inside('n'+(i+1),(w,h)=>{c.fillStyle='rgba(214,172,42,.94)';c.font='bold 98px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),w/2,h/2+5,w-8);worn(w,h,44)})
 // Flag of Bosnia and Herzegovina, with the folds of a slack cloth.
 inside('flag',(w,h)=>{
  c.fillStyle='#1b2f76';c.fillRect(0,0,w,h)
  c.fillStyle='#e8b925';c.beginPath();c.moveTo(w*.265,0);c.lineTo(w*.765,0);c.lineTo(w*.765,h);c.closePath();c.fill()
  c.fillStyle='#e9e9e4'
  for(let k=0;k<9;k++){const x=w*.17+k*w*.0625,y=-4+k*h/8;c.beginPath();for(let i=0;i<10;i++){const a=PI*i/5-PI/2,r=i%2?6:15;i?c.lineTo(x+r*cos(a),y+r*sin(a)):c.moveTo(x+r*cos(a),y+r*sin(a))}c.closePath();c.fill()}
  for(let i=0;i<w;i+=2){const s=sin(i*.041)+.4*sin(i*.093+1);c.fillStyle=s>0?`rgba(255,255,255,${s*.07})`:`rgba(0,0,0,${-s*.2})`;c.fillRect(i,0,2,h)}
 })
 // Shop window covered with paper from inside.
 inside('papers',(w,h)=>{
  c.fillStyle='#8f8f89';c.fillRect(0,0,w,h)
  for(let i=0;i<26;i++){c.save();c.translate(rnd(w),rnd(h));c.rotate(rnd(.14,-.14));const k=rnd(24,-14)|0;c.fillStyle=`rgb(${156+k},${154+k},${145+k})`;c.fillRect(-50,-68,rnd(112,70),rnd(140,96));c.restore()}
  for(let i=0;i<18;i++){c.fillStyle='rgba(70,68,62,.35)';c.fillRect(rnd(w),0,1.2,h)}
  for(let i=0;i<8;i++){c.fillStyle='rgba(206,194,150,.6)';c.fillRect(rnd(w),rnd(h),rnd(60,24),7)}
 })
 const text=(x,y,w,n,tone='rgba(40,40,44,.7)')=>{c.fillStyle=tone;for(let i=0;i<n;i++)c.fillRect(x,y+i*9,w*(.55+rnd(.45)),3.4)}
 inside('notice',(w,h)=>{
  c.fillStyle='#d9d8d1';c.fillRect(0,0,w,h);c.strokeStyle='#6c706f';c.lineWidth=12;c.strokeRect(6,6,w-12,h-12)
  for(const [x,y,a,b,k] of [[24,26,86,108,0],[124,22,98,70,1],[126,106,46,62,2],[182,108,44,58,0],[30,150,72,78,1],[116,184,110,46,2]]){c.fillStyle=['#efefe8','#e6e2c8','#c7d6e2'][k];c.fillRect(x,y,a,b);c.fillStyle=['#7a2f33','#2e4d78','#38663f'][k];c.fillRect(x+6,y+7,a*.7,8);text(x+6,y+24,a-14,floor((b-32)/9))}
 })
 // Event bills: colours and blocks only, no names and no portraits.
 for(const [name,a,b,d] of [['poster1','#7b2230','#e9d9b4',0],['poster2','#20384f','#e7b54a',1],['poster3','#d8d3c4','#a03a2c',2],['poster4','#28402f','#d9dccb',3]])inside(name,(w,h)=>{
  c.fillStyle=a;c.fillRect(0,0,w,h);c.fillStyle=b
  if(d===0){for(let i=0;i<7;i++)c.fillRect(16+i*23,62+abs(3-i)*13,13,112-abs(3-i)*22);c.fillRect(16,20,156,20)}
  if(d===1){blob(w/2,104,52,52);c.fillStyle=a;blob(w/2+18,94,44,44);c.fillStyle=b;c.fillRect(16,184,156,16)}
  if(d===2){for(let i=0;i<5;i++){c.save();c.translate(w/2,112);c.rotate(i*PI/5);c.fillRect(-62,-7,124,14);c.restore()}c.fillRect(16,18,120,16)}
  if(d===3){for(let i=0;i<9;i++)c.fillRect(20,30+i*15,150-i*13,8)}
  text(18,206,150,4,b)
  for(let i=0;i<50;i++){c.fillStyle='rgba(255,255,255,.05)';c.fillRect(rnd(w),rnd(h),rnd(40,8),1)}
 })
 inside('plate',(w,h)=>{c.fillStyle='#3d3a33';c.fillRect(0,0,w,h);c.strokeStyle='#a99563';c.lineWidth=5;c.strokeRect(8,8,w-16,h-16);c.fillStyle='#cdbb86';c.font='bold 44px Georgia, serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Stari Gater',w/2,44);c.font='32px Georgia, serif';c.fillText('1904. godina',w/2,88)})
 inside('house',(w,h)=>{c.fillStyle='#1d3f86';c.fillRect(0,0,w,h);c.strokeStyle='#e8e8e2';c.lineWidth=5;c.strokeRect(8,8,w-16,h-16);c.fillStyle='#f0f0ea';c.font='bold 62px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('BKC',w/2,h/2+4)})
 inside('leaves',(w,h)=>{for(let i=0;i<120;i++){const t=rnd();c.fillStyle=t<.4?`rgba(122,92,46,${.5+rnd(.5)})`:t<.75?`rgba(96,74,44,${.5+rnd(.5)})`:`rgba(104,108,58,${.5+rnd(.5)})`;blob(rnd(w),h-rnd()**1.7*h*.9,rnd(7,3),rnd(3.6,1.6),rnd(3))}})
 inside('menu',(w,h)=>{c.fillStyle='#23262a';c.fillRect(0,0,w,h);c.fillStyle='#e4d6a6';c.fillRect(22,12,120,9);for(let k=0;k<2;k++){text(22,34+k*44,120,3,'rgba(226,222,206,.8)');text(196,34+k*44,34,3,'rgba(228,190,90,.9)')}})
 // White road paint: a long stripe and a broad crossing bar. The ends are
 // straight, the surface is worn and the tyres have taken the most.
 inside('line',(w,h)=>{c.fillStyle='rgba(222,220,210,.86)';c.fillRect(0,2,w,h-4);worn(w,h,90)})
 inside('zebra',(w,h)=>{c.fillStyle='rgba(224,222,212,.88)';c.fillRect(1,2,w-2,h-4);chipped(w,h,2600)})
 // Bare earth in a lawn, dense in the middle, single tufts at the rim.
 inside('bare',(w,h)=>{
  c.filter='blur(4px)'
  for(let i=0;i<70;i++){const a=rnd(2*PI),d=rnd()**1.3*.62;c.fillStyle=`rgba(${142+rnd(26)|0},${120+rnd(20)|0},${84+rnd(16)|0},${.1+rnd(.2)})`;blob(w/2+cos(a)*d*w*.62,h/2+sin(a)*d*h*.62,rnd(26,8),rnd(12,4),rnd(1,-1))}
  c.filter='none'
  for(let i=0;i<240;i++){const a=rnd(2*PI),d=rnd()*.74;c.fillStyle=i%3?`rgba(${120+rnd(50)|0},${100+rnd(40)|0},70,${.2+rnd(.4)})`:`rgba(92,104,52,${.3+rnd(.4)})`;blob(w/2+cos(a)*d*w*.6,h/2+sin(a)*d*h*.6,rnd(2.6,.6),rnd(1.6,.5),rnd(3))}
 })
}
