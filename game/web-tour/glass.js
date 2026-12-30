// Read layout on resize, or while the footer is sliding. The renderer
// receives rectangles in CSS coordinates so dynamic resolution stays aligned.
const glassNodes=['#walk','#switch','#guide','#about','footer [data-stop]'].map(q=>q?$(q):null)
const glassRects=new Float32Array(glassNodes.length*4)
function measureGlass(){
 glassNodes.forEach((node,i)=>{
  if(!node)return
  const r=node.getBoundingClientRect()
  glassRects.set([r.x+r.width*.5,r.y+r.height*.5,r.width*.5,r.height*.5],4*i)
 })
}
document.fonts.ready.then(measureGlass)
const glassSize=new ResizeObserver(measureGlass)
for(const node of glassNodes)if(node)glassSize.observe(node)
window.addEventListener('resize',measureGlass)
window.tourGlass=glassRects
measureGlass()
window.syncWave=()=>!ready||exploring||reduced?1:Math.min(1,(window.sceneTime()-ready)/2650)
