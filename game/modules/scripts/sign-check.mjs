// Every traffic sign and signal post against the streets, without a browser (about 40 s):
//   node sign-check.mjs           counts and the places that break a rule
//   node sign-check.mjs --before  also what the modules had asked for, before sign-plan.js
import {pathToFileURL} from 'node:url'
import {full} from './geo-state.mjs'
import {planSigns,signGround,signRules} from './sign-plan.js'
export function signCheck(state){
 const {D}=state,ground=signGround(state.city?{D,scene:state.scene}:state,{roads:D.roads,crossing:state.crossing}),plan=planSigns(D,ground),rules=signRules(ground)
 const bad=(rows)=>rows.map(s=>[s,rules.audit(s)]).filter(([,l])=>l.length)
 // Signal posts have their own places beside the stop bar: only kerb, house and footway count.
 const lights=(state.trafficLights?.posts||[]).filter(p=>/signal/.test(p[2])).map(([x,z,kind])=>({kind,x,z})),wrong=[]
 for(const p of lights){const g=ground.gap(p.x,p.z),l=[];if(g<.28)l.push('at or in the carriageway '+g.toFixed(2));if(ground.housed(p.x,p.z))l.push('in a house');if(l.length)wrong.push([p,l])}
 return {wishes:D.signWish||[],before:bad((D.signWish||[]).map(w=>({...w}))),plan,after:bad(plan.list),lights,wrong}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const state=await full(),r=signCheck(state),tally=rows=>{const n={};for(const [,l] of rows)for(const k of l)n[k]=(n[k]||0)+1;return n},line=([s,l])=>`  ${s.kind} ${s.x.toFixed(1)},${s.z.toFixed(1)}: ${l.join(', ')}`
 console.log('wished',r.wishes.length,'of them wrong',r.before.length,tally(r.before))
 if(process.argv.includes('--before'))for(const q of r.before)console.log(line(q))
 const why={};for(const d of r.plan.dropped)why[d.kind+' '+d.why]=(why[d.kind+' '+d.why]||0)+1
 const kinds={};for(const s of r.plan.list)kinds[s.kind]=(kinds[s.kind]||0)+1
 console.log('standing',r.plan.list.length,kinds,'moved over 1 m',r.plan.list.filter(s=>s.moved>1).length,'dropped',why)
 console.log('wrong now',r.after.length,tally(r.after));for(const q of r.after)console.log(line(q))
 console.log('signal posts',r.lights.length,'wrong',r.wrong.length);for(const q of r.wrong)console.log(line(q))
 if(state.complaints.length)console.log('complaints',state.complaints.slice(0,6))
 process.exitCode=r.after.length||r.wrong.length?1:0
}
