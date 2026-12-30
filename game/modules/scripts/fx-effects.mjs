// The effects of the game for Effekseer, written in text (see fx-efk.mjs for the fields).
// All are our own. Where an effect has a direction it is +z, the adapter turns it.
// Fire and smoke are separate files, because at night the smoke gets dark and the fire does not.
const SMOKE='smoke.png',FIRE='fire.png',BLAST='blast.png',DOT='dot.png',STREAK='streak.png',SHARD='shard.png'
const any=[-3.14,3.14],G=[0,-9.81,0]
const spread=v=>[[-v,v],[-v,v],[-v,v]]
export const EFFECTS={
 // ---- one puff that the adapter moves (kinds of crash-fx.js), one metre wide, two seconds long
 puff:{textures:[SMOKE],nodes:[{count:1,life:2,follow:true,tex:0,cells:4,once:true,size:[1,3.2],angle:any,turn:[-.5,.5],face:'turning',fadeIn:.12,fadeOut:1.5}]},
 puffire:{textures:[FIRE],nodes:[{count:1,life:1,follow:true,tex:0,cells:4,once:true,size:[1,2.1],angle:[-.5,.5],turn:[-.4,.4],face:'turning',blend:'add',glow:3.6,fadeIn:.05,fadeOut:.45}]},
 puffflash:{textures:[DOT],nodes:[{count:1,life:1,follow:true,tex:0,size:[1.4,2.8],blend:'add',glow:10,colour:[255,150,62,255],fadeOut:.8}]},
 // ---- sparks of metal on metal or stone
 sparks:{textures:[STREAK,DOT],nodes:[
  {count:22,life:[.3,.85],every:.002,tex:0,size:[[.7,1.1],.3],quad:[.022,.34],face:'along',speed:[[-3.4,3.4],[.6,5.2],[.5,7.5]],pull:G,drag:.5,blend:'add',glow:11,colour:[[255,190,96,255],[255,132,44,255]],fadeOut:.22},
  {count:9,life:[.5,1.1],tex:1,size:[.035,.015],speed:[[-2,2],[1,4],[.2,4]],pull:G,drag:.6,blend:'add',glow:9,colour:[255,140,50,255],fadeOut:.4},
  {count:1,life:.09,tex:1,size:[.5,1],blend:'add',glow:6,colour:[255,190,120,255],fadeOut:.07}]},
 // ---- burning remains: runs until it is stopped, one metre of fire at scale 1
 fire:{textures:[FIRE,DOT],nodes:[
  {life:[.55,.95],every:[.035,.055],tex:0,cells:4,once:true,ring:[0,.42],size:[[.8,1.15],[.35,.6]],ease:'linear',speed:[[-.15,.15],[1,2],[-.15,.15]],swirl:{power:.06,scale:1.6},angle:[-.25,.25],turn:[-.3,.3],face:'turning',blend:'add',glow:3.4,fadeIn:.09,fadeOut:.3},
  {life:[.35,.6],every:[.06,.09],tex:0,cells:4,once:true,ring:[0,.3],size:[[.45,.7],.3],ease:'linear',speed:[[-.1,.1],[.5,1],[-.1,.1]],blend:'add',glow:5,fadeIn:.05,fadeOut:.2},
  {life:[1,2.2],every:[.16,.34],tex:1,ring:[0,.35],size:[.03,.012],speed:[[-.4,.4],[1.6,3.2],[-.4,.4]],swirl:{power:.16,scale:1.2,seed:4},blend:'add',glow:9,colour:[255,120,36,255],fadeOut:.5},
  {life:[.2,.4],every:.1,tex:1,at:[0,.4,0],size:[[1.8,2.4],2],blend:'add',glow:.35,colour:[255,120,40,255],fadeIn:.08,fadeOut:.1}]},
 column:{textures:[SMOKE],nodes:[
  {life:[5,7.5],every:[.13,.19],tex:0,cells:4,once:true,ring:[0,.3],at:[0,.9,0],size:[[.8,1.1],[3.8,5.6]],speed:[[.05,.35],[1.5,2.3],[-.12,.12]],pull:[.05,0,.015],swirl:{power:.05,scale:4,seed:2},angle:any,turn:[-.22,.22],face:'turning',near:.2,colour:[[255,255,255,215],[205,205,205,165]],fadeIn:.35,fadeOut:4.2}]},
 // ---- a petrol station goes up: light, ball, sparks and burning drops. Scale 1 is the real size.
 boom:{textures:[BLAST,DOT,STREAK,FIRE],nodes:[
  {count:1,life:.14,tex:1,at:[0,1.6,0],size:[16,24],blend:'add',glow:14,colour:[255,205,150,255],fadeOut:.11},
  {count:16,life:[.8,1.35],tex:0,cells:4,once:true,sphere:[.4,1.6],at:[0,1.4,0],size:[[2,3],[6,8.5]],ease:'cubic',speed:[[-6,6],[.5,6],[-6,6]],drag:3,angle:any,turn:[-.7,.7],face:'turning',glow:6.5,fadeIn:.03,fadeOut:.5},
  {count:12,life:[1.5,2.3],every:.02,wait:.07,tex:0,cells:4,once:true,sphere:[.3,1.4],at:[0,2.6,0],size:[[2.2,3.2],[6.5,9]],ease:'cubic',speed:[[-2,2],[7,11],[-2,2]],drag:1.3,swirl:{power:.12,scale:5,seed:7},angle:any,turn:[-.5,.5],face:'turning',glow:6,fadeIn:.06,fadeOut:.9},
  {count:9,life:[.7,1.3],wait:.1,every:.03,tex:3,cells:4,once:true,ring:[1,4.5],size:[[1.6,2.6],2.4],speed:[[-1,1],[1.4,3],[-1,1]],blend:'add',glow:3.8,fadeIn:.08,fadeOut:.5},
  {count:46,life:[.9,2.2],tex:2,at:[0,1.6,0],size:[[1,1.8],.4],quad:[.05,.7],face:'along',speed:[[-15,15],[3,19],[-15,15]],pull:G,drag:.55,blend:'add',glow:12,colour:[[255,180,90,255],[255,120,40,255]],fadeOut:.7},
  {count:34,life:[2,4],wait:.2,every:.02,tex:1,at:[0,3,0],size:[[.05,.09],.02],speed:[[-3,3],[4,9],[-3,3]],drag:.8,swirl:{power:.25,scale:2,seed:9},blend:'add',glow:9,colour:[255,116,34,255],fadeOut:1}]},
 boomsmoke:{textures:[SMOKE],nodes:[
  {count:24,life:[5.5,9],wait:.5,every:[.03,.06],tex:0,cells:4,once:true,sphere:[.5,2],at:[0,4.5,0],size:[[2.6,3.8],[9,13]],speed:[[-1.4,1.6],[4.5,8],[-1.4,1.4]],drag:.75,swirl:{power:.1,scale:7,seed:3},angle:any,turn:[-.2,.2],face:'turning',near:.6,colour:[[255,255,255,235],[190,190,190,180]],fadeIn:.4,fadeOut:5}]},
 // The ring of dust that the blast drives over the ground.
 ring:{textures:[SMOKE],nodes:[
  {count:30,life:[1.9,3.4],tex:0,cells:4,once:true,at:[0,.4,0],ring:[1.5,3],size:[[1.4,2.2],[4.5,6.5]],speed:[[-10,10],[.2,1.1],[-10,10]],drag:2.4,angle:any,turn:[-.3,.3],face:'turning',near:.3,colour:[[255,255,255,150],[225,225,225,95]],fadeIn:.08,fadeOut:1.6}]},
 // ---- a wall gives way: thrown out of the hole, then it hangs and sinks. Scale 1: a hole of 2 m
 wall:{textures:[SMOKE,SHARD],nodes:[
  {count:11,life:[1.6,3.1],every:.012,tex:0,cells:4,once:true,at:[[-.8,.8],[-.3,1.2],0],size:[[.5,.9],[2.1,3.4]],speed:[[-1.5,1.5],[-.2,1.6],[.6,4.6]],pull:[0,-.35,0],drag:1.9,swirl:{power:.06,scale:2.2,seed:5},angle:any,turn:[-.5,.5],face:'turning',near:.2,colour:[[255,255,255,190],[226,214,198,120]],fadeIn:.07,fadeOut:1.7},
  {count:5,life:[3.4,5.2],wait:.25,every:.09,tex:0,cells:4,once:true,at:[[-1,1],[-.2,.8],[0,.8]],size:[[1,1.5],[3.4,4.6]],speed:[[-.5,.5],[.1,.6],[.1,.9]],drag:.8,angle:any,turn:[-.15,.15],face:'turning',near:.3,colour:[250,244,234,90],fadeIn:.5,fadeOut:2.8},
  {count:20,life:[.6,1.3],tex:1,at:[[-.7,.7],[-.2,1.1],0],size:[[.025,.07],.03],angle:any,turn:[-9,9],face:'turning',speed:[[-2.6,2.6],[-.5,3.4],[.8,6]],pull:G,colour:[[168,156,142,255],[108,98,90,255]],fadeOut:.2}]},
 // ---- glass: pieces that turn and flash
 glass:{textures:[SHARD,DOT],nodes:[
  {count:30,life:[.7,1.3],tex:0,at:[[-.6,.6],[-.4,.7],[-.05,.05]],size:[[.025,.085],[.025,.05]],angle:[any,any,any],turn:[[-12,12],[-12,12],[-12,12]],face:'free',speed:[[-1.6,1.6],[-.4,2.4],[.3,3.8]],pull:G,colour:[[232,246,240,200],[190,214,208,120]],fadeOut:.25},
  {count:13,life:[.05,.14],every:[.015,.06],tex:1,at:[[-.7,.7],[-.9,.7],[0,1.3]],size:[[.04,.1],.02],blend:'add',glow:3,colour:[230,245,255,255],fadeOut:.05},
  {count:3,life:[.5,.9],tex:1,size:[.4,1.3],speed:[[-.4,.4],[0,.5],[.2,1.2]],drag:1.5,colour:[235,242,240,34],fadeOut:.5}]},
 // ---- one breath of tyre smoke, called again and again while the wheel slides
 tyre:{textures:[SMOKE],nodes:[
  {count:2,life:[1,1.9],every:.03,tex:0,cells:4,once:true,at:[[-.12,.12],.12,[-.12,.12]],size:[[.3,.45],[1.5,2.5]],speed:[[-.5,.5],[.25,.8],[-.5,.5]],drag:1.2,swirl:{power:.04,scale:1.5,seed:6},angle:any,turn:[-.8,.8],face:'turning',near:.15,colour:[[255,255,255,120],[240,240,240,70]],fadeIn:.12,fadeOut:1.1}]},
 // ---- the jet of the fire engine: lands 14 m away and one metre lower after 1.05 s
 spray:{textures:[STREAK,SMOKE],nodes:[
  {life:[1,1.1],every:.0167,tex:0,at:[[-.03,.03],[-.03,.03],[0,.3]],size:[[.8,1],[2,2.8]],ease:'linear',quad:[.07,.62],face:'along',speed:[[-.35,.35],[3.95,4.45],[13.4,14.6]],pull:G,colour:[[240,248,255,150],[214,230,240,90]],fadeIn:.03,fadeOut:.25},
  {life:[1.05,1.3],every:.05,tex:1,cells:4,once:true,size:[[.12,.2],[1.1,1.7]],ease:'linear',speed:[[-.5,.5],[3.8,4.5],[12.6,14]],pull:G,angle:any,turn:[-1,1],face:'turning',colour:[255,255,255,58],fadeIn:.1,fadeOut:.6}]}
}
