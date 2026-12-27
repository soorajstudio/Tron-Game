class Ride {
 constructor(){
  this.laser=true;this.segment=0;this.shield=0;this.slip=0
  this.layout=[];this.floor=0
  this.x=this.z=this.angle=this.turn=this.height=this.vy=this.score=0
  this.speed=17; this.energy=100; this.trail=[]; this.time=0
  this.target={x:0,z:-38,floor:0}
 }
 step(dt,k,pace){
  this.time+=dt
  this.turn+=((+!!(k.KeyD||k.ArrowRight)-!!(k.KeyA||k.ArrowLeft))-this.turn)*(1-Math.exp(-12*dt))
  this.drift=!!k.KeyF&&Math.abs(this.turn)>.1
  this.slip+=((this.drift?this.turn*.46:0)-this.slip)*(1-Math.exp(-8*dt))
  this.angle+=this.turn*(this.drift?3.4:2.1)*dt
  this.shield=Math.max(0,this.shield-dt)
  if(k.KeyE&&!this.shield&&this.energy>=40){this.shield=1.5;this.energy-=40;k.KeyE=false}
  this.boost=(k.ShiftLeft||k.ShiftRight)&&this.energy>1
  this.energy=Math.max(0,Math.min(100,this.energy+dt*(this.boost?-35:12)))
  this.speed+=((pace??(this.boost?42:(k.KeyS||k.ArrowDown)?9:(k.KeyW||k.ArrowUp)?29:17))-this.speed)*(1-Math.exp(-4*dt))
  if(k.Space&&!this.height){this.vy=12;k.Space=false}
  this.vy-=26*dt; this.height=Math.max(0,this.height+this.vy*dt)
  this.x+=Math.sin(this.angle-this.slip)*this.speed*dt
  this.z-=Math.cos(this.angle-this.slip)*this.speed*dt
  if(this.free&&Math.max(Math.abs(this.x),Math.abs(this.z))>=79){
   this.x=Math.max(-78.9,Math.min(78.9,this.x))
   this.z=Math.max(-78.9,Math.min(78.9,this.z))
   this.angle=Math.atan2(-this.x,this.z);this.slip=0
  }
  const y=surface(this.layout,this.x,this.z,this.floor)
  if(this.floor-y>.8){this.height+=this.floor-y;this.vy=Math.max(0,this.vy)}
  if(y===topY&&this.floor>0&&this.floor<topY&&this.speed>25&&!this.height){
   this.vy=10;this.height=.01
  }
  this.floor=y
  const dist=p=>Math.hypot(this.x-p.x,this.z-p.z)
  if(Math.max(Math.abs(this.x),Math.abs(this.z))>=79)return 'Arena boundary'
  if(!this.free&&!this.shield&&this.height<1.2&&this.trail.some(p=>this.time-p.t>.35&&contact(this,p,.95)))return 'Energy trail'
  if(this.laser&&(!this.trail.length||this.trail.at(-1).segment!==this.segment||dist(this.trail.at(-1))>.45))this.trail.push({segment:this.segment,x:this.x,z:this.z,floor:this.floor,t:this.time})
  while(this.trail.length&&this.time-this.trail[0].t>10)this.trail.shift()
  if(!this.free&&!pace&&Math.abs(this.floor-(this.target.floor||0))<2&&dist(this.target)<4){
   this.score++
   do{this.target={x:Math.random()*114-57,z:Math.random()*114-57}}while(dist(this.target)<35)
  }
 }
}


