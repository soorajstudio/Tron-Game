const storageKey='neon-rift-v5'
let profile={music:24,effects:55,quality:1,awards:{},scores:{}}
try{Object.assign(profile,JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{}
function persist(){
 try{localStorage.setItem(storageKey,JSON.stringify(profile))}
 catch{$('#storage').textContent='Storage unavailable · This session only'}
}
const awards=[
 ['First light','Collect a gold ring'],
 ['Ring runner','Collect five rings in a run'],
 ['Unbroken','Win a solo round'],
 ['Circuit breaker','Complete the time trial'],
 ['Endurance','Clear all four waves'],
 ['Head to head','Finish a multiplayer duel']
]
function unlock(id){
 if(profile.awards[id])return
 profile.awards[id]=true
 $('#toast').textContent='Unlocked · '+awards[id][0]
 $('#toast').hidden=false
 clearTimeout(unlock.timer)
 unlock.timer=setTimeout(()=>$('#toast').hidden=true,3200)
 persist()
}
function recordResult(){
 const mode=match.mode,arena=layouts.indexOf(match.walls)
 if(state==='won')unlock(2)
 if(state==='won'&&match.trial)unlock(3)
 if(state==='won'&&match.waves)unlock(4)
 if(match.free||(match.trial&&state!=='won'))return
 const key=[mode,arena,match.level].join('-')
 const list=profile.scores[key]||[]
 list.push({rider:profile.bikes[profile.active].name,value:match.trial?r.time:match.points,won:state==='won',date:new Date().toLocaleDateString()})
 profile.scores[key]=list.sort((a,b)=>match.trial?a.value-b.value:b.value-a.value).slice(0,5)
 persist()
}
function records(){
 const panel=$('#results')
 panel.replaceChildren()
 const line=(left,right,active)=>{
  const row=document.createElement('div'),label=document.createElement('span')
  row.className=active?'lit':''
  label.textContent=left
  row.append(label,document.createTextNode(right))
  panel.append(row)
 }
 const mode=$('#mode').selectedIndex,arena=$('#arena').selectedIndex
 const level=mode<2?$('#level').selectedIndex:mode===3||mode===4?0:2
 const list=profile.scores[[mode,arena,level].join('-')]||[]
 line($('#mode').value,$('#arena').value,true)
 if(!list.length)line(mode===4?'Free Ride is unranked':'No runs recorded yet','')
 list.forEach((v,i)=>line((i+1)+'.  '+(v.rider||'Rider')+' · '+v.date+(v.won?'  WIN':''),mode===3?v.value.toFixed(2)+' s':v.value+' pts',v.won))
 line('ACHIEVEMENTS',Object.keys(profile.awards).length+' / '+awards.length,true)
 awards.forEach(([name,goal],i)=>line((profile.awards[i]?'✓ ':'○ ')+name,goal,profile.awards[i]))
}
function quality(split=false){
 for(const side of stadiumSides){
  const audience=side.getObjectByName('audience')
  audience.count=Math.floor(audience.instanceMatrix.count*((profile.quality===0||split) ? .5 : 1))
  side.getObjectByName('vapor').visible=profile.quality!==0
  side.getObjectByName('spotlights').visible=profile.quality!==0
 }
 floor.material.uniforms.strength.value=profile.quality===0?0:.33
 const scale=[.6,.82,1][profile.quality]
 beauty.setSize(Math.max(1,Math.round(innerWidth*scale/(split?2:1))),Math.round(innerHeight*scale))
 pixel.set(1/beauty.width,1/beauty.height)
 reflection.setSize(...[[256,144],[512,288],[800,450]][profile.quality])
 composite.uniforms.bloom.value=[0,.72,1][profile.quality]
}
const oldResize=onresize
onresize=()=>{oldResize();quality(state==='versus'&&!stream)}
quality()
const soundtrack=new Audio('pulse.wav')
soundtrack.loop=true
const cues=Array.from({length:5},()=>new Audio('cues.wav'))
function volumes(){
 soundtrack.volume=profile.music/100
 for(const clip of cues)clip.volume=profile.effects/100
}
function cue(n){
 const clip=cues[n]
 if(!clip.volume||clip.readyState<1)return
 clearTimeout(clip.timer)
 clip.preservesPitch=false
 clip.playbackRate=[1.9,1.4,.7,1,1.12][n]
 clip.currentTime=[.72,.43,.09,0,.29][n]
 clip.play().catch(()=>{})
 clip.timer=setTimeout(()=>clip.pause(),[105,275,510,1800,870][n])
}
function startAudio(){
 if(!$('#standby').open&&soundtrack.paused&&profile.music&&!document.hidden)soundtrack.play().catch(()=>{})
}
volumes()
document.addEventListener('pointerdown',startAudio)
document.addEventListener('keydown',startAudio)
document.addEventListener('visibilitychange',()=>document.hidden?soundtrack.pause():startAudio())
for(const id of ['music','effects']){
 const slider=$('#'+id+'Level')
 slider.value=profile[id]
 slider.oninput=()=>{
  profile[id]=Number(slider.value);volumes();persist()
  if(id==='music')startAudio()
 }
 if(id==='effects')slider.onchange=()=>cue(0)
}
$('#quality').selectedIndex=profile.quality
$('#quality').onchange=()=>{profile.quality=$('#quality').selectedIndex;quality();persist()}
function openPanel(view){
 $('#preferencesPanel').hidden=view==='records'
 $('#recordsPanel').hidden=view==='settings'
 $('#panelTitle').textContent=view==='both'?'Settings & records':view==='records'?'Records':'Settings'
 if(view!=='settings')records()
 $('#garage').showModal()
}
$('#settings').onclick=()=>openPanel('both')
$('#baySettings').onclick=()=>openPanel('settings')
const gameKey=onkeydown
onkeydown=e=>{if(!$('#standby').open&&!$('#garage').open&&!studio.open)gameKey(e)}

const studio=$('#studio')
profile.active??=0
profile.bikes??=[
 {name:'Echo',character:4,paint:0,neon:'#44ffff',beam:'#44ffff'},
 {name:'Ember',paint:3,neon:'#ff963e',beam:'#ff6347'},
 {name:'Ion',paint:1,neon:'#be86ff',beam:'#965aff'}
]
profile.bikes.forEach((config,i)=>{
 config.chassis=(config.chassis??Number(i===1))===1?1:0
 config.character??=i%4
 if(!riderIds.includes(config.character))config.character=4
})
// The rivals were cloned from the bike. Isolate body materials for the preview.
const panels=[]
frame.traverse(part=>{
 if(part.material?.color?.getHex()===steel){
  part.material=part.material.clone()
  panels.push(part.material)
 }
})
let chassis=0
const castNames=['Apex','Nova','Titan','Lyra','Echo','Sol','Ruby','Frost','Scout','Orion']
function finish(config){
 selectCycle(bike,config.chassis)
 selectCycle(displayBike,config.chassis)
 selectCharacter(standing,config.character)
 for(const mat of suitLights)mat.color.set(config.neon)
 selectCharacter(bike,config.character)
 selectCharacter(displayBike,config.character)
 for(const mat of panels)mat.color.setHex([steel,0x91acba,0x101620,0x984527][config.paint])
 for(const mat of accents)mat.color.set(config.neon)
 trail.material.color.set(config.beam)
}
function restoreBike(team=false){
 const config=profile.bikes[profile.active]
 finish(team?{...config,neon:'#44ffff',beam:'#44ffff'}:config)
 $('#name1').value=config.name
 $('#color1').value=config.neon
}
function draftBike(){
 return {chassis,character:riderIds[$('#character').selectedIndex],name:$('#alias').value.trim()||'Rider',paint:$('#paint').selectedIndex,neon:$('#neon').value,beam:$('#beam').value}
}
function inspectSlot(){
 const config=profile.bikes[$('#slot').selectedIndex]
 chassis=config.chassis
 $('#character').selectedIndex=riderIds.indexOf(config.character)
 $('#alias').value=config.name
 $('#paint').selectedIndex=config.paint
 $('#neon').value=config.neon
 $('#beam').value=config.beam
 finish({...config,chassis})
 highlightPreset()
}
$('#customize').onclick=()=>{
 $('#slot').selectedIndex=profile.active
 inspectSlot()
 menu.hidden=true;$('#landing').hidden=true
 switchTab('bikes')
 studio.showModal()
}
$('#slot').onchange=inspectSlot
for(const id of ['paint','neon','beam','character'])$('#'+id).oninput=()=>{finish(draftBike());highlightPreset()}
$('#applyBike').onclick=()=>{
 profile.active=$('#slot').selectedIndex
 profile.bikes[profile.active]=draftBike()
 persist()
 studio.close()
}
$('#cancelBike').onclick=()=>studio.close()
studio.onclose=()=>{restoreBike();menu.hidden=landing;$('#landing').hidden=!landing}
const showroom=buildWorkshop(T,scene.environment)
const workshopFloor=showroom.userData.workshop.floor
const workshopReflection=new T.WebGLRenderTarget(512,320)
const workshopMirror=new T.PerspectiveCamera(),workshopProjector=new T.Matrix4()
workshopFloor.material=new T.ShaderMaterial({
 uniforms:{image:{value:workshopReflection.texture},projector:{value:workshopProjector},strength:{value:.35}},
 vertexShader:`uniform mat4 projector;varying vec4 projected;varying vec2 tile;
 void main(){vec4 p=modelMatrix*vec4(position,1.);tile=p.xz;projected=projector*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`uniform sampler2D image;uniform float strength;varying vec4 projected;varying vec2 tile;
 void main(){vec2 uv=projected.xy/projected.w*.5+.5;
 vec2 edge=abs(fract(tile*.5)-.5);float seam=smoothstep(.49,.499,max(edge.x,edge.y));
 vec3 color=mix(vec3(.012,.025,.038),vec3(.002,.005,.009),seam);
 if(strength>0.&&projected.w>0.&&min(uv.x,uv.y)>0.&&max(uv.x,uv.y)<1.){
 vec3 reflected=texture2D(image,uv).rgb*.6;
 reflected+=(texture2D(image,uv+vec2(.0015,.001)).rgb+texture2D(image,uv-vec2(.0015,.001)).rgb)*.2;
 color+=reflected*strength*(1.-seam*.6);}
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`
})
const displayBike=bike.clone()
const suitLights=[]
const uprightHead=head.clone()
uprightHead.position.set(0,1.69,0);uprightHead.scale.setScalar(.81)
standing.add(uprightHead)
standing.traverse(m=>{if(m.material?.color?.getHex()===cyan)suitLights.push(m.material)})
standing.visible=false;showroom.add(standing)
restoreBike()
displayBike.getObjectByName('shield').visible=false
showroom.add(displayBike,rimLight.clone(),new T.HemisphereLight(0xdeffff,0x317091,.3))
if(renderer.shadowMap){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap}
for(const root of [displayBike,standing])root.traverse(m=>{if(m.isMesh)m.castShadow=true})
const displayCam=new T.PerspectiveCamera(29,1,.1,50)
function drawStudio(){
 const aspect=innerWidth/innerHeight,portrait=aspect<1.13
 const riderHeight=standing.userData.characterIndex===5?2.35:2.05
 const a=Number($('#orbit').value)*Math.PI/180+(standing.visible?1.24:0)
 const distance=standing.visible?(portrait?riderHeight/.29:7.4):8.8
 displayCam.fov=portrait?55:29
 displayCam.aspect=aspect
 displayCam.updateProjectionMatrix()
 displayCam.position.set(Math.sin(a)*distance,1.1+distance*.125,Math.cos(a)*distance)
 displayCam.lookAt(0,standing.visible ? (portrait?riderHeight*.5:.95) : .68,0)
 displayCam.rotateX(portrait?(standing.visible?-.225:-.20):Math.atan(.517*(.126-(standing.visible?1.84:1.315)/distance)))
 displayCam.rotateY(portrait?0:-.016*aspect)
 showroom.userData.workshop.halo.rotation.y+=.001
 showroom.userData.workshop.key.castShadow=profile.quality!==0
 const floorY=workshopFloor.position.y
 workshopFloor.material.uniforms.strength.value=profile.quality===0?0:.38
 if(profile.quality!==0){
  const width=profile.quality===2?768:384,height=Math.round(width/aspect)
  if(workshopReflection.width!==width||workshopReflection.height!==height)workshopReflection.setSize(width,height)
  workshopMirror.copy(displayCam)
  workshopMirror.position.y=2*floorY-displayCam.position.y
  const forward=displayCam.getWorldDirection(new T.Vector3());forward.y*=-1
  workshopMirror.up.set(0,1,0).applyQuaternion(displayCam.quaternion);workshopMirror.up.y*=-1
  workshopMirror.lookAt(workshopMirror.position.clone().add(forward));workshopMirror.updateMatrixWorld()
  workshopProjector.multiplyMatrices(workshopMirror.projectionMatrix,workshopMirror.matrixWorldInverse)
  workshopFloor.visible=false;renderer.setRenderTarget(workshopReflection);renderer.render(showroom,workshopMirror);workshopFloor.visible=true
 }
 renderer.setRenderTarget(beauty);renderer.render(showroom,displayCam)
 composite.uniforms.rush.value=0
 renderer.setRenderTarget(null);renderer.render(post,screenCam)
}
const palette=[['Flux','#44ffff'],['Ember','#ff862b'],['Ion','#bb65ff'],['Pulse','#ff3048'],['Viper','#67ff46'],['Frost','#e0f4ff']]
const tabs=['bikes','riders']
function switchTab(tab){
 for(const id of tabs)$('#'+id).hidden=id!==tab
 for(const b of document.querySelectorAll('#bayTabs button'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
 standing.visible=tab==='riders'
 displayBike.visible=!standing.visible
 $('#cast').hidden=!standing.visible
 $('#swatches').hidden=standing.visible
 $('#studioTitle').textContent=standing.visible?'Rider selection':'Bike garage'
 highlightPreset()
 displayBike.traverse(part=>{if(['pilot','leg'].includes(part.name))part.visible=false})
}
function highlightPreset(){
 const selected=$('#character').selectedIndex
 $('#bikeName').textContent=standing.visible?castNames[selected]:'LC · '+palette[chassis][0]
 for(const b of document.querySelectorAll('#swatches button'))b.setAttribute('aria-pressed',String(Number(b.dataset.model)===chassis))
 for(const b of document.querySelectorAll('#cast button')){
  const active=Number(b.dataset.rider)===selected
  b.setAttribute('aria-pressed',String(active))
  if(active&&standing.visible&&studio.open)b.scrollIntoView({inline:'nearest',block:'nearest'})
 }
}
if(typeof window!=='undefined'){
 $('#bayTabs').onclick=e=>{if(e.target.dataset.tab)switchTab(e.target.dataset.tab)}
 for(const [i,name] of castNames.entries()){
  const b=document.createElement('button')
  b.dataset.rider=i
  b.innerHTML='<strong>'+name+'</strong><small>'+(['Male','Female','Male','Female','Female','Warrior','Racer','Cyber','Survivor','Pilot'][i])+'</small>'
  b.onclick=()=>{$('#character').selectedIndex=i;$('#character').oninput()}
  $('#cast').append(b)
 }
 for(const [i,[name,color]] of palette.entries()){
  const b=document.createElement('button')
  b.dataset.model=i
  b.disabled=i>1
  b.style.setProperty('--accent',color)
  b.innerHTML='<svg viewBox="0 0 160 64" aria-hidden="true"><g fill="#041120" stroke="currentColor" stroke-width="5"><circle cx="33" cy="37" r="20"/><circle cx="126" cy="37" r="20"/></g><path fill="#162c3d" stroke="currentColor" stroke-width="3" d="M9 33 Q14 1 56 14 Q83 25 105 12 Q144 4 151 33 Q124 0 101 33 L83 50 H59 L49 24 Q26 8 9 33Z"/></svg>'+name
  if(i===1)b.innerHTML=b.innerHTML.replace(/M9 33[^"]+/,'M10 35 Q12 9 71 3 Q44 21 63 28 L89 34 105 16 Q144 6 149 36 Q130 4 105 40 L99 52 52 37 Q30 5 10 35Z')
  if(b.disabled){
   b.setAttribute('aria-label',name+' locked')
   b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M19 27V17a13 13 0 0 1 26 0v10" fill="none" stroke="currentColor" stroke-width="6"/><rect x="11" y="25" width="42" height="33" rx="6" fill="currentColor"/><circle cx="32" cy="41" r="5" fill="#041120"/></svg>'+name
  }else b.onclick=()=>{
   if(chassis===i)return
   chassis=i
   $('#neon').value=$('#beam').value=color
   finish(draftBike());highlightPreset()
  }
  $('#swatches').append(b)
 }
 const turn=$('#turntable')
 let origin
 turn.onpointerdown=e=>{origin=e.clientX;turn.setPointerCapture(e.pointerId)}
 turn.onpointermove=e=>{
  if(!turn.hasPointerCapture(e.pointerId))return
  const angle=Number($('#orbit').value)+(e.clientX-origin)*.65
  $('#orbit').value=((angle+540)%360)-180
  origin=e.clientX
 }
}
