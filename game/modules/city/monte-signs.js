// One sRGB picture for every sign, foil and poster of the building, read from the
// walk film (seconds 312 to 343). What could not be read there stays without text.
const SIZE=2048
// name: [left, top, width, height] in pixels
const cells={
 monte:[0,0,1416,304],holiday:[1424,0,616,140],travel:[1424,148,616,150],
 sana:[0,312,1400,152],formula:[1408,312,632,190],
 lutrija:[0,472,460,140],hani:[468,472,620,150],bingo:[1096,472,300,96],loto:[1096,576,300,96],srecka:[1096,680,300,96],
 awning:[1408,510,300,90],automatiTop:[1408,608,400,90],plate:[1716,510,320,90],
 football:[0,680,700,600],lucky:[708,680,330,600],women:[1046,784,560,600],night:[1614,784,200,600],
 automati:[1822,706,218,560],ulaz:[0,1288,300,560],door:[308,1288,300,560],
 muski:[616,1392,300,560],salon:[924,1392,300,560],poster:[1232,1392,300,560],plus:[1540,1392,500,300],lattice:[1540,1700,500,300],
 plain:[0,1856,300,96],leaf:[308,1856,300,96]
}
const RED='#b3182b',WHITE='#fbfaf6'
export function makeSigns(T){
 const c=document.createElement('canvas')
 c.width=c.height=SIZE
 const ctx=c.getContext('2d')
 const paint=(name,fn)=>{
  const [x,y,w,h]=cells[name]
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.translate(x,y)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineCap='round';ctx.lineJoin='round'
  fn(w,h);ctx.restore()
 }
 const fill=(col,w,h)=>{ctx.fillStyle=col;ctx.fillRect(0,0,w,h)}
 const text=(t,x,y,font,col,max)=>{ctx.font=font;ctx.fillStyle=col;ctx.fillText(t,x,y,max)}
 const blob=(col,...p)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(...p,0,0,7);ctx.fill()}
 // The four leaves of the lottery mark, plain hearts around a centre.
 const clover=(x,y,r,col)=>{for(let i=0;i<4;i++){ctx.save();ctx.translate(x,y);ctx.rotate(i*Math.PI/2+Math.PI/4);blob(col,-r*.24,-r*.62,r*.3,r*.34);blob(col,r*.24,-r*.62,r*.3,r*.34);ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(-r*.52,-r*.5);ctx.lineTo(r*.52,-r*.5);ctx.lineTo(0,-r*.04);ctx.fill();ctx.restore()}}
 const slab=(w,h)=>{ctx.fillStyle=WHITE;ctx.fillRect(w*.5-52,h-190,34,110);ctx.fillStyle=RED;ctx.fillRect(w*.5-46,h-150,22,30)}
 paint('monte',(w,h)=>{
  fill('#121212',w,h);ctx.fillStyle=ctx.strokeStyle='#fff'
  // White cup, saucer and connected handwritten lettering, Walk01 05:14.
  ctx.lineWidth=9;ctx.lineCap='round';ctx.lineJoin='round'
  ctx.beginPath()
  ctx.moveTo(94,151);ctx.bezierCurveTo(115,230,226,232,244,149)
  ctx.bezierCurveTo(234,123,106,128,94,151)
  ctx.bezierCurveTo(135,165,205,162,244,149)
  ctx.moveTo(101,166);ctx.bezierCurveTo(56,141,57,198,119,195)
  ctx.moveTo(74,207);ctx.bezierCurveTo(117,244,221,242,266,198)
  ctx.moveTo(153,114);ctx.bezierCurveTo(123,85,183,77,167,50)
  ctx.stroke()
  ctx.lineWidth=28
  ctx.beginPath()
  ctx.moveTo(203,116);ctx.bezierCurveTo(234,20,346,3,321,101)
  ctx.lineTo(282,223);ctx.bezierCurveTo(377,6,473,-14,438,110)
  ctx.lineTo(402,218);ctx.bezierCurveTo(497,27,590,31,548,137)
  ctx.bezierCurveTo(489,291,579,215,615,164)
  ctx.bezierCurveTo(688,55,598,83,594,173)
  ctx.bezierCurveTo(589,261,716,207,708,134)
  ctx.bezierCurveTo(705,87,636,109,676,139)
  ctx.bezierCurveTo(714,159,781,71,768,123)
  ctx.lineTo(733,208);ctx.bezierCurveTo(839,47,885,79,846,160)
  ctx.bezierCurveTo(799,262,919,184,974,62)
  ctx.bezierCurveTo(988,26,902,187,919,203)
  ctx.bezierCurveTo(946,234,1116,118,1050,107)
  ctx.bezierCurveTo(1003,99,966,270,1111,167)
  ctx.moveTo(909,95);ctx.lineTo(1030,79);ctx.stroke()
  ctx.font='bold 30px Arial'
  ctx.fillText('C A F F E   ·   S L A S T I Č A R N A',851,262)
 })
 paint('holiday',(w,h)=>{fill('#ece9e2',w,h);text('HOLIDAY',w/2,h*.54,'bold italic 96px Arial','#b3222f',w-40)})
 paint('travel',(w,h)=>{fill('#1f3f86',w,h);text('HOLIDAY TRAVEL',w/2,h*.52,'bold 74px Arial','#f4f4ee',w-50)})
 paint('sana',(w,h)=>{
  fill('#e9e7e2',w,h)
  // A faded print of flowers and small type runs under the letters.
  for(let i=0;i<46;i++)blob(['#d9c6cb','#cfd2cf','#dccfc6'][i%3],w*((i*.61803)%1)*.62,h*(.2+.6*((i*.377)%1)),16+i%5*6,9+i%4*4)
  text('BUTIK',w*.7,h*.55,'bold 104px Arial','#a81f55');text('Sana',w*.885,h*.53,'italic bold 112px Georgia','#c4214a')
 })
 paint('formula',(w,h)=>{
  fill('#15151a',w,h)
  ctx.font='italic bold 112px Arial';ctx.lineWidth=14;ctx.strokeStyle='#f3eeee';ctx.strokeText('FORMULA',w*.5,h*.62,w-60)
  text('FORMULA',w*.5,h*.62,'italic bold 112px Arial','#d8213c',w-60)
 })
 paint('lutrija',(w,h)=>{fill('#c2203a',w,h);ctx.strokeStyle='#e9cfd2';ctx.lineWidth=5;ctx.strokeRect(4,4,w-8,h-8);clover(w*.27,h*.5,h*.34,'#f6eeee');text('LUTRIJA',w*.66,h*.44,'bold 60px Arial','#f9f2f0');ctx.fillStyle='#e8bcc2';ctx.fillRect(w*.5,h*.68,w*.32,7);ctx.fillRect(w*.56,h*.78,w*.2,5)})
 paint('hani',(w,h)=>{
  fill('#f1f0ec',w,h);text('FRIZERSKI SALON',w*.5,h*.34,'48px Georgia','#4b4b4c',w*.72);text('"Hani"',w*.5,h*.73,'italic bold 62px Georgia','#2c2c2e')
  for(const x of [.1,.9]){ctx.strokeStyle='#4c4c4e';ctx.lineWidth=5;ctx.beginPath();ctx.arc(w*x-11,h*.68,10,0,7);ctx.moveTo(w*x+21,h*.68);ctx.arc(w*x+11,h*.68,10,0,7);ctx.moveTo(w*x-6,h*.6);ctx.lineTo(w*x+15,h*.24);ctx.moveTo(w*x+6,h*.6);ctx.lineTo(w*x-15,h*.24);ctx.stroke()}
 })
 for(const [n,t] of [['bingo','bingo'],['loto','loto 6/39'],['srecka','srećka']])paint(n,(w,h)=>{fill('#147a45',w,h);text(t,w*.5,h*.54,'italic bold 54px Arial','#f4f6ee')})
 paint('awning',(w,h)=>{fill('#cfc9bf',w,h);text('Monte',w*.5,h*.5,'italic bold 60px Georgia','#5b5348')})
 paint('automatiTop',(w,h)=>{fill(RED,w,h);text('AUTOMATI',w*.5,h*.64,'48px Arial',WHITE);ctx.fillStyle=WHITE;ctx.fillRect(w*.44,4,w*.12,22)})
 paint('plate',(w,h)=>{fill('#d9cfb2',w,h);ctx.fillStyle='#8f7f62';ctx.fillRect(18,22,46,46);ctx.fillRect(82,30,210,10);ctx.fillRect(82,52,170,10)})
 paint('football',(w,h)=>{
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1c7a3c');g.addColorStop(.52,'#3f8b3a');g.addColorStop(.6,'#7f8f45');g.addColorStop(1,'#2c5b27');fill(g,w,h)
  ctx.strokeStyle='#e2c21e';ctx.lineWidth=92;ctx.beginPath();ctx.moveTo(60,250);ctx.lineTo(150,380);ctx.lineTo(190,560);ctx.stroke()
  ctx.strokeStyle='#22a05a';ctx.lineWidth=120;ctx.beginPath();ctx.moveTo(420,-20);ctx.lineTo(300,200);ctx.lineTo(330,400);ctx.stroke()
  ctx.strokeStyle='#e2c21e';ctx.lineWidth=58;ctx.beginPath();ctx.moveTo(200,556);ctx.lineTo(300,575);ctx.stroke()
  blob('#f2f2ec',480,440,42,42);blob('#1c1c1c',480,440,14,14);for(let i=0;i<5;i++)blob('#1c1c1c',480+32*Math.cos(i*1.257),440+32*Math.sin(i*1.257),8,8)
  ctx.fillStyle='#d4243a';ctx.fillRect(34,60,230,66);ctx.fillStyle='#fff';ctx.fillRect(56,84,150,14)
 })
 paint('lucky',(w,h)=>{fill('#156b3b',w,h);blob('#0d4526',w*.5,120,92,84);blob('#e8e9e0',w*.5,112,46,46);text('LUCKY',w*.5,300,'bold 74px Arial','#f3f5ec',w-30);text('SIX',w*.5,376,'bold 74px Arial','#f3f5ec');ctx.fillStyle='#d7e2ce';for(const y of [440,470,520,548])ctx.fillRect(60,y,w-120,12)})
 paint('women',(w,h)=>{
  const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3e4f7a');g.addColorStop(.5,'#8e90a8');g.addColorStop(1,'#d8944a');fill(g,w,h)
  for(const [x,hair,skin,s] of [[170,'#2b2024','#c79a7d',1],[390,'#dcb55a','#e0b594',1.06]]){
   ctx.fillStyle=hair;ctx.beginPath();ctx.ellipse(x,190,74*s,110*s,0,0,7);ctx.fill();ctx.fillRect(x-74*s,190,50*s,170);ctx.fillRect(x+26*s,190,46*s,150)
   blob(skin,x,176,44*s,62*s);ctx.fillStyle=skin;ctx.fillRect(x-22,220,44,60);blob(skin,x,310,92*s,56*s)
   ctx.fillStyle='#ece9e6';ctx.beginPath();ctx.moveTo(x-72*s,310);ctx.lineTo(x-20,340);ctx.lineTo(x+20,340);ctx.lineTo(x+72*s,310);ctx.lineTo(x+58*s,440);ctx.lineTo(x+100*s,600);ctx.lineTo(x-100*s,600);ctx.lineTo(x-58*s,440);ctx.fill()
   ctx.fillStyle='#c9b27a';ctx.fillRect(x-58*s,430,116*s,16)
   blob('#3a2a28',x-17,170,8,4);blob('#3a2a28',x+17,170,8,4);blob('#a3403c',x,206,13,6)
  }
 })
 paint('night',(w,h)=>{const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#141a30');g.addColorStop(1,'#3b4b78');fill(g,w,h);ctx.fillStyle=RED;ctx.beginPath();ctx.moveTo(0,150);ctx.lineTo(120,h);ctx.lineTo(0,h);ctx.fill();blob('#7a84a8',130,140,46,30)})
 const upright=(t,w,h,x,size)=>{ctx.save();ctx.translate(x,h*.6);ctx.rotate(-Math.PI/2);text(t,0,0,size+'px Arial',WHITE);ctx.restore()}
 paint('automati',(w,h)=>{fill(RED,w,h);for(let i=0;i<60;i++){ctx.fillStyle=i%2?'#a21527':'#bd2235';ctx.fillRect(0,i*10,w,3)}upright('AUTOMATI',w,h,w*.5,54);ctx.fillStyle=WHITE;ctx.fillRect(w*.38,60,w*.24,120);ctx.fillStyle=RED;ctx.fillRect(w*.43,80,w*.14,30);ctx.fillRect(w*.43,126,w*.14,30)})
 for(const n of ['door','ulaz'])paint(n,(w,h)=>{fill('#a81729',w,h);ctx.fillStyle=WHITE;ctx.fillRect(w*.26,h*.23,w*.44,44);ctx.fillStyle='#a81729';ctx.fillRect(w*.33,h*.23+12,22,20);ctx.fillRect(w*.52,h*.23+12,22,20);if(n==='ulaz')upright('ULAZ',w,h,w*.62,70)})
 const film=(w,h)=>{const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#4f8fae');g.addColorStop(.6,'#a9cede');g.addColorStop(1,'#2f7f97');fill(g,w,h)}
 paint('muski',(w,h)=>{film(w,h);text('MUŠKI',w*.5,60,'italic bold 60px Georgia',WHITE);blob('#f1f5f5',w*.52,220,74,92);ctx.fillStyle='#f1f5f5';ctx.fillRect(w*.38,290,w*.26,90);blob('#4f8fae',w*.62,230,34,48);ctx.fillStyle='#1f7f86';ctx.fillRect(0,400,w,160)})
 paint('salon',(w,h)=>{film(w,h);text('Frizerski salon',w*.5,70,'italic 38px Georgia','#1e4a5a');text('"Hani"',w*.5,150,'italic bold 74px Georgia','#17414f');blob('#f1f5f5',w*.45,340,80,96);blob('#8dbccd',w*.62,360,50,70)})
 paint('poster',(w,h)=>{fill('#1a1c2c',w,h);blob('#c9cdd6',w*.4,190,64,64);for(let i=0;i<5;i++)blob('#1a1c2c',w*.4+46*Math.cos(i*1.257),190+46*Math.sin(i*1.257),13,13);ctx.strokeStyle='#b3323e';ctx.lineWidth=12;ctx.beginPath();for(let i=0;i<=6;i++)ctx.lineTo(w*.66+70*Math.cos(i*Math.PI/3),360+70*Math.sin(i*Math.PI/3));ctx.stroke();ctx.fillStyle='#8d2130';ctx.fillRect(30,470,w-60,26);ctx.fillStyle='#d0cdd2';ctx.fillRect(60,512,w-120,12)})
 paint('plus',(w,h)=>{const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#d89a2f');g.addColorStop(.55,'#e4b83a');g.addColorStop(1,'#c23a2c');fill(g,w,h);for(let i=0;i<9;i++)blob(i%2?'#cf5a2e':'#efd25a',40+i*54,150+30*Math.sin(i*2.1),30,22)})
 paint('lattice',(w,h)=>{fill('#2a2622',w,h);for(const [x,col] of [[90,'#7d6b58'],[190,'#b19a7e'],[300,'#5c4a52'],[410,'#8a4a48']]){blob(col,x,70,20,24);ctx.fillStyle=col;ctx.fillRect(x-34,96,68,150)}ctx.strokeStyle='#d8d6cf';ctx.lineWidth=3;for(let i=-20;i<30;i++){ctx.beginPath();ctx.moveTo(i*22,0);ctx.lineTo(i*22+h*.7,h);ctx.moveTo(i*22+h*.7,0);ctx.lineTo(i*22,h);ctx.stroke()}})
 paint('plain',(w,h)=>fill('#ffffff',w,h))
 // Hanging creeper of the north end, only leaves, the gaps are cut out.
 paint('leaf',(w,h)=>{ctx.clearRect(0,0,w,h);for(let i=0;i<90;i++){const x=(i*.61803%1)*w,y=(i*.7548%1)*h;blob(['#6b7d2e','#859138','#4f6426','#a8893a'][i%4],x,y,13,8)}})
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 // Texture corners in the order left bottom, right bottom, right top, left top.
 const uv=name=>{const [x,y,w,h]=cells[name],a=(x+3)/SIZE,b=1-(y+h-3)/SIZE,d=(x+w-3)/SIZE,e=1-(y+3)/SIZE;return [[a,b],[d,b],[d,e],[a,e]]}
 return {map,uv}
}
