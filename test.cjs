const THREE=require('./three.min.js'),fs=require('fs'),assert=require('assert')
const innerWidth=1280,innerHeight=720,requestAnimationFrame=()=>{}
const element={style:{},getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})}
const help={blur(){}}
const dialog={open:false,showModal(){this.open=true},close(){this.open=false;this.onclose()}}
const document={body:{append(){}},createElement:()=>element,querySelector:q=>q==='#help'?help:q==='#controls'?dialog:element}
THREE.WebGLRenderer=class {setRenderTarget(){} setSize(){} render(scene,camera){scene.updateMatrixWorld();camera.updateMatrixWorld()}}
eval(fs.readFileSync('ride.js','utf8')+fs.readFileSync('match.js','utf8')+fs.readFileSync('riders.js','utf8')+fs.readFileSync('echo.js','utf8')+'\n'+fs.readFileSync('riders-ember.js','utf8')+'\n'+fs.readFileSync('echo-ember.js','utf8')+fs.readFileSync('cast.js','utf8')+fs.readFileSync('ember.js','utf8')+fs.readFileSync('cycle.js','utf8')+fs.readFileSync('game.js','utf8')+`
draw(0);play();assert.equal(countdown,3);onkeydown({code:"Enter"});onkeydown({code:'KeyC'});draw(0);assert(!frame.visible);onkeydown({code:'KeyC'});draw(0);assert(frame.visible)
for(let i=1;i<150;i++)draw(i*16)
assert.equal(r.score,1)
onkeydown({code:'Escape'});assert.equal(state,'paused')
play();onkeydown({code:'Space'});draw(2400);assert(r.height>0)
for(let i=151;i<320;i++)draw(i*16)
assert.equal(state,'crashed')
const finalTime=r.time,points=match.points
const span=finalTime-tape[0].time
const cameras=[]
for(let n=0;n<4;n++){
 const base=n*(span+.78)
 const lead=replay((base+.1)/.32)
 assert.equal(lead.shot,n%3)
 renderRide(lead.player,lead,.016)
 assert(bike.visible&&lead.player.z>r.z)
 const crash=replay((base+span+.2)/.32)
 renderRide(crash.player,crash,.016)
 cameras.push(cam.position.clone())
 assert(!bike.visible&&sparks[0].visible&&shock.visible&&flare.visible)
 assert.equal(crash.player.z,r.z)
 assert.equal(match.points,points)
 assert.equal(r.time,finalTime)
}
assert(cameras[0].distanceTo(cameras[1])>1&&cameras[1].distanceTo(cameras[2])>1)
assert(cameras[0].distanceTo(cameras[3])<.001)
onkeydown({code:'KeyR'});onkeydown({code:'Enter'});assert.equal(r.score,0);assert.equal(tape.length,1)
console.log('Multi-angle crash replay and retry passed')
keys.KeyD=true
for(let i=320;i<550;i++)draw(i*16)
assert.equal(state,'crashed')
for(const [arrow,key] of [['Left','A'],['Right','D'],['Up','W'],['Down','S']]){
 play(true)
 let blocked=false
 const event={code:'Arrow'+arrow,preventDefault(){blocked=true}}
 onkeydown(event)
 assert(blocked)
 r.step(.008,keys)
 const ref=new Ride()
 ref.step(.008,{['Key'+key]:true})
 assert.deepStrictEqual(r,ref)
 onkeyup(event)
 assert(!keys[event.code])
}
for(let arena=0;arena<3;arena++)for(let level=0;level<4;level++){
 element.selectedIndex=level
 play(true)
 match=new Match(r,level,arena)
 assert.equal(match.bots.length,[0,1,2,4][level])
 for(let j=0;j<120;j++)assert(!match.step(1/120,{}))
 updateRivals()
 if(level){
  r.trail=[];r.time=59.999
  assert.equal(match.step(.005,{}),'Survived')
  assert.equal(match.points,600)
 }
}
r=new Ride();match=new Match(r,1,0)
match.bots[0].trail.push({x:0,z:0,t:0})
assert.equal(match.step(.005,{}),'Rival 1')
r=new Ride();match=new Match(r,0,1);r.x=28
assert.equal(match.step(.005,{}),undefined)
for(const direction of [-1,1]){
 const rider=new Ride()
 const race=new Match(rider,0,1)
 rider.angle=direction===1?Math.PI:0
 assert.equal(rider.floor,9)
 for(let i=0;i<450;i++)assert(!race.step(1/120,{}))
 assert.equal(rider.floor,0)
 rider.trail=[];rider.angle+=Math.PI
 for(let i=0;i<450;i++)assert(!race.step(1/120,{}))
 assert.equal(rider.floor,9)
 assert(!contact(rider,{x:rider.x,z:rider.z,floor:0},1))
}
assert.equal(surface(layouts[1],12,0,0),0)
const player=new Ride(),battle=new Match(player,2,0,true)
player.time=61
battle.bots[0].x=79.8
assert(!battle.step(.005,{}))
assert.equal(battle.bots[0].down,Infinity)
player.time+=4;player.trail=[]
battle.bots[1].z=-79.8
assert.equal(battle.step(.005,{}),'Last rider standing')
assert.equal(battle.debris.length,2)
match=battle;shatter(.01);assert(bursts[0].pieces.visible)
const guard=new Ride(),contest=new Match(guard,1,0,true)
contest.bots[0].trail.push({x:0,z:0,t:0,floor:0})
assert(!contest.step(.005,{KeyE:true}))
assert(guard.energy<61&&guard.shield>1)
guard.x=79.5
assert.equal(contest.step(.005,{}),'Arena boundary')
guard.x=0;guard.z=0
Object.assign(contest.bots[0],{x:0,z:0})
assert.equal(contest.step(.005,{}),'Rival 1')
const rampBike=new Ride()
rampBike.layout=layouts[1];rampBike.z=59
for(let i=0;i<150;i++)rampBike.step(1/120,{KeyW:true})
assert(rampBike.floor===9&&rampBike.height>0)
const slider=new Ride()
slider.step(.1,{KeyF:true,KeyD:true})
assert(slider.drift&&slider.slip>0)
element.selectedIndex=0
play(true)
r.step(.05,{})
onkeydown({code:'KeyL'})
r.step(.2,{})
assert.equal(r.trail.length,1)
onkeydown({code:'KeyL'})
r.step(.05,{})
drawLaser(r.trail)
assert.equal(ribbon.drawRange.count,0)
r.step(.05,{})
drawLaser(r.trail)
assert.equal(ribbon.drawRange.count,6)
for(let arena=0;arena<3;arena++){
 const team=new Match(new Ride(),2,arena,2)
 team.bots[0].trail.push({x:0,z:0,floor:team.player.floor,t:0})
 assert(!team.step(.005,{}))
 team.bots[1].down=Infinity;team.bots[2].down=Infinity
 assert.equal(team.step(.005,{}),'Blue team wins')
 const trial=new Match(new Ride(),2,arena,3)
 for(let i=0;i<8;i++){
  Object.assign(trial.player,trial.player.target)
  assert.equal(trial.step(.005,{}),i===7?'Course complete':undefined)
 }
 const free=new Match(new Ride(),3,arena,4)
 for(let i=0;i<1300;i++)assert(!free.step(.01,{KeyW:true}))
 assert.equal(free.player.score,0)
 const waves=new Match(new Ride(),2,arena,5)
 for(let i=0;i<4;i++){
  waves.player.time=i*20;waves.player.trail=[]
  assert(!waves.step(.005,{}))
  assert.equal(waves.wave,i+1)
 }
 waves.player.time=80;waves.player.trail=[]
 assert.equal(waves.step(.005,{}),'Waves cleared')
}
onkeydown({code:'KeyM'});assert.equal(state,'ready')
play(true)
help.onclick()
assert(dialog.open)
draw(last+50)
assert.equal(r.time,0)
onkeydown({code:'KeyM'})
assert.equal(state,'playing')
dialog.close();onkeydown({code:"Enter"})
draw(last+50)
assert(r.time>0)
play(true)
for(let i=0;i<59;i++)draw(last+50)
assert.equal(r.time,0)
assert(countdown>0)
draw(last+70)
assert(r.time>0&&r.time<.03)
keys.KeyD=true;keys.ShiftLeft=true
draw(last+50)
assert(head.rotation.y<0&&rider.rotation.x<0)
assert.equal(composite.uniforms.rush.value,1)
console.log('Countdown, rider pose and boost passed')
console.log('Controls dialog pause and resume passed')
console.log('Team Battle, Time Trial, Free Ride, Survival Waves and menu passed')
r=new Ride();match=new Match(r,0,0,4);tape.length=0
for(let i=0;i<4800;i++){
 match.step(1/120,{KeyW:true})
 capture()
}
assert(tape.length<70)
assert(tape.at(-1).riders[0].history.points.length<1100)
for(const item of tape){
 const rider=item.riders[0],path=trailAt(rider)
 assert.equal(path.at(-1).t,rider.tail)
 assert.equal(path[0].t,rider.head)
}
const oldFrame=tape.at(-1).riders[0]
r.trail=[];capture(true)
assert(trailAt(oldFrame).length>0)
assert.equal(trailAt(tape.at(-1).riders[0]).length,0)
console.log('40-second replay history, expiry and respawn passed')
console.log('Elimination, shield, drift, launch and laser tests passed')

`)
