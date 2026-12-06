"use strict";

const features = [
  {prop:"log", rhythm:0},
  {prop:"honey", rhythm:24},
  {prop:"spring", rhythm:48},
  {prop:"jet", rhythm:64},
  {prop:"vent", rhythm:88}
];
const benevolence = {
  "Princess Nova":{power:"Star shower", color:"#ffda87"},
  "Princess Pearl":{power:"Bubble shield", color:"#9df5ff"},
  "Princess Amber":{power:"Golden splash", color:"#ffac5e"},
  "Princess Coral":{power:"Heart charm", color:"#ffa1c8"}
};
let obstacles=[], royalGifts=[], arenaScore=null, reviveClock=0;

function prepareTrail() {
  const profile=features[stage];
  obstacles=[680,1020,1720,2040,2635].map((x,i)=>({x,type:profile.prop,offset:profile.rhythm+i*39,ready:0}));
  royalGifts=[];arenaScore=null;reviveClock=0;
  ledges=Array.from({length:stage===2?12:9},(_,i)=>{
    const x=stage===2?365+i*212:350+i*(stage===4?287:282);
    const base=ground-55-(i%3)*[12,21,24,8,23][stage];
    return {x,base,y:base,w:stage===1?84+(i%2)*32:112+(i%2)*35,phase:i*1.41,
      moving:(stage===2&&i%2===1)||(stage===4&&i%3===1)};
  });
}
function updatePlatforms() {
  for(const l of ledges) {
    if(!l.moving) continue;
    const old=l.y;
    l.y=l.base+Math.round(Math.sin(tick*.035+l.phase)*26);
    for(const p of players) if(p.life&&p.y===old&&p.x>l.x-9&&p.x<l.x+l.w+9) p.y=l.y;
  }
  for(const g of gems) if(g.ledge) g.y=g.ledge.y-22;
}
function propCycle(o) { return (tick+o.offset)%174; }

function terrainStep(player) {
  let factor=1;
  for(const o of obstacles) {
    const distance=Math.abs(player.x-o.x);
    if(o.type==="honey"&&distance<56&&player.y>ground-9) factor=.57;
    if(distance>37) continue;
    if(o.type==="log"&&player.y>ground-18) hurt(player);
    if(o.type==="spring"&&distance<28&&player.y>=ground-3&&player.vy>=0&&tick>o.ready) {
      player.vy=-16;player.y=ground-1;o.ready=tick+27;
      arcadeAudio.effect("jump");burst(o.x,ground-15,"#ffd1ff",12);
    }
    const phase=propCycle(o);
    if((o.type==="jet"||o.type==="vent")&&phase>=117&&phase<138&&player.y>ground-(o.type==="jet"?85:60)) hurt(player);
  }
  return factor;
}
function decorateTrail() {
  for(const o of obstacles) {
    if(o.x<camera-90||o.x>camera+viewWidth()+90) continue;
    const {x,type}=o,phase=propCycle(o);
    if(type==="log") {
      ellipse("#26181570",x,ground,30,6);round("#70452d",x-30,ground-23,61,24,8);
      round("#9d6a42",x-25,ground-20,53,6,3);ellipse("#deb174",x+25,ground-11,9,11);
      ellipse("#9d6844",x+25,ground-11,5,7);ellipse("#dab07a",x+25,ground-11,2.6,4);
    } else if(type==="honey") {
      ellipse("#4d2b26a0",x,ground,58,8);ellipse("#d88e2c",x,ground-2,55,8);
      ellipse("#ffd37a",x-9,ground-5,31,2.5);
      ellipse("#fff2a1",x+Math.sin(tick*.07)*30,ground-10,4,4);
    } else if(type==="spring") {
      ellipse("#ff9fdb5e",x,ground-10,30,11);round("#eac2f2",x-7,ground-20,14,23,4);
      ellipse(tick<o.ready?"#9858cb":"#dd8bea",x,ground-20,25,10);
      for(let i=-1;i<2;i++) ellipse("#ffecf9",x+i*12,ground-23+i*i*3,3.5,2.5);
    } else {
      round("#30263e",x-28,ground-2,56,7,4);
      if(phase>=88&&phase<117) {
        const color=type==="jet"?"#a5f6ff":"#ffb774";
        ellipse(color,x,ground-4,17,2.5);
      }
      if(phase>=117&&phase<138) {
        const color=type==="jet"?"#75e6ffc4":"#ff955cc4";
        const h=(type==="jet"?87:63)*Math.sin((phase-116)/23*Math.PI);
        shape(color,[[x-28,ground],[x-17,ground-h*.7],[x,ground-h],[x+19,ground-h*.67],[x+27,ground]]);
        ellipse("#fff4db",x,ground-h*.43,6,Math.max(1,h*.38));
      }
    }
  }
}

const bossPatterns = [
  {phases:2, hits:3},
  {phases:2, hits:4},
  {phases:2, hits:5},
  {phases:2, hits:6},
  {phases:3, hits:5}
];
function createBoss() {
  const spec=bossPatterns[stage];
  const per=spec.hits+(mode===2?1:0);
  return {x:finish,y:ground,w:100,h:104,hp:per*spec.phases,max:per*spec.phases,
    per,phase:1,phases:spec.phases,clock:0,hit:0,active:false,
    rest:0,attackX:finish-175};
}
function startBoss() {
  boss.active=true;arenaScore=score;
  for(const p of players) {
    if(!p.life) Object.assign(p,{x:finish-450,y:ground,vy:0});
    p.life=5;
    p.inv=75;
  }
  arcadeAudio.effect("help");
}
function recoverAtArena() {
  arcadeAudio.playMusic();
  const points=arenaScore;
  clearInput();
  if(points===null) {score=levelStartScore;loadLevel();return;}
  score=points;boss=createBoss();state="play";transition=0;hazards=[];shots=[];reviveClock=0;
  players.forEach((p,i)=>Object.assign(p,{x:finish-325+i*55,y:ground,vy:0,life:5,cd:0,ammo:3,shield:0,inv:70}));
  startBoss();$("panel").hidden=true;document.activeElement?.blur();
}
function bossShot(x,y,angle,speed,type,extra={}) {
  hazards.push({x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,life:225,w:25,h:24,type,...extra});
}
function markBossLanding(x,lifetime=30) {
  hazards.push({x,y:ground,w:96,h:48,dx:0,dy:0,life:lifetime+18,wait:lifetime,type:"mark"});
}
function bossAttack(target,t) {
  const type=level().type, phase=boss.phase, direction=target.x<boss.x?-1:1;
  if(type==="oscar" && (t===42||phase===2&&t===83)) {
    bossShot(boss.x,ground-1,direction===1?0:Math.PI,3.5+phase*.4,type,{bounce:phase===2||t===42,dy:-4});
  }
  if(type==="bee" && (t===42||phase===2&&t===90)) {
    const y=boss.y-39, aim=Math.atan2(target.y-20-y,target.x-boss.x);
    for(const spread of (phase===1?[-.17,.20]:[-.32,0,.32])) bossShot(boss.x,y,aim+spread,3.1+phase*.27,type);
  }
  if(type==="cat" && t===37) {
    arcadeAudio.tone(620,.32,.12,"triangle",0,310);markBossLanding(boss.attackX,48);
  }
  if(type==="cat"&&t===87&&phase>=2) {
    for(const dir of [-1,1]) bossShot(boss.attackX,ground,dir===1?0:Math.PI,4.1,type,{life:70,h:19});
  }
  if(type==="dog" && (t===42||phase>=2&&t===76)) {
    arcadeAudio.tone(225,.2,.115,"triangle",0,96);
    for(let n=0;n<phase;n++) bossShot(boss.x,ground,direction===1?0:Math.PI,3.5+n*.58,type,{bounce:true,dy:-3.2-n*1.6,h:22});
  }
  if(type==="king" && (t===42||phase>=2&&t===92)) {
    const y=boss.y-59, aim=Math.atan2(target.y-30-y,target.x-boss.x);
    for(const spread of [-.27,0,.27]) bossShot(boss.x,y,aim+spread,3.5+phase*.25,type);
    if(phase>=2) markBossLanding(clamp(target.x+direction*35,finish-550,finish+155));
  }
}
function updateBoss(front) {
  if(!boss.active && front.x>finish-470) startBoss();
  if(!boss.active||!boss.hp) return;
  if(boss.hit) boss.hit--;
  if(boss.rest) {
    boss.rest--;
    boss.x+=(finish-boss.x)*.09;boss.y+=(ground-boss.y)*.09;
    return;
  }
  const t=boss.clock++%220;
  const type=level().type, tier=boss.phase;
  const target=players.filter(p=>p.life).reduce((a,b)=>Math.abs(a.x-boss.x)<Math.abs(b.x-boss.x)?a:b,front);
  if(t===0) boss.attackX=clamp(target.x+45,finish-390,finish+105);
  const lunge=(t>=40&&t<90)?Math.sin((t-40)/50*Math.PI):0;
  const fly=type==="bee"||type==="king"&&tier===3;
  let x=finish+Math.sin(boss.clock*.035)*35,y=ground;
  if(type==="cat"||type==="dog") x+=(boss.attackX-finish)*lunge;
  if(type==="cat") y-=114*lunge;
  if(type==="dog"&&tier>=2) y-=38*lunge;
  if(fly) y-=t>112?16:43+Math.sin(t*.09)*17;
  if(type==="king"&&tier>=2) x+=Math.sin(t*.043)*48;
  boss.x+=(x-boss.x)*.14;boss.y+=(y-boss.y)*.15;
  bossAttack(target,t);
  for(const p of players) if(overlap(p,boss)) hurt(p);
}
function hitBoss(s) {
  if(!boss.active||!boss.hp||s.life<=0||!projectileHits(s,boss)) return;
  s.life=0;
  if(boss.rest||boss.hit) {
    burst(s.x,s.y,"#8fe7ff",3);
    return;
  }
  boss.hit=15;
  boss.hp--;
  burst(s.x,s.y,"#faf0ae",15);arcadeAudio.effect("pop");
  if(!boss.hp) {
    score+=250;hazards=[];arcadeAudio.effect("win");transition=108;
  } else if(boss.hp%boss.per===0) {
    boss.phase++;boss.rest=48;boss.clock=0;hazards=[];
    for(const p of players) {p.life=Math.min(5,p.life+1);p.inv=95;}
    score+=100;arcadeAudio.effect("help");
  }
}
function advanceHazard(h,living) {
  h.life--;
  if(h.wait>0) {h.wait--;return;}
  h.x+=h.dx;h.y+=h.dy;
  if(h.bounce) {
    h.dy+=.29;
    if(h.y>=ground) {h.y=ground;h.dy=-Math.max(3.4,h.dy*.83);}
  }
  for(const p of living) {
    if(h.life>0&&overlap(h,p)) {
      hurt(p);
      if(h.type!=="mark") h.life=0;
    }
  }
}
function drawHazard(h) {
  if(h.type==="mark") {
    if(h.wait>0) return;
    const color="#ff8069cf";
    ellipse(color,h.x,ground-3,48,8);
    for(let i=-2;i<=2;i++) shape(color,[[h.x+i*17-10,ground],[h.x+i*17,ground-52+Math.abs(i)*13],[h.x+i*17+11,ground]]);
    return;
  }
  const color={oscar:"#df798c",bee:"#e3a444",cat:"#b281e6",dog:"#5faabb",king:"#e27566"}[h.type];
  ellipse(color,h.x,h.y-10,13,13);ellipse("#fff0bb",h.x-3,h.y-13,4,4);
}
