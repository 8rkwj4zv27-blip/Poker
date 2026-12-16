// Winning Hand — isolated terminal hand fixtures, using the shipped evaluator and payouts.
(()=>{
'use strict';
const L=parent.lab, H=L.hand, B=L.mode==='B', C=L.mode==='C', big=!L.small, lost=H===3;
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
 const stake=big?800:80, start=big?800:1000;
 Object.assign(g,{handNumber:1,phase:'turn',over:false,_transitioning:false,_humanCardsVisible:true,
 _humanStart:start,_handStartedAt:Date.now(),_humanAllIn:big,handActions:[],deck:createDeck(),pot:0,dealerIndex:0,currentBet:0,smallBlind:10,bigBlind:20});
 function cards(s){return s.split(' ').map(k=>{const i=g.deck.findIndex(c=>c.rank+c.suit===k);if(i<0)throw Error(k);return g.deck.splice(i,1)[0]})}
 g.buyIns=g.startingStack=start;
 g.players.forEach((p,i)=>{
   p.chips=p===r&&big?stake:start;
   Object.assign(p,{_handStartChips:p.chips,inHand:true,folded:i!==0&&p!==r,_holeRevealed:[true,true],acted:true,allIn:false,totalBetHand:0,betThisRound:0});
   if(p.folded)stageAction(p,'fold');
 });
 const [win,lose,board,river]=[
 ['A♠ Q♦','K♣ J♦','3♣ 8♥ 2♠ 9♦','6♥'],
 ['K♠ Q♦','A♣ J♦','3♣ 8♥ 2♠ 9♦','K♥'],
 ['K♠ 9♠','A♣ A♦','K♣ 8♥ 2♠ 9♦','3♥'],
 ['K♠ K♦','A♣ A♦','3♣ 8♥ 2♠ 9♦','K♥'],
 ['9♠ 10♦','A♣ A♦','6♣ 7♥ 2♠ Q♦','8♥'],
 ['A♥ 4♥','A♣ A♦','3♥ 8♥ 2♠ 9♦','K♥'],
 ['K♠ K♦','A♣ A♦','7♣ 7♥ 2♠ 9♦','K♥'],
 ['K♠ K♦','A♣ A♦','K♣ 7♥ 2♠ 9♦','K♥'],
 ['9♥ 10♥','A♣ A♦','6♥ 7♥ 2♠ Q♦','8♥'],
 ['A♥ K♥','A♣ A♦','10♥ J♥ 2♠ 9♦','Q♥']
 ][L.kind];
 me.hand=cards(lost?lose:win);r.hand=cards(lost?win:lose);
 g.board=cards(board);g.deck.push(...cards(river));
 g.players.forEach(p=>{if(p.folded)p.hand=[g.deck.shift(),g.deck.shift()]});
 assignBlinds();g.positions=computePositions();
 id('actions-row').classList.remove('hidden');id('actions-row').classList.add('disabled');
 
 if(big)g.handActions=[{id:r.id,name:r.name,action:'allin',street:'turn',amount:stake},{id:me.id,name:me.name,action:'call',street:'turn',amount:stake}];
 render();CoinTable.layout();CoinTable.restyleBank();
 parent.document.getElementById('message').textContent='';
 if(L.preview){setBanner('SHOWDOWN');return}
 if(L.mode!=='A'){CoinWorld.OPT.potShape='rows';direct(r)}
 else if(L.loop){const auto=setInterval(()=>{if(key.onclick&&key.getBoundingClientRect().width){clearInterval(auto);key.click()}},1100)}
 setBanner(big?'All in · one card to come':H?'Called · one card to come':'Last to act');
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
   await advancePhase();render()
   g.phase='showdown';await handleShowdown();
 }
 if(lost&&big){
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
   try{await scene.play(gate)}finally{if(!L.gathering)scene.restore()}
 };
}
function makeScene(pot,r){
 let o=L.opts;const winner=game.players.find(p=>p.id===pot.winnerIds[0]);
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 const center=el=>{const b=el.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height}};
 const ordered=arrangeHandForDisplay(pot.cat,pot.cards);
 const source=ordered.map(c=>showdownRailSource(c,winner));
 const extras=Array.from(seatEls[(lost?game.players[0]:r).id].cardsContainer.children);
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
 const category=['HIGH CARD','ONE PAIR','TWO PAIR','THREE OF A KIND','STRAIGHT','FLUSH','FULL HOUSE','FOUR OF A KIND','STRAIGHT FLUSH','ROYAL FLUSH'][pot.cat];
 const detail=['ACE HIGH','PAIR OF KINGS','KINGS & NINES','THREE KINGS','TEN HIGH','ACE HIGH · HEARTS','KINGS OVER SEVENS','FOUR KINGS','TEN HIGH · HEARTS','HEARTS'][pot.cat];
 const losing=['KING HIGH','ACE HIGH','PAIR OF ACES','PAIR OF ACES','PAIR OF ACES','PAIR OF ACES','ACES & SEVENS','ACES & KINGS','PAIR OF ACES','PAIR OF ACES'][pot.cat];
 const potText=Number(pot.amount).toLocaleString('en-GB');
 const pile=id('dealer-deck');
 const topCard=Array.from(pile.children||[]).reverse().find(c=>c.style.visibility!=='hidden');
 const deck=center(topCard||pile), holder=id('hud-mid').querySelector('.seat.you');
 const panel=id('hand-strength'),banner=id('banner'),meter=id('hud-invested'),label=document.querySelector('.bet-this-hand .instrument-label');
 const old=[panel,banner,meter,label].filter(Boolean).map(n=>[n,n.style.cssText,n.innerHTML]);
 const mid=board.y+22;
 // Keep an equal inset around the card row below the 30px legend.
 const inset=10, legend=30, gap=pot.cat===6?12:0;
 const cw=Math.min(59,(W-2*(inset+12)-gap-52)/5),pitch=cw+13;
 const rowWidth=cw+4*pitch+gap;
 const rowHeight=Math.max(...items.slice(0,5).map(a=>cw*a.pos.h/a.pos.w));
 const plate=document.createElement('div'),caption=document.createElement('div');
 const gold='#ffe098',tier=[0,0,1,1,2,2,2,3,3,4][pot.cat];
 plate.style.cssText='position:absolute;left:'+((W-rowWidth)/2-inset)+'px;top:'+(mid-rowHeight/2-inset-legend)+'px;width:'+(rowWidth+2*inset)+'px;height:'+(rowHeight+2*inset+legend)+'px;box-sizing:border-box;border:2px solid #637997;border-radius:12px;opacity:0;overflow:hidden';
 caption.style.cssText='position:absolute;top:0;left:0;width:100%;height:30px;display:flex;align-items:center;justify-content:center;gap:13px;font:12px var(--font-hdr);color:'+gold+';text-shadow:0 2px #000';
 plate.append(caption);layer.prepend?.(plate);
 // The fixture boots mid-hand. Retire orphan sprites left by the initial bank view.
 if(L.small&&CoinWorld.active){
   const live=new Set([...Object.values(CoinWorld.zones).flatMap(z=>z.list),...CoinWorld.active].flatMap(b=>[b.el,b.sh]));
   for(const node of document.querySelectorAll('.ct-air > .cl-chip,.ct-shadows > .ct-shadow'))if(!live.has(node))node.remove()
 }
 const well=CoinWorld.zones.pot;
 if(well?.list.length&&CoinWorld.tidyZone&&!CoinWorld.zoneBusy(well)){well.shape='rows';well.neat=false;CoinWorld.tidyZone(well)}
 const levels=['win-card','win-card-strong','win-card-hero'];
 for(const a of items){
   const {el,i}=a;
   el.style.pointerEvents=i<5?'auto':'none';
   if(i>=5){
    a.back=document.createElement('div');a.back.className='card back small';
    a.back.style.cssText='position:absolute;left:0;top:0;width:'+deck.w+'px;height:'+deck.h+'px;transform-origin:center;visibility:hidden';
    layer.append(a.back);
    continue
   }
   a.strong=i<[1,2,4,3,5,5,5,4,5,5][pot.cat];
   a.river=ordered[i].rank===game.board[4].rank&&ordered[i].suit===game.board[4].suit;
   a.sheen=document.createElement('div');
   a.sheen.className='showdown-card-shine-clip';
   a.sheen.style.inset='0';
   a.streak=document.createElement('div');
   a.streak.className='showdown-card-shine';
   a.sheen.append(a.streak);
   el.append(a.sheen);
   a.shadow=el.style.boxShadow;
 }
 // The result still belongs to the engine. These are just the two existing CRTs.
 function display(n,primary,secondary,size){
   n.style.flexDirection='column';n.style.padding='1px';n.style.rowGap='4px';
   n.innerHTML='<span class="crt-line-primary" style="font-size:'+size+'px;color:var(--pc-lamp-amber-hi)">'+primary+'</span>'+(secondary?'<span class="crt-line-secondary" style="font-size:8px">'+secondary+'</span>':'');
 }
 // The assembled hand, pot and seat share the same clock. No chip ownership
 // changes here. Offset the existing sprites and leave their physics intact.
 const force=.26+.36*Number(big)+.38*pot.cat/9;
 const wind=()=>!o.hit?0:o.hit===1?108+50*force:178+96*force;
 const contactAt=()=>landing()+wind();
 let particles=[],prepped=false,echo=false,expression=0,clean=true;
 const bay=id('stage-bay'),seat=seatEls[r.id].root;
 function clearHit(){
   if(!clean){
    bay.style.top='';
    for(const n of [plate,seat,...particles.map(p=>p.el)])n.style.translate='';
    for(const p of particles){if(p.sh)p.sh.style.opacity=p.opacity}
    clean=true
   }
   particles=[];prepped=echo=false;expression=0
 }
 function prepare(){
   prepped=true;
   if(o.voice&&L.sound){paper(.095);note(248,510,.067,.028,0,'triangle')}
   if(!o.hit||motionOff())return;
   clean=false;
   const pile=well?.list||[];
   particles=pile.filter(b=>b.el).map((b,j)=>{
     const variation=(j*17+5)%23/23;
     const height=(o.hit===1?7:20)*force*(.26+variation*.85);
     return {el:b.el,sh:b.sh,opacity:b.sh?.style.opacity,delay:12+variation*31,
      ms:76+Math.sqrt(height)*43, height,dx:(variation-.5)*height*.84, sounded:false}
   });
 }
 function stamp(){
   if(!L.sound)return;
   const heavy=o.voice===2, k=(.62+force*.38)*(lost?.85:1);
   // Stock plastic attack, short paper slap and two inharmonic resonances.
   Sound.buttonPress(heavy?'thunk':'key');
   paper((heavy?.32:.24)*k);
   note(heavy?210:375,heavy?70:158,heavy?.164:.088,.155*k,0,'triangle');
   note(heavy?455:820,heavy?242:422,.055,.071*k,.006);
   note(heavy?980:1625,heavy?680:1230,.037,.046*k,.013,'triangle');
   if(heavy)note(145,65,.14,.084*k,.032);
   CoinWorld.sfx('stack',.75*k);
   if(!o.hit){note(630,358,.045,.04,.082,'triangle');note(1230,1080,.039,.021,.135)}
 }
 function recoil(t){
   if(!o.hit||clean||t<0)return;
   const heavy=o.hit===2;
   const amp=(heavy?3.4:1.7)*force;
   const kick=Math.cos(t*.053)*Math.exp(-t/53);
   plate.style.translate='0 '+(amp*1.23*kick)+'px';
   // Moving the felt via transform lifts its negative-z rail over the cloth.
   bay.style.top=Math.round(amp*kick)+'px';
   const age=Math.max(0,t-42);
   const jolt=Math.sin(age*.035)*Math.exp(-age/116)*(lost?.64:1);
   seat.style.translate=(amp*1.3*jolt)+'px '+(-amp*3.6*jolt)+'px';
   if(t>52&&!expression){expression=1;face(r,lost?'smug1':force>.64?'terrified1':'baffled1')}
   if(t>314&&expression===1&&(big||tier>=2)){
     expression=2;face(r,lost?'gloating1':big?'shocked1':'displeased1')
   }
   for(const p of particles){
    const u=clamp((t-p.delay)/p.ms);
    const v=clamp((t-p.delay-p.ms)/(p.ms*.38));
    const h=4*u*(1-u)+.155*4*v*(1-v);
    p.el.style.translate=(p.dx*h)+'px '+(-p.height*h)+'px';

    if(p.sh)p.sh.style.opacity=String((Number(p.opacity||1))*(1-h*.67));
    if(u===1&&!p.sounded){p.sounded=true;if(o.voice&&L.sound)CoinWorld.sfx('bounce',.35+p.height*.029)}
   }
   if(t>445){clearHit();prepped=echo=true}
 }
 function reset(){
   clearHit();
   L.acted=false;L.drawn=false;L.paused=false;time=0;prev=0;dx=dy=0;drag=null;
   caption.innerHTML='<span style="color:'+(lost?'#ffa599':'#93e6ff')+'">'+modeName+'</span><span style="width:2px;height:13px;background:#52617d"></span><span>'+category+'</span>';
   plate.style.background='#121f34';
   plate.style.boxShadow='0 0 0 2px #091224,0 3px #0c1628,inset 0 3px 6px #040914';
   caption.style.background='#0b1627';
   plate.style.borderColor='#637997';L.engaged=false;
   for(const a of items){a.rang=false;a.frame=-1;a.glow=null;if(a.sheen)a.sheen.style.opacity=0}
   if(!lost)for(const n of extras){n.style.translate='0 -5px'}
   for(const a of items){a.selected=a.landed=a.lifted=false}
   for(const [n,css,html] of old){n.style.cssText=css;n.innerHTML=html}
   key.disabled=true;key.textContent='Showdown';
   display(banner,'SHOWDOWN','',10);
 }
 const landing=()=>o.pick*5+o.travel+o.stagger*4+o.pause+100;
 const gilded=()=>o.finish===2&&tier>=3;
 const sweepMs=()=>pot.cat===9?740:pot.cat===8?665:tier>=2?570:430;
 const hold=()=>contactAt()+(o.finish?120+sweepMs()+(gilded()?220:0):220);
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
  if(o.voice){paper(.093);note(strong?418:331,195,.041,.047,0,"triangle");return}
  paper(.21);note(240,72,.074,.082);note(125,58,.11,strong?.095:.052,.006);
  note([330,392,494,587,784][i],[330,392,494,587,784][i],.115,strong?.04:.017,.009,'triangle')
 }
 function verdict(){
  if(L.acted)return;L.acted=true;
  display(panel,detail,'',detail.length>14?9:10);
  display(banner,'BEATS '+losing,'',9);
  if(label)label.textContent='NET';
  meter.textContent=(lost?'-':'+')+pot.amount/2;meter.setAttribute('aria-label','Net '+meter.textContent);
  key.disabled=false;key.textContent=lost?'Award pot':'Collect pot';
  for(const n of [panel,banner,meter])beat(n,[{transform:'perspective(260px) rotateX(-72deg)',filter:'brightness(.5)'},{transform:'perspective(260px) rotateX(6deg)',filter:'brightness(1.75)'},{transform:'none',filter:'brightness(1)'}],220);
  beat(key,[{translate:'0 4px'},{translate:'0 -1px'},{translate:'0 0'}],160);
  if(o.voice)stamp();else{
  latch(.52+tier*.1);
  if(!lost&&tier>0)[392,493.88,587.33,784,987.77,1174.66].slice(0,tier+2).forEach((f,i)=>note(f,f,.23+tier*.068,.032,i*.051));
  if(lost)note(174,110,.28,.06,.04);
  }
  if(o.hit)return;
  if(tier>=3)beat(plate,[{translate:'0 0'},{translate:'0 3px'},{translate:'0 -1px'},{translate:'0 0'}],175);
  face(r,lost?'smug1':'shocked1');
  beat(seatEls[r.id].avatar,[{rotate:'0deg'},{rotate:lost?'6deg':'-8deg'},{rotate:'0deg'}],300)
 }
 function discard(a,t,back){
   const {pos,el}=a,n=a.i-5;
   const u=back?1-clamp((t-n*30)/o.home):clamp((t-o.pick*2-n*72)/340),p=soft(u);
   const leave=o.unused===1,stack=o.unused===2;
   const x=leave?W*.79+n*38:deck.x+(stack?57+n*5:n*1.5);
   const y=leave?deck.y-13:deck.y-(stack?n*6:n*2);
   const angle=p*(leave?[-6,6][n]:stack?0:0);
   const flip=leave?0:clamp((u-.04)/.53);
   const side=flip>.5;
   el.style.visibility=side?'hidden':'visible';a.back.style.visibility=side?'visible':'hidden';
   const node=side?a.back:el, width=side?deck.w:pos.w,height=side?deck.h:pos.h;
   const cx=mix(pos.x,x,p)-Math.sin(Math.PI*p)*32,cy=mix(pos.y,y,p)-Math.sin(Math.PI*p)*17;
   node.style.transform='translate3d('+(cx-width/2)+'px,'+(cy-height/2)+'px,0) rotate('+angle+'deg) scale('+mix(pos.w,leave?32:deck.w,p)/width+') scaleX('+Math.max(.02,Math.abs(Math.cos(flip*Math.PI)))+')';
   node.style.filter='brightness('+(1-p*(leave?.37:.05))+')';
   if(!back&&u===1&&!a.landed){a.landed=true;paper(.12)}
 }
 // Sample the shipped Dealer Flick on the lab clock, including its per-leg easing.
 // One clock keeps half speed, pause and replay in lockstep with the contact cue.
 const dealPath=DealerDeck.POINTS.flick.map(row=>({
   row,curve:row[6]?.slice(13,-1).split(',').map(Number)
 }));
 function curveAt(t,[x1,y1,x2,y2]){
   const cubic=(u,a,b)=>3*u*(1-u)*((1-u)*a+u*b)+u*u*u;
   let lo=0,hi=1;
   for(let n=0;n<11;n++){
     const m=(lo+hi)/2;
     if(cubic(m,x1,x2)<t)lo=m;else hi=m
   }
   return cubic((lo+hi)/2,y1,y2)
 }
 function dealerFlight(a,u,x,y,contact){
   let j=0;
   while(j<dealPath.length-2&&u>dealPath[j+1].row[0])j++;
   const {row:start,curve:easing}=dealPath[j],stop=dealPath[j+1].row;
   const k=u===1?1:curveAt((u-start[0])/(stop[0]-start[0]),easing);
   const at=n=>mix(start[n],stop[n],k);
   const {pos,el}=a,rx=x-pos.x,ry=y-pos.y,d=Math.hypot(rx,ry)||1;
   const weight=.55+.45*clamp(d/230),side=rx<0?-1:1;
   const lift=at(2)*weight,curve=at(7)*weight*side;
   // The leading edge carries through the slot, then friction arrests it.
   const glide=soft(clamp((u-.68)/.25))*(1-ease(contact/86))*Math.min(7,d*.064);
   const p=at(1)+glide/d;
   const cx=pos.x+rx*p-ry/d*curve,cy=pos.y+ry*p+rx/d*curve-lift;
   const settle=Math.sin(Math.PI*clamp(contact/86));
   const angle=at(3)*side*weight+settle*.85*side;
   const scale=mix(1,cw/pos.w,at(1))*at(5)*(1+Math.max(0,lift)*.0018);
   el.style.transform='translate3d('+(cx-pos.w/2)+'px,'+(cy-pos.h/2)+'px,0) perspective(650px) rotate('+angle+'deg) rotateX('+at(4)+'deg) scale('+scale+')';
   const h=Math.max(0,lift);
   el.style.filter='drop-shadow(0 '+(h*.64/scale)+'px '+(1+h*.13)+'px #0008) brightness('+(1+h*.004)+')';
 }
 function draw(t,back=false){
  const base=5*o.pick+o.pause,final=contactAt();
  const dt=t-final, f=o.hit===2?1:.5;
  if(!back&&t>=landing()&&!prepped)prepare();
  const w=back||!o.hit?0:clamp((t-landing())/wind());
  const rise=w<.62?1-(1-w/.62)**3:1-((w-.62)/.38)**3;
  const hop=(o.hit&&!back)?Math.sin(Math.PI*clamp((dt-28)/112))*force:0;
  const flash=o.hit&&!back&&dt>=0?Math.exp(-dt/63):0;
  if(!back&&dt>=0){
    recoil(dt);
    if(dt>=140&&!echo){
      echo=true;
      if(o.voice&&L.sound&&!lost){
        const hz=o.voice===1?1350:895;
        note(hz,hz*1.05,.18,.029);note(hz*2.02,hz*2.06,.116,.012,.018);
        if(force>.7)note(hz*1.5,hz*1.48,.24,.019,.068)
      }
    }
  }
  const reveal=back?1-clamp(t/140):clamp((t-final)/178);
  plate.style.opacity=back?1-clamp(t/220):clamp((t-base+90)/245);
  if(!back&&t>=base&&!L.engaged){L.engaged=true;latch(.32)}
  plate.style.borderColor=t>=final&&tier>=3?'#cda65f':'#627d9a';
  caption.style.opacity=reveal;
  caption.style.transform='translateY('+((1-reveal)*9-2*Math.sin(reveal*Math.PI))+'px)';
  if(!back&&t>=final)verdict();
  for(const a of items){
   if(a.i>=5){discard(a,t,back);continue}
   const {el,i,pos,river,strong}=a;
   const sel=t-i*o.pick;
   const delay=base+i*o.stagger+(pot.cat===6&&i>2?78:0);
   const age=t-delay;
   const u=back?1-clamp((t-(4-i)*17)/o.home):clamp(age/o.travel);
   const contact=age-o.travel;
   const picked=back?u>.01:sel>=0;
   if(a.glow!==picked){
    a.glow=picked;
    if(!picked){el.style.boxShadow=a.shadow}
   }
   if(picked)el.style.setProperty('box-shadow','0 0 0 '+(1.65/mix(1,cw/pos.w,u))+'px '+(strong?'#ffd16a':'#65cf9a')+',0 4px #07101e','important');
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
   const p=rail?soft(clamp((u-.05)/.94)):flick?1-(1-u)**2:soft(u);
   const lift=Math.sin(Math.PI*u),snap=back?0:Math.sin(Math.PI*clamp((sel+1)/128));
   const bounce=back?0:Math.sin(Math.PI*clamp(contact/96));
   const press=back?0:Math.sin(Math.PI*clamp((age+54)/54));
   const pulse=back||o.hit?0:Math.sin(Math.PI*clamp((t-final-i*22)/178));
   const space=i<3?-gap/2:gap/2;
   const pressLift=rise*(o.hit===1?4+5*force:8+12*force);
   const x=W/2+((i-2)*pitch+space)*(1+rise*f*force*.058);
   const y=mid+(rail?0:[2,-1,0,-1,2][i]);
   if(o.flight&&!back&&age>0&&contact<86&&t<landing()&&!motionOff()){
     el.style.zIndex=String(20+i);
     dealerFlight(a,u,x,y,contact);
     a.sheen.style.opacity=0;
     continue
   }
   el.style.zIndex='';
   const height=pressLift+hop*3*f+lift*(flick?9:rail?6:22)+snap*6+bounce*2+pulse*(river?4:1.5);
   const cx=mix(pos.x,x,p)+dx+(rail?0:lift*(i%2?1:-1)*(flick?14:6));
   const cy=mix(pos.y,y,p)+dy-height+press*2+flash*force*3*f;
   const rot=(rail?0:[-2.3,1,-.6,-1.5,2.2][i])*p+lift*(rail?0:flick?12:4)*(i%2?1:-1);
   const scale=mix(1,cw/pos.w,p)*(1+rise*f*(.045+.075*force)+lift*.035+snap*.035+pulse*(river?.045:.012));
   el.style.transform='translate3d('+(cx-pos.w/2)+'px,'+(cy-pos.h/2)+'px,0) rotate('+rot+'deg) scale('+scale+')';
   el.style.filter='drop-shadow(0 '+(height*.6/scale)+'px '+(1+height*.22)+'px #0007) brightness('+(1+flash*(strong?.32:.12)+snap*.15+pulse*.11)+')';
   foil(a,back?-1:t-final);
  }
 }
 // One continuous reflection in table coordinates, clipped by each card.
 // Use the shipped rail's amber gradient and angle. Kickers catch less light.
 function foil(a,t){
   const {i,sheen,streak,pos,strong}=a;
   const u=(t-120)/sweepMs();
   if(!o.finish||u<0||u>=1){sheen.style.opacity=0;return}
   if(!o.voice&&!a.rang&&i===0){a.rang=true;note(1318,1568,.13,.016)}
   const front=mix(-38,rowWidth+20,u), local=front-i*pitch-(i>=3?gap:0);
   const scale=pos.w/cw;
   streak.style.width=20*scale+'px';
   streak.style.transform='translate3d('+local*scale+'px,0,0) skewX(-12deg)';
   streak.style.opacity=strong?(tier===0?.73:.92):.43;
   sheen.style.opacity=1;
   const strength=pot.cat===9?.53:pot.cat===8?.41:.29;
   const goldWash=gilded()&&strong?strength*Math.sin(Math.PI*u)*clamp((front+24)/60):0;
   sheen.style.background=goldWash?'linear-gradient(135deg,rgba(255,222,122,'+goldWash+'),rgba(255,182,40,'+goldWash*.82+'),rgba(255,237,161,'+goldWash+'))':'none';
 }

 async function gather(){
  if(motionOff())return;
  const list=[...items.slice(5).map(a=>a.back),...extras,...items.slice(0,5).reverse().map(a=>a.el)];
  const speed=L.rate;
  const flights=list.map((n,i)=>{
    const b=center(n),d=i*39/speed,flat=i<items.length-5;
    const back=document.createElement('div');
    back.className='card back small';
    back.style.cssText='position:absolute;width:'+deck.w+'px;height:'+deck.h+'px;left:0;top:0;visibility:hidden;transform-origin:center';
    layer.append(back);
    const at=(x,y,w,flip)=>'translate3d('+(x-deck.w/2)+'px,'+(y-deck.h/2)+'px,0) scale('+w/deck.w+') scaleX('+flip+')';
    const dur=(flat?208:355)/speed;
    if(!flat)n.animate([{scale:'1 1'},{scale:'.01 1'}],{duration:105/speed,delay:d,fill:'forwards',easing:'ease-in'});
    return new Promise(done=>setTimeout(()=>{
      n.style.visibility='hidden';back.style.visibility='visible';
      if(i%2===0)paper(.124);
      const anim=back.animate([{transform:at(b.x,b.y,b.w,flat?1:.02)},{transform:at(mix(b.x,deck.x,.25),mix(b.y,deck.y,.25)-14,mix(b.w,deck.w,.26),1),offset:.31},{transform:at(deck.x,deck.y,deck.w,1)}],{duration:dur,easing:'cubic-bezier(.35,.02,.16,1)',fill:'forwards'});
      anim.finished.then(()=>{note(196,78,.052,.049);done()})
    },d+(flat?0:105/speed)))
  });
  plate.animate([{opacity:1},{opacity:0}],{duration:190/speed,delay:420/speed,fill:'forwards'});
  await Promise.all(flights);latch(.5);
  beat(id('dealer-deck'),[{translate:'0 0'},{translate:'2px 2px'},{translate:'-1px 0'},{translate:'0 0'}],130)
 }
 function restore(){
  clearHit();closed=true;key.disabled=false;
  for(const [n,css,html] of old){n.style.cssText=css;n.innerHTML=html}
  meter.setAttribute('aria-label','Bet this hand: '+pot.amount/2);
  for(const a of items){a.sheen?.remove();a.el.classList.remove(...levels)}
  for(const {el,stand,styles} of items){
   for(const [n,css] of styles)n.style.cssText=css;
   stand.replaceWith(el)
  }
  if(clicked&&!motionOff()){
    const css=document.createElement('style');
    css.textContent='#board .card,.seat-cards .card{visibility:hidden!important}';
    document.head.append(css)
  }
  layer.remove();L.scene=null;
 }
 async function play(gate){
  const paid=gate().then(()=>{clicked=true;L.paused=false});
  const flip=id('console-flip');
  const release=key.onclick;
  key.onclick=()=>{if(returning||queued||clicked)return;if(o.voice&&L.sound)Sound.buttonPress("thunk");release();flip.classList.add('flipped');key.textContent='Collecting';key.disabled=true};
  reset();
  L.scene={impact:()=>{
    if(returning||clicked||queued||time<landing())return false;
    o=L.opts;reset();time=landing()-16;
    for(const a of items)a.selected=a.landed=a.lifted=true;
    L.engaged=true;face(r,lost?'sly1':'worried1');
    return true
   },change:m=>{queued=m;L.paused=false}};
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
      if(clicked&&time>=hold()){
        L.scene=null;
        if(o.chips&&!motionOff()){
          const finish=finishHand;
          L.gathering=wait(280).then(gather).finally(restore);
          finishHand=async function(...args){await L.gathering;finishHand=finish;return finish(...args)};
          resolve()
        }else gather().then(resolve,reject);
        return
      }
      if(queued&&time>=hold()){returning=true;time=0}
     }else if(time>=o.home+70){queued=null;o=L.opts;returning=false;reset()}
     requestAnimationFrame(frame)
    }catch(err){reject(err)}
   }
   frame(performance.now())
  });
  await paid;flip.classList.remove('flipped');
 }
 return {play,restore}
}
window.addEventListener('load',()=>run().catch(e=>{L.error=e.stack;parent.document.getElementById('message').textContent='Replay · '+e.message;console.error(e)}),{once:true});
})();
