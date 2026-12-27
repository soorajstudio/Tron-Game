class Duel{
 constructor(arena){
  this.arena=arena
  this.scores=[0,0]
  this.reset()
 }
 reset(){
  this.end=null
  this.tick=-90
  this.riders=[1,-1].map(sign=>{
   const b=new Ride()
   b.layout=layouts[this.arena]
   b.x=sign*18;b.z=sign*48;b.angle=sign===1?0:Math.PI
   b.target={x:999,z:999}
   return b
  })
 }
 advance(inputs){
  if(this.end!==null)return
  if(++this.tick<=0)return
  const keys=inputs.map(mask=>({KeyA:mask&1,KeyD:mask&2,KeyW:mask&4,KeyS:mask&8,ShiftLeft:mask&16,Space:mask&32,KeyF:mask&64}))
  for(let i=0;i<4;i++){
   const lost=this.riders.map((b,j)=>!!b.step(1/120,keys[j]))
   const [a,b]=this.riders
   if(near(a.x,a.z,b,1.55)&&Math.abs(a.floor+a.height-b.floor-b.height)<1.35)lost.fill(true)
   this.riders.forEach((p,j)=>{
    if(this.riders[1-j].trail.some(t=>contact(p,t,1)))lost[j]=true
   })
   if(lost.some(Boolean)){
    this.end=lost[0]===lost[1]?-1:lost[0]?1:0
    if(this.end>=0)this.scores[this.end]++
    return
   }
  }
 }
}
