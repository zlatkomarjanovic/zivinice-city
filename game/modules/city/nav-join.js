// Joins the walking mesh (nav.js) to the people of the street. Called once by app.js after the
// first picture and only when it is switched on. Everybody who leaves the walking lines goes through
// travel() of street-acts.js, which asks setFinder() as soon as the straight way does not work.
import {createNav} from './nav.js'
export function navJoin({life,events,at,every=400}){
 const crowd=life.crowd,acts=crowd.acts
 const nav=createNav({at,events,cars:()=>life.wrecks||[]})
 // The present way, as crowd.js hands it to street-acts.js: the net of footpaths round the player.
 const before=(x,z,u,v)=>{
  const net=crowd.locals?.net;if(!net)return null
  const a=net.nearest(x,z,true),b=net.nearest(u,v,true),way=a&&b&&net.route(a,b,900)
  return way?way.map(q=>[q.x,q.z]):null
 }
 acts.setFinder(nav.finder(before))
 const clock=setInterval(()=>{if(nav.state==='off'){clearInterval(clock);acts.setFinder(null)}else nav.tick()},every)
 return nav
}
