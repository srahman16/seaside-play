const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);
const W = 960, H = 540, ground = 441, finish = 3400;
const levels = [
  { name:"Clover Crossing", sky:"#9ddce1", hill:"#6ab6a1", land:"#4fa479", boss:"Oscar", type:"oscar", friends:["Ellie","Gloria"], royals:["Princess Nova","Princess Pearl"] },
  { name:"Honey Heights", sky:"#ffdd9e", hill:"#eaab69", land:"#b77a4d", boss:"Bumblebee", type:"bee", friends:["Nate","Daphne"], royals:["Princess Amber","Princess Coral"] },
  { name:"Moonberry Woods", sky:"#bbb9f0", hill:"#8882c5", land:"#645c9e", boss:"Moonberry Cat", type:"cat", friends:["Ellie","Gloria"], royals:["Princess Nova","Princess Pearl"] },
  { name:"Puddle Park", sky:"#aedce7", hill:"#72a6b4", land:"#477d8a", boss:"Puddle Pup", type:"dog", friends:["Nate","Daphne"], royals:["Princess Amber","Princess Coral"] },
  { name:"Sunset Shell Keep", sky:"#f5b1ae", hill:"#b881a3", land:"#8d5983", boss:"King Cinderclaw", type:"king", friends:["Ellie","Gloria"], royals:["Princess Nova","Princess Pearl"] }
];
const heroes = [
  { name:"Soha" },
  { name:"Saniha" }
];
const keys = new Set(), touch = new Set(), pressed = new Set();
const resetTouchControls = [];
const gameContainer = document.querySelector("main");
const gameShell = $("gameShell");
const mobilePointer = window.matchMedia("(pointer: coarse)");
const portraitOrientation = window.matchMedia("(orientation: portrait)");
let uprightView = false;
const down = key => keys.has(key) || touch.has(key);
const controls = [
  {left:"ArrowLeft",right:"ArrowRight",jump:"ArrowUp",crouch:"ArrowDown",attack:["Space"]},
  {left:"KeyA",right:"KeyD",jump:"KeyW",crouch:"KeyS",attack:["KeyT","KeyY"]}
];
const inputCodes = controls.flatMap(({left,right,jump,crouch,attack})=>[left,right,jump,crouch,...attack]);
let state = "menu", stage = 0, mode = 1, selected = 0, players = [], enemies = [], gems = [], ledges = [];
let shots = [], particles = [], hazards = [], boss, camera = 0, cameraZoom = 1.24, score = 0, tick = 0, captionTimer = 0;
let friendSeen, royalSeen, transition = 0, endingTime = 0, muted = false;
let levelStartScore = 0;
const level = () => levels[stage];
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const viewWidth = () => W/cameraZoom;
const overlap = (a,b) => Math.abs(a.x-b.x)<(a.w+b.w)/2 && a.y>b.y-b.h && a.y-a.h<b.y;
const sample = (x, seed=0) => { const n=Math.sin(x*127.1+seed*311.7)*43758.5453; return n-Math.floor(n); };
const fill = (color,x,y,w,h) => { ctx.fillStyle=color;ctx.fillRect(x,y,w,h); };
function ellipse(color,x,y,rx,ry) {
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}
function round(color,x,y,w,h,r=8) {
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function shape(color, points) {
  ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
}
function label(str,x,y,color="#fff",size=16) {
  ctx.font="800 "+size+"px system-ui";ctx.textAlign="center";ctx.fillStyle=color;ctx.fillText(str,x,y);
}
function say(message, duration=200) {
  $("caption").textContent=message;$("caption").hidden=false;captionTimer=duration;
}
function screen(title,description,action,fn) {
  $("panel").replaceChildren();
  const box=document.createElement("div"), h=document.createElement("h2"), p=document.createElement("p"), button=document.createElement("button");
  box.className="intro";h.textContent=title;p.textContent=description;button.textContent=action;button.className="primary";
  button.onclick=fn;box.append(h,p,button);$("panel").append(box);$("panel").hidden=false;button.focus();
}
const menu = $("panel").firstElementChild;
function mainMenu() {
  arcadeAudio.pauseMusic();state="menu";stage=0;camera=0; $("panel").replaceChildren(menu);$("panel").hidden=false;
  $("hud").hidden=true;$("touch").hidden=true;$("caption").hidden=true;$("choose").hidden=true;
  layoutMobile();
}
$("one").onclick=()=>{arcadeAudio.wake();$("choose").hidden=false;$("choose").firstElementChild.focus();};
$("two").onclick=()=>start(2,0);
document.querySelectorAll("[data-hero]").forEach(button=>button.onclick=()=>start(1,Number(button.dataset.hero)));
$("sound").onclick=()=>{arcadeAudio.wake();muted=!muted;arcadeAudio.mute(muted);$("sound").textContent=muted?"♫ Sound off":"♫ Sound on";$("sound").setAttribute("aria-pressed",!muted);};
function start(count,hero) {
  clearInput();
  arcadeAudio.wake();mode=count;selected=hero;score=0;stage=0;levelStartScore=0;
  loadLevel();arcadeAudio.playMusic();
  if(mobilePointer.matches&&!uprightView&&typeof window.screen.orientation?.lock==="function") enterLandscape();
}
function loadLevel() {
  state="play";document.activeElement?.blur();camera=0;transition=0;tick=0;
  cameraZoom=1.24;
  $("panel").hidden=true;$("hud").hidden=false;$("touch").hidden=false;$("touchTwo").hidden=mode!==2;
  layoutMobile();
  players=(mode===2?[0,1]:[selected]).map((id,i)=>({id,x:118+i*55,y:ground,w:35,h:70,vy:0,dir:1,life:5,ammo:0,inv:0,cd:0,held:false,run:0,pace:0,flash:0,aim:0,shield:0,airborne:false,crouching:false}));
  $("touchAttack").textContent=selected===1?"Bubbles":"Splash";
  $("stats").replaceChildren(...players.map(p=>{
    const stat=document.createElement("span");
    stat.className="player-stat";stat.dataset.hero=p.id;return stat;
  }));
  shots=[];particles=[];hazards=[];
  prepareTrail();
  gems=Array.from({length:34},(_,i)=>{
    const ledge=ledges[Math.floor(i/4)];
    const raised=ledge && i%4!==0;
    return {x:raised?ledge.x+20+(i%4-1)*30:240+i*78,y:raised?ledge.y-22:ground-24,kind:i%4===0?"gem":i%7===0?"stone":"coin",taken:false,ledge:raised?ledge:null};
  });
  enemies=Array.from({length:(mode===2?20:13)+stage},(_,i)=>{
    const center=460+i*(2480/((mode===2?20:13)+stage));
    const mix=[["ant","moth","frog","spider","rival"],["moth","ant","moth","spider","rival"],["spider","frog","moth","frog","rival"],["frog","ant","frog","spider","rival"],["spider","moth","ant","rival","frog"]][stage];
    const kind=mix[i%mix.length];
    return {center,x:center,y:ground,w:kind==="rival"?34:39,h:kind==="rival"?53:30,kind,runner:(i+stage)%2,phase:i*2.4,alive:true};
  });
  boss=createBoss();
  friendSeen=false;royalSeen=false;
  $("caption").hidden=true;captionTimer=0;
}
window.addEventListener("keydown",event=>{
  if ((state==="play"||state==="pause") && (inputCodes.includes(event.code)||event.code==="Escape")) {
    event.preventDefault();
    if (event.code==="Escape"&&!event.repeat) togglePause();
    else if(state==="play"&&event.code!=="Escape") {
      keys.add(event.code);
      if(!event.repeat) pressed.add(event.code);
    }
  }
});
window.addEventListener("keyup",event=>keys.delete(event.code));
function clearInput() {
  keys.clear();touch.clear();pressed.clear();
  resetTouchControls.forEach(reset=>reset());
}
window.addEventListener("blur",()=>{clearInput();if(state==="play") togglePause();});
document.querySelectorAll("[data-key]").forEach(button=>{
  const key=button.dataset.key,pointers=new Set();
  resetTouchControls.push(()=>pointers.clear());
  button.onpointerdown=event=>{
    if(state!=="play"||event.button!==0) return;
    event.preventDefault();arcadeAudio.wake();
    button.setPointerCapture(event.pointerId);pointers.add(event.pointerId);touch.add(key);
    pressed.add(key);
  };
  for(const type of ["pointerup","pointercancel","lostpointercapture"]) button.addEventListener(type,event=>{
    pointers.delete(event.pointerId);if(!pointers.size) touch.delete(key);
  });
});
document.querySelectorAll("[data-joystick]").forEach(base=>{
  const {left,right,jump,crouch}=controls[Number(base.dataset.joystick)];
  const directions=[left,right,jump,crouch];
  const thumb=base.querySelector(".joystick-thumb");
  let pointer=null;
  function reset() {
    pointer=null;
    directions.forEach(key=>touch.delete(key));
    thumb.style.transform="";
  }
  function move(event) {
    const bounds=base.getBoundingClientRect();
    const range=(base.offsetWidth-thumb.offsetWidth)/2-4;
    const x=event.clientX-bounds.left-bounds.width/2;
    const y=event.clientY-bounds.top-bounds.height/2;
    const rotated=gameContainer.classList.contains("virtual-landscape");
    const dx=rotated?y:x, dy=rotated?-x:y;
    const scale=Math.min(1,range/Math.max(1,Math.hypot(dx,dy)));
    thumb.style.transform="translate("+(dx*scale)+"px,"+(dy*scale)+"px)";
    const horizontal=Math.abs(dx)>Math.max(range*.36,Math.abs(dy)*.38);
    const vertical=Math.abs(dy)>Math.max(range*.36,Math.abs(dx)*.38);
    if(vertical&&dy<0&&!touch.has(jump)) pressed.add(jump);
    directions.forEach(key=>touch.delete(key));
    if(horizontal) touch.add(dx<0?left:right);
    if(vertical) touch.add(dy<0?jump:crouch);
  }
  base.addEventListener("pointerdown",event=>{
    if(state!=="play"||pointer!==null||event.button!==0) return;
    event.preventDefault();
    base.setPointerCapture(event.pointerId);
    pointer=event.pointerId;
    move(event);
  });
  base.addEventListener("pointermove",event=>{
    if(pointer===event.pointerId) move(event);
  });
  for(const type of ["pointerup","pointercancel","lostpointercapture"]) {
    base.addEventListener(type,event=>{if(pointer===event.pointerId) reset();});
  }
  resetTouchControls.push(reset);
});
$("pause").onclick=togglePause;
async function enterLandscape() {
  try {
    if(!document.fullscreenElement) await gameShell.requestFullscreen?.();
    await window.screen.orientation?.lock?.("landscape");
  } catch {
    // The rotated game view is already available when native rotation is denied.
  }
}
function layoutMobile() {
  const portrait=portraitOrientation.matches, mobile=mobilePointer.matches;
  const offerRotation=mobile&&portrait&&state!=="menu";
  const rotated=offerRotation&&!uprightView;
  gameContainer.classList.toggle("virtual-landscape",rotated);
  document.body.classList.toggle("rotated-play",rotated);
  gameContainer.classList.toggle("landscape-layout",mobile&&(!portrait||rotated));
  $("rotateView").hidden=!offerRotation;
  $("rotateView").textContent=rotated?"Upright view":"Landscape view";
}
function orientationChanged() {clearInput();layoutMobile();}
if(portraitOrientation.addEventListener) portraitOrientation.addEventListener("change",orientationChanged);
else portraitOrientation.addListener(orientationChanged);
document.addEventListener("fullscreenchange",orientationChanged);
$("rotateView").onclick=()=>{
  uprightView=!uprightView;
  orientationChanged();
};
$("fullscreen").hidden=typeof gameShell.requestFullscreen!=="function";
$("fullscreen").onclick=()=>{
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  else if(mobilePointer.matches&&!uprightView) enterLandscape();
  else gameShell.requestFullscreen().catch(()=>{});
};
layoutMobile();
document.addEventListener("visibilitychange",()=>{
  if(document.hidden) {clearInput();if(state==="play") togglePause();}
});
function togglePause() {
  if(state==="play") { state="pause";arcadeAudio.pauseMusic();clearInput();screen("Taking a break","Your place is saved for this round.","Resume",togglePause); }
  else if(state==="pause") { state="play";arcadeAudio.playMusic();$("panel").hidden=true;document.activeElement?.blur(); }
}
function burst(x,y,color,count=9) {
  for (let i=0;i<count;i++) particles.push({x,y,dx:(Math.random()-.5)*6,dy:-Math.random()*5,life:24+Math.random()*18,color});
}
function hurt(player) {
  if(player.inv||player.life<=0||transition) return;
  if(player.shield) {
    player.shield--;player.inv=75;burst(player.x,player.y-38,"#a0ecff",17);arcadeAudio.effect("open");return;
  }
  player.life--;player.inv=110;player.vy=-5;
  burst(player.x,player.y-30,"#ffd0d9");arcadeAudio.effect("ouch");
  if(player.life===0) say(mode===2?"Stand near "+heroes[player.id].name+" to help her up.":"Try the checkpoint again.");
}
function projectileHits(s, target) {
  const cx=clamp(s.x,target.x-target.w/2,target.x+target.w/2);
  const cy=clamp(s.y,target.y-target.h,target.y);
  return (s.x-cx)**2+(s.y-cy)**2<=s.radius**2;
}
function fire(player) {
  if(player.cd) return;
  const bubble=player.id===1, boosted=player.ammo>0;
  if(boosted) player.ammo--;
  player.cd=bubble?15:12;
  player.flash=6;
  const originX=player.x+player.dir*15, originY=player.y-(player.crouching?28:bubble?47:44);
  const targets=enemies.filter(e=>e.alive&&e.kind!=="rival");
  if(boss.active&&boss.hp) targets.push(boss);
  let nearest=Infinity, aimY=player.y-16;
  for(const target of targets) {
    const ahead=(target.x-originX)*player.dir;
    const center=target.y-target.h*.48;
    if(ahead>-(target.w/2+2)&&ahead<330&&Math.abs(center-originY)<118) {
      const distance=Math.hypot(ahead,(center-originY)*1.35);
      if(distance<nearest) { nearest=distance;aimY=center; }
    }
  }
  const speed=bubble?8.6:11.5;
  player.aim=clamp(Math.atan2(aimY-originY,Math.max(40,nearest===Infinity?85:nearest)),-.67,.67);
  shots.push({ x:originX,y:originY,dx:player.dir*speed,dy:0,aimY,
    radius:boosted?15:bubble?11:8,life:bubble?49:38,bubble,boosted });
  arcadeAudio.effect(bubble?"bubble":"water");
}
function rewardFriends() {
  const names=level().friends;
  for (const p of players) { p.life=Math.min(5,p.life+1);p.ammo+=8;burst(p.x,p.y-38,"#ffcc80",18); }
  say(mode===2?names.join(" and ")+" brought chocolates and splash boosts!":names[selected]+" brought chocolate and "+(selected?"extra bubbles!":"a water boost!"),250);
  score+=50;arcadeAudio.effect("help");
}
function rewardRoyals() {
  for(const p of players) {
    const name=level().royals[p.id],gift=benevolence[name];
    burst(p.x,p.y-45,gift.color,24);
    royalGifts.push({name,x:p.x,y:p.y-93,life:225,color:gift.color});
    if(name==="Princess Nova") {
      score+=150;
      for(let i=0;i<5;i++) gems.push({x:p.x+44+i*36,y:ground-31-i%2*19,kind:"gem",taken:false});
    } else if(name==="Princess Pearl") {p.shield+=2;}
    else if(name==="Princess Amber") {p.ammo+=10;}
    else {p.life=Math.min(5,p.life+2);p.shield++;}
  }
  say(players.map(p=>{const name=level().royals[p.id];return name+" ? "+benevolence[name].power;}).join("  /  "),220);
  arcadeAudio.effect("help");
}
function revivePartner(living) {
  const rested=players.find(p=>!p.life);
  if(!rested||living.length!==1) {reviveClock=0;return;}
  const p=living[0];
  if(Math.abs(p.x-rested.x)>65) {reviveClock=0;return;}
  if(++reviveClock>=43) {
    rested.life=2;rested.inv=130;rested.y=ground;rested.vy=0;reviveClock=0;
    burst(rested.x,ground-30,"#ffa8d3",24);arcadeAudio.effect("help");
    say(heroes[rested.id].name+" is back!",95);
  }
}
function updatePlayer(p,i) {
  if(!p.life) return;
  const {left,right,jump,crouch,attack}=controls[i];
  const jumpTap=pressed.delete(jump), crouchTap=pressed.delete(crouch);
  const attackTaps=attack.map(key=>pressed.delete(key));
  const dx=Number(down(right))-Number(down(left));
  if(dx) p.dir=dx;
  p.pace=dx?Math.min(1,p.pace+.23):p.pace*.76;
  p.run+=dx?.31:.045;
  const terrain=terrainStep(p), duck=down(crouch)||crouchTap;
  const onLedge=ledges.some(l=>p.x>l.x-9&&p.x<l.x+l.w+9&&p.y===l.y);
  const onFloor=p.y>=ground||onLedge;
  const dropping=onLedge&&duck&&(down(jump)||jumpTap)&&!p.held;
  p.crouching=onFloor&&duck&&!dropping;
  p.h=p.crouching?40:70;
  const other=players.find(o=>o!==p&&o.life>0);
  p.x=clamp(p.x+dx*4.75*terrain*(p.crouching?.35:1),other?Math.max(20,other.x-615):20,other?Math.min(finish+195,other.x+615):finish+195);
  if(dropping) {p.y+=2;p.vy=Math.max(2,p.vy);}
  const past=p.y;
  if((down(jump)||jumpTap)&&!p.held&&onFloor&&!duck) {p.vy=-12.5;arcadeAudio.effect("jump");}
  p.held=down(jump);p.vy+=.54;p.y+=p.vy;
  if(p.vy>=0) for(const l of ledges) {
    if(p.x>l.x-9&&p.x<l.x+l.w+9&&past<=l.y&&p.y>=l.y) { p.y=l.y;p.vy=0;break; }
  }
  if(p.y>=ground) { p.y=ground;p.vy=0; }
  p.airborne=p.vy!==0;
  if(p.inv) p.inv--;
  if(p.cd) p.cd--;
  if(p.flash) p.flash--;
  if(attack.some(down)||attackTaps.some(Boolean)) fire(p);
  for(const g of gems) {
    if(!g.taken&&overlap(p,{x:g.x,y:g.y+10,w:21,h:20})) {
      g.taken=true;score+=g.kind==="gem"?30:g.kind==="coin"?10:20;
      burst(g.x,g.y,"#ffe692",4);arcadeAudio.effect("coin");
    }
  }
}
function trackCamera(front,back) {
  const bossSpan=boss.x>front.x?boss.x-back.x:front.x-Math.min(back.x,boss.x);
  const bossInReach=boss.active&&boss.hp&&Math.abs(boss.x-front.x)<500&&bossSpan<W-165;
  const left=bossInReach?Math.min(back.x,boss.x):back.x;
  const right=bossInReach?Math.max(front.x,boss.x):front.x;
  // Pull back just enough to frame separated players or an approaching boss.
  const zoom=Math.min(1.24,W/(right-left+165));
  cameraZoom+=.13*(zoom-cameraZoom);
  const width=viewWidth();
  const end=finish+270-width;
  const leftLimit=clamp(right+84-width,0,end);
  const rightLimit=clamp(left-56,0,end);
  const target=Math.min(front.x-width*.38,rightLimit);
  const next=camera+.20*(target-camera);
  camera=clamp(next,leftLimit,Math.max(leftLimit,rightLimit));
}
function playStep() {
  if(transition) {
    if(--transition===0) {
      if(stage===4) startEnding();
      else {stage++;levelStartScore=score;loadLevel();}
    }
    return;
  }
  tick++;

  updatePlatforms();
  players.forEach(updatePlayer);
  const living=players.filter(p=>p.life);
  if(!living.length) {
    state="retry";arcadeAudio.pauseMusic();
    const checkpoint=arenaScore!==null;
    screen("Ready for another try?",checkpoint?"Start the boss fight with five hearts.":"Start the trail with five hearts.",checkpoint?"Retry boss":"Retry level",recoverAtArena);
    return;
  }
  revivePartner(living);
  const front=living.reduce((a,b)=>a.x>b.x?a:b);
  const back=living.reduce((a,b)=>a.x<b.x?a:b);
  if(!friendSeen&&front.x>1390) {friendSeen=true;rewardFriends();}
  if(!royalSeen&&front.x>2360) {royalSeen=true;rewardRoyals();}
  for(const gift of royalGifts) gift.life--;
  royalGifts=royalGifts.filter(gift=>gift.life>0);
  updateBoss(front);
  trackCamera(front,back);
  for (const e of enemies) {
    if(!e.alive) continue;
    const wave=Math.sin(tick*(e.kind==="rival"?.041:.026)+e.phase);
    const travel={ant:34,moth:55,frog:42,spider:64,rival:e.runner===1?106:78};
    e.x=e.center+wave*travel[e.kind];
    if(e.kind==="spider"&&stage>=2) e.y=ground-Math.max(0,Math.cos(tick*.04+e.phase))*62;
    else e.y=ground-(e.kind==="moth"?54+wave*26:e.kind==="frog"?Math.max(0,wave)*54:e.kind==="rival"&&e.runner===1?Math.max(0,wave)*22:0);
    for (const p of living) if(overlap(p,e)) hurt(p);
  }
  for (const s of shots) {
    const rise=s.aimY-s.y;
    s.dy=clamp(rise*.43,-5.4,5.4);
    s.x+=s.dx;s.y+=s.dy;s.life--;
    for(const e of enemies) {
      if(s.life>0&&e.alive&&e.kind!=="rival"&&projectileHits(s,e)) {
        e.alive=false;s.life=0;score+=25;burst(e.x,e.y-15,"#ffc887");arcadeAudio.effect("pop");
      }
    }
    hitBoss(s);
  }
  for(const h of hazards) advanceHazard(h,living);
  shots=shots.filter(s=>s.life>0);hazards=hazards.filter(h=>h.life>0);
}
function pickup(g) {
  if(g.kind==="coin") {
    ellipse("#bc703f",g.x,g.y+2,9,11);ellipse("#ffd068",g.x,g.y,8,10);ellipse("#fff1ab",g.x-1,g.y,3,6);
  } else if(g.kind==="gem") {
    shape("#995fd2",[[g.x,g.y-12],[g.x+10,g.y-3],[g.x+6,g.y+9],[g.x-6,g.y+9],[g.x-10,g.y-3]]);
    shape("#eac3ff",[[g.x,g.y-12],[g.x+1,g.y+5],[g.x-10,g.y-3]]);
  } else {
    ellipse("#60948f",g.x,g.y,10,8);ellipse("#aef0cc",g.x-2,g.y-3,6,4);
  }
}
function helper(x,name,royal) {
  const y=ground;
  if(royal) {
    ellipse("#22284760",x,y,18,4);
    const lift=Math.sin(tick*.055+x)*5;
    const gift=benevolence[name];
    ellipse(gift.color+"55",x,y-30+lift,29,26);
    portraitArt(name,x,y-39+lift,49);
    label(name,x,y-73+lift,"#ffebc6",14);
    return;
  }
  friendArt(name,x,y);
}
function paintPlay() {
  ctx.save();
  ctx.translate(0,ground*(1-cameraZoom));
  ctx.scale(cameraZoom,cameraZoom);
  landscape(level(),camera,false,true);
  ctx.translate(-camera,0);
  decorateTrail();
  for(const l of ledges) platformArt(l);
  for(const g of gems) if(!g.taken) pickup(g);
  const roster=mode===2?[0,1]:[selected];
  for(const [i,id] of roster.entries()) {
    helper(1390+i*106,level().friends[id],false);
    helper(2360+i*117,level().royals[id],true);
  }
  for(const e of enemies) if(e.alive) creature(e);
  bossArt();
  for(const s of shots) projectileArt(s);
  for(const h of hazards) drawHazard(h);
  for(const p of players) {
    if(p.life) {
      if(p.shield) ellipse("#a9dfff55",p.x,p.y-47,31,51);
      kid(p,{name:mode===2,shadow:true});
    } else {
      label(reviveClock?"Helping...":"Help "+heroes[p.id].name,p.x,p.y-20,"#ffd3ec",15);
      if(reviveClock) fill("#ffa9df",p.x-19,p.y-14,38*reviveClock/43,4);
    }
  }
  for(const gift of royalGifts) {
    const px=clamp(gift.x-camera,58,viewWidth()-58)+camera;
    const py=gift.y-(225-gift.life)*.24;
    ctx.save();ctx.globalAlpha=Math.min(1,gift.life/32);
    portraitArt(gift.name,px,py,42);label(benevolence[gift.name].power,px,py-32,gift.color,15);
    ctx.restore();
  }
  for(const p of particles) ellipse(p.color,p.x,p.y,2.5,2.5);
  ctx.restore();
  $("level").textContent=(stage+1)+"/5 · "+level().name;
  players.forEach((p,i)=>{
    const label=heroes[p.id].name+" ♥ "+p.life+" / 5"+(p.ammo?"  ✦ "+p.ammo:"");
    if($("stats").children[i].textContent!==label) $("stats").children[i].textContent=label;
  });
  const points=score.toLocaleString()+" pts";
  if($("score").textContent!==points) $("score").textContent=points;
}
function startEnding() {
  clearInput();
  arcadeAudio.pauseMusic();state="ending";endingTime=0;$("hud").hidden=true;$("touch").hidden=true;
  say("Soha: We made it, Saniha! Can you hear the waves?",150);
}
function paintEnding() {
  landscape(level(),0,true);
  const travel=clamp((endingTime-300)/145,0,1);
  for(let i=0;i<2;i++) {
    const p={id:i,x:300+i*79+travel*420,y:463-travel*63,dir:1,run:travel>0&&travel<1?endingTime*.28:0,pace:travel>0&&travel<1?1:0};
    ctx.save();
    const scale=1-travel*.46;
    ctx.translate(p.x,p.y);ctx.scale(scale,scale);ctx.translate(-p.x,-p.y);
    kid(p,{noGear:true});ctx.restore();
  }
}
function endingStep() {
  endingTime++;
  if(endingTime===150) say("Saniha: I can! Let’s go find Mum and Dad.",150);
  if(endingTime===300) {
    say("From across the beach: “Soha! Saniha!”",165);arcadeAudio.effect("help");
    if(!muted&&window.speechSynthesis&&window.SpeechSynthesisUtterance) {
      const call=new SpeechSynthesisUtterance("Soha! Saniha!");
      call.rate=.88;call.volume=.6;window.speechSynthesis.speak(call);
    }
  }
  if(endingTime===480) {
    state="complete";$("caption").hidden=true;
    screen("Together at the sea","Quest complete · "+score.toLocaleString()+" points","Play again",mainMenu);
  }
}
function paintMenu() {
  landscape(levels[0],0);
  kid({id:0,x:157,y:454,dir:1,run:0},{scale:2.9,noGear:true});
  kid({id:1,x:805,y:454,dir:-1,run:0},{scale:2.95,noGear:true});
}
function step() {
  if(state==="play") playStep();
  if(state==="ending") endingStep();
  if(state==="play"||state==="ending") {
    if(captionTimer>0&&--captionTimer===0) $("caption").hidden=true;
    for(const p of particles) {p.x+=p.dx;p.y+=p.dy;p.dy+=.22;p.life--;}
    particles=particles.filter(p=>p.life>0);
  }
}
let last=0, accumulated=0;
function frame(now) {
  if(!last) last=now;
  accumulated+=Math.min(80,now-last);last=now;
  while(accumulated>=1000/60) {step();accumulated-=1000/60;}
  if(state==="menu") paintMenu();
  else if(state==="ending"||state==="complete") paintEnding();
  else paintPlay();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
