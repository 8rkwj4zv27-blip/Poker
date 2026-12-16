// Run from repository root. Exercises the lab fixtures, production evaluator, award settlement
// and KO attribution. DOM, coin flights, key presses and post-hand screens are simulated.
const {buildContext,stubEl}=require('./fixtures/scoring-harness.js'),fs=require('fs'),vm=require('vm'),assert=require('assert');
async function test(mode,hand,kind,small){
 const i='SDM'.indexOf(mode),c=buildContext(), L={small,mode,hand,kind,sound:false,rate:1,opts:{title:[0,2,1][i],move:1,flight:true,hit:i,voice:i,finish:2,unused:2,pick:100,travel:245,stagger:107,pause:90,home:290,read:500,action:'Auto'}},noop=()=>{},el=()=>Object.assign(stubEl(),{removeEventListener:noop,removeAttribute:noop,append:noop,replaceChildren:noop,click(){this.onclick?.({detail:0})}});
 const elements={};c.document.getElementById=k=>elements[k]??=el();c.document.createElement=el;c.document.readyState='loading';
 Object.assign(c,{parent:{lab:L,document:c.document},TableIntro:{uninstall:noop},Event:class{},CoinTable:{bet:noop,layout:noop,restyleBank:noop,payout:noop,sweep:noop},seatEls:{},SHOWDOWN_RAIL_TIMING:{readableHoldMs:1050},setTimeout:fn=>queueMicrotask(fn)});
 c.window.CoinWorld=c.CoinWorld={tray:noop,zones:{pot:{list:[]}},OPT:{},sfx:noop};
 for(let k of 'initSeats cardClass updateJackpot applyRunTheme updateArcadeHUD clearAllCardDOM hideResultCard resetPile bankPile hideHudResultConsole hideReview clearHumanReadouts closeRaisePanel renderBank updateInvestedReel updateSeatReels syncCardRow updateHandInstrument updateActionControls renderHandLimit renderPot paintBanner paintCRT showAwardConsole hideAwardConsole showHudResultConsole waitForAwardPot presentShowdownRail showShowdownRailResult clearShowdownRailPresentation freezeSeatStack turnCard swapFace celebrateWinnerSeat highlightWinningCards maybeTableTalk resetShowdownRailPresentation paintPotValue'.split(' '))c[k]=noop;
 // Run the production renderer with seat action slots. Missing display labels must fail here.
 const pres=fs.readFileSync('js/06-presentation.js','utf8');
 const render=pres.slice(pres.indexOf('function render(){'),pres.indexOf('\n}',pres.indexOf('function render(){'))+2);
 c.CoinTable.shownPot=c.CoinTable.potCoins=()=>0;
 c.makeSeat=p=>({root:el(),chips:el(),cardsContainer:Object.assign(el(),{children:[card(),card()]}),actionSlot:p.isHuman?null:el()});
 vm.runInContext('initSeats=()=>{for(const p of game.players)seatEls[p.id]=makeSeat(p)};'+render,c,{filename:'06-presentation-render.js'});
 c.window.removeEventListener=noop;c.window.addEventListener=(e,f)=>{if(e==='load')c.run=f};
 c.performance.now=()=>5000;c.motionOff=()=>true;c.coinTableOn=()=>true;c.sleep=c.pacedSleep=async()=>{};
 vm.runInContext('function runShowdownAwardSequence(){};function dealCommunity(){game.board.push(game.deck.pop())};function finishHand(outcome){return resolveEliminations(game,outcome)};function arrangeHandForDisplay(c,cards){return cards};function cardInner(){return ""};function splitHandText(){return {category:""}}',c);

 let clock=5000,restored=0;
 const card=()=>Object.assign(el(),{cloneNode:card,replaceWith:()=>restored++,getBoundingClientRect:()=>({left:60,top:120,width:40,height:60})});
 c.document.getElementById('board').children=[card(),card()];c.document.querySelector=()=>null;c.document.body.append=noop;c.document.createElement=card;c.parent.progress=noop;
 Object.assign(c,{showdownRailSource:card,getComputedStyle:()=>({getPropertyValue:()=>''}),innerWidth:430,innerHeight:828,requestAnimationFrame:fn=>queueMicrotask(()=>fn(clock+=16))});
 const deck=fs.readFileSync('js/dealer-deck.js','utf8');
 vm.runInContext(deck.slice(deck.indexOf('const POINTS ='),deck.indexOf('const flights ='))+';const DealerDeck={POINTS}',c);
 c.waitForAwardPot=async()=>{};
 for(const p of ['showdown','showdown9'])vm.runInContext(fs.readFileSync('js/'+p+'.js','utf8'),c,{filename:p});
 const timer=setInterval(()=>{const b=elements['btn-award-pot-console'];if(b?.onclick)b.click()},5);
 try{await Promise.race([c.run(),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),1400))])}finally{clearInterval(timer)}
 if(L.error)throw Error(L.error);
 assert.deepEqual(L.result,small?(hand===2?[1080,920,0,false]:[920,1080,0,false]):hand===2?[1600,0,0,true]:[0,1600,0,false]);
 assert.equal(vm.runInContext('evaluate7WithCards([...game.players['+(hand===2?0:2)+'].hand,...game.board]).result.cat',c),kind);
 if(mode!=='A')assert.equal(restored,14)
}
(async()=>{for(let small of [true,false])for(let m of 'SDM')for(let h of [2,3])for(let i=0;i<10;i++)await test(m,h,i,small);console.log('120 passed')})().catch(e=>{console.error(e);process.exit(1)})
