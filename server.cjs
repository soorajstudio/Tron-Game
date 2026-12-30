const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto')
const path=require('node:path')
const files=['workshop.png','index.html','cockpit.css','three.min.js','ride.js','match.js','riders.js','echo.js','riders-ember.js','echo-ember.js','cast.js','ember.js','cycle.js','game.js','duel.js','multiplayer.js','garage.js','pulse.wav','cues.wav']
for(const name of fs.readdirSync(path.join(__dirname,'rider-maps'))){
 if(/^\d+-\d+\.webp$/.test(name))files.push('rider-maps/'+name)
}
const rooms=new Map()
function send(p,data){
 p.res.write('data: '+JSON.stringify(data)+'\n\n')
}
function close(room){
 if(!rooms.delete(room.code))return
 clearInterval(room.timer)
 for(const p of room.players){send(p,{left:true});p.res.end()}
}
function start(room){
 room.players.forEach(p=>{p.ready=false;p.mask=0})
 room.set.reset()
 const roster=room.players.map(p=>({name:p.name,color:p.color,character:p.character,chassis:p.chassis}))
 room.players.forEach((p,i)=>send(p,{start:true,index:i,roster,arena:room.arena}))
 room.timer=setInterval(()=>{
  const inputs=room.players.map(p=>p.mask)
  room.set.advance(inputs)
  for(const p of room.players)send(p,{inputs,end:room.set.end,scores:room.set.scores})
  if(room.set.end!==null)clearInterval(room.timer)
 },1000/30)
}
// Load only the bundled game sources, sharing identical physics with the browser.
const Duel=require('node:vm').runInNewContext(['ride.js','match.js','duel.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+'\nDuel')
const server=http.createServer((req,res)=>{
 const url=new URL('http://localhost'+req.url),q=url.searchParams
 res.setHeader('Cache-Control','no-store')
 if(req.headers.origin&&![`http://${req.headers.host}`,`https://${req.headers.host}`].includes(req.headers.origin)){
  res.writeHead(403);return res.end()
 }
 if(url.pathname==='/events'&&req.method==='GET'){
  res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
  const code=q.get('code')
  let room=rooms.get(code)
  const p={res,chassis:q.get('chassis')==='1'?1:0,character:q.get('character')==='8'?4:/^(?:[0-79]|10)$/.test(q.get('character'))?Number(q.get('character')):0,token:crypto.randomUUID(),mask:0,name:(q.get('name')||'Rider').slice(0,14),color:/^#[a-f0-9]{6}$/i.test(q.get('color'))?q.get('color'):'#44ffff'}
  if(!code&&rooms.size<64){
   let id
   do{id=crypto.randomBytes(4).toString('hex').toUpperCase()}while(rooms.has(id))
   const arena=[0,1,2].includes(Number(q.get('arena')))?Number(q.get('arena')):0
   room={code:id,arena,players:[],set:new Duel(arena)}
   rooms.set(id,room)
  }
  if(!room||room.players.length>=2){send(p,{error:'Room unavailable or full'});return res.end()}
  room.players.push(p)
  res.on('close',()=>close(room))
  send(p,{code:room.code,token:p.token})
  if(room.players.length===2)start(room)
  return
 }
 if(url.pathname==='/input'&&req.method==='POST'){
  const room=rooms.get(q.get('code')),p=room?.players.find(p=>p.token===req.headers.authorization)
  if(!p){res.writeHead(403);return res.end()}
  if(q.has('again')&&room.set.end!==null){
   p.ready=true
   if(room.players.every(x=>x.ready))start(room)
  }else p.mask=Number(q.get('mask'))&127
  res.writeHead(204);return res.end()
 }
 const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
 if(!files.includes(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':file.endsWith('.wav')?'audio/wav':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8')
 res.end(fs.readFileSync(path.join(__dirname,file)))
})
module.exports=server
if(require.main===module)server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Tron 333 listening on',server.address()))
