// Visual fixtures only. No hand progression, save or live betting.
(()=>{
const L=parent.lab,id=k=>document.getElementById(k);
window.addEventListener('load',()=>{
TableIntro.uninstall();HomeBoot.finish();Object.assign(settings,{theme:'midnight',sound:false,autoDeal:false,review:false});
const rand=Math.random;let seed=812;
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const g=startSinglePlayerRun({opponentCount:4,deferHand:true});Math.random=rand;
if(g.players.length===5){g.players.pop();initSeats()}
const [me,,r]=g.players;
const stage=document.createElement('div');stage.id='study';document.body.append(stage);
let start,version=0,next=1;
window.addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
window.addEventListener('touchend',e=>{
 const x=e.changedTouches[0].clientX-start.clientX;
 if(Math.abs(x)>55&&Math.abs(x)>Math.abs(e.changedTouches[0].clientY-start.clientY)){L.style=(L.style+(x>0?1:3))%4;L.draw()}
},{passive:true});
function paint(){
 const serial=++version,{style:v,state:s,kind:k}=L,win=s===1,done=!!s;
 if(done)next=s;
 const deck=createDeck(),parse=str=>str.split(' ').map(key=>deck.find(c=>c.rank+c.suit===key));
 const [a,b,board]=[
 ['K♠ Q♦','A♣ J♦','3♣ 8♥ 2♠ 9♦ K♥'],
 ['K♠ K♦','A♣ A♦','7♣ 7♥ 2♠ 9♦ K♥'],
 ['K♠ K♦','A♣ A♦','K♣ 7♥ 2♠ 9♦ K♥'],
 ['A♥ K♥','A♣ A♦','10♥ J♥ 2♠ 9♦ Q♥']
 ][k].map(parse);
 Object.assign(g,{handNumber:1,phase:done?'showdown':'river',over:false,_transitioning:false,_humanCardsVisible:true,_humanStart:800,_handStartedAt:Date.now(),handActions:[],deck,board,pot:done?320:280,dealerIndex:0,currentBet:40,smallBlind:10,bigBlind:20,buyIns:800,startingStack:800});
 g.players.forEach((p,i)=>{
 const fold=i!==0&&p!==r,bet=fold?0:p===r||done?40:0;
 Object.assign(p,{chips:fold?800:680-bet,_handStartChips:800,inHand:true,folded:fold,_reveal:done,_holeRevealed:[done||!i,done||!i],acted:!!i||done,allIn:false,totalBetHand:fold?0:120+bet,betThisRound:bet,hand:fold?[]:(i===0)===(next===1)?a:b});
 p.streetAction=fold?{type:'fold',label:'Fold',amount:0}:i?{type:'bet',label:'Bet 40',amount:40}:done?{type:'call',label:'Call 40',amount:40}:null;
 });
 assignBlinds();g.positions=computePositions();g.toAct=0;render();
 const res=evaluate7WithCards([...a,...board]),ordered=arrangeHandForDisplay(res.result.cat,res.cards);
 const hand=HAND_NAMES[res.result.cat],hero=evaluate7WithCards([...me.hand,...board]).result;
 const who=win?'You win':'Tony wins',title=done?['Pair of kings',hand,'Four kings',hand][k]:'River';
 const status=done?(win?'Tony had ':'You had ')+['ace high','aces & sevens','aces & kings','a pair of aces'][k]:describeMade(hero).split(',')[0];
 const mood=done?(win?'shocked':'smug'):'think';
 id('table-screen').inert=true;document.body.dataset.study=v;
 id('actions-row').classList.remove('hidden','disabled');id('btn-checkcall').textContent='Call 40';
 if(done)showAwardConsole('Award pot · 320');else hideAwardConsole();
 id('banner').textContent=done?who:'Your turn · 40 to call';
 id('hand-strength').textContent=done?title:status;
 seatEls[r.id].avatar.innerHTML=renderFace(r,mood);
 const card=(c,hot=false)=>'<div class="'+cardClass(!c,c,false)+(hot?' gilt':'')+'" aria-label="'+(c?cardLabel(false,c):'Face down')+'">'+(c?cardInner(c):'')+'</div>';
 const seats=g.players.slice(1).map(p=>{
 const active=p===r;
 return '<div class="guest '+(active?'active':'folded')+(active&&s===2?' best':'')+'"><div class="portrait">'+renderFace(p,active?mood:'idle')+'</div><b>'+p.name+'</b><span>'+(active?'$640':'Fold')+'</span></div>'
 }).join('');
 const tray='<div class="pool"><div class="towers"></div><span>Pot <strong>'+g.pot+'</strong></span></div>';
 const pocket=done&&win?[]:me.hand,other=s===2?[]:done?r.hand:[null,null];
 const faces=done?ordered:board;
 stage.className='v'+v+' k'+k+(done?' paid':'');
 stage.innerHTML=v===0?tray+'<div class="hit"></div>':
 `<div class="cloth"></div>${v===3?'<canvas width="215" height="150"></canvas>':''}
 <div class="players">${seats}</div>
 <div class="other">${other.map(c=>card(c)).join('')}</div>
 <div class="bed"><div class="legend">${done?title:'River'}</div>
 <div class="five">${faces.map((c,i)=>card(c,done&&i<[2,5,4,5][k])).join('')}</div></div>
 ${tray}<div class="pack">${card(null)}</div>
 <div class="muck">${done?board.filter(c=>!ordered.includes(c)).map(()=>card(null)).join(''):''}</div>
 <div class="console7">
 <div class="rack"></div><div class="private7">${pocket.map(c=>card(c)).join('')}</div>
 <div class="readout"><strong>${done?who:status}</strong><span>${done?status:'Tony bets 40'}</span></div>
 <div class="balance"><span>Stack</span><b>$${done?'640':'680'}</b><span>${done?'Net':'In pot'}</span><b>${done?(win?'+160':'−160'):'120'}</b></div>
 <div class="keys">${done?'<button>Award pot</button>':'<button disabled>Fold</button><button>Call 40</button><button disabled>Raise</button>'}</div></div>`;
 if(v===3)lake(stage.querySelector('canvas'));
 function stacks(dest,counts){
 counts.forEach((n,i)=>{
 const col=document.createElement('div');dest.append(col);
 for(let j=0;j<n;j++){
 const chip=CoinWorld.makeChip('t'+[0,1,2,1,0][i]);CoinWorld.setFrame(chip,20,1,false);
 chip.el.style.cssText+=';position:absolute;left:0;bottom:'+j*4+'px;width:20px;height:20px;background-size:contain;background-repeat:no-repeat';col.append(chip.el)
 }
 })
 }
 stacks(stage.querySelector('.towers'),done?[3,6,8,5,2]:[3,5,7,4,2]);
 if(v)stacks(stage.querySelector('.rack'),[4,7,6]);
 const key=stage.querySelector('.hit,button:not(:disabled)');
 key.onclick=()=>{
 if(!done){
 const locate=sel=>[...stage.querySelectorAll(sel)].map(n=>n.getBoundingClientRect());
 const from=locate('.five .card').concat(locate(next===1?'.private7 .card':'.other .card'));
 L.state=next;L.draw();
 if(!v||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const positions=new Map([...board,...a].map((c,i)=>[c,from[i]]));
 const move=(el,c,delay,discard)=>{
   const src=positions.get(c),to=el.getBoundingClientRect();
   const dx=src.x-to.x+(src.width-to.width)/2,dy=src.y-to.y+(src.height-to.height)/2;
   el.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+src.width/to.width+')'},{transform:'translateY(-4px)',offset:.86},{transform:'none'}],{duration:discard?360:415,delay,fill:'backwards',easing:'cubic-bezier(.28,.06,.14,1)'});
   el.style.animationDelay=delay+'ms';
 };
 stage.classList.add('taking');
 stage.querySelectorAll('.five .card').forEach((n,i)=>move(n,ordered[i],300+i*119,false));
 const unused=board.filter(c=>!ordered.includes(c));
 stage.querySelectorAll('.muck .card').forEach((n,i)=>move(n,unused[i],i*65,true));
 return
}
 key.onclick=null;
 const duration=matchMedia('(prefers-reduced-motion:reduce)').matches?0:400;
 function fly(n,to,i){
 const a=n.getBoundingClientRect(),b=to.getBoundingClientRect();
 n.animate([{}, {transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale(.45)'}],{delay:i,duration,easing:'cubic-bezier(.55,0,.29,1)',fill:'forwards'})
 }
 if(v&&duration){
 stage.classList.add('sweep');
 stage.querySelectorAll('.towers>div').forEach((n,i)=>fly(n,stage.querySelector(win?'.rack':'.active'),i*38));
 stage.querySelectorAll('.card:not(.pack .card)').forEach((n,i)=>{fly(n,stage.querySelector('.pack'),360+i*40);setTimeout(()=>{n.className='card back';n.innerHTML=''},470+i*40)})
 }
 setTimeout(()=>{if(serial===version){L.state=0;L.draw()}},v&&duration?1150:0)
 };
 parent.document.getElementById('message').textContent='';
}
L.paint=paint;paint()
},{once:true});

function lake(canvas){
 const ctx=canvas.getContext('2d');let seed=9;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
 const sky=ctx.createLinearGradient(0,22,0,102);
 ['#212037','#53416b','#b96072','#fe9466','#ffdd8e'].forEach((c,i)=>sky.addColorStop(i/4,c));box(0,0,215,150,sky);
 for(let i=0;i<72;i++)box(rnd()*215,rnd()*66,1,1,'#ffebbf99');
 for(let y=-12;y<=12;y++){const w=Math.round(Math.sqrt(151-y*y));box(149-w,68+y,2*w,1,'#fff5b9')}
 for(let i=0;i<36;i++)box(rnd()*215,52+rnd()*34,3+rnd()*25,1,'#ffbe9470');
 for(let j=0;j<3;j++)for(let x=0;x<215;x++){
 const h=Math.round(77+j*10+Math.sin(x*.066+j*7)*8+Math.cos(x*.14+j)*3+Math.sin(x*.34)*1.4+rnd()*2);
 box(x,h,1,115-h,['#995068','#633955','#392944'][j]);
 }
 for(let y=105;y<148;y++){
 box(0,y,215,1,y<113?'#af5862':y<122?'#734059':'#38293f');
 for(let i=0;i<8;i++)box(rnd()*215,y,1+rnd()*10,1,'#ffac793b');
 box(144+rnd()*12,y,rnd()*10,1,'#ffe58b');
 }
 for(let i=0;i<140;i++){
 const x=rnd()*215,h=8+Math.pow(Math.abs(107-x)/107,5)*54*rnd(),bottom=110+Math.abs(x-107)*.2+rnd()*7;
 for(let t=0;t<h;t++){const w=Math.floor((.11+rnd()*.1)*t);box(x-w,bottom-h+t,1+w*2,1,'#1e1d30')}
 box(x-1,bottom,3,6,'#1e1d30')
 }
}
})();
