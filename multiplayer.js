const lobby=$('#lobby'),notice=$('#notice'),board=$('#board')
let duel=null,stream=null,seat=0,roster=[],pending=0,roomCode='',token='',held={},paused=false
const accents=[trail.material]
frame.traverse(m=>{if(m.material?.color?.getHex()===cyan)accents.push(m.material)})
accents.push(glow.material)
function playerInfo(n){
 return {chassis:n===1?bike.userData.chassis:1-bike.userData.chassis,character:n===1?bike.userData.characterIndex:riderIds[$('#rivalCharacter').selectedIndex],name:$('#name'+n).value.trim()||'Rider '+n,color:$('#color'+n).value}
}
function begin(players,arena,index=0){
 selectCycle(bike,players[0].chassis)
 selectCycle(rivals[0].model,players[1].chassis)
 selectCharacter(bike,players[0].character)
 selectCharacter(rivals[0].model,players[1].character)
 seat=index;roster=players;pending=0;held={};paused=false
 if(!duel)duel=new Duel(arena)
 else duel.reset()
 if(players[0].color===players[1].color)players[1].color=players[0].color==='#ff7733'?'#44ffff':'#ff7733'
 for(const m of accents)m.color.set(players[0].color)
 for(const m of [rivals[0].wall.material,...rivals[0].accents])m.color.set(players[1].color)
 duel.reported=false
 state='versus';if(typeof quality==='function')quality(!stream)
 $('#landing').hidden=true;menu.hidden=true;lobby.close();board.hidden=false
 frame.visible=bike.visible=true
 for(const m of [wake,shield,shock,flare,ring,...sparks,...bursts.map(b=>b.pieces)])m.visible=false
 for(const id of ['abilities','instruments','cockpit','effects','arrow','replay','progress'])$('#'+id).hidden=true
 $('#deck').textContent=''
 platforms.forEach((g,i)=>g.visible=i===arena)
 $('#score').textContent=stream?'ROOM '+roomCode:'SPLIT SCREEN'
}
function leave(message=''){
 stream?.close();stream=null;token='';roomCode=''
 $('#connect').disabled=$('#local').disabled=false
 notice.textContent=message
 if(duel){
  duel=null;board.hidden=true
  for(const m of accents)m.color.setHex(cyan)
  if(typeof quality==='function')quality()
  cam.aspect=innerWidth/innerHeight;cam.fov=66;cam.updateProjectionMatrix()
  soloKey({code:'KeyM'})
 }
 if(message&&!lobby.open)lobby.showModal()
}
$('#multi').onclick=()=>{
 notice.textContent=''
 lobby.showModal()
}
lobby.oncancel=()=>leave()
$('#back').onclick=()=>{leave();lobby.close()}
$('#local').onclick=()=>begin([playerInfo(1),playerInfo(2)],$('#arena').selectedIndex)
$('#connect').onclick=()=>{
 if(!/^https?:$/.test(location.protocol)){
  notice.textContent='Online rooms need the game server. Run node server.cjs and open http://127.0.0.1:8080.'
  return
 }
 const q=new URLSearchParams({...playerInfo(1),arena:$('#arena').selectedIndex,code:$('#code').value.trim().toUpperCase()})
 $('#connect').disabled=$('#local').disabled=true
 notice.textContent='Connecting…'
 const source=stream=new EventSource('/events?'+q)
 source.onerror=()=>{if(stream===source)leave('Connection closed. Check the game server.')}
 source.onmessage=e=>{
  if(stream!==source)return
  const msg=JSON.parse(e.data)
  if(msg.error||msg.left)return leave(msg.error||'Other rider disconnected.')
  if(msg.token){
   token=msg.token;roomCode=msg.code
   notice.textContent='Share room code '+roomCode+' · Waiting for a rider…'
  }
  if(msg.start)begin(msg.roster,msg.arena,msg.index)
  if(msg.inputs&&duel){
   duel.advance(msg.inputs)
   duel.end=msg.end;duel.scores=msg.scores
  }
 }
}
let chain=Promise.resolve()
function publish(again=false){
 const current=stream
 if(!current||!token)return
 const query=again?'again=1':'mask='+mask(0)
 chain=chain.then(async()=>{
  if(current!==stream)return
  const response=await fetch('/input?code='+roomCode+'&'+query,{method:'POST',headers:{Authorization:token}})
  if(!response.ok)throw Error()
 }).catch(()=>{if(stream===current)leave('Lost connection to room.')})
}
const bindings=[['KeyA','KeyD','KeyW','KeyS','ShiftLeft','Space','KeyF'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftRight','Slash','Period']]
function mask(i){
 const bits=row=>row.reduce((v,k,j)=>held[k]?v|(1<<j):v,0)
 return bits(bindings[i])|(stream?bits(bindings[1]):0)
}
const soloKey=onkeydown,soloUp=onkeyup,soloBlur=onblur
onkeydown=e=>{
 if(lobby.open)return
 if(!duel)return soloKey(e)
 if(controls.open||e.repeat)return
 if(e.code==='KeyM')return leave()
 if(e.code==='Escape'&&!stream){paused=!paused;return}
 if(e.code==='Enter'&&duel.end!==null){
  e.preventDefault()
  if(stream){publish(true);paused=true}
  else begin(roster,duel.arena)
  return
 }
 if(bindings.some(row=>row.includes(e.code))){
  e.preventDefault();held[e.code]=true;publish()
 }
}
onkeyup=e=>{
 if(!duel)return soloUp(e)
 if(held[e.code]){held[e.code]=false;publish()}
}
onblur=()=>{
 if(!duel)return soloBlur()
 held={};publish()
 if(!stream)paused=true
}
$('#help').addEventListener('click',()=>{held={};publish()})
function versus(dt){
 if(!stream&&!paused&&!controls.open&&duel.end===null){
  pending+=dt
  while(pending>=1/30){duel.advance([mask(0),mask(1)]);pending-=1/30}
 }
 const [p,q]=duel.riders
 updateRivals([q])
 bike.position.set(p.x,p.floor+p.height,p.z)
 bike.rotation.y=-p.angle;bike.rotation.x=pitch(p);frame.rotation.z=-p.turn*.38;pose(bike,p)
 p.trail.forEach((v,i)=>{pos.setXYZ(i*2,v.x,v.floor+.04,v.z);pos.setXYZ(i*2+1,v.x,v.floor+1.2,v.z)})
 pos.needsUpdate=true;drawLaser(p.trail)
 const count=stream?1:2
 const w=innerWidth/count
 cam.aspect=w/innerHeight;cam.fov=count===1?66:76;cam.updateProjectionMatrix()
 composite.uniforms.rush.value=0
 renderer.clear()
 for(let i=0;i<count;i++){
  const b=duel.riders[stream?seat:i],y=b.floor+b.height
  const dx=Math.sin(b.angle),dz=-Math.cos(b.angle)
  cam.position.set(b.x-dx*6,y+3.6,b.z-dz*6)
  cam.lookAt(b.x+dx*5,y+.8,b.z+dz*5)
  reflect()
  renderer.setRenderTarget(beauty)
  renderer.render(scene,cam)
  renderer.setRenderTarget(null)
  renderer.setViewport(i*w,0,w,innerHeight)
  renderer.setScissor(i*w,0,w,innerHeight)
  renderer.setScissorTest(true)
  renderer.render(post,screenCam)
  renderer.setScissorTest(false)
 }
 renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.autoClear=true
 board.className=stream?'online':'split'
 for(let i=0;i<2;i++){
  const label=$('#rider'+i)
  label.textContent=roster[i].name+' · '+duel.scores[i]+(stream&&seat===i?' (YOU)':'')
  label.style.color=roster[i].color
 }
 const ended=duel.end!==null
 if(ended&&!duel.reported&&typeof unlock==='function'){
  duel.reported=true;unlock(5);cue(duel.end===seat?4:3)
 }
 $('#verdict').textContent=ended?(duel.end<0?'Draw':roster[duel.end].name+' wins'):paused?'Paused':''
 $('#hint').textContent=ended?(paused&&stream?'Waiting for rematch':'Enter · Rematch')+'   /   M · Exit':stream?'M · Leave room':'Esc · Pause   /   M · Exit'
 $('#start').hidden=duel.tick>=0||paused
 $('#start').textContent=Math.ceil(-duel.tick/30)
}

// Pointer ownership lets two thumbs steer and boost independently.
function makeTouchPad(root){
 const pointers=new Map(),jumpTimers=new Map()
 function release(id){
  const button=pointers.get(id)
  if(!button)return
  pointers.delete(id)
  if([...pointers.values()].includes(button))return
  button.classList.remove('pressed')
  const code=button.dataset.hold
  // A tap can begin and end between two physics ticks.
  if(!jumpTimers.has(code))onkeyup({code})
 }
 function clear(){
  for(const id of pointers.keys())release(id)
  for(const [code,timer] of jumpTimers){clearTimeout(timer);onkeyup({code})}
  jumpTimers.clear()
 }
 root.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-hold]')
  if(!b||e.button!==0)return
  e.preventDefault()
  b.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,b)
  b.classList.add('pressed')
  const code=b.dataset.hold
  onkeydown({code,preventDefault(){}})
  if(code==='Space'||code==='Slash'){
   clearTimeout(jumpTimers.get(code))
   jumpTimers.set(code,setTimeout(()=>{
    jumpTimers.delete(code)
    if(![...pointers.values()].includes(b))onkeyup({code})
   },100))
  }
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])
  root.addEventListener(event,e=>release(e.pointerId))
 root.addEventListener('contextmenu',e=>e.preventDefault())
 root.addEventListener('click',e=>{
  const cmd=e.target.closest('[data-cmd]')?.dataset.cmd
  if(!cmd)return
  if(['KeyM','Escape','Enter'].includes(cmd))clear()
  onkeydown({code:cmd,preventDefault(){}})
  e.target.blur()
 })
 return clear
}
let syncPad
if(typeof window!=='undefined'){
 const root=$('#pad'),mode=$('#touchMode')
 const clear=makeTouchPad(root)
 const coarse=matchMedia('(any-pointer: coarse), (max-width: 900px)')
 try{mode.selectedIndex=Number(localStorage.getItem('tron-touch'))||0}catch{}
 mode.onchange=()=>{try{localStorage.setItem('tron-touch',mode.selectedIndex)}catch{}}
 const icons={
  Home:'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',
  Pause:'M8 5v14M16 5v14',
  Resume:'M6 4l13 8-13 8Z',
  View:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  Rematch:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  Left:'M19 12H5m7-7-7 7 7 7',
  Right:'M5 12h14m-7-7 7 7-7 7',
  Brake:'M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 9v3m0 3h.01',
  Accelerate:'M14 2 4 14h7l-1 8 10-13h-7Z',
  Boost:'M9.5 2h5M12 2v3M10 5h4v2q3 1 3 4v9q0 2-2 2H9q-2 0-2-2v-9q0-3 3-4ZM10 16l2-2 2 2M10 12l2-2 2 2',
  Jump:'M12 16V3m-7 7 7-7 7 7M4 21h16'
 }
 const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'
 const button=(attr,name)=>'<button '+attr+' aria-label="'+name+'">'+icon(name)+'</button>'
 root.querySelector('.padTools').innerHTML=button('data-cmd="KeyM"','Home')+
  button('data-cmd="Escape" id="pauseTouch"','Pause')+button('data-cmd="KeyC" class="single"','View')+
  button('data-cmd="Enter" id="againTouch"','Rematch')
 const hold=(code,name)=>button('data-hold="'+code+'"',name)
 $('#pads').innerHTML=bindings.map(([left,right,gas,brake,boost,jump],i)=>
  '<div class="hands" aria-label="Player '+(i+1)+'"><div class="hand steer">'+
  hold(left,'Left')+hold(right,'Right')+'</div><div class="hand action">'+
  hold(boost,'Boost')+hold(jump,'Jump')+hold(brake,'Brake')+hold(gas,'Accelerate')+'</div></div>').join('')
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',clear)
 let previous=''
 syncPad=()=>{
  const enabled=mode.selectedIndex===1||(mode.selectedIndex===0&&coarse.matches)
  const visible=enabled&&!controls.open&&state!=='ready'
  const split=!!duel&&!stream
  const ended=!!duel&&duel.end!==null
  const active=state==='playing'||(!!duel&&!ended&&(!paused||!!stream))
  const signature=[visible,split,ended,active,state,paused,!!stream].join('/')
  if(signature===previous)return
  previous=signature
  clear()
  root.hidden=!visible
  root.className=duel?(split?'dual':'remote'):'solo'
  $('#pads').hidden=!active
  $('#pauseTouch').hidden=!!stream||ended||(!duel&&state!=='playing')
  const label=paused&&duel?'Resume':'Pause'
  $('#pauseTouch').setAttribute('aria-label',label)
  $('#pauseTouch').innerHTML=icon(label)
  $('#againTouch').hidden=!ended||!!(stream&&paused)
  root.querySelector('[data-cmd="KeyC"]').hidden=!active||!!duel
 }
}
