// Winning Hand R2 • lab-only pixel stage. Coordinates in 360-wide cabinet units.
function winningStage({C,r,face,tick,latch,note,wait}){
 const root=document.createElement('div'), cv=document.createElement('canvas'), key=document.createElement('button');
 root.style.cssText='position:fixed;inset:0;z-index:2147483600;pointer-events:auto;overflow:hidden';
 cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 key.style.cssText='position:absolute;bottom:3%;left:9%;width:82%;height:10%;min-height:48px;opacity:0;touch-action:none;cursor:pointer';
 key.setAttribute('aria-label',C?'Hold and release to collect, or tap':'Collect 1,600');
 key.disabled=true;root.append(cv,key);document.body.append(root);
 const ctx=cv.getContext('2d'),pi=Math.PI,clamp=x=>Math.max(0,Math.min(x,1)),out=x=>1-(1-clamp(x))**3;
 const ink='#160e1c',wine='#55162e',rose='#c93743',cream='#fff2c5',gold='#ffbf40',brass='#a65a2c',mint='#98ffda';
 const chips=['assets/chips/chip-yellow-01.png','assets/chips/chip-red-01.png','assets/chips/chip-green-01.png','assets/chips/chip-blue-01.png','assets/chips/chip-purple-01.png'].map(k=>{const img=new Image();img.src=k;return img});
 let h,s,mid,fit;
 function resize(){
  s=innerWidth/360;h=innerHeight/s;fit=Math.min(1,h/655);mid=h*.475;
  const d=Math.min(3,devicePixelRatio||1);
  cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);ctx.setTransform(cv.width/360,0,0,cv.height/h,0,0);ctx.imageSmoothingEnabled=false;
 }
 resize();window.addEventListener('resize',resize);
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function box(x,y,w,h,c,b=4){rect(x+b,y,w-2*b,h,c);rect(x,y+b,w,h-2*b,c)}
 function group(x,y,a,z,fn){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(z,z);fn();ctx.restore()}
 function label(str,x,y,size,c=cream){ctx.font=size+'px "Press Start 2P",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(str,x,y)}
 const letters={F:'vgguggg',U:'hhhhhhe',L:'ggggggv',H:'hhhvhhh',O:'ehhhhhe',S:'fgge11u',E:'vgguggv',P:'uhhuggg',T:'v444444',W:'hhhllla',N:'hptnjhh',K:'hikokih',7:'v124888',A:'ehhvhhh',I:'e44444e',R:'uhhukih',V:'hhhhaa4',B:'uhhuhhu'};
 function type(str,y,z,c=cream,progress=99){
  let x=180-(str.length*6-1)*z/2;
  [...str].forEach((ch,i)=>{
   const p=clamp(progress-i*.12),dy=y+Math.sin(p*pi)*-9;
   if(p&&letters[ch])for(const [off,col] of [[2,ink],[1,brass],[0,c]]){
    [...letters[ch]].forEach((v,j)=>{for(let b=0;b<5;b++)if(parseInt(v,32)&(16>>b))rect(x+b*z,dy+(j+off)*z,z,z,!off&&j<2?'#ffffed':col)})
   }
   x+=6*z;
  });
 }
 const suits=['00100/01110/11111/11111/00100/01110','00100/01110/11111/11111/01110/00100','01010/11111/11111/11111/01110/00100','00100/01110/00100/11111/11111/00100/01110'];
 function sprite(rows,x,y,z,pal){rows.split('/').forEach((row,j)=>[...row].forEach((v,i)=>{if(pal[v])rect(x+z*i,y+z*j,z,z,pal[v])}))}
 function star(x,y,z,c){rect(x-z,y-1,z*2,2,c);rect(x-1,y-z,2,z*2,c);rect(x-z*.37,y-z*.37,z*.74,z*.74,c)}
 function crown(x,y,z){sprite('100010001/110111011/111111111/112111211/333333333/111111111',x-4.5*z,y,z,{1:gold,2:rose,3:brass})}
 function card(i){
  const col=i===0||i===3?'#222138':'#bd243b',suit=suits[[0,1,2,3,2][i]];
  box(-36,-48,72,106,ink);box(-34,-47,68,100,brass);box(-34,-50,68,100,cream);
  box(-31,-47,62,94,'#dca861',2);box(-30,-46,60,92,'#fffae0',2);
  for(let a=0;a<2;a++)group(0,0,a*pi,1,()=>{
    sprite(i<3?'10001/10010/10100/11000/10100/10010/10001':'11111/00001/00010/00100/01000/01000/01000',-27,-41,2,{1:col});
    sprite(suit,-27,-24,2,{1:col})
  });
  if(i<3){
   rect(-15,-34,30,68,col);rect(-13,-32,26,64,'#ffe6a0');
   for(let a=0;a<2;a++)group(0,0,a*pi,1,()=>{
    sprite('11111111111/13222222231/13211211231/13212212231/13225252231/13311511331/11333533311/44113331144/42441114424',-11,-19,2,{1:ink,2:'#ffcf89',3:i===2?'#9e3524':'#603436',4:col,5:'#de7355'});
    crown(0,-30,2.2);
   });
   sprite(suit,-5,-6,2,{1:col});
  }else for(const [x,y] of [[-9,-30],[9,-30],[0,-15],[-9,0],[9,0],[-9,29],[9,29]])sprite(suit,x-5,y-6,2,{1:col});
 }
 function plate(x,y,w,h){
  box(x-4,y-4,w+8,h+13,ink,8);box(x,y,w,h+5,brass,6);box(x,y,w,h,gold,6);
  box(x+3,y+3,w-6,h-6,wine);box(x+6,y+6,w-12,h-12,ink);
 }
 function lights(y,t,n=19){
  for(let i=0;i<n;i++){
   const x=180+(i-(n-1)/2)*16,lit=(i+Math.floor(t/70))%4<2;
   box(x-4,y-4,8,8,lit?gold:brass,2);rect(x-2,y-2,4,3,lit?'#fffbd0':'#e69249')
  }
 }
 let charge=0,pressed=false,fire=-1,start=-1,now=0,shown=false,finished=false,resolve,downAt,detents=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const loc=el=>{const b=el?.getBoundingClientRect();return b?.width?[(b.left+b.width/2)/s,(b.top+b.height/2)/s]:null};
 const board=document.getElementById('board'),bank=()=>loc(document.getElementById('hud-left'))||[65,h*.8];
 let sources=[],hide=[];
 function fan(t,f){
  for(let j=0;j<2;j++){
   ctx.fillStyle='#ffd48318';ctx.beginPath();ctx.moveTo(j?345:15,-mid);ctx.lineTo(64,108);ctx.lineTo(296,108);ctx.fill()
  }
  type('FULL HOUSE',-116,5,gold,(t-680)/170);
  if(t>975){label('KINGS OVER SEVENS',180,-55,9);star(83,-55,5,gold);star(277,-55,5,gold)}
  for(const i of [0,1,3,4,2]){
   const p=out((t-[0,110,240,465,575][i])/345);if(!p)continue;
   const a=[-.23,-.11,0,.12,.24][i],dy=[32,17,7,17,32][i],x=[57,115,175,244,302][i];
   const from=sources[i],u=out((f-i*42)/355);
   const dx=180+(from[0]-180)/fit,sy=(from[1]-mid)/fit;
   group(dx+(x-dx)*p+(180-x)*u,sy+(dy-sy)*p-34*Math.sin(pi*p)+u*200,a*p-u*.45,(.55+.45*p+.13*Math.sin(p*pi))*(1-u*.75),()=>card(i));
  }
  if(t>1020){plate(82,94,196,40);label('POT',119,115,10,gold);label('1,600',211,116,19,cream)}
 }
 function machine(t,f){
  const k=out(t/450);if(!k)return;
  group(180,0,0,1,()=>{
   ctx.translate(-180,-(1-k)*155+(reduced?0:Math.sin(now/35)*charge*2));
   plate(15,-114,330,226);lights(-100,t);lights(99,-t);
   type('POT WON',-83,5,gold,t/120);
   for(let i=0;i<4;i++){
    const x=50+i*66,stop=590+165*i,spin=Math.max(0,stop-t);
    rect(x,-29,62,78,brass);rect(x+2,-27,58,74,cream);
    ctx.save();ctx.beginPath();ctx.rect(x+2,-27,58,74);ctx.clip();
    const val=Number('1600'[i])+spin**1.65*.00032;
    for(let j=-1;j<2;j++)label(String((Math.floor(val)+j+10)%10),x+31,15+(j-val%1)*68,45,i===0?rose:ink);
    for(let j=0;j<5;j++){rect(x+2,-27+j*4,58,4,'#6e341226');rect(x+2,43-j*4,58,4,'#6e341226')}
    rect(x+2,9,58,2,'#8d461e55');ctx.restore()
   }
   label('FULL HOUSE',180,73,13,gold);
   crown(180,-146,6);
   for(const x of [34,326])for(let j=0;j<6;j++)box(x-5,-37+18*j,10,11,charge*6>=6-j?mint:brass,2)
  })
 }
 function control(t,f){
  if(f>=0||!shown)return;
  const y=h*.92;
  group(180,y,0,fit,()=>{
   plate(-161,-40,322,80);
   const travel=pressed?3+charge*8:0;
   for(let i=0;i<8;i++)rect(-130+33*i,-31,29,5,i<charge*8?mint:C?'#73342a':gold);
   box(-134,-21,268,52,'#6c2621');
   box(-134,-22+travel,268,42,C?rose:gold);rect(-129,-21+travel,258,3,C?'#ff9470':cream);
   label(C?(pressed?(charge>=1?'RELEASE!':'RELEASE TO BANK'):'HOLD TO BANK'):'COLLECT 1,600',0,1+travel,13,C?cream:ink);
   for(const x of [-146,146]){box(x-4,-5,9,10,brass,2);rect(x-3,-1,7,2,ink)}
  });
 }
 function shower(f){
  const [bx,by]=bank();
  for(let i=0;i<18+charge*26;i++){
   const p=clamp((f-i*9)/(630+i%7*43));if(!p||p===1)continue;
   const arc=Math.sin(pi*p),z=1.3-.7*p+.46*arc,im=chips[i%5];
   const x=180+(bx-180)*p**3+Math.sin(i*13.31)*163*arc,y=mid+(by-mid)*p**3-(65+i*73%174)*arc;
   group(x,y,p*7+i,z,()=>{ctx.scale(1,.28+.72*Math.abs(Math.cos(p*10+i)));
    if(im.naturalWidth)ctx.drawImage(im,-14,-14,28,28);else box(-10,-10,20,20,gold)
   });
  }
 }
 function draw(clock){
  if(finished)return;
  now=clock;const t=start<0?-1:clock-start,f=fire<0?-1:clock-fire;
  ctx.clearRect(0,0,360,h);
  if(pressed&&C){
    charge=clamp((clock-downAt)/810);
    if(Math.floor(8*charge)>detents){detents=Math.floor(8*charge);tick(245+detents*65);latch(.45)}
  }
  if(t<0){
    const pos=loc(board)||[180,h*.38];
    const y=Math.max(24,pos[1]-63);
    group(180,y,0,.86,()=>{plate(-126,-16,252,32);label(C?'JACKPOT  /  ALL IN':'CARD SHOW  /  ALL IN',0,1,10,C?gold:cream)});
    for(let j=0;j<12;j++)for(const x of [4,353])rect(x,h*.2+j*16,3,10,(j+Math.floor(clock/90))%5?brass:C?gold:mint)
  }else{
   const a=reduced?1500:t;
   ctx.save();ctx.globalAlpha=out((a+50)/300)*(1-clamp(f/(C?400:560)));
   const g=ctx.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#09081533');g.addColorStop(.24,'#10091866');g.addColorStop(.42,C?'#490b20f7':'#071c26f5');g.addColorStop(.64,'#160619db');g.addColorStop(1,'#09061566');
   rect(0,0,360,h,g);
   group(180,mid,0,fit,()=>{
    ctx.translate(-180,0);
    for(let i=0;i<26;i++){
     const angle=i*pi/13+(reduced?0:a*.00009),rad=145+20*Math.cos(i*8+a*.003);
     star(180+Math.cos(angle)*rad,Math.sin(angle)*rad,2+i%4,i%2?gold:cream)
    }
    if(C)machine(a,f);else fan(a,reduced?-1:f);
   });
   control(a,f);ctx.restore();
   if(f>=0&&C&&!reduced){
    if(f<210){
     ctx.save();ctx.globalAlpha=.36*(1-f/210);rect(0,0,360,h,'#ffc34a');ctx.restore();
     for(let i=0;i<24;i++)group(180,mid,i*pi/12,1,()=>rect(74+f*.8,-1,24+i%4*7,3,cream));
    }
    shower(f);
   }
  }
  requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
 const done=new Promise(ok=>resolve=ok);
 function press(e){
  if(!shown||pressed||fire>=0)return;
  e.preventDefault();if(e.pointerId!=null)try{key.setPointerCapture(e.pointerId)}catch{}
  pressed=true;downAt=performance.now();latch(.65);

 }
 function release(){
  if(!shown||fire>=0)return;
  pressed=false;key.disabled=true;fire=performance.now();latch(1.35);
  ;
  if(C){note(155,42,.45,.24);[392,494,587,784].forEach((v,i)=>note(v,v,.4,.051,i*.067,'triangle'))}
  else tick(1046);
  hide.forEach(el=>el.style.removeProperty('visibility'));resolve();
 }
 key.onpointerdown=press;key.onpointerup=()=>{if(pressed)release()};
 key.onpointercancel=()=>{pressed=false;charge=detents=0};
 key.onclick=release;key.oncontextmenu=e=>e.preventDefault();
 key.onkeydown=e=>{if([' ','Enter'].includes(e.key))press(e)};
 key.onkeyup=e=>{if([' ','Enter'].includes(e.key))release()};
 return {
  async show(){
   const hand=seatEls.you.cardsContainer?.children||[],row=board.children;
   const nodes=[hand[0],hand[1],row[4],row[0],row[1]];
   sources=nodes.map((el,i)=>loc(el)||[i<2?60:180,h*(i<2?.72:.4)]);
   hide=C?[]:nodes.filter(Boolean);
   hide.forEach((el,i)=>setTimeout(()=>{if(fire<0)el.style.visibility='hidden'},[0,110,240,465,575][i]));
   face(r,'shocked1');start=performance.now();latch();
   if(C)note(85,275,.58,.045,0,'triangle');
   const times=C?[590,755,920,1085]:[280,390,520,745,855];
   times.forEach((ms,i)=>setTimeout(()=>{latch(C?.97:.55);tick([392,494,587,784,988][i])},ms));
   await wait(800);face(r,C?'panic1':'displeased1');await wait(290);
   shown=true;key.disabled=false;key.focus({preventScroll:true});
   note(784,784,.48,.04);note(1175,1175,.45,.026,.06);
   await done;
  },
  async end(){
   await wait(Math.max(0,fire+(C?1320:560)-performance.now()));
   finished=true;root.remove();window.removeEventListener('resize',resize);
   face(r,'displeased1');latch(.65);tick(1318)
  }
 }
}

