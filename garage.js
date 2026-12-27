const storageKey='neon-rift-v5'
let profile={music:24,effects:55,quality:1,awards:{},scores:{}}
try{Object.assign(profile,JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{}
function persist(){
 try{localStorage.setItem(storageKey,JSON.stringify(profile))}
 catch{$('#storage').textContent='Storage unavailable · This session only'}
}
const awards=[
 ['First light','Collect a gold ring'],
 ['Ring runner','Collect five rings in a run'],
 ['Unbroken','Win a solo round'],
 ['Circuit breaker','Complete the time trial'],
 ['Endurance','Clear all four waves'],
 ['Head to head','Finish a multiplayer duel']
]
function unlock(id){
 if(profile.awards[id])return
 profile.awards[id]=true
 $('#toast').textContent='Unlocked · '+awards[id][0]
 $('#toast').hidden=false
 clearTimeout(unlock.timer)
 unlock.timer=setTimeout(()=>$('#toast').hidden=true,3200)
 persist()
}
function recordResult(){
 const mode=match.mode,arena=layouts.indexOf(match.walls)
 if(state==='won')unlock(2)
 if(state==='won'&&match.trial)unlock(3)
 if(state==='won'&&match.waves)unlock(4)
 if(match.free||(match.trial&&state!=='won'))return
 const key=[mode,arena,match.level].join('-')
 const list=profile.scores[key]||[]
 list.push({value:match.trial?r.time:match.points,won:state==='won',date:new Date().toLocaleDateString()})
 profile.scores[key]=list.sort((a,b)=>match.trial?a.value-b.value:b.value-a.value).slice(0,5)
 persist()
}
function records(){
 const panel=$('#results')
 panel.replaceChildren()
 const line=(left,right,active)=>{
  const row=document.createElement('div'),label=document.createElement('span')
  row.className=active?'lit':''
  label.textContent=left
  row.append(label,document.createTextNode(right))
  panel.append(row)
 }
 const mode=$('#mode').selectedIndex,arena=$('#arena').selectedIndex
 const level=mode<2?$('#level').selectedIndex:mode===3||mode===4?0:2
 const list=profile.scores[[mode,arena,level].join('-')]||[]
 line($('#mode').value,$('#arena').value,true)
 if(!list.length)line(mode===4?'Free Ride is unranked':'No runs recorded yet','')
 list.forEach((v,i)=>line((i+1)+'.  '+v.date+(v.won?'  WIN':''),mode===3?v.value.toFixed(2)+' s':v.value+' pts',v.won))
 line('ACHIEVEMENTS',Object.keys(profile.awards).length+' / '+awards.length,true)
 awards.forEach(([name,goal],i)=>line((profile.awards[i]?'✓ ':'○ ')+name,goal,profile.awards[i]))
}
function quality(){
 const scale=[.6,.82,1][profile.quality]
 beauty.setSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale))
 pixel.set(1/beauty.width,1/beauty.height)
 reflection.setSize(...[[256,144],[512,288],[800,450]][profile.quality])
 composite.uniforms.bloom.value=[0,.72,1][profile.quality]
}
const oldResize=onresize
onresize=()=>{oldResize();quality()}
quality()
const soundtrack=new Audio('pulse.wav')
soundtrack.loop=true
const cues=Array.from({length:5},()=>new Audio('cues.wav'))
function volumes(){
 soundtrack.volume=profile.music/100
 for(const clip of cues)clip.volume=profile.effects/100
}
function cue(n){
 const clip=cues[n]
 if(!clip.volume||clip.readyState<1)return
 clearTimeout(clip.timer)
 clip.preservesPitch=false
 clip.playbackRate=[1.9,1.4,.7,1,1.12][n]
 clip.currentTime=[.72,.43,.09,0,.29][n]
 clip.play().catch(()=>{})
 clip.timer=setTimeout(()=>clip.pause(),[105,275,510,1800,870][n])
}
function startAudio(){
 if(soundtrack.paused&&profile.music&&!document.hidden)soundtrack.play().catch(()=>{})
}
volumes()
document.addEventListener('pointerdown',startAudio)
document.addEventListener('keydown',startAudio)
document.addEventListener('visibilitychange',()=>document.hidden?soundtrack.pause():startAudio())
for(const id of ['music','effects']){
 const slider=$('#'+id+'Level')
 slider.value=profile[id]
 slider.oninput=()=>{
  profile[id]=Number(slider.value);volumes();persist()
  if(id==='music')startAudio()
 }
 if(id==='effects')slider.onchange=()=>cue(0)
}
$('#quality').selectedIndex=profile.quality
$('#quality').onchange=()=>{profile.quality=$('#quality').selectedIndex;quality();persist()}
$('#settings').onclick=()=>{records();$('#garage').showModal()}
const gameKey=onkeydown
onkeydown=e=>{if(!$('#garage').open)gameKey(e)}
