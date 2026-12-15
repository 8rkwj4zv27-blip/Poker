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
 const stage=winningStage({C,r,face,tick,latch,note,wait});
 Object.assign(Showdown.ORDER,{lock:'0',verdict:'rail',river:'0',tiers:'off',opp:'0',callout:'0',runout:'silent',order:'clockwise'});
 if(typeof Knockout!=='undefined')Object.assign(Knockout.order,C?
   {spot:'soft',build:'count',stamp:'big',react:'flinch',socket:'smoke',lights:'crt',gopace:'quick'}:
   {len:'short',build:'0',socket:'static',trail:'0',gopace:'quick'});
 settings.sdSmash='off';settings.sdAwardPot='always';settings.sdWinChance=false;
 const pace=pacedSleep,old=sleep;
 pacedSleep=ms=>pace(Math.round(ms*.48));
 sleep=ms=>old(ms===SHOWDOWN_RAIL_TIMING.readableHoldMs?0:ms);
 Sound.resultSting=()=>{};
 const turn=turnCard;
 turnCard=async function(el,down){
   const river=el===id('board').lastElementChild&&game.board.length===5&&!down;
   if(river)face(r,'smug1');
   const value=await turn.apply(this,arguments);
   if(river){face(r,'shocked1');latch();beat(el,[{scale:'1.32'},{scale:'.96'},{scale:'1'}],260)}
   return value;
 };
 presentShowdownRail=async()=>false;
 showHudResultConsole=showAwardConsole=()=>{};
 waitForAwardPot=()=>stage.show();
 const payout=CoinTable.payout;
 CoinTable.payout=async function(w,n,opts){
  await payout.call(this,w,n,{...opts,fanfare:false,jackpot:C});
  beat(id('hud-left'),[{filter:'brightness(1.9)'},{filter:'brightness(1)'}],320);
 };
 const finish=finishHand;
 finishHand=async function(outcome){await stage.end();return finish.call(this,outcome)};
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
 g.board=big?cards('7♣ 7♥ 2♠ 9♦'):H?cards('Q♠ 8♥ 4♦ A♠ 2♥'):[];
 if(big)g.deck.push(...cards('K♥'));
 g.players.forEach(p=>{if(p.folded)p.hand=[g.deck.shift(),g.deck.shift()]});
 assignBlinds();g.positions=computePositions();
 id('actions-row').classList.remove('hidden');id('actions-row').classList.add('disabled');
 
 if(big)g.handActions=[{id:r.id,name:r.name,action:'allin',street:'turn',amount:stake},{id:me.id,name:me.name,action:'call',street:'turn',amount:stake}];
 render();CoinTable.layout();CoinTable.restyleBank();
 parent.document.getElementById('message').textContent='';
 if(L.preview)return;
 if(B||C)treatment(r);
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