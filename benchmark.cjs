const fs=require('fs')
const setup=fs.readFileSync('test-split.cjs','utf8').split('eval(scripts')[0]
eval(setup+`
eval(scripts+\x60
for(let i=0;i<3;i++){
 r=new Ride();match=new Match(r,3,i);state='playing';countdown=0
 renderRide(r,null,.016)
 let meshes=0
 scene.traverseVisible(m=>{if(m.isMesh)meshes++})
 const start=performance.now()
 for(let n=0;n<300;n++){renderRide(r,null,.016);scene.updateMatrixWorld()}
 console.log('Arena',i,'visible mesh objects',meshes,'300 CPU scene updates ms',Math.round(performance.now()-start))
}
\x60)
`)
