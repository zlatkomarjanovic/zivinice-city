// How many of the people of the street are out, by the hour, the weather and what they do there.
const table=(rows,h)=>{let k=1;while(k<rows.length-1&&rows[k][0]<h)k++;const [a,b]=rows[k-1],[c,d]=rows[k];return b+(d-b)*Math.max(0,Math.min(1,(h-a)/(c-a)))}
const STREET=[[0,.16],[1.5,.06],[4.5,.05],[6,.3],[7,.8],[8,1],[14,.95],[16,1],[19,1],[21,.8],[22.5,.45],[24,.16]]
const CAFE=[[0,.22],[1,0],[6.5,0],[8,.45],[10,.9],[13,.75],[16,.9],[18,1],[22,.95],[24,.22]]
const BENCH=[[0,.05],[1,0],[6.5,0],[8.5,.5],[11,1],[19,1],[21.5,.6],[24,.05]]
export function streetShare(h,when='mild',kind=''){
 const v=table(kind==='cafe'?CAFE:kind==='bench'?BENCH:STREET,((h%24)+24)%24)
 return v*(when==='rain'?.55:when==='winter'?.75:when==='cool'?.88:1)
}
// Nobody comes or goes before the eyes of the player: the change waits until he looks elsewhere.
export function present(a,wanted,seen){
 if(a.present===undefined||a.present!==wanted&&!seen)a.present=wanted
 return a.present
}
