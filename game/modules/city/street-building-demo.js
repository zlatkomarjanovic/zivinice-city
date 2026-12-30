// The four test buildings of buildingdemo=1: real outlines of Ulica Alije
// Izetbegovica, dressed from the builder's own reading of Street View. Estimated.
// Picked by position along the street, so they follow the map data.
const {abs,hypot}=Math

function pick(city,metres,side,{minArea=60,maxArea=900,prefer}={}){
 const s=city.street,out=[]
 if(prefer&&city.D.blocks.some(b=>b[1]===prefer))return prefer
 for(const [poly,id] of city.D.blocks){
  let cx=0,cz=0;for(const [x,z] of poly){cx+=x;cz+=z};cx/=poly.length;cz/=poly.length
  const l=s.locate(cx,cz)
  if(l.distance>45||Math.sign(l.offset)!==side)continue
  let a=0;for(let i=0;i<poly.length;i++){const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length];a+=x*v-u*z}
  a=abs(a)/2
  if(a<minArea||a>maxArea)continue
  out.push({id,score:abs(l.metres-metres)+l.distance*.5})
 }
 out.sort((a,b)=>a.score-b.score)
 return out[0]?.id
}

export function demoBuildings(city){
 const list=[]
 const a=pick(city,100,1,{minArea:400,prefer:238952407})
 if(a)list.push({
  id:a,name:'Stambeni blok (demo)',status:'estimated',floors:4,groundHeight:3.0,floorHeight:2.8,plinth:.4,
  wall:{material:'plaster_painted',color:'#a09384',base:'#6f685f',band:{color:'#d9d2c5',height:.22,at:'top'}},
  roof:{type:'hip',pitch:11,material:'roof_metal_seam',color:'#6a4a40',overhang:.4,gutter:true},
  sides:{
   street:{
    bays:18,window:{w:1.25,h:1.4,sill:.95,frame:'#f6f6f2',leaves:2,type:'casement',shutter:'roller'},
    balconies:[
     {bays:[1,2],floors:[1,2,3],depth:1.25,type:'rail',color:'#e9e6df'},
     {bays:[6,7],floors:[1,2,3],depth:1.25,type:'rail',color:'#e9e6df'},
     {bays:[11,12],floors:[1,2,3],depth:1.25,type:'rail',color:'#e9e6df'},
     {bays:[15,16],floors:[1,2,3],depth:1.25,type:'rail',color:'#e9e6df'}],
    entrance:[{bay:4,type:'stairwell',canopy:true,steps:2},{bay:9,type:'stairwell',canopy:true,steps:2},{bay:13,type:'stairwell',canopy:true,steps:2}],
    downpipes:[0,18],ac:[[3,2],[10,1],[14,3]]},
   back:{bays:18,window:{w:1.1,h:1.3,sill:.95,frame:'#f6f6f2',leaves:2}}
  }})
 const b=pick(city,400,1,{minArea:100,maxArea:260,prefer:944704840})
 if(b)list.push({
  id:b,name:'Zuta zgrada (demo)',status:'estimated',floors:3,groundHeight:3.0,floorHeight:2.8,plinth:.35,
  wall:{material:'plaster_painted',color:'#e3c453',base:'#8a7f4f'},
  roof:{type:'hip',pitch:14,material:'roof_tile_red',color:'#8a4a38',overhang:.45},
  sides:{street:{
   bays:4,pilasters:{every:1,color:'#5fa342',width:.4},
   window:{w:2.1,h:1.3,sill:.9,frame:'#f4f4f0',leaves:2,type:'ribbon'},
   ac:[[0,1],[1,1],[2,2],[3,2],[1,0],[2,0]],downpipes:[0,4]
  }}})
 const c=pick(city,400,-1,{minArea:300,maxArea:600,prefer:238959776})
 if(c)list.push({
  id:c,name:'Lokali (demo)',status:'estimated',floors:3,groundHeight:3.4,floorHeight:2.8,plinth:.2,
  wall:{material:'plaster_painted',color:'#e2d6bf',base:'#9a9387',band:{color:'#c9bda5',height:.28,at:'ground'}},
  roof:{type:'hip',pitch:20,material:'roof_tile_red',color:'#9a4a34',overhang:.5},
  sides:{street:{
   bays:4,window:{w:1.3,h:1.4,sill:.9,frame:'#f4f4f0',type:'casement',leaves:2,shutter:'roller'},
   ground:{type:'shops',height:3.4,units:[
    {width:4.4,name:'Apoteka',sign:'APOTEKA',signColor:'#ffffff',textColor:'#c8102e',signHeight:.9,glazing:'full',frame:'#d8d8d4',door:'left',awning:'#c8102e'},
    {width:5.2,name:'Auto skola',sign:'AUTO ŠKOLA M-ASTOR',signColor:'#1d3f8f',textColor:'#ffffff',signHeight:.8,glazing:'window',frame:'#2f3335',door:'centre'},
    {width:4.2,name:'Pekara',sign:'PEKARA',signColor:'#b9772f',textColor:'#fff6e0',signHeight:.8,glazing:'full',frame:'#3a2a1f',door:'right',awning:'#8a5a2b'}]},
   balconies:[{bays:[1],floors:[1,2],depth:1.1,type:'solid',color:'#d8ccb4'}],
   downpipes:[0,4]
  }}})
 const d=pick(city,1040,1,{minArea:90,maxArea:260,prefer:1004678031})
 if(d)list.push({
  id:d,name:'Porodicna kuca (demo)',status:'estimated',floors:2,groundHeight:2.8,floorHeight:2.7,plinth:.45,
  wall:{material:'plaster_painted',color:'#eee3c9',base:'#9a8f7e'},
  roof:{type:'gable',pitch:33,material:'roof_tile_red',color:'#a1472f',overhang:.55,chimneys:1,gutter:true,gable:{windows:1}},
  sides:{street:{
   bays:3,window:{w:1.2,h:1.4,sill:.95,frame:'#6b4527',leaves:2,type:'casement',shutter:'louvre'},
   entrance:{bay:2,type:'door',canopy:true,steps:3,color:'#6b4527'},
   balconies:[{bays:[0,1],floors:[1],depth:1.4,type:'wood',color:'#7a5230',flowers:true}],
   downpipes:[0,3]
  }}})
 if(new URLSearchParams(location.search).get('skeleton')==='1'){
  const f=pick(city,650,1,{minArea:150,maxArea:500})
  if(f)list.push({id:f,name:'Skelet (demo)',frame:true,floors:4,groundHeight:3.2,floorHeight:2.9})
 }
 const qs=new URLSearchParams(location.search)
 if(qs.get('extras')==='1'||qs.get('colourtest')==='1'){
  const S=city.street
  const rect=(m,off,w,d)=>{const p=S.point(m,off),q=S.point(m+w,off),r=S.point(m+w,off+d),t=S.point(m,off+d);return [[p.x,p.z],[q.x,q.z],[r.x,r.z],[t.x,t.z]]}
  if(qs.get('colourtest')==='1'){
   // literal colour test: pure #f0d060 and pure #ffffff walls beside a white kit object
   const m=qs.get('cat')?+qs.get('cat'):140
   for(const [i,c] of ['#f0d060','#ffffff'].entries())list.push({footprint:rect(m+i*8,16,6,5),name:'Colour test '+c,status:'estimated',floors:2,groundHeight:3,floorHeight:2.8,
    wall:{material:'plaster_white',color:c,base:c},roof:{type:'flat',parapet:.2,color:'#777'},sides:{street:{bays:2,blank:[0,1],entrance:[]}}})
   try{
    const T=city.T,p=S.point(m+16,18.5),g=city.ground?city.ground(p.x,p.z):0
    const box=new T.Mesh(new T.BoxGeometry(3,5.6,3),new T.MeshStandardMaterial({color:0xffffff,roughness:.9}))
    box.position.set(p.x,g+2.8,p.z);box.userData.street=true;box.name='builder colour test white kit object';city.scene.add(box)
   }catch(e){console.error('[builder] colourtest',e)}
  }
  if(qs.get('extras')==='1'){
   const m=qs.get('at')?+qs.get('at'):200
   list.push({footprint:rect(m,16,12,5),name:'Canopy (demo)',type:'canopy',height:2.7,postMaterial:'steel',roof:{pitch:8,color:'#8d9298'},status:'estimated'})
   list.push({footprint:rect(m+16,16,9,4.5),name:'Timber lean-to (demo)',type:'canopy',height:2.4,postMaterial:'wood',roof:{pitch:12,color:'#7b6f66'},status:'estimated'})
   list.push({footprint:rect(m+30,16,14,9),name:'Loggia block (demo)',status:'estimated',floors:4,wear:.8,wall:{material:'plaster_painted',color:'#c8b89a'},
    roof:{type:'gable',pitch:20,material:'roof_tile_red',color:'#8a4a34'},
    sides:{street:{bays:4,window:{w:1.2,h:1.4,sill:.9,frame:'#f4f4f0'},balconies:[{bays:[1,2],floors:[1,2,3],type:'loggia',depth:1.6}]}}})
   for(const [i,v] of ['container','newsstand','pagoda','betting','shutter'].entries())list.push({footprint:rect(m+i*4,12,3,2.6),name:'Kiosk '+v,type:'kiosk',variant:v,status:'estimated',sign:v==='newsstand'?'TISAK':v==='container'?'':'',wear:.6})
   // an L shaped house with a valley
   const a=S.point(m+50,16),b=S.point(m+62,16),c=S.point(m+62,21),d=S.point(m+55,21),e=S.point(m+55,28),f=S.point(m+50,28)
   list.push({footprint:[[a.x,a.z],[b.x,b.z],[c.x,c.z],[d.x,d.z],[e.x,e.z],[f.x,f.z]],name:'L house (demo)',status:'estimated',floors:2,wear:.4,
    wall:{material:'plaster_painted',color:'#e6d7b0'},roof:{type:'gable',pitch:32,material:'roof_tile_red',color:'#a1472f',chimneys:1}})
  }
 }
 return list
}
