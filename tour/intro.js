// Three and makeSky are shared with the city via build.cjs.
const gl=new T.WebGLRenderer({alpha:true,antialias:true,canvas:document.querySelector('#intro')})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.1,200)
const data=new Uint8Array(256*256*4)
for(let i=0;i<data.length;i+=4){const n=160+Math.random()*95;data.set([n,n,n,255],i)}
const tex=new T.DataTexture(data,256,256)
tex.needsUpdate=true;tex.magFilter=T.LinearFilter
for(const [k,color,b64] of TOWER){
 const p=Float32Array.from(new Int16Array(Uint8Array.from(atob(b64),s=>s.charCodeAt(0)).buffer),a=>a*.001)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(p,3))
 let uv=[]
 for(let i=0;i<p.length;i+=3)uv.push((p[i]+p[i+2]+10)/20,(p[i+1]+22)/40)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({color:'#'+color,side:T.DoubleSide,roughness:.62,map:tex})
 scene.add(new T.Mesh(geo,mat))
}
const tank=kugla(T,scene,new T.Vector3(0,-20.003,0))
const sky=makeSky(),u=sky.material.uniforms
const skyline=atob(HORIZON),row=u.horizonDEM.value.image.data
for(let i=0;i<skyline.length;i+=2){
 row[i*2]=row[i*2+2]=skyline.charCodeAt(i)
 row[i*2+1]=row[i*2+3]=skyline.charCodeAt(i+1)
}
u.star.value.set(-.923,.052,-.382).normalize()
u.light.value.copy(u.star.value);u.gold.value=1;u.dusk.value=.147
scene.add(sky)
const light=new T.DirectionalLight(0xff9854,2.36)
light.position.copy(u.star.value)
scene.add(light,new T.HemisphereLight(0xddeaff,0xb29c91,1.98))
let w,h
function animate(){
 if(window.loadedCity){introTarget.dispose();gl.dispose();gl.forceContextLoss();return}
 if(w!==innerWidth||h!==innerHeight){
 w=innerWidth;h=innerHeight;gl.setPixelRatio(Math.min(1.5,devicePixelRatio));gl.setSize(w,h)
 camera.aspect=w/h;camera.fov=46+Math.max(0,1-w/h)*32;camera.updateProjectionMatrix()
 }
 let a=window.orbitAngle()
 camera.position.set((21+11*window.pullBack())*Math.sin(a),9.873+1.917*window.pullBack(),(21+11*window.pullBack())*Math.cos(a))
 camera.lookAt(0,11.79,0);sky.position.copy(camera.position);u.clock.value=window.sceneTime()*.001;tank.userData.motion(u.clock.value,camera,a);present();requestAnimationFrame(animate)
}
animate()
