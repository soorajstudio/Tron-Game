const assert=require('node:assert/strict')
const server=require('./server.cjs')
const {once}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
async function run(){
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const base='http://127.0.0.1:'+server.address().port
 assert.equal((await fetch(base+'/recovery.log')).status,404)
 assert.equal((await fetch(base+'/multiplayer.js')).status,200)
 const map=await fetch(base+'/rider-maps/0-0.webp')
 assert.equal(map.headers.get('content-type'),'image/webp')
 assert.equal(Buffer.from(await map.arrayBuffer()).toString('ascii',8,12),'WEBP')
 for(const asset of ['pulse.wav','cues.wav']){
  const response=await fetch(base+'/'+asset)
  assert.equal(response.headers.get('content-type'),'audio/wav')
  const data=Buffer.from(await response.arrayBuffer())
  assert.equal(data.toString('ascii',0,4),'RIFF')
  assert.equal(data.toString('ascii',8,12),'WAVE')
  assert(data.subarray(44).some(x=>x!==0))
 }
 async function join(code='',character=10,chassis=1){
  const controller=new AbortController()
  const response=await fetch(base+'/events?name=Test&arena=1&chassis='+chassis+'&character='+character+'&code='+code,{signal:controller.signal})
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
  let rest=''
  async function next(){
   while(!rest.includes('\n\n')){
    const {value,done}=await reader.read()
    assert(!done)
    rest+=value
   }
   const idx=rest.indexOf('\n\n'),msg=JSON.parse(rest.slice(6,idx))
   rest=rest.slice(idx+2)
   return msg
  }
  const info=await next()
  return {...info,next,controller,send:arg=>fetch(base+'/input?code='+info.code+'&'+arg,{method:'POST',headers:{Authorization:info.token}})}
 }
 const a=await join(),b=await join(a.code,1,4)
 const start=await a.next()
 assert.equal(start.index,0)
 assert.deepEqual(start.roster.map(p=>p.character),[10,1])
 assert.deepEqual(start.roster.map(p=>p.chassis),[1,0])
 assert.equal((await b.next()).index,1)
 assert((await join(a.code)).error)
 assert.equal((await a.send('mask=16')).status,204)
 let result
 do{
  result=await a.next()
  assert.deepEqual(result,await b.next())
 }while(result.end===null)
 assert.equal(result.end,1)
 assert.deepEqual(result.scores,[0,1])
 await a.send('again=1');await b.send('again=1')
 assert((await a.next()).start&&(await b.next()).start)
 b.controller.abort()
 while(!(await a.next()).left)await delay(1)
 a.controller.abort()
 console.log('Private room, capacity, input, winner, rematch and departure passed')
}
const timer=setTimeout(()=>process.exit(1),18000)
run().then(()=>{clearTimeout(timer);server.close();server.closeAllConnections()}).catch(e=>{console.error(e);process.exit(1)})
