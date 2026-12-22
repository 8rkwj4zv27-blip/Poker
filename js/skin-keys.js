(()=>{
const selector='.btn-quick-resolve,.btn-award-console,#btn-next-hand,#btn-new-table,#btn-rebuy,#action-area>.wide-btn,.cm-keys button,.cm-rail button,#home .pc-control-bay button,#home-settings,#actions-row button,#open-settings,#coach-key,#quick-bets button,#raise-cancel,#less,#more,#pfReverse button'
const theme=()=>document.documentElement.dataset.case
let current=null,refused=null
function mount(b){
 b.dataset.keycap=''
 for(const t of Array.from(b.childNodes))if(t.nodeType===3&&t.textContent.trim()){
  let label=document.createElement('span');label.className='key-print';label.textContent=t.textContent;t.replaceWith(label)
 }
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
function move(b,on){
 cancelAnimationFrame(b._press)
 const c=theme(),distance=(parseFloat(getComputedStyle(b).getPropertyValue('--travel'))||3)-1
 const timing={b:[35,95],c:[50,145],d:[55,165]}[c]||[30,100]
 const start=performance.now(),from=parseFloat(b.style.getPropertyValue('--sink'))||0,to=on?distance:0
 b.toggleAttribute('data-sunk',on)
 function step(){
  const u=(motionOff()||motion.matches)?1:Math.min((performance.now()-start)/timing[on?0:1],1)
  let value=on?Math.max(1,Math.round(from+(to-from)*(1-(1-u)**2))):Math.round(from*(1-u)**2)
  if(!on&&c==='c'&&u>.53&&u<.74)value=-1
  b.style.setProperty('--sink',value+'px')
  if(u<1)b._press=requestAnimationFrame(step)
 }
 step()
}
function down(e){
 const b=e.target.closest?.(selector)
 if(!b||theme()==='a'||b.matches(':disabled,.btn-disabled')||b.closest('.disabled')||current||e.button>0||e.isPrimary===false)return
 refused=null;mount(b);current={b,id:e.pointerId,stamp:performance.now()};clearTimeout(b._up);move(b,true)
}
function up(e,cancel=false){
 if(!current||e.pointerId!=null&&e.pointerId!==current.id)return
 const {b,stamp}=current;current=null
 if(cancel)refused=b
 if(cancel)move(b,false)
 else{
 const wait=Math.max(0,58+stamp-performance.now())
 b._up=setTimeout(()=>{move(b,false)},wait)
 }
}
function outside(e){
 if(!current||e.pointerId!==current.id)return false
 const r=current.b.getBoundingClientRect()
 return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom+4
}
addEventListener('pointerdown',down,true)
addEventListener('pointermove',e=>{if(outside(e))up(e,true)},true)
addEventListener('pointerup',e=>up(e,outside(e)),true)
addEventListener('pointercancel',e=>up(e,true),true)
addEventListener('blur',e=>up(e,true))
addEventListener('click',e=>{if(refused&&refused.contains(e.target)&&e.detail){e.preventDefault();e.stopImmediatePropagation();refused=null}},true)
addEventListener('keydown',e=>{if(!e.repeat&&['Enter',' '].includes(e.key))down(e)},true)
addEventListener('keyup',e=>{if(['Enter',' '].includes(e.key))up(e)},true)
function sync(){
 if(theme()==='a'){
  for(const b of document.querySelectorAll('[data-keycap]')){
   b.removeAttribute('data-keycap');for(const el of b.querySelectorAll('.key-print'))el.replaceWith(el.firstChild||'')
  }
 }else document.querySelectorAll(selector).forEach(mount)
}
addEventListener('DOMContentLoaded',()=>{
 sync()
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-case']})
 const watch=new MutationObserver(records=>{
  if(theme()==='a')return
  for(const r of records){
   if(r.target.matches?.(selector))mount(r.target)
   for(const node of r.addedNodes){
    if(node.nodeType!==1||node.classList.contains('key-print'))continue
    if(node.matches(selector))mount(node)
    if(node.firstElementChild)node.querySelectorAll(selector).forEach(mount)
   }
  }
 })
 watch.observe(document.getElementById('app'),{childList:true,subtree:true})
})
})()
