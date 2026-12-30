// What a press of the button means in a fight. Every blow is an action of its own: the first press
// strikes at once, the next one follows out of it, and a guard, a step aside or a blow taken ends
// the row. Pure rules (test-body.mjs).
//   one press, again or held    left jab, right cross, left middle kick, from the start again
//   two quick ones              left middle kick, right cross, left hook, right middle kick
//   three                       left hook, right low kick
//   four                        right hook, left low kick
export const ROWS={1:['jab','cross','midkickL'],2:['midkickL','cross','hook','midkickR'],3:['hook','lowkickR'],4:['hookR','lowkickL']}
export const BATS=['batA','batB']
// Two presses belong together within QUICK, a slow row goes on within KEEP, HOLD is a button held.
export const QUICK=.25,KEEP=1,HOLD=.3
export function createCombo({rows=ROWS}={}){
 let row=1,i=0,left=0,count=0,since=9,idle=9,held=false,down=0,wants=0
 return {
  press(){
   held=true;down=0
   count=since<QUICK?Math.min(4,count+1):1;since=0
   if(count>1){row=count;i=0;left=rows[row].length;wants=0}
   else{if(row!==1&&left<=0||idle>KEEP){row=1;i=0}if(row!==1&&left>0){row=1;i=0;left=0}wants=1}
  },
  release(){held=false},
  // Ends the row: guard, step aside, hit.
  stop(){held=false;down=0;left=wants=0;row=1;i=0;count=0},
  // ready: the body can start another blow now. Gives its name or null.
  tick(dt,ready,only=null){
   since+=dt;idle+=dt;if(held)down+=dt
   if(!ready||!(wants>0||left>0||held&&down>HOLD))return null
   const list=only||rows[row],name=list[i%list.length];i++;idle=0;wants=0
   if(left>0&&--left===0){row=1;i=0}
   return name
  },
  get busy(){return wants>0||left>0||held&&down>HOLD},get row(){return row}}
}
