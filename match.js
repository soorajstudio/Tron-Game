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
  this.duel=lastRider&&level>0
  this.debris=[]
  this.player=player;this.level=level;this.walls=layouts[arena]
  player.layout=this.walls;player.floor=arena===1?topY:0
  player.target={x:0,z:arena===1?-65:-38,floor:0}
  this.bots=Array.from({length:[0,1,2,4][level]},(_,i)=>{
   const b=new Ride()
   b.layout=this.walls
   b.x=i%2?48:-48;b.z=i<2?-22:48
   b.angle=Math.atan2(-b.x,b.z);b.next=0;b.id=i
   return b
  })
  this.all=[player,...this.bots]
 }
 get points(){return Math.floor(this.player.time)*10+this.player.score*100}
 steer(b){
  const p=this.player
  const aim=Math.atan2(p.x+Math.sin(p.angle)*10-b.x,b.z-p.z+Math.cos(p.angle)*10)
  let best=-Infinity
  for(const turn of [0,-1,1]){
   let x=b.x,z=b.z,a=b.angle,value=0,y=b.floor
   for(let i=0;i<13;i++){
    if(i<6)a+=turn*.18
    x+=Math.sin(a)*b.speed*.085;z-=Math.cos(a)*b.speed*.085
    y=surface(this.walls,x,z,y)
    if(Math.max(Math.abs(x),Math.abs(z))>77||this.all.some(o=>o.trail.some(t=>Math.abs(y-(t.floor||0))<1.2&&near(x,z,t,1.8)&&(o!==b||b.time-t.t>.4))))break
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

  if(old!==p.score){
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
   const crash=b.step(dt,b.input,12+this.level*3)
   if(p.height<1.2&&(contact(p,b,1.65)||(!p.shield&&b.trail.some(t=>contact(p,t,1)))))return 'Rival '+(b.id+1)
   if(crash||this.all.some(o=>o!==b&&o.trail.some(t=>contact(b,t,1)))){
    this.debris.push({x:b.x,y:b.floor+b.height,z:b.z,id:b.id})
    b.down=this.duel?Infinity:p.time+3;b.trail=[]
   }
  }
  if(this.duel){
   if(this.bots.every(b=>b.down))return 'Last rider standing'
   return
  }
  if(this.level&&p.time>=60)return 'Survived'
 }
}
