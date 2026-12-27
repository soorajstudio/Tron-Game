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
const scripts=['ride.js','match.js','duel.js','game.js','multiplayer.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
eval(scripts+`
for(let arena=0;arena<3;arena++){
 $('#arena').selectedIndex=arena
 $('#name1').value='Test';$('#name2').value='Guest'
 $('#color1').value='#44ffff';$('#color2').value='#ff7733'
 $('#multi').onclick()
 $('#local').onclick()
 assert.equal(state,'versus')
 duel.tick=0
 held={KeyA:true,ArrowRight:true}
 views=0;versus(.04)
 assert.equal(views,2)
 assert(duel.riders[0].turn<0&&duel.riders[1].turn>0)
 duel.riders[0].x=79.5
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
