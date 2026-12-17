#!/usr/bin/env node
"use strict";

/* Focused regression checks for the data-driven Career foundation. These
   run the real registry and Career transaction functions in isolated VM
   contexts, with only the table-launch and storage edges stubbed. */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const mathSource = fs.readFileSync(path.join(root, 'js/01-poker-math.js'), 'utf8');
const supportSource = fs.readFileSync(path.join(root, 'js/02-support-systems.js'), 'utf8');
const opponentSource = fs.readFileSync(path.join(root, 'js/03-opponents.js'), 'utf8');
const modesSource = fs.readFileSync(path.join(root, 'js/04-modes-and-scoring.js'), 'utf8');
const engineSource = fs.readFileSync(path.join(root, 'js/05-game-engine.js'), 'utf8');
const wiringSource = fs.readFileSync(path.join(root, 'js/07-ui-wiring.js'), 'utf8');
// the DEV panel and wireUI() (moved to 09-controls.js, audit F2), read together
const devSource = ['js/08-dev-mode.js', 'js/09-controls.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');

function sliceBetween(source, start, end){
  const from = source.indexOf(start);
  const to = source.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'source slice ' + start);
  return source.slice(from, to);
}

const registryCode = sliceBetween(modesSource, 'const CAREER_START_BANKROLL', '/* ============================================================\n   ELIMINATION MODE');
/* The REAL opponent systems, so a roster drawn in these checks is drawn by
   the same pickPersonalities()/assignFaceColors() a real table uses rather
   than by a stub that could drift from them. */
const shuffleCode = sliceBetween(mathSource, 'function shuffle(deck){', 'function cardKey');
const faceColorCode = sliceBetween(supportSource, 'const FACE_COLORS = [', '/* One entry per art batch');
const assignColorCode = sliceBetween(supportSource, 'function assignFaceColors(players){', 'function faceHue');
const personalityCode = sliceBetween(opponentSource, 'const PERSONALITIES_ALL = [', 'const RANDOM_FIRST_NAMES');
const randomNameCode = sliceBetween(opponentSource, 'const RANDOM_FIRST_NAMES', 'const DIFFICULTY_PARAMS');
const opponentCode = shuffleCode + '\n' + faceColorCode + '\n' + assignColorCode + '\n' + personalityCode;
/* The REAL table builder, so the other half of the roster guarantee — that
   newGame() actually seats the field it is handed — is tested against
   production rather than against the stub the Career checks use. */
const newGameCode = sliceBetween(engineSource, 'function makePlayer(', '/* ---------------- table save/resume ----------------');
function makeTableContext(playerName){
  const context = {
    console,
    BLIND_LEVELS:[[10,20],[15,30],[25,50],[50,100]],
    TOURNAMENT_HANDS_PER_LEVEL:10,
    ELIMINATION_CONFIG:{ startingStack:1000, smallBlind:10, bigBlind:20 },
    normalizeOpponentCount:n=>n,
    settings:{ playerName:playerName || 'You', opponentNames:'persona', lives:false }
  };
  vm.createContext(context);
  vm.runInContext('var game=null;\n' + opponentCode + '\n' + randomNameCode + '\n' + newGameCode +
    '\nglobalThis.__tableTest={ newGame, launchRoster:careerLaunchRoster, getGame:()=>game };', context);
  return context.__tableTest;
}
const careerCode = sliceBetween(wiringSource, "const CAREER_KEY = NEW_CAREER ? 'felt.career.new' : 'felt.career';", 'function startSinglePlayerRun');
const devCareerBankrollCode = sliceBetween(devSource, 'function normalizeDevCareerBankroll', 'function initDevPanel');

function clone(value){ return value == null ? value : JSON.parse(JSON.stringify(value)); }
/* The launch terms newGame() is handed, minus the roster. The roster is
   asserted separately and by identity of CONTENT (see the roster-integrity
   checks) rather than being restated inside every terms fixture. */
function launchTerms(options){
  const terms = Object.assign({}, options);
  delete terms.roster;
  return terms;
}
function makeContext(initialCareer){
  const storage = new Map();
  if (initialCareer !== undefined) storage.set('felt.career', clone(initialCareer));
  const calls = { sets:0, clears:0, launches:[], hands:0 };
  const elements = new Map();
  const element = id=>{
    if (!elements.has(id)) elements.set(id, {
      textContent:'', innerHTML:'', dataset:{},
      classList:{ add(){}, remove(){}, toggle(){} },
      querySelectorAll(){ return []; },
      querySelector(){ return null; },
      appendChild(){},
      setAttribute(){}
    });
    return elements.get(id);
  };
  const context = {
    NEW_CAREER:false,
    console,
    BLIND_LEVELS:[[10,20],[15,30],[25,50],[50,100]],
    Store:{
      get(key, fallback){ return storage.has(key) ? clone(storage.get(key)) : fallback; },
      set(key, value){ calls.sets++; storage.set(key, clone(value)); },
      remove(key){ storage.delete(key); }
    },
    Sound:{ unlock(){}, buttonRelease(){} },
    hideResultCard(){},
    makeEventRewardState(){ return { score:0, awardCounts:{}, decisionSnapshots:[] }; },
    recordGameplayConclusion(){}, endQuickResolve(){},
    saveCareerTable(){ calls.savedTable = true; return true; },
    clearCareerTable(){ calls.clears++; },
    updateArcadeHUD(){}, showTableScreen(){}, initSeats(){},
    startNewHand(){ calls.hands++; },
    // Settable so the legacy-roster fallback can be exercised: a real
    // Career table save is what an older active event has instead of a
    // stored roster.
    loadCareerTable(){ return calls.careerTable || null; },
    restoreTable(save){ context.game = clone(save); },
    isValidCareerCashTableSave(save){
      return !!save && save.version === 1 && save.mode === 'career-cash'
        && save.formatId === 'back-room-cash' && typeof save.cashSessionId === 'string'
        && save.players && save.players.length === 4
        && save.smallBlind === 1 && save.bigBlind === 2 && save.startingStack === 50
        && save.players.filter(p=>p.isHuman).length === 1
        && save.players.every(p=>Number.isSafeInteger(p.chips) && p.chips >= 0
          && (p.isHuman || (Number.isSafeInteger(p.cashReserve) && p.cashReserve >= 0 && p.cashReserve%50===0)))
        && save.players.reduce((n,p)=>n+p.chips+(p.isHuman?0:p.cashReserve),0)===500;
    },
    serializeTable(g){ return clone(g); },
    esc:value=>String(value),
    buildResultAmount(){},
    motionOff(){ return true; },
    document:{ createElement(){ return { className:'', textContent:'', dataset:{} }; } },
    $:element,
    showConfirmDialog(){},
    /* Stands in for the production portrait path and records exactly which
       face colour and mood the directory asked for, so a preview roster can
       be compared against the roster the table is launched with. */
    renderFace(p, mood){ return '<i data-c="' + p.faceColorIdx + '" data-m="' + mood + '"></i>'; },
    setTimeout, clearTimeout
  };
  context.newGame = options=>{
    calls.launches.push(clone(options));
    context.game = {
      version:1, mode:options.mode, formatId:options.formatId || null,
      cashSessionId:options.cashSessionId || null,
      startingStack:options.stack, smallBlind:options.smallBlind, bigBlind:options.bigBlind,
      dealerIndex:-1, handNumber:0,
      players:[{id:'you',name:'You',isHuman:true,chips:options.stack}].concat(
        (options.roster||[]).map((seat,i)=>({id:'ai'+i,name:seat.personalityKey,isHuman:false,
          chips:options.stack,cashReserve:100,personalityKey:seat.personalityKey})))
    };
  };
  vm.createContext(context);
  vm.runInContext('var game=null; var DEV_MODE=true; function refreshDevPanel(){}\n' + opponentCode + '\n' + registryCode + '\n' + careerCode + '\n' + devCareerBankrollCode + `
    globalThis.__careerTest={
      events:CAREER_EVENT_LIST,
      eventById:careerEventById,
      snapshot:careerEventSnapshot,
      isValidSnapshot:isValidCareerEventSnapshot,
      getCareer:()=>career,
      setCareer:value=>{ career=value; },
      migrate:migrateCareer,
      state:careerEventState,
      canEnter:careerCanEnterEvent,
      enter:enterCareerEvent,
      settle:settleCareerEvent,
      start:startCareerEvent,
      resume:continueCareerEvent,
      unlocked:careerEventUnlocked,
      lastResult:careerLastResult,
      payouts:careerPayouts,
      prizeForPlace:careerPrizeForPlace,
      prizeForFinish:careerPrizeForFinish,
      isInvitation:isCareerInvitation,
      invitations:CAREER_INVITATION_EVENTS,
      setDev:value=>{ DEV_MODE=value; },
      cards:careerInvitations,
      give:giveCareerInvitation,
      play:playCareerInvitation,
      canPlay:careerCanPlayInvitation,
      normalizeCards:normalizeCareerInvitations,
      tray:careerTray,
      setTray:setCareerTray,
      normalizeTray:normalizeCareerTray,
      trayLimit:CAREER_TRAY_LIMIT,
      cardLimit:CAREER_INVITATIONS_LIMIT,
      packets:careerPackets,
      series:SERIES_ONE, packetDefs:CAREER_PACKETS,
      roll:rollCareerPacket,
      buy:buyCareerPacket,
      open:openCareerPacket,
      starter:giveCareerStarterPacket,
      pityDue:careerPityDue,
      pity:giveCareerPityPacket,
      arrivals:careerHubArrivals,
      setBank:v=>{ career.bankroll=v; },
      payoutSummary:careerPayoutSummary,
      requirementText:careerRequirementText,
      entryLabel:careerEntryLabel,
      highestAccess:careerHighestAccess,
      threatOf:careerThreatOf,
      roomEvents:careerRoomEvents,
      rooms:CAREER_ROOMS,
      normalizeCounter:normalizeCareerCounter,
      saveVersion:CAREER_SAVE_VERSION,
      secondChanceEligible:isSecondChanceEligible,
      secondChanceThreshold:SECOND_CHANCE_BANKROLL_THRESHOLD,
      secondChanceEventId:SECOND_CHANCE_EVENT_ID,
      render:renderCareerScreen,
      showScreen:showCareerScreen,
      title:careerEventTitle,
      seatName:careerSeatName,
      statusWord:careerStatusWord,
      venueTier:careerVenueTier,
      ticketSerial:careerTicketSerial,
      trayHTML:careerTrayHTML,
      cassetteHTML:careerCassetteHTML,
      rosterFor:careerRosterFor,
      activeRoster:careerActiveRoster,
      releaseRoster:releaseCareerRoster,
      materializeRosters:materializeCareerRosters,
      generateRoster:generateCareerRoster,
      normalizeRoster:normalizeCareerRoster,
      seatedFromTable:careerSeatedRosterFromTable,
      cashConfig:CAREER_CASH_CONFIG,
      hasCash:careerHasOpenCashSession,
      cashState:careerCashState,
      canOpenCash:careerCanOpenCash,
      openCash:openCareerCashSession,
      checkpointCash:checkpointCareerCash,
      settleCash:settleCareerCash,
      endCash:endCareerCashSession,
      resumeCash:startCareerCashSession,
      moneyCommitted:careerMoneyCommitted,
      totalOwned:careerTotalOwned,
      cashCassetteHTML:careerCashCassetteHTML,
      cashTrayHTML:careerCashTrayHTML,
      riskBand:careerRiskBand,
      validCash:isValidCareerCashSession,
      setDevMode:value=>{ DEV_MODE=value; },
      setDevBankroll:devSetCareerBankroll
    };`, context);
  return { api:context.__careerTest, context, calls, storage };
}

/* A current-version career with the Back Room already won, which is what
   makes both Pub events reachable. */
function openCareer(unlocks){
  return {
    v:4, bankroll:500, active:null, eventsPlayed:0, eventsWon:0,
    unlocks: unlocks || {'back-room-freezeout':true,'pub-freezeout':true,'pub-open':true},
    lastResult:null
  };
}

/* A current-version career at a given bankroll, otherwise at the default
   locked-Pub baseline, for exercising Second Chance's boundary set. */
function recoveryCareer(bankroll){
  return {
    v:4, bankroll, active:null, eventsPlayed:0, eventsWon:0,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':false,'pub-open':false,'second-chance':true},
    lastResult:null
  };
}

let passed = 0;
function check(name, fn){
  fn();
  passed++;
  process.stdout.write('PASS  ' + name + '\n');
}

check('Career registry contains the complete six-room catalogue', ()=>{
  const { api } = makeContext();
  assert.strictEqual(api.events.length, 14);
  assert.deepStrictEqual(clone(api.eventById('back-room-freezeout')), {
    id:'back-room-freezeout', venue:'BACK ROOM', name:'BACK ROOM 3-HAND', title:'3-HAND',
    format:'Freezeout',
    playerCount:3, opponentCount:2, buyIn:100, prize:300, payouts:[300], stack:1000,
    initialBlindLevel:0, handsPerBlindLevel:15, difficulty:'medium', skill:20, unlockRequirement:null
  });
  assert.deepStrictEqual(clone(api.eventById('back-room-five')), {
    id:'back-room-five', venue:'BACK ROOM', name:'BACK ROOM 5-HAND', title:'5-HAND',
    format:'Top-2 Freezeout',
    playerCount:5, opponentCount:4, buyIn:100, prize:350, payouts:[350,150], stack:1000,
    initialBlindLevel:0, handsPerBlindLevel:15, difficulty:'medium', skill:20, unlockRequirement:null
  });
  assert.deepStrictEqual(clone(api.eventById('pub-freezeout')), {
    id:'pub-freezeout', venue:'PUB CIRCUIT', name:'PUB CIRCUIT 4-HAND', title:'4-HAND',
    format:'Freezeout',
    playerCount:4, opponentCount:3, buyIn:300, prize:1200, payouts:[1200], stack:750,
    initialBlindLevel:0, handsPerBlindLevel:10, difficulty:'hard',
    unlockRequirement:{type:'venue-win',venue:'BACK ROOM'}
  });
});

check('Pub Circuit Open descriptor carries the approved Top-2 configuration', ()=>{
  const { api } = makeContext();
  assert.deepStrictEqual(clone(api.eventById('pub-open')), {
    id:'pub-open', venue:'PUB CIRCUIT', name:'PUB CIRCUIT 5-HAND', title:'5-HAND',
    format:'Freezeout',
    playerCount:5, opponentCount:4, buyIn:300, prize:1050, payouts:[1050,450], stack:750,
    initialBlindLevel:0, handsPerBlindLevel:10, difficulty:'hard',
    unlockRequirement:{type:'venue-win',venue:'BACK ROOM'}
  });
  // The snapshot must be a real copy, never an alias of the frozen descriptor.
  const snapshot = api.snapshot(api.eventById('pub-open'));
  snapshot.payouts.push(999);
  assert.deepStrictEqual(clone(api.eventById('pub-open')).payouts, [1050,450]);
  // The directory names the place each figure pays, so a Top-2 payout can
  // never read as one prize split by an unexplained slash.
  assert.strictEqual(api.payoutSummary(api.eventById('pub-open')), '$1,050 TO 1ST · $450 TO 2ND');
  assert.strictEqual(api.payoutSummary(api.eventById('pub-freezeout')), '$1,200 TO 1ST');
});

check('Pub Circuit Open launches a five-player field and charges $300 once', ()=>{
  const { api, calls } = makeContext(openCareer());
  assert.strictEqual(api.state('pub-open'), 'available');
  assert.strictEqual(api.enter('pub-open'), true);
  assert.strictEqual(api.getCareer().bankroll, 200);
  api.start();
  assert.deepStrictEqual(launchTerms(calls.launches[0]), {
    mode:'career', difficulty:'hard', opponents:4, stack:750, blindLevel:0
  });
  const snapshot = api.getCareer().active.snapshot;
  assert.strictEqual(snapshot.playerCount, 5);
  assert.strictEqual(snapshot.opponentCount, 4);
  assert.deepStrictEqual(clone(snapshot.payouts), [1050,450]);
  // A second entry attempt while active must not charge again.
  assert.strictEqual(api.enter('pub-open'), false);
  assert.strictEqual(api.enter('back-room-freezeout'), false);
  assert.strictEqual(api.getCareer().bankroll, 200);
});

check('Pub Circuit Open resume rebuilds the five-player table without recharging', ()=>{
  const { api, calls } = makeContext(openCareer());
  api.enter('pub-open');
  const paid = api.getCareer().bankroll;
  api.resume();
  assert.strictEqual(api.getCareer().bankroll, paid);
  assert.deepStrictEqual(launchTerms(calls.launches[0]), {
    mode:'career', difficulty:'hard', opponents:4, stack:750, blindLevel:0
  });
});

check('First place credits $1,050 and is the only placement that unlocks', ()=>{
  const { api } = makeContext(openCareer());
  api.enter('pub-open');
  assert.strictEqual(api.settle({place:1}), true);
  assert.strictEqual(api.getCareer().bankroll, 1250);   // 500 - 300 + 1050
  const result = api.lastResult();
  assert.strictEqual(result.outcome, 'win');
  assert.strictEqual(result.place, 1);
  assert.strictEqual(result.prize, 1050);
  assert.strictEqual(result.delta, 1050);
});

check('Second place credits $450 as a cash and unlocks nothing', ()=>{
  const { api } = makeContext(openCareer({'back-room-freezeout':true,'pub-freezeout':true,'pub-open':true}));
  const before = clone(api.getCareer().unlocks);
  api.enter('pub-open');
  assert.strictEqual(api.settle({place:2}), true);
  assert.strictEqual(api.getCareer().bankroll, 650);    // 500 - 300 + 450
  const result = api.lastResult();
  assert.strictEqual(result.outcome, 'cash');
  assert.strictEqual(result.place, 2);
  assert.strictEqual(result.prize, 450);
  assert.strictEqual(result.delta, 450);
  assert.deepStrictEqual(clone(api.getCareer().unlocks), before);
});

check('Third through fifth place credit nothing', ()=>{
  [3,4,5].forEach(place=>{
    const { api } = makeContext(openCareer());
    const before = clone(api.getCareer().unlocks);
    api.enter('pub-open');
    assert.strictEqual(api.settle({place}), true);
    assert.strictEqual(api.getCareer().bankroll, 200, 'place ' + place);
    assert.strictEqual(api.lastResult().outcome, 'loss');
    assert.strictEqual(api.lastResult().place, place);
    assert.strictEqual(api.lastResult().prize, 0);
    assert.strictEqual(api.lastResult().delta, -300);
    assert.deepStrictEqual(clone(api.getCareer().unlocks), before);
  });
});

check('Malformed placements never award money or unlock progression', ()=>{
  const malformed = [
    {place:0}, {place:-1}, {place:6}, {place:99}, {place:2.5}, {place:'2'},
    {place:NaN}, {place:Infinity}, {place:null}, {place:[2]}, {}, null, undefined, 'cash', 42
  ];
  malformed.forEach(input=>{
    // A locked start, so an accidental unlock would be unmistakable.
    const { api } = makeContext(openCareer({'back-room-freezeout':true,'pub-freezeout':true,'pub-open':true}));
    const before = clone(api.getCareer().unlocks);
    api.enter('pub-open');
    const label = String(JSON.stringify(input));
    assert.strictEqual(api.settle(input), true, label);
    assert.strictEqual(api.getCareer().bankroll, 200, label);
    assert.strictEqual(api.lastResult().outcome, 'loss', label);
    assert.strictEqual(api.lastResult().place, null, label);
    assert.strictEqual(api.lastResult().prize, 0, label);
    assert.strictEqual(api.lastResult().delta, -300, label);
    assert.deepStrictEqual(clone(api.getCareer().unlocks), before, label);
  });
  // The same inputs against an event that DOES gate progression: a Back Room
  // settlement is the one that can hand out access, so prove none of them do.
  malformed.forEach(input=>{
    const { api } = makeContext();
    api.enter('back-room-freezeout');
    const label = String(JSON.stringify(input));
    assert.strictEqual(api.settle(input), true, label);
    assert.strictEqual(api.getCareer().bankroll, 400, label);
    assert.strictEqual(api.getCareer().unlocks['pub-freezeout'], false, label);
    assert.strictEqual(api.getCareer().unlocks['pub-open'], false, label);
  });
});

check('Pub Circuit Open bust, abandonment and repeated settlement pay nothing', ()=>{
  const bust = makeContext(openCareer());
  bust.api.enter('pub-open');
  bust.api.settle({place:5});
  assert.strictEqual(bust.api.getCareer().bankroll, 200);

  const forfeit = makeContext(openCareer());
  forfeit.api.enter('pub-open');
  assert.strictEqual(forfeit.api.settle('forfeit'), true);
  assert.strictEqual(forfeit.api.getCareer().bankroll, 200);
  assert.strictEqual(forfeit.api.lastResult().outcome, 'forfeit');
  assert.strictEqual(forfeit.api.lastResult().place, null);
  assert.strictEqual(forfeit.api.lastResult().prize, 0);
  assert.strictEqual(forfeit.api.lastResult().delta, -300);

  const twice = makeContext(openCareer());
  twice.api.enter('pub-open');
  assert.strictEqual(twice.api.settle({place:1}), true);
  assert.strictEqual(twice.api.getCareer().bankroll, 1250);
  assert.strictEqual(twice.api.settle({place:1}), false);
  assert.strictEqual(twice.api.settle({place:2}), false);
  assert.strictEqual(twice.api.getCareer().bankroll, 1250);
  assert.strictEqual(twice.calls.clears, 1);
});

check('An active event settles on its captured payout terms, not the catalogue', ()=>{
  const retuned = openCareer();
  retuned.active = {
    eventId:'pub-open',
    snapshot:Object.assign(makeContext().api.snapshot(makeContext().api.eventById('pub-open')), {
      buyIn:250, prize:900, payouts:[900,300]
    })
  };
  const first = makeContext(retuned);
  assert.deepStrictEqual(clone(first.api.getCareer().active.snapshot.payouts), [900,300]);
  assert.strictEqual(first.api.settle({place:2}), true);
  assert.strictEqual(first.api.getCareer().bankroll, 800);   // 500 + 300
  assert.strictEqual(first.api.lastResult().prize, 300);

  const second = makeContext(retuned);
  assert.strictEqual(second.api.settle({place:1}), true);
  assert.strictEqual(second.api.getCareer().bankroll, 1400); // 500 + 900
  assert.strictEqual(second.api.lastResult().prize, 900);
});

check('Winner-take-all events are unchanged by placement settlement', ()=>{
  const base = {v:4,bankroll:500,active:null,eventsPlayed:0,eventsWon:0,unlocks:{'back-room-freezeout':true,'pub-freezeout':true,'pub-open':true},lastResult:null};
  const second = makeContext(base);
  second.api.enter('pub-freezeout');
  assert.strictEqual(second.api.settle({place:2}), true);
  assert.strictEqual(second.api.getCareer().bankroll, 200);
  assert.strictEqual(second.api.lastResult().outcome, 'loss');
  assert.strictEqual(second.api.lastResult().prize, 0);
  assert.strictEqual(second.api.lastResult().delta, -300);

  const backRoom = makeContext();
  backRoom.api.enter('back-room-freezeout');
  assert.strictEqual(backRoom.api.settle({place:2}), true);
  assert.strictEqual(backRoom.api.getCareer().bankroll, 400);
  assert.strictEqual(backRoom.api.getCareer().unlocks['pub-freezeout'], false);
});

check('careerPrizeForPlace rejects every non-place value', ()=>{
  const { api } = makeContext();
  const event = api.eventById('pub-open');
  [0,-1,-5,1.5,2.5,6,99,NaN,Infinity,null,undefined,'1','2',[1],{}].forEach(place=>{
    assert.strictEqual(api.prizeForPlace(event, place), 0, String(place));
  });
  assert.strictEqual(api.prizeForPlace(event, 1), 1050);
  assert.strictEqual(api.prizeForPlace(event, 2), 450);
  // A snapshot that somehow lost its payouts still reads as winner-take-all.
  assert.deepStrictEqual(clone(api.payouts({prize:300})), [300]);
  assert.strictEqual(api.prizeForPlace({prize:300}, 1), 300);
  assert.strictEqual(api.prizeForPlace({prize:300}, 2), 0);
});

check('Back Room entry and launch use its stack-building terms (EVENTS_PLAN Release 1)', ()=>{
  const { api, calls } = makeContext();
  assert.strictEqual(api.state('back-room-freezeout'), 'available');
  assert.strictEqual(api.enter('back-room-freezeout'), true);
  assert.strictEqual(api.getCareer().bankroll, 400);
  assert.strictEqual(api.getCareer().active.snapshot.skill, 20);
  assert.ok(api.start());
  assert.deepStrictEqual(launchTerms(calls.launches[0]), {
    mode:'career', difficulty:'medium', opponents:2, stack:1000, blindLevel:0
  });
  assert.strictEqual(calls.hands, 1);
});

check('Pub starts four-handed with its own stack and financial terms', ()=>{
  const { api, calls } = makeContext(openCareer());
  assert.strictEqual(api.enter('pub-freezeout'), true);
  assert.strictEqual(api.getCareer().bankroll, 200);
  api.start();
  assert.deepStrictEqual(launchTerms(calls.launches[0]), {
    mode:'career', difficulty:'hard', opponents:3, stack:750, blindLevel:0
  });
  assert.strictEqual(api.getCareer().active.snapshot.prize, 1200);
});

check('Back Room win unlocks Pub once and repeated settlement cannot re-credit', ()=>{
  const { api, calls, storage } = makeContext();
  api.enter('back-room-freezeout');
  assert.strictEqual(api.settle('win'), true);
  assert.strictEqual(api.getCareer().bankroll, 700);
  assert.strictEqual(api.getCareer().unlocks['pub-freezeout'], true);
  assert.strictEqual(api.getCareer().unlocks['pub-open'], true);
  assert.strictEqual(api.settle('win'), false);
  assert.strictEqual(api.getCareer().bankroll, 700);
  assert.strictEqual(calls.clears, 1);
  const reloaded = makeContext(storage.get('felt.career'));
  assert.strictEqual(reloaded.api.getCareer().unlocks['pub-freezeout'], true);
  assert.strictEqual(reloaded.api.getCareer().unlocks['pub-open'], true);
  assert.strictEqual(reloaded.api.state('pub-freezeout'), 'available');
  assert.strictEqual(reloaded.api.state('pub-open'), 'available');
});

check('Loss and abandonment do not unlock or credit prizes', ()=>{
  const loss = makeContext();
  loss.api.enter('back-room-freezeout');
  assert.strictEqual(loss.api.settle('loss'), true);
  assert.strictEqual(loss.api.getCareer().bankroll, 400);
  assert.strictEqual(loss.api.getCareer().unlocks['pub-freezeout'], false);
  assert.strictEqual(loss.api.getCareer().unlocks['pub-open'], false);
  const forfeit = makeContext();
  forfeit.api.enter('back-room-freezeout');
  assert.strictEqual(forfeit.api.settle('forfeit'), true);
  assert.strictEqual(forfeit.api.getCareer().bankroll, 400);
  assert.strictEqual(forfeit.api.getCareer().unlocks['pub-freezeout'], false);
});

check('Pub loss and win use its captured buy-in and prize', ()=>{
  const base = openCareer();
  const loss = makeContext(base);
  loss.api.enter('pub-freezeout');
  loss.api.settle('loss');
  assert.strictEqual(loss.api.getCareer().bankroll, 200);
  assert.strictEqual(loss.api.getCareer().lastResult.delta, -300);
  const win = makeContext(base);
  win.api.enter('pub-freezeout');
  win.api.settle('win');
  assert.strictEqual(win.api.getCareer().bankroll, 1400);
  assert.strictEqual(win.api.getCareer().lastResult.delta, 1200);
});

check('Locked, unaffordable, active and blocked are distinct event states', ()=>{
  const locked = makeContext();
  assert.strictEqual(locked.api.state('pub-freezeout'), 'locked');
  const poor = makeContext(Object.assign(openCareer(), {bankroll:250}));
  assert.strictEqual(poor.api.state('back-room-freezeout'), 'available');
  assert.strictEqual(poor.api.state('pub-freezeout'), 'unaffordable');
  poor.api.enter('back-room-freezeout');
  assert.strictEqual(poor.api.state('back-room-freezeout'), 'active');
  assert.strictEqual(poor.api.state('pub-freezeout'), 'blocked');
  assert.strictEqual(poor.api.enter('pub-freezeout'), false);
});

check('Resume rebuilds the correct active event without charging again', ()=>{
  const { api, calls } = makeContext(openCareer());
  api.enter('pub-freezeout');
  const paidBankroll = api.getCareer().bankroll;
  api.resume(); // no table checkpoint branch intentionally rebuilds hand zero
  assert.strictEqual(api.getCareer().bankroll, paidBankroll);
  assert.deepStrictEqual(launchTerms(calls.launches[0]), {
    mode:'career', difficulty:'hard', opponents:3, stack:750, blindLevel:0
  });
  assert.strictEqual(api.enter('back-room-freezeout'), false);
  assert.strictEqual(api.getCareer().bankroll, paidBankroll);
});

check('Version-1 bankroll and active Back Room event migrate safely', ()=>{
  const old = {v:1,bankroll:417,active:{eventId:'back-room-freezeout',buyIn:100,prize:300},lastResult:null};
  const { api, storage } = makeContext(old);
  const migrated = clone(api.getCareer());
  assert.strictEqual(migrated.v, api.saveVersion);
  assert.strictEqual(migrated.bankroll, 417);
  assert.strictEqual(migrated.active.eventId, 'back-room-freezeout');
  // A version-1 ticket recorded no table terms, so it is rebuilt from
  // today's catalogue; only what was paid (entry and prizes) is kept.
  assert.strictEqual(migrated.active.snapshot.stack, 1000);
  assert.strictEqual(migrated.active.snapshot.buyIn, 100);
  // A winner-take-all save reconstructs as exactly that, never as the
  // catalogue's current (possibly multi-place) table.
  assert.deepStrictEqual(migrated.active.snapshot.payouts, [300]);
  assert.strictEqual(migrated.active.snapshot.prize, 300);
  assert.strictEqual(storage.get('felt.career').v, api.saveVersion);
});

check('Version-1 recorded Back Room win preserves the Pub unlock', ()=>{
  const { api } = makeContext({v:1,bankroll:650,active:null,lastResult:{outcome:'win',delta:300,bankroll:650}});
  assert.strictEqual(api.getCareer().unlocks['pub-freezeout'], true);
  assert.strictEqual(api.getCareer().unlocks['pub-open'], true);
  assert.strictEqual(api.state('pub-freezeout'), 'available');
  assert.strictEqual(api.state('pub-open'), 'available');
});

check('Version-2 inactive careers migrate to version 3 intact', ()=>{
  const { api, storage } = makeContext({
    v:2, bankroll:825, active:null,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':false},
    lastResult:{outcome:'loss',eventId:'pub-freezeout',eventName:'PUB CIRCUIT FREEZEOUT',venue:'PUB CIRCUIT',delta:-300,bankroll:825}
  });
  const migrated = clone(api.getCareer());
  assert.strictEqual(migrated.v, api.saveVersion);
  assert.strictEqual(migrated.bankroll, 825);
  assert.strictEqual(migrated.active, null);
  assert.strictEqual(migrated.unlocks['back-room-freezeout'], true);
  assert.strictEqual(migrated.unlocks['pub-freezeout'], false);
  assert.strictEqual(migrated.unlocks['pub-open'], false);
  assert.strictEqual(storage.get('felt.career').v, api.saveVersion);
});

check('A version-2 active snapshot without payouts keeps its paid terms', ()=>{
  // Terms deliberately different from the live catalogue: if migration were
  // to rebuild from the descriptor instead of honouring what was paid, these
  // numbers are what would change.
  const { api } = makeContext({
    v:2, bankroll:200, lastResult:null,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':true},
    active:{
      eventId:'pub-freezeout',
      snapshot:{
        id:'pub-freezeout', venue:'PUB CIRCUIT', name:'PUB CIRCUIT FREEZEOUT', format:'Freezeout',
        playerCount:4, opponentCount:3, buyIn:250, prize:1000, stack:750,
        initialBlindLevel:0, handsPerBlindLevel:10, difficulty:'hard',
        unlockRequirement:{type:'event-win',eventId:'back-room-freezeout'}
      }
    }
  });
  const snapshot = clone(api.getCareer().active.snapshot);
  assert.strictEqual(api.getCareer().v, api.saveVersion);
  assert.strictEqual(snapshot.buyIn, 250);
  assert.strictEqual(snapshot.prize, 1000);
  assert.deepStrictEqual(snapshot.payouts, [1000]);
  assert.strictEqual(snapshot.stack, 750);
  assert.strictEqual(snapshot.playerCount, 4);
  // And it settles on those terms.
  assert.strictEqual(api.settle({place:1}), true);
  assert.strictEqual(api.getCareer().bankroll, 1200);
});

check('A version-2 Back Room winner also receives the new Pub Circuit Open', ()=>{
  const { api, storage } = makeContext({
    v:2, bankroll:900, active:null,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':true}, lastResult:null
  });
  assert.strictEqual(api.getCareer().unlocks['pub-freezeout'], true);
  assert.strictEqual(api.getCareer().unlocks['pub-open'], true);
  assert.strictEqual(api.state('pub-open'), 'available');
  assert.strictEqual(storage.get('felt.career').unlocks['pub-open'], true);

  // The equivalence must not invent access nobody earned.
  const fresh = makeContext({v:2,bankroll:900,active:null,unlocks:{'back-room-freezeout':true,'pub-freezeout':false},lastResult:null});
  assert.strictEqual(fresh.api.getCareer().unlocks['pub-open'], false);
  assert.strictEqual(fresh.api.state('pub-open'), 'locked');
});

check('An existing valid version-3 career save from before Second Chance existed migrates safely', ()=>{
  // A real version-3 save, exactly as Phase 1 wrote it: everything about its
  // shape is otherwise current, it simply predates the fourth catalogue
  // entry and so has no unlocks['second-chance'] key at all. isValidCareer()
  // must reject that (every event needs a boolean unlocks entry) and route
  // it through the same migrateCareer() path a version-1 or version-2 save
  // takes — never crash, never silently accept a hole in the unlocks map.
  // A real save can never have pub-freezeout unlocked without pub-open —
  // settleCareerEvent() grants both in the same commit, since they share one
  // unlockRequirement — so both are true here, exactly as production would
  // have written them.
  const pubSnapshot = clone(makeContext().api.snapshot(makeContext().api.eventById('pub-freezeout')));
  const preExisting = {
    v:4, eventsPlayed:0, eventsWon:0, bankroll:275,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':true,'pub-open':true},
    active:{ eventId:'pub-freezeout', snapshot:pubSnapshot },
    lastResult:{
      outcome:'win', place:1, prize:1200, eventId:'back-room-freezeout',
      eventName:'BACK ROOM FREEZEOUT', venue:'BACK ROOM', delta:1200, bankroll:275
    }
  };
  const { api, calls, storage } = makeContext(preExisting);
  const migrated = clone(api.getCareer());

  // Bankroll, active state, existing unlocks and the last result all survive
  // verbatim — this save was already valid in every dimension Second Chance
  // does not touch.
  assert.strictEqual(migrated.v, api.saveVersion);
  assert.strictEqual(migrated.bankroll, 275);
  assert.deepStrictEqual(migrated.active, { eventId:'pub-freezeout', snapshot:pubSnapshot });
  assert.strictEqual(migrated.unlocks['back-room-freezeout'], true);
  assert.strictEqual(migrated.unlocks['pub-freezeout'], true);
  assert.strictEqual(migrated.unlocks['pub-open'], true);
  assert.deepStrictEqual(migrated.lastResult, preExisting.lastResult);

  // The required Second Chance catalogue state is added safely: it is
  // unconditionally true, exactly like any other unlockRequirement:null
  // event's default, never something inferred from the old save's contents.
  assert.strictEqual(migrated.unlocks['second-chance'], true);

  // The migrated save is persisted, not just held in memory.
  assert.strictEqual(calls.sets, 1);
  assert.strictEqual(storage.get('felt.career').unlocks['second-chance'], true);
  assert.strictEqual(storage.get('felt.career').bankroll, 275);

  // Second Chance stays governed solely by LIVE bankroll eligibility, never
  // by anything read from the old save. With an event already active it is
  // 'blocked' like every other event, exactly as if the save had always
  // known about it — the missing key never leaks into eligibility.
  assert.strictEqual(api.state('second-chance'), 'blocked');

  // A second, inactive save from the same pre-Second-Chance shape proves the
  // point cleanly: identical missing key, opposite live eligibility purely
  // from bankroll.
  const poor = makeContext({
    v:4, eventsPlayed:0, eventsWon:0, bankroll:40,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':false,'pub-open':false},
    active:null, lastResult:null
  });
  assert.strictEqual(poor.api.getCareer().unlocks['second-chance'], true);
  assert.strictEqual(poor.api.state('second-chance'), 'available');

  const flush = makeContext({
    v:4, eventsPlayed:0, eventsWon:0, bankroll:500,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':false,'pub-open':false},
    active:null, lastResult:null
  });
  assert.strictEqual(flush.api.getCareer().unlocks['second-chance'], true);
  assert.strictEqual(flush.api.state('second-chance'), 'hidden');
});

check('Old lastResult records without place or prize normalise safely', ()=>{
  const { api } = makeContext({
    v:2, bankroll:700, active:null,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':true},
    lastResult:{outcome:'win',eventId:'back-room-freezeout',eventName:'BACK ROOM FREEZEOUT',venue:'BACK ROOM',delta:300,bankroll:700}
  });
  const result = clone(api.lastResult());
  assert.strictEqual(result.place, null);        // never reconstructed from delta
  assert.strictEqual(result.prize, 0);
  assert.strictEqual(result.outcome, 'win');     // everything else verbatim
  assert.strictEqual(result.delta, 300);
  assert.strictEqual(result.bankroll, 700);
  assert.strictEqual(result.eventName, 'BACK ROOM FREEZEOUT');
});

check('Career table persistence and DEV completion stay descriptor-driven', ()=>{
  assert.ok(engineSource.includes('careerEventSnapshot(g.event)'));
  assert.ok(engineSource.includes('normalizeCareerSavedEvent(save.event)'));
  assert.ok(engineSource.includes('isValidCareerEventSnapshot(save.event)'));
  assert.ok(engineSource.includes('g.event.handsPerBlindLevel'));
  assert.ok(engineSource.includes("if (game.mode === 'career') return saveCareerTable()"));
  ['data-career-enter','data-career-continue','data-career-abandon','data-career-toggle',
   'OPEN TO YOU NOW','UNAVAILABLE WHILE AN EVENT IS ACTIVE','LOCKED &middot; COMING SOON']
    .forEach(copy=>assert.ok(wiringSource.includes(copy), copy));
  assert.ok(devSource.includes("if (g.mode === 'career') endCareerEvent(g, {place:1})"));
  // Placement must reach settlement from the table, not from a win/loss value.
  assert.ok(engineSource.includes('endCareerEvent(g,careerFinish(g,human))'));
  assert.ok(engineSource.includes('endCareerEvent(g,careerLimitFinish(g,human))'));
  assert.ok(!/endCareerEvent\((g|game), *'(win|loss)'\)/.test(engineSource + devSource));
  assert.ok(!/CAREER_EVENT\b/.test(engineSource + wiringSource + devSource));
});

check('Classic and Arcade remain on their established non-Career boundaries', ()=>{
  const standardSaveValidator = sliceBetween(engineSource, 'function isValidTableSave(save)', 'function saveTable()');
  assert.ok(standardSaveValidator.includes("save.mode !== 'cash'"));
  assert.ok(standardSaveValidator.includes("save.mode !== 'tournament'"));
  assert.ok(standardSaveValidator.includes("save.mode !== 'elimination'"));
  assert.ok(!standardSaveValidator.includes("save.mode !== 'career'"));
  assert.ok(engineSource.includes('enterResultsConsole(beginNextRunTable)'));
});

check('Second Chance descriptor is free, three-handed and pays $150 to first only', ()=>{
  const { api } = makeContext();
  assert.strictEqual(api.events.length, 14);
  assert.deepStrictEqual(clone(api.eventById('second-chance')), {
    id:'second-chance', venue:'BACK ROOM', name:'SECOND CHANCE', title:'SECOND CHANCE',
    format:'Freezeout',
    playerCount:3, opponentCount:2, buyIn:0, prize:150, payouts:[150], stack:1000,
    initialBlindLevel:0, handsPerBlindLevel:15, difficulty:'medium', skill:20, unlockRequirement:null
  });
  assert.strictEqual(api.secondChanceEventId, 'second-chance');
  assert.strictEqual(api.secondChanceThreshold, 100);
});

check('Second Chance eligibility predicate holds the fixed $100 threshold at every boundary', ()=>{
  const { api } = makeContext();
  [0,49,50,99].forEach(bankroll=>{
    assert.strictEqual(api.secondChanceEligible(bankroll), true, String(bankroll));
  });
  [100,101].forEach(bankroll=>{
    assert.strictEqual(api.secondChanceEligible(bankroll), false, String(bankroll));
  });
  // Never derived from anything else — a bare boolean of live bankroll only.
  [NaN,Infinity,-Infinity,null,undefined,'50',[50]].forEach(bad=>{
    assert.strictEqual(api.secondChanceEligible(bad), false, String(bad));
  });
});

check('Second Chance is visible and available at $0, $49, $50 and $99', ()=>{
  [0,49,50,99].forEach(bankroll=>{
    const { api, context } = makeContext(recoveryCareer(bankroll));
    assert.strictEqual(api.state('second-chance'), 'available', String(bankroll));
    api.render();
    const board = context.$('career-events');
    assert.ok(board.innerHTML.indexOf('data-career-toggle="second-chance"') !== -1, String(bankroll));
  });
});

check('Second Chance is hidden and its entry is rejected at $100 and $101', ()=>{
  [100,101].forEach(bankroll=>{
    const { api, context } = makeContext(recoveryCareer(bankroll));
    assert.strictEqual(api.state('second-chance'), 'hidden', String(bankroll));
    api.render();
    const board = context.$('career-events');
    assert.ok(board.innerHTML.indexOf('data-career-toggle="second-chance"') === -1, String(bankroll));
    // A stale or manually triggered entry attempt must fail cleanly: no
    // charge, no active event, no save write.
    assert.strictEqual(api.canEnter('second-chance'), false, String(bankroll));
    assert.strictEqual(api.enter('second-chance'), false, String(bankroll));
    assert.strictEqual(api.getCareer().bankroll, bankroll, String(bankroll));
    assert.strictEqual(api.getCareer().active, null, String(bankroll));
  });
});

check('Second Chance entry is free and does not debit bankroll', ()=>{
  const { api } = makeContext(recoveryCareer(50));
  assert.strictEqual(api.enter('second-chance'), true);
  assert.strictEqual(api.getCareer().bankroll, 50);
  assert.strictEqual(api.getCareer().active.snapshot.buyIn, 0);
  assert.strictEqual(api.getCareer().active.snapshot.playerCount, 3);
  assert.strictEqual(api.getCareer().active.snapshot.stack, 1000);
});

check('Second Chance win credits $150 additively, from $0 and from $99', ()=>{
  const fromZero = makeContext(recoveryCareer(0));
  fromZero.api.enter('second-chance');
  assert.strictEqual(fromZero.api.settle({place:1}), true);
  assert.strictEqual(fromZero.api.getCareer().bankroll, 150);
  assert.strictEqual(fromZero.api.lastResult().outcome, 'win');
  assert.strictEqual(fromZero.api.lastResult().prize, 150);

  const fromNinetyNine = makeContext(recoveryCareer(99));
  fromNinetyNine.api.enter('second-chance');
  assert.strictEqual(fromNinetyNine.api.settle({place:1}), true);
  assert.strictEqual(fromNinetyNine.api.getCareer().bankroll, 249);
});

check('Second Chance duplicate settlement cannot credit twice', ()=>{
  const { api } = makeContext(recoveryCareer(0));
  api.enter('second-chance');
  assert.strictEqual(api.settle({place:1}), true);
  assert.strictEqual(api.getCareer().bankroll, 150);
  assert.strictEqual(api.settle({place:1}), false);
  assert.strictEqual(api.getCareer().bankroll, 150);
});

check('Second place and third place pay $0', ()=>{
  [2,3].forEach(place=>{
    const { api } = makeContext(recoveryCareer(0));
    api.enter('second-chance');
    assert.strictEqual(api.settle({place}), true, String(place));
    assert.strictEqual(api.getCareer().bankroll, 0, String(place));
    assert.strictEqual(api.lastResult().outcome, 'loss', String(place));
    assert.strictEqual(api.lastResult().prize, 0, String(place));
  });
});

check('Second Chance defeat and abandonment change no unlock and no bankroll', ()=>{
  const bust = makeContext(recoveryCareer(0));
  bust.api.enter('second-chance');
  const beforeBust = clone(bust.api.getCareer().unlocks);
  bust.api.settle({place:3});
  assert.strictEqual(bust.api.getCareer().bankroll, 0);
  assert.deepStrictEqual(clone(bust.api.getCareer().unlocks), beforeBust);

  const forfeit = makeContext(recoveryCareer(0));
  forfeit.api.enter('second-chance');
  const beforeForfeit = clone(forfeit.api.getCareer().unlocks);
  assert.strictEqual(forfeit.api.settle('forfeit'), true);
  assert.strictEqual(forfeit.api.getCareer().bankroll, 0);
  assert.strictEqual(forfeit.api.lastResult().outcome, 'forfeit');
  assert.strictEqual(forfeit.api.lastResult().prize, 0);
  assert.deepStrictEqual(clone(forfeit.api.getCareer().unlocks), beforeForfeit);
});

check('Second Chance first place never unlocks Pub Circuit or any other venue', ()=>{
  const { api } = makeContext(recoveryCareer(0));
  api.enter('second-chance');
  assert.strictEqual(api.settle({place:1}), true);
  assert.strictEqual(api.getCareer().unlocks['pub-freezeout'], false);
  assert.strictEqual(api.getCareer().unlocks['pub-open'], false);
  assert.strictEqual(api.getCareer().unlocks['back-room-freezeout'], true); // unchanged, not re-granted
  assert.strictEqual(api.state('pub-freezeout'), 'locked');
});

check('An already-active Second Chance stays resumable even if live eligibility later differs', ()=>{
  const { api } = makeContext(recoveryCareer(50));
  api.enter('second-chance');
  assert.strictEqual(api.state('second-chance'), 'active');
  // Bankroll cannot actually move while an event is active (no other route
  // touches it), but the active-first ordering must hold regardless: the
  // snapshot is never invalidated by a live bankroll read.
  api.getCareer().bankroll = 150;
  assert.strictEqual(api.state('second-chance'), 'active');
  const paidBankroll = api.getCareer().bankroll;
  api.resume();
  assert.strictEqual(api.getCareer().bankroll, paidBankroll); // no recharge on resume
});

check('Second Chance does not disturb Back Room or Pub Circuit event states', ()=>{
  const { api } = makeContext(recoveryCareer(50));
  assert.strictEqual(api.state('second-chance'), 'available');
  assert.strictEqual(api.state('back-room-freezeout'), 'unaffordable');
  assert.strictEqual(api.state('pub-freezeout'), 'locked');
  // And the reverse: once bankroll clears the recovery band, Back Room and
  // Pub read exactly as they did before Second Chance existed.
  const flush = makeContext(openCareer());
  assert.strictEqual(flush.api.state('second-chance'), 'hidden');
  assert.strictEqual(flush.api.state('back-room-freezeout'), 'available');
  assert.strictEqual(flush.api.state('pub-freezeout'), 'available');
});

check('The compact Career result summary renders a zero delta as $0, never +$0 or -$0', ()=>{
  const career = recoveryCareer(0);
  career.lastResult = {
    outcome:'loss', place:2, prize:0, eventId:'second-chance', eventName:'SECOND CHANCE',
    venue:'BACK ROOM', delta:0, bankroll:0
  };
  const { api, context } = makeContext(career);
  api.render();
  const html = context.$('career-last-result').innerHTML;
  assert.ok(html.includes('>$0<'), html);
  assert.ok(!html.includes('+$0'), html);
  assert.ok(!html.includes('-$0'), html);
  // A real gain and a real loss still carry their sign — this is a zero-only
  // exception, not a change to signed amounts.
  const gain = makeContext(Object.assign(recoveryCareer(150), {
    lastResult:{ outcome:'win', place:1, prize:150, eventId:'second-chance', eventName:'SECOND CHANCE', venue:'BACK ROOM', delta:150, bankroll:150 }
  }));
  gain.api.render();
  assert.ok(gain.context.$('career-last-result').innerHTML.includes('+$150'));
  const loss = makeContext(Object.assign(openCareer(), {
    lastResult:{ outcome:'loss', place:3, prize:0, eventId:'pub-freezeout', eventName:'PUB CIRCUIT FREEZEOUT', venue:'PUB CIRCUIT', delta:-300, bankroll:200 }
  }));
  loss.api.render();
  assert.ok(loss.context.$('career-last-result').innerHTML.includes('-$300'));
});

check('DEV bankroll control safely drives Second Chance boundaries without touching other Career state', ()=>{
  const initial = recoveryCareer(500);
  initial.lastResult = {
    outcome:'win', place:1, prize:300, eventId:'back-room-freezeout',
    eventName:'BACK ROOM FREEZEOUT', venue:'BACK ROOM', delta:300, bankroll:500
  };
  const { api, storage } = makeContext(initial);
  const unlocks = clone(api.getCareer().unlocks);
  const lastResult = clone(api.getCareer().lastResult);

  assert.strictEqual(api.setDevBankroll('99'), true);
  assert.strictEqual(api.getCareer().bankroll, 99);
  assert.strictEqual(storage.get('felt.career').bankroll, 99);
  assert.strictEqual(api.state('second-chance'), 'available');
  assert.deepStrictEqual(clone(api.getCareer().unlocks), unlocks);
  assert.deepStrictEqual(clone(api.getCareer().lastResult), lastResult);

  assert.strictEqual(api.setDevBankroll(100), true);
  assert.strictEqual(api.state('second-chance'), 'hidden');
  [99.5,-1,'',Infinity,Number.MAX_SAFE_INTEGER + 1].forEach(value=>{
    assert.strictEqual(api.setDevBankroll(value), false, String(value));
    assert.strictEqual(api.getCareer().bankroll, 100, String(value));
  });

  api.setDevMode(false);
  assert.strictEqual(api.setDevBankroll(0), false);
  assert.strictEqual(api.getCareer().bankroll, 100);
  api.setDevMode(true);
  api.setDevBankroll(50);
  api.enter('second-chance');
  assert.strictEqual(api.setDevBankroll(0), false);
  assert.strictEqual(api.getCareer().bankroll, 50);
});


/* ============================================================
   CAREER DIRECTORY — save schema v6, aggregate counters and Champion bit.
   ============================================================ */

check('Career save is version 6 and a fresh career starts without Champion status', ()=>{
  const { api } = makeContext();
  assert.strictEqual(api.saveVersion, 6);
  const fresh = clone(api.getCareer());
  assert.strictEqual(fresh.v, 6);
  assert.strictEqual(fresh.eventsPlayed, 0);
  assert.strictEqual(fresh.eventsWon, 0);
  assert.strictEqual(fresh.champion, false);
  assert.strictEqual(fresh.bankroll, 500);
});

check('A version-3 save migrates to v6 with counters at zero and no invented title', ()=>{
  const v3 = {
    v:3, bankroll:275,
    active:null,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':true,'pub-open':true,'second-chance':true},
    lastResult:{outcome:'cash',place:2,prize:450,eventId:'pub-open',eventName:'PUB CIRCUIT OPEN',venue:'PUB CIRCUIT',delta:450,bankroll:275}
  };
  const { api, storage } = makeContext(v3);
  const migrated = clone(api.getCareer());
  assert.strictEqual(migrated.v, 6);
  assert.strictEqual(migrated.eventsPlayed, 0);
  assert.strictEqual(migrated.eventsWon, 0);
  assert.strictEqual(migrated.champion, false);
  // Totals are NEVER inferred from lastResult, unlocks or lifetime stats.
  assert.strictEqual(migrated.bankroll, 275);
  Object.keys(v3.unlocks).forEach(id=>assert.strictEqual(migrated.unlocks[id], v3.unlocks[id], id));
  assert.strictEqual(migrated.unlocks['back-room-heads-up'], true);
  assert.strictEqual(migrated.unlocks['pub-turbo'], true);
  assert.deepStrictEqual(clone(migrated.lastResult), v3.lastResult);
  // The migration persists exactly once, through the normal save path.
  assert.strictEqual(storage.get('felt.career').v, 6);
  assert.strictEqual(storage.get('felt.career').eventsPlayed, 0);
});

check('A version-3 active event stays resumable across the v6 migration', ()=>{
  const paid = makeContext(openCareer());
  paid.api.enter('pub-open');
  const carried = clone(paid.api.getCareer());
  const stale = Object.assign({}, carried, { v:3 });
  delete stale.eventsPlayed;
  delete stale.eventsWon;

  const { api, calls } = makeContext(stale);
  const migrated = clone(api.getCareer());
  assert.strictEqual(migrated.v, 6);
  assert.strictEqual(migrated.active.eventId, 'pub-open');
  assert.strictEqual(migrated.active.snapshot.buyIn, 300);
  assert.deepStrictEqual(migrated.active.snapshot.payouts, [1050,450]);
  assert.strictEqual(migrated.bankroll, carried.bankroll);   // never recharged
  api.resume();
  assert.strictEqual(calls.launches.length, 1);
  assert.strictEqual(api.getCareer().bankroll, carried.bankroll);
  // Resuming is not a new entry.
  assert.strictEqual(api.getCareer().eventsPlayed, 0);
});

check('A Holiday-pass v5 save migrates to v6 without changing money or records', ()=>{
  const v5={
    v:5,bankroll:4321,active:null,eventsPlayed:19,eventsWon:6,
    unlocks:{'back-room-freezeout':true,'back-room-heads-up':true,'second-chance':true,
      'pub-freezeout':true,'pub-open':true,'pub-turbo':true,
      'card-club-deep':true,'card-club-six':true},
    lastResult:{outcome:'cash',place:2,prize:2400,eventId:'card-club-six',
      eventName:'CARD CLUB CLUB SIX',venue:'CARD CLUB',delta:2400,bankroll:4321},
    cash:null,cashClosed:[]
  };
  const { api, storage }=makeContext(v5);
  const migrated=clone(api.getCareer());
  assert.strictEqual(migrated.v,6);
  assert.strictEqual(migrated.bankroll,4321);
  assert.strictEqual(migrated.eventsPlayed,19);
  assert.strictEqual(migrated.eventsWon,6);
  assert.strictEqual(migrated.champion,false);
  assert.deepStrictEqual(migrated.lastResult,v5.lastResult);
  ['casino-main','casino-turbo','high-roller-feature','high-roller-pressure','invitational-final']
    .forEach(id=>assert.strictEqual(migrated.unlocks[id],false,id));
  assert.strictEqual(storage.get('felt.career').v,6);
});

check('Version-1 and version-2 saves migrate through to v6 intact', ()=>{
  const v1 = makeContext({v:1,bankroll:417,active:{eventId:'back-room-freezeout',buyIn:100,prize:300},lastResult:null});
  const one = clone(v1.api.getCareer());
  assert.strictEqual(one.v, 6);
  assert.strictEqual(one.bankroll, 417);
  assert.strictEqual(one.active.snapshot.buyIn, 100);
  assert.deepStrictEqual(one.active.snapshot.payouts, [300]);
  assert.strictEqual(one.eventsPlayed, 0);
  assert.strictEqual(one.eventsWon, 0);

  const v2 = makeContext({
    v:2, bankroll:650, active:null,
    unlocks:{'back-room-freezeout':true,'pub-freezeout':true},
    lastResult:{outcome:'win',delta:300,bankroll:650}
  });
  const two = clone(v2.api.getCareer());
  assert.strictEqual(two.v, 6);
  assert.strictEqual(two.bankroll, 650);
  assert.strictEqual(two.unlocks['pub-open'], true);   // equivalent-unlock rule survives
  assert.strictEqual(two.eventsPlayed, 0);
  assert.strictEqual(two.eventsWon, 0);
});

check('Counter normalisation rejects every unsafe stored value', ()=>{
  const { api } = makeContext();
  [0,1,7,1000].forEach(good=>assert.strictEqual(api.normalizeCounter(good), good, String(good)));
  [-1,-0.5,2.5,NaN,Infinity,-Infinity,'3',null,undefined,{},[],true,
   Number.MAX_SAFE_INTEGER + 1].forEach(bad=>{
    assert.strictEqual(api.normalizeCounter(bad), 0, String(bad));
  });
  // ...and a save carrying them is repaired rather than trusted.
  const dirty = makeContext({
    v:3, bankroll:500, active:null, eventsPlayed:-4, eventsWon:2.5,
    unlocks:{'back-room-freezeout':true}, lastResult:null
  });
  assert.strictEqual(dirty.api.getCareer().eventsPlayed, 0);
  assert.strictEqual(dirty.api.getCareer().eventsWon, 0);
});

check('A successful paid entry increments eventsPlayed exactly once', ()=>{
  const { api, storage } = makeContext(openCareer());
  assert.strictEqual(api.getCareer().eventsPlayed, 0);
  assert.strictEqual(api.enter('back-room-freezeout'), true);
  assert.strictEqual(api.getCareer().eventsPlayed, 1);
  assert.strictEqual(api.getCareer().eventsWon, 0);
  // The increment lands in the SAME persisted mutation as the debit and
  // the active event, so it can never desynchronise from either.
  const saved = storage.get('felt.career');
  assert.strictEqual(saved.eventsPlayed, 1);
  assert.strictEqual(saved.bankroll, 400);
  assert.strictEqual(saved.active.eventId, 'back-room-freezeout');
});

check('A free Second Chance entry also counts as played', ()=>{
  const { api } = makeContext(recoveryCareer(40));
  assert.strictEqual(api.enter('second-chance'), true);
  assert.strictEqual(api.getCareer().eventsPlayed, 1);
  assert.strictEqual(api.getCareer().bankroll, 40);   // free entry moves no money
});

check('Rejected entries never increment eventsPlayed', ()=>{
  // Unaffordable.
  const poor = makeContext(openCareer());
  poor.api.getCareer().bankroll = 10;
  assert.strictEqual(poor.api.enter('back-room-freezeout'), false);
  assert.strictEqual(poor.api.getCareer().eventsPlayed, 0);

  // Locked.
  const locked = makeContext(recoveryCareer(500));
  assert.strictEqual(locked.api.state('pub-open'), 'locked');
  assert.strictEqual(locked.api.enter('pub-open'), false);
  assert.strictEqual(locked.api.getCareer().eventsPlayed, 0);

  // Ineligible recovery.
  const rich = makeContext(recoveryCareer(500));
  assert.strictEqual(rich.api.enter('second-chance'), false);
  assert.strictEqual(rich.api.getCareer().eventsPlayed, 0);

  // Blocked by an event already active — the second entry adds nothing.
  const busy = makeContext(openCareer());
  busy.api.enter('back-room-freezeout');
  assert.strictEqual(busy.api.getCareer().eventsPlayed, 1);
  assert.strictEqual(busy.api.enter('pub-open'), false);
  assert.strictEqual(busy.api.getCareer().eventsPlayed, 1);

  // Unknown id.
  const missing = makeContext(openCareer());
  assert.strictEqual(missing.api.enter('no-such-event'), false);
  assert.strictEqual(missing.api.getCareer().eventsPlayed, 0);
});

check('Reloading an active event does not count it again', ()=>{
  const first = makeContext(openCareer());
  first.api.enter('back-room-freezeout');
  const persisted = clone(first.storage.get('felt.career'));
  assert.strictEqual(persisted.eventsPlayed, 1);

  const reloaded = makeContext(persisted);
  assert.strictEqual(reloaded.api.getCareer().eventsPlayed, 1);
  reloaded.api.resume();
  assert.strictEqual(reloaded.api.getCareer().eventsPlayed, 1);
});

check('A first-place settlement increments eventsWon exactly once', ()=>{
  const { api } = makeContext(openCareer());
  api.enter('back-room-freezeout');
  assert.strictEqual(api.settle({place:1}), true);
  assert.strictEqual(api.getCareer().eventsWon, 1);
  assert.strictEqual(api.getCareer().eventsPlayed, 1);
  // Repeated settlement is refused by the active guard, so it cannot
  // increment a second time.
  assert.strictEqual(api.settle({place:1}), false);
  assert.strictEqual(api.getCareer().eventsWon, 1);
});

check('Second Chance first place counts as a win', ()=>{
  const { api } = makeContext(recoveryCareer(40));
  api.enter('second-chance');
  assert.strictEqual(api.settle({place:1}), true);
  assert.strictEqual(api.getCareer().eventsWon, 1);
  assert.strictEqual(api.getCareer().bankroll, 190);
  // ...and still unlocks nothing.
  assert.strictEqual(api.getCareer().unlocks['pub-freezeout'], false);
});

check('A cash, a bust and a forfeit never increment eventsWon', ()=>{
  const cash = makeContext(openCareer());
  cash.api.enter('pub-open');
  assert.strictEqual(cash.api.settle({place:2}), true);
  assert.strictEqual(cash.api.getCareer().lastResult.outcome, 'cash');
  assert.strictEqual(cash.api.getCareer().eventsWon, 0);
  assert.strictEqual(cash.api.getCareer().eventsPlayed, 1);

  const bust = makeContext(openCareer());
  bust.api.enter('back-room-freezeout');
  assert.strictEqual(bust.api.settle({place:3}), true);
  assert.strictEqual(bust.api.getCareer().eventsWon, 0);

  const quit = makeContext(openCareer());
  quit.api.enter('back-room-freezeout');
  assert.strictEqual(quit.api.settle('forfeit'), true);
  assert.strictEqual(quit.api.getCareer().lastResult.outcome, 'forfeit');
  assert.strictEqual(quit.api.getCareer().eventsWon, 0);
  assert.strictEqual(quit.api.getCareer().eventsPlayed, 1);   // it was still entered
});

check('Counters survive a full entry/settle cycle without disturbing money or unlocks', ()=>{
  const { api } = makeContext(recoveryCareer(500));
  assert.strictEqual(api.enter('back-room-freezeout'), true);
  assert.strictEqual(api.getCareer().bankroll, 400);
  assert.strictEqual(api.settle({place:1}), true);
  assert.strictEqual(api.getCareer().bankroll, 700);
  assert.strictEqual(api.getCareer().unlocks['pub-freezeout'], true);
  assert.strictEqual(api.getCareer().unlocks['pub-open'], true);
  assert.strictEqual(api.getCareer().eventsPlayed, 1);
  assert.strictEqual(api.getCareer().eventsWon, 1);
  assert.strictEqual(api.getCareer().active, null);
});

check('Career Heads-Up is a real two-player descriptor and a first place opens Pub', ()=>{
  const { api } = makeContext(recoveryCareer(500));
  const event = api.eventById('back-room-heads-up');
  assert.deepStrictEqual({players:event.playerCount,opponents:event.opponentCount,stack:event.stack,cadence:event.handsPerBlindLevel,payouts:clone(event.payouts)},
    {players:2,opponents:1,stack:1200,cadence:12,payouts:[200]});
  assert.strictEqual(api.enter(event.id),true);
  assert.strictEqual(api.settle({place:1}),true);
  assert.strictEqual(api.getCareer().bankroll,600);
  assert.strictEqual(api.getCareer().unlocks['pub-freezeout'],true);
  assert.strictEqual(api.getCareer().unlocks['pub-open'],true);
  assert.strictEqual(api.getCareer().unlocks['pub-turbo'],true);
});

check('Back Room 5-HAND pays 2nd place, and only a first place opens Pub', ()=>{
  const second = makeContext(recoveryCareer(500));
  assert.strictEqual(second.api.state('back-room-five'),'available');
  assert.strictEqual(second.api.enter('back-room-five'),true);
  assert.strictEqual(second.api.getCareer().bankroll,400);
  assert.strictEqual(second.api.settle({place:2}),true);
  assert.strictEqual(second.api.getCareer().bankroll,550);   // 400 + 150
  assert.strictEqual(second.api.getCareer().unlocks['pub-freezeout'],false);
  const first = makeContext(recoveryCareer(500));
  first.api.enter('back-room-five');
  assert.strictEqual(first.api.settle({place:1}),true);
  assert.strictEqual(first.api.getCareer().bankroll,750);    // 400 + 350
  assert.strictEqual(first.api.getCareer().unlocks['pub-freezeout'],true);
});

check('Career Turbo is shorter without changing four-handed no-rake payout arithmetic', ()=>{
  const { api } = makeContext(openCareer());
  const event = api.eventById('pub-turbo');
  assert.deepStrictEqual({players:event.playerCount,stack:event.stack,cadence:event.handsPerBlindLevel,buyIn:event.buyIn,payouts:clone(event.payouts)},
    {players:4,stack:600,cadence:6,buyIn:300,payouts:[1200]});
  assert.strictEqual(api.enter(event.id),true);
  assert.strictEqual(api.getCareer().bankroll,200);
  assert.strictEqual(api.settle({place:1}),true);
  assert.strictEqual(api.getCareer().bankroll,1400);
});

check('Card Club Deep Stack remains the technical winner-take-all anchor', ()=>{
  const { api } = makeContext(openCareer());
  const event=api.eventById('card-club-deep');
  assert.deepStrictEqual({venue:event.venue,players:event.playerCount,stack:event.stack,cadence:event.handsPerBlindLevel,buyIn:event.buyIn,payouts:clone(event.payouts)},
    {venue:'CARD CLUB',players:4,stack:1500,cadence:12,buyIn:1000,payouts:[4000]});
  assert.strictEqual(api.state(event.id),'locked');
});

check('Card Club Club Six is a no-rake six-handed Top-2 alternative', ()=>{
  const { api } = makeContext(openCareer());
  const event=api.eventById('card-club-six');
  assert.deepStrictEqual({venue:event.venue,players:event.playerCount,stack:event.stack,
    cadence:event.handsPerBlindLevel,buyIn:event.buyIn,payouts:clone(event.payouts),
    difficulty:event.difficulty,rosterKeys:clone(event.rosterKeys)},
    {venue:'CARD CLUB',players:6,stack:1000,cadence:10,buyIn:1000,payouts:[3600,2400],
      difficulty:'hard',rosterKeys:['shark','professor','grinder','hammer','wildcard']});
  assert.strictEqual(event.payouts.reduce((n,v)=>n+v,0),event.buyIn*event.playerCount);
  assert.strictEqual(api.state(event.id),'locked');
});

check('Only a Pub first place permanently unlocks Card Club', ()=>{
  const win=makeContext(openCareer());
  win.api.getCareer().bankroll=1500;
  win.api.enter('pub-turbo');
  win.api.settle({place:1});
  assert.strictEqual(win.api.getCareer().unlocks['card-club-deep'],true);
  assert.strictEqual(win.api.getCareer().unlocks['card-club-six'],true);
  win.api.getCareer().bankroll=0;
  assert.strictEqual(win.api.state('card-club-deep'),'unaffordable');
  assert.strictEqual(win.api.highestAccess(),'CARD CLUB');

  const second=makeContext(openCareer());
  second.api.getCareer().bankroll=1500;
  second.api.enter('pub-open');
  second.api.settle({place:2});
  assert.strictEqual(second.api.getCareer().unlocks['card-club-deep'],false);
  assert.strictEqual(second.api.getCareer().unlocks['card-club-six'],false);
});

check('A provable Pub win in an older save migrates Card Club access', ()=>{
  const old=openCareer();
  old.lastResult={outcome:'win',place:1,eventId:'pub-open',venue:'PUB CIRCUIT',delta:1050,bankroll:old.bankroll};
  const { api }=makeContext(old);
  assert.strictEqual(api.getCareer().unlocks['card-club-deep'],true);
  assert.strictEqual(api.getCareer().unlocks['card-club-six'],true);
});

check('Upper-room descriptors carry the approved economics, formats and curated fields', ()=>{
  const { api }=makeContext();
  const expected=[
    ['casino-main','MAIN EVENT',6,3000,[9000,6000,3000],1200,10,'expert',
      ['shark','professor','grinder','hammer','wildcard'],'CARD CLUB'],
    ['casino-turbo','MIDNIGHT TURBO',4,3000,[12000],600,6,'expert',
      ['maniac','hammer','wildcard'],'CARD CLUB'],
    ['high-roller-feature','FEATURE TABLE',4,10000,[40000],2000,12,'elite',
      ['shark','professor','grinder'],'CASINO FLOOR'],
    ['high-roller-pressure','PRESSURE FIVE',5,10000,[35000,15000],1000,8,'elite',
      ['shark','professor','hammer','rock'],'CASINO FLOOR'],
    ['invitational-final','THE FINAL',6,30000,[100000,50000,30000],2400,12,'elite',
      ['shark','professor','grinder','hammer','wildcard'],'HIGH ROLLER ROOM']
  ];
  expected.forEach(([id,title,players,buyIn,payouts,stack,cadence,difficulty,rosterKeys,requiredVenue])=>{
    const event=api.eventById(id);
    assert.deepStrictEqual({title:event.title,players:event.playerCount,buyIn:event.buyIn,
      payouts:clone(event.payouts),stack:event.stack,cadence:event.handsPerBlindLevel,
      difficulty:event.difficulty,rosterKeys:clone(event.rosterKeys),requiredVenue:event.unlockRequirement.venue},
    {title,players,buyIn,payouts,stack,cadence,difficulty,rosterKeys,requiredVenue},id);
    assert.strictEqual(event.opponentCount,players-1,id+' field');
    assert.strictEqual(payouts.reduce((sum,value)=>sum+value,0),buyIn*players,id+' no rake');
  });
});

check('One first place at each reached venue opens every event in the next room', ()=>{
  const { api }=makeContext(openCareer());
  const career=api.getCareer();
  career.bankroll=50000;
  career.unlocks['card-club-deep']=true;
  career.unlocks['card-club-six']=true;

  assert.strictEqual(api.enter('card-club-six'),true);
  assert.strictEqual(api.settle({place:1}),true);
  assert.strictEqual(career.unlocks['casino-main'],true);
  assert.strictEqual(career.unlocks['casino-turbo'],true);

  assert.strictEqual(api.enter('casino-main'),true);
  assert.strictEqual(api.settle({place:1}),true);
  assert.strictEqual(career.unlocks['high-roller-feature'],true);
  assert.strictEqual(career.unlocks['high-roller-pressure'],true);

  assert.strictEqual(api.enter('high-roller-pressure'),true);
  assert.strictEqual(api.settle({place:1}),true);
  assert.strictEqual(career.unlocks['invitational-final'],true);
  assert.strictEqual(api.highestAccess(),'INVITATIONAL CHAMPIONSHIP');
  assert.strictEqual(career.eventsWon,3);
});

check('Paid places below first never unlock the next upper room', ()=>{
  const cases=[
    ['card-club-six',2,['casino-main','casino-turbo']],
    ['casino-main',2,['high-roller-feature','high-roller-pressure']],
    ['high-roller-pressure',2,['invitational-final']]
  ];
  cases.forEach(([eventId,place,targets])=>{
    const { api }=makeContext(openCareer());
    const career=api.getCareer();
    career.bankroll=50000;
    ['card-club-deep','card-club-six','casino-main','casino-turbo',
      'high-roller-feature','high-roller-pressure'].forEach(id=>{
      if (id===eventId || api.events.findIndex(event=>event.id===id)<api.events.findIndex(event=>event.id===eventId)){
        career.unlocks[id]=true;
      }
    });
    assert.strictEqual(api.enter(eventId),true,eventId);
    assert.strictEqual(api.settle({place}),true,eventId);
    targets.forEach(id=>assert.strictEqual(career.unlocks[id],false,eventId+' -> '+id));
  });
});

check('The first Invitational victory records Champion once and keeps The Final replayable', ()=>{
  const { api }=makeContext(openCareer());
  const career=api.getCareer();
  career.bankroll=100000;
  career.unlocks['invitational-final']=true;
  assert.strictEqual(api.enter('invitational-final'),true);
  assert.strictEqual(api.settle({place:1}),true);
  assert.strictEqual(career.champion,true);
  assert.strictEqual(career.lastResult.firstChampionship,true);
  assert.strictEqual(career.bankroll,170000);
  assert.strictEqual(api.state('invitational-final'),'available');

  assert.strictEqual(api.enter('invitational-final'),true);
  assert.strictEqual(api.settle({place:1}),true);
  assert.strictEqual(career.champion,true);
  assert.strictEqual(career.lastResult.firstChampionship,false);
});

check('Migration honours only provable upper-room wins and preserves a proved title', ()=>{
  const cases=[
    ['card-club-deep','CARD CLUB',['casino-main','casino-turbo']],
    ['casino-main','CASINO FLOOR',['high-roller-feature','high-roller-pressure']],
    ['high-roller-feature','HIGH ROLLER ROOM',['invitational-final']]
  ];
  cases.forEach(([eventId,venue,targets])=>{
    const old=openCareer();
    old.lastResult={outcome:'win',place:1,eventId,venue,delta:1,bankroll:old.bankroll};
    const migrated=makeContext(old).api.getCareer();
    targets.forEach(id=>assert.strictEqual(migrated.unlocks[id],true,eventId+' -> '+id));
    assert.strictEqual(migrated.champion,false,eventId);
  });
  const champion=openCareer();
  champion.lastResult={outcome:'win',place:1,eventId:'invitational-final',
    venue:'INVITATIONAL CHAMPIONSHIP',delta:100000,bankroll:100000};
  assert.strictEqual(makeContext(champion).api.getCareer().champion,true);
});

check('The redundant recommendation instrument is removed without weakening risky-entry confirmation', ()=>{
  assert.ok(!wiringSource.includes('function careerGuidanceModel'));
  assert.ok(!wiringSource.includes("$('career-guidance')"));
  assert.ok(!fs.readFileSync(path.join(root,'index.html'),'utf8').includes('id="career-guidance"'));
  const card=makeContext(openCareer());
  card.api.getCareer().unlocks['card-club-deep']=true;
  card.api.getCareer().bankroll=1000;
  assert.strictEqual(card.api.riskBand(card.api.eventById('card-club-deep')),'risky');
  assert.ok(wiringSource.includes("careerRiskBand(event)==='risky'"));
});

/* ============================================================
   HOLIDAY PASS M1 — Back Room cash ledger and recovery.
   ============================================================ */

check('Cash buy-in affordability holds at every required bankroll boundary', ()=>{
  [0,49].forEach(bankroll=>{
    const { api } = makeContext(recoveryCareer(bankroll));
    assert.strictEqual(api.canOpenCash(), false, String(bankroll));
    assert.strictEqual(api.cashState(), 'unaffordable', String(bankroll));
  });
  [50,99,100,101].forEach(bankroll=>{
    const { api } = makeContext(recoveryCareer(bankroll));
    assert.strictEqual(api.canOpenCash(), true, String(bankroll));
    assert.strictEqual(api.cashState(), 'available', String(bankroll));
  });
});

check('Cash entry atomically debits $50 and records the full safe checkpoint', ()=>{
  const { api, storage } = makeContext(recoveryCareer(100));
  assert.strictEqual(api.openCash(), true);
  const c = clone(api.getCareer());
  assert.strictEqual(c.bankroll, 50);
  assert.strictEqual(c.cash.stack, 50);
  assert.strictEqual(c.cash.entry.buyIn, 50);
  assert.strictEqual(c.cash.entry.debitApplied, true);
  assert.strictEqual(c.cash.checkpoint.cashSessionId, c.cash.id);
  assert.strictEqual(api.moneyCommitted(), 50);
  assert.strictEqual(api.totalOwned(), 100);
  assert.deepStrictEqual(storage.get('felt.career'), c);
  assert.strictEqual(api.openCash(), false, 'a second entry cannot debit again');
});

check('Cash resume reloads the completed-hand checkpoint without another charge', ()=>{
  const first = makeContext(recoveryCareer(100));
  first.api.openCash();
  const saved = clone(first.storage.get('felt.career'));
  const reloaded = makeContext(saved);
  assert.strictEqual(reloaded.api.resumeCash(), true);
  assert.strictEqual(reloaded.api.getCareer().bankroll, 50);
  assert.strictEqual(reloaded.context.game.cashSessionId, saved.cash.id);
  assert.strictEqual(reloaded.calls.hands, 1);
});

check('A completed cash hand checkpoints the exact human stack in the ledger', ()=>{
  const { api } = makeContext(recoveryCareer(100));
  api.openCash();
  const checkpoint = clone(api.getCareer().cash.checkpoint);
  checkpoint.handNumber = 1;
  checkpoint.players.find(p=>p.isHuman).chips = 73;
  checkpoint.players.find(p=>!p.isHuman).chips -= 23;
  assert.strictEqual(api.checkpointCash(checkpoint), true);
  assert.strictEqual(api.moneyCommitted(), 73);
  assert.strictEqual(api.totalOwned(), 123);
  const wrong = clone(checkpoint);
  wrong.cashSessionId = 'another-session';
  assert.strictEqual(api.checkpointCash(wrong), false);
  assert.strictEqual(api.moneyCommitted(), 73);
});

check('Cash Out and automatic table close return the whole stack exactly once', ()=>{
  ['cash-out','table-close'].forEach(reason=>{
    const { api } = makeContext(recoveryCareer(100));
    api.openCash();
    const checkpoint = clone(api.getCareer().cash.checkpoint);
    checkpoint.players.find(p=>p.isHuman).chips = 73;
    checkpoint.players.find(p=>!p.isHuman).chips -= 23;
    api.checkpointCash(checkpoint);
    const id = api.getCareer().cash.id;
    assert.strictEqual(api.settleCash(id, reason), true, reason);
    assert.strictEqual(api.getCareer().bankroll, 123, reason);
    assert.strictEqual(api.getCareer().cash, null, reason);
    assert.strictEqual(api.settleCash(id, reason), false, reason + ' duplicate');
    assert.strictEqual(api.getCareer().bankroll, 123, reason + ' duplicate money');
  });
});

check('Automatic table close checkpoints the just-finished human stack before returning it', ()=>{
  const { api, context } = makeContext(recoveryCareer(100));
  api.openCash();
  const human=context.game.players.find(p=>p.isHuman);
  const opponent=context.game.players.find(p=>!p.isHuman);
  human.chips=73;
  opponent.chips-=23;
  const id=api.getCareer().cash.id;
  assert.strictEqual(api.endCash(context.game,'table-close'),true);
  assert.strictEqual(api.getCareer().bankroll,123);
  assert.strictEqual(api.getCareer().cash,null);
  assert.strictEqual(api.settleCash(id,'table-close'),false);
  assert.strictEqual(api.getCareer().bankroll,123);
});

check('A human cash bust returns $0 and can never be settled twice', ()=>{
  const { api } = makeContext(recoveryCareer(100));
  api.openCash();
  const checkpoint = clone(api.getCareer().cash.checkpoint);
  checkpoint.players.find(p=>p.isHuman).chips = 0;
  checkpoint.players.find(p=>!p.isHuman).chips += 50;
  api.checkpointCash(checkpoint);
  const id = api.getCareer().cash.id;
  assert.strictEqual(api.settleCash(id, 'bust'), true);
  assert.strictEqual(api.getCareer().bankroll, 50);
  assert.strictEqual(api.getCareer().lastResult.returned, 0);
  assert.strictEqual(api.settleCash(id, 'bust'), false);
  assert.strictEqual(api.getCareer().bankroll, 50);
});

check('A corrupt cash checkpoint refunds only the provable buy-in, once', ()=>{
  const opened = makeContext(recoveryCareer(100));
  opened.api.openCash();
  const corrupt = clone(opened.storage.get('felt.career'));
  corrupt.cash.checkpoint.players[0].chips = 'unknown';
  corrupt.cash.stack = 9000;
  const recovered = makeContext(corrupt);
  assert.strictEqual(recovered.api.getCareer().cash, null);
  assert.strictEqual(recovered.api.getCareer().bankroll, 100);
  assert.strictEqual(recovered.api.getCareer().lastResult.delta, 50);
  const again = makeContext(recovered.storage.get('felt.career'));
  assert.strictEqual(again.api.getCareer().bankroll, 100);
});

check('Corruption without a provable debit never invents a refund or a stack', ()=>{
  const raw = recoveryCareer(50);
  raw.cash = {id:'bad',entry:{transactionId:'bad',buyIn:999,debitApplied:true},stack:9999,checkpoint:null};
  const { api } = makeContext(raw);
  assert.strictEqual(api.getCareer().cash, null);
  assert.strictEqual(api.getCareer().bankroll, 50);
});

check('Cash sessions and tournaments exclude one another in both directions', ()=>{
  const cash = makeContext(recoveryCareer(500));
  cash.api.openCash();
  assert.strictEqual(cash.api.enter('back-room-freezeout'), false);
  const tournament = makeContext(recoveryCareer(500));
  assert.strictEqual(tournament.api.enter('back-room-freezeout'), true);
  assert.strictEqual(tournament.api.canOpenCash(), false);
  assert.strictEqual(tournament.api.openCash(), false);
});

check('The Career screen reports available, committed and total cash money', ()=>{
  const { api, context } = makeContext(recoveryCareer(100));
  api.openCash();
  api.render();
  assert.strictEqual(context.$('career-funds-available').textContent, '$50');
  assert.strictEqual(context.$('career-funds-committed').textContent, '$50');
  assert.strictEqual(context.$('career-funds-total').textContent, '$100');
  const cassette = api.cashCassetteHTML();
  const tray = api.cashTrayHTML();
  assert.ok(cassette.includes('cdir-hatch is-active is-cash'));
  assert.ok(cassette.includes('data-cash-toggle'));
  assert.ok(tray.includes('data-cash-resume'));
  assert.ok(tray.includes('data-cash-out'));
  assert.ok(tray.includes('Cash Out $50'));
});

check('Cash Table is a restrained Back Room cassette, not a standalone buy-in panel', ()=>{
  const { api, context }=makeContext(recoveryCareer(100));
  const closed=api.cashCassetteHTML();
  assert.ok(closed.includes('class="cdir-cassette"'));
  assert.ok(closed.includes('cdir-flag is-cash">CASH'));
  assert.ok(closed.includes('$50 BUY-IN'));
  assert.ok(!closed.includes('data-cash-open'), 'buy-in control stays inside the opened tray');
  assert.ok(!wiringSource.includes('career-cash-panel'));
  api.render();
  const board=context.$('career-events').innerHTML;
  assert.ok(board.indexOf('BACK ROOM')<board.indexOf('CASH TABLE'));
  assert.ok(board.indexOf('CASH TABLE')<board.indexOf('>3-HAND<'));
});

/* ---- the directory's presentation reads real state ---- */

check('Highest access is derived from live unlocks and never reads "none"', ()=>{
  assert.strictEqual(makeContext().api.highestAccess(), 'BACK ROOM');
  assert.strictEqual(makeContext(recoveryCareer(40)).api.highestAccess(), 'BACK ROOM');
  assert.strictEqual(makeContext(openCareer()).api.highestAccess(), 'PUB CIRCUIT');
});

check('The directory lists the complete 2/3/2/2/2/1 room catalogue', ()=>{
  const { api } = makeContext(openCareer());
  assert.strictEqual(api.rooms.map(room=>room.venue).join('|'),
    'BACK ROOM|PUB CIRCUIT|CARD CLUB|CASINO FLOOR|HIGH ROLLER ROOM|INVITATIONAL CHAMPIONSHIP');
  assert.strictEqual(api.events.length, 14);
  assert.strictEqual(api.roomEvents('CASINO FLOOR').map(e=>e.id).join('|'), 'casino-main|casino-turbo');
  assert.strictEqual(api.roomEvents('HIGH ROLLER ROOM').map(e=>e.id).join('|'), 'high-roller-feature|high-roller-pressure');
  assert.strictEqual(api.roomEvents('INVITATIONAL CHAMPIONSHIP').map(e=>e.id).join('|'), 'invitational-final');
  assert.strictEqual(api.roomEvents('PUB CIRCUIT').map(e=>e.id).join('|'), 'pub-freezeout|pub-open|pub-turbo');
  assert.strictEqual(api.roomEvents('CARD CLUB').map(e=>e.id).join('|'), 'card-club-deep|card-club-six');
});

check('Within a room the free recovery event sorts above the paid one', ()=>{
  const { api } = makeContext(recoveryCareer(40));
  // Cheapest first, so Second Chance leads the Back Room.
  assert.strictEqual(api.roomEvents('BACK ROOM').map(e=>e.id).join('|'),
    'second-chance|back-room-five|back-room-freezeout|back-room-heads-up');
  assert.strictEqual(api.entryLabel(api.eventById('second-chance')), 'FREE ENTRY');
  assert.strictEqual(api.entryLabel(api.eventById('back-room-freezeout')), '$100 ENTRY');
  assert.strictEqual(api.entryLabel(api.eventById('pub-open')), '$300 ENTRY');
});

check('Threat wording climbs through all six venues', ()=>{
  const { api } = makeContext();
  assert.strictEqual(api.threatOf(api.eventById('back-room-freezeout')), '1/6 · MODERATE');
  assert.strictEqual(api.threatOf(api.eventById('second-chance')), '1/6 · MODERATE');
  assert.strictEqual(api.threatOf(api.eventById('pub-freezeout')), '2/6 · SERIOUS');
  assert.strictEqual(api.threatOf(api.eventById('card-club-deep')), '3/6 · SHARP');
  assert.strictEqual(api.threatOf(api.eventById('casino-main')), '4/6 · EXPERT');
  assert.strictEqual(api.threatOf(api.eventById('high-roller-feature')), '5/6 · ELITE');
  assert.strictEqual(api.threatOf(api.eventById('invitational-final')), '6/6 · CHAMPIONSHIP');
});

check('Requirement copy states the real unlock and the real shortfall', ()=>{
  const locked = makeContext(recoveryCareer(500));
  assert.strictEqual(locked.api.requirementText(locked.api.eventById('pub-open'), 'locked'),
    'UNLOCKS WITH A BACK ROOM FIRST PLACE');

  const short = makeContext(openCareer());
  short.api.getCareer().bankroll = 80;
  assert.strictEqual(short.api.state('pub-open'), 'unaffordable');
  assert.strictEqual(short.api.requirementText(short.api.eventById('pub-open'), 'unaffordable'),
    'NEEDS $220 MORE THAN YOU HOLD');

  const open = makeContext(openCareer());
  assert.strictEqual(open.api.requirementText(open.api.eventById('back-room-freezeout'), 'available'),
    'OPEN TO YOU NOW');
  assert.strictEqual(open.api.requirementText(open.api.eventById('second-chance'), 'available'),
    'OPEN WHILE YOUR BANKROLL IS UNDER $100');

  const busy = makeContext(openCareer());
  busy.api.enter('back-room-freezeout');
  assert.strictEqual(busy.api.requirementText(busy.api.eventById('back-room-freezeout'), 'active'),
    'BUY-IN OF $100 IS STAKED');
  assert.strictEqual(busy.api.requirementText(busy.api.eventById('pub-open'), 'blocked'),
    'UNAVAILABLE WHILE AN EVENT IS ACTIVE');

  const free = makeContext(recoveryCareer(40));
  free.api.enter('second-chance');
  assert.strictEqual(free.api.requirementText(free.api.eventById('second-chance'), 'active'),
    'NO BUY-IN TAKEN');
});

check('The renderer reads live Career values rather than fixtures', ()=>{
  const { api, context, calls } = makeContext(openCareer());
  api.getCareer().eventsPlayed = 14;
  api.getCareer().eventsWon = 3;
  const setsBefore = calls.sets;
  api.render();
  assert.strictEqual(context.$('career-played').textContent, '14');
  assert.strictEqual(context.$('career-won').textContent, '3');
  assert.strictEqual(context.$('career-access').textContent, 'PUB CIRCUIT');
  // Rendering the board is pure presentation: it writes no save.
  assert.strictEqual(calls.sets, setsBefore);
  const board = context.$('career-events');
  ['BACK ROOM','PUB CIRCUIT','CARD CLUB','CASINO FLOOR','HIGH ROLLER ROOM','INVITATIONAL CHAMPIONSHIP']
    .forEach(venue=>assert.ok(board.innerHTML.indexOf(venue) !== -1, venue));
  assert.ok(board.innerHTML.indexOf('LOCKED &middot; COMING SOON') === -1);
});

/* ---- event display names ---- */

check('Event titles are the short venue-relative labels, ids unchanged', ()=>{
  const { api } = makeContext();
  // The venue marker sits directly above the plaque, so the plaque prints
  // the short title. The Freezeout/Open distinction is gone: all four ARE
  // freezeouts, which is exactly why "Open" could not stay a title.
  assert.strictEqual(api.title(api.eventById('back-room-freezeout')), '3-HAND');
  assert.strictEqual(api.title(api.eventById('back-room-five')), '5-HAND');
  assert.strictEqual(api.title(api.eventById('pub-freezeout')), '4-HAND');
  assert.strictEqual(api.title(api.eventById('pub-open')), '5-HAND');
  assert.strictEqual(api.title(api.eventById('second-chance')), 'SECOND CHANCE');
  // The save identifiers are untouched by the rename.
  assert.strictEqual(api.events.map(e=>e.id).sort().join('|'),
    'back-room-five|back-room-freezeout|back-room-heads-up|card-club-deep|card-club-six|casino-main|casino-turbo|high-roller-feature|high-roller-pressure|invitational-final|pub-freezeout|pub-open|pub-turbo|second-chance');
  // The venue-qualified record name is what a save and a settled result
  // still carry, because on its own "4-HAND" does not say where.
  assert.strictEqual(api.eventById('pub-freezeout').name, 'PUB CIRCUIT 4-HAND');
  assert.strictEqual(api.eventById('pub-open').name, 'PUB CIRCUIT 5-HAND');
  // Every ordinary event remains a freezeout; The Final names its championship treatment.
  api.events.filter(event=>event.id!=='invitational-final')
    .forEach(event=>assert.ok(event.format.includes('Freezeout')));
  assert.strictEqual(api.eventById('invitational-final').format, 'Six-Hand Top-3 Championship');
});

check('The closed plaque prints the title and the tray still states FREEZEOUT', ()=>{
  const { api } = makeContext(openCareer());
  const plaque = api.cassetteHTML(api.eventById('pub-open'), 'available');
  assert.ok(plaque.includes('>5-HAND<'), plaque);
  assert.ok(!plaque.includes('PUB CIRCUIT 5-HAND'), 'the venue is already above the plaque');
  assert.ok(plaque.includes('$300 ENTRY'));
  ['pub-freezeout','pub-open'].forEach(id=>{
    const tray = api.trayHTML(api.eventById(id), 'available');
    assert.ok(tray.includes('Format'), id);
    assert.ok(tray.includes('FREEZEOUT'), id);
  });
});

/* ---- roster integrity: the advertised table IS the played table ---- */

check('A drawn roster is a real, distinct field of the right size', ()=>{
  const { api } = makeContext(openCareer());
  const event = api.eventById('pub-open');
  const roster = api.rosterFor('pub-open');
  assert.strictEqual(roster.length, event.opponentCount);
  assert.strictEqual(new Set(roster.map(s=>s.personalityKey)).size, roster.length);
  assert.strictEqual(new Set(roster.map(s=>s.faceColorIdx)).size, roster.length);
  roster.forEach(seat=>{
    assert.ok(api.normalizeRoster([seat], {opponentCount:1}), 'seat must normalise');
  });
});

check('Re-rendering the directory never rerolls the advertised opponents', ()=>{
  const { api, calls } = makeContext(openCareer());
  const first = clone(api.rosterFor('pub-open'));
  const setsBefore = calls.sets;
  // Every way the directory can be repainted: a full render, an opened
  // tray, a closed tray, and a second look at the same event.
  api.render();
  const opened = api.trayHTML(api.eventById('pub-open'), 'available');
  api.render();
  api.trayHTML(api.eventById('pub-open'), 'available');
  api.render();
  assert.deepStrictEqual(clone(api.rosterFor('pub-open')), first);
  // ...and none of it wrote a save.
  assert.strictEqual(calls.sets, setsBefore);
  // The portraits the tray asked for are that same field, in seat order.
  const advertised = Array.from(opened.matchAll(/data-c="(\d+)"/g)).map(m=>Number(m[1]));
  assert.deepStrictEqual(advertised, first.map(seat=>seat.faceColorIdx));
});

check('Entering an event launches exactly the advertised opponents', ()=>{
  const { api, calls } = makeContext(openCareer());
  const advertisedHTML = api.trayHTML(api.eventById('pub-open'), 'available');
  const advertised = clone(api.rosterFor('pub-open'));
  assert.strictEqual(api.enter('pub-open'), true);
  api.start();
  // This is the guarantee the whole roster book exists for.
  assert.deepStrictEqual(clone(calls.launches[0].roster), advertised);
  assert.deepStrictEqual(clone(api.activeRoster()), advertised);
  const faces = Array.from(advertisedHTML.matchAll(/data-c="(\d+)"/g)).map(m=>Number(m[1]));
  assert.deepStrictEqual(faces, calls.launches[0].roster.map(seat=>seat.faceColorIdx));
});

check('A seated roster survives save, reload and resume', ()=>{
  const { api, storage } = makeContext(openCareer());
  const advertised = clone(api.rosterFor('pub-freezeout'));
  api.enter('pub-freezeout');
  // Durable, not merely in memory.
  assert.deepStrictEqual(clone(storage.get('felt.career').active.roster), advertised);
  // Reload: a fresh context over the stored save resumes the same field.
  const reloaded = makeContext(storage.get('felt.career'));
  assert.deepStrictEqual(clone(reloaded.api.activeRoster()), advertised);
  reloaded.api.resume();
  assert.deepStrictEqual(clone(reloaded.calls.launches[0].roster), advertised);
  assert.strictEqual(reloaded.api.getCareer().bankroll, api.getCareer().bankroll);
});

check('The seated field is retired with its event and a fresh one is drawn', ()=>{
  const { api } = makeContext(openCareer());
  const played = clone(api.rosterFor('back-room-freezeout'));
  api.enter('back-room-freezeout');
  // Seating it removes it from the book, so the directory is not still
  // advertising a field that is already at a table.
  assert.strictEqual(api.getCareer().rosters['back-room-freezeout'], undefined);
  assert.strictEqual(api.settle({place:1}), true);
  assert.strictEqual(api.getCareer().rosters['back-room-freezeout'], undefined);
  const next = clone(api.rosterFor('back-room-freezeout'));
  assert.strictEqual(next.length, played.length);
  // A new instance is a new field; it is not required to differ (the draw
  // is random), but it must be a valid, freshly stored one.
  assert.ok(api.normalizeRoster(api.getCareer().rosters['back-room-freezeout'],
    api.eventById('back-room-freezeout')));
});

check('Opening the Career screen persists fields; rendering it does not', ()=>{
  const { api, calls, storage } = makeContext(openCareer());
  const before = calls.sets;
  api.showScreen();
  // One write, for the fields drawn on this first visit.
  assert.strictEqual(calls.sets, before + 1);
  const stored = clone(storage.get('felt.career').rosters);
  assert.ok(Object.keys(stored).length >= 3, 'every visible event has a field');
  // A second visit has nothing new to draw and writes nothing.
  api.showScreen();
  assert.strictEqual(calls.sets, before + 1);
  // Neither does any number of renders or tray openings.
  api.render(); api.render();
  assert.strictEqual(calls.sets, before + 1);
  assert.deepStrictEqual(clone(storage.get('felt.career').rosters), stored);
});

check('A stored field survives a reload and is still what is advertised', ()=>{
  const { api, storage } = makeContext(openCareer());
  api.showScreen();
  const stored = clone(storage.get('felt.career').rosters);
  const reloaded = makeContext(storage.get('felt.career'));
  reloaded.api.showScreen();
  assert.deepStrictEqual(clone(reloaded.api.getCareer().rosters), stored);
  assert.deepStrictEqual(clone(reloaded.api.rosterFor('pub-open')), stored['pub-open']);
});

check('A malformed or stale field is rejected and redrawn, never trusted', ()=>{
  const { api } = makeContext(openCareer());
  const event = api.eventById('pub-open');   // four seats
  const good = api.rosterFor('pub-open');
  [
    null, undefined, {}, [], 'roster',
    good.slice(0,2),                                                  // wrong size
    good.concat([{personalityKey:'rock',faceColorIdx:1}]),            // too many
    [{personalityKey:'nobody',faceColorIdx:0},{personalityKey:'rock',faceColorIdx:1},
     {personalityKey:'shark',faceColorIdx:2},{personalityKey:'maniac',faceColorIdx:3}],
    [{personalityKey:'rock',faceColorIdx:0},{personalityKey:'rock',faceColorIdx:1},
     {personalityKey:'shark',faceColorIdx:2},{personalityKey:'maniac',faceColorIdx:3}],
    [{personalityKey:'rock',faceColorIdx:0},{personalityKey:'grinder',faceColorIdx:0},
     {personalityKey:'shark',faceColorIdx:2},{personalityKey:'maniac',faceColorIdx:3}],
    [{personalityKey:'rock',faceColorIdx:0},{personalityKey:'grinder',faceColorIdx:1},
     {personalityKey:'shark',faceColorIdx:2},{personalityKey:'maniac',faceColorIdx:999}],
    [{personalityKey:'rock',faceColorIdx:0},{personalityKey:'grinder',faceColorIdx:1},
     {personalityKey:'shark',faceColorIdx:2},{personalityKey:'maniac',faceColorIdx:1.5}]
  ].forEach((bad,i)=>assert.strictEqual(api.normalizeRoster(bad, event), null, 'case ' + i));

  // A stale entry in the book is discarded and a valid field drawn.
  api.getCareer().rosters['pub-open'] = [{personalityKey:'rock',faceColorIdx:0}];
  const redrawn = api.rosterFor('pub-open');
  assert.strictEqual(redrawn.length, 4);
  assert.ok(api.normalizeRoster(redrawn, event));
  // A field belonging to no catalogue event is swept up on the next visit.
  api.getCareer().rosters['a-room-that-never-shipped'] = redrawn;
  api.materializeRosters();
  assert.strictEqual(api.getCareer().rosters['a-room-that-never-shipped'], undefined);
});

check('Rosters remain additive inside a current save', ()=>{
  // A real, fully valid v6 save. It has no
  // rosters key at all and must NOT be routed through migration — this
  // was an additive field, not a version bump. (openCareer() deliberately
  // omits the second-chance unlock and so is NOT valid; it is a migration
  // fixture. This one carries every catalogue key.)
  const preRoster = openCareer({'back-room-five':true,'back-room-freezeout':true,'pub-freezeout':true,
    'pub-open':true,'second-chance':true,'back-room-heads-up':true,'pub-turbo':true,
    'card-club-deep':false,'card-club-six':false,
    'casino-main':false,'casino-turbo':false,
    'high-roller-feature':false,'high-roller-pressure':false,
    'invitational-final':false});
  preRoster.v = 6;
  preRoster.champion = false;
  preRoster.cash = null;
  preRoster.cashClosed = [];
  const { api, calls } = makeContext(preRoster);
  assert.strictEqual(calls.sets, 0, 'a valid v6 save is not rewritten on load');
  assert.strictEqual(api.getCareer().rosters, undefined, 'nothing is invented at load');
  assert.strictEqual(api.getCareer().v, api.saveVersion);
  assert.strictEqual(api.getCareer().bankroll, 500);
  // The field is simply drawn on the next visit.
  assert.ok(api.rosterFor('back-room-freezeout'));
  // And a stored book of malformed fields never invalidates the save.
  const junk = makeContext(Object.assign(openCareer(), { rosters:{ 'pub-open':'nonsense' } }));
  assert.strictEqual(junk.api.getCareer().bankroll, 500);
  assert.strictEqual(junk.api.rosterFor('pub-open').length, 4);
});

check('A v6 save from before the Back Room 5-HAND keeps everything and opens the new ticket', ()=>{
  // The owner's save on 8 Oct 2026: valid v6, mid-ticket, with history.
  // The new catalogue entry makes it invalid, so it goes through migration,
  // which must keep every field and every ticket's paid terms.
  const paid = clone(makeContext().api.snapshot(makeContext().api.eventById('back-room-freezeout')));
  paid.stack = 500; paid.handsPerBlindLevel = 10; delete paid.skill;   // bought on the old terms
  const before = openCareer({'back-room-freezeout':true,'pub-freezeout':true,
    'pub-open':true,'second-chance':true,'back-room-heads-up':true,'pub-turbo':true,
    'card-club-deep':false,'card-club-six':false,'casino-main':false,'casino-turbo':false,
    'high-roller-feature':false,'high-roller-pressure':false,'invitational-final':false});
  Object.assign(before, { v:6, bankroll:1234, eventsPlayed:17, eventsWon:6, champion:false,
    cash:null, cashClosed:[],
    active:{ eventId:'back-room-freezeout', snapshot:paid },
    lastResult:{ outcome:'win', place:1, prize:300, eventId:'back-room-freezeout' } });
  const { api } = makeContext(before);
  const after = api.getCareer();
  assert.strictEqual(after.v, api.saveVersion);
  assert.strictEqual(after.bankroll, 1234);
  assert.strictEqual(after.eventsPlayed, 17);
  assert.strictEqual(after.eventsWon, 6);
  assert.strictEqual(after.lastResult.eventId, 'back-room-freezeout');
  assert.strictEqual(after.unlocks['pub-freezeout'], true);
  assert.strictEqual(after.unlocks['back-room-five'], true);
  assert.strictEqual(api.state('back-room-five'), 'blocked', 'open, but a ticket is already in play');
  // The ticket in progress keeps the terms it was bought on.
  assert.strictEqual(after.active.snapshot.stack, 500);
  assert.strictEqual(after.active.snapshot.handsPerBlindLevel, 10);
  assert.strictEqual(after.active.snapshot.skill, undefined);
});

check('An event snapshot carries its skill, and a bad one is refused', ()=>{
  const { api } = makeContext();
  const snap = clone(api.snapshot(api.eventById('back-room-five')));
  assert.strictEqual(snap.skill, 20);
  assert.strictEqual(api.isValidSnapshot(snap), true);
  delete snap.skill;
  assert.strictEqual(api.isValidSnapshot(snap), true, 'a ticket from before skill plays its difficulty');
  [-1, 101, NaN, '20'].forEach(bad=>{
    assert.strictEqual(api.isValidSnapshot(Object.assign({}, snap, { skill:bad })), false, String(bad));
  });
  assert.strictEqual(clone(api.snapshot(api.eventById('pub-open'))).skill, undefined);
  // The AI reads it: the event's skill beats the named difficulty, a
  // table's own number beats both, and an event without one is unchanged.
  const { aiSkillOf } = require('./tools/ai-harness').loadAI(1);
  assert.strictEqual(aiSkillOf({}, { difficulty:'medium', event:{ skill:20 } }), 20);
  assert.strictEqual(aiSkillOf({}, { difficulty:'medium', skill:45, event:{ skill:20 } }), 45);
  assert.strictEqual(aiSkillOf({}, { difficulty:'medium', event:{} }), 30);
  assert.strictEqual(aiSkillOf({}, { difficulty:'hard', event:snap }), 50);
});

/* ---- machine theme vs venue identity ---- */

check('No venue material can follow the player machine theme', ()=>{
  const css = fs.readFileSync(path.join(root, 'css/06-machine-system.css'), 'utf8');
  const from = css.indexOf('/* ---- 2. HOUSE DIRECTORY');
  assert.ok(from > 0, 'the house directory block must exist');
  const block = css.slice(from);
  // Every palette token that follows the selected machine theme. A venue's
  // authored identity must not resolve through any of them — the separation
  // is asserted here rather than left to whichever theme happens to be
  // active while someone is looking at the screen.
  const themed = ['--theme-','--pc-','--accent','--felt','--panel','--bg-','--ink-','--card-','--danger'];
  Array.from(block.matchAll(/var\((--[a-z0-9-]+)/g)).forEach(match=>{
    const token = match[1];
    assert.ok(!themed.some(prefix=>token.startsWith(prefix)),
      'the venue directory must not read the themed token ' + token);
    assert.ok(token.startsWith('--h-') || token.startsWith('--tk-')
      || token === '--font-hdr' || token === '--radius',
      'unexpected token in the venue directory: ' + token);
  });
  // The PAPER's own --tk-* palette must be literals, never derived from
  // anything themed: a printed ticket is neutral in every palette.
  const paperVars = block.match(/--tk-[a-z-]+\s*:[^;]+;/g) || [];
  assert.ok(paperVars.length >= 4, 'the paper declares its own neutral palette');
  paperVars.forEach(decl=>assert.ok(!decl.includes('var(--'),
    'paper colour must not resolve through another token: ' + decl.trim()));

  // And the player instrument must still be theme-derived, so switching
  // theme visibly changes something.
  const cpi = css.slice(css.indexOf('/* ---- 1. PLAYER INSTRUMENT'), from);
  assert.ok(cpi.includes('var(--pc-plastic)'));
  assert.ok(cpi.includes('var(--theme-rim)'));
  // The Career screen must not sit inside the shared themed cabinet, which
  // is what used to tint every venue with the player's palette.
  const cabinet = css.slice(css.indexOf('/* ---- The cabinet ----'), css.indexOf('/* ---- Cabinet top rail'));
  assert.ok(!cabinet.includes('#career .lobby-card'), '#career must own its own construction');
});

check('newGame seats exactly the roster it is handed', ()=>{
  const { api } = makeContext(openCareer());
  const advertised = clone(api.rosterFor('pub-open'));
  const table = makeTableContext('Tester');
  table.newGame({ mode:'career', difficulty:'hard', opponents:4, stack:750,
    blindLevel:0, roster:advertised });
  const opponents = table.getGame().players.filter(p=>!p.isHuman);
  assert.strictEqual(opponents.length, 4);
  // Joined rather than deep-compared: these arrays are built inside the
  // table's own VM realm, so deepStrictEqual would fail on prototype
  // identity alone even when every value matches.
  assert.strictEqual(opponents.map(p=>p.personality.key).join('|'),
    advertised.map(s=>s.personalityKey).join('|'));
  assert.strictEqual(opponents.map(p=>p.faceColorIdx).join('|'),
    advertised.map(s=>s.faceColorIdx).join('|'));
  // Same roster, built again: still the same table. Without a roster the
  // two draws are independent, which is the defect this pass removes.
  table.newGame({ mode:'career', difficulty:'hard', opponents:4, stack:750,
    blindLevel:0, roster:advertised });
  const again = table.getGame().players.filter(p=>!p.isHuman);
  assert.strictEqual(again.map(p=>p.personality.key).join('|'),
    advertised.map(s=>s.personalityKey).join('|'));
  assert.strictEqual(again.map(p=>p.faceColorIdx).join('|'),
    advertised.map(s=>s.faceColorIdx).join('|'));
  // Table stakes are untouched by the roster.
  assert.strictEqual(table.getGame().startingStack, 750);
  assert.strictEqual(table.getGame().players.length, 5);
});

check('A table with no roster keeps the original random draw', ()=>{
  const table = makeTableContext();
  // Every non-Career caller passes no roster and must be unaffected.
  [null, undefined, [], [{personalityKey:'rock',faceColorIdx:0}],
   [{personalityKey:'nobody',faceColorIdx:0},{personalityKey:'rock',faceColorIdx:1},
    {personalityKey:'shark',faceColorIdx:2}],
   [{personalityKey:'rock',faceColorIdx:null},{personalityKey:'shark',faceColorIdx:1},
    {personalityKey:'maniac',faceColorIdx:2}]
  ].forEach((roster,i)=>{
    assert.strictEqual(table.launchRoster(roster, 3), null, 'case ' + i);
    table.newGame({ mode:'tournament', difficulty:'medium', opponents:3, stack:500,
      blindLevel:0, roster });
    const opponents = table.getGame().players.filter(p=>!p.isHuman);
    // A rejected roster must never leave a seat without a persona or a
    // colour — it falls back to the ordinary draw in full.
    assert.strictEqual(opponents.length, 3, 'case ' + i);
    opponents.forEach(p=>{
      assert.ok(p.personality && typeof p.personality.key === 'string', 'case ' + i);
      assert.ok(Number.isInteger(p.faceColorIdx), 'case ' + i);
    });
    assert.strictEqual(new Set(opponents.map(p=>p.faceColorIdx)).size, 3, 'case ' + i);
  });
});

check('Each advertised face is captioned with its own seated personality', ()=>{
  const { api } = makeContext(openCareer());
  const roster = api.rosterFor('pub-open');
  const html = api.trayHTML(api.eventById('pub-open'), 'available');
  // The caption under each portrait is the canonical catalogue name for
  // that seat — not a new name, and not a second roster.
  const shown = Array.from(html.matchAll(/class="cdir-seat-name">([^<]*)</g)).map(m=>m[1]);
  const expected = roster.map(seat=>api.seatName(seat));
  assert.strictEqual(shown.join('|'), expected.join('|'));
  assert.strictEqual(shown.length, api.eventById('pub-open').opponentCount);
  shown.forEach(name=>assert.ok(name && name !== '\u2014', 'every seat is named: ' + shown.join('|')));
  // And every one of those names is a real personality from the catalogue.
  const known = api.seatName({personalityKey:'shark'});
  assert.strictEqual(known, 'Lucy');
  assert.strictEqual(api.seatName({personalityKey:'professor'}), 'Harry');
  assert.strictEqual(api.seatName({personalityKey:'nobody'}), '');
  assert.strictEqual(api.seatName(null), '');
  // The captions survive the launch: same order, same personalities.
  api.enter('pub-open'); api.start();
  const launched = calls => calls;
  assert.strictEqual(api.activeRoster().map(s=>api.seatName(s)).join('|'), expected.join('|'));
});

check('The drawer states its status in words, not in colour alone', ()=>{
  const { api } = makeContext(openCareer());
  assert.strictEqual(api.statusWord('available'), 'OPEN');
  assert.strictEqual(api.statusWord('active'), 'ENTRY PAID');
  assert.strictEqual(api.statusWord('locked'), 'LOCKED');
  assert.strictEqual(api.statusWord('unaffordable'), 'SHORT');
  assert.strictEqual(api.statusWord('blocked'), 'UNAVAILABLE');
  assert.strictEqual(api.statusWord('nonsense'), 'CLOSED');
  ['available','locked','active'].forEach(state=>{
    const html = api.trayHTML(api.eventById('pub-open'), state);
    assert.ok(html.includes('>' + api.statusWord(state) + '<'), state);
    // The full venue-qualified name heads the drawer, since the drawer is
    // read on its own rather than only under its venue marker.
    assert.ok(html.includes('PUB CIRCUIT 5-HAND'), state);
  });
});

check('The menu offers exactly two play routes, and strands no saved table', ()=>{
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const home = html.slice(html.indexOf('<div id="home"'), html.indexOf('<!-- ============================ HAND RANKINGS'));
  // The featured cartridge is Career; the one secondary route is Custom Game.
  assert.ok(home.includes('id="open-career"'), 'Career is on the menu');
  assert.ok(home.includes('id="career-btn-sub"'), 'Career carries a state sub-line');
  assert.ok(home.includes('Custom Game'), 'Custom Game is on the menu');
  assert.ok(home.includes('Build your bankroll'));
  // The secondary route carries ONE word and no subtitle element at all —
  // not an emptied one, which would still occupy space and affect
  // alignment.
  assert.ok(!home.includes('Build your table'), 'the Custom Game subtitle is gone');
  assert.ok(!home.includes('pc-route-sub'), 'no empty subtitle element remains');
  const route = home.slice(home.indexOf('id="go-to-setup"'));
  assert.ok(/^id="go-to-setup">Custom Game<\/button>/.test(route), 'one word on the slab: ' + route.slice(0,80));
  // The two consolidated routes are gone from the menu...
  ['id="single-player"','id="new-game-btn"','Classic Table Setup','id="opponent-picker"']
    .forEach(gone=>assert.ok(!home.includes(gone), 'removed from the menu: ' + gone));
  // ...and Career sits in the featured cradle, not in the secondary stack.
  const cradle = home.slice(home.indexOf('pc-primary-cradle'), home.indexOf('pc-button-route'));
  assert.ok(cradle.includes('id="open-career"'), 'Career occupies the featured position');
  // Custom Game owns the game type, the run size and the resume route.
  const setup = html.slice(html.indexOf('<div id="setup"'), html.indexOf('<!-- ============================ TABLE'));
  ['id="type-seg"','data-type="cash"','data-type="tournament"','data-type="elimination"',
   'id="run-size-seg"','id="setup-resume"','id="setup-continue"','Custom Game']
    .forEach(needed=>assert.ok(setup.includes(needed), 'Custom Game carries ' + needed));
  // No unfinished future mode is advertised in the selector.
  const seg = setup.slice(setup.indexOf('id="type-seg"'), setup.indexOf('id="type-hint"'));
  assert.strictEqual((seg.match(/data-type=/g) || []).length, 3, 'exactly three shipped game types');
});

check('The featured cartridge is never cropped by its own housing', ()=>{
  const css = fs.readFileSync(path.join(root, 'css/04-overlays-and-modes.css'), 'utf8');
  const cradle = css.slice(css.indexOf('.pc-primary-cradle{'), css.indexOf('.pc-primary-cradle::before'));
  // The cradle's bottom padding IS the visible plinth. It must not clip.
  assert.ok(!/overflow\s*:\s*hidden/.test(cradle), 'the cradle must not clip its own plinth');
  // At least the original 22px of plinth; the big-button rule (v0.39.5)
  // sets 23px so the rim under the button body matches its sides.
  const pad = cradle.match(/padding:9px 7px (\d+)px/);
  assert.ok(pad && Number(pad[1]) >= 22, 'the plinth padding is intact');
  const bay = css.slice(css.indexOf('.pc-control-bay{'), css.indexOf('.pc-control-head{'));
  assert.ok(!/overflow\s*:\s*hidden/.test(bay), 'the bay must not crop the controls');
  assert.ok(/min-height:min-content/.test(bay), 'the bay may not shrink below its contents');
  // ...and it is sized by its contents rather than stretching to fill the
  // cabinet, which is what left dead space under the utility row.
  assert.ok(/flex:0 0 auto/.test(bay), 'the bay must not stretch to fill spare height');
  // The clipped viewport the mechanism actually needs still exists.
  const aperture = css.slice(css.indexOf('.pc-slot-aperture{'), css.indexOf('.pc-slot-aperture::before'));
  assert.ok(/overflow\s*:\s*hidden/.test(aperture), 'the slot aperture still owns the clip');
});

check('A legacy active event advertises the opponents in its table save', ()=>{
  // The case: an event entered before rosters existed. career.active
  // carries no roster, but the resumable table save holds the real
  // players — and THOSE are who the ticket must advertise.
  const { api, calls } = makeContext(openCareer());
  api.enter('pub-freezeout');
  const drawn = clone(api.activeRoster());
  assert.ok(drawn, 'a modern entry stores its roster');

  // Strip the stored roster, exactly as an older save would be.
  delete api.getCareer().active.roster;
  assert.strictEqual(api.activeRoster(), null);

  // With no table save either, there is nothing truthful to show and the
  // book simply draws a field — the pre-existing behaviour.
  assert.ok(api.rosterFor('pub-freezeout'));

  // With the real table present, the ticket reads the seated players.
  calls.careerTable = { players:[
    { id:'you', isHuman:true, personalityKey:null, faceColorIdx:null },
    { id:'ai0', isHuman:false, personalityKey:'rock',    faceColorIdx:5 },
    { id:'ai1', isHuman:false, personalityKey:'shark',   faceColorIdx:2 },
    { id:'ai2', isHuman:false, personalityKey:'grinder', faceColorIdx:7 }
  ]};
  const seated = api.seatedFromTable(api.getCareer().active.snapshot);
  assert.deepStrictEqual(clone(seated), [
    { personalityKey:'rock',    faceColorIdx:5 },
    { personalityKey:'shark',   faceColorIdx:2 },
    { personalityKey:'grinder', faceColorIdx:7 }
  ]);
  assert.deepStrictEqual(clone(api.rosterFor('pub-freezeout')), clone(seated));
  // ...and those are the names printed on the ticket.
  const html = api.trayHTML(api.eventById('pub-freezeout'), 'active');
  const shown = Array.from(html.matchAll(/class="cdir-seat-name">([^<]*)</g)).map(m=>m[1]);
  assert.strictEqual(shown.join('|'), 'Nigel|Lucy|Steve');

  // A table save that does not describe this event is refused, not
  // half-used: three seats are required, so two cannot stand in.
  calls.careerTable = { players:[
    { id:'you', isHuman:true },
    { id:'ai0', isHuman:false, personalityKey:'rock', faceColorIdx:5 }
  ]};
  assert.strictEqual(api.seatedFromTable(api.getCareer().active.snapshot), null);
  calls.careerTable = null;
  assert.strictEqual(api.seatedFromTable(api.getCareer().active.snapshot), null);
});

check('The ticket prints its terms in the approved order', ()=>{
  const { api } = makeContext(openCareer());
  const html = api.trayHTML(api.eventById('pub-open'), 'available');
  const at = needle => { const i = html.indexOf(needle); assert.ok(i >= 0, 'missing: ' + needle); return i; };
  // 1 venue and name, 2 status and threat, 3 prize and buy-in,
  // 4 roster, 5 players/stack/format, 6 eligibility, 7 controls below.
  const order = ['cdir-tk-venue','cdir-tk-name','cdir-tk-stamp','cdir-tk-threat',
                 'cdir-tk-payout','cdir-tk-entry','cdir-faces','cdir-tk-facts',
                 'cdir-tk-note','cdir-mount'].map(at);
  order.forEach((pos,i)=>{ if (i) assert.ok(pos > order[i-1],
    'out of order at index ' + i); });
  // The money is above the roster — it is the decision being made.
  assert.ok(at('cdir-tk-payout') < at('cdir-faces'));
  // The controls are MACHINE, mounted below the paper, never printed on it.
  assert.ok(at('cdir-mount') > html.indexOf('</div></div>'), 'controls follow the paper');
  const paper = html.slice(at('cdir-paper'), at('cdir-mount'));
  ['cdir-primary','cdir-cradle','cdir-abandon','cdir-locked-strip'].forEach(control=>
    assert.ok(!paper.includes(control), control + ' must not be printed on the paper'));
});

check('Prestige is derived from the venue and changes material only', ()=>{
  const { api } = makeContext(openCareer());
  assert.strictEqual(api.venueTier('BACK ROOM').prestige, 'basic');
  assert.strictEqual(api.venueTier('PUB CIRCUIT').prestige, 'standard');
  assert.strictEqual(api.venueTier('CARD CLUB').prestige, 'premium');
  ['CASINO FLOOR','HIGH ROLLER ROOM','INVITATIONAL CHAMPIONSHIP'].forEach(v=>
    assert.strictEqual(api.venueTier(v).prestige, 'luxury', v));
  // Every room in the ladder has a tier, and an unknown one degrades safely.
  api.rooms.forEach(room=>assert.ok(api.venueTier(room.venue).prestige, room.venue));
  assert.strictEqual(api.venueTier('NOWHERE').prestige, 'basic');
  // Prestige reaches the paper, and the SAME terms are printed at every
  // tier — grandeur is material, never extra content.
  const terms = state => {
    const html = api.trayHTML(api.eventById('back-room-freezeout'), state);
    return html.replace(/data-prestige="[a-z]+"/, '').replace(/cdir-tk-venue-[a-z]+/, '');
  };
  const back = api.trayHTML(api.eventById('back-room-freezeout'), 'available');
  const pub = api.trayHTML(api.eventById('pub-open'), 'available');
  assert.ok(back.includes('data-prestige="basic"'));
  assert.ok(pub.includes('data-prestige="standard"'));
  // A serial and seal appear only from premium upward, so neither Back
  // Room nor Pub Circuit carries one today.
  [back, pub].forEach(html=>{
    assert.ok(!html.includes('cdir-tk-serial'));
    assert.ok(!html.includes('cdir-tk-seal'));
  });
  // The serial is stable — it is a printed mark, not a record.
  assert.strictEqual(api.ticketSerial('pub-open'), api.ticketSerial('pub-open'));
  assert.strictEqual(api.ticketSerial('pub-open').length, 6);
});

check('An unenterable ticket gets a quiet strip, not a giant dead key', ()=>{
  const { api } = makeContext(recoveryCareer(500));
  ['locked','blocked','unaffordable'].forEach(state=>{
    const html = api.trayHTML(api.eventById('pub-open'), state);
    assert.ok(html.includes('cdir-locked-strip'), state + ' shows the quiet strip');
    assert.ok(!html.includes('cdir-primary'), state + ' shows no primary key');
    assert.ok(!html.includes('cdir-cradle'), state + ' shows no cradle');
    // ...and the requirement it needs read is printed prominently.
    if (state !== 'blocked') assert.ok(html.includes('is-requirement'), state);
  });
  // The two enterable states keep the chunky physical control.
  ['available','active'].forEach(state=>{
    const html = api.trayHTML(api.eventById('back-room-freezeout'), state);
    assert.ok(html.includes('cdir-primary'), state);
    assert.ok(html.includes('cdir-cradle'), state);
    assert.ok(!html.includes('cdir-locked-strip'), state);
  });
  // Entry paid gets the punched hole and exactly one stamp.
  const active = api.trayHTML(api.eventById('back-room-freezeout'), 'active');
  assert.ok(active.includes('cdir-tk-punch'));
  // matched on the stamp ELEMENT, not the substring the wrapper shares
  assert.strictEqual((active.match(/class="cdir-tk-stamp /g) || []).length, 1,
    'no more than one prominent stamp per ticket');
  assert.ok(active.includes('>ENTRY PAID<'));
  assert.ok(active.includes('cdir-abandon'), 'abandon stays available');
  const open = api.trayHTML(api.eventById('back-room-freezeout'), 'available');
  assert.ok(!open.includes('cdir-tk-punch'), 'unpaid tickets are not punched');
});

check('The roster is left aligned and never centred', ()=>{
  const css = fs.readFileSync(path.join(root, 'css/06-machine-system.css'), 'utf8');
  // Just the .cdir-faces rule — the DISTRIBUTION of the row. (.cdir-hf
  // legitimately centres the portrait inside its own frame, which is a
  // different question and must not be caught here.)
  const from = css.indexOf('.cdir-faces{');
  const faces = css.slice(from, css.indexOf('}', from) + 1);
  assert.ok(/justify-content:flex-start/.test(faces), 'the roster starts at the left');
  ['space-around','space-evenly','space-between','justify-content:center']
    .forEach(bad=>assert.ok(!faces.includes(bad), 'must not use ' + bad));
  assert.ok(/gap:/.test(faces), 'a fixed gap, not a distributed one');
  // Fixed seat and portrait sizes, so two faces sit at the margin instead
  // of floating in equal spaces.
  const seatFrom = css.indexOf('.cdir-seat{');
  const seat = css.slice(seatFrom, css.indexOf('}', seatFrom) + 1);
  assert.ok(/flex:0 0 \d+px/.test(seat), 'fixed seat width: ' + seat);
  const hfFrom = css.indexOf('.cdir-hf{');
  const hf = css.slice(hfFrom, css.indexOf('}', hfFrom) + 1);
  assert.ok(/width:\d+px/.test(hf) && /height:\d+px/.test(hf), 'stable portrait dimensions');
  // The name may wrap but must never be clipped to an unreadable stub.
  const name = css.slice(css.indexOf('.cdir-seat-name{'), css.indexOf('.cdir-seat-name{') + 400);
  assert.ok(!/text-overflow:ellipsis/.test(name), 'names must not truncate');
});

check('The print sequence is armed only by an explicit opening', ()=>{
  const wiring = fs.readFileSync(path.join(root, 'js/07-ui-wiring.js'), 'utf8');
  // Exactly one place ARMS it, and only when opening: the toggle handler.
  const assigns = wiring.match(/careerPrintArmed\s*=\s*[^;]+/g) || [];
  const arming = assigns.filter(a=>!/=\s*false/.test(a));
  assert.deepStrictEqual(arming, ['careerPrintArmed = opening'],
    'one arming site only: ' + assigns.join(' | '));
  // Everything else that touches it only ever clears it (the declaration
  // and the consume), so nothing can arm it by accident.
  assert.strictEqual(assigns.length, 3, 'declaration, arm, consume: ' + assigns.join(' | '));
  // The renderer consumes it before doing anything else with it, so a
  // re-render can never inherit an armed flag.
  const render = wiring.slice(wiring.indexOf('const printing = careerPrintArmed;'));
  assert.ok(render.indexOf('careerPrintArmed = false;') < 120, 'the flag is consumed immediately');
  // Sound is only ever called from the print path, never on load.
  const soundCalls = (wiring.match(/Sound\.ticketPrint\(/g) || []).length;
  assert.strictEqual(soundCalls, 2, 'one call per branch, reduced-motion and animated');
  // Reduced motion still sounds: the sound call is not inside a motion guard.
  assert.ok(wiring.includes('if (printing) Sound.ticketPrint();'),
    'the reduced-motion branch still prints its sound');
});

check('The production print sound is Mechanical Ticket, and muted is silent', ()=>{
  // The real Sound module, run in isolation. Nothing about the game is
  // loaded — this is only about which voice ships and whether the mute
  // gate holds.
  const source = fs.readFileSync(path.join(root, 'js/02-support-systems.js'), 'utf8');
  const from = source.indexOf('const Sound = (function(){');
  const to = source.indexOf('\n})();', from) + 6;
  assert.ok(from > 0 && to > from, 'the Sound module is where it was');

  function soundIn(soundOn){
    let contexts = 0, nodes = 0;
    function FakeCtx(){
      contexts++;
      this.currentTime = 0; this.sampleRate = 44100; this.state = 'running';
      this.destination = {};
      this.createOscillator = ()=>{ nodes++; return {
        type:'', frequency:{ setValueAtTime(){} },
        connect(){}, start(){}, stop(){} }; };
      this.createBufferSource = ()=>{ nodes++; return {
        buffer:null, connect(){}, start(){}, stop(){} }; };
      this.createGain = ()=>({ gain:{ value:0, setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){} });
      this.createBiquadFilter = ()=>({ type:'', frequency:{ setValueAtTime(){}, exponentialRampToValueAtTime(){} }, Q:{}, connect(){} });
      this.createBuffer = (ch,n)=>({ getChannelData:()=>new Float32Array(n) });
      this.resume = ()=>{};
    }
    const ctx = { console, settings:{ sound:soundOn },
      window:{ AudioContext:FakeCtx }, document:undefined };
    vm.createContext(ctx);
    vm.runInContext(source.slice(from, to) + '\nglobalThis.__S = Sound;', ctx);
    return { S:ctx.__S, counts:()=>({ contexts, nodes }) };
  }

  // All three auditionable voices ship, and Mechanical is the one
  // production prints with.
  const on = soundIn(true);
  // joined, not deep-compared: the array is built in the module's own VM
  // realm, so deepStrictEqual fails on prototype identity alone
  assert.strictEqual(on.S.ticketVoices().sort().join('|'), 'mechanical|premium|receipt');
  assert.strictEqual(on.S.getTicketVoice(), 'mechanical',
    'B — Mechanical Ticket is the production voice');
  assert.strictEqual(on.counts().nodes, 0, 'nothing sounds on load');
  on.S.ticketPrint();
  assert.ok(on.counts().nodes > 0, 'an explicit print does sound');
  const afterOne = on.counts().nodes;
  // Every voice is playable for the Lab audition without changing the
  // production voice.
  on.S.ticketPrint('receipt');
  assert.ok(on.counts().nodes > afterOne);
  assert.strictEqual(on.S.getTicketVoice(), 'mechanical', 'auditioning does not switch production');
  // An unknown voice is refused rather than silently falling through.
  on.S.setTicketVoice('nonsense');
  assert.strictEqual(on.S.getTicketVoice(), 'mechanical');

  // Muted really is silent: no AudioContext is even constructed.
  const off = soundIn(false);
  off.S.ticketPrint();
  off.S.ticketPrint('premium');
  const offCounts = off.counts();
  assert.strictEqual(offCounts.contexts + offCounts.nodes, 0, 'muted creates no audio at all');

  // The print window stays inside the animation: nothing may still be
  // sounding after the ticket has stopped.
  const voices = source.slice(source.indexOf('const TICKET_VOICES = {'), source.indexOf('let ticketVoice'));
  const whens = (voices.match(/when:([0-9.]+)/g) || []).map(w=>parseFloat(w.slice(5)));
  assert.ok(whens.length > 0);
  assert.ok(Math.max.apply(null, whens) <= 0.45,
    'the last scheduled event starts within the 520ms print');
});

check('Production never loads a Lab, and the Ticket Lab loads no game logic', ()=>{
  const indexSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const swSource = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  ['career-lab.css','career-lab.js','career-lab.html',
   'ticket-lab.css','ticket-lab.js','ticket-lab.html'].forEach(file=>{
    assert.ok(!indexSource.includes(file), 'index.html must not load ' + file);
    assert.ok(!swSource.includes(file), 'the app shell must not cache ' + file);
  });
  // The isolation runs the other way too. The Ticket Lab may load exactly
  // ONE production script — the shared Sound module, so the audition
  // auditions the voices that actually ship — and no game logic at all.
  const lab = fs.readFileSync(path.join(root, 'ticket-lab.html'), 'utf8');
  const scripts = (lab.match(/<script src="([^"]+)"/g) || [])
    .map(t=>t.replace(/^<script src="/, '').replace(/"$/, ''));
  assert.deepStrictEqual(scripts, ['js/02-support-systems.js', 'js/ticket-lab.js'],
    'the Ticket Lab loads only the Sound module and itself: ' + scripts.join(', '));
  ['01-poker-math','03-opponents','04-modes-and-scoring','05-game-engine',
   '06-presentation','07-ui-wiring','08-dev-mode','09-controls'].forEach(mod=>{
    assert.ok(!lab.includes(mod), 'the Ticket Lab must not load ' + mod);
  });
  // And it must not reach into Career state even if something were loaded.
  const labJs = fs.readFileSync(path.join(root, 'js/ticket-lab.js'), 'utf8');
  ['careerRosterFor','enterCareerEvent','settleCareerEvent','saveCareer',
   'felt.career','localStorage'].forEach(forbidden=>{
    assert.ok(!labJs.includes(forbidden), 'the Ticket Lab must not touch ' + forbidden);
  });
  // The directory's own construction ships in the production stylesheet.
  const machineSource = fs.readFileSync(path.join(root, 'css/06-machine-system.css'), 'utf8');
  ['.cdir{','.cdir-cassette{','.cdir-tray{','.cpi{'].forEach(rule=>
    assert.ok(machineSource.includes(rule), rule));
});

/* ---------------- Invitation events (docs/career/INVITATIONS_PLAN.md, Stage 1) ---------------- */
check('The Back Room invitation is a house-funded, hand-limited event outside the directory', ()=>{
  const { api }=makeContext(openCareer());
  const event=api.eventById('back-room-invite');
  assert.ok(event && api.invitations.includes(event));
  assert.ok(!api.events.includes(event), 'not in the venue directory');
  assert.ok(!api.roomEvents('BACK ROOM').includes(event));
  assert.deepStrictEqual({players:event.playerCount,buyIn:event.buyIn,payouts:clone(event.payouts),
    handLimit:event.handLimit,funding:event.funding},
    {players:3,buyIn:0,payouts:[60,30,15],handLimit:10,funding:'house'});
  const snap=api.snapshot(event);
  assert.strictEqual(snap.handLimit,10);
  assert.strictEqual(snap.funding,'house');
  assert.ok(api.isValidSnapshot(snap));
  // house funding is only ever free to enter, and a hand limit is a whole number of hands
  assert.ok(!api.isValidSnapshot(Object.assign({},snap,{buyIn:100})));
  assert.ok(!api.isValidSnapshot(Object.assign({},snap,{funding:'sponsor'})));
  [0,-1,2.5,'10'].forEach(v=>assert.ok(!api.isValidSnapshot(Object.assign({},snap,{handLimit:v})), String(v)));
  // the entry-funded rule still holds for every directory event
  api.events.forEach(e=>assert.ok(!api.isInvitation(e), e.id));
});

check('Invitations are DEV only: hidden and unenterable without the flag', ()=>{
  const { api }=makeContext(openCareer());
  api.setDev(false);
  assert.strictEqual(api.state('back-room-invite'),'hidden');
  assert.strictEqual(api.enter('back-room-invite'),false);
  const card=api.give('back-room-invite','common');
  assert.strictEqual(api.play(card.id),false);
  assert.strictEqual(api.getCareer().active,null);
  api.setDev(true);
  assert.strictEqual(api.state('back-room-invite'),'available');
});

check('Exact ties share the places they cover, rounded down; entry-funded events ignore ties', ()=>{
  const { api }=makeContext(openCareer());
  const inv=api.eventById('back-room-invite'), old=api.eventById('back-room-five');
  assert.strictEqual(api.prizeForFinish(inv,1,1),60);
  assert.strictEqual(api.prizeForFinish(inv,2,2),22);   // (30+15)/2 = 22.5 -> 22
  assert.strictEqual(api.prizeForFinish(inv,1,2),45);   // (60+30)/2
  assert.strictEqual(api.prizeForFinish(inv,1,3),35);   // (60+30+15)/3
  assert.strictEqual(api.prizeForFinish(inv,3,1),15);
  assert.strictEqual(api.prizeForFinish(old,1,2),350);  // unchanged rule
});

check('Entering an invitation takes no money and leaves the old Career record alone', ()=>{
  const { api, calls }=makeContext(openCareer());
  const before=clone(api.getCareer());
  assert.strictEqual(api.play(api.give('back-room-invite','common').id),true);
  const c=api.getCareer();
  assert.strictEqual(c.bankroll,before.bankroll);
  assert.strictEqual(c.eventsPlayed,before.eventsPlayed);
  assert.strictEqual(c.active.snapshot.handLimit,10);
  assert.deepStrictEqual(clone(c.active.snapshot.payouts),[60,30,15]);
  api.start();
  assert.strictEqual(calls.launches.pop().opponents,2);
});

check('An invitation settles once: tied 2nd pays $22, no unlock, no counters', ()=>{
  const { api, storage }=makeContext(openCareer({'back-room-freezeout':true}));
  const unlocks=clone(api.getCareer().unlocks);
  api.play(api.give('back-room-invite','common').id);
  assert.strictEqual(api.settle({place:2,tie:2}),true);
  let c=api.getCareer();
  assert.strictEqual(c.bankroll,522);
  assert.strictEqual(c.active,null);
  assert.deepStrictEqual(clone(c.unlocks),unlocks);
  assert.deepStrictEqual({outcome:c.lastResult.outcome,place:c.lastResult.place,prize:c.lastResult.prize,tie:c.lastResult.tie},
    {outcome:'cash',place:2,prize:22,tie:2});
  // the credit and active:null are one durable write
  assert.strictEqual(storage.get('felt.career').bankroll,522);
  assert.strictEqual(storage.get('felt.career').active,null);
  // a second settlement (a repeated call, or after a reload) credits nothing
  assert.strictEqual(api.settle({place:1}),false);
  assert.strictEqual(api.getCareer().bankroll,522);
  const reloaded=makeContext(storage.get('felt.career')).api;
  assert.strictEqual(reloaded.settle({place:1}),false);
  assert.strictEqual(reloaded.getCareer().bankroll,522);
});

check('The tray keeps only cards you own, each once, at most twelve, and a played card leaves it', ()=>{
  const { api, storage }=makeContext(openCareer());
  const cards=Array.from({length:14},()=>api.give('back-room-invite','common'));
  // unknown ids, repeats and bad positions are dropped or clamped
  const t=api.setTray([{id:cards[0].id,x:.25},{id:'nope',x:.5},{id:cards[0].id,x:.9},{id:cards[1].id,x:7},{id:cards[2].id}]);
  assert.deepStrictEqual(clone(t),[{id:cards[0].id,x:.25},{id:cards[1].id,x:1},{id:cards[2].id,x:.5}]);
  assert.deepStrictEqual(clone(storage.get('felt.career').tray),clone(t));
  // never more than the limit
  assert.strictEqual(api.setTray(cards.map((c,i)=>({id:c.id,x:i/13}))).length,api.trayLimit);
  assert.strictEqual(api.trayLimit,12);
  // played: off the tray in the same write as the event starting
  api.setTray([{id:cards[0].id,x:.1},{id:cards[1].id,x:.2}]);
  assert.strictEqual(api.play(cards[0].id),true);
  assert.deepStrictEqual(clone(storage.get('felt.career').tray),[{id:cards[1].id,x:.2}]);
  assert.ok(storage.get('felt.career').active);
  // a save with no tray keeps nothing on it; garbage is nothing
  assert.deepStrictEqual(clone(api.normalizeTray(undefined,[])),[]);
  assert.deepStrictEqual(clone(api.normalizeTray('x',[])),[]);
});

check('A hand-limited invitation pays its place plus $1 per chipBonus chips; an old snapshot pays no bonus', ()=>{
  let { api }=makeContext(openCareer());
  assert.strictEqual(api.eventById('back-room-invite').chipBonus,100);
  api.play(api.give('back-room-invite','common').id);
  assert.strictEqual(api.getCareer().active.snapshot.chipBonus,100);
  assert.strictEqual(api.settle({place:2,tie:1,chips:1250}),true);
  let r=api.getCareer().lastResult;
  assert.deepStrictEqual({prize:r.prize,bonus:r.bonus,chips:r.chips,outcome:r.outcome},{prize:42,bonus:12,chips:1250,outcome:'cash'});
  assert.strictEqual(api.getCareer().bankroll,542);
  // an event started before the bonus existed keeps the terms it started on
  ({ api }=makeContext(openCareer()));
  api.play(api.give('back-room-invite','common').id);
  delete api.getCareer().active.snapshot.chipBonus;
  api.settle({place:1,tie:1,chips:2400});
  r=api.getCareer().lastResult;
  assert.strictEqual(r.prize,60); assert.strictEqual(r.bonus,undefined);
  // more chips than the table holds is never money
  ({ api }=makeContext(openCareer()));
  api.play(api.give('back-room-invite','common').id);
  api.settle({place:1,tie:1,chips:999999});
  assert.strictEqual(api.getCareer().lastResult.prize,60);
  // a malformed bonus never validates
  const snap=api.snapshot(api.eventById('back-room-invite'));
  [0,-5,2.5,'100'].forEach(v=>assert.ok(!api.isValidSnapshot(Object.assign({},snap,{chipBonus:v})), String(v)));
});

check('Face to Face and Last Stack Wins are winner-takes-all knock-outs with rising blinds', ()=>{
  const { api }=makeContext(openCareer());
  ['face-to-face','last-stack-wins'].forEach(id=>{
    const e=api.eventById(id);
    assert.strictEqual(e.handLimit,undefined,id);
    assert.strictEqual(e.chipBonus,undefined,id);
    assert.strictEqual(e.payouts.length,1,id);
    assert.ok(e.handsPerBlindLevel<=4,id);
    assert.ok(api.isValidSnapshot(api.snapshot(e)),id);
  });
  assert.deepStrictEqual(clone(api.eventById('face-to-face').payouts),[60]);
});

check('An invitation win pays first place and still unlocks nothing', ()=>{
  const { api }=makeContext(openCareer({'back-room-freezeout':true}));
  const before=clone(api.getCareer());
  api.play(api.give('back-room-invite','common').id);
  api.settle({place:1});
  const c=api.getCareer();
  assert.strictEqual(c.bankroll,before.bankroll+60);
  assert.strictEqual(c.lastResult.outcome,'win');
  assert.strictEqual(c.eventsWon,before.eventsWon);
  assert.deepStrictEqual(clone(c.unlocks),before.unlocks);
  assert.strictEqual(c.lastResult.tie,undefined);
});

check('A shared first is a cash; impossible ties are treated as no tie', ()=>{
  let { api }=makeContext(openCareer());
  api.play(api.give('back-room-invite','common').id); api.settle({place:1,tie:2});
  assert.deepStrictEqual([api.getCareer().lastResult.outcome,api.getCareer().lastResult.prize],['cash',45]);
  ({ api }=makeContext(openCareer()));
  api.play(api.give('back-room-invite','common').id); api.settle({place:3,tie:2});      // beyond the field
  assert.strictEqual(api.getCareer().lastResult.prize,15);
  ({ api }=makeContext(openCareer()));
  api.play(api.give('back-room-invite','common').id); api.settle({place:2,tie:'2'});    // not a number
  assert.strictEqual(api.getCareer().lastResult.prize,30);
  ({ api }=makeContext(openCareer()));
  api.enter('back-room-freezeout'); api.settle({place:1,tie:2});   // old event: tie ignored
  assert.deepStrictEqual([api.getCareer().lastResult.outcome,api.getCareer().lastResult.prize],['win',300]);
});

check('A reload keeps an invitation in progress on its own terms', ()=>{
  const first=makeContext(openCareer());
  first.api.play(first.api.give('back-room-invite','common').id);
  const saved=first.storage.get('felt.career');
  const { api }=makeContext(saved);
  const c=api.getCareer();
  assert.deepStrictEqual(clone(c.active.snapshot),clone(saved.active.snapshot));
  assert.strictEqual(c.active.snapshot.handLimit,10);
  assert.strictEqual(api.state('back-room-invite'),'active');
});

check('The sample invitation catalogue: valid, house-funded, rarities and prizes in order', ()=>{
  const { api }=makeContext(openCareer());
  const ids=clone(api.invitations.map(e=>e.id));
  assert.deepStrictEqual(ids,['back-room-invite','full-house','closing-time','face-to-face','deep-pockets',
    'sponsored-night','last-stack-wins','private-game','final-table','golden-ticket']);
  api.invitations.forEach(e=>{
    assert.ok(api.isValidSnapshot(api.snapshot(e)), e.id);
    assert.ok(api.isInvitation(e) && e.buyIn===0, e.id+' house-funded');
    assert.ok(['common','uncommon','rare','legendary'].includes(e.rarity), e.id+' rarity');
    assert.ok(e.payouts.length<=e.playerCount, e.id+' paid places fit the field');
    e.payouts.forEach((p,i)=>i && assert.ok(p<=e.payouts[i-1], e.id+' prizes fall by place'));
    assert.ok(!api.events.includes(e), e.id+' not in the venue directory');
    // a card can be given and played for every one of them
    const { api:a2 }=makeContext(openCareer());
    const card=a2.give(e.id);
    assert.strictEqual(card.rarity,e.rarity);
    assert.strictEqual(card.roster.length,e.playerCount-1, e.id+' opponents drawn');
    assert.ok(a2.play(card.id), e.id+' plays');
  });
  assert.strictEqual(api.eventById('final-table').handLimit,undefined,'Final Table plays to the end');
});

/* ---------------- Stage 2: invitations in the save ---------------- */
check('A save from before Stage 2 loads unchanged, owns no cards, and is not rewritten', ()=>{
  // a current (v6) save as written before cards existed
  const old=makeContext(openCareer()).storage.get('felt.career');
  assert.strictEqual(old.invitations,undefined);
  const { api, calls, storage }=makeContext(old);
  assert.deepStrictEqual(clone(api.cards()),[]);
  assert.strictEqual(calls.sets,0,'loading wrote nothing');
  assert.strictEqual(storage.get('felt.career').invitations,undefined);
});

check('A card given is saved with its event, rarity and opponents, and survives a reload', ()=>{
  const { api, storage }=makeContext(openCareer());
  const card=api.give('back-room-invite','rare');
  assert.ok(card && /^inv-/.test(card.id));
  assert.deepStrictEqual([card.eventId,card.rarity],['back-room-invite','rare']);
  assert.strictEqual(card.roster.length,2,'two opponents drawn');
  const saved=storage.get('felt.career');
  assert.deepStrictEqual(clone(saved.invitations),[clone(card)]);
  const again=makeContext(saved);
  assert.deepStrictEqual(clone(again.api.cards()),[clone(card)]);
  assert.strictEqual(again.calls.sets,0);
  // only invitation events and real rarities can be given
  assert.strictEqual(api.give('back-room-five','common'),null);
  assert.strictEqual(api.give('back-room-invite','mythic'),null);
});

check('Playing a card uses it up and starts its event in one save write, seating its opponents', ()=>{
  const { api, calls, storage }=makeContext(openCareer());
  const a=api.give('back-room-invite','common'), b=api.give('back-room-invite','common');
  const writes=calls.sets;
  assert.strictEqual(api.play(a.id),true);
  assert.strictEqual(calls.sets,writes+1,'one write');
  const saved=storage.get('felt.career');
  assert.deepStrictEqual(saved.invitations.map(c=>c.id),[b.id]);
  assert.strictEqual(saved.active.eventId,'back-room-invite');
  assert.strictEqual(saved.active.invitationId,a.id);
  assert.deepStrictEqual(clone(saved.active.roster),clone(a.roster));
  api.start();
  assert.deepStrictEqual(clone(calls.launches.pop().roster),clone(a.roster),'the card\'s opponents are seated');
});

check('A refused play changes nothing: event or cash table open, unknown card', ()=>{
  const { api, storage }=makeContext(openCareer());
  const a=api.give('back-room-invite','common'), b=api.give('back-room-invite','common');
  assert.strictEqual(api.play('inv-nope'),false);
  // a card for a normal event, pushed in by other means, is never played
  api.getCareer().invitations.push({ id:'inv-odd', eventId:'back-room-five', rarity:'common', roster:null, addedAt:0 });
  assert.strictEqual(api.play('inv-odd'),false);
  assert.strictEqual(api.getCareer().active,null);
  api.getCareer().invitations.pop();
  api.play(a.id);
  const before=clone(storage.get('felt.career'));
  assert.strictEqual(api.play(b.id),false,'an event is already in progress');
  assert.deepStrictEqual(clone(storage.get('felt.career')),before);
  api.settle({place:1});
  assert.ok(api.openCash(),'cash table opens');
  const cashBefore=clone(storage.get('felt.career'));
  assert.strictEqual(api.play(b.id),false,'the cash table is open');
  assert.deepStrictEqual(clone(storage.get('felt.career')),cashBefore);
});

check('A card cannot be played twice, even across a reload', ()=>{
  const first=makeContext(openCareer());
  const card=first.api.give('back-room-invite','common');
  first.api.play(card.id);
  const { api }=makeContext(first.storage.get('felt.career'));
  assert.deepStrictEqual(clone(api.cards()),[]);
  assert.strictEqual(api.state('back-room-invite'),'active');
  assert.strictEqual(api.play(card.id),false);
  assert.strictEqual(api.getCareer().active.invitationId,card.id,'the event keeps the card it came from');
  api.settle({place:3});
  assert.strictEqual(api.play(card.id),false,'still gone after the event');
});

check('Invitation events cannot be entered without a card', ()=>{
  const { api }=makeContext(openCareer());
  assert.strictEqual(api.state('back-room-invite'),'available');
  assert.strictEqual(api.enter('back-room-invite'),false);
  assert.strictEqual(api.getCareer().active,null);
});

check('Damaged cards are dropped on load; the rest of the save is untouched', ()=>{
  const first=makeContext(openCareer());
  const good=first.api.give('back-room-invite','uncommon');
  const saved=first.storage.get('felt.career');
  saved.invitations=[good, Object.assign({},good), {id:'x',eventId:'back-room-five',rarity:'common'},
    {id:'y',eventId:'back-room-invite',rarity:'shiny'}, {eventId:'back-room-invite',rarity:'common'}, null, 'card'];
  const { api, storage }=makeContext(saved);
  assert.deepStrictEqual(clone(api.cards()).map(c=>c.id),[good.id]);
  const after=storage.get('felt.career');
  assert.deepStrictEqual(after.invitations.map(c=>c.id),[good.id],'cleaned once, on load');
  assert.strictEqual(after.bankroll,saved.bankroll);
  assert.deepStrictEqual(after.unlocks,saved.unlocks);
  // a card whose opponents no longer fit keeps the card and draws afresh at play
  const odd=makeContext(Object.assign(clone(saved),{invitations:[Object.assign({},good,{roster:[{personalityKey:'nobody'}]})]}));
  assert.strictEqual(odd.api.cards()[0].roster,null);
  assert.strictEqual(odd.api.play(good.id),true);
});

check('The card list survives a repair of the rest of the save, and is capped', ()=>{
  const first=makeContext(openCareer());
  const card=first.api.give('back-room-invite','common');
  const broken=Object.assign(clone(first.storage.get('felt.career')),{eventsPlayed:-4});
  const { api }=makeContext(broken);
  assert.deepStrictEqual(clone(api.cards()).map(c=>c.id),[card.id]);
  assert.strictEqual(api.getCareer().eventsPlayed,0);
  const many=Array.from({length:api.cardLimit+5},(_,i)=>Object.assign({},card,{id:'inv-'+i}));
  assert.strictEqual(api.normalizeCards(many).length,api.cardLimit);
});

/* ---------------- Stage 3: packets ---------------- */
check('Buying a packet takes the price and stores its cards in one write; short money is refused', ()=>{
  const { api, calls, storage }=makeContext(openCareer());
  const before=calls.sets;
  const packet=api.buy('house');
  assert.ok(packet && packet.cards.length===4);
  assert.strictEqual(calls.sets,before+1,'one write');
  const saved=storage.get('felt.career');
  assert.strictEqual(saved.bankroll,500-150);
  assert.deepStrictEqual(clone(saved.packets),[clone(packet)]);
  api.setBank(149);
  const snap=clone(api.getCareer());
  assert.strictEqual(api.buy('house'),null);
  assert.deepStrictEqual(clone(api.getCareer()),snap,'nothing changed');
  assert.strictEqual(api.buy('starter'),null,'free packets are not for sale');
  assert.strictEqual(api.buy('nope'),null);
});

check('A packet\'s cards are fixed at purchase; opening moves them to your cards once', ()=>{
  const first=makeContext(openCareer());
  const packet=first.api.buy('house');
  const reloaded=makeContext(first.storage.get('felt.career'));
  assert.deepStrictEqual(clone(reloaded.api.packets()),[clone(packet)],'same cards after a reload');
  const writes=reloaded.calls.sets;
  const cards=reloaded.api.open(packet.id);
  assert.strictEqual(reloaded.calls.sets,writes+1,'one write');
  assert.deepStrictEqual(clone(cards),clone(packet.cards));
  const saved=reloaded.storage.get('felt.career');
  assert.deepStrictEqual(saved.packets,[]);
  assert.deepStrictEqual(saved.invitations.map(c=>c.id),clone(packet.cards.map(c=>c.id)));
  assert.strictEqual(reloaded.api.open(packet.id),null,'not twice');
  assert.strictEqual(makeContext(saved).api.open(packet.id),null,'not twice after a reload');
});

check('A House Packet holds three Commons and one Uncommon or better, all real events', ()=>{
  const { api }=makeContext(openCareer());
  const byRarity={};
  for (let n=0;n<400;n++){
    const p=api.roll('house');
    assert.deepStrictEqual(clone(p.cards.slice(0,3).map(c=>c.rarity)),['common','common','common']);
    const last=p.cards[3];
    assert.ok(['uncommon','rare','legendary'].includes(last.rarity));
    byRarity[last.rarity]=(byRarity[last.rarity]||0)+1;
    p.cards.forEach(c=>{ const e=api.eventById(c.eventId); assert.ok(api.isInvitation(e) && e.rarity===c.rarity, c.eventId); });
    assert.strictEqual(new Set(p.cards.map(c=>c.id)).size,4,'card ids differ');
  }
  assert.ok(byRarity.uncommon>byRarity.rare,'uncommon is the usual pull');
  // a forced roll reaches every rarity
  assert.strictEqual(api.roll('house',()=>0.999).cards[3].rarity,'legendary');
  assert.strictEqual(api.roll('house',()=>0).cards[3].rarity,'uncommon');
});

check('The starter packet is given once per Career, never again', ()=>{
  const first=makeContext(openCareer());
  const got=first.api.arrivals();
  assert.strictEqual(got.length,1);
  assert.strictEqual(got[0].kind,'starter');
  assert.deepStrictEqual(clone(got[0].cards.slice(0,3).map(c=>c.eventId)),['back-room-invite','face-to-face','closing-time']);
  assert.strictEqual(got[0].cards[3].rarity,'uncommon');
  assert.deepStrictEqual(clone(first.api.arrivals()),[],'second visit');
  const again=makeContext(first.storage.get('felt.career'));
  assert.deepStrictEqual(clone(again.api.arrivals()),[],'after a reload');
  first.api.open(got[0].id);
  assert.deepStrictEqual(clone(first.api.arrivals()),[],'after opening it');
});

check('The pity packet: only when stuck, never twice for one shortfall, again for a new one', ()=>{
  const { api, storage }=makeContext(openCareer());
  api.arrivals();                                          // the starter
  api.open(api.packets()[0].id);
  api.setBank(100);
  assert.strictEqual(api.pityDue(),false,'still holding cards');
  // play every card away
  while (api.cards().length){ api.play(api.cards()[0].id); api.settle({place:3}); }
  api.setBank(100);
  assert.strictEqual(api.pityDue(),true);
  const got=api.arrivals();
  assert.strictEqual(got.length,1); assert.strictEqual(got[0].kind,'pity');
  assert.deepStrictEqual(clone(got[0].cards.map(c=>c.rarity)),['common','common','common']);
  assert.deepStrictEqual(clone(api.arrivals()),[],'repeat visit');
  const reloaded=makeContext(storage.get('felt.career'));
  assert.deepStrictEqual(clone(reloaded.api.arrivals()),[],'after a reload');
  // a new shortfall later earns a new one
  reloaded.api.open(reloaded.api.packets()[0].id);
  while (reloaded.api.cards().length){ reloaded.api.play(reloaded.api.cards()[0].id); reloaded.api.settle({place:3}); }
  reloaded.api.setBank(0);
  assert.strictEqual(reloaded.api.arrivals().length,1);
  // not stuck when the money covers a packet, or something is in play
  const rich=makeContext(openCareer()); rich.api.setBank(150);
  assert.strictEqual(rich.api.pityDue(),false);
  const busy=makeContext(openCareer()); busy.api.setBank(0);
  busy.api.setBank(500); busy.api.openCash(); busy.api.setBank(0);
  assert.strictEqual(busy.api.pityDue(),false,'cash table open');
});

check('Packets: a save without them loads unchanged; damaged ones are dropped on load', ()=>{
  const old=makeContext(openCareer()).storage.get('felt.career');
  const plain=makeContext(old);
  assert.strictEqual(plain.calls.sets,0);
  assert.deepStrictEqual(clone(plain.api.packets()),[]);
  const first=makeContext(openCareer());
  const good=first.api.buy('house');
  const saved=first.storage.get('felt.career');
  saved.packets=[good, Object.assign({},good), {id:'p2',kind:'mystery',cards:good.cards},
    {id:'p3',kind:'house',cards:[]}, {id:'p4',kind:'house',cards:[{id:'x',eventId:'back-room-five',rarity:'common'}]},
    {id:'p5',kind:'house',cards:[good.cards[0],{id:'gone',eventId:'retired-event',rarity:'common'}]}, 7];
  const { api, storage }=makeContext(saved);
  assert.deepStrictEqual(clone(api.packets()).map(p=>p.id),[good.id,'p5']);
  assert.strictEqual(api.packets()[1].cards.length,1,'a paid packet keeps its good cards');
  assert.strictEqual(storage.get('felt.career').bankroll,saved.bankroll);
});

check('Packets and the starter are closed outside DEV and the preview', ()=>{
  const { api }=makeContext(openCareer());
  api.setDev(false);
  assert.strictEqual(api.buy('house'),null);
  assert.deepStrictEqual(clone(api.arrivals()),[]);
  assert.strictEqual(api.getCareer().starterGiven,undefined);
});

check('Invitation cards: loaded only by the new Career, and only the live event can be played', ()=>{
  const indexHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
  const link=fs.readFileSync(path.join(root,'js/career-link.js'),'utf8');
  ['invitation-cards','invitation-art'].forEach(n=>{ assert.ok(!indexHtml.includes(n),'index.html links '+n); assert.ok(sw.includes(n) && link.includes("'js/"+n+".js'"),'career-link loads and sw.js precaches '+n); });
  const host=fs.readFileSync(path.join(root,'js/invitation-cards-lab-host.js'),'utf8');
  assert.ok(host.includes('Storage.prototype') && host.includes('pwa-service-worker'),'the lab copy runs on in-memory storage');
  const { context }=makeContext(openCareer());
  context.window=context;
  vm.runInContext(['js/pack-ritual-cards.js','js/invitation-art.js','js/invitation-cards.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n'),context);
  const IC=context.InvitationCards;
  assert.strictEqual(IC.CATALOGUE.length,13);
  const count=r=>IC.CATALOGUE.filter(e=>e.rarity===r).length;
  assert.deepStrictEqual([count('common'),count('uncommon'),count('rare'),count('legendary')],[5,3,4,1]);
  IC.CATALOGUE.forEach(e=>{
    const d=IC.describe(e);
    // PLAY only for a card backed by a real definition the game can launch
    assert.strictEqual(d.playable, e.status==='live', e.id);
    if (e.live) assert.ok(context.careerEventById(e.live), e.id+' has a live definition');
    else assert.ok(!e.live && e.status==='special', e.id+' waits for its own stage');
  });
  ['bounty-night','threes-company','pair-pressure'].forEach(id=>
    assert.strictEqual(IC.CATALOGUE.find(e=>e.id===id).status,'special',id));
  const back=IC.CATALOGUE.find(e=>e.id==='back-room');
  assert.strictEqual(IC.describe(back).prizes,'$60 / $30 / $15');
  // the hub card's face: title, one line, top prize; rules stay off it
  const face=IC.cardHTML(back);
  ['ADMIT ONE','3 PLAYERS · 10 HANDS','TOP PRIZE','$60','<svg'].forEach(t=>assert.ok(face.includes(t),t));
  // every live event has its own picture, and its card says what the definition says
  IC.CATALOGUE.filter(e=>e.live).forEach(e=>{
    const ev=context.careerEventById(e.live), html=IC.cardHTML(e);
    assert.ok(html.includes('$'+ev.payouts[0].toLocaleString('en-US')), e.id+' prize');
    assert.ok(html.includes(ev.playerCount+' PLAYERS'), e.id+' players');
    assert.strictEqual(IC.byEvent(e.live),e);
  });
  // rare is lacquered, legendary foiled
  assert.ok(IC.cardHTML(IC.CATALOGUE.find(e=>e.id==='final-table')).includes('data-finish="lacquer"'));
  assert.ok(IC.cardHTML(IC.CATALOGUE.find(e=>e.id==='golden-ticket')).includes('data-finish="foil"'));
  assert.ok(!face.includes(back.rules),'no rules on the face');
  assert.ok(IC.cardHTML(IC.CATALOGUE.find(e=>e.id==='golden-ticket')).includes('data-inv-rarity="legendary"'));
  assert.ok(IC.cardHTML(IC.CATALOGUE.find(e=>e.id==='bounty-night')).includes('>TBC<'),'special rules: prize not set');
});

check('Series 01: every edition seats a valid table and all 16 wrappers deal their advertised pool',()=>{
  const {api}=makeContext(openCareer());
  const defs=Object.values(api.series.packets);
  assert.strictEqual(defs.length,16);
  assert.strictEqual(new Set(api.series.events.map(e=>e.id)).size,100);
  api.series.events.forEach(e=>assert.ok(api.isValidSnapshot(api.snapshot(e)),e.id));
  api.setBank(100000);
  for (const d of defs){
    const balance=api.getCareer().bankroll;
    const pk=api.buy(d.id);
    assert.strictEqual(api.getCareer().bankroll,balance-d.price);
    assert.strictEqual(pk.cards.length,d.slots.length);
    pk.cards.forEach((c,j)=>{
      const ev=api.eventById(c.eventId);
      assert.strictEqual(c.rarity,ev.rarity);
      assert.ok(!d.pool || d.pool.includes(ev.index));
      assert.ok(d.slots[j][c.rarity] || d.id==='collector');
    });
    assert.ok(api.open(pk.id));
    assert.ok(!api.open(pk.id));
  }
});
check('Series 01: duplicates give free plays, ownership persists, replays require exact consent and funds',()=>{
  const {api,storage}=makeContext(openCareer());
  api.setBank(30000);
  const pack=api.buy('legendary');
  const c=api.open(pack.id)[0], ev=api.eventById(c.eventId);
  api.give(ev.id,ev.rarity);
  const copies=api.cards().filter(x=>x.eventId===ev.id);
  const replay='replay:'+ev.id;
  const bank=api.getCareer().bankroll;
  for(const copy of copies){
    assert.ok(!api.play(replay,ev.replay));
    assert.ok(api.play(copy.id));
    api.settle({place:2});
  }
  const saved=makeContext(storage.get('felt.career')).api;
  assert.strictEqual(saved.getCareer().bankroll,bank);
  assert.ok(!saved.play(replay));
  saved.setBank(ev.replay-1);
  assert.ok(!saved.play(replay,ev.replay));
  saved.setBank(ev.replay);
  assert.ok(saved.play(replay,ev.replay));
  assert.strictEqual(saved.getCareer().bankroll,0);
  saved.settle({place:1});
  assert.strictEqual(saved.getCareer().bankroll,ev.prize);
  assert.strictEqual(saved.getCareer().series01[ev.id].played,copies.length+1);
  assert.strictEqual(saved.getCareer().series01[ev.id].won,1);
});

process.stdout.write('\n' + passed + ' focused Career event checks passed.\n');
