// Long building work in short turns. A module writes its work as a generator and says `yield`
// where it may rest. city.turns is only there while the first view is shown (engine/first-view.js):
// then the result is a promise. Otherwise, in the cook and in the tests the work runs through at once.
//   export function bridges(city){return inTurns(city,bridgeSteps(city))}
export function inTurns(city,run){
 if(!city?.turns){for(;;){const r=run.next();if(r.done)return r.value}}
 return (async()=>{
  for(;;){
   const r=run.next()
   if(r.done)return r.value
   // A budget check is synchronous until the frame's time runs out.
   const pending=city.turns()
   if(pending?.then)await pending
  }
 })()
}
