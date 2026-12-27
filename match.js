const layouts=[
 [],
 [[-28,0,8,52],[28,0,8,52],[0,44,38,6],[0,-52,38,6]],
 [-36,0,36].flatMap(x=>[-32,32].map(z=>[x||16,z,11,11])).concat([[-13,4,10,10],[46,0,10,10]])
]
function blocked(x,z,walls,pad=1){
 return Math.max(Math.abs(x),Math.abs(z))>=80-pad||
 walls.some(([a,b,w,d])=>Math.abs(x-a)<w/2+pad&&Math.abs(z-b)<d/2+pad)
}
function near(x,z,p,radius){
 return (x-p.x)**2+(z-p.z)**2<radius**2
}
class Match{
 constructor(player,level,arena){
  this.player=player;this.level=level;this.walls=layouts[arena]
  this.bots=Array.from({length:[0,1,2,4][level]},(_,i)=>{
   const b=new Ride()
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
   let x=b.x,z=b.z,a=b.angle,value=0
   for(let i=0;i<13;i++){
    if(i<6)a+=turn*.18
    x+=Math.sin(a)*b.speed*.085;z-=Math.cos(a)*b.speed*.085
    if(blocked(x,z,this.walls,3)||this.all.some(o=>o.trail.some(t=>near(x,z,t,1.8)&&(o!==b||b.time-t.t>.4))))break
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
  if(blocked(p.x,p.z,this.walls))return 'Barrier'
  if(old!==p.score){
   while(blocked(p.target.x,p.target.z,this.walls,6)||near(p.x,p.z,p.target,35)){
    p.target={x:Math.random()*114-57,z:Math.random()*114-57}
   }
  }
  for(const b of this.bots){
   if(b.down){
    if(p.time<b.down)continue
    const x=Math.random()*130-65,z=Math.random()*130-65
    if(blocked(x,z,this.walls,9)||this.all.some(o=>near(x,z,o,25)||o.trail.some(t=>near(x,z,t,6))))continue
    Object.assign(b,new Ride(),{x,z,angle:Math.atan2(-x,z),down:0,next:0})
   }
   if(p.time>=b.next)this.steer(b)
   const crash=b.step(dt,b.input,12+this.level*3)
   if(p.height<1.2&&(near(p.x,p.z,b,1.65)||b.trail.some(t=>near(p.x,p.z,t,1))))return 'Rival '+(b.id+1)
   if(crash||blocked(b.x,b.z,this.walls)||this.all.some(o=>o!==b&&o.trail.some(t=>near(b.x,b.z,t,1)))){
    b.down=p.time+3;b.trail=[]
   }
  }
  if(this.level&&p.time>=60)return 'Survived'
 }
}
