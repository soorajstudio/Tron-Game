const T=THREE, scene=new T.Scene(), cam=new T.PerspectiveCamera(66,1,.08,500), renderer=new T.WebGLRenderer({antialias:true})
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
scene.background=new T.Color(0x04121f)
scene.fog=new T.FogExp2(0x174360,.009)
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
  vec3 color=vec3(.002,.009,.016)+line*vec3(.012,.068,.093);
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
scene.add(new T.HemisphereLight(0xc9f8ff,0x273656,1.7))
const rimLight=new T.DirectionalLight(0xafdfff,2.2)
rimLight.position.set(-4,7,3);scene.add(rimLight)
const shell=new T.SphereGeometry(1,20,14)
function armor(parent,color,x,y,z,w,h,d){
 const part=new T.Mesh(shell,new T.MeshPhongMaterial({color,specular:0x92cddb,shininess:54}))
 part.position.set(x,y,z);part.scale.set(w,h,d);parent.add(part)
 return part
}
for(let z of [-1,1]){
 mesh(frame,new T.CylinderGeometry(.58,.58,.48,32),0x040412,0,.59,z).rotation.z=Math.PI/2
 for(let x of [-.245,.245])mesh(frame,new T.TorusGeometry(.43,.055,8,32),cyan,x,.59,z).rotation.y=Math.PI/2
}
const graphite=0x0b1828,steel=0x23405b
armor(frame,graphite,0,.82,0,.44,.32,1.25)
armor(frame,steel,0,1.03,-.68,.45,.32,.86).rotation.x=.18
armor(frame,steel,0,1.04,.94,.36,.16,.6)
box(frame,pink,0,1.06,1.48,.46,.056,.09)
const rider=new T.Group()
rider.name='pilot';rider.position.set(0,1.08,.36);frame.add(rider)
armor(rider,graphite,0,.08,0,.265,.2,.27)
armor(rider,steel,0,.4,-.3,.29,.26,.53).rotation.x=.75
armor(rider,graphite,0,.64,-.53,.36,.19,.23)
box(rider,cyan,0,.59,-.15,.052,.055,.54).rotation.x=.75
const head=new T.Group()
head.name='helmet';head.position.set(0,.9,-.64);rider.add(head)
armor(head,graphite,0,0,0,.232,.252,.268)
mesh(head,shell,cyan,0,.025,-.075).scale.set(.24,.072,.233)
box(head,cyan,0,0,.26,.12,.035,.025)
for(const side of [-1,1]){
 armor(frame,steel,side*.365,.72,0,.14,.205,1.32).rotation.x=.11
 box(frame,cyan,side*.49,.72,0,.03,.047,2.24).rotation.x=.11
 for(const z of [-1,1]){
  mesh(frame,new T.TorusGeometry(.32,.021,8,32),cyan,side*.252,.59,z).rotation.y=Math.PI/2
  armor(frame,graphite,side*.255,.59,z,.04,.25,.25)
 }
 // Bent legs, boot, shoulder, forearm and glove
 armor(frame,graphite,side*.29,1.01,.08,.126,.14,.4).rotation.x=-.4
 armor(frame,steel,side*.35,.77,.12,.105,.11,.39).rotation.x=.63
 armor(frame,graphite,side*.36,.53,.34,.12,.09,.22)
 armor(rider,graphite,side*.335,.48,-.48,.113,.264,.12).rotation.x=-.36
 armor(rider,steel,side*.355,.27,-.7,.1,.105,.33).rotation.x=-.22
 armor(rider,graphite,side*.355,.21,-.98,.105,.1,.12)
 mesh(rider,shell,cyan,side*.36,.6,-.53).scale.set(.044,.058,.11)
}
box(frame,graphite,0,1.27,-.63,.86,.06,.06)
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
const indices=[]
for(let i=0;i<2598;i+=2)indices.push(i,i+1,i+2,i+1,i+2,i+3)
ribbon.setIndex(indices)
const trail=mesh(scene,ribbon,cyan,0,0,0)
trail.frustumCulled=false;Object.assign(trail.material,{side:T.DoubleSide,transparent:true,opacity:.72})
const shock=mesh(scene,new T.RingGeometry(.94,1,80),cyan,0,0,0)
shock.rotation.x=-Math.PI/2
Object.assign(shock.material,{transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
const flare=new T.Sprite(new T.SpriteMaterial({map:glow.material.map,color:0xadffff,blending:T.AdditiveBlending,depthWrite:false}))
scene.add(flare)
const sparks=Array.from({length:65},(_,i)=>box(scene,i%2?pink:cyan,0,-3,0,.14,.14,.14))
const $=s=>document.querySelector(s),menu=$('main')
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
 Object.assign(wall.material,{transparent:true,opacity:.8,side:T.DoubleSide})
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
 if(e.target?.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return
 if(e.target?.tagName==='SELECT'&&e.code!=='Enter')return
 if(e.code==='Enter')e.preventDefault?.()
 if(e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyM'&&state!=='ready'){
  tape.length=0;countdown=0
  state='ready';keys={};menu.className='home';menu.hidden=false
  $('#options').hidden=false
  $('#replay').hidden=$('#progress').hidden=$('#cockpit').hidden=$('#instruments').hidden=true
  $('h1').innerHTML='NEON <em>RIFT</em>';$('#ride').textContent='RIDE ↵'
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
 if(state==='ready'&&typeof studio!=='undefined'&&studio.open){
  const a=Number($('#orbit').value)*Math.PI/180
  cam.position.set(Math.sin(a)*4.2,1.7,Math.cos(a)*4.2)
  cam.lookAt(0,1,0)
  if(innerWidth>760)cam.rotateY(.28)
  else cam.rotateX(.21)
 }
 else if(state==='ready'){cam.position.set(3.7,1.75,3.1);cam.lookAt(0,1.1,0)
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
 $('#score').textContent=state==='ready'?'SINGLE PLAYER':match.status+(match.trial||match.free||match.team?'':' · '+match.points+' PTS · '+match.player.score+(match.player.score===1?' RING':' RINGS'))

 reflect()
 composite.uniforms.rush.value=state==='playing'&&r.boost?1:0
 renderer.setRenderTarget(beauty)
 renderer.render(scene,cam)
 renderer.setRenderTarget(null)
 renderer.render(post,screenCam)
}
requestAnimationFrame(draw)

