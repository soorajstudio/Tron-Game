class Ride {
 constructor(){
  this.layout=[];this.floor=0
  this.x=this.z=this.angle=this.turn=this.height=this.vy=this.score=0
  this.speed=17; this.energy=100; this.trail=[]; this.time=0
  this.target={x:0,z:-38,floor:0}
 }
 step(dt,k,pace){
  this.time+=dt
  this.turn+=((+!!(k.KeyD||k.ArrowRight)-!!(k.KeyA||k.ArrowLeft))-this.turn)*(1-Math.exp(-12*dt))
  this.angle+=this.turn*2.1*dt
  this.boost=(k.ShiftLeft||k.ShiftRight)&&this.energy>1
  this.energy=Math.max(0,Math.min(100,this.energy+dt*(this.boost?-35:12)))
  this.speed+=((pace??(this.boost?42:(k.KeyS||k.ArrowDown)?9:(k.KeyW||k.ArrowUp)?29:17))-this.speed)*(1-Math.exp(-4*dt))
  if(k.Space&&!this.height){this.vy=12;k.Space=false}
  this.vy-=26*dt; this.height=Math.max(0,this.height+this.vy*dt)
  this.x+=Math.sin(this.angle)*this.speed*dt
  this.z-=Math.cos(this.angle)*this.speed*dt
  const y=surface(this.layout,this.x,this.z,this.floor)
  if(this.floor-y>.8){this.height+=this.floor-y;this.vy=Math.max(0,this.vy)}
  this.floor=y
  const dist=p=>Math.hypot(this.x-p.x,this.z-p.z)
  if(Math.max(Math.abs(this.x),Math.abs(this.z))>=79)return 'Arena boundary'
  if(this.height<1.2&&this.trail.some(p=>this.time-p.t>.35&&contact(this,p,.95)))return 'Energy trail'
  if(!this.trail.length||dist(this.trail.at(-1))>.45)this.trail.push({x:this.x,z:this.z,floor:this.floor,t:this.time})
  while(this.time-this.trail[0].t>10)this.trail.shift()
  if(!pace&&Math.abs(this.floor-(this.target.floor||0))<2&&dist(this.target)<4){
   this.score++
   do{this.target={x:Math.random()*114-57,z:Math.random()*114-57}}while(dist(this.target)<35)
  }
 }
}


