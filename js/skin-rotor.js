// Fixed axle with rigid faces. Use flat resting faces to keep pixel labels sharp.
(()=>{
if(!document.getElementById("actions-row"))return
const $r=id=>document.getElementById(id)||(id.startsWith('turn')||id==='pfReverse'?rotor.querySelector('#'+id):null)
const front=$r('actions-row'),well=front.parentElement
const theme=()=>document.documentElement.dataset.case
const rotor=document.createElement('div')
rotor.id='pfRotor'

rotor.insertAdjacentHTML('beforeend',`
<div class="pfWall" aria-hidden="true"><i></i><b></b><i></i></div>
<div class="pfWall pfTop" aria-hidden="true"></div>
<div id="pfReverse" hidden inert role="group" aria-label="Raise controls">
 <button id="turnBack" aria-label="Cancel raise"><svg width="23" height="21" viewBox="0 0 23 21" fill="currentColor" aria-hidden="true"><path d="M7 2h4v4h7v2h3v9H9v-3h9V9H8v4H6v-2H4V9H2V6h2V4h3Z"/></svg></button>

 <div class="fader"><input id="turnRange" aria-label="Raise amount" type="range" step="1"></div>

 <strong id="turnFixed"></strong>
 <button id="turnOK" aria-label="Confirm raise"><svg width="23" height="21" viewBox="0 0 23 21" fill="currentColor" aria-hidden="true"><path d="M2 10h4v2h2v2h2v-3h2V9h2V7h2V5h2V3h4v4h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2H8v-2H6v-2H4v-2H2Z"/></svg></button>
</div>`)
const reverse=$r('pfReverse'),range=$r('turnRange'),original=$r('raise-slider')
const panel=$r('raise-panel'), quick=$r('quick-bets'), trigger=$r('btn-raise')
const presets=document.createElement('div'),price=document.createElement('button')
presets.id='wagerPresets'
price.id='wagerPrice'
price.type='button'
price.setAttribute('aria-expanded','false')
price.hidden=true
function hidePresets(){
 if(presets.isConnected){
  panel.querySelector('.raise-row').before(quick)
  presets.remove()
 }
 price.setAttribute('aria-expanded','false')
}
price.onclick=()=>{
 if(!opened||busy||!quick.childElementCount)return
 if(presets.isConnected)return hidePresets()
 presets.append(quick)
 $r('action-area').append(presets)
 price.setAttribute('aria-expanded','true')
}
quick.addEventListener('click',()=>{hidePresets();sync()})
let opened=false,busy=false,frame=0
function sync(){
 if(!opened)return
 const amount=Number(original.value),min=Number(original.min),max=Number(original.max)
 range.min=min;range.max=max;range.value=amount
 range.style.setProperty('--percent',((amount-min)/(max-min)||0)*100+'%')
 range.setAttribute('aria-valuetext','$'+amount)
 reverse.classList.toggle('fixed',max<=min)
 document.body.classList.toggle('onlyAllIn',max<=min)
 $r('turnFixed').textContent='CONFIRM?'
 $r('turnMinus').disabled=amount<=min
 $r('turnPlus').disabled=amount>=max
 const bounds=wagerBounds(game,pendingHumanPlayer)
 const allIn=bounds&&amount>=bounds.stack+bounds.playerBet
 price.disabled=!quick.childElementCount||max<=min
 if(price.disabled)hidePresets()
 price.textContent=(allIn?'ALL IN':'RAISE TO')+(theme()==='b'?' ':'\n')+'$'+amount+(price.disabled?'':' ▴')
 price.setAttribute('aria-label',price.textContent+(price.disabled?'':', quick bets'))
}
function value(v){
 if(!opened||busy||!pendingHumanPlayer)return
 hidePresets()
 setWagerAmount(v,{immediate:true})
 sync()
}
function adjust(dir){
 const bounds=wagerBounds(game,pendingHumanPlayer)
 if(bounds)value(+original.value+dir*(bounds.step||1))
}
range.addEventListener('input',()=>value(+range.value))
range.addEventListener('keydown',e=>{
 if(!/^Arrow/.test(e.key))return
 e.preventDefault()
 adjust(/Right|Up/.test(e.key)?1:-1)
})
function reveal(on){
 opened=on
 document.body.classList.toggle('sizing',on)
 if(!on){
  hidePresets()
  price.hidden=true
  price.remove()
  window.refreshMachineDisplay?.()
  document.body.classList.remove('onlyAllIn')
  return
 }
 const row=document.querySelector('#hud-right .ck-row')||$r('hud-right')
 if(!$r('turnMinus')){
  row.insertAdjacentHTML('beforeend','<button id="turnMinus" aria-label="Decrease raise">−</button><button id="turnPlus" aria-label="Increase raise">+</button>')
  $r('turnMinus').onclick=()=>adjust(-1)
  $r('turnPlus').onclick=()=>adjust(1)
 }
 document.querySelector('#instrument .prompt').append(price)
 price.hidden=false
 sync()
}
function stop(){
 cancelAnimationFrame(frame)
 rotor.style.removeProperty('transform')
 reverse.hidden=!opened
 well.classList.toggle('turned',opened)
 well.classList.remove('rolling')
 front.inert=opened;reverse.inert=!opened
 busy=false
}
function turn(on,keyboard=false){
 if(busy)return
 const n=theme(),duration=motionOff()?0:{b:380,c:410,d:465}[n]
 busy=true
 if(!on)hidePresets()
 const h=front.offsetHeight,half=Math.round(h*({b:.24,c:.265,d:.3}[n]))

 front.inert=true;reverse.inert=true
 rotor.style.setProperty('--half',half+'px')
 rotor.style.setProperty('--axis',h/2+'px')
 const pose=angle=>{rotor.style.transform='perspective(820px) translateZ(-'+half+'px) rotateX('+angle+'deg)'}
 pose(on?0:180)
 well.classList.add('rolling')
 reverse.hidden=false
 const start=performance.now(),delay=duration?37:0
 let crossed=false
 function animate(now){
  if(now<start+delay){frame=requestAnimationFrame(animate);return}
  const u=duration?Math.min(1,(now-start-delay)/duration):1
  const t=Math.min(1,u/.89)
  const p=t*t*(3-2*t)
  if(p>=.5&&!crossed){crossed=true;reveal(on)}
  if(u>=1){

   stop()

   if(keyboard)(on?(reverse.classList.contains('fixed')?$r('turnOK'):range):$r('btn-raise')).focus({preventScroll:true})
   return
  }
  const seat=t===1?Math.sin((1-u)*Math.PI/.11)*({b:1.4,c:3,d:2}[n]):0
  pose(on?p*180+seat:180-p*180-seat)
  frame=requestAnimationFrame(animate)
 }
 animate(start)
}
// The canonical panel class drives the projection. All commits and all-in
// prompts still go through the original click handler, including keyboard use.
$r('turnBack').onclick=()=>{if(!busy&&opened)$r('raise-cancel').click()}
$r('turnOK').onclick=()=>{if(!busy&&opened&&panel.classList.contains('show'))trigger.click()}
let keyboard=false,requested=false
document.addEventListener('click',event=>{
 if(!rotor.isConnected&&event.target!==trigger)return
 const key=event.target.closest('button')
 if(!key)return
 if(busy&&front.contains(key)){event.stopImmediatePropagation();return}
 if(key===trigger&&!opened)keyboard=!event.detail
},true)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&opened&&!busy&&!document.querySelector('dialog[open],.sheet.open,#confirm-dialog:not(.hidden)')){
  if(presets.isConnected)hidePresets()
  else $r('raise-cancel').click()
 }
})
function project(){
 const active=['b','c','d'].includes(theme())
 const on=active&&panel.classList.contains('show')
 if(!on&&!rotor.isConnected)return
 if(on&&!rotor.isConnected){
  for(const button of reverse.querySelectorAll('button'))button.dataset.keycap=''
  front.before(rotor);rotor.prepend(front)
 }
 if(!active||busy&&requested!==on){
  reveal(on);stop()
  if(!active)rotor.replaceWith(front)
 }else if(on!==requested)turn(on,keyboard)
 else if(opened&&on)sync()
 requested=on
}
const watcher=new MutationObserver(project)
watcher.observe(panel,{attributes:true,attributeFilter:['class']})
watcher.observe(document.documentElement,{attributes:true,attributeFilter:['data-case']})
new MutationObserver(sync).observe(original,{attributes:true,attributeFilter:['style','min','max']})
project()
})()
