const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('./three.min.js')
const innerWidth=1280,innerHeight=720,requestAnimationFrame=()=>{}
const elements=new Map()
const document={body:{append(){}},createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})}),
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
eval(scripts+`
const eventsByName={}
const releaseTouches=makeTouchPad({addEventListener:(name,fn)=>eventsByName[name]=fn})
const pressTouch=(id,code)=>eventsByName.pointerdown({button:0,pointerId:id,preventDefault(){},target:{closest(){return {dataset:{hold:code},classList:{add(){},remove(){}},setPointerCapture(){}}}}})
play(true);countdown=0
pressTouch(1,'KeyA');pressTouch(2,'ShiftLeft');pressTouch(3,'Space')
eventsByName.pointerup({pointerId:3})
match.step(.01,keys)
assert(r.turn<0&&r.boost&&r.height>0)
eventsByName.pointercancel({pointerId:1})
assert(!keys.KeyA&&keys.ShiftLeft)
eventsByName.lostpointercapture({pointerId:2})
assert(!keys.ShiftLeft)
releaseTouches()
onkeydown({code:'KeyM'})
console.log('Touch steering, boost, quick jump and independent release passed')
for(let arena=0;arena<3;arena++){
 $('#arena').selectedIndex=arena
 $('#name1').value='Test';$('#name2').value='Guest'
 $('#color1').value='#44ffff';$('#color2').value='#ff7733'
 $('#multi').onclick()
 $('#rivalCharacter').selectedIndex=2
 $('#local').onclick()
 assert.equal(rivals[0].model.userData.characterIndex,2)
 assert.equal(state,'versus')
 duel.tick=0
 pressTouch(1,'KeyA');pressTouch(2,'ArrowRight')
 views=0;versus(.04)
 assert.equal(views,2)
 assert(duel.riders[0].turn<0&&duel.riders[1].turn>0)
 releaseTouches();duel.riders[0].x=79.5
 versus(.04)
 assert.equal(duel.end,1)
 onkeydown({code:'Enter',preventDefault(){}})
 assert.equal(duel.end,null)
 assert.equal(duel.scores[1],1)
 onkeydown({code:'KeyM'})
 assert.equal(state,'ready')
 assert.equal(cam.aspect,innerWidth/innerHeight)
}
console.log('Split-screen input, two views, rematch and menu passed')
`)
