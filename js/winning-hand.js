'use strict';
// Winning Hand: a visual layer only. The engine owns the actual cards,
// chip bodies, player decisions and settlement throughout.
const WinningHand = (() => {
 const id = key => document.getElementById(key);
 let active = null;
 function reset(){
   active?.dispose();
   document.body.classList.remove('wh-gathered');
 }
 async function present(pot, rival, big, kicker){
   if (motionOff() || !pot.cards || pot.cards.length!==5 || !rival || !seatEls[rival.id] ||
       typeof DealerDeck==='undefined' || !id('dealer-deck') || !id('board') || innerWidth<300) return false;
   const layer=document.createElement('div');
   layer.className='wh-stage';
   document.body.append(layer);
   try {
     active=create(layer,pot,rival,big,kicker);
     return await active.play();
   } catch(error) {
     console.warn('Using the standard showdown rail',error);
     reset();layer.remove();return false;
   }
 }
 async function collect(){
   const scene=active;
   if(!scene)return;
   try {await scene.gather()}
   catch(error){console.warn('Dealer will collect at the next deal',error)}
   finally {scene.dispose()}
 }
 function create(layer,pot,r,big,kicker){
 const owner=game, hand=game.handNumber;
 const current=()=>game===owner&&game.handNumber===hand&&layer.isConnected;
 const winner=game.players.find(p=>p.id===pot.winnerIds[0]);
 const lost=!winner.isHuman;
 const quick=(!big&&pot.cat<=2)||lost;
 const o={foil:pot.cat>=8?2:1,pick:quick?76:big?148:106,pause:quick?24:55,
   travel:quick?236:big?328:292,stagger:quick?82:big?154:122,hit:quick?1:2};
 const face=(p,mood)=>swapFace(seatEls[p.id],p,mood,true);
 const beat=(el,frames,ms)=>el?.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.72,.25,1)'});
function note(hz,end,len,level,delay=0,wave='sine'){
 const a=Sound.showdownContext();if(!a||!settings.sound||a.state==='closed')return;
 const o=a.createOscillator(),v=a.createGain(),t=a.currentTime+delay;
 o.type=wave;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(level,t+.003);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(v);v.connect(a.destination);o.start(t);o.stop(t+len+.01);
}
function latch(power=1){
 note(950,260,.036,.055*power,0,'triangle');note(176,61,.134,.115*power,.009);note(510,290,.045,.038*power,.056,'triangle');
}
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
 const center=el=>{const b=el.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height}};
 const ordered=arrangeHandForDisplay(pot.cat,pot.cards);
 const source=ordered.map(c=>showdownRailSource(c,winner));

 const rack=seatEls[winner.id].cardsContainer;
 source.push(...[...id('board').children,...rack.children].filter(n=>!source.includes(n)));
 if(source.some(n=>!n||!n.offsetWidth)||new Set(source).size!==source.length)throw Error('Missing card');
 const W=Math.min(innerWidth,520),board=center(id('board'));
 layer.style.width=W+'px';
 const offset=(innerWidth-W)/2;
 const items=source.map((original,i)=>{
   const pos=center(original),el=original.cloneNode(true);
   pos.x-=offset;
   const copies=[el,...el.querySelectorAll('*')];
   [original,...original.querySelectorAll('*')].forEach((n,j)=>{
     const cs=getComputedStyle(n);
     for(const k of ['width','height','font-size','font-family','line-height','border-radius','padding','color','left','top','right','bottom','margin','box-shadow','background-color','letter-spacing','font-weight','border'])
       copies[j].style.setProperty(k,cs.getPropertyValue(k));
   });
   Object.assign(el.style,{position:'absolute',left:0,top:0,right:'auto',bottom:'auto',margin:0,
     transformOrigin:'center',width:pos.w+'px',height:pos.h+'px',animation:'none',transition:'none',
     rotate:'none',translate:'none',scale:'none',willChange:'transform',opacity:1,visibility:'visible'});
   layer.append(el);
   return {el,i,pos};
 });
 const modeName=lost?r.name.toUpperCase()+' WINS':'YOU WIN';
 const category=HAND_NAMES[pot.cat].toUpperCase();
 const pile=id('dealer-deck');
 const deck=center(pile.querySelector('.card:not(.ds-gone):not(.ds-under)')||pile);
 deck.x-=offset;
 if(!deck.w)throw Error('No deck');
 const holder=id('hud-mid').querySelector('.seat.you');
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

 plate.className='wh-plate';
 const who=document.createElement('span'), title=document.createElement('span');
 who.textContent=modeName;who.style.color=lost?'#ffa599':'#93e6ff';
 title.textContent=category+(kicker?' · KICKER':'');
 caption.append(who,title);
 caption.style.fontSize=Math.min(12,(rowWidth-26)/(who.textContent.length+title.textContent.length))+'px';
 plate.style.background='var(--felt-2)';
 plate.style.boxShadow='0 0 0 2px var(--bg-deep),0 3px #0009,inset 0 3px 6px #0009';
 caption.style.background='var(--bg-deep)';
 const well=CoinWorld.zones.pot;
 for(const a of items){
   const {el,i}=a;
   if(i>=5){
    a.back=document.createElement('div');a.back.className='card back small';
    a.back.style.cssText='position:absolute;left:0;top:0;width:'+deck.w+'px;height:'+deck.h+'px;transform-origin:center;visibility:hidden';
    layer.append(a.back);
    continue
   }
   a.strong=i<[1,2,4,3,5,5,5,4,5,5][pot.cat];

   a.shadow=el.style.boxShadow;
 }
 // The assembled hand, pot and seat share the same clock. No chip ownership
 // changes here. Offset the existing sprites and leave their physics intact.
 const force=(.26+.36*Number(big)+.38*pot.cat/9)*(lost?.6:1);
 const wind=()=>o.hit===1?108+50*force:178+96*force;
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
   if(settings.sound){paper(.095);note(248,510,.067,.028,0,'triangle')}
   if(motionOff())return;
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
   if(!settings.sound)return;
   const k=(.62+force*.38)*(lost?.85:1);
   // Stock plastic attack, short paper slap and two inharmonic resonances.
   Sound.buttonPress('thunk');
   paper(.32*k);
   note(210,70,.164,.155*k,0,'triangle');
   note(455,242,.055,.071*k,.006);
   note(980,680,.037,.046*k,.013,'triangle');
   note(145,65,.14,.084*k,.032);
   CoinWorld.sfx('stack',.75*k);
 }
 function recoil(t){
   if(clean||t<0)return;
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
    if(u===1&&!p.sounded){p.sounded=true;if(settings.sound)CoinWorld.sfx('bounce',.35+p.height*.029)}
   }
   if(t>445){clearHit();prepped=echo=true}
 }
 const landing=()=>o.pick*5+o.travel+o.stagger*4+o.pause+100;
 const ease=u=>1-(1-clamp(u))**3;
 const soft=u=>u*u*(3-2*u);
 function paper(gain){
  const ac=Sound.showdownContext();if(!ac||!settings.sound||ac.state==='closed')return;
  const b=ac.createBuffer(1,Math.floor(ac.sampleRate*.068),ac.sampleRate),samples=b.getChannelData(0);
  for(let j=0;j<samples.length;j++)samples[j]=(Math.random()*2-1)*(1-j/samples.length)**3*gain;
  const src=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=2350;filter.Q.value=.69;src.buffer=b;src.connect(filter);filter.connect(ac.destination);src.start()
 }

 function strike(strong){
   paper(.093);note(strong?418:331,195,.041,.047,0,'triangle')
 }
 let engaged=false,acted=false;
 function discard(a,t){
   const {pos,el}=a,n=a.i-5;
   const u=clamp((t-o.pick*2-n*72)/340),p=soft(u);

   const x=deck.x+(deck.x<W/2?1:-1)*(57+n*5);
   const y=deck.y-n*6;
   const flip=clamp((u-.04)/.53);
   const side=flip>.5;
   el.style.visibility=side?'hidden':'visible';a.back.style.visibility=side?'visible':'hidden';
   const node=side?a.back:el, width=side?deck.w:pos.w,height=side?deck.h:pos.h;
   const cx=mix(pos.x,x,p)-Math.sin(Math.PI*p)*32,cy=mix(pos.y,y,p)-Math.sin(Math.PI*p)*17;
   node.style.transform='translate3d('+(cx-width/2)+'px,'+(cy-height/2)+'px,0) scale('+mix(pos.w,deck.w,p)/width+') scaleX('+Math.max(.02,Math.abs(Math.cos(flip*Math.PI)))+')';
   node.style.filter='brightness('+(1-p*.05)+')';
   if(u===1&&!a.landed){a.landed=true;paper(.12)}
 }
 // Use the shipped Dealer Flick path, including its per-leg easing.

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
 function draw(t){
  const base=5*o.pick+o.pause,final=contactAt();
  const dt=t-final, f=o.hit===2?1:.5;
  if(t>=landing()&&!prepped)prepare();
  const w=clamp((t-landing())/wind());
  const rise=w<.62?1-(1-w/.62)**3:1-((w-.62)/.38)**3;
  const hop=(o.hit)?Math.sin(Math.PI*clamp((dt-28)/112))*force:0;
  const flash=o.hit&&dt>=0?Math.exp(-dt/63):0;
  if(dt>=0){
    recoil(dt);
    if(dt>=140&&!echo){
      echo=true;
      if(settings.sound&&!lost){
        const hz=895;
        note(hz,hz*1.05,.18,.029);note(hz*2.02,hz*2.06,.116,.012,.018);
        if(force>.7)note(hz*1.5,hz*1.48,.24,.019,.068)
      }
    }
  }
  const reveal=clamp((t-final)/178);
  plate.style.opacity=clamp((t-base+90)/245);
  if(t>=base&&!engaged){engaged=true;latch(.32)}
  plate.style.borderColor=t>=final&&tier>=3?'#cda65f':'#627d9a';
  caption.style.opacity=reveal;
  caption.style.transform='translateY('+((1-reveal)*9-2*Math.sin(reveal*Math.PI))+'px)';
  if(t>=final&&!acted){acted=true;stamp()}
  pixelFoil(dt);
  for(const a of items){
   if(a.i>=5){discard(a,t);continue}
   const {el,i,pos,strong}=a;
   const sel=t-i*o.pick;
   const delay=base+i*o.stagger+(pot.cat===6&&i>2?78:0);
   const age=t-delay;
   const u=clamp(age/o.travel);
   const contact=age-o.travel;
   const picked=sel>=0;
   if(a.glow!==picked){
    a.glow=picked;
    if(!picked){el.style.boxShadow=a.shadow}
   }
   if(picked)el.style.setProperty('box-shadow','0 0 0 '+(1.65/mix(1,cw/pos.w,u))+'px '+(strong?'#ffd16a':'#65cf9a')+',0 4px #07101e','important');
   if(picked&&!a.selected){
    a.selected=true;note(820+95*i,360+70*i,.047,.048,0,'triangle');paper(.065);
    if(i===0)face(r,lost?'smug1':'worried1')
   }
   if(age>=0&&!a.lifted){
    a.lifted=true;paper(.115);
    {note(1250,310,.027,.04,0,'triangle');note(216,82,.044,.044,.015)}
    if(!lost&&i===0){latch(.4);beat(holder,[{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],145)}
   }
   if(contact>=0&&!a.landed){a.landed=true;strike(strong)}

   const p=soft(clamp((u-.05)/.94));
   const lift=Math.sin(Math.PI*u),snap=Math.sin(Math.PI*clamp((sel+1)/128));
   const bounce=Math.sin(Math.PI*clamp(contact/96));
   const press=Math.sin(Math.PI*clamp((age+54)/54));
   const space=i<3?-gap/2:gap/2;
   const pressLift=rise*(o.hit===1?4+5*force:8+12*force);
   const x=W/2+((i-2)*pitch+space)*(1+rise*f*force*.058);
   const y=mid;
   if(age>0&&contact<86&&t<landing()&&!motionOff()){
     el.style.zIndex=String(20+i);
     dealerFlight(a,u,x,y,contact);

     continue
   }
   el.style.zIndex='';
   const height=pressLift+hop*3*f+lift*6+snap*6+bounce*2;
   const cx=mix(pos.x,x,p);
   const cy=mix(pos.y,y,p)-height+press*2+flash*force*3*f;
   const scale=mix(1,cw/pos.w,p)*(1+rise*f*(.045+.075*force)+lift*.035+snap*.035);
   el.style.transform='translate3d('+(cx-pos.w/2)+'px,'+(cy-pos.h/2)+'px,0) scale('+scale+')';
   el.style.filter='drop-shadow(0 '+(height*.6/scale)+'px '+(1+height*.22)+'px #0007) brightness('+(1+flash*(strong?.32:.12)+snap*.15)+')';

  }
 }
 // One 2px sprite plane for the whole row. The ink stays on the real cards.
 const foilPlane=document.createElement('canvas');
 foilPlane.width=Math.ceil(W/2);foilPlane.height=66;
 foilPlane.style.cssText='position:absolute;pointer-events:none;z-index:80;display:none;image-rendering:pixelated;left:0;top:'+Math.round(mid-66)+'px;width:'+W+'px;height:132px';
 layer.append(foilPlane);
 const brush=foilPlane.getContext?.('2d');
 const ranks=[570,640,730,770,830,890,1010,1090,1180,1430];
 const duration=ranks[pot.cat], royal=pot.cat===9;
 const sparkleFrames=[1,3,6,5,4,3,2,1];
 const golds=['#ac532b','#dc832b','#f4ac3e','#ffd565','#ffef9a','#ffffeb'];
 const opal=['#7258a9','#8a86e1','#75cde2','#a7ffe1','#ffe589','#fffef0'];
 const pixelDot=(x,y,col,alpha=1,w=1,h=1)=>{
   brush.fillStyle=col;brush.globalAlpha=alpha;brush.fillRect(x,y,w,h)
 };
 // Eight drawn poses: a diamond core opens into a cross, then sheds its tips.
 function star(x,y,age,power,palette){
   const frame=Math.floor(age/34);
   if(frame<0||frame>7)return;
   const r=Math.max(1,Math.round(sparkleFrames[frame]*power));
   const [shadow,,edge,,lit,white]=palette;
   if(r>=3){
     const outline=palette===opal?'#38738e':'#aa581e';
     pixelDot(x-r,y-1,outline,.88,2*r+1,3);
     pixelDot(x-1,y-r-1,outline,.88,3,2*r+3);
     if(r>=5)pixelDot(x-2,y-2,outline,.95,5,5);
   }
   pixelDot(x-r,y,shadow,.72,2*r+1,1);pixelDot(x,y-r-1,shadow,.72,1,2*r+3);
   for(let j=-r;j<=r;j++){
     const a=Math.abs(j), half=a===0?r-1:a===1&&r>=4?2:a===2&&r>=5?1:0;
     pixelDot(x-half,y+j,a===r?edge:lit,1,half*2+1);
     if(half>0)pixelDot(x-half+1,y+j,white,1,half*2-1);
   }
   pixelDot(x,y-r+1,white,1,1,r*2-1);
   if(frame>1&&frame<6&&power>.75){
     const d=frame+1;
     pixelDot(x+d,y-d,white);pixelDot(x-d,y+d,lit);
     if(royal){pixelDot(x+d,y+d,edge);pixelDot(x-d,y-d,white)}
   }
 }
 // Facets stay registered to the stock while the light moves over them.
 const faces=items.slice(0,5).map(a=>{
   const x=Math.round((W/2+(a.i-2)*pitch+(a.i<3?-gap/2:gap/2))/2)-13;
   const cells=[];
   for(let v=0;v<38;v++)for(let u=0;u<26;u++){
     const m=u+Math.floor(v/2),n=u-Math.floor(v/2);
     const tile=(Math.floor(m/6)*13+Math.floor((n+48)/6)*7+31*a.i+96)%11;
     const crest=(m%6===0||(n+48)%6===0);
     const ink=(u<11&&v<17)||(u>=15&&v>=22);
     cells.push({u,v,m,edge:u===0||u===25||v===0||v===37,
       ink,crest,tile,dither:(u+v)%2,facet:(m%6<(n+48)%6?1:-1)*(tile%4)})
   }
   return {x,cells,strong:a.strong,i:a.i}
 });
 let lastFoil=-1;
 function pixelFoil(t){
   if(!brush||!o.foil||motionOff()||t<64||t>=duration+64){
     foilPlane.style.display='none';lastFoil=-1;return
   }
   const age=t-64,frame=Math.floor(age/20);
   if(lastFoil===frame)return;
   lastFoil=frame;foilPlane.style.display='block';
   brush.clearRect(0,0,foilPlane.width,66);
   const prism=o.foil===2, shine=prism?opal:golds;
   const rare=pot.cat>=6;
   const run=duration-(royal?475:rare?275:155);
   const trail=rare?31:21;
   const surge=royal?clamp((age-run+30)/240):0;
   const lights=[];
   for(const {x,i,cells,strong} of faces){
     // Full house resolves as a three-beat run, a breath, then the pair.
     const split=pot.cat===6&&i>=3?88:0;
     const step=(run-(pot.cat===6?88:0))/6.7;
     const start=i*step+split;
     const phase=(age-start)/step;
     if(phase<0)continue;
     const front=Math.round(phase*34)-5;
     const peak=age-start-step*.81;
     const fade=clamp((duration-age)/(rare?210:115));
     const holdGold=strong&&rare?clamp(peak/115)*fade:0;
     if(front<75||holdGold>0){
       for(const {u,v,m,edge,ink,crest,tile,dither,facet} of cells){
         const d=front-m;
         const shineAt=d+facet;
         let tone=-1,alpha=0;
         if(holdGold>0){
           tone=crest?4:1+(tile%3);
           alpha=holdGold*(royal?.56:pot.cat===6?.35:.45);
           if(royal&&surge>0&&surge<1){
             const echo=x+m+facet-(218-Math.floor(surge*218));
             if(Math.abs(echo)<10){tone=Math.abs(echo)<3?5:echo<0?3:4;alpha=.9}
           }
         }
         if(d>=-4&&d<=trail){
           if(d<0){if(dither&&tile%3===0){tone=3;alpha=.76}}
           else if(d<2){tone=1;alpha=.91}
           else if(d<5){tone=3;alpha=.94}
           else if(d<8||shineAt===9){tone=5;alpha=1}
           else if(d<13){tone=4;alpha=.92}
           else if(d<16){tone=2;alpha=.86}
           else if(shineAt<19){tone=5;alpha=.94}
           else if(shineAt<trail-2&&(crest||!dither||tile%3===1)){
             tone=crest?5:tile%5;alpha=.79*clamp((trail-d)/11)
           }
         }
         if(edge&&peak>0&&peak<205){tone=peak<85?5:3;alpha=.96}
         if(alpha>0){
           const pal=prism&&(tile%4!==0||d<9)?shine:golds;
           pixelDot(x+13+Math.round((u-13)*cw/59),33+Math.round((v-19)*cw/59),pal[tone],alpha*(strong?1:.26)*(ink&&!edge?.24:1)*fade)
         }
       }
     }
     if(!strong)continue;
     const pop=age-start-step*1.04;
     if(tier||i===0)lights.push([x+22,15,pop,tier===0?.47:rare?1:.73,shine]);
     if(tier>=2)lights.push([x+3,50,pop+68,.62,golds]);
     if(rare)lights.push([x+12,33,pop-98,.53,shine]);
     if(royal)lights.push([x+13,31,age-run-100-Math.abs(i-2)*42,1.32,golds]);
   }
   for(const light of lights)star(...light);
   brush.globalAlpha=1
 }

 source.forEach(n=>n.classList.add('wh-source'));
 document.body.classList.add('wh-showing');
 let frame,finish;
 function play(){
   return new Promise((resolve,reject)=>{
     let start;
     const speed=Math.max(.15,speedMult());
     finish=resolve;
     function tick(now){
       if(!current()){dispose();return}
       if(start==null)start=now;
       const t=(now-start)/speed;
       try{
         draw(t);
         if(t>=contactAt()+450){resolve(true);finish=null}
         if(t<contactAt()+duration+70)frame=requestAnimationFrame(tick);
        }catch(e){
         if(finish)reject(e);
         else console.warn('Foil interrupted',e);
         dispose();
       }
     }
     frame=requestAnimationFrame(tick);
   });
 }
 async function gather(){
   cancelAnimationFrame(frame);clearHit();
   if(!current()||motionOff())return;
   foilPlane.style.display='none';
   const other=owner.players.filter(p=>p!==winner&&p.inHand&&!p.folded)
      .flatMap(p=>Array.from(seatEls[p.id]?.cardsContainer.children||[]));
   const list=[...items.slice(5).map(a=>a.back),...other,...items.slice(0,5).reverse().map(a=>a.el)];
   plate.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'});
   await DealerDeck.collectVerdict(list);
   if(current())document.body.classList.add('wh-gathered');
 }
 function dispose(){
   cancelAnimationFrame(frame);finish?.(false);clearHit();
   source.forEach(n=>n.classList.remove('wh-source'));
   layer.remove();document.body.classList.remove('wh-showing');
   if(active?.dispose===dispose)active=null;
 }
 return {play,gather,dispose};
 }
 return {present,collect,reset};
})();
