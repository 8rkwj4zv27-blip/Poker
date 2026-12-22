(()=>{
const root=document.documentElement, legacyKey='pf.machine.v1'
const valid=id=>['a','b','c','d'].includes(id)
let initial='a', legacy=null
try{
 const saved=JSON.parse(localStorage.getItem('felt.settings')||'{}')
 legacy=localStorage.getItem(legacyKey)
 initial=valid(saved?.machineSkin)?saved.machineSkin:valid(legacy)?legacy:'a'
}catch{}
root.dataset.case=initial
document.addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id)
function mountDeck(){
 $('hud-mid').insertAdjacentHTML('beforeend','<div id="instrument"><div class="machineRank"></div><div class="prompt" role="status"></div><div class="fund"><em>STACK</em><strong role="img"></strong></div></div>')
 $('hud-right').insertAdjacentHTML('afterbegin','<div class="machineRole"><span>SB</span><span>BB</span></div><div class="machinePlaced"><em>BET THIS HAND</em><b></b></div>')
 paintDeck()
}
function wheels(f,value,mode){
 const str='$'+String(value).padStart(6,'0')
 f.setAttribute('aria-label','$'+value)
 if(f.dataset.prev===str&&f.dataset.mode===mode)return
 f.dataset.mode=mode
 const prev=f.dataset.prev
 const dir=prev&&str<prev?-1:1
 f.replaceChildren()
 Array.from(str).forEach((d,i)=>{
 let cell=document.createElement('i'),digit=document.createElement('span')
 cell.appendChild(digit);f.appendChild(cell)
 digit.textContent=d
 if(i&&i<str.length-String(value).length)cell.className='dimmed'
 if(settings.reduceMotion||!prev||prev[i]===d||matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const old=digit.cloneNode();old.setAttribute("aria-hidden","true");old.textContent=prev[i];cell.appendChild(old)
 let timing={duration:mode==='d'?260:195,delay:(str.length-i-1)*28,easing:'cubic-bezier(.2,.55,.22,1)',fill:'both'}
 if(mode==='d'){
 const exit=old.animate([{transform:'rotateX(0)'},{transform:'rotateX(-90deg)',offset:.48},{transform:'rotateX(-90deg)'}],timing)
 exit.onfinish=()=>old.remove()
 digit.animate([{transform:'rotateX(90deg)'},{transform:'rotateX(90deg)',offset:.48},{transform:'rotateX(0)'}],timing)
 }else{
 const exit=old.animate([{transform:'translateY(0)'},{transform:'translateY('+(-dir*100)+'%)'}],timing)
 exit.onfinish=()=>old.remove()
 digit.animate([{transform:'translateY('+(dir*100)+'%)'},{transform:'translateY(0)'}],timing)
 }
 })
 f.dataset.prev=str
}
window.refreshMachineDisplay=paintDeck
for(let [i,id] of ['go-to-setup','quick-play','open-rankings','open-save','btn-fold','btn-checkcall','btn-raise'].entries())$(id).dataset.n=i<4?'0'+(i+1):['−','＝','＋'][i-4]
let cog='<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M10 1h4l.65 3 2 .8L19.2 3.3l2.6 2.8-1.6 2.5.75 1.95L24 11v3l-3.1.6-.85 1.9 1.5 2.6-2.7 2.5-2.55-1.6-1.9.8L14 24h-4l-.5-3-2-.8L5 21.7 2.3 19l1.6-2.5-.8-2L0 14v-3l3.1-.6.8-2-1.6-2.5L5 3.3l2.5 1.5 2-.8z M16 12.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0"/></svg>'

const amount=id=>Number(($(id).getAttribute('aria-label')||'').replace(/[^0-9]/g,''))||0
function paintDeck(){
 const mode=root.dataset.case
 if(mode==='a')return
 const panel=$('instrument')
 panel.classList.toggle("small",$("hud-sb-indicator").classList.contains("is-on"))
 panel.classList.toggle("big",$("hud-bb-indicator").classList.contains("is-on"))
 wheels(panel.querySelector('strong'),amount('jackpot'),mode)
 const write=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 write(document.querySelector('.machinePlaced b'),'$'+amount('hud-invested'))
 write(panel.querySelector('.machineRank'),$('hand-strength').querySelector('b')?.textContent||$('hand-strength').textContent)
 const message=document.createElement('template')
 message.innerHTML=$('banner').dataset.crtText||''
 const lines=message.content.querySelectorAll('.crt-line-primary,.crt-line-secondary')
 if(!document.body.classList.contains('sizing'))write(panel.querySelector('.prompt'),lines.length?[...lines].map(e=>e.textContent).filter(Boolean).join(mode==='b'?' · ':'\n'):message.content.textContent)
 document.querySelectorAll('.machineRole span').forEach((el,i)=>el.classList.toggle('lit',$(i?'hud-bb-indicator':'hud-sb-indicator').classList.contains('is-on')))
}
mountDeck()
const observer=new MutationObserver(paintDeck)
for(const id of ['hand-strength','banner','jackpot','hud-invested','hud-sb-indicator','hud-bb-indicator'])
 observer.observe($(id),id==='banner'||id==='hand-strength'?{childList:true,subtree:true,characterData:true}:{attributeFilter:['aria-label','class']})
const gears=[$('home-settings'),$('open-settings')].map(el=>[el,el.innerHTML])
const keys=$('machine-pick').querySelectorAll('button')
function select(id){
 root.dataset.case=id
 document.body.classList.toggle('settings4',id!=='a')
 for(const [el,old] of gears)el.innerHTML=id==='a'?old:cog
 for(const k of keys)k.setAttribute('aria-pressed',String(k.dataset.machine===id))
 paintDeck()
}
// Keep the preview's old device preference when upgrading. All later
// selections use the game's normal settings, so backup/restore works.
if(valid(legacy)){
 settings.machineSkin=initial
 saveSettings()
 try{localStorage.removeItem(legacyKey)}catch{}
}
select(root.dataset.case)
for(const k of keys)k.addEventListener('click',()=>{
 select(k.dataset.machine)
 settings.machineSkin=root.dataset.case
 saveSettings()
})
})
})()
