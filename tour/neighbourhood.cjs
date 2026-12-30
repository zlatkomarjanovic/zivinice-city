module.exports=function neighbourhood(file,replace){
 const read=f=>require('fs').readFileSync(f,'utf8')
 if(file==='konjuh.js'){
  const hall='for(const [oid,n,h] of halls){'
  replace(hall,read('konjuh-ground.js')+'\n '+hall)
  replace('state.api={places,height','scene.userData.worksPaved=(x,z)=>height(x,z)>0;state.api={places,height')
 }
 if(file==='crowd.js'){
  replace('neighbours?.update(onscreen','if(scene.userData.locals)onscreen.push(...scene.userData.locals);neighbours?.update(onscreen')
 }
 if(file!=='homes-dress.js')return
 replace('if(!row||row[1]!==0)continue','if(!row||row[1]!==0&&row[0]!==944706703)continue')
 replace('const inst=new Map()','const inst=new Map(),visitors=[]')
 replace('return {group,inst}','return {group,inst,visitors}')
 replace('const pools=new Map()',read('yard-life.js')+'\n residents(T,scene,live,ground)\n const pools=new Map()')
 // Keep the exported roofs and surveyed storey counts of the seven houses.
 replace('if(exclude.has(blocks[i][1])||detailed.has(i))continue',`const rowIndex=blocks[i][1]-944706658
    if(row[0]===944706703){
     byId.set(row[0],[row[0],0,row[2],row[3],'hip'])
    }else if(rowIndex>=0&&rowIndex<7){
     const levels=[3,2,1,1,2,2,3][rowIndex]
     byId.set(row[0],[row[0],0,levels*2.9,levels,'factory'])
    }else if(exclude.has(blocks[i][1])||detailed.has(i))continue`)
 replace('const base=ground(cx,cz),top=',`const towerArea=Math.hypot(cx+411.37,cz+452.67)<223,rowHouse=roofk==='factory'
      const base=ground(cx,cz),top=`)
 replace('const unfinished=nn>=2','const unfinished=!towerArea&&nn>=2')
 replace('const tintHex=style',`if(rowHouse||id===944706703)style='paint'
      const tintHex=id===944706703?'e6d8be':rowHouse?['d19d8a','efe8d8','dfcea5','e6d9be','ebb78d','ebe0c3','dfd1ae'][id-944706658]:style`)
 replace('const gain=style','const gain=towerArea?1.28:style')
 replace('let [w,hh]=wpick;', 'let [w,hh]=id===944706703?[1.5,1.4]:wpick;')
 replace('if(front_&&nn>=2&&rng()', 'if(front_&&(!rowHouse||id>944706659)&&nn>=2&&rng()')
 replace('if(!front_&&nn>=2&&k===stairEdge','if(!rowHouse&&!front_&&nn>=2&&k===stairEdge')
 replace('const E=roofInfo.E,ef=top-.02','if(!rowHouse){\n      const E=roofInfo.E,ef=top-.02')
 replace('try{yard()}','}\n      try{yard()}')
 replace('if(side.length){',read('yard-layout.js'))
 // Projecting stone sills and lintels. Batch with the existing concrete skin.
 replace('const room_=pick(rng,ROOM)',`if(towerArea){
             const lip=(u,y,r)=>at(u,y,0,r),a=o.u0-.081,b=o.u1+.081
             const tint=[.76,.723,.657]
             const bottom=o.y0-.08
             quad('conc',lip(a,bottom,.141),lip(b,bottom,.141),lip(b,o.y0,.141),lip(a,o.y0,.141),nm[0],0,nm[1],0,0,b-a,.08,tint)
             quad('conc',lip(a,o.y0,.141),lip(b,o.y0,.141),lip(b,o.y0+.01,-.015),lip(a,o.y0+.01,-.015),0,1,0,0,0,b-a,.15,tint)
             for(const u of [a,b]){
              const sign=u===a?-1:1
              quad('conc',lip(u,bottom,0),lip(u,bottom,.141),lip(u,o.y0,.141),lip(u,o.y0,0),t[0]*sign,0,t[1]*sign,0,0,.14,.08,tint)
             }
             if(!shutter)quad('conc',lip(a,o.y1,.024),lip(b,o.y1,.024),lip(b,o.y1+.097,.024),lip(a,o.y1+.097,.024),nm[0],0,nm[1],0,0,b-a,.097,tint)
            }
            const room_=pick(rng,ROOM)`)
}
