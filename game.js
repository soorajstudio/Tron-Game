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
scene.fog=new T.FogExp2(0x0a1c30,.008)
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
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
   p=instanceMatrix*p;
  #endif
  p=modelMatrix*p;
  reflected=projector*p;
  world=p.xz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
 fragmentShader:`uniform sampler2D image; uniform float strength;
 varying vec4 reflected;
 varying vec2 world;
 void main(){
  vec2 uv=reflected.xy/reflected.w*.5+.5;
  // Brushed gunmetal panels with recessed joints and narrow polished edges.
  vec2 pitch=vec2(2.,3.);
  vec2 panel=floor(world/pitch);
  vec2 joint=abs(fract(world/pitch+.5)-.5)*pitch;
  vec2 aa=max(fwidth(world),vec2(.001));
  float dist=length(cameraPosition.xz-world);
  float seed=fract(dot(panel,vec2(.372,.723)));
  float grain=fract(52.982*fract(dot(floor(world*vec2(96.,5.)),vec2(.06711,.00584))));
  float brush=mix(grain,.5,smoothstep(9.,36.,dist));
  float seam=min(joint.x,joint.y);
  float filterWidth=min(.12,max(aa.x,aa.y));
  float gap=1.-smoothstep(.003,.012+filterWidth,seam);
  float lip=1.-smoothstep(.0,.01+filterWidth,abs(seam-.023));
  vec3 color=vec3(.009,.018,.032)*(.62+.32*seed+.45*brush);
  vec2 pool=abs(fract(world/vec2(16.,24.)+.5)-.5);
  color+=vec3(.008,.035,.062)*exp(-dot(pool,pool)*21.)*(.5+brush);
  #ifndef USE_INSTANCING
   // Blur the mirror vertically, retaining bright neon without a second skyline.
   if(strength>0.){
    float scatter=.006+.038*smoothstep(1.,21.,dist);
    vec2 offset=vec2(.003,scatter)*(grain-.5);
    vec3 gloss=vec3(0.);
    for(int i=-2;i<=2;i++){
     vec2 tap=uv+offset+vec2(0.,float(i)*scatter*.54);
     vec3 sampleColor=texture2D(image,clamp(tap,.002,.998)).rgb;
     gloss+=sampleColor*smoothstep(.07,.56,max(sampleColor.r,max(sampleColor.g,sampleColor.b)));
    }
    color+=gloss*.2*strength*(.52+.82*brush);
   }
  #endif
  color=(color+lip*vec3(.012,.023,.032))*(1.-gap*.84*(1.-smoothstep(9.,28.,dist)));
  // Recessed light strips and amber locator lamps.
  vec2 cell=abs(mod(world+8.,16.)-8.);
  float lane=1.-smoothstep(.02,.03+min(aa.x,.08),cell.x);
  float bar=1.-smoothstep(.05,.07+min(aa.y,.1),cell.y);
  float marker=abs(mod(world.x+2.,4.)-2.);
  color+=lane*vec3(.13,.23,.35);
  color+=bar*(1.-smoothstep(.69,.73,abs(marker-1.)))*vec3(.19,.42,.56);
  color+=bar*(1.-smoothstep(.1,.14,marker))*vec3(1.,.38,.036);
  #ifndef USE_INSTANCING
   float check=mod(floor(world.x*2.)+floor(world.y*2.),2.);
   if(abs(world.y+6.)<.5&&abs(world.x)<16.)color=mix(color,vec3(.39,.48,.61)*check,.84);
   float edge=max(abs(world.x),abs(world.y));
   color+=(1.-smoothstep(.035,.14,abs(edge-76.)))*step(.45,fract(min(abs(world.x),abs(world.y))/4.))*vec3(.76,.21,.025);
  #endif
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
// Static trim and structural boxes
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
/* Shared grandstand geometry. Local +Z faces the track on each side. */
const stadiumTime={value:0}
function spectators(){
 // Tapered elliptical rings form a shared 3D body. Arm weights run
 // from the fixed shoulder to the moving wrist and light stick.
 const points=[],faces=[],weights=[],parts=[]
 function shape(rings,part,n=5){
  let start=parts.length
  rings.forEach(([x,y,z,w,d,motion=0],row)=>{
   for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n
    points.push(x+w*Math.cos(a),y,z+d*Math.sin(a))
    weights.push(motion);parts.push(part)
    if(row){
     const k=start+i,l=start+(i+1)%n
     faces.push(k-n,k,l,l,l-n,k-n)
    }
   }
   start+=n
  })
 }
 shape([[0,.55,0,.17,.12],[0,1.12,0,.255,.15],[0,1.24,0,.105,.09]],0,7)
 shape([[0,1.21,.04,.08,.09],[0,1.39,.04,.135,.14],[0,1.49,.03,.112,.11]],1,7)
 shape([[0,1.39,0,.142,.155],[0,1.51,0,.125,.135],[0,1.57,0,.01,.01]],2,7)
 for(const s of [-1,1]){
  shape([[s*.14,0,.03,.072,.08],[s*.115,.36,.065,.087,.082],[s*.1,.68,0,.113,.113]],2,4)
  shape([[s*.19,1.06,0,.079,.085],[s*.36,1.34,.115,.066,.067,s*.45],[s*.39,1.63,.21,.045,.046,s]],0)
  shape([[s*.39,1.58,.21,.054,.055,s],[s*.39,1.7,.21,.055,.052,s]],1,4)
  shape([[s*.39,1.67,.21,.03,.03,s],[s*.41,2.05,.24,.026,.026,s*1.24]],3,4)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('wave',new T.Float32BufferAttribute(weights,1))
 geo.setAttribute('part',new T.Float32BufferAttribute(parts,1))
 geo.setIndex(faces)
 geo.computeVertexNormals()
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{clock:stadiumTime},
  vertexShader:`uniform float clock;
  attribute float wave,part;
  varying vec3 tint;
  void main(){
   vec3 p=position;
   vec3 origin=instanceMatrix[3].xyz;
   float phase=origin.x*9.74+origin.z*3.13;
   float cheer=sin(clock*3.6+phase);
   float pulse=smoothstep(.38,1.,sin(clock*2.-origin.x*.22));
   float seed=fract(phase*.37+sign(wave)*.31);
   float angle=(1.-pulse)*seed*2.55+.32*sin(clock*4.+phase+sign(wave));
   float reach=abs(wave)*.59;
   p.y+=.055*cheer+.14*pulse+reach*(cos(angle)-1.);
   p.z+=reach*sin(angle);
   p.x+=abs(wave)*.115*sin(clock*3.+phase)+.055*p.y*cheer;
   vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,1.);
   float fade=exp(-.009*length(eye.xyz));
   float key=max(0.,dot(normal,normalize(vec3(-.45,.8,.35))));
   vec3 fabric=mix(vec3(.015,.026,.047),instanceColor*.32,fract(phase*.71));
   vec3 skin=mix(vec3(.13,.05,.033),vec3(.86,.49,.31),fract(phase*.83));
   vec3 color=part<.5?fabric:part<1.5?skin:vec3(.012,.017,.032);
   color=color*(.19+key)+vec3(.13,.29,.49)*pow(key,4.);
   if(part>2.5){
    if(seed>.31){gl_Position=vec4(2.,2.,2.,1.);return;}
    color=instanceColor*(1.6+cheer*.6+pulse);
   }
   tint=mix(vec3(.004,.011,.023),color,fade);
   gl_Position=projectionMatrix*eye;
  }`,
  fragmentShader:`varying vec3 tint;
  void main(){
   gl_FragColor=vec4(tint,1.);
   #include <colorspace_fragment>
  }`
 })
 const matrices=[],colors=[]
 const palette=[0x43dfff,0xff327b,0x86bdff,0xff8734,0xe3faff,0xbd79ff,0x24acff]
 for(let row=0;row<12;row++){
  const tier=row%2,step=Math.floor(row/2)
  for(let slot=0;slot<192;slot++){
   const col=(slot*73)%192
   if(col%24<3||Math.random()<.05)continue
   const matrix=new T.Matrix4().makeRotationY(Math.random()*.7-.35)
   matrix.scale(new T.Vector3(.82+Math.random()*.23,.91+Math.random()*.2,1))
   matrix.setPosition((col-97)*.81+Math.random()*.11,2.6+tier*5.6+step*.73,-83-tier*8-step*1.17)
   matrices.push(matrix)
   colors.push(new T.Color(palette[Math.floor(Math.random()*palette.length)]))
  }
 }
 const crowd=new T.InstancedMesh(geo,material,matrices.length)
 // Interleave rows so reducing instance count keeps both tiers populated.
 matrices.forEach((m,i)=>{
  const slot=(i%12)*Math.floor(matrices.length/12)+Math.floor(i/12)
  const index=i<matrices.length-matrices.length%12?slot:i
  crowd.setMatrixAt(index,m);crowd.setColorAt(index,colors[i])
 })
 crowd.name='audience'
 return crowd
}
function stadiumScreen(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=224
 const pen=canvas.getContext('2d')
 if(!pen.beginPath)return null
 pen.fillStyle='#020618';pen.fillRect(0,0,1024,224)
 pen.lineWidth=6;pen.lineJoin='round'
 function trace(color,...pts){
  pen.strokeStyle=pen.shadowColor=color;pen.shadowBlur=14
  pen.beginPath()
  for(let i=0;i<pts.length;i+=2)pen.lineTo(pts[i],pts[i+1])
  pen.stroke()
 }
 for(const s of [-1,1]){
  pen.save();pen.translate(512,0);pen.scale(s,1)
  trace('#ff247f',40,12,504,12,437,206,90,206)
  for(let i=0;i<4;i++)trace('#2565ae',313+i*32,78,291+i*32,110,313+i*32,142)
  pen.restore()
 }
 for(const x of [388,635]){
  pen.strokeStyle=pen.shadowColor='#59f4ff'
  pen.beginPath();pen.arc(x,145,49,0,Math.PI*2);pen.stroke()
 }
 trace('#4edcff',320,136,361,88,416,83,486,124,549,87,622,77,687,114)
 trace('#ecfcff',388,145,473,143,511,179,561,172,599,105,641,145)
 trace('#ff48b6',458,102,477,68,529,34,562,38,581,63,564,80,543,68,544,48)
 trace('#91eaff',527,56,498,92,533,108,506,143,467,143)
 pen.shadowBlur=0;pen.fillStyle='#01081766'
 for(let y=0;y<224;y+=5)pen.fillRect(0,y,1024,1)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,fog:false})
}
function grandstand(){
 const side=new T.Group()
 // Keep the collision boundary visible below the audience.
 for(const y of [.1,1.4,2])box(side,pink,0,y,-80,160,.08,.15)
 for(let j=-80;j<=80;j+=8)box(side,0x527899,j,1,-80,.18,2,.18)
 box(side,0x071529,0,1.15,-82,160,2.3,1)
 // Light towers close the gaps between adjacent banks of seating.
 box(side,0x081525,87,10,-87,12,20,12)
 for(const offset of [81.3,83.1]){
  box(side,0x45deff,offset,10,-80.92,.17,19,.14)
  box(side,0x45deff,80.92,10,-offset,.14,19,.17)
 }
 for(let y=5;y<=20;y+=5){
  box(side,0x198bb4,87,y,-87,12.1,.13,12.1)
 }
 for(let tier=0;tier<2;tier++){
  const y=2.6+tier*5.6,z=-83-tier*8
  for(let row=0;row<6;row++){
   box(side,0x050c19,0,y-.42+row*.73,z-row*1.17,160,.84,1.18)
   for(let j=-4;j<4;j++)for(let k=0;k<2;k++){
    box(side,0x7adfff,j*19.44,y+row*.73-k*.365,z-row*1.17+.55+k*.58,1.96,.062,.11)
   }
  }
  box(side,0x101d33,0,y-.37,z+.97,160,.75,1.25)
  box(side,0x397282,0,y+.82,z+1.56,160,.065,.07)
  for(let x=-80;x<=80;x+=2)box(side,0x344763,x,y+.4,z+1.56,.051,.86,.051)
 }
 // Animated vapor is drawn on instanced cards outside the rideable area.
 const jets=new T.InstancedMesh(new T.PlaneGeometry(4.2,5.8),new T.ShaderMaterial({
  uniforms:{clock:stadiumTime},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 v;varying float phase;
  void main(){
   v=uv;phase=instanceMatrix[3].x;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 v;varying float phase;uniform float clock;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){
   vec2 f=fract(p),q=floor(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);
  }
  void main(){
   float t=clock*1.6+phase;
   vec2 p=v*vec2(6.,8.)-vec2(0.,t*2.);
   float n=noise(p)*.66+noise(p*2.4)*.34;
   float h=v.y;
   float x=v.x-.5+h*(n-.5)*.47;
   float fog=exp(-pow(abs(x)/(.025+.32*h),2.))*(1.-smoothstep(.38,.99,h))*(.16+n);
   float hot=exp(-abs(x)*52.-h*7.);
   vec3 rgb=mix(vec3(1.,.085,.17),vec3(.38,.23,.41),smoothstep(.08,.62,h));
   gl_FragColor=vec4(rgb*fog+hot*vec3(4.,2.2,1.7),.87+.13*sin(t));
  }`
 }),8)
 jets.name='vapor'
 for(let i=0;i<8;i++){
  const x=(i-3.5)*19.44+4.75
  jets.setMatrixAt(i,new T.Matrix4().makeTranslation(x,3.94,-80.24))
  box(side,0x1c263b,x,.54,-80.49,.84,1.08,.85)
  box(side,0xff427c,x,.61,-80.04,.11,.82,.04)
 }
 side.add(jets)
 const screen=stadiumScreen()
 const beams=new T.InstancedMesh(new T.PlaneGeometry(8,16),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;void main(){
   float d=abs(v.x-.5)/(.52-.465*v.y);
   float shaft=exp(-4.*d*d)*v.y*v.y;
   gl_FragColor=vec4(.16,.49,1.,shaft*.54);
  }`
 }),8)
 beams.name='spotlights'
 side.add(beams)
 box(side,0x030813,0,16,-98,160,9,1)
 box(side,0x050d18,0,20.6,-90,160,.4,26)
 for(let k=0;k<9;k++)box(side,0x1b324a,0,20.26,-78-k*2.7,160,.24,.21)
 for(let j=-4;j<4;j++){
  const x=(j+.5)*19.44
  box(side,0x142434,x,14,-97,1.8,12,1)
  box(side,0x52eaff,x,7.53,-89.35,18,.095,.15)
  box(side,0x183044,x,19.9,-89,.4,.56,24)
  for(let n=-4;n<=4;n++){
   box(side,0x254364,x+n*2,19.7,-89,.13,.2,24)
   box(side,0x244158,x+n*2,19.47,-78,.13,2.67,.14).rotation.z=n%2?.87:-.87
  }
  box(side,0x285376,x,18.66,-78,19.45,.12,.21)
  for(const k of [-1,1]){
   box(side,0x37bcff,x+k*8.34,16,-96.42,.14,7,.14)
   box(side,0xff9536,x+k*6.5,18.7,-96.35,3.2,.12,.1)
   for(let n=0;n<5;n++)box(side,0xcfffff,x+k*4+n*.38,7.97,-89.31,.27,.24,.14)
  }
  const tilt=j%2?.29:-.29
  beams.setMatrixAt(j+4,new T.Matrix4().makeRotationZ(tilt).setPosition(x+8*Math.sin(tilt),10.65,-77.95))
  for(let k=-3;k<=3;k++)box(side,0xe0ffff,x+k*.64,18.41,-77.92,.54,.39,.35)
  for(let k=-2;k<=2;k++)for(const s of [-1,1]){
   box(side,0x40ecff,x+k*1.06,1.07+s*.27,-81.43,.24,.79,.1).rotation.z=Math.sign(x)*s*-.73
  }
  if(j%2===0&&screen){
   const board=new T.Mesh(new T.PlaneGeometry(19.2,4.2),screen)
   board.position.set(x+9.72,15.78,-95)
   side.add(board)
   for(const s of [-1,1]){
    const bx=x+9.72+12*s
    box(side,0x502051,bx,15.76,-94,2.9,6,.12)
    box(side,0xfa288d,bx,12.77,-93.9,2.9,.08,.09)
    for(let a=0;a<4;a++)for(let b=0;b<4;b++){
     if((a+b)%2)box(side,0xbdeaff,bx+(a-1.5)*.695,14+b*.695,-93.9,.69,.69,.06)
    }
   }
  }
 }
 // Distant towers with illuminated crowns and bands of office windows.
 for(let j=0;j<40;j++){
  const x=j*7-137,z=-109-Math.random()*33,h=19+Math.random()**2*58
  const w=4+Math.random()*4
  box(side,0x061322,x,h/2,z,w,h,7)
  box(side,0x47afd9,x+w*.42,h*.71,z+3.56,.16,h*.56,.1)
  box(side,j%5?0x51dafa:0xff9558,x,h,z+3.55,w,.24,.17)
  for(let y=19;y<h-2;y+=2.3){
   if(Math.random()<.35)continue
   box(side,j%6?0x438eb7:0xed9256,x-w*.09,y,z+3.56,w*.58,.28,.1)
  }
 }
 batchScenery(side)
 side.add(spectators())
 return side
}
const stadiumSides=[]
const stands=grandstand()
for(let i=0;i<4;i++){
 const side=i?stands.clone():stands
 stadiumSides.push(side)
 side.rotation.y=i*Math.PI/2
 scene.add(side)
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
const graphite=0x07101a,steel=0x193244
function alloy(parent,geometry,color,x=0,y=0,z=0,rough=.23){
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness:.79,roughness:rough}))
 m.position.set(x,y,z);parent.add(m);return m
}
// Blender export, one shared indexed mesh per finish.
function decodeCycle(encoded,Type){
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 return new Type(bytes.buffer)
}
const finishes={paint:steel,rubber:0x080d14,ceramic:0x101925,titanium:0x637d8f}
function selectCycle(model,type){
 const selected=type===1?1:0
 model.userData.chassis=selected
 if(model.userData.characterIndex!==undefined)selectCharacter(model,model.userData.characterIndex)
 model.traverse(part=>{
  if(part.userData.chassisId!==undefined)part.visible=part.userData.chassisId===selected
 })
}
for(const [index,data] of [cycleData,emberData].entries()){
 for(const [finish,[positions,indices]] of Object.entries(data)){
 const geo=new T.BufferGeometry()
 const coords=Float32Array.from(decodeCycle(positions,Int16Array),v=>v/10000)
 geo.setAttribute('position',new T.BufferAttribute(coords,3))
 geo.setIndex(new T.BufferAttribute(decodeCycle(indices,Uint16Array),1))
 geo.computeVertexNormals()
 const part=finish in finishes?alloy(frame,geo,finishes[finish]):mesh(frame,geo,{neon:cyan,lamp:0xffffff,tail:0xff2759}[finish],0,0,0)
 part.userData.chassisId=index
 part.visible=index===0
 part.name='cycle-'+finish
 if(finish==='rubber')Object.assign(part.material,{roughness:.44,metalness:.15})
}
}
const rider=new T.Group()
rider.name='pilot';rider.position.set(0,1.03,.35);frame.add(rider)
const head=new T.Group()
head.name='helmet';head.position.set(0,.763,-.79);rider.add(head)
const legs=new T.Group()
legs.name='leg';frame.add(legs)
const standing=new T.Group()
const riderJoints={pilot:rider,helmet:head,leg:legs,stand:standing}
for(const [fit,roster] of [riderData,riderEmberData].entries())roster.forEach((model,index)=>{
 const colors={shell:0x425570,glass:0x092136,trim:0xc9edff,plate:[0x28405b,0xe0e6eb,0xba4920,0x8c49ce][index],suit:0x121b2a,visor:0x041429}
 for(const [key,[positions,indices]] of Object.entries(model)){
  const [joint,finish]=key.split(':')
  if(fit===1&&joint==='stand')continue
  const geo=new T.BufferGeometry()
  const coords=Float32Array.from(decodeCycle(positions,Int16Array),v=>v/10000)
  geo.setAttribute('position',new T.BufferAttribute(coords,3))
  geo.setIndex(new T.BufferAttribute(decodeCycle(indices,Uint16Array),1))
  geo.computeVertexNormals()
  const parent=riderJoints[joint]
  const part=finish==='neon'?mesh(parent,geo,cyan,0,0,0):alloy(parent,geo,colors[finish],0,0,0,finish==='visor' ? .1 : .32)
  part.userData.character=index
  if(joint!=='stand')part.userData.fit=fit
  part.visible=index===0&&fit===0
 }
})
// Decode on first selection and share geometry across preview and race clones.
const castCache=new Map(),riderMaps=new Map()
function riderMap(path,color=false){
 if(!path||typeof window==='undefined')return null
 if(!riderMaps.has(path)){
  const source=window.localRiderTextures?.[path]||path
  const texture=new T.TextureLoader().load(source)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  if(color)texture.colorSpace=T.SRGBColorSpace
  riderMaps.set(path,texture)
 }
 return riderMaps.get(path)
}
function riderFinish(info){
 if(!info)return new T.MeshStandardMaterial({color:0x182128,roughness:.8})
 const orm=riderMap(info.orm)
 return new T.MeshStandardMaterial({
  map:riderMap(info.map,true),normalMap:riderMap(info.normalMap),
  normalScale:new T.Vector2().setScalar(info.normalScale??1),
  roughness:info.roughness,metalness:info.metalness,
  roughnessMap:orm,metalnessMap:orm,side:T.DoubleSide,alphaTest:.35
 })
}
function equipCast(model,index){
 const preview=model===standing
 const target=preview?model:model.getObjectByName('pilot')
 const chassis=preview?-1:(model.userData.chassis??0)
 const key=index+'-'+chassis
 if(target.children.some(m=>m.userData.character===index&&m.userData.fit===chassis))return
 if(!castCache.has(key)){
  const data=castMeshes[index-riderData.length]
  const geo=new T.BufferGeometry()
  const coords=Float32Array.from(decodeCycle(data[preview?0:chassis===1?5:1],Int16Array),v=>v/10000)
  geo.setAttribute('position',new T.BufferAttribute(coords,3))
  geo.setIndex(new T.BufferAttribute(decodeCycle(data[2],Uint16Array),1))
  geo.computeVertexNormals()
  let mat
  if(data[4]){
   geo.setAttribute('uv',new T.BufferAttribute(decodeCycle(data[3],Float32Array),2))
   let offset=0
   mat=data[4].map(([count,info],slot)=>{
    geo.addGroup(offset,count,slot)
    offset+=count
    return riderFinish(info)
   })
  }else{
   const colors=Float32Array.from(decodeCycle(data[3],Uint8Array),v=>(v/255)**2.2)
   geo.setAttribute('color',new T.BufferAttribute(colors,3))
   mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.24,side:T.DoubleSide})
  }
  const mesh=new T.Mesh(geo,mat)
  mesh.userData.character=index
  mesh.userData.fit=chassis
  castCache.set(key,mesh)
 }
 target.add(castCache.get(key).clone())
}
// Saved profiles and rooms use stable IDs, independent of menu order.
const riderIds=[0,1,2,3,4,5,6,7,9,10]
function selectCharacter(model,index){
 const choice=riderIds.includes(index)?index:4
 if(choice>=riderData.length)equipCast(model,choice)
 model.userData.characterIndex=choice
 model.traverse(part=>{
  if(part.userData.character!==undefined)part.visible=part.userData.character===choice&&(part.userData.fit==null||part.userData.fit===(model===standing?-1:(model.userData.chassis??0))||(model===standing&&part.userData.fit===0))
 })
}
const handlebar=box(frame,graphite,0,1.235,-.65,.875,.058,.062)
handlebar.userData.chassisId=0
function pose(model,b){
 const pilot=model.getObjectByName('pilot')
 // The fitted rider leans with the frame. Additional pivoting breaks grip contact.
 if(model.userData.characterIndex>=riderData.length||model.userData.chassis===1){
  pilot.rotation.set(0,0,0)
  return
 }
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
 const sections=[]
 function surfaceBox(parent,x,y,z,w,h,d){
  parent.updateWorldMatrix(true,false)
  const local=new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)
  sections.push(local.premultiply(parent.matrixWorld))
 }
 const group=new T.Group()
 scene.add(group)
 for(const {x,w,ramp} of layout){
  surfaceBox(group,x,topY-.12,0,w,.24,56)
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
    surfaceBox(slope,0,-.09,0,ramp,.18,length)
    for(const side of [-1,1]){
     box(slope,cyan,side*ramp/2,0,0,.18,.12,length)
     if(j%4===2)box(slope,0x83fffd,side*1.4,.04,0,3.3,.04,.32).rotation.y=-sign*side*.48
    }
   }
  }
 }
 batchScenery(group)
 if(sections.length){
  const track=new T.InstancedMesh(cube,floor.material,sections.length)
  sections.forEach((matrix,i)=>track.setMatrixAt(i,matrix))
  group.add(track)
 }
 return group
})
const rivals=[0xff4066,0x99ff32,0xcd72ff,0xff7633].map(color=>{
 const model=bike.clone();model.rotation.order='YXZ'
 model.traverse(m=>{
  if(m.material?.color?.getHex()===cyan){
   m.material=m.material.clone();m.material.color.setHex(color)
  }
 })
 const wall=mesh(scene,ribbon.clone(),color,0,0,0)
 wall.frustumCulled=false
 Object.assign(wall.material,{transparent:true,opacity:1,map:beamMap,depthWrite:false,side:T.DoubleSide})
 scene.add(model)
 const accents=[]
 model.traverse(m=>{if(m.material?.color?.getHex()===color)accents.push(m.material)})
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
 stadiumTime.value=now*.001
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
