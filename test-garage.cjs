const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('./three.min.js')
const innerWidth=1280,innerHeight=720,requestAnimationFrame=()=>{}
const elements=new Map()
const document={querySelectorAll:()=>[],body:{append(){}},createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})}),
 querySelector(q){
 if(!elements.has(q))elements.set(q,{style:{},selectedIndex:0,addEventListener(){},showModal(){this.open=true},close(){this.open=false}})
 return elements.get(q)
}}
let views=0
THREE.WebGLRenderer=class{
 setRenderTarget(){} setSize(){} clear(){} setViewport(){} setScissor(){} setScissorTest(){}
 render(scene,camera){if(camera.isOrthographicCamera)views++}
}
const scripts=['ride.js','match.js','duel.js','riders.js','echo.js','riders-ember.js','echo-ember.js','cast.js','ember.js','cycle.js','game.js','multiplayer.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')

const Audio=class {play(){return Promise.resolve()}}
const localStorage={getItem(){},setItem(k,v){this.saved=JSON.parse(v)}}
document.addEventListener=()=>{}
eval(scripts+'\n'+fs.readFileSync('workshop.js','utf8')+'\n'+fs.readFileSync('garage.js','utf8')+`
showHome()
assert(landing&&menu.hidden)
$('#launch').onclick()
assert(!landing&&!menu.hidden)
onkeydown({code:'Escape'})
assert(landing&&menu.hidden)
$('#customize').onclick()
assert($('#landing').hidden)
$('#cancelBike').onclick();studio.onclose()
assert(!$('#landing').hidden&&menu.hidden)
assert(ribbon.attributes.uv.count===ribbon.attributes.position.count)
console.log('Home, setup, garage return and trail coordinates passed')
for(let i=0;i<7;i++){
 r=new Ride();match=new Match(r,1,0,0)
 r.score=i;state='crashed';recordResult()
}
assert.deepEqual(profile.scores['0-0-1'].map(v=>v.value),[600,500,400,300,200])
r=new Ride();match=new Match(r,2,0,3)
for(const t of [32,25,49]){r.time=t;state='won';recordResult()}
assert.equal(profile.scores['3-0-0'][0].value,25)
assert(localStorage.saved.awards[3])
profile.quality=0;quality();assert.equal(composite.uniforms.bloom.value,0)
profile.quality=2;quality();assert.equal(beauty.width,1280)
$('#customize').onclick()
$('#slot').selectedIndex=1
inspectSlot()
assert.equal(displayBike.userData.chassis,1)
selectCycle(displayBike,4)
assert.equal(displayBike.userData.chassis,0)
switchTab('riders')
assert(standing.visible&&!displayBike.visible&&$('#swatches').hidden)
assert.equal(castMeshes[3],null)
for(const chassis of [0,1,0]){
 selectCycle(bike,chassis)
 assert.equal(handlebar.visible,chassis===0)
}
// Sol's entire face, including the lower jaw, must move rigidly on both bikes.
const solStand=decodeCycle(castMeshes[0][0],Int16Array)
for(const slot of [1,5]){
 const seated=decodeCycle(castMeshes[0][slot],Int16Array)
 const deltas=[[],[],[]]
 for(let v=0;v<solStand.length;v+=3){
  if(solStand[v+1]<.74*2.35*10000)continue
  for(let axis=0;axis<3;axis++)deltas[axis].push(seated[v+axis]-solStand[v+axis])
 }
 for(const values of deltas)assert(Math.max(...values)-Math.min(...values)<=2,'Sol jaw must stay attached to head')
}
selectCharacter(bike,8)
assert.equal(bike.userData.characterIndex,4)
for(const [slot,i] of riderIds.entries()){
 $('#character').selectedIndex=slot
 $('#character').oninput()
 assert.equal(standing.userData.characterIndex,i)
 for(const chassis of [0,1,0]){
  selectCycle(displayBike,chassis)
  const parts=[]
  displayBike.traverse(p=>{if(p.visible&&p.userData.character===i&&p.userData.fit!==undefined)parts.push(p)})
  assert(parts.length>0)
  assert(parts.every(p=>p.userData.fit===chassis))
 }
 if(i>=5){
  const pilot=displayBike.getObjectByName('pilot')
  for(const chassis of [0,1,0]){
   selectCycle(displayBike,chassis)
   const fits=pilot.children.filter(m=>m.visible&&m.userData.character===i)
   assert.equal(fits.length,1)
   assert.equal(fits[0].userData.fit,chassis)
   pose(displayBike,{turn:1,boost:true,time:1})
   assert.equal(pilot.rotation.x,0)
   assert.equal(pilot.rotation.z,0)
  }
 }
 if(i>=5&&i!==9){
  for(const root of [standing,displayBike.getObjectByName('pilot')]){
   const part=root.children.find(p=>p.visible&&p.userData.character===i)
   assert.equal(part.geometry.attributes.uv.count,part.geometry.attributes.position.count)
   assert.equal(part.geometry.groups.reduce((sum,g)=>sum+g.count,0),part.geometry.index.count)
  }
  for(const [,info] of castMeshes[i-5][4]){
   for(const src of [info?.map,info?.normalMap,info?.orm])if(src)assert(fs.existsSync(src))
  }
 }
 assert.equal($('#bikeName').textContent,castNames[slot])
 assert(displayBike.getObjectByName('pilot').children.some(p=>p.visible&&p.userData.character===i))
}
$('#alias').value='Nova';$('#beam').value='#77aaee'
$('#applyBike').onclick();studio.onclose()
assert.equal(localStorage.saved.bikes[1].character,10)
assert.equal(localStorage.saved.bikes[1].chassis,1)
assert.equal(localStorage.saved.bikes[1].name,'Nova')
assert.equal(trail.material.color.getHex(),0x77aaee)
restoreBike(true)
assert.equal(trail.material.color.getHex(),cyan)
restoreBike()
assert.equal(trail.material.color.getHex(),0x77aaee)
$('#customize').onclick();$('#slot').selectedIndex=2;inspectSlot()
$('#cancelBike').onclick();studio.onclose()
assert.equal($('#name1').value,'Nova')
assert.equal(trail.material.color.getHex(),0x77aaee)
assert.equal(bike.userData.characterIndex,10)
console.log('Profile saving, team overrides and cancel passed')
quality(true)
assert.equal(beauty.width,640)
quality(false)
assert.equal(beauty.width,1280)
profile.quality=0;quality()
assert.equal(floor.material.uniforms.strength.value,0)
clearTimeout(unlock.timer)
console.log('Score ranking, achievements and graphics settings passed')
`)
