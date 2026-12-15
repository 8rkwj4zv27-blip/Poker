// Run from repository root. Exercises the lab fixtures, production evaluator, award settlement
// and KO attribution. DOM, coin flights, key presses and post-hand screens are simulated.
const {buildContext,stubEl}=require('./fixtures/scoring-harness.js'),fs=require('fs'),vm=require('vm'),assert=require('assert');
async function test(mode,hand){
 const c=buildContext(), L={mode,hand,sound:false},noop=()=>{},el=()=>Object.assign(stubEl(),{removeEventListener:noop,removeAttribute:noop,append:noop,replaceChildren:noop,click(){this.onclick?.({detail:0})}});
 const elements={};c.document.getElementById=k=>elements[k]??=el();c.document.createElement=el;c.document.readyState='loading';
 Object.assign(c,{parent:{lab:L,document:c.document},TableIntro:{uninstall:noop},Event:class{},CoinTable:{bet:noop,layout:noop,restyleBank:noop,payout:noop,sweep:noop},seatEls:{},SHOWDOWN_RAIL_TIMING:{readableHoldMs:1050},setTimeout:fn=>queueMicrotask(fn)});
 c.window.CoinWorld=c.CoinWorld={tray:noop,zones:{pot:{list:[]}},OPT:{},sfx:noop};
 for(let k of 'initSeats cardClass updateJackpot applyRunTheme updateArcadeHUD clearAllCardDOM hideResultCard resetPile bankPile hideHudResultConsole hideReview clearHumanReadouts closeRaisePanel renderBank updateInvestedReel updateSeatReels syncCardRow updateHandInstrument updateActionControls renderHandLimit renderPot paintBanner paintCRT showAwardConsole hideAwardConsole showHudResultConsole waitForAwardPot presentShowdownRail showShowdownRailResult clearShowdownRailPresentation freezeSeatStack turnCard swapFace celebrateWinnerSeat highlightWinningCards maybeTableTalk resetShowdownRailPresentation paintPotValue'.split(' '))c[k]=noop;
 // Run the production renderer with seat action slots. Missing display labels must fail here.
 const pres=fs.readFileSync('js/06-presentation.js','utf8');
 const render=pres.slice(pres.indexOf('function render(){'),pres.indexOf('\n}',pres.indexOf('function render(){'))+2);
 c.CoinTable.shownPot=c.CoinTable.potCoins=()=>0;
 c.makeSeat=p=>({root:el(),chips:el(),cardsContainer:el(),actionSlot:p.isHuman?null:el()});
 vm.runInContext('initSeats=()=>{for(const p of game.players)seatEls[p.id]=makeSeat(p)};'+render,c,{filename:'06-presentation-render.js'});
 c.window.removeEventListener=noop;c.window.addEventListener=(e,f)=>{if(e==='load')c.run=f};
 c.performance.now=()=>5000;c.motionOff=()=>true;c.coinTableOn=()=>true;c.sleep=c.pacedSleep=async()=>{};
 vm.runInContext('function runShowdownAwardSequence(){};function dealCommunity(){game.board.push(game.deck.pop())};function finishHand(outcome){return resolveEliminations(game,outcome)};function arrangeHandForDisplay(c,cards){return cards};function cardInner(){return ""};function splitHandText(){return {category:""}}',c);
 let frame,button,clock=5000,ops=[];
 const ctx={clearRect:noop,createLinearGradient:()=>({addColorStop:noop}),setTransform:noop,beginPath:noop,clip:noop,rect:noop,moveTo:noop,lineTo:noop,fill:noop,drawImage:noop};
 for(const op of ['save','restore','translate','rotate','scale','fillRect','fillText'])ctx[op]=(...a)=>ops.push([op,a,ctx.fillStyle,ctx.font]);
 Object.assign(c,{Image:class{},devicePixelRatio:3,innerWidth:430,innerHeight:878,matchMedia:()=>({matches:false}),requestAnimationFrame:f=>frame=f});
 c.document.body.append=noop;c.performance.now=()=>clock;
 c.document.createElement=k=>{const e=Object.assign(el(),{getContext:()=>ctx,focus:noop,setPointerCapture:noop});if(k==='button')button=e;return e};
 for(const p of ['showdown','winning-stage','winning-hand'])vm.runInContext(fs.readFileSync('js/'+p+'.js','utf8'),c,{filename:p});
 const timer=setInterval(()=>{const b=elements['btn-award-pot-console'];if(b?.onclick)b.click();;
 if(button&&!button.disabled&&button.onpointerdown){
  const draw=t=>{ops=[];frame(clock=t+5000)};
  draw(460);draw(1550);
  if(process.env.FRAMES)fs.writeFileSync(process.env.FRAMES+mode+'.json',JSON.stringify(ops));
  button.onpointerdown({preventDefault:noop,pointerId:1});draw(2400);button.onpointerup();draw(2650)
 }},5);
 try{await Promise.race([c.run(),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),1200))])}finally{clearInterval(timer)}
 if(L.error)throw Error(L.error);assert.deepEqual(vm.runInContext('evaluate7WithCards([...game.players[0].hand,...game.board]).result.tiebreak',c),[13,7]);assert.deepEqual(L.result,[[1020,980,0,false],[1080,920,0,false],[1600,0,0,true],[0,1600,0,false]][hand]);console.log(mode,hand,L.result)
}
(async()=>{for(let m of 'ABC')await test(m,2)})().catch(e=>{console.error(e);process.exit(1)})