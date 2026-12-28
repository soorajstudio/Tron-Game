const T=THREE, scene=new T.Scene(), cam=new T.PerspectiveCamera(66,1,.08,500), renderer=new T.WebGLRenderer({antialias:true,alpha:true})
// Composite a soft neon halo from bright pixels in the linear scene.
const beauty=new T.WebGLRenderTarget(1,1,{samples:2})
const post=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
const pixel=new T.Vector2()
const composite=new T.ShaderMaterial({
 uniforms:{bloom:{value:1},sourceFrame:{value:beauty.texture},pixel:{value:pixel},rush:{value:0}},
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 st;
 uniform sampler2D sourceFrame;
 uniform vec2 pixel;
 uniform float rush; uniform float bloom;
 vec3 bright(vec2 p){
  vec3 v=texture2D(sourceFrame,p).rgb;
  return v*smoothstep(.36,.94,max(v.r,max(v.g,v.b)));
 }
 void main(){
  vec3 base=texture2D(sourceFrame,st).rgb;
  vec3 halo=vec3(0.);
  if(bloom>0.)for(int i=0;i<8;i++){
   float a=float(i)*.785398;
   vec2 stepUV=vec2(cos(a),sin(a))*pixel;
   halo+=bright(st+stepUV*2.)*.055+bright(st+stepUV*6.)*.026;
  }
  vec2 radial=st-.5;
  float amount=rush*smoothstep(.18,.64,length(radial));
  if(amount>.01){
   vec3 streak=vec3(0.);
   for(int j=1;j<=5;j++)streak+=texture2D(sourceFrame,st-radial*float(j)*.008).rgb;
   base=mix(base,streak*.2,amount*.63);
  }
  gl_FragColor=vec4(base+halo*bloom,1.);
  #include <colorspace_fragment>
 }`
})
post.add(new T.Mesh(new T.PlaneGeometry(2,2),composite))
document.body.append(renderer.domElement)
onresize=()=>{beauty.setSize(innerWidth,innerHeight);pixel.set(1/innerWidth,1/innerHeight);renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize()
scene.background=new T.Color(0x01070d)
scene.fog=new T.FogExp2(0x0c2a38,.011)
const cyan=0x44ffff,pink=0xff358f,gold=0xffbf28
function mesh(parent,geo,color,x,y,z){
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}))
 m.position.set(x,y,z);parent.add(m);return m
}
const cube=new T.BoxGeometry()
function box(parent,color,x,y,z,w,h,d){
 const m=mesh(parent,cube,color,x,y,z);m.scale.set(w,h,d);return m
}
// Half-resolution planar reflection. Project the lower floor into a mirrored camera.
const mirror=new T.PerspectiveCamera(),reflection=new T.WebGLRenderTarget(640,360)
const projection=new T.Matrix4()
const floor=new T.Mesh(new T.PlaneGeometry(160,160),new T.ShaderMaterial({
 uniforms:{strength:{value:.33},image:{value:reflection.texture},projector:{value:projection}},
 vertexShader:`uniform mat4 projector;
 varying vec4 reflected;
 varying vec2 world;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  reflected=projector*p;
  world=p.xz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
 fragmentShader:`uniform sampler2D image; uniform float strength;
 varying vec4 reflected;
 varying vec2 world;
 void main(){
  vec2 uv=reflected.xy/reflected.w*.5+.5;
  vec2 cell=abs(fract(world/8.+.5)-.5)/max(fwidth(world/8.),vec2(.0001));
  float line=1.-smoothstep(.1,1.,min(cell.x,cell.y));
  vec3 color=vec3(.001,.004,.008)+line*vec3(.018,.08,.106);
  if(strength>0.)color+=texture2D(image,uv).rgb*strength;
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`
}))
floor.rotation.x=-Math.PI/2
scene.add(floor)
function reflect(){
 if(floor.material.uniforms.strength.value===0)return
 mirror.copy(cam)
 mirror.position.y*=-1
 const forward=cam.getWorldDirection(new T.Vector3())
 forward.y*=-1
 mirror.up.set(0,1,0).applyQuaternion(cam.quaternion)
 mirror.up.y*=-1
 mirror.lookAt(mirror.position.clone().add(forward))
 mirror.updateMatrixWorld()
 projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 floor.visible=false
 renderer.setRenderTarget(reflection)
 renderer.render(scene,mirror)
 renderer.setRenderTarget(null)
 floor.visible=true
}
// Keep transparent decks separate for depth sorting. Static opaque boxes
// share one geometry and use per-instance color in their group's space.
function batchScenery(group){
 const parts=[]
 group.updateWorldMatrix(true,true)
 group.traverse(m=>{if(m.geometry===cube&&!m.material.transparent)parts.push(m)})
 if(!parts.length)return
 const inverse=group.matrixWorld.clone().invert()
 const batch=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),parts.length)
 parts.forEach((part,i)=>{
  batch.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld))
  batch.setColorAt(i,part.material.color)
  part.removeFromParent()
  part.material.dispose()
 })
 batch.computeBoundingSphere()
 group.add(batch)
}
for(let i=0;i<4;i++){
 const side=new T.Group();scene.add(side);side.rotation.y=i*Math.PI/2
 for(let y of [.1,1.4,2])box(side,pink,0,y,-80,160,.1,.15)
 for(let j=-80;j<=80;j+=8)box(side,pink,j,1,-80,.15,2,.15)
 for(let j=0;j<76;j++){
  const x=Math.random()*300-150,z=-90-Math.random()*60,h=5+Math.random()**2*62
  box(side,0x051220,x,h/2,z,6,h,7)
  box(side,j%5?0x236381:0x91ebff,x+2,h*.65,z+3.55,.25,h*.68,.1)
 }
 batchScenery(side)
}
// Distant transit lights orbit outside the playable boundary.
const skyline=new T.Group()
scene.add(skyline)
for(let i=0;i<28;i++){
 const a=i*2.4
 const light=box(skyline,i%4?0x75dfff:0xff9582,114*Math.sin(a),15+i%7*4,114*Math.cos(a),2+i%5,.16,.2)
 light.rotation.y=a
}
batchScenery(skyline)
const ring=mesh(scene,new T.TorusGeometry(3,.13,10,64),gold,0,3,0)
const bike=new T.Group();scene.add(bike);bike.rotation.order='YXZ'
const frame=new T.Group();bike.add(frame)
// Procedural studio environment: overhead strips and a cool horizon.
const lighting=new Uint16Array(512*256*4)
for(let y=0;y<256;y++)for(let x=0;x<512;x++){
 const u=x/512,v=y/256
 const horizon=Math.exp(-Math.abs(v-.51)*65)
 const strip=Math.pow(Math.max(0,Math.cos(8*Math.PI*u+.9)),26)
 const panel=strip*(v>.44&&v<.84?6:0)+Math.exp(-Math.abs(v-.79)*110)*5
 const j=(y*512+x)*4
 lighting[j]=T.DataUtils.toHalfFloat(.11+panel*.76+horizon*.15)
 lighting[j+1]=T.DataUtils.toHalfFloat(.17+panel+horizon*2)
 lighting[j+2]=T.DataUtils.toHalfFloat(.22+panel*1.15+horizon*3)
 lighting[j+3]=T.DataUtils.toHalfFloat(1)
}
const env=new T.DataTexture(lighting,512,256,T.RGBAFormat,T.HalfFloatType)
env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
scene.environment=env
scene.add(new T.HemisphereLight(0xc9f8ff,0x273656,.84))
const rimLight=new T.DirectionalLight(0xafdfff,1.8)
rimLight.position.set(-4,7,3);scene.add(rimLight)
const shell=new T.SphereGeometry(1,28,18)
const graphite=0x07101a,steel=0x193244
function alloy(parent,geometry,color,x=0,y=0,z=0,rough=.23){
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness:.79,roughness:rough}))
 m.position.set(x,y,z);parent.add(m);return m
}
function armor(parent,color,x,y,z,w,h,d){
 const part=alloy(parent,shell,color,x,y,z)
 part.scale.set(w,h,d);return part
}
function pipe(parent,points,width,color=cyan){
 const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
 const geo=new T.TubeGeometry(curve,16,width,8,false)
 return color===cyan?mesh(parent,geo,color,0,0,0):alloy(parent,geo,color)
}
// Revolved wheel profile with a hollow core and recessed inner bearing.
const profilePts=[[.36,-.22],[.4,-.263],[.55,-.265],[.622,-.218],[.644,-.14],[.648,0],[.644,.14],[.622,.218],[.55,.265],[.4,.263],[.36,.22],[.325,.11],[.325,-.11],[.36,-.22]]
const tireGeo=new T.LatheGeometry(profilePts.map(([r,h])=>new T.Vector2(r,h)),80)
const wheelBand=new T.TorusGeometry(.49,.052,12,80)
for(const z of [-1.23,1.23]){
 const wheel=alloy(frame,tireGeo,graphite,0,.65,z,.3)
 wheel.rotation.z=Math.PI/2;wheel.material.side=T.DoubleSide
 for(const side of [-1,1]){
  mesh(frame,wheelBand,cyan,side*.266,.65,z).rotation.y=Math.PI/2
  alloy(frame,new T.TorusGeometry(.377,.026,8,64),0x486272,side*.234,.65,z).rotation.y=Math.PI/2
  mesh(frame,new T.TorusGeometry(.331,.009,6,64),cyan,side*.098,.65,z).rotation.y=Math.PI/2
  alloy(frame,new T.TorusGeometry(.646,.008,6,72),0x293b49,side*.095,.65,z).rotation.y=Math.PI/2
 }
 // Partial fenders follow the tire and taper away from the contact patch.
 const fender=alloy(frame,new T.CylinderGeometry(.695,.695,.39,48,1,true,-1.22,2.44),steel,0,.65,z)
 fender.rotation.set(-Math.PI/2,0,Math.PI/2)
 fender.material.side=T.DoubleSide
}
// Continuous fairing with variable width and a recessed saddle.
const sections=[[-1.79,1.08,.025,.015],[-1.53,1.23,.27,.112],[-1.23,1.3,.32,.115],[-.82,1.15,.4,.23],[-.51,.91,.41,.38],[0,.72,.34,.32],[.44,.79,.32,.27],[.82,1.12,.35,.225],[1.24,1.3,.32,.1],[1.55,1.24,.26,.08],[1.8,1.11,.025,.01]]
const hull=[],faces=[]
for(let i=0;i<sections.length;i++){
 const [z,y,w,h]=sections[i]
 for(let j=0;j<32;j++){
  const a=j*Math.PI/16,k=i*32+j,l=i*32+(j+1)%32
  hull.push(w*Math.cos(a),y+h*Math.sin(a),z)
  if(i)faces.push(k-32,l-32,k,l-32,l,k)
 }
}
const bodywork=new T.BufferGeometry()
bodywork.setAttribute('position',new T.Float32BufferAttribute(hull,3));bodywork.setIndex(faces);bodywork.computeVertexNormals()
alloy(frame,bodywork,steel)
box(frame,pink,0,1.16,1.72,.32,.033,.045)
for(let j=-2;j<=2;j++)mesh(frame,shell,0xffffff,.052*j,1.046,-1.79).scale.set(.02,.018,.027)
const rider=new T.Group()
rider.name='pilot';rider.position.set(0,1.03,.35);frame.add(rider)
armor(rider,graphite,0,.08,0,.256,.18,.29)
armor(rider,graphite,0,.32,-.34,.276,.223,.547).rotation.x=.61
armor(rider,steel,0,.47,-.52,.312,.19,.32).rotation.x=.55
pipe(rider,[[0,.24,.09],[0,.48,-.18],[0,.65,-.45],[0,.655,-.58]],.015)
const head=new T.Group()
head.name='helmet';head.position.set(0,.763,-.79);rider.add(head)
armor(head,graphite,0,0,0,.215,.232,.26)
armor(head,0x031c2c,0,-.024,-.082,.213,.141,.219)
pipe(head,[[-.204,.045,0],[-.178,.036,-.17],[0,.018,-.303],[.178,.036,-.17],[.204,.045,0]],.012)
mesh(head,new T.TorusGeometry(.087,.012,8,32),cyan,0,-.008,.242)
for(const side of [-1,1]){
 const line=(p,pts,w,col)=>pipe(p,pts.map(([x,y,z])=>[side*x,y,z]),w,col)
 line(frame,[[.21,1.25,-1.58],[.33,1.3,-1.14],[.415,1,-.61],[.39,.46,-.4],[.37,.38,.33],[.36,.97,.71],[.31,1.29,1.19],[.21,1.22,1.56]],.019)
 line(frame,[[.265,.46,-.66],[.31,.28,-.32],[.31,.27,.36],[.265,.54,.68]],.062,steel)
 line(frame,[[.34,.45,-.56],[.365,.315,-.29],[.365,.315,.29],[.34,.44,.57]],.012)
 for(const z of [-1.23,1.23]){
  const arc=Array.from({length:13},(_,i)=>[.202,.65+.699*Math.cos(i*.2-1.2),z+.699*Math.sin(i*.2-1.2)])
  line(frame,arc,.012)
 }
 const legStart=frame.children.length
 line(frame,[[.19,1.12,.39],[.33,.94,.13],[.388,.84,-.14]],.142,graphite)
 armor(frame,steel,side*.39,.8,-.123,.13,.14,.155)
 line(frame,[[.397,.785,-.15],[.409,.67,.19],[.375,.62,.53]],.101,graphite)
 armor(frame,graphite,side*.384,.555,.52,.107,.104,.192)
 line(frame,[[.31,1.15,.4],[.443,1,.115],[.503,.869,-.104]],.012)
 for(const leg of frame.children.slice(legStart))leg.name="leg"
 armor(rider,steel,side*.293,.49,-.552,.145,.155,.17)
 line(rider,[[.315,.5,-.554],[.404,.34,-.43],[.449,.14,-.426]],.092,graphite)
 line(rider,[[.449,.14,-.426],[.438,.157,-.67],[.375,.217,-.93]],.086,steel)
 line(rider,[[.415,.55,-.55],[.495,.31,-.422],[.539,.15,-.437],[.517,.176,-.7],[.45,.21,-.92]],.012)
 armor(rider,graphite,side*.385,.214,-.987,.093,.087,.123)
 line(rider,[[.205,.184,.109],[.27,.409,-.21],[.283,.58,-.405]],.011)
}
box(frame,graphite,0,1.235,-.65,.875,.058,.062)
function pose(model,b){
 const pilot=model.getObjectByName('pilot')
 pilot.rotation.z=-b.turn*.15
 pilot.rotation.x=(b.boost?-.15:0)+Math.sin(b.time*4)*.015
 pilot.getObjectByName('helmet').rotation.y=-b.turn*.37
}
const glow=mesh(bike,new T.PlaneGeometry(3,5),cyan,0,.025,0)
glow.rotation.x=-Math.PI/2
const c=document.createElement('canvas');c.width=c.height=128
const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
g.addColorStop(0,'white');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
Object.assign(glow.material,{map:new T.CanvasTexture(c),transparent:true,opacity:.52,depthWrite:false})
const ribbon=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(1300*6),3)
ribbon.setAttribute('position',pos)
// A bright double edge keeps trails legible from shallow viewing angles.
const beamPixels=new Uint8Array(256*4)
for(let row=0;row<256;row++){
 const y=row/255,edge=Math.min(y,1-y)
 const strength=.35+.49*Math.exp(-edge*10)+.16*Math.pow(Math.cos(y*32),12)
 beamPixels.set([255,255,255,Math.round(255*(edge<.03?1:strength))],row*4)
}
const beamMap=new T.DataTexture(beamPixels,1,256)
beamMap.magFilter=T.LinearFilter;beamMap.needsUpdate=true
const coords=new T.Float32BufferAttribute(new Float32Array(pos.count*2),2)
for(let i=0;i<pos.count;i++)coords.setXY(i,.5,i%2)
ribbon.setAttribute('uv',coords)
const indices=[]
for(let i=0;i<2598;i+=2)indices.push(i,i+1,i+2,i+1,i+2,i+3)
ribbon.setIndex(indices)
const trail=mesh(scene,ribbon,cyan,0,0,0)
trail.frustumCulled=false;Object.assign(trail.material,{side:T.DoubleSide,transparent:true,opacity:1,map:beamMap,depthWrite:false})
const wake=mesh(scene,new T.PlaneGeometry(15,1.08),cyan,0,.67,9.31)
wake.rotation.y=-Math.PI/2
Object.assign(wake.material,{side:T.DoubleSide,transparent:true,map:beamMap,depthWrite:false,blending:T.AdditiveBlending})
const shock=mesh(scene,new T.RingGeometry(.94,1,80),cyan,0,0,0)
shock.rotation.x=-Math.PI/2
Object.assign(shock.material,{transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
const flare=new T.Sprite(new T.SpriteMaterial({map:glow.material.map,color:0xadffff,blending:T.AdditiveBlending,depthWrite:false}))
scene.add(flare)
const sparks=Array.from({length:65},(_,i)=>box(scene,i%2?pink:cyan,0,-3,0,.14,.14,.14))
const $=s=>document.querySelector(s),menu=$('main')
let landing=true
let r=new Ride(),state='ready',keys={},last=0,age=0

const platforms=layouts.map(layout=>{
 const group=new T.Group()
 scene.add(group)
 for(const {x,w,ramp} of layout){
  const deck=box(group,0x072334,x,topY-.12,0,w,.24,56)
  Object.assign(deck.material,{transparent:true,opacity:.82,depthWrite:false})
  for(let z=-28;z<=28;z+=4)box(group,0x235064,x,topY,z,w,.025,.045)
  for(let u=-w/2;u<=w/2;u+=4)box(group,0x235064,x+u,topY,0,.045,.025,56)
  for(const sign of [-1,1]){
   box(group,cyan,x+sign*w/2,topY,0,.16,.14,56)
   for(const side of [-1,1]){
    box(group,cyan,x+side*(w+ramp)/4,9,sign*28,(w-ramp)/2,.14,.16)
    box(group,0x97efff,x+side*w*.34,8.84,sign*14,1,.1,20)
   }
   // Smoothstep profile shared with the riding surface.
   for(let j=0;j<15;j++){
    const d=28+j*2,y=rampY(d),dy=rampY(d+2)-y
    const slope=new T.Group()
    group.add(slope);slope.position.set(x,y+dy/2,sign*(d+1))
    slope.rotation.x=-sign*Math.atan(dy/2)
    const length=Math.hypot(2,dy)+.03
    const road=box(slope,0x12415a,0,-.09,0,ramp,.18,length)
    Object.assign(road.material,{transparent:true,opacity:.82,depthWrite:false})
    for(const side of [-1,1]){
     box(slope,cyan,side*ramp/2,0,0,.18,.12,length)
     if(j%4===2)box(slope,0x83fffd,side*1.4,.04,0,3.3,.04,.32).rotation.y=-sign*side*.48
    }
   }
  }
 }
 batchScenery(group)
 return group
})
const rivals=[0xff4066,0x99ff32,0xcd72ff,0xff7633].map(color=>{
 const model=bike.clone();model.rotation.order='YXZ'
 model.traverse(m=>{
  if(m.material&&m.material.color.getHex()===cyan){
   m.material=m.material.clone();m.material.color.setHex(color)
  }
 })
 const wall=mesh(scene,ribbon.clone(),color,0,0,0)
 wall.frustumCulled=false
 Object.assign(wall.material,{transparent:true,opacity:1,map:beamMap,depthWrite:false,side:T.DoubleSide})
 scene.add(model)
 const accents=[]
 model.traverse(m=>{if(m.material?.color.getHex()===color)accents.push(m.material)})
 return {model,wall,color,accents}
})
function updateRivals(bots=match.bots){
 rivals.forEach(({model,wall},i)=>{
  const b=bots[i]
  model.visible=wall.visible=!!b&&!b.down
  if(!model.visible)return
  model.position.set(b.x,b.floor+b.height,b.z);model.rotation.y=-b.angle;model.rotation.x=pitch(b);model.children[0].rotation.z=-b.turn*.38
  pose(model,b)
  const attr=wall.geometry.attributes.position
  b.trail.forEach((p,j)=>{
   attr.setXYZ(j*2,p.x,p.floor+.04,p.z);attr.setXYZ(j*2+1,p.x,p.floor+1.2,p.z)
  })
  attr.needsUpdate=true
  wall.geometry.setDrawRange(0,Math.max(0,b.trail.length-1)*6)
 })
}
let cockpit=false,bank=0
function follow(dt){
 const front=cockpit&&state==='playing'
 const tilt=pitch(r)
 bank+=(r.turn-bank)*(1-Math.exp(-7*dt))
 const a=r.angle-bank*(front?.025:.11),dx=Math.sin(a),dz=-Math.cos(a)
 const back=front?-.65:6.3
 const y=r.floor+r.height
 const lift=front?1.62:3.1
 cam.position.set(r.x-dx*back,Math.max(1.1,y+lift-back*Math.tan(tilt)),r.z-dz*back)
 cam.lookAt(r.x+dx*8,y+(front?1:.65)+8*Math.tan(tilt),r.z+dz*8)
 cam.rotateZ(-bank*(front?.09:.035))
 cam.fov+=((front?78:65)+Math.max(0,r.speed-17)*.48-cam.fov)*(1-Math.exp(-6*dt))
 cam.updateProjectionMatrix()
 frame.visible=!front
 $('#cockpit').hidden=!front
 $('#meter').textContent=Math.round(r.speed*3.6)
 $('#charge').style.width=r.energy+'%'
 $('#instruments').hidden=state!=='playing'
}
const shield=mesh(bike,new T.SphereGeometry(1,16,10),cyan,0,.9,0)
shield.name='shield'
shield.scale.set(1.1,1.25,1.95)
Object.assign(shield.material,{wireframe:true,transparent:true,opacity:.22,depthWrite:false})
const bursts=rivals.map(({wall})=>{
 const pieces=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:wall.material.color}),32)
 pieces.frustumCulled=false;pieces.visible=false;scene.add(pieces)
 return {pieces,t:2}
})
const shard=new T.Object3D()
function shatter(dt){
 for(const event of match.debris.splice(0))Object.assign(bursts[event.id],event,{t:0})
 for(const burst of bursts){
  const {pieces,x,y,z}=burst,t=burst.t+=dt
  pieces.visible=t<1
  if(!pieces.visible)continue
  for(let i=0;i<32;i++){
   shard.position.set(x+Math.sin(i*7)*t*6,y+1+t*(i%11)-10*t*t,z+Math.cos(i*7)*t*6)
   shard.rotation.set(t*i,i,t*6);shard.scale.set(.3*(1-t),.16*(1-t),.55*(1-t))
   shard.updateMatrix();pieces.setMatrixAt(i,shard.matrix)
  }
  pieces.instanceMatrix.needsUpdate=true
 }
}
function drawLaser(points){
 let count=0
 for(let i=1;i<points.length;i++){
  if(points[i].segment!==points[i-1].segment)continue
  const j=2*i
  const values=ribbon.index.array
  values[count++]=j-2;values[count++]=j-1;values[count++]=j
  values[count++]=j;values[count++]=j-1;values[count++]=j+1
 }
 ribbon.index.needsUpdate=true
 ribbon.setDrawRange(0,count)
}
let match=new Match(r,0,0)
const events=[
 ['SURVIVAL','Survive 60 seconds. Dodge rivals and jump over trails.'],
 ['LAST RIDER STANDING','Trap every rival with your trail. No respawns or time limit.'],
 ['TEAM BATTLE','Ride with a blue ally against two orange rivals. Stay alive to win.<br>Friendly trails are safe. Your own trail is dangerous.'],
 ['TIME TRIAL','Clear eight checkpoints as fast as possible. The clock starts when you ride.'],
 ['FREE RIDE','Explore without rivals, crashes or a timer. Turn back automatically at the edge.'],
 ['SURVIVAL WAVES','Survive four 20-second waves. Each wave adds a faster rival.']
]
function preview(){
 const mode=$('#mode').selectedIndex||0
 $('#level').disabled=mode>=2
 if(state==='crashed'||state==='won')return
 if(mode>=2){
  $('small').textContent=events[mode][0]
  $('p').innerHTML=events[mode][1]
  return
 }
 const level=$('#level').selectedIndex||0
 $('#mode').disabled=false
 if(level&&$('#mode').selectedIndex===1){
  $('small').textContent='03 / LAST RIDER STANDING'
  $('p').innerHTML='Trap every rival with your trail. No respawns or time limit.<br>Shield costs 40 boost · Accelerate uphill to launch'
  return
 }
 $('small').textContent=level?'02 / SURVIVAL':'01 / PRACTICE'
 $('p').innerHTML=(level?'Survive 60 seconds. Dodge rivals and jump over trails.':'Unlimited solo run. Avoid walls and jump over your trail.')+'<br>+10 per second · +100 per gold ring'
}
$('#mode').onchange=$('#level').onchange=preview
preview()
// Snapshots share immutable trail points, never the mutable trail arrays.
const tape=[]
// Retain a single timeline per trail generation. A respawn starts a new
// array, so earlier replay frames still reference the eliminated bike.
const histories=new WeakMap()
function trailFrame(b){
 let h=histories.get(b.trail)
 if(!h){h={points:[],last:-1};histories.set(b.trail,h)}
 let first=b.trail.length
 while(first&&b.trail[first-1].t>h.last)first--
 for(let i=first;i<b.trail.length;i++)h.points.push(b.trail[i])
 if(b.trail.length)h.last=b.trail.at(-1).t
 if(h.points.length&&h.points[0].t<b.time-13)h.points=h.points.filter(p=>p.t>=b.time-12)
 return {history:h,head:b.trail[0]?.t,tail:b.trail.at(-1)?.t}
}
function trailAt(v){
 if(v.head===undefined)return []
 const points=v.history.points
 let end=points.length
 while(end&&points[end-1].t>v.tail)end--
 return points.slice(points.findIndex(p=>p.t>=v.head),end)
}
function capture(force=false){
 if(!force&&tape.length&&r.time-tape.at(-1).time<1/40)return
 tape.push({time:r.time,riders:match.all.map(b=>({
  x:b.x,z:b.z,floor:b.floor,height:b.height,angle:b.angle,turn:b.turn,
  boost:b.boost,drift:b.drift,shield:b.shield,down:b.down,time:b.time,...trailFrame(b)
 })),target:{...r.target}})
 while(tape.length>2&&tape[1].time<r.time-1.65)tape.shift()
}
const shots=['CHASE','TRACKSIDE','AERIAL']
function replay(seconds){
 const end=tape.at(-1).time,start=tape[0].time
 const length=end-start+.78
 const clock=seconds*.32
 const shot=Math.floor(clock/length)%shots.length
 const offset=clock%length
 const time=Math.min(end,start+offset)
 const i=tape.findLastIndex(v=>v.time<=time)
 const a=tape[i],b=tape[i+1]||a
 const mix=(time-a.time)/(b.time-a.time||1)
 const riders=a.riders.map((v,j)=>{
  const next=b.riders[j],out={...v,trail:trailAt(v)}
  if(v.down||next.down||next.time<v.time)return out
  for(const key of ['x','z','floor','height','angle','turn'])out[key]+=(next[key]-v[key])*mix
  return out
 })
 return {player:{...riders[0],target:a.target},bots:riders.slice(1),shot,impact:start+offset-end,progress:offset/length}
}
function replayCamera(v){
 const p=v.player,y=p.floor+p.height
 const [distance,lift,azimuth]=[
  [6,3.1,p.angle+.34],
  [7,1.9,r.angle-1.8+v.progress*.52],
  [4,12,r.angle+.9+v.progress]
 ][v.shot]
 cam.position.set(p.x-Math.sin(azimuth)*distance,y+lift,p.z+Math.cos(azimuth)*distance)
 if(y<5&&match.walls.length)cam.position.y=Math.min(cam.position.y,7.8)
 cam.lookAt(p.x,y+.9,p.z)
 cam.fov=55;cam.updateProjectionMatrix()
 frame.visible=true
 $('#cockpit').hidden=$('#instruments').hidden=true
 $('#replay').textContent='● REPLAY   /   '+shots[v.shot]+'   ·   0.32×'
 $('#progress').style.width=(100*v.progress)+'%'
}
let countdown=0
function play(reset=false){
 landing=false;$('#landing').hidden=true
 menu.classList?.remove('home')
 menu.className=''
 $('#replay').hidden=$('#progress').hidden=true

 if(reset||state!=='paused'){
  countdown=3;bank=0
  r=new Ride()
  match=new Match(r,$('#level').selectedIndex||0,$('#arena').selectedIndex||0,$('#mode').selectedIndex||0)
  rivals.forEach(({wall,color,accents},i)=>{
   const tint=match.team?(i===0?0x319aff:0xff7926):color
   for(const material of [wall.material,...accents,bursts[i].pieces.material])material.color.setHex(tint)
  })
  if(typeof restoreBike==='function')restoreBike(match.team)
  tape.length=0;capture(true)
  bursts.forEach(b=>b.t=2)
 }
 document.activeElement?.blur()
 state='playing';menu.hidden=true;keys={}
}
function stop(reason){
 state=['Survived','Last rider standing','Blue team wins','Course complete','Waves cleared'].includes(reason)?'won':reason?'crashed':'paused';age=0;menu.hidden=false
 if(state==='crashed'){
  menu.className='crash'

  $('#replay').hidden=$('#progress').hidden=false
 }
 if(reason&&typeof recordResult==='function'){
  recordResult()
  cue(state==='won'?4:3)
 }
 $('#options').hidden=!reason
 $('h1').textContent=state==='won'?(match.trial?'FINISHED':match.duel?'VICTORY':'SURVIVED'):reason?'CRASHED':'PAUSED'
 $('p').textContent=reason?reason+' · '+(match.trial?r.time.toFixed(2)+' seconds':match.points+' points · '+r.score+(r.score===1?' ring':' rings')):'Your ride is on hold'
 $('#ride').textContent=reason?'RETRY ↵':'RESUME ↵'
}
$('#ride').onclick=()=>play()
const controls=$('#controls')
$('#help').onclick=()=>{
 keys={}
 controls.showModal()
}
controls.onclick=e=>{
 if(e.target===controls)controls.close()
}
controls.onclose=()=>$('#help').blur()
onkeydown=e=>{
 if(controls.open)return
 if(state==='ready'&&e.code==='Escape'&&!landing){showHome();return}
 if(state==='ready'&&landing&&e.code==='Enter'&&e.target?.tagName!=='BUTTON'){showSetup();return}
 if(e.target?.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return
 if(e.target?.tagName==='SELECT'&&e.code!=='Enter')return
 if(e.code==='Enter')e.preventDefault?.()
 if(e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyM'&&state!=='ready'){
  tape.length=0;countdown=0
  state='ready';keys={};menu.className='home';menu.hidden=true;landing=true;$('#landing').hidden=false
  $('#options').hidden=false
  $('#replay').hidden=$('#progress').hidden=$('#cockpit').hidden=$('#instruments').hidden=true
  $('h1').innerHTML='TRON <em>333</em>';$('#ride').textContent='RIDE ↵'
  r=new Ride();match=new Match(r,0,0);frame.visible=true
  if(typeof restoreBike==='function')restoreBike(false)
  bursts.forEach(b=>b.t=2);preview()
  return
 }
 if(state==='playing'&&countdown>0&&e.code==='Enter'){countdown=0;return}
 if(e.code==='KeyL'&&state==='playing'){r.laser=!r.laser;r.segment++}
 else if(e.code==='KeyC')cockpit=!cockpit
 else if(e.code==='KeyR')play(true)
 else if(e.code==='Enter'&&state!=='playing')play()
 else if(e.code==='Escape'){if(state==='playing')stop();else if(state==='paused')play()}
 else keys[e.code]=true
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{if(state==='playing')stop()}
function draw(now){
 if(typeof syncPad==='function')syncPad()
 if(state==='ready'&&typeof studio!=='undefined'&&studio.open){
  last=now;drawStudio();requestAnimationFrame(draw);return
 }
 if(state==='ready'&&landing&&$('#standby').open){last=now;requestAnimationFrame(draw);return}
 skyline.rotation.y=now*.00011
 const elapsed=Math.min(.08,(now-last)/1000)
 let dt=Math.min(.08,(now-last)/1000);last=now;age+=dt
 if(state==='versus'){versus(elapsed);requestAnimationFrame(draw);return}
 if(state==='playing'&&!controls.open&&countdown>0){
  const used=Math.min(dt,countdown)
  const digit=Math.ceil(countdown)
  countdown-=used;dt-=used
  if(Math.ceil(countdown)!==digit&&typeof cue==='function')cue(0)
 }
 const before=r.score,wasBoost=r.boost
 while(dt>0&&state==='playing'&&!controls.open){
  const step=Math.min(dt,1/120),hit=match.step(step,keys);dt-=step
  capture(!!hit)
  if(hit)stop(hit)
 }
 if(typeof cue==='function'&&state==='playing'){
  if(r.score>before){cue(1);unlock(0);if(r.score>=5)unlock(1)}
  if(r.boost&&!wasBoost)cue(2)
 }
 const clip=state==='crashed'?replay(age):null
 renderRide(clip?.player||r,clip,elapsed)
 requestAnimationFrame(draw)
}
function renderRide(r,clip,elapsed){
 const age=clip?.impact??-1
 platforms.forEach((group,i)=>group.visible=match.walls===layouts[i])
 updateRivals(clip?.bots)
 if(clip)bursts.forEach(b=>b.pieces.visible=false)
 else shatter(elapsed)
 shield.visible=r.shield>0
 $('#effects').hidden=state!=='playing'||!r.boost
 $('#abilities').hidden=state!=='playing'
 if(!clip)$('#abilities').textContent='LASER '+(r.laser?'ON':'OFF')+'  ·  SHIELD '+(r.shield?r.shield.toFixed(1)+'s':r.energy>=40?'READY':'CHARGING')+(r.drift?'  ·  DRIFT':'')
 const {x,z,height,angle,target}=r,s=Math.sin(angle),f=Math.cos(angle)
 bike.visible=age<0;bike.position.set(x,r.floor+height,z);bike.rotation.y=-angle;frame.rotation.z=-r.turn*(r.drift?.62:.38);bike.rotation.x=pitch(r)
 pose(bike,r)
 const starting=state==='playing'&&(countdown>0||r.time<.45)
 $('#start').hidden=!starting
 if(starting){
  $('#start').textContent=countdown>0?Math.ceil(countdown):'GO'
  $('#start').style.transform='translate(-50%,-50%) scale('+(1+.16*(countdown%1))+')'
 }
 wake.visible=state==='ready'&&landing
 wake.material.color.copy(trail.material.color)
 ring.visible=state!=='ready'&&!match.free
 ring.position.set(target.x,3+(target.floor||0),target.z);ring.lookAt(x,ring.position.y,z)
 r.trail.forEach((p,i)=>{pos.setXYZ(i*2,p.x,p.floor+.04,p.z);pos.setXYZ(i*2+1,p.x,p.floor+1.2,p.z)})
 pos.needsUpdate=true;drawLaser(r.trail)
 shock.visible=flare.visible=age>=0&&age<.65
 if(shock.visible){
  shock.position.set(x,r.floor+.09,z);shock.scale.setScalar(.4+age*11)
  shock.material.opacity=1-age/.65
  flare.position.set(x,r.floor+height+1,z);flare.scale.setScalar(7+age*5)
  flare.material.opacity=Math.exp(-age*8)
 }
 sparks.forEach((p,i)=>{
  p.visible=!bike.visible&&age<1
  if(p.visible){p.rotation.set(i*age,age*9,i);p.scale.set(.35*(1-age),.16*(1-age),.52*(1-age))}
  if(p.visible)p.position.set(x+Math.sin(i*4)*age*6,r.floor+height+1+age*(i%13)-10*age*age,z+Math.cos(i*4)*age*6)
 })
 if(state==='ready'&&landing){
  const narrow=cam.aspect<=1.12
  const distance=narrow?Math.max(7.3,5.3/cam.aspect):Math.max(4.5,8.5/cam.aspect)
  cam.fov=44
  cam.updateProjectionMatrix()
  cam.position.set(distance*.83,1+distance*.145,-distance*.558)
  cam.lookAt(0,.91,0)
  if(narrow)cam.rotateX(-.075)
  else {cam.rotateY(-Math.atan(.164*cam.aspect));cam.rotateX(.065)}
 }
 else if(state==='ready'){cam.fov=46;cam.updateProjectionMatrix();cam.position.set(4.35,1.68,-3.48);cam.lookAt(0,1.1,0)
 if(innerWidth>900)cam.rotateY(.28)}
 else if(state==='playing'&&countdown>0){
  const sweep=countdown/3
  cam.fov=65;cam.updateProjectionMatrix()
  frame.visible=true
  cam.position.set(x+5*Math.sin(sweep*2),r.floor+2.9,z+6*Math.cos(sweep*2))
  cam.lookAt(x,r.floor+1.1,z)
 }
 else if(clip)replayCamera(clip)
 else follow(elapsed)
 $('#deck').textContent=state==='playing'&&!match.free&&match.walls.length?(r.floor===9?'UPPER':r.floor?'RAMP':'LOWER')+'  /  RING '+(target.floor?'↑ UPPER':'↓ LOWER'):''
 $('#arrow').hidden=match.free||state!=='playing'
 $('#arrow').style.transform='rotate('+(Math.atan2(target.x-x,z-target.z)-angle)+'rad)'
 $('#score').textContent=state==='ready'?(landing?'':'SINGLE PLAYER'):match.status+(match.trial||match.free||match.team?'':' · '+match.points+' PTS · '+match.player.score+(match.player.score===1?' RING':' RINGS'))

 reflect()
 composite.uniforms.rush.value=state==='playing'&&r.boost?1:0
 renderer.setRenderTarget(beauty)
 renderer.render(scene,cam)
 renderer.setRenderTarget(null)
 renderer.render(post,screenCam)
}
requestAnimationFrame(draw)


function showHome(){
 landing=true;menu.hidden=true;$('#landing').hidden=false
}
function showSetup(){
 landing=false;$('#landing').hidden=true;menu.hidden=false
 preview()
}
$('#launch').onclick=showSetup
$('#homeBack').onclick=showHome
$('#network').onclick=()=>$('#multi').click()
$('#workshop').onclick=()=>$('#customize').click()
$('#titleHelp').onclick=()=>$('#help').click()
$('#preferences').onclick=()=>openPanel('settings')
$('#ranking').onclick=()=>openPanel('records')
$('#quit').onclick=()=>{
 soundtrack.pause()
 for(const sound of cues)sound.pause()
 if(document.fullscreenElement)document.exitFullscreen()
 $('#standby').showModal()
}
$('#full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{$('#full').textContent='Use F11'}
}
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen'
