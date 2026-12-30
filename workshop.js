/* Mesh-built workshop. Background artwork is never used. */
function buildWorkshop(T,environment){
 const room=new T.Scene()
 room.background=new T.Color(0x030b12)
 room.fog=new T.FogExp2(0x030b12,.025)
 room.environment=environment
 const structure=new T.Group(),lights=new T.Group()
 room.add(structure,lights)
 const metal=new T.MeshStandardMaterial({color:0x18323e,metalness:.78,roughness:.32})
 const dark=new T.MeshStandardMaterial({color:0x080f19,metalness:.6,roughness:.42})
 const trim=new T.MeshStandardMaterial({color:0x426577,metalness:.85,roughness:.23})
 const cyan=new T.MeshBasicMaterial({color:0x27ddff})
 const amber=new T.MeshBasicMaterial({color:0xff7b28})
 const white=new T.MeshBasicMaterial({color:0xb8f4ff})
 const boxGeo=new T.BoxGeometry()
 function part(geo,mat,x,y,z,parent=structure){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 function block(mat,x,y,z,w,h,d,parent=structure){
  const m=part(boxGeo,mat,x,y,z,parent);m.scale.set(w,h,d);return m
 }
 function ring(radius,tube,y,mat,parent=structure){
  const m=part(new T.TorusGeometry(radius,tube,8,96),mat,0,y,0,parent)
  m.rotation.x=Math.PI/2;return m
 }
 // A machined turntable sits above a recessed tiled service floor.
 part(new T.CylinderGeometry(3.25,3.45,.22,96),dark,0,-.15,0)
 part(new T.CylinderGeometry(3.2,3.25,.08,96),metal,0,-.03,0)
 ring(3.2,.035,.015,cyan);ring(3.4,.025,-.16,cyan);ring(2.98,.013,.014,trim)
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16
  const p=block(i%4===0?amber:trim,Math.sin(a)*3.32,-.08,Math.cos(a)*3.32,.23,.045,.09)
  p.rotation.y=a
 }
 const floor=new T.Mesh(new T.PlaneGeometry(64,64),new T.MeshStandardMaterial({color:0x081724,metalness:.8,roughness:.24}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-.27;room.add(floor)
 for(let i=-14;i<=14;i+=2){
  block(trim,i,-.264,0,.009,.006,28)
  block(trim,0,-.264,i,28,.006,.009)
 }
 for(let side=0;side<8;side++){
  const bay=new T.Group();bay.rotation.y=side*Math.PI/4;structure.add(bay)
  block(dark,0,2.65,-10,8.25,5.8,.35,bay)
  block(metal,0,.42,-9.75,7.7,1,.2,bay)
  for(const x of [-3.8,3.8]){
   block(trim,x,2.7,-9.5,.28,5.8,.45,bay)
   block(cyan,x+.03,2.6,-9.23,.055,4.8,.035,bay)
  }
  block(amber,0,5.05,-9.35,6.5,.045,.06,bay)
  if(side%2===0){
   // Service doors with layered frames, inset ribs and physical control panels.
   block(trim,0,2.1,-9.6,3.35,4.15,.24,bay)
   block(dark,0,2.06,-9.42,3.08,4.02,.2,bay)
   for(const x of [-1.48,1.48])block(cyan,x,2.1,-9.29,.035,3.85,.02,bay)
   block(trim,0,2.1,-9.26,.035,3.9,.04,bay)
   for(let j=0;j<4;j++)block(metal,0,.5+j*.9,-9.23,2.8,.025,.06,bay)
   block(metal,2.1,1.55,-9.25,.48,.72,.2,bay)
   for(let j=0;j<3;j++)block(j===2?amber:cyan,2.1,1.37+j*.17,-9.13,.28,.06,.025,bay)
  }else{
   // Real workbenches, drawers, displays and diagnostic geometry.
   block(trim,0,1,-8.9,5.5,.14,1.1,bay)
   for(const x of [-2.1,2.1]){
    block(dark,x,.35,-8.95,.85,1.2,.85,bay)
    for(let j=0;j<3;j++){
     block(metal,x,.1+j*.3,-8.5,.75,.25,.055,bay)
     block(trim,x,.1+j*.3,-8.46,.3,.025,.025,bay)
    }
   }
   for(const x of [-1.35,1.35]){
    block(trim,x,2.45,-9.45,2.15,1.35,.12,bay)
    block(dark,x,2.45,-9.36,2.02,1.22,.05,bay)
    for(let j=0;j<9;j++){
     block(cyan,x-.83+j*.2,2.15,-9.32,.07,.12+(Math.sin(j*2+x)+1)*.32,.025,bay)
    }
    block(cyan,x,2.94,-9.31,1.8,.018,.02,bay)
   }
   for(let j=0;j<4;j++)part(new T.CylinderGeometry(.09,.09,.24,12),j%2?trim:amber,-1.5+j*.32,1.18,-8.75,bay)
  }
  // Roof beams extend inward above the central service ring.
  const beam=block(metal,0,5.55,-6.4,.17,.24,6.5,bay)
  block(cyan,0,5.4,-6.4,.045,.025,5.8,bay)
  for(let j=0;j<3;j++)block(white,(j-1)*.45,5.35,-7.2,.28,.035,1.2,bay)
 }
 part(new T.CylinderGeometry(11,11,.15,8),dark,0,5.9,0)
 const halo=new T.Group();lights.add(halo)
 ring(3.5,.13,4.85,metal,halo);ring(3.35,.035,4.79,cyan,halo);ring(2.8,.05,5.05,cyan,halo)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  const m=block(i%3?white:amber,Math.sin(a)*3.52,4.73,Math.cos(a)*3.52,.35,.055,.1,halo)
  m.rotation.y=a
 }
 for(const [color,intensity,x,z] of [[0x61dfff,24,-4,2],[0xffa467,18,4,-3],[0xbcefff,28,0,-4]]){
  const lamp=new T.PointLight(color,intensity,16,2);lamp.position.set(x,3.8,z);room.add(lamp)
 }
 room.add(new T.HemisphereLight(0xb6eaff,0x122b44,.65))
 const key=new T.SpotLight(0xc8f5ff,45,14,Math.PI/3,.6,2)
 key.position.set(-2,5,2);key.castShadow=true
 key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;key.shadow.normalBias=.015
 room.add(key)
 // Batch boxes by material to keep the room affordable on phones.
 structure.updateMatrixWorld(true)
 for(const mat of [metal,dark,trim,cyan,amber,white]){
  const pieces=[]
  structure.traverse(m=>{if(m.geometry===boxGeo&&m.material===mat)pieces.push(m)})
  if(!pieces.length)continue
  const batch=new T.InstancedMesh(boxGeo,mat,pieces.length)
  pieces.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);m.removeFromParent()})
  batch.computeBoundingSphere();structure.add(batch)
 }
 structure.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=true}})
 room.userData.workshop={floor,halo,key}
 return room
}
