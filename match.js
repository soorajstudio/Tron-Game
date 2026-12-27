// Each deck has two open approaches running along Z.
const layouts=[[],[{x:0,w:104,ramp:22}],[{x:-30,w:40,ramp:16},{x:30,w:40,ramp:16}]]
const topY=9
function rampY(d){
 const t=Math.min(1,Math.max(0,(58-d)/30))
 return topY*t*t*(3-2*t)
}
function pitch(b){
 const d=Math.abs(b.z)
 return b.floor>0&&b.floor<topY?Math.atan((rampY(d-.5)-rampY(d+.5))*Math.sign(b.z)*Math.cos(b.angle)):0
}
function surface(layout,x,z,previous){
 const d=Math.abs(z)
 for(const deck of layout){
  const offset=Math.abs(x-deck.x)
  if(d<=28 && offset<=deck.w/2 && previous>8)return topY
  if(d>28 && d<=58 && offset<=deck.ramp/2){
   const y=rampY(d)
   if(Math.abs(previous-y)<.8)return y
  }
 }
 return 0
}
function blocked(x,z,layout,pad=1){
 return Math.max(Math.abs(x),Math.abs(z))>=80-pad||
 layout.some(d=>Math.abs(x-d.x)<d.ramp/2+pad&&Math.abs(z)>28-pad&&Math.abs(z)<58+pad)
}
function contact(b,t,radius){
 return Math.abs(b.floor+b.height-(t.floor||0))<1.2&&near(b.x,b.z,t,radius)
}
function near(x,z,p,radius){
 return (x-p.x)**2+(z-p.z)**2<radius**2
}
class Match{
 constructor(player,level,arena,lastRider=false){
  this.mode=Number(lastRider)
  this.team=this.mode===2
  this.trial=this.mode===3
  this.free=this.mode===4
  this.waves=this.mode===5
  this.wave=1
  if(this.trial||this.free)level=0
  if(this.team||this.waves)level=2
  this.duel=(this.mode===1&&level>0)||this.team
  this.course=[[0,-65],[52,-56],[64,0],[52,56],[0,65],[-52,56],[-64,0],[-52,-56]]
  if(this.free)player.free=true
  this.debris=[]
  this.player=player;this.level=level;this.walls=layouts[arena]
  player.layout=this.walls;player.floor=arena===1?topY:0
  player.target={x:0,z:arena===1?-65:-38,floor:0}
  if(this.trial)player.target={x:0,z:-65,floor:0}
  const count=this.team?3:this.waves?4:[0,1,2,4][level]
  this.bots=Array.from({length:count},(_,i)=>{
   const b=new Ride()
   b.layout=this.walls
   if(this.waves&&i>0)b.down=i*20
   b.x=i%2?48:-48;b.z=i<2?-22:48
   b.angle=Math.atan2(-b.x,b.z);b.next=0;b.id=i
   return b
  })
  this.all=[player,...this.bots]
 }
 friendly(a,b){
  return this.team&&a!==b&&((a===this.player||a.id===0)===(b===this.player||b.id===0))
 }
 get status(){
  const p=this.player
  if(this.free)return 'FREE RIDE'
  if(this.trial)return p.time.toFixed(2)+'s · '+p.score+'/8'
  if(this.team)return 'BLUE '+(this.bots[0].down?1:2)+' · ORANGE '+this.bots.slice(1).filter(b=>!b.down).length
  if(this.waves)return 'WAVE '+this.wave+'/4 · '+Math.max(0,80-Math.floor(p.time))+'s'
  return this.duel?(1+this.bots.filter(b=>!b.down).length)+' RIDERS':this.level?Math.max(0,60-Math.floor(p.time))+'s':'SOLO'
 }
 get points(){return Math.floor(this.player.time)*10+this.player.score*100}
 steer(b){
  const p=this.team&&b.id===0?this.bots.slice(1).find(o=>!o.down)||this.player:this.player
  const aim=Math.atan2(p.x+Math.sin(p.angle)*10-b.x,b.z-p.z+Math.cos(p.angle)*10)
  let best=-Infinity
  for(const turn of [0,-1,1]){
   let x=b.x,z=b.z,a=b.angle,value=0,y=b.floor
   for(let i=0;i<13;i++){
    if(i<6)a+=turn*.18
    x+=Math.sin(a)*b.speed*.085;z-=Math.cos(a)*b.speed*.085
    y=surface(this.walls,x,z,y)
    if(Math.max(Math.abs(x),Math.abs(z))>77||this.all.some(o=>!this.friendly(b,o)&&o.trail.some(t=>Math.abs(y-(t.floor||0))<1.2&&near(x,z,t,1.8)&&(o!==b||b.time-t.t>.4))))break
    value++
   }
   value+=Math.cos(a-aim)*this.level*.7+Math.random()*.32
   if(value>best){best=value;b.input={KeyA:turn<0,KeyD:turn>0}}
  }
  b.next=p.time+.28-.045*this.level
 }
 step(dt,keys){
  const p=this.player,old=p.score
  const hit=p.step(dt,keys)
  if(hit)return hit

  if(this.waves)this.wave=Math.min(4,1+Math.floor(p.time/20))
  if(this.trial&&old!==p.score){
   if(p.score===this.course.length)return 'Course complete'
   const [x,z]=this.course[p.score]
   p.target={x,z,floor:0}
  }else if(old!==p.score){
   while(blocked(p.target.x,p.target.z,this.walls,6)||near(p.x,p.z,p.target,35)){
    p.target={x:Math.random()*114-57,z:Math.random()*114-57}
   }
   const deck=this.walls.find(d=>Math.abs(p.target.x-d.x)<d.w/2-4&&Math.abs(p.target.z)<24)
   p.target.floor=deck&&Math.random()<.65?topY:0
  }
  for(const b of this.bots){
   if(b.down){
    if(this.duel||p.time<b.down)continue
    const x=Math.random()*130-65,z=Math.random()*130-65
    if(blocked(x,z,this.walls,9)||this.all.some(o=>near(x,z,o,25)||o.trail.some(t=>near(x,z,t,6))))continue
    Object.assign(b,new Ride(),{x,z,angle:Math.atan2(-x,z),layout:this.walls,down:0,next:0})
   }
   if(p.time>=b.next)this.steer(b)
   const crash=b.step(dt,b.input,this.waves?13+this.wave*2:12+this.level*3)
   if(!this.friendly(p,b)&&p.height<1.2&&(contact(p,b,1.65)||(!p.shield&&b.trail.some(t=>contact(p,t,1)))))return 'Rival '+(b.id+1)
   if(crash||this.all.some(o=>o!==b&&!this.friendly(o,b)&&o.trail.some(t=>contact(b,t,1)))){
    this.debris.push({x:b.x,y:b.floor+b.height,z:b.z,id:b.id})
    b.down=this.duel?Infinity:p.time+3;b.trail=[]
   }
  }
  if(this.waves)return p.time>=80?'Waves cleared':undefined
  if(this.team)return this.bots.slice(1).every(b=>b.down)?'Blue team wins':undefined
  if(this.duel){
   if(this.bots.every(b=>b.down))return 'Last rider standing'
   return
  }
  if(this.level&&p.time>=60)return 'Survived'
 }
}
