// Pack-o-Mat. Keep the cabinet's coordinates, gestures and styles local.
// CareerLink owns every packet, price, roll and debit. No second save.
window.openPacketMachine=function(link,finish){
'use strict'
const stock=Object.values(link.editions()).sort((a,b)=>b.price-a.price)
const bought=[],controller=new AbortController(),signal=controller.signal
const dialog=document.createElement('dialog')
dialog.id='pack-o-mat'
dialog.setAttribute('aria-label','Packet shop')
dialog.style.cssText='margin:0;padding:0;border:0;width:100%;max-width:none;height:100%;max-height:none;background:#070e10;overflow:hidden'
const host=document.createElement('div'),root=host.attachShadow({mode:'open'})
root.innerHTML=`<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation}
[hidden]{display:none!important}
:host{--ink:#0e181c;--rim:#355444;--cream:#ffedc3;--gold:#f2b444;--mint:#abffbf;--green:#409b66;--face:#93d8c4;--hi:#defff0;--shade:#448680;--trim:#215c59;--print:#174947;--sign:#fff1cb;--flash:#dd5536;--well:#183133;--px:'Press Start 2P',monospace;--type:'Pixelify Sans',monospace}
.room{margin:0;background:#070e10;overflow:hidden;color:var(--cream);font:700 16px var(--type)}
.room{display:grid;place-items:center;width:100vw;height:100dvh;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);background:radial-gradient(ellipse at top,#223833,#0a1112 75%)}
button{font:inherit;color:inherit;border:0;padding:0;background:none;cursor:pointer;position:relative}
button:disabled{cursor:default}button:focus-visible{outline:3px solid #ff8352;outline-offset:-3px;z-index:5}
#app{width:390px;position:absolute;transform-origin:top left;display:grid;grid-template-rows:54px 1fr 68px;gap:5px;isolation:isolate;background:repeating-conic-gradient(#172d24 0 25%,#14291f 0 50%) 0/6px 6px;border:3px solid #0c1915;box-shadow:inset 0 0 0 2px #447657,inset 0 0 0 5px #0d1916,0 14px 34px #0005;border-radius:17px;padding:7px;overflow:hidden}
header,footer{display:flex;gap:7px;align-items:center;background:#0d211a;border:2px solid #080f12;box-shadow:inset 0 2px #395342,inset 0 -3px #0a1714;border-radius:8px;padding:5px}
header button,footer button,.key{border:2px solid #0d1116;background:var(--key,#365146);color:var(--letter,#ffefc9);box-shadow:inset 0 3px #fff3,inset 0 -5px #0005,0 2px #0007;border-radius:6px;height:100%;padding-bottom:3px;text-shadow:0 2px #0006}
header button{font-size:14px;width:78px;height:41px}#audio{width:45px;display:grid;place-items:center}
button:not(:disabled):active:is(.key,header button,footer button),#pay.holding{transform:translateY(2px);box-shadow:inset 0 3px #0004,inset 0 -2px #0005}
#wallet{flex:1;display:flex;gap:2px;justify-content:center;background:#0e0f0d;border:2px solid #866127;box-shadow:0 0 0 2px #070f0a,inset 0 1px #e8bd5a;padding:4px 3px 2px;border-radius:4px}
#wallet b{flex:1;color:#ffe7a5;font:14px var(--px);display:grid;place-items:center;height:27px;background:linear-gradient(#151411,#31271b 46%,#100c08 48%,#161109 52%,#251d12);text-shadow:0 2px #603b0c;border-radius:2px}#wallet b.off{color:#4c3c21}
#cab{position:relative;display:flex;flex-direction:column;min-height:0;padding:9px 10px 12px;background:var(--face);box-shadow:inset 0 3px var(--hi),inset 3px 0 #fff4,inset -4px -6px var(--shade),inset 0 -9px #0002,0 3px #0006;border:3px solid #0b1314;border-radius:18px 18px 11px 11px;gap:8px}
#sign{height:49px;background:var(--sign);display:flex;align-items:center;justify-content:center;gap:5px;border-radius:9px 9px 4px 4px;border:2px solid var(--trim);box-shadow:0 2px var(--hi),inset 0 -3px #0002,inset 0 2px #fff3}
#sign i{background:linear-gradient(var(--flash) 0 3px,transparent 3px 6px,var(--flash) 6px 11px,transparent 11px 14px,var(--flash) 14px);height:17px;flex:1}
#logo{width:243px;height:auto;image-rendering:pixelated}
#mechanism{display:grid;grid-template:1fr 73px 75px / 1fr;gap:8px;flex:1;min-height:0}
#window{position:relative;border:3px solid var(--trim);border-radius:7px;overflow:hidden;box-shadow:0 2px var(--hi),0 -2px var(--shade),inset 0 0 0 2px #0008;background:#0a1619;min-height:0}
#rack{height:100%;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;padding:2px;position:relative}
.cell{min-width:0;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) 23px;align-items:center;justify-items:center;background:linear-gradient(90deg,#0005,transparent 18% 82%,#0004),linear-gradient(#0005,#ffffff0a 14%,transparent 80%,#0005 85%),var(--well);overflow:hidden}
.cell:before{content:'';position:absolute;inset:0 0 auto;height:2px;background:#cedeae55;box-shadow:0 2px 7px #ffe29144}
.cell:after{content:'';position:absolute;inset:auto 0 0;height:22px;background:linear-gradient(var(--hi) 2px,var(--face) 2px 16px,var(--shade) 16px 20px,#080f12 20px)}
.packet{display:block;aspect-ratio:.6;background-image:url(assets/series01/6.webp);background-size:400% 400%;background-repeat:no-repeat;filter:drop-shadow(2px 3px 1px #0007);position:relative;isolation:isolate;pointer-events:none}
.packet:after{content:'';position:absolute;inset:2% 3%;background:linear-gradient(112deg,transparent 32%,#fff3 42%,#fff7 48%,transparent 52% 56%,#ffd98a55 60%,transparent 65%) var(--foil,90%) 0 / 320% 100%;mix-blend-mode:screen;opacity:.72}
.cell .packet{height:calc(100% - 7px);max-width:88%;align-self:center;grid-area:1/1;transform-origin:bottom center}
.cell .spare{filter:brightness(.46);transform:translate(5px,-2px) scale(.96)}
.price{position:relative;z-index:1;align-self:center;background:#1d2929;border:1.5px solid #0b191a;box-shadow:inset 0 1px #fff2,0 1px var(--hi);color:#fff4cf;font:9px var(--px);line-height:15px;display:flex;align-items:center;justify-content:space-around;width:88%;border-radius:10px;margin-bottom:2px;font-variant-numeric:tabular-nums;letter-spacing:-.6px}
.price:before{content:'';width:7px;height:6px;background:#7dc5ab;border-radius:3px;box-shadow:0 0 0 1px #08191a,inset 0 2px #fff7}
.dear .price:before{background:#663533}.dear .price{color:#beaba0}
#glass{position:absolute;inset:0;pointer-events:none;background:linear-gradient(117deg,transparent 7%,#ecffff0a 7% 17%,transparent 17% 19%,#fff1 19% 20%,transparent 20% 73%,#e9ffff06 73% 90%,transparent 90%),linear-gradient(90deg,#fff1,transparent 3% 97%,#fff1);box-shadow:inset 0 3px 4px #0008}
.cell.chosen{background:radial-gradient(ellipse at bottom,#f5b54e80,transparent 80%),var(--well);box-shadow:inset 0 0 0 2px #ffdc78}
.chosen .price{background:#ffcf5b;color:#241c18;box-shadow:0 0 6px #ffcf5b}
.chosen .price:before{background:#fff6b3}
.cell.chosen .front{transform:scale(1.03) translateY(-1px)}
.cell.chosen .front:after,.focus:after{animation:sheen 2.7s ease-in-out infinite alternate}
@keyframes sheen{0%,18%{background-position:100% 0}85%,100%{background-position:0 0}}
#panel{display:flex;align-items:stretch;gap:8px}
#plate,#hatch{border:3px solid var(--trim);box-shadow:0 2px var(--hi),0 -2px var(--shade),inset 0 0 0 2px #0c1010;background:#10221e;border-radius:7px}
#plate{width:69px;display:grid;place-items:center;background:linear-gradient(130deg,#87928a,#d1d1ab 33%,#969c93 34% 60%,#6c7269 61% 68%,#989786 69%)}
#slit{width:17px;height:49px;border:3px solid #252625;background:#050907;border-radius:4px;box-shadow:1px 2px #fff7,-2px -2px #0007,inset -2px -2px #57462d}
#hatch{background:#0b1414;perspective:430px;overflow:hidden}
#inside{position:absolute;inset:0;background:linear-gradient(#000,#142522 78%,#394945 79%,#121d1e);display:grid;place-items:center}
#door{position:absolute;inset:2px 3px 4px;display:grid;place-items:center;background:repeating-linear-gradient(90deg,#121d1ec9 0 2px,#152427d1 2px 5px),#34474444;box-shadow:inset 0 3px #73857e,inset 0 -3px #030a0a;border-radius:4px;transform-origin:center top;transition:transform .24s}
#push{font:12px var(--px);color:#cbddd0;letter-spacing:2px;background:#1d2c2c;padding:6px 16px;border-radius:4px;border:2px solid #697c71;box-shadow:0 2px #050a0a}
#hatch.open #door{transform:rotateX(-90deg)}
footer{gap:6px}footer button{flex:1;font:10px var(--px);height:51px;--key:#c88d36;--letter:#2b1b12;text-shadow:0 1px #fff6}
#pay{flex:1.85;--key:#3a9963;--letter:#fcffde;text-shadow:0 2px #184529;overflow:hidden;line-height:1.5}
#pay strong{position:relative;font-weight:400}
#pay span{position:absolute;inset:0;background:#b8ff91aa;transform-origin:left;transform:scaleX(0)}
#pay:disabled{filter:saturate(.35) brightness(.78)}
#clear{--key:#485754;--letter:#ffedca;text-shadow:0 2px #142427}
.buttons{display:flex;gap:6px;margin-top:9px}.key{height:46px;font-size:16px;flex:1;padding-inline:4px}.go{--key:#348559}.key.active{--key:#c98b32}.key:disabled{opacity:.4}
.flying{position:absolute;z-index:99;pointer-events:none}
#pay{touch-action:none;-webkit-touch-callout:none}
#inside .packet{position:absolute}
#hatch.full{box-shadow:0 0 0 2px #ffd878,inset 0 1px #fff9}
.token{height:60px;background-size:100% 100%;image-rendering:pixelated;filter:drop-shadow(2px 4px 2px #0006)}
#mechanism{grid-template:minmax(0,1fr) 106px / minmax(0,1fr) 68px}
.short #mechanism{grid-template-rows:minmax(0,1fr) 89px}
.short #sign{height:43px}
#window{grid-column:1/-1}
#panel{grid-area:2/2}
#hatch{grid-area:2/1}
#slit{width:23px;height:62px}
#push{letter-spacing:0;font:10px var(--px)}
#hatch.open #door{transform:rotateX(-90deg);transition-duration:.15s}
@keyframes nudge{to{translate:3px 0}}
.cell b{position:absolute;top:3px;right:2px;background:#ffdc7b;border:2px solid #33231a;border-radius:5px;padding:4px;color:#241d1a;font:10px var(--px);box-shadow:1px 2px #0006}
.cell .packet{height:calc(100% - 10px)}
.cell.releasing{background:radial-gradient(#856534,#1d322e);filter:none!important}
.dropping .cell{filter:brightness(.69)}
.dropping #glass{z-index:42}
footer button{font-size:9px}
#minus{flex:0 0 45px;font-size:17px;--key:#526c63;--letter:#fff9dc;text-shadow:0 2px #0004}
#bag{line-height:1.45}
#pay{flex:1.95;font-size:10px}
footer button:disabled{filter:brightness(.72) saturate(.5)}
#pay span{background:#b2ffa94d;box-shadow:inset -2px 0 #d0ffc0}
#line{position:absolute;overflow:hidden;width:1px;height:1px;clip-path:inset(100%)}
#hand{position:absolute;inset:123px 7px 8px;z-index:66;background:linear-gradient(#06100f65,#06130fe0 60%,#061911f2 95%);border-radius:10px}
#fan{position:absolute;left:50%;top:44%;width:0;height:0}
.piece{position:absolute;left:0;top:0;translate:-50% -50%;touch-action:none;filter:drop-shadow(-3px 5px 3px #0007);cursor:grab}
.piece .packet{width:100%}
.piece:focus-visible{z-index:20}
#grip{position:absolute;left:21px;right:21px;bottom:9%;text-align:center;text-shadow:1px 2px #000;font-size:17px}
#grip .key{font-size:18px}
#grip #leave{flex:2}
#sweep{width:100%;height:54px;touch-action:none}
#object{position:absolute;inset:0;display:grid;grid-template:1fr 40px 53px / 1fr 1fr;gap:6px;padding:0 15px 12px;background:#08191183}
#foil{grid-column:1/-1;align-self:center;justify-self:center;width:100%;touch-action:none;filter:drop-shadow(5px 8px 5px #0008);cursor:grab}
.short #foil{width:90%}
#caption{grid-column:1/-1;text-align:center;align-self:center;font-size:17px}
#turn{--key:#ae6d27}
#app.still *,#app.still *:before,#app.still *:after{transition:none!important;animation:none!important}
#hatch{touch-action:none}
#hand{background:linear-gradient(#05140f94,#071712c4 42%,#061610f5 92%)}
#app.handling footer{visibility:hidden}
#app.handling #grip{bottom:12px}
#app.handling #object{padding-bottom:12px}
#app.handling #fan{top:46%}
#grip #sweep{border-radius:7px;box-shadow:inset 0 3px #fff3,inset 0 -5px #0005}
#window,#inside{overflow:hidden;isolation:isolate}
#inside .fall,#window .fall{position:absolute;translate:-50% -50%;z-index:3;filter:drop-shadow(1px 3px 2px #0008)}
#door{z-index:4;transition:transform .23s cubic-bezier(.28,.8,.45,1),background .18s}
#hatch.open #door{transform:rotateX(-89deg);transition-duration:.2s}
.dropping #door,#hatch.full #door{background:linear-gradient(112deg,#b9d5c125 0 15%,transparent 15% 23%,#cde5d415 23% 26%,transparent 26%),#10202254}
.dropping #push,#hatch.full #push{align-self:end;margin-bottom:4px;font-size:9px;letter-spacing:0;padding:4px 10px;border:1px solid #9ea58d;background:#112421ef;color:#ffebaa}
#hand #grip{transition:opacity .16s ease}
#app.receiving footer #bag{visibility:visible;z-index:67;filter:none}
#app.receiving #grip{bottom:84px}
#app.receiving #fan{top:39%}
#app #object:not([hidden]){z-index:3}
#app.receiving:has(#object:not([hidden])) #bag{visibility:hidden}
#current{color:#ffedc3;font:11px/1.6 var(--px);margin-bottom:24px}
#grip #prev,#grip #next{font-size:21px;height:52px}
#grip #leave{height:52px}
#grip :disabled{opacity:.42}
#app.handling:not(.receiving) #fan{top:42%}
.room{position:relative;font-variant-ligatures:none}
.stored{width:151px;filter:none;opacity:.74;transition:opacity .15s}
.stored.current{filter:none;opacity:1}
.stored .packet{filter:none}
.stored:not(.current) .packet:after{display:none}
</style><div class="room"><main id=app data-model="0">
<header><button id=tune>← HUB</button><span id=wallet aria-label="Career balance"></span><button id=audio aria-label="Toggle sound"></button></header>
<section id=cab>
<div id=sign><i></i><canvas id=logo width=170 height=26 aria-label="Pack-o-Mat"></canvas><i></i></div>
<div id=mechanism>
<div id=window><div id=rack></div><div id=glass></div></div>
<div id=panel><div id=plate><div id=slit></div></div></div>
<button id=hatch><span id=inside></span><span id=door><b id=push>PUSH</b></span></button>
</div></section>
<footer><button id=minus aria-label="Undo last packet">−</button><button id=clear>CLEAR</button><button id=pay><span></span><strong></strong></button><button id=bag>STASH</button></footer>
<div id=line aria-live=polite></div>
<section id=hand hidden><div id=fan></div><div id=grip></div><div id=object hidden><canvas id=foil width=684 height=924></canvas><div id=caption></div><button id=return class=key>Back</button><button id=turn class=key>Flip</button></div></section>
</main></div>`
const room=root.querySelector('.room')
dialog.append(host);document.body.append(dialog);dialog.showModal()
const $=s=>root.getElementById(s),app=$('app'),money=v=>'£'+v.toLocaleString('en-GB'),wait=t=>new Promise(r=>setTimeout(r,t)),speed=[1]
let allowPickup=false,model=0,bank=link.bank(),state='idle',sound=!!settings.sound,ctx,scale,hold,reduced=settings.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches
let cart=[],saved=[],pending=[],mode='',article=-1,locked=false
const index=new Map(stock.map((p,i)=>[p.id,i]))
saved=link.packetIds().map(id=>index.get(link.kindOf(id))).filter(Number.isInteger).reverse()
const free=()=>state==='idle'&&$('hand').hidden,charge=()=>cart.reduce((v,i)=>v+stock[i].price,0)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pace=()=>1
// Closed foil surface. Two printed panels meet along the pinched side folds.
// Software depth buffer keeps the same mesh on browsers without WebGL.
const foil=(()=>{
 const canvas=$('foil'),ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 const image=ctx.createImageData(W,H),pixels=new Uint32Array(image.data.buffer),depth=new Float32Array(W*H)
 const atlas=new Image();atlas.src='assets/series01/6.webp'
 const tex=document.createElement('canvas');tex.width=360;tex.height=600
 const c=tex.getContext('2d',{willReadFrequently:true})
 let sides=[],yaw=0,pitch=0,serial=0,grab=null,mesh=[],ticket=0
 const palettes=['392553','65132f','462664','152853','07483f','344e75','254c85','39233d','852f26','14453a','8a1739','145562','692741','192c67','612222','172e48']
 function print(i){
 const p=stock[i],k=p.art,base='#'+palettes[i],gold='#ffdfa0'
 c.clearRect(0,0,360,600);c.drawImage(atlas,k%4*360,Math.floor(k/4)*600,360,600,0,0,360,600)
 const data=()=>new Uint32Array(c.getImageData(0,0,360,600).data.buffer)
 sides=[data()]
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function txt(t,x,y,size,color=gold,width=272){c.fillStyle=color;c.font=size+'px "Press Start 2P"';c.textAlign='center';c.fillText(t,x,y,width)}
 box(3,38,354,524,base)
 for(let y=40;y<555;y+=12)for(let x=6;x<355;x+=12)box(x,y,3,3,'#ffffff14')
 for(let x of [11,19,340,348])box(x,39,2,520,'#fad39188')
 for(let y of [63,121,385,541])box(32,y,296,2,gold)
 txt('POKER FACES',180,102,21)
 txt('SERIES   01',180,164,13)
 c.save();c.translate(180,242);c.rotate(Math.PI/4);box(-49,-49,98,98,gold);box(-44,-44,88,88,base);box(-38,-38,76,76,gold);c.restore()
 txt('PF',181,254,24,base)
 txt(p.name,180,354,24,'#fff1ce')
 txt(p.slots.length+' EVENT CARDS',180,427,18)
 box(69,452,222,65,'#fff2cf')
 for(let x=80;x<280;){let w=1+(7*x+i)%5;box(x,458,w,37,'#152127');x+=w+((x*7)%4)+1}
 txt('PF 01   '+String(k+1).padStart(3,'0'),180,511,10,'#152127')
 const shade=c.createLinearGradient(0,0,360,0)
 ;[[0,'#0009'],[.05,'#fff2'],[.13,'#0000'],[.85,'#0000'],[.91,'#0008'],[.92,'#fff5'],[.97,'#0001'],[1,'#0009']].forEach(([x,v])=>shade.addColorStop(x,v))
 box(3,39,354,521,shade);sides.push(data())
 }
 const U=60,V=56
 function point(u,v,d){
 const x=u*2-1,y=v*2-1,edge=Math.max(0,1-Math.abs(y)),seal=Math.min(1,Math.max(0,(edge-.11)*7.5))
 const z=Math.sqrt(Math.max(0,1-x**12))*(.011+seal*(.088+.033*(1-x*x)+.006*Math.sin(13*x+3*y)*Math.abs(x)+.012*(1-seal)*Math.cos(23*x+16*y)))
 // Both panels share the entire perimeter. Put the crimp teeth on
 // the silhouette so rotating the pack cannot expose the reverse print.
 const tooth=edge===0 && Math.round(u*U)%2 ? 6 : 0
 const thickness=edge===0||Math.abs(x)===1?0:z
 return [x*235*(1+.012*Math.cos(y*13)*(1-seal)),y*(391-tooth),d*thickness*235+4*Math.sin(y*4+1)*(1-seal)]
 }
 for(let d of [1,-1]){
 const plane=[]
 for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
 const u=i/U,v=j/V,[x,y,z]=point(u,v,d),a=point(u+.001,v,d),b=point(u-.001,v,d),e=point(u,v+.001,d),f=point(u,v-.001,d)
 const nx=-(a[2]-b[2])/(a[0]-b[0]),ny=-(e[2]-f[2])/(e[1]-f[1]),m=d/Math.hypot(nx,ny,1)
 // Keep UVs on printed foil, inside the cutout in the sprite sheet.
 const margin=Math.min(10,3+Math.max(0,Math.min(j,V-j)-2)*3.5)
 plane.push({x,y,z,nx:nx*m,ny:ny*m,nz:m,u:margin+(d>0?u:1-u)*(359-2*margin),v:6+v*587})
 }
 mesh.push(plane)
 }
 function tri(a,b,c,src){
 const x1=b.X-a.X,y1=b.Y-a.Y,x2=c.X-a.X,y2=c.Y-a.Y,det=x1*y2-y1*x2
 if(Math.abs(det)<.001)return
 const l=Math.max(0,Math.ceil(Math.min(a.X,b.X,c.X))),r=Math.min(W-1,Math.floor(Math.max(a.X,b.X,c.X))),t=Math.max(0,Math.ceil(Math.min(a.Y,b.Y,c.Y))),h=Math.min(H-1,Math.floor(Math.max(a.Y,b.Y,c.Y)))
 for(let y=t;y<=h;y++)for(let x=l;x<=r;x++){
 const s=((x-a.X)*y2-(y-a.Y)*x2)/det,q=((y-a.Y)*x1-(x-a.X)*y1)/det,g=1-s-q
 if(s<-.0001||q<-.0001||g<-.0001)continue
 const idx=y*W+x,z=g*a.Z+s*b.Z+q*c.Z
 if(depth[idx]>z)continue
 const col=src[Math.round(g*a.v+s*b.v+q*c.v)*360+Math.round(g*a.u+s*b.u+q*c.u)]
 if(!(col>>>24))continue
 const light=g*a.L+s*b.L+q*c.L,shine=g*a.S+s*b.S+q*c.S
 pixels[idx]=0xff000000|Math.min(255,(col&255)*light+shine)|Math.min(255,((col>>8)&255)*light+shine)<<8|Math.min(255,((col>>16)&255)*light+shine*.93)<<16
 depth[idx]=z
 }
 }
 function render(){
 if(!sides.length)return
 pixels.fill(0);depth.fill(-1000)
 const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
 mesh.forEach((plane,k)=>{
 for(const p of plane){
 const z=p.z*co-p.x*si,nz=p.nz*co-p.nx*si
 p.Z=z*cp+p.y*sp;const scale=1850/(1850-p.Z)
 p.X=W/2+(p.x*co+p.z*si)*scale;p.Y=H/2+(p.y*cp-z*sp)*scale
 const nx=p.nx*co+p.nz*si,ny=p.ny*cp-nz*sp,n=nz*cp+p.ny*sp
 p.L=.72+.28*Math.abs(n)-.17*nx-.12*ny
 const reflex=nx+.36*ny+.12+(p.X-W/2)*.00066+(p.Y-H/2)*.00024
 p.S=87*Math.exp(-300*reflex*reflex)+21*Math.exp(-53*(reflex-.15)**2)+16*(1-Math.abs(n))
 }
 for(let j=0;j<V;j++)for(let i=0;i<U;i++){
 const a=j*(U+1)+i,b=a+U+1
 tri(plane[a],plane[a+1],plane[b],sides[k]);tri(plane[b],plane[a+1],plane[b+1],sides[k])
 }
 })
 ctx.putImageData(image,0,0)
 }
 function queue(){if(!ticket)ticket=requestAnimationFrame(()=>{ticket=0;render()})}
 function glide(target){
 const id=++serial,start=yaw,p=pitch,t0=performance.now()
 function frame(now){if(id!==serial)return;let t=reduced?1:Math.min(1,(now-t0)/355),v=t*t*(3-2*t)
 yaw=start+(target-start)*v;pitch=p*(1-v);render();if(t<1)requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
 }
 canvas.onpointerdown=e=>{if(!e.isPrimary)return;serial++;canvas.setPointerCapture(e.pointerId);grab={x:e.clientX,y:e.clientY,a:yaw,b:pitch};rustle(.045)}
 canvas.onpointermove=e=>{if(!grab||!e.isPrimary)return;yaw=grab.a+(e.clientX-grab.x)*.019/scale;pitch=clamp(grab.b-(e.clientY-grab.y)*.009/scale,-.85,.85);queue()}
 canvas.onlostpointercapture=()=>{if(!grab)return;grab=null;glide(Math.round(yaw/Math.PI)*Math.PI)}
 return {open(i){++serial;yaw=-.21;pitch=.04;grab=null;const id=serial;const draw=()=>{if(id===serial){print(i);render()}};if(atlas.naturalWidth)draw();else atlas.onload=draw},flip(){tick();glide(Math.round(yaw/Math.PI)*Math.PI+Math.PI)}}
})()

function fit(){
 const s=getComputedStyle(room),top=parseFloat(s.paddingTop),h=room.clientHeight-top-parseFloat(s.paddingBottom),w=room.clientWidth
 scale=Math.min(w/390,h/708,1.34)
 const height=Math.min(884,Math.round(h/scale))
 Object.assign(app.style,{height:height+'px',left:Math.round((w-scale*390)/2)+'px',top:Math.round(top+(h-height*scale)/2)+'px',transform:'scale('+scale+')'})
 app.classList.toggle('short',height<780)
}
fit();window.addEventListener('resize',fit,{signal})
function audio(){
 if(!sound)return
 try{ctx ||= new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch{}
}
room.addEventListener('pointerdown',audio,{capture:true,signal})
function tone(hz,end,t,level,wave='sine',delay=0){
 if(!sound||!ctx)return
 const time=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
 o.type=wave;o.frequency.setValueAtTime(hz,time);o.frequency.exponentialRampToValueAtTime(end,time+t)
 g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(level,time+.004);g.gain.exponentialRampToValueAtTime(.0001,time+t)
 o.connect(g).connect(ctx.destination);o.start(time);o.stop(time+t+.01)
}
function knock(n=1){tone(260,56,.135,.34*n,'triangle');tone(1250,400,.037,.108*n,'triangle');tone(118,60,.17,.17*n,'sine',.017)}
function tick(){tone(798,417,.055,.17,'triangle');tone(240,119,.07,.19,'triangle',.026)}
function soundKey(){
 $('audio').innerHTML='<svg width="24" height="22" viewBox="0 0 24 22" fill="none" stroke="currentColor" stroke-width="2.4"><path fill="currentColor" d="M3 8H7L12 4V18L7 14H3Z"/><path d="'+(sound?'M15 7Q19 11 15 15M18 4Q25 11 18 18':'M16 8L22 14M22 8L16 14')+'"/></svg>'
 $('audio').setAttribute('aria-pressed',sound)
}
$('audio').onclick=()=>{sound=!sound;audio();tick();soundKey()}
function packet(n,classes=''){
 const k=stock[n].art
 return '<i class="packet '+classes+'" style="background-position:'+k%4*100/3+'% '+Math.floor(k/4)*100/3+'%"></i>'
}
function wallet(value){
 const str=String(value).padStart(7,'0')
 $('wallet').innerHTML='<b>£</b>'+[...str].map((v,i)=>'<b class="'+(i<7-String(value).length?'off':'')+'">'+v+'</b>').join('')
 $('wallet').setAttribute('aria-label','Career balance '+money(value))
}
function animate(el,frames,ms,easing='ease-out'){
 const anim=el.animate(frames,{duration:reduced?1:ms*speed[model],easing})
 return anim.finished.catch(()=>{})
}
function jolt(el,k=1){animate(el,[0,-2,1,-1,0].map(n=>({translate:n*k+'px '+Math.round(n*k*.72)+'px'})),108)}
function btn(id,t,c=''){return '<button class="key '+c+'" id="'+id+'">'+t+'</button>'}
function pos(el){
 const b=el.getBoundingClientRect(),a=app.getBoundingClientRect()
 return {x:(b.left+b.width/2-a.left)/scale-3,y:(b.top+b.height/2-a.top)/scale-3,w:b.width/scale,h:b.height/scale}
}
function place(x,y,r=0,s=1,sx=s){return {transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+sx+','+s+')'}}
function spawn(html,w){
 app.insertAdjacentHTML('beforeend',html)
 const f=app.lastElementChild
 f.classList.add('flying');f.style.cssText+=';left:0;top:0;translate:-50% -50%;width:'+w+'px'
 return f
}
const pause=t=>wait(reduced?5:t*speed[model])
function run(ms,fn){
 return new Promise(resolve=>{
 const start=performance.now()
 function draw(now){const t=reduced?1:clamp((now-start)/ms,0,1);fn(t);if(t<1)requestAnimationFrame(draw);else resolve()}
 requestAnimationFrame(draw)
 })
}
function rustle(l=.055){
 if(!ctx||!sound)return
 const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.19),ctx.sampleRate),v=noise.getChannelData(0)
 for(let j=0;j<v.length;j++)v[j]=(Math.random()-.5)*l*(1-j/v.length)*(.65+.35*Math.sin(j*.008))
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=3200;src.buffer=noise;src.connect(f).connect(ctx.destination);src.start()
}
async function coin(i,n,cost,before){
 await pause(i*143*pace())
 const a=pos($('wallet')),b=pos($('slit')),x=a.x-30+i*10
 const f=spawn('<i class=token></i>',50),tier=cost/n<120?'t1':cost/n<400?'t2':'t4'
 let frame=-1
 tone(410,170,.09,.07,'triangle')
 await run(545*pace(),t=>{
 const k=Math.min(1,t/.8),j=Math.round(8*k*k),inset=clamp((t-.8)*5,0,1)
 if(j!==frame){frame=j;f.style.backgroundImage=CoinWorld.chipSpin(50,'side',j,32,tier)}
 const xx=x+(b.x-x)*Math.sin(k*1.571),yy=a.y+(b.y-a.y)*k*k-22*Math.sin(k*Math.PI)
 f.style.transform=place(xx,yy-5+(inset*17),-24*(1-k),1).transform
 f.style.clipPath='inset(0 0 '+(inset*100)+'% 0)'
 })
 f.remove();knock(.81);tone(1870+i*56,1260,.08,.11,'triangle');jolt($('plate'),1.2)
 wallet(before-Math.round(cost*(i+1)/n))
}
function logo(){
 const canvas=$('logo'),c=canvas.getContext('2d'),css=getComputedStyle(app),ink=css.getPropertyValue('--print'),flash=css.getPropertyValue('--flash')
 c.clearRect(0,0,170,26)
 c.fillStyle=ink
 // Original 22-pixel cat, with a token held between its paws
 const sprite=['0110000000110','0111000001110','0111111111110','1111111111111','1100011100011','1101011101011','1100011100011','1111100011111','0111111111110','0011111111100','0100111110010','0110011100110']
 c.save();c.translate(8,1);sprite.forEach((row,y)=>[...row].forEach((v,x)=>{if(+v)c.fillRect(x*2,y*2,2,2)}))
 c.fillStyle=flash;c.fillRect(10,18,6,7);c.fillRect(8,20,10,3);c.restore()
 const word='PACK-O-MAT'
 c.save();c.translate(42,4);c.transform(1,0,-.18,1,3,0)
 c.textAlign='center';c.font='13px "Press Start 2P"';c.scale(121/c.measureText(word).width,1.38)
 c.fillStyle=ink;c.fillText(word,60.5/(121/c.measureText(word).width),13)
 c.restore()
}
const pay=$('pay')
let notice
function say(t,ms=1300){
 $('line').textContent=t
 if(['LOW CREDIT','8 PACK LIMIT','STASH FULL','SALE FAILED'].includes(t)){
  clearTimeout(notice)
  $('push').textContent=t
  notice=setTimeout(update,ms)
 }
}
function rack(){
 $('rack').innerHTML=stock.map((p,i)=>'<button class=cell id=p'+i+' data-n='+i+'>'+packet(i,'spare')+packet(i,'front')+'<b hidden></b><span class=price>'+money(p.price).replace(',','')+'</span></button>').join('')

}
function update(){
 const idle=state==='idle',ready=state==='full',hand=state==='hand'
 app.classList.toggle('still',reduced);app.classList.toggle('handling',hand)
 stock.forEach((p,i)=>{
 const el=$('p'+i),n=cart.filter(k=>k===i).length,b=el.querySelector('b')
 b.hidden=!n;b.textContent='×'+n;el.disabled=!idle;el.classList.toggle('chosen',!!n);el.classList.toggle('dear',p.price+charge()>bank)
 el.setAttribute('aria-label',p.name+' '+money(p.price)+', '+n+' selected')
 })
 $('minus').disabled=$('clear').disabled=!idle||!cart.length
 $('hatch').disabled=!ready;$('hatch').classList.toggle('full',ready)
 $('push').textContent=idle?(cart.length?cart.length+' PACK'+(cart.length===1?'':'S')+' · TAP TO ADD':'TAP A PACK'):state==='pay'?'PAYING':ready?'PUSH TO COLLECT':'PUSH'
 $('bag').innerHTML='STASH<br>'+saved.length;$('bag').disabled=!idle||!saved.length
 pay.disabled=!(ready||idle&&cart.length)
 pay.querySelector('strong').innerHTML=ready?'COLLECT ×'+pending.length:!idle?'PLEASE WAIT':!cart.length?'PICK PACKS':'HOLD TO BUY<br>'+money(charge())
 $('tune').disabled=!idle
}
$('rack').onclick=e=>{
 const el=e.target.closest('.cell');if(!el||hold||!free())return
 const i=+el.dataset.n,p=stock[i]
 if(cart.length>=link.room()){say('STASH FULL');knock(.3);return}
 if(cart.length>=8||charge()+p.price>bank){say(cart.length>=8?'8 PACK LIMIT':'LOW CREDIT');tone(170,75,.16,.14);jolt(el);return}
 cart.push(i);tick();tone(620+40*cart.length,700+40*cart.length,.092,.08)
 say(p.name+' ×'+cart.filter(n=>n===i).length,850);update()
 animate(el.querySelector('.front'),[{translate:'0 0'},{translate:'0 -4px'},{translate:'0 0'}],195)
}
$('minus').onclick=()=>{if(!hold&&free()){cart.pop();tick();update()}}
$('clear').onclick=()=>{if(!hold&&free()){cart=[];update();knock(.5)}}
function leave(){
 if(!free()||hold)return
 controller.abort()
 clearTimeout(notice)
 if(ctx)ctx.close()
 dialog.close()
 dialog.remove()
 finish(bought)
}
$('tune').onclick=leave
dialog.oncancel=e=>{
 e.preventDefault()
 if(article>=0)back()
 else if(state==='hand'&&mode==='saved')endHand()
 else leave()
}
function landing(i,k,n){
 const b=pos($('inside')),w=Math.min(49,b.h*.51),edge=b.w/2-38
 const order=pending.map((pack,j)=>({j,col:pack%4})).sort((a,b)=>a.col-b.col||a.j-b.j)
 // Let repeat purchases overlap under their shelf, without forcing
 // the first wrapper across an otherwise empty bin.
 const gap=15
 let last=-edge-gap
 for(let j=0;j<n;j++){
  const item=order[j],count=order.filter(o=>o.col===item.col).length
  const rank=j-order.findIndex(o=>o.col===item.col)
  const ideal=clamp(pos($('p'+pending[item.j])).x-b.x,-edge,edge)
  const span=(count-1)*gap
  const start=clamp(ideal-span/2,-edge,edge-span)
  item.x=last=clamp(start+rank*gap,last+gap,edge-(n-j-1)*gap)
 }
 return {x:b.x+order.find(el=>el.j===k).x,y:b.y+b.h/2-w*.91-(k%3)*2,w,r:(k%2?-1:1)*(n===1?10:7)+2}
}
function settle(i,k,n){
 const {x,y,w,r}=landing(i,k,n),b=pos($('inside'))
 $('inside').insertAdjacentHTML('beforeend',packet(i))
 Object.assign($('inside').lastChild.style,{position:'absolute',width:w+'px',left:(x-b.x+b.w/2)+'px',top:(y-b.y+b.h/2)+'px',translate:'-50% -50%',rotate:r+'deg'})
}
async function vend(i,k,n){
 const cell=$('p'+i),front=cell.querySelector('.front'),a=pos(front),end=landing(i,k,n)
 say(stock[i].name+' '+(k+1)+'/'+n,1700);$('push').textContent=(k+1)+' / '+n
 cell.classList.add('releasing');knock(.5)
 tone(127,82,.16,.12,'triangle')
 await run(k?153:193,t=>{front.style.transform='perspective(200px) translateY('+t*6+'px) rotateX('+(-t*19)+'deg) scale('+(1+.05*t)+')'})
 front.style.transform='';front.style.visibility='hidden'
 // Synchronised views of one fall, each clipped by its own aperture.
 const views=[$('window'),$('inside')].map(zone=>{
  const box=pos(zone)
  zone.insertAdjacentHTML('beforeend',packet(i,'fall'))
  const piece=zone.lastElementChild
  Object.assign(piece.style,{width:a.w+'px',left:-(box.x-zone.clientWidth/2)+'px',top:-(box.y-zone.clientHeight/2)+'px'})
  return piece
 })
 const move=transform=>{for(const piece of views)piece.style.transform=transform}
 rustle(.09);tick();jolt(cell,.48)
 // Straight free fall until the wrapper reaches the concealed guide.
 // The rightmost column is above the payment panel, outside the hatch.
 const bin=pos($('inside')),dx=end.x-a.x,travel=Math.abs(dx),dir=Math.sign(dx)||1
 const guided=travel>9,lip=bin.y-bin.h/2
 const contact=guided?Math.max(a.y+9,lip-12):end.y
 const dy=contact-a.y-6,s=end.w/a.w,tip=guided?dir*12:end.r
 let released=false
 await run(Math.sqrt(2*dy/2800)*1000,t=>{
  const u=t*t
  move(place(a.x,a.y+6+dy*u,tip*u,1.03+(s-1.03)*u).transform+' perspective(180px) rotateX('+(-17*(1-u))+'deg)')
  if(!released&&t>.14){released=true;front.style.visibility='';animate(front,[{scale:'.82',filter:'brightness(.38)'},{scale:'1'}],215)}
 })
 // Ramp redirects the impact. Retain some lateral speed at the floor.
 const skid=dir*Math.min(23,travel*.21)
 if(guided){
  knock(.34)
  await run(128+Math.min(100,travel*.65),t=>{
   const u=t*(1.28-.28*t)
   move(place(a.x+(dx-skid)*u,contact+(end.y-contact)*t*(.52+.48*t),tip+(end.r-tip)*t,s).transform)
  })
 }
 knock(.87);rustle(.11);jolt($('inside'),.6)
 for(const e of $('inside').querySelectorAll('.packet:not(.fall)'))animate(e,[{translate:'-50% -50%'},{translate:'-48% -54%'},{translate:'-50% -50%'}],160)
 const bounce=guided?5:clamp(dy*.04,4,11)
 await run(205,t=>{
  const first=t<.68,u=first?t/.68:(t-.68)/.32
  const h=4*u*(1-u)*(first?bounce:bounce*.19)
  move(place(end.x-skid*(1-t)**3,end.y-h,end.r-dir*h*.72,s,s).transform)
 })
 views.forEach(piece=>piece.remove());settle(i,k,n);cell.classList.remove('releasing')
}
async function buy(){
 if(!free()||!cart.length||charge()>bank)return
 // The existing Career transaction saves each sealed packet and debit together.
 if(cart.length>link.room()||charge()>link.bank()){say('SALE FAILED');return}
 let count=0
 for(const i of cart){
  if(!link.buy(stock[i].id))break
  bought.push(stock[i].id);count++
 }
 cart.length=count
 if(!count){update();say('SALE FAILED');return}
 const cost=charge(),before=bank,n=reduced?1:clamp(Math.round(Math.sqrt(cost/22)),2,7)
 state='pay';bank=link.bank();update();say('PAYING '+money(cost),2000);knock(.65)
 await Promise.all(Array.from({length:n},(_,i)=>coin(i,n,cost,before)))
 wallet(bank);jolt($('plate'));tone(615,615,.086,.1);tone(835,835,.1,.09,'sine',.1);await pause(210)
 pending=cart.slice();state='drop';app.classList.add('dropping')
 for(let k=0;k<pending.length;k++){const i=cart.shift();update();await vend(i,k,pending.length)}
 app.classList.remove('dropping');$('hatch').classList.remove('open');state='full';update();say('COLLECT ×'+pending.length,1600);tone(840,840,.18,.09);tone(1130,1130,.23,.09,'sine',.1)
}
let offset=0
function items(){return mode==='tray'?pending:saved}
let stopFan=()=>{}
function savedFan(){
 const fan=$('fan'),grip=$('grip'),last=saved.length-1
 fan.replaceChildren()
 grip.innerHTML='<p id="current" aria-live="polite"></p><div class=buttons>'+btn('prev','◀')+btn('leave','Return','go')+btn('next','▶')+'</div>'
 $('prev').setAttribute('aria-label','Previous packet');$('next').setAttribute('aria-label','Next packet')
 let cursor=0,goal=0,frame=0,drag=null,shown=-1
 // Only mount the active wrapper and seven neighbours either side.
 const pieces=new Map()
 function makePiece(i){
  const id=saved[i]
  const b=document.createElement('button');b.className='piece stored';b.innerHTML=packet(id);b.setAttribute('aria-label',stock[id].name);fan.append(b)
  b.onclick=e=>{if(!e.detail)select(i)}
  pieces.set(i,b)
 }
 function draw(x){
  cursor=x
  offset=clamp(Math.round(x),0,last)
  if(shown!==offset){
   for(const [i,node] of pieces)if(Math.abs(i-offset)>7){node.remove();pieces.delete(i)}
   for(let i=Math.max(0,offset-7);i<=Math.min(last,offset+7);i++)if(!pieces.has(i))makePiece(i)
  }
  pieces.forEach((piece,i)=>{
   const d=i-x,r=Math.abs(d),dir=Math.sign(d),u=Math.min(1,r),near=u*u*(3-2*u)
   const tail=1-Math.exp(-Math.max(0,r-1)*.45)
   const shift=r<1?78*(u+u*u-u*u*u):78+23*tail
   piece.style.transform=place(dir*shift,-12+41*near+34*tail,dir*(13*u+16*tail),1-.34*near).transform
   piece.style.zIndex=100*(last+1)-Math.round(100*r)
   if(shown!==offset){
    piece.classList.toggle('current',i===offset)
    piece.setAttribute('aria-current',i===offset?'true':'false')
    piece.tabIndex=i===offset?0:-1
   }
  })
  if(shown!==offset){
   if(shown>=0)tick()
   shown=offset
   $('current').textContent=stock[saved[offset]].name+'  ·  '+(offset+1)+' / '+saved.length
   $('prev').disabled=!offset;$('next').disabled=offset>=last
  }
 }
 function stopMotion(){cancelAnimationFrame(frame);frame=0}
 function glide(to,v=0){
  stopMotion()
  goal=clamp(to,0,last)
  const from=cursor,d=goal-from
  if(reduced||Math.abs(d)<.002){draw(goal);return}
  const duration=clamp(245+Math.abs(d)*91,220,650)
  const slope=clamp(v*duration/d,0,2.85),start=performance.now()
  function step(now){
   const t=clamp((now-start)/duration,0,1)
   draw(from+d*t*(t*(3-2*t)+slope*(1-t)**2))
   frame=t<1?requestAnimationFrame(step):0
  }
  frame=requestAnimationFrame(step)
 }
 function select(i){
  if(i===offset){stopMotion();draw(i);goal=i;examine(i)}
  else glide(i)
 }
 function arrow(dir){if(!drag){rustle(.05);glide((frame?goal:offset)+dir)}}
 fan.onpointerdown=e=>{
  const b=e.target.closest('.stored')
  if(!b||!e.isPrimary||e.button!==0)return
  stopMotion();fan.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,start:cursor,index:[...pieces].find(([,el])=>el===b)[0],time:e.timeStamp,v:0,moved:false}
 }
 function track(e){
  if(!drag||drag.id!==e.pointerId)return
  const dx=(e.clientX-drag.x)/scale
  if(!drag.moved&&Math.abs(dx)<4)return
  drag.moved=true
  const raw=drag.start-dx/88,bound=clamp(raw,0,last)
  const x=bound+.28*Math.tanh(raw-bound),dt=Math.max(1,e.timeStamp-drag.time)
  drag.v+=(1-Math.exp(-dt/39))*((x-cursor)/dt-drag.v)
  drag.time=e.timeStamp
  draw(x)
 }
 fan.onpointermove=track
 fan.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  track(e)
  const g=drag;drag=null
  if(!g.moved){select(g.index);return}
  const v=clamp(g.v,-.022,.022)
  glide(Math.round(cursor+(reduced?0:v*180)),v)
 }
 fan.onpointercancel=fan.onlostpointercapture=()=>{if(drag){drag=null;glide(offset)}}
 stopFan=()=>{
  stopMotion();drag=null
  fan.onpointerdown=fan.onpointermove=fan.onpointerup=fan.onpointercancel=fan.onlostpointercapture=null
  stopFan=()=>{}
 }
 $('prev').onclick=()=>arrow(-1);$('next').onclick=()=>arrow(1);$('leave').onclick=endHand
 draw(0);animate(fan,[{translate:'0 85px',scale:'.71'},{translate:'0 -4px',scale:'1.02'},{translate:'0 0',scale:'1'}],320)
}
function fan(reveal=false,prior=[]){
 const list=items(),el=$('fan')
 offset=clamp(offset,0,Math.max(0,list.length-1))
 const batch=list.slice(offset,offset+8),n=batch.length
 el.innerHTML=''
 batch.forEach((i,k)=>{
 const u=k-(n-1)/2,x=u*Math.min(97,232/Math.max(1,n-1)),y=Math.abs(u)*9,r=u*Math.min(10,32/n)
 const b=document.createElement('button');b.className='piece';b.innerHTML=packet(i);b.setAttribute('aria-label',stock[i].name);el.append(b)
 b.style.transform=place(x,y,r).transform;b.style.width=(n===1?155:n<4?124:97)+'px'
 if(reveal){
 const a=pos($('inside').children[k]),dest=pos(el)
 animate(b,[place(a.x-dest.x,a.y-dest.y,0,.39),place(x,y-8,r),place(x,y,r)],280+20*k)
 }
 if(prior[k]){
 const a=prior[k],dest=pos(el)
 animate(b,[place(a.x-dest.x,a.y-dest.y,a.r,a.width/b.offsetWidth),place(x,y,r)],260,'cubic-bezier(.2,.78,.3,1)')
 }
 gesture(b,()=>examine(k),d=>stash(k,d))
 })
 $('grip').innerHTML='<p>Tap to turn · Flick down to stash</p>'+btn('sweep',n===1?'↓  Stash packet':'↓  Stash all ×'+n,'go')
 gesture($('sweep'),()=>stash(-1),d=>stash(-1,d))
}
function gesture(el,tap,down){
 let start,dy=0,skip=false
 el.onpointerdown=e=>{if(!e.isPrimary||locked)return;el.setPointerCapture(e.pointerId);start=e.clientY;dy=0;skip=false;el.style.zIndex=10}
 el.onpointermove=e=>{
 if(start==null||!down||!e.isPrimary)return
 dy=(e.clientY-start)/scale;const target=el.id==='sweep'?$('fan'):el
 target.style.translate=(target===el?'-50% calc(-50% + '+Math.max(-12,dy)+'px)':'0 '+Math.max(-12,dy)+'px')
 }
 function release(e){
 if(start==null)return
 start=null;el.style.zIndex=''
 const target=el.id==='sweep'?$('fan'):el
 const distance=dy;target.style.translate=''
 if(distance>38&&down&&e.type==='pointerup'){skip=true;down(distance)}else if(Math.abs(distance)>10){skip=true;animate(target,[{marginTop:Math.max(-12,distance)+'px'},{marginTop:'0px'}],175)}
 }
 el.onpointerup=el.onpointercancel=release
 el.onclick=e=>{if(!locked&&(!skip||!e.detail))tap();skip=false}
}
async function collect(stashView=false,direct=false){
 if(locked)return
 if(stashView===true){
  if(!free()||hold||!saved.length)return
  mode='saved'
 }else{
  if(state!=='full')return
  mode='tray';locked=true;state='lifting';update()
  $('hatch').classList.add('open');knock(.76)
  await pause(205)
 }
 state='hand';offset=0;$('hand').hidden=false;update();rustle(.06)
 app.classList.toggle('receiving',mode==='tray')
 if(mode==='saved'){savedFan();say('SEALED PACKS');return}
 if(!direct)fan(true)
 else{
  const el=$('fan'),dest=pos(el)
  pending.forEach((id,k)=>{
   const a=pos($('inside').children[k])
   el.insertAdjacentHTML('beforeend','<button class=piece>'+packet(id)+'</button>')
   Object.assign(el.lastChild.style,{transform:place(a.x-dest.x,a.y-dest.y,0).transform,width:$('inside').children[k].offsetWidth+'px'})
  })
 }
 $('inside').replaceChildren()
 if(!direct)await pause(255+pending.length*20)
 $('hatch').classList.remove('open');locked=false
 if(direct)await stash(-1,0,true)
}
function endHand(){
 stopFan()
 $('hand').hidden=true;$('fan').replaceChildren();$('grip').replaceChildren();app.classList.remove('receiving');state='idle';update();tick()
}
async function stash(k,dy=0,direct=false){
 if(locked||mode!=='tray'||article>=0)return
 locked=true;rustle(.08)
 const all=k<0,els=all?[...$('fan').children]:[$('fan').children[k]],target=pos($('bag'))
 const rest=[...$('fan').children].filter(b=>!els.includes(b)).map(b=>({...pos(b),width:b.offsetWidth,r:Math.atan2(new DOMMatrix(b.style.transform).b,new DOMMatrix(b.style.transform).a)*180/Math.PI}))
 if(all)$('grip').style.opacity='0'
 await Promise.all(els.map(async(e,j)=>{
 const a=pos(e),dx=target.x-a.x,dyEnd=target.y-a.y,small=23/e.offsetWidth
 e.style.zIndex=20+j
 e.style.marginTop=dy+'px'
 await pause(48*j)
 const points=[]
 for(let q=0;q<=24;q++){
  const u=q/24,v=1-u
  const y=dy*v*v*v+3*v*v*u*(dy+(direct?-76:dy?66:32))+3*v*u*u*(dyEnd-63)+dyEnd*u*u*u
  const x=dx*(3*u*u-2*u*u*u)-Math.sin(Math.PI*u)*(direct?14:6)
  points.push({marginTop:y+'px',marginLeft:x+'px',rotate:(-8*Math.sin(u*Math.PI)+6*u)+'deg',scale:1-(1-small)*u*u*(2-u),opacity:Math.min(1,(1-u)*11)})
 }
 await animate(e,points,direct?440:480,'cubic-bezier(.26,.55,.36,1)')
 e.style.visibility='hidden';tick();jolt($('bag'),.53)
 }))
 saved.unshift(...pending.splice(all?0:k,all?pending.length:1));update()
 $('grip').style.opacity=''
 if(!pending.length){endHand();say('STASHED ×'+els.length)}
 else fan(false,rest)
 locked=false
}
function examine(k){
 if(locked)return
 article=k;const i=items()[k];$('object').hidden=false;$('fan').hidden=true;$('grip').hidden=true
 $('caption').textContent=stock[i].name+' · Drag to turn';foil.open(i);rustle(.09);animate($('object'),[{scale:'.65'},{scale:'1'}],207)
}
function back(){
 article=-1;$('object').hidden=true;$('fan').hidden=false;$('grip').hidden=false;tick()
}
$('turn').onclick=()=>foil.flip();$('return').onclick=back
$('bag').onclick=()=>collect(true)
function stop(){
 if(!hold)return
 clearTimeout(hold.timer);hold.anim.cancel();hold=null;pay.classList.remove('holding')
}
function start(id){
 if(hold||!free()||pay.disabled)return
 audio();tick();pay.classList.add('holding')
 hold={id,anim:pay.querySelector('span').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:460,fill:'forwards'}),timer:setTimeout(()=>{stop();buy()},460)}
}
pay.onpointerdown=e=>{allowPickup=state==='full';if(!e.isPrimary||e.button||state!=='idle')return;pay.setPointerCapture(e.pointerId);start(e.pointerId)}
pay.onpointermove=e=>{if(hold?.id!==e.pointerId)return;const b=pay.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)stop()}
pay.onpointerup=pay.onpointercancel=pay.onlostpointercapture=e=>{if(hold?.id===e.pointerId)stop()}
pay.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&state==='idle'){e.preventDefault();if(!e.repeat)start('key')}}
pay.onkeyup=()=>{if(hold?.id==='key')stop()}
pay.onclick=e=>{if(state==='full'&&(allowPickup||e.detail===0))collect()}
let trayTouch
$('hatch').onpointerdown=e=>{if(state==='full'&&e.isPrimary){$('hatch').setPointerCapture(e.pointerId);trayTouch=e.clientY}}
$('hatch').onpointerup=e=>{if(!e.isPrimary||trayTouch===undefined)return
 const sweep=(e.clientY-trayTouch)/scale>34;trayTouch=undefined
 if(sweep&&state==='full')collect(false,true)
}
$('hatch').onpointercancel=()=>{trayTouch=undefined}
$('hatch').onclick=collect
window.addEventListener('blur',stop,{signal})
document.addEventListener('visibilitychange',stop,{signal})
dialog.onkeydown=e=>{
 if(state==='hand'&&mode==='saved'&&article<0&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  $(e.key==='ArrowLeft'?'prev':'next').click()
 }
}
rack();soundKey();wallet(bank);document.fonts.ready.then(logo)
update()
if(!reduced)dialog.animate([{transform:'translateY(-100%)'},{transform:'translateY(0)'}],{duration:310,easing:'cubic-bezier(.18,.8,.24,1)'})
}
