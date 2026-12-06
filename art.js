"use strict";

const visualAssets = {
  worlds: loadImage("assets/worlds.png"),
  heroes: loadImage("assets/quest-hero-animation.png"),
  companions: loadImage("assets/quest-companions.png"),
  runners: loadImage("assets/trail-runners.png"),
  creatures: loadImage("assets/creatures.png"),
  portraits: loadImage("assets/portraits.png")
};

function loadImage(path) {
  const image = new Image();
  image.src = path;
  return image;
}
function ready(image) { return image.complete && image.naturalWidth > 0; }

const worldSlices = [
  [0,0,768,341],[768,0,768,341],[0,342,768,339],
  [768,342,768,339],[0,682,768,342],[768,682,768,342]
];
const creatureSlices = {
  ant:[0,292,242,236], moth:[242,207,239,298], frog:[482,303,242,222],
  spider:[0,948,242,219], bee:[242,866,239,294], cat:[482,802,242,375],
  dog:[0,1632,242,301], oscar:[242,1610,239,336], king:[482,1526,242,475]
};
const foreground = [
  ["#75974c","#44532d","#242c21","#4a6539"],
  ["#d79442","#81502f","#3e2923","#a96e3d"],
  ["#8775bd","#424367","#222437","#574c83"],
  ["#83b0aa","#3b5b61","#203740","#567f7a"],
  ["#cf8062","#5e4c60","#302937","#885955"]
];
function landscape(theme, offset, beach=false, quiet=false) {
  fill(theme.sky,0,0,W,H);
  const image=visualAssets.worlds;
  if(ready(image)) {
    const [sx,sy,sw,sh]=worldSlices[beach?5:stage];
    if(beach) {
      ctx.drawImage(image,sx,sy,sw,sh,0,0,W,H);
      return;
    }
    const span=1240;
    const drift=offset*.27;
    const tile=Math.floor(drift/span);
    let x=-drift%span;
    for(let i=0;x<W;i++,x+=span) {
      ctx.save();
      if((tile+i)%2) {ctx.translate(x+span,0);ctx.scale(-1,1);ctx.drawImage(image,sx,sy,sw,sh,0,0,span,ground+16);}
      else ctx.drawImage(image,sx,sy,sw,sh,x,0,span,ground+16);
      ctx.restore();
    }
  }
  const veil=ctx.createLinearGradient(0,40,0,ground);
  veil.addColorStop(0,"#11172c12");
  veil.addColorStop(.5,quiet?"#11172c3b":"#11172c00");
  veil.addColorStop(1,quiet?"#10182c70":"#10202a4d");
  fill(veil,0,0,W,ground);
  if(stage===3) {
    for(let i=0;i<38;i++) {
      const x=(sample(i)*W+tick*1.5)%W,y=(sample(i,5)*ground+tick*7)%ground;
      shape("#b5f5fb49",[[x,y],[x+1,y],[x-5,y+15],[x-6,y+15]]);
    }
  }
  const [edge,rock,dark,accent]=foreground[stage];
  const strata=ctx.createLinearGradient(0,ground,0,H);
  strata.addColorStop(0,rock);strata.addColorStop(1,dark);
  fill(strata,0,ground,W,H-ground);
  const first=Math.floor(offset/32);
  for(let i=first;i<first+32;i++) {
    const x=i*32-offset,jag=sample(i,stage)*8;
    shape(i%2===0?accent:rock,[[x,ground+2],[x+16,ground+4+jag],[x+28,ground+3],[x+35,ground+17],[x+23,ground+33+jag],[x+6,ground+28]]);
    shape(edge,[[x,ground],[x+12,ground-1-jag],[x+27,ground-1],[x+33,ground+3],[x+20,ground+8],[x+6,ground+6]]);
    for(let row=0;row<3;row++) {
      const y=ground+29+row*24+sample(i,row)*8;
      const inset=sample(i,stage+row+1)*16;
      shape(sample(i,row+5)>.5?accent:dark,[[x+inset-5,y+5],[x+inset,y],[x+inset+19,y-2],[x+inset+27,y+6],[x+inset+13,y+12]]);
      fill("#ffffff19",x+inset,y,13,2);
    }
  }
}

function platformArt(l) {
  const [edge,rock,dark,accent]=foreground[stage];
  shape(dark,[[l.x,l.y],[l.x+l.w,l.y],[l.x+l.w-8,l.y+13],[l.x+l.w-24,l.y+23],[l.x+12,l.y+19]]);
  fill(rock,l.x+2,l.y+3,l.w-5,8);
  for(let x=0;x<l.w-9;x+=18) {
    const height=6+sample(x+l.x)*10;
    shape(accent,[[l.x+x+4,l.y+4],[l.x+x+17,l.y+4],[l.x+x+13,l.y+height],[l.x+x+4,l.y+height]]);
  }
  fill(edge,l.x,l.y,l.w,4);
  fill("#ffffff55",l.x+4,l.y,l.w-7,1);
}

// Idle, two running strides, jump, attack, and crouch. The last value anchors the feet.
const heroFrames = [
  [[143,2,133,356,211],[462,2,225,354,577],[816,4,234,350,941],
    [1156,2,256,270,1290],[1516,9,248,345,1636],[1904,78,192,271,1997]],
  [[148,362,131,360,214],[456,362,221,357,566],[798,365,241,351,920],
    [1159,363,240,280,1287],[1501,370,258,351,1626],[1900,444,185,273,1990]]
];
const runnerFrames = [
  [[208,4,340,506],[936,4,341,507]],
  [[206,515,343,505],[937,517,342,503]]
];
const companionFrames={
  Ellie:[1176,8,170,494], Nate:[177,514,176,506],
  Gloria:[683,515,177,505], Daphne:[1193,516,178,506]
};
const strides=[1,2];
function friendArt(name,x,y) {
  const image=visualAssets.companions;
  if(!ready(image)) return;
  const [sx,sy,w,h]=companionFrames[name],height=97,width=height*w/h;
  const bob=Math.sin(tick*.065+x)*1.2;
  ellipse("#12182870",x,y+1,18,4);
  ctx.drawImage(image,sx,sy,w,h,x-width/2,y-height+bob,width,height);
  label(name,x,y-height-11,"#fff3dc",15);
}
function kid(p, options={}) {
  const crouching=p.crouching&&!p.airborne;
  const image=visualAssets.heroes;
  if(!ready(image)||(p.inv&&Math.floor(p.inv/6)%2)) return;
  const pace=p.pace??Number(!!p.run),moving=pace>.22&&!crouching;
  const stride=Math.floor((p.run||0)/2.2)%strides.length;
  const pose=crouching?5:p.airborne?3:p.flash&&!options.noGear&&(!moving||p.flash>=4)?4:moving?strides[stride]:0;
  const [sx,sy,w,h,anchor]=heroFrames[p.id][pose];
  const scale=(options.scale||1)*(crouching?64:pose===3?79:102)/h;
  const bob=moving&&pose!==3?Math.abs(Math.sin((p.run||0)*1.4))*2:0;
  const flip=p.dir||1;
  ellipse("#090c186d",p.x,p.y+1,20*(options.scale||1),4*(options.scale||1));
  ctx.save();ctx.translate(p.x,p.y-bob);ctx.scale(flip*scale,scale);
  if(options.shadow){ctx.shadowColor="#070d25e6";ctx.shadowBlur=8;ctx.shadowOffsetY=2;}
  ctx.drawImage(image,sx,sy,w,h,sx-anchor,-h,w,h);
  ctx.restore();
  if(options.name) label(heroes[p.id].name,p.x,p.y-h*scale-10,"#fff5da",16);
}

const portraitCells={Nova:0,Pearl:1,Amber:2,Coral:3};
function portraitArt(name,x,y,size) {
  const image=visualAssets.portraits;
  const cell=portraitCells[name.replace("Princess ","")];
  if(cell===undefined||!ready(image)) return;
  const w=image.naturalWidth/3,h=image.naturalHeight/2;
  round("#20172c",x-size/2-3,y-size/2-3,size+6,size+6,size*.22);
  round("#ffd887",x-size/2-2,y-size/2-2,size+4,size+4,size*.2);
  ctx.save();ctx.beginPath();ctx.roundRect(x-size/2,y-size/2,size,size,size*.18);ctx.clip();
  ctx.drawImage(image,(cell%3)*w,Math.floor(cell/3)*h,w,h,x-size/2,y-size/2,size,size);
  ctx.restore();
}

function imageCreature(kind,x,y,width,height,flip=false,hop=0) {
  const image=visualAssets.creatures;
  if(!ready(image)) return;
  const [sx,sy,sw,sh]=creatureSlices[kind];
  const ratio=Math.min(width/sw,height/sh), w=sw*ratio, h=sh*ratio;
  ctx.save();ctx.translate(x,y-hop);ctx.scale(flip?-1:1,1);
  ctx.drawImage(image,sx,sy,sw,sh,-w/2,-h,w,h);
  ctx.restore();
}

function creature(e) {
  const x=e.x,y=e.y;
  ellipse("#10132265",x,y+1,e.kind==="rival"?19:22,4);
  if(e.kind==="rival") {
    const image=visualAssets.runners;
    if(!ready(image)) return;
    const animation=Math.floor(tick/7+e.phase)%2, [sx,sy,w,h]=runnerFrames[e.runner][animation];
    const dir=Math.cos(tick*.041+e.phase)>0?1:-1;
    const height=78, width=height*w/h, bounce=Math.abs(Math.sin(tick*.23+e.phase))*2.4;
    ctx.save();ctx.translate(x,y-bounce);ctx.scale(dir,1);
    ctx.drawImage(image,sx,sy,w,h,-width*.52,-height,width,height);
    ctx.restore();
    return;
  }
  const bob=e.kind==="moth"?Math.sin(tick*.26+e.phase)*3:Math.abs(Math.sin(tick*.26+e.phase))*2;
  imageCreature(e.kind,x,y,50,e.kind==="moth"?49:36,Math.cos(tick*.024+e.phase)>0,bob);
}

function bossArt() {
  if(!boss.active||!boss.hp) return;
  const {x,y}=boss,type=level().type;
  ellipse("#14102172",x,ground+1,53,6);
  ctx.save();
  if(boss.hit%4>1) ctx.globalAlpha=.58;
  if(boss.rest&&boss.rest%8>=4) ctx.globalAlpha=.68;
  imageCreature(type,x,y,type==="king"?153:129,type==="king"?151:132,false,type==="bee"?Math.sin(tick*.22)*2:0);
  ctx.restore();
  const center=clamp(x-camera,105,viewWidth()-105)+camera;
  const top=y-(type==="king"?166:145);
  round("#16152bef",center-91,top-26,182,33,6);
  label(level().boss+" "+boss.phase+"/"+boss.phases,center,top-10,"#fff5d9",14);
  for(let i=0;i<boss.phases;i++) {
    const segment=160/boss.phases, remaining=clamp(boss.hp/boss.per-(boss.phases-i-1),0,1);
    fill("#483045",center-80+i*segment,top-4,segment-3,6);
    fill("#ff9e81",center-80+i*segment,top-4,(segment-3)*remaining,6);
  }
}

function projectileArt(s) {
  const r=s.radius;
  ctx.save();
  ctx.translate(s.x,s.y);
  if(s.bubble) {
    const shell=ctx.createRadialGradient(-r*.38,-r*.48,1,0,0,r);
    shell.addColorStop(0,"#f9e9ffac");shell.addColorStop(.48,"#ad92f234");
    shell.addColorStop(.79,"#45d7f489");shell.addColorStop(.94,"#f5baff");shell.addColorStop(1,"#f4eff6b0");
    ellipse(shell,0,0,r,r);ellipse("#fff8ff",-r*.31,-r*.43,r*.27,r*.15);
    ellipse("#afefff",-Math.sign(s.dx)*(r+4),r*.2,2.5,2.5);
  } else {
    ctx.rotate(Math.atan2(s.dy,s.dx));
    ellipse("#4eaee8ab",-6,0,r+5,r*.58);
    ellipse("#8ff1ff",2,0,r,r*.63);ellipse("#ebffff",4,-2,r*.5,r*.22);
  }
  ctx.restore();
}
