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

const Audio=class {play(){return Promise.resolve()}}
const localStorage={getItem(){},setItem(k,v){this.saved=JSON.parse(v)}}
document.addEventListener=()=>{}
eval(scripts+'\n'+fs.readFileSync('garage.js','utf8')+`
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
clearTimeout(unlock.timer)
console.log('Score ranking, achievements and graphics settings passed')
`)
