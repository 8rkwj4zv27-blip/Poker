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
 Object.assign(Showdown.ORDER,{lock:'0',verdict:'rail',opp:'0',callout:'0',river:L.sweat?'peek':'0',runout:'silent',order:'clockwise'});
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
 const source=ordered.map(c=>showdownRailSource(c,winner)).concat(Array.from(seatEls[lost?"you":r.id].cardsContainer.children));
 if(source.some(e=>!e))throw Error('Missing winning card');
 const W=innerWidth,Ht=innerHeight, board=center(id('board')),opp=center(seatEls[r.id].root);
 const layer=document.createElement('div'),shade=document.createElement('div');
 layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483000;overflow:hidden';
 shade.style.cssText='position:absolute;inset:0;background:radial-gradient(ellipse '+Math.max(65,opp.w*.8)+'px '+Math.max(74,opp.h*.8)+'px at '+opp.x+'px '+opp.y+'px,transparent 25%,#090609 100%);mask-image:linear-gradient(black 0% 67%,rgba(0,0,0,'+o.dash/100+') 79%,transparent 91%)';
 layer.append(shade);document.body.append(layer);
 const items=source.map((el,i)=>{
  const pos=center(el),stand=el.cloneNode(true),css=el.style.cssText;
  stand.style.visibility='hidden';stand.style.opacity='0';
  const styles=[el,...el.querySelectorAll('*')].map(n=>{
   const cs=getComputedStyle(n);
   return [n,n.style.cssText,['width','height','font-size','font-family','line-height','border-radius','padding','color','left','top','right','bottom','margin','box-shadow','background-color','letter-spacing','font-weight','border'].map(k=>[k,cs.getPropertyValue(k)])]
  });
  return {el,i,pos,stand,css,styles}
 });
 const others=[...id('board').children,...seatEls.you.cardsContainer.children,...seatEls[r.id].cardsContainer.children].filter(n=>!source.includes(n)).map(n=>[n,n.style.filter]);
 for(const a of items){
  const {el,pos,stand,styles}=a;
  el.replaceWith(stand);layer.append(el);
  for(const [node,,props] of styles)for(const [k,v] of props)node.style.setProperty(k,v);
  Object.assign(el.style,{position:'absolute',left:'0',top:'0',right:'auto',bottom:'auto',margin:'0',transformOrigin:'center',width:pos.w+'px',height:pos.h+'px',animation:'none',transition:'none',rotate:'none',translate:'none',scale:'none',willChange:'transform',pointerEvents:'auto',touchAction:'none',cursor:'grab',opacity:'1',visibility:'visible'});
 }
 let time=0,prev=0,returning=false,drag=null,dx=0,dy=0,closed=false,clicked=false;
 let mode=L.mode;
 function presentation(){
  const seat=seatEls[r.id].root,foes=game.players.filter(p=>p!==r&&!p.isHuman).map(p=>seatEls[p.id].root);
  const dock=center(id('your-seat-dock')).y-center(id('your-seat-dock')).h/2;
  const tray=document.querySelector('#felt .ct-tray[data-tray=well]'),chips=tray&&center(tray).w?center(tray):{x:W/2,y:dock*.7,h:45};
  const me=game.players[0],loser=lost?me:r;
  const who=lost?r.name.toUpperCase()+' WINS':'YOU WIN';
  const title=['PAIR OF KINGS','STRAIGHT','FULL HOUSE','FOUR OF A KIND'][L.kind];
  const detail=['QUEEN HIGH KICKER','SIX TO TEN','KINGS OVER SEVENS','FOUR KINGS'][L.kind];
  const beaten=['ACE HIGH','PAIR OF ACES','TWO PAIR','TWO PAIR'][L.kind];
  const lower=['ACE HIGH','ACES','ACES & SEVENS','ACES & KINGS'][L.kind];
  const their=lost?title:beaten,yours=lost?beaten:title;
  const old=[seat,...foes,id('hand-strength'),id('banner')].map(n=>[n,n.style.cssText]);
  const panel=id('hand-strength'),banner=id('banner'),contents=[panel.innerHTML,banner.innerHTML];
  
  const top=chips.y-chips.h*.5;
  const rim=id('felt').getBoundingClientRect().top;
  const span=top-rim,unit=Math.min(W/430,span/365,1.14);
  const texts=[];
  function line(content,x,y,size,color,delay,max=.94){
   const n=document.createElement('div');
   n.textContent=content;
   n.style.cssText='position:absolute;text-align:center;white-space:nowrap;line-height:1;font-family:var(--font-hdr);text-shadow:0 3px #100d10,0 0 9px #100d10;left:'+x+'px;top:'+y+'px;color:'+color+';font-size:'+Math.min(size*unit,W*max/content.length)+'px';
   layer.append(n);texts.push([n,delay])
  }
  const gold='var(--accent-bright)',cream='var(--ink)',cx=W/2;
  let seatX,seatY,seatScale,loseX,loseY,mid,width;
  
  function layout(){
   texts.splice(0).forEach(([n])=>n.remove());
   const stage=mode==='S',duel=mode==='D';
   seatX=stage?W*.194:duel?W*.15:opp.x;
   seatY=stage?rim+span*.205:duel?rim+span*.222:opp.y;
   seatScale=stage?Math.min(.88,span*.31/opp.h):duel?Math.min(.82,span*.31/opp.h):1;
   mid=rim+span*(stage?.802:duel?.807:.814);
   width=Math.min(W*(stage?.177:duel?.147:.137),span*(stage?.203:.173));
   loseX=stage?W*.635:duel?W*(lost?.756:.395):lost?cx:opp.x;
   loseY=stage?rim+span*.135:duel?rim+span*.127:lost?dock-12:opp.y+opp.h/2+26;
   if(stage){
    line((lost?'YOU':r.name.toUpperCase())+'  /  '+beaten,loseX,rim+span*.265,11,cream,130,.67);
    line(lower,loseX,rim+span*.325,8,gold,205,.62);
    line(who,cx,rim+span*.486,23,gold,400);
    line(title,cx,rim+span*.583,14,cream,515);
   }else if(duel){
    line(r.name.toUpperCase(),W*.395,rim+span*.23,10,lost?gold:cream,60,.24);
    line('YOU',W*.756,rim+span*.23,10,lost?cream:gold,80,.25);
    line(their,W*.395,rim+span*.301,10,lost?gold:cream,150,.274);
    line(yours,W*.756,rim+span*.301,10,lost?cream:gold,190,.32);
    line('VS',W*.57,rim+span*.224,8,gold,140);
    line(winner.hand.map(c=>c.rank+c.suit).join(' '),W*(lost?.395:.756),rim+span*.115,11,cream,110,.27);
    line(who,cx,rim+span*.468,20,gold,450);
    line(title+'  /  '+detail,cx,rim+span*.572,10,cream,530);
   }else{
    line(who,lost?cx:W*.735,rim+span*.593,14,gold,355);
   }
   const fy=(chips.y+dock)*.5+14*unit;
   if(!lost||stage||duel)line(stage?detail:duel?(lost?'YOU':r.name.toUpperCase())+'  /  '+lower:title,cx,Math.min(dock-24,fy+14*unit),11,cream,695,.51);
   const money=lost?'YOU  -800':'YOU  +800';
   line(money,cx,(!lost||stage||duel)?dock-26*unit:dock-72*unit,14,gold,780);
   const bg=stage?'#0b0c0d':duel?'#101017':'#0b0c0d';
   shade.style.cssText='position:absolute;inset:0;background:'+bg+';mask-image:radial-gradient(ellipse '+(opp.w*.79)+'px '+(opp.h*.78)+'px at '+seatX+'px '+seatY+'px, transparent 48%,black 99%),linear-gradient(black 0 '+(top-12)+'px,transparent '+(top+28)+'px,transparent '+(dock-4)+'px,transparent 100%);mask-composite:intersect';
   panel.style.flexDirection='column';panel.style.padding='1px';panel.innerHTML='<span class="crt-line-primary">'+(stage||duel?title:who)+'</span><span style="display:block;margin-top:4px" class="crt-line-secondary">'+(stage||duel?detail:title)+'</span>';
   banner.innerHTML='<span class="crt-line-primary">'+(stage||duel?who:'BEATS '+beaten)+'</span><span style="display:block;margin-top:4px" class="crt-line-secondary">'+(stage||duel?'POT 1,600':lower)+'</span>';
  }
  function update(t,back,amount){
   const p=back?amount:1-(1-clamp(t/405))**3;
   seat.style.translate=(seatX-opp.x)*p+'px '+(seatY-opp.y)*p+'px';
   seat.style.scale=1+(seatScale-1)*p;
   seat.style.zIndex='55';
   foes.forEach(n=>n.style.opacity=1-(mode==='M'?.27:.96)*p);
   for(const [n,d] of texts){
    const k=back?amount:clamp((t-d)/175);
    n.style.opacity=k;n.style.transform='translate(-50%,-50%) translateY('+((1-k)*9)+'px) scale('+(1-.12*(1-k)+.045*Math.sin(k*Math.PI))+')'
   }
   for(const a of items.slice(5)){
    const dir=a.i===5?-1:1;
    const normal=mode==='M';
    const size=normal?a.pos.w:Math.min(W*.096,top*.102);
    const x=normal?a.pos.x:loseX+dir*size*.59,y=normal?a.pos.y:loseY;
    a.el.style.transform='translate3d('+(mix(a.pos.x,x,p)-a.pos.w/2)+'px,'+(mix(a.pos.y,y,p)-a.pos.h/2)+'px,0) rotate('+dir*p*(normal?0:5)+'deg) scale('+mix(1,size/a.pos.w,p)+')';
    a.el.style.filter='brightness('+(1-p*.12)+')';
   }
  }
  return {layout,update,get width(){return width},get mid(){return mid},restore(){old.forEach(([n,css])=>n.style.cssText=css);panel.innerHTML=contents[0];banner.innerHTML=contents[1]}}
 }
 const show=presentation();show.layout();
 let queued=null;
 const hold=()=>Math.max(1050,o.travel+4*o.stagger+o.settle+160);
 const end=()=>hold()+o.read;
 function sound(i){
  if(!L.sound)return;
  const f=[330,392,494,587,784][i];
  note(1460,190,.055,.032*o.paper/100,0,'triangle');
  note(168,62,.095,.085*o.hit/100);
  note(f,f*.99,.19,.045*o.pitch/100);
 }
 function draw(t,back=false){
  const lift=false,fan=mode==='S',focus=false,claim=false;
  const w=show.width,mid=show.mid;
  const gap=Math.min((W-w-44)/4,w*(fan?.956:1.06));
  const amount=back?1-clamp(t/o.home):clamp(t/270);
  show.update(t,back,amount);shade.style.opacity=amount*o.dim/100;
  for(const [n] of others)n.style.filter='brightness('+(1-amount*o.fade/100)+')';
  for(const a of items.slice(0,5)){
   const {el,pos,i}=a,j=i-2;
   const group=o.group&&[1,6,7].includes(pot.cat)&&i>=({1:2,6:3,7:4}[pot.cat]);
   const delay=i*o.stagger+(group?95:0);
   const u=back?1-clamp((t-(4-i)*16)/o.home):clamp((t-delay)/o.travel);
   const eased=u*u*(3-2*u),p=mix(eased,1-(1-u)**4,o.snap/100);
   const arc=Math.sin(Math.PI*u),land=t-delay-o.travel;
   const bump=back?0:Math.sin(clamp(land/o.settle)*Math.PI*2)*Math.exp(-3*clamp(land/o.settle));
   const wave=back?0:Math.sin(Math.PI*clamp((t-hold()+210-i*18)/190));
   const main=pot.cat===4||!group;
   const river=ordered[i]===game.board[4]||ordered[i].rank===game.board[4].rank&&ordered[i].suit===game.board[4].suit;
   const angle=(fan||focus?j*o.fan:claim?j*2:lift?(i%2?2:-2):0);
   const x=lift?pos.x:W/2+j*gap+(group?5:0);
   const y=lift?pos.y-o.lift:mid+(fan||focus?j*j*o.fan*.74:0)+(group?7:0);
   const scale=mix(1,lift?1+o.size/650:w/pos.w,p)*(1+arc*.075+bump*o.impact/220+wave*(river?.126:main?.052:.016));
   const cx=mix(pos.x,x,p)+arc*(i%2?1:-1)*o.arc*.19+dx;
   const cy=mix(pos.y,y,p)-arc*o.arc*(back?.4:1)+bump*o.over-wave*(river?o.lift*.74:main?o.lift*.28:1)+dy;
   const rot=angle*p+arc*(i%2?1:-1)*o.turn+bump*o.turn*.3;
   el.style.transform='translate3d('+(cx-pos.w/2)+'px,'+(cy-pos.h/2)+'px,0) rotate('+rot+'deg) scale('+scale+')';
   el.style.filter='drop-shadow(0 '+((p+arc)*o.shadow/scale)+'px 3px rgba(0,0,0,.43))';
   if(!back&&land>=0&&!a.landed){a.landed=true;if(!L.paused)sound(i)}
  }
 }
 function restore(){
  closed=true;show.restore();
  for(const {el,stand,styles} of items){
   for(const [n,css] of styles)n.style.cssText=css;
   stand.replaceWith(el)
  }
  others.forEach(([n,f])=>n.style.filter=f);layer.remove();L.scene=null;
 }
 async function play(gate){
  const paid=gate().then(()=>{clicked=true;L.paused=false});
  const restart=()=>{L.acted=false;time=0;prev=0;items.forEach(a=>a.landed=false);L.paused=false};
  L.scene={restart,seek:v=>{L.paused=true;time=v*hold();L.drawn=false;draw(time)},change:m=>{queued=m;L.paused=false}};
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
      if(time>=hold()&&!L.acted){L.acted=true;latch(.62);if(o.react){face(r,lost?'smug1':'shocked1');beat(seatEls[r.id].avatar,[{rotate:'0deg'},{rotate:lost?'6deg':'-8deg'},{rotate:'0deg'}],300)}}
      if(!clicked&&!queued&&time>end()&&(o.action==='Auto'||L.loop))key.click();
      if((clicked||queued)&&time>=hold()){returning=true;time=0;if(clicked)L.scene=null}
      }else if(time>=o.home+70){
       if(queued&&!clicked){mode=queued;queued=null;o=L.opts;show.layout();returning=false;restart()}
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
