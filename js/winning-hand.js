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
function treatment(r){
 const order=Showdown.ORDER;
 if(typeof Knockout!=='undefined')Object.assign(Knockout.order,B?
  {len:'short',build:'0',stamp:'0',blam:'0',socket:'static',trail:'0',sparks:'0',gopace:'quick',hit:'0',lights:'crt'}:
  {spot:'soft',build:'count',stamp:'big',react:'flinch',socket:'smoke',lights:'crt',gopace:'quick'});
 if(C&&big&&!lost){
   // Seven audible detents under the thumb, cut off on release.
   let ratchet;
   const stop=()=>clearInterval(ratchet);
   key.addEventListener('pointerdown',()=>{
     if(key.disabled||!key.classList.contains('sd-hold'))return;
     stop();latch(.75);let i=0;
     ratchet=setInterval(()=>{tick(285+51*i);if(++i===7)stop()},100);
   });
   ['pointerup','pointercancel','blur'].forEach(k=>window.addEventListener(k,stop,true));
 }
 Object.assign(order,B?{lock:'0',verdict:'stamp',river:'0',tiers:'off',opp:'0',callout:'0',loss:'0'}:
 {river:'peek',verdict:'rail',csparks:'0',ctime:'710',csteps:'7',cfinish:'clack',csettle:'180',crattle:'shiver'});
 settings.sdSmash=C?'monster':'off';settings.sdPickup='ripple';settings.sdForce='big';settings.sdBounce='few';
 settings.sdAwardPot='always';
 const pace=pacedSleep;
 pacedSleep=ms=>pace(Math.round(ms*(B?.42:.76)));
 const oldSleep=sleep;
 sleep=ms=>oldSleep(ms===SHOWDOWN_RAIL_TIMING.readableHoldMs?(B?70:270):ms);
 const originalSting=Sound.resultSting;
 Sound.resultSting=which=>{
   if(lost){note(206,92,.24,.065);return}
   if(B){tick(660);if(H)note(990,980,.14,.043,.055)}
   else if(big)originalSting.call(Sound,which);else latch(.62);
 };
 const turn=turnCard;
 turnCard=async function(el,down,card,small,kind){
   const river=big&&el===id('board').lastElementChild&&game.board.length===5&&!down;
   if(river&&C){face(r,lost?'worried1':'smug1');latch(.48)}
   const result=await turn.apply(this,arguments);
   if(river){face(r,lost?'gloating1':'shocked1');if(C){latch(1.1);beat(el,[{scale:'1.14'},{scale:'.96'},{scale:'1'}],265)}else tick(485)}
   return result;
 };
 const show=showHudResultConsole;
 showHudResultConsole=results=>{
   show(results);
   const label=id('hud-result').querySelector('.hr-label');
   if(label)label.textContent=lost?'POT LOST':!H?'UNCONTESTED':'POT WON';
   if(!big)face(r,H?'displeased1':'relieved1');
   if(C&&H){latch(.8);beat(id('hud-result'),[{translate:'0 -9px'},{translate:'0 3px'},{translate:'0 0'}],200)}
 };
 const showKey=showAwardConsole;
 showAwardConsole=label=>{
   showKey(label);
   if(!/^Award Pot/i.test(label))return;
   const word=key.querySelector('.ak-word');
   if(word)word.textContent=C&&big?'Hold to bank':H?'Bank pot':'Sweep';
   if(!lost)key.setAttribute('aria-label',key.textContent);
 };
 const gate=waitForAwardPot;
 waitForAwardPot=async()=>{
   if(lost||(B&&!H)){
     hideAwardConsole();
     await wait(lost?(B?900:1400):120);return;
   }
   if(B)return gate();
   await new Promise(resolve=>{
     let armed=false;
     key.onpointerdown=e=>{armed=true;key.setPointerCapture(e.pointerId);key.classList.add('loaded');latch(.6)};
     key.onpointercancel=()=>{armed=false;key.classList.remove('loaded')};
     key.onclick=e=>{
       if(e.detail&&!armed)return;
       key.onclick=key.onpointerdown=key.onpointercancel=null;
       key.classList.remove('loaded');latch(1.1);hideAwardConsole();resolve();
     };
   });
 };
 const pay=CoinTable.payout;
 CoinTable.payout=async(w,n,opts)=>{
   if(C){latch();beat(id('hud-frame'),[{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],145)}
   await pay(w,n,{...opts,fanfare:false,jackpot:C&&big&&!lost});
   if(lost){face(r,'smug1');note(146,128,.13,.05);return}
   if(B)tick(880);
   else{latch(.88);note(392,392,.23,.04,.06);note(587,587,.21,.03,.11)}
   beat(id('hud-left'),[{filter:'brightness(1.6)'},{filter:'brightness(1)'}],C?370:170);
 };
}
function stageAction(p,type,amount=0){
 p.streetAction={type,label:actionLabel(type,p,amount),amount};
}
async function run(){
 if(!BUILD_VERSION.includes('0.71.4-dev'))throw Error('Unexpected build');
 L.version=BUILD_VERSION;
 TableIntro.uninstall();if(typeof HomeBoot!=='undefined')HomeBoot.finish();
 settings.sound=L.sound;settings.autoDeal=false;settings.review=false;
 L.mute=on=>{L.sound=on;settings.sound=on;CoinWorld.OPT.sound=on?'on':'off'};
 const random=Math.random;let seed=812;
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const g=startSinglePlayerRun({opponentCount:3,deferHand:true});
 Math.random=random;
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
 me.hand=cards(lost?'A♣ A♦':big?'K♠ K♦':'A♣ Q♥');
 r.hand=cards(lost?'K♠ K♦':big?'A♣ A♦':'J♣ J♦');
 g.board=big?cards('4♣ 8♥ 2♠ 9♦'):H?cards('Q♠ 8♥ 4♦ A♠ 2♥'):[];
 if(big)g.deck.push(...cards('K♥'));
 g.players.forEach(p=>{if(p.folded)p.hand=[g.deck.shift(),g.deck.shift()]});
 assignBlinds();g.positions=computePositions();
 id('actions-row').classList.remove('hidden');id('actions-row').classList.add('disabled');
 if(B||C)treatment(r);
 if(big)g.handActions=[{id:r.id,name:r.name,action:'allin',street:'turn',amount:stake},{id:me.id,name:me.name,action:'call',street:'turn',amount:stake}];
 render();CoinTable.layout();CoinTable.restyleBank();
 parent.document.getElementById('message').textContent='';
 if(L.preview)return;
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
window.addEventListener('load',()=>run().catch(e=>{L.error=e.stack;parent.document.getElementById('message').textContent='Please replay · '+e.message;console.error(e)}),{once:true});
})();