// Winning Hand — isolated terminal hand fixtures, using the shipped evaluator and payouts.
(()=>{
'use strict';
const L=parent.lab, H=L.hand, B=L.mode==='B', C=L.mode==='C', big=H>=2, lost=H===3;
const id=k=>document.getElementById(k), key=id('btn-award-pot-console');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const beat=(el,frames,ms)=>{if(el&&!motionOff())el.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.72,.25,1)'})};
function face(p,mood){swapFace(seatEls[p.id],p,mood,true)}
// Dry contact transient, resonant body, and a short pitched tail. All timings in seconds.
function note(hz,end,len,level,delay=0,wave='sine'){
 const a=L.context;if(!a||!L.sound||a.state==='closed')return;
 const o=a.createOscillator(),v=a.createGain(),t=a.currentTime+delay;
 o.type=wave;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(level,t+.003);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(v);v.connect(a.destination);o.start(t);o.stop(t+len+.01);
}
function latch(power=1){
 note(950,260,.036,.055*power,0,'triangle');note(176,61,.134,.115*power,.009);note(510,290,.045,.038*power,.056,'triangle');
}
function tick(hz){note(hz,hz*.97,.105,.055);note(hz*2.04,hz*1.96,.048,.017)}
function stageAction(p,type,amount=0){
 p.streetAction={type,label:actionLabel(type,p,amount),amount};
}
async function run(){
 if(!BUILD_VERSION.includes('0.71.4-dev'))throw Error('Unexpected build');
 L.version=BUILD_VERSION;
 TableIntro.uninstall();if(typeof HomeBoot!=='undefined')HomeBoot.finish();
 settings.theme='midnight';settings.sound=L.sound;settings.autoDeal=false;settings.review=false;
 L.mute=on=>{L.sound=on;settings.sound=on;CoinWorld.OPT.sound=on?'on':'off'};
 const random=Math.random;let seed=812;
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const g=startSinglePlayerRun({opponentCount:4,deferHand:true});
 Math.random=random;
 // Only the fixture uses a three-opponent field. Rebuild using the game's native seat map.
 if(g.players.length===5){g.players.pop();initSeats()}
 const [me,,r]=g.players;
 const stake=[20,80,800,800][H], start=big?800:1000;
 Object.assign(g,{handNumber:1,phase:big?'turn':H?'river':'preflop',over:false,_transitioning:false,_humanCardsVisible:true,
 _humanStart:start,_handStartedAt:Date.now(),_humanAllIn:big,handActions:[],deck:createDeck(),pot:0,dealerIndex:0,currentBet:0,smallBlind:10,bigBlind:20});
 function cards(s){return s.split(' ').map(k=>{const i=g.deck.findIndex(c=>c.rank+c.suit===k);if(i<0)throw Error(k);return g.deck.splice(i,1)[0]})}
 g.buyIns=g.startingStack=start;
 g.players.forEach((p,i)=>{
   p.chips=p===r&&big?stake:start;
   Object.assign(p,{_handStartChips:p.chips,inHand:true,folded:i!==0&&p!==r,_holeRevealed:[true,true],acted:true,allIn:false,totalBetHand:0,betThisRound:0});
   if(p.folded)stageAction(p,'fold');
 });
 const [win,lose,board,river]=[
 ['K♠ Q♦','A♣ J♦','3♣ 8♥ 2♠ 9♦','K♥'],
 ['9♠ 10♦','A♣ A♦','6♣ 7♥ 2♠ Q♦','8♥'],
 ['K♠ K♦','A♣ A♦','7♣ 7♥ 2♠ 9♦','K♥'],
 ['K♠ K♦','A♣ A♦','K♣ 7♥ 2♠ 9♦','K♥']
 ][L.kind];
 me.hand=cards(lost?lose:win);r.hand=cards(lost?win:lose);
 g.board=cards(board);g.deck.push(...cards(river));
 g.players.forEach(p=>{if(p.folded)p.hand=[g.deck.shift(),g.deck.shift()]});
 assignBlinds();g.positions=computePositions();
 id('actions-row').classList.remove('hidden');id('actions-row').classList.add('disabled');
 
 if(big)g.handActions=[{id:r.id,name:r.name,action:'allin',street:'turn',amount:stake},{id:me.id,name:me.name,action:'call',street:'turn',amount:stake}];
 render();CoinTable.layout();CoinTable.restyleBank();
 parent.document.getElementById('message').textContent='';
 if(L.preview){setBanner('OPEN LAB TO PLAY');return}
 if(L.mode!=='A')direct(r);
 else if(L.loop){const auto=setInterval(()=>{if(key.onclick&&key.getBoundingClientRect().width){clearInterval(auto);key.click()}},1100)}
 setBanner(big?'All in · one card to come':H?'River · called':'Last to act');
 await wait(240);
 const amounts=H?[stake,stake]:[40,20];
 const bets=[me,r].map((p,i)=>{
   const a=amounts[i];p.chips-=a;p.totalBetHand=p.betThisRound=a;g.pot+=a;p.allIn=!p.chips;
   stageAction(p,p.allIn?'allin':i?'call':'raise',a);
   return CoinTable.bet(p,a,p.allIn);
 });
 render();await Promise.all(bets);await wait(140);
 if(!H){
   r.folded=true;stageAction(r,'fold');g.phase='foldwin';render();await handleFoldWin();
 }else{
   if(big){await advancePhase();render()}
   g.phase='showdown';await handleShowdown();
 }
 if(lost){
   const replay=()=>parent.document.getElementById('again').click();
   startSinglePlayerRun=replay;leaveTable=()=>parent.document.getElementById('menu').click();
 }
 L.done=true;L.result=[me.chips,r.chips,g.pot,r.eliminated];
 id('btn-next-hand').textContent='Replay hand';
 id('btn-next-hand').addEventListener('click',e=>{e.stopImmediatePropagation();parent.document.getElementById('again').click()},{capture:true});
}
function direct(r){
 Object.assign(Showdown.ORDER,{lock:'0',loss:'0',verdict:'rail',opp:'0',callout:'0',river:L.sweat?'peek':'0',runout:'silent',order:'clockwise'});
 settings.sdSmash='off';settings.sdAwardPot='always';settings.sdWinChance=L.sweat;
 const pace=pacedSleep,old=sleep;
 pacedSleep=ms=>pace(ms*.45);
 sleep=ms=>old(ms===SHOWDOWN_RAIL_TIMING.readableHoldMs?0:ms);
 Sound.resultSting=()=>{};
 let pot;
 presentShowdownRail=async p=>{pot=p;return false};
 showHudResultConsole=ps=>{pot=ps[0]};
 const gate=waitForAwardPot;
 waitForAwardPot=async()=>{
   const scene=makeScene(pot,r);
   try{await scene.play(gate)}finally{scene.restore()}
 };
}
function makeScene(pot,r){
 let o=L.opts;const winner=game.players.find(p=>p.id===pot.winnerIds[0]);
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 const center=el=>{const b=el.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height}};
 const ordered=arrangeHandForDisplay(pot.cat,pot.cards);
 const source=ordered.map(c=>showdownRailSource(c,winner));
 source.push(...Array.from(id('board').children).filter(n=>!source.includes(n)));
 if(source.some(e=>!e))throw Error('Missing winning card');
 const W=innerWidth,board=center(id('board'));
 const layer=document.createElement('div');
 layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483000;overflow:hidden';
 document.body.append(layer);
 const items=source.map((el,i)=>{
  const pos=center(el),stand=el.cloneNode(true),css=el.style.cssText;
  stand.style.visibility='hidden';stand.style.opacity='0';
  const styles=[el,...el.querySelectorAll('*')].map(n=>{
   const cs=getComputedStyle(n);
   return [n,n.style.cssText,['width','height','font-size','font-family','line-height','border-radius','padding','color','left','top','right','bottom','margin','box-shadow','background-color','letter-spacing','font-weight','border'].map(k=>[k,cs.getPropertyValue(k)])]
  });
  return {el,i,pos,stand,css,styles}
 });
 for(const a of items){
  const {el,pos,stand,styles}=a;
  el.replaceWith(stand);layer.append(el);
  for(const [node,,props] of styles)for(const [k,v] of props)node.style.setProperty(k,v);
  Object.assign(el.style,{position:'absolute',left:'0',top:'0',right:'auto',bottom:'auto',margin:'0',transformOrigin:'center',width:pos.w+'px',height:pos.h+'px',animation:'none',transition:'none',rotate:'none',translate:'none',scale:'none',willChange:'transform',pointerEvents:'auto',touchAction:'none',cursor:'grab',opacity:'1',visibility:'visible'});
 }
 let time=0,prev=0,returning=false,drag=null,dx=0,dy=0,closed=false,clicked=false,queued=null;
 const modeName=lost?r.name.toUpperCase()+' WINS':'YOU WIN';
 const category=['PAIR OF KINGS','STRAIGHT','FULL HOUSE','FOUR OF A KIND'][L.kind];
 const detail=['QUEEN KICKER','TEN HIGH','KINGS OVER SEVENS','FOUR KINGS'][L.kind];
 const losing=['ACE HIGH','PAIR OF ACES','ACES & SEVENS','ACES & KINGS'][L.kind];
 const potText=Number(pot.amount).toLocaleString('en-GB');
 const deck=center(id('dealer-deck')), holder=id('hud-mid').querySelector('.seat.you');
 const panel=id('hand-strength'),banner=id('banner'),meter=id('hud-invested'),label=document.querySelector('.bet-this-hand .instrument-label');
 const old=[panel,banner,meter,label].filter(Boolean).map(n=>[n,n.style.cssText,n.innerHTML]);
 const caption=document.createElement('div');
 caption.style.cssText='position:absolute;left:0;width:100%;text-align:center;font:16px var(--font-hdr);letter-spacing:1px;line-height:1;color:var(--pc-lamp-amber-hi);text-shadow:0 3px #111723,0 1px 7px #111723;opacity:0';
 layer.append(caption);
 const mid=board.y+17;
 caption.style.top=(mid-76)+'px';
 const levels=['win-card','win-card-strong','win-card-hero'];
 for(const a of items){
   const {el,i}=a;
   el.style.pointerEvents=i<5?'auto':'none';
   if(i>=5){
    a.back=document.createElement('div');a.back.className='card back small';
    a.back.style.cssText='position:absolute;left:0;top:0;transform-origin:center;visibility:hidden';
    layer.append(a.back);
    continue
   }
   a.strong=L.kind===0?i<2:L.kind===3?i<4:true;
   a.river=ordered[i].rank===game.board[4].rank&&ordered[i].suit===game.board[4].suit;
   a.sheen=document.createElement('div');
   a.sheen.style.cssText='position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;background:linear-gradient(112deg,transparent 35%,#ffe19866 44%,#fffef3dc 49%,#ffe9a46b 54%,transparent 63%);background-size:350% 100%';
   el.append(a.sheen);
   a.shadow=el.style.boxShadow;
 }
 // The result still belongs to the engine. These are just the two existing CRTs.
 function display(n,primary,secondary,size){
   n.style.flexDirection='column';n.style.padding='1px';n.style.rowGap='4px';
   n.innerHTML='<span class="crt-line-primary" style="font-size:'+size+'px;color:var(--pc-lamp-amber-hi)">'+primary+'</span>'+(secondary?'<span class="crt-line-secondary" style="font-size:8px">'+secondary+'</span>':'');
 }
 function reset(){
   L.acted=false;L.drawn=false;L.paused=false;time=0;prev=0;dx=dy=0;drag=null;
   caption.textContent=o.title===1?modeName:o.title===0?category:'';
   for(const a of items){a.selected=a.landed=a.lifted=false}
   for(const [n,css,html] of old){n.style.cssText=css;n.innerHTML=html}
   key.disabled=true;key.textContent='Showdown';
   display(banner,'SHOWDOWN','',10);
 }
 const hold=()=>o.pick*5+o.travel+o.stagger*4+o.pause+385;
 const end=()=>hold()+o.read;
 const ease=u=>1-(1-clamp(u))**3;
 const soft=u=>u*u*(3-2*u);
 function paper(gain){
  const ac=L.context;if(!ac||!L.sound||ac.state==='closed')return;
  const b=ac.createBuffer(1,Math.floor(ac.sampleRate*.068),ac.sampleRate),samples=b.getChannelData(0);
  for(let j=0;j<samples.length;j++)samples[j]=(Math.random()*2-1)*(1-j/samples.length)**3*gain;
  const src=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=2350;filter.Q.value=.69;src.buffer=b;src.connect(filter);filter.connect(ac.destination);src.start()
 }
 function strike(i,strong){
  paper(.21);note(240,72,.074,.082);note(125,58,.11,strong?.095:.052,.006);
  note([330,392,494,587,784][i],[330,392,494,587,784][i],.115,strong?.04:.017,.009,'triangle')
 }
 function verdict(){
  if(L.acted)return;L.acted=true;
  display(panel,o.title===0?modeName:category,o.title===0?'':detail,o.title===0?12:10);
  display(banner,o.title===0?detail:modeName,'BEATS '+losing,o.title===0?9:12);
  if(label)label.textContent='NET';
  meter.textContent=lost?'-800':'+800';meter.setAttribute('aria-label','Net '+meter.textContent);
  key.disabled=false;key.textContent=(lost?'Award Pot':'Collect')+' · '+potText;
  for(const n of [panel,banner,meter])beat(n,[{transform:'perspective(260px) rotateX(-72deg)',filter:'brightness(.5)'},{transform:'perspective(260px) rotateX(6deg)',filter:'brightness(1.75)'},{transform:'none',filter:'brightness(1)'}],220);
  beat(key,[{translate:'0 4px'},{translate:'0 -1px'},{translate:'0 0'}],160);
  latch(.8);note(392,392,.26,.045,.047);note(587,587,.28,.038,.085);
  face(r,lost?'smug1':'shocked1');
  beat(seatEls[r.id].avatar,[{rotate:'0deg'},{rotate:lost?'6deg':'-8deg'},{rotate:'0deg'}],300)
 }
 function discard(a,t,back){
   const {pos,el}=a,n=a.i-5;
   const u=back?1-clamp((t-n*30)/o.home):clamp((t-o.pick*2-n*72)/340),p=soft(u);
   const leave=o.unused===1,stack=o.unused===2;
   const x=leave?W*.79+n*38:deck.x+(stack?57+n*5:n*1.5);
   const y=leave?deck.y-13:deck.y-(stack?n*6:n*2);
   const angle=p*(leave?[-6,6][n]:stack?[7,-4][n]:0);
   const flip=leave?0:clamp((u-.04)/.53);
   const side=flip>.5;
   el.style.visibility=side?'hidden':'visible';a.back.style.visibility=side?'visible':'hidden';
   const node=side?a.back:el, width=side?30:pos.w,height=side?43:pos.h;
   const cx=mix(pos.x,x,p)-Math.sin(Math.PI*p)*32,cy=mix(pos.y,y,p)-Math.sin(Math.PI*p)*17;
   node.style.transform='translate3d('+(cx-width/2)+'px,'+(cy-height/2)+'px,0) rotate('+angle+'deg) scale('+mix(pos.w,leave?32:30,p)/width+') scaleX('+Math.max(.02,Math.abs(Math.cos(flip*Math.PI)))+')';
   node.style.filter='brightness('+(1-p*(leave?.37:.05))+')';
   if(!back&&u===1&&!a.landed){a.landed=true;paper(.12)}
 }
 function draw(t,back=false){
  const base=5*o.pick+o.pause,final=hold()-340;
  const reveal=back?1-clamp(t/140):clamp((t-final)/178);
  caption.style.opacity=reveal;
  caption.style.transform='translateY('+((1-reveal)*9-2*Math.sin(reveal*Math.PI))+'px)';
  if(!back&&t>=final)verdict();
  for(const a of items){
   if(a.i>=5){discard(a,t,back);continue}
   const {el,i,pos,river,strong}=a;
   const sel=t-i*o.pick;
   const delay=base+i*o.stagger+(L.kind===2&&i>2?78:0);
   const age=t-delay;
   const u=back?1-clamp((t-(4-i)*17)/o.home):clamp(age/o.travel);
   const contact=age-o.travel;
   const picked=back?u>.01:sel>=0;
   if(a.glow!==picked){
    a.glow=picked;
    if(picked){
     el.style.boxShadow='';el.classList.add('win-card');
     if(strong)el.classList.add('win-card-strong');
     if(river&&strong)el.classList.add('win-card-hero');
    }else{el.classList.remove(...levels);el.style.boxShadow=a.shadow}
   }
   if(!back&&picked&&!a.selected){
    a.selected=true;note(820+95*i,360+70*i,.047,.048,0,'triangle');paper(.065);
    if(i===0)face(r,lost?'smug1':'worried1')
   }
   if(!back&&age>=0&&!a.lifted){
    a.lifted=true;paper(.115);
    if(o.move===1){note(1250,310,.027,.04,0,'triangle');note(216,82,.044,.044,.015)}
    if(!lost&&i===0){latch(.4);beat(holder,[{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],145)}
   }
   if(!back&&contact>=0&&!a.landed){a.landed=true;strike(i,strong)}
   const flick=o.move===0,rail=o.move===1;
   const p=rail?soft(clamp((u-.12)/.74)):flick?1-(1-u)**2:soft(u);
   const lift=Math.sin(Math.PI*u),snap=back?0:Math.sin(Math.PI*clamp((sel+1)/128));
   const bounce=back?0:Math.sin(Math.PI*clamp(contact/96));
   const press=back?0:Math.sin(Math.PI*clamp((age+54)/54));
   const pulse=back?0:Math.sin(Math.PI*clamp((t-final-i*22)/178));
   const space=L.kind===2?i<3?-5:7:0;
   const x=W/2+(i-2)*73+space;
   const y=mid+(rail?0:[2,-1,0,-1,2][i]);
   const height=lift*(flick?9:rail?6:22)+snap*6+bounce*2+pulse*(river?4:1.5);
   const cx=mix(pos.x,x,p)+dx+(rail?0:lift*(i%2?1:-1)*(flick?14:6));
   const cy=mix(pos.y,y,p)+dy-height+press*2;
   const rot=(rail?0:[-2.3,1,-.6,-1.5,2.2][i])*p+lift*(rail?0:flick?12:4)*(i%2?1:-1);
   const scale=mix(1,62/pos.w,p)*(1+lift*.035+snap*.035+pulse*(river?.045:.012));
   el.style.transform='translate3d('+(cx-pos.w/2)+'px,'+(cy-pos.h/2)+'px,0) rotate('+rot+'deg) scale('+scale+')';
   el.style.filter='drop-shadow(0 '+(height*.6/scale)+'px '+(1+height*.22)+'px #0007) brightness('+(1+snap*.15+pulse*.11)+')';
   const pass=back?-1:o.light===1?(t-final+45-i*33)/230:o.light===2?(t-final-i*47)/145:-1;
   a.sheen.style.opacity=pass>0&&pass<1?Math.sin(pass*Math.PI):0;
   a.sheen.style.backgroundPosition=(100-clamp(pass)*100)+'% 50%';
  }
 }
 function restore(){
  closed=true;key.disabled=false;
  for(const [n,css,html] of old){n.style.cssText=css;n.innerHTML=html}
  meter.setAttribute('aria-label','Bet this hand: 800');
  for(const a of items){a.sheen?.remove();a.el.classList.remove(...levels)}
  for(const {el,stand,styles} of items){
   for(const [n,css] of styles)n.style.cssText=css;
   stand.replaceWith(el)
  }
  layer.remove();L.scene=null;
 }
 async function play(gate){
  const paid=gate().then(()=>{clicked=true;L.paused=false});
  reset();
  L.scene={change:m=>{queued=m;L.paused=false}};
  layer.onpointerdown=e=>{
   if(o.action!=='Touch'||returning||time<hold())return;
   layer.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];tick(300)
  };
  layer.onpointermove=e=>{if(drag){dx=(e.clientX-drag[0])*.38;dy=(e.clientY-drag[1])*.42}};
  layer.onpointerup=()=>{if(drag&&(Math.hypot(dx,dy)<5||dy>30))key.click();drag=null};
  layer.onpointercancel=()=>drag=null;
  await new Promise((resolve,reject)=>{
   function frame(now){
    try{
     if(closed)return;
     const dt=prev?Math.min(50,now-prev):0;prev=now;
     if(!L.paused||clicked)time+=dt*L.rate;
     if(!drag){dx*=.74;dy*=.74}
     if(returning||time<=hold()+70||drag||Math.abs(dx)+Math.abs(dy)>.02||!L.drawn){draw(time,returning);L.drawn=time>=hold()}
     if(!returning){
      parent.progress(clamp(time/hold()));
      if(!clicked&&!queued&&time>end()&&(o.action==='Auto'||L.loop))key.click();
      if((clicked||queued)&&time>=hold()){returning=true;time=0;if(clicked)L.scene=null}
      }else if(time>=o.home+70){
       if(queued&&!clicked){queued=null;o=L.opts;returning=false;reset()}
       else{resolve();return}
     }
     requestAnimationFrame(frame)
    }catch(err){reject(err)}
   }
   frame(performance.now())
  });
  await paid;
 }
 return {play,restore}
}
window.addEventListener('load',()=>run().catch(e=>{L.error=e.stack;parent.document.getElementById('message').textContent='Replay · '+e.message;console.error(e)}),{once:true});
})();
