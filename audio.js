"use strict";

const arcadeAudio = (() => {
  const track = new Audio("assets/seaside-groove.mp3");
  track.loop=true;track.preload="auto";track.volume=.49;
  let context, master, noise;
  let enabled=true, playing=false;
  function wake() {
    if (!window.AudioContext) return;
    if (!context) {
      context=new AudioContext();
      master=context.createGain();
      master.gain.value=enabled?.31:0;
      master.connect(context.destination);
      noise=context.createBuffer(1,context.sampleRate/4,context.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    }
    if(context.state==="suspended") context.resume().catch(()=>{});
  }
  function playMusic() {
    playing=true;
    if(enabled&&track.paused) track.play().catch(()=>{});
  }
  function pauseMusic() {
    playing=false;track.pause();
  }
  function mute(off) {
    enabled=!off;
    if(context) master.gain.setTargetAtTime(enabled?.31:0,context.currentTime,.025);
    if(!enabled) track.pause();
    else if(playing) playMusic();
  }
  function tone(freq,length=.14,volume=.055,type="sine",delay=0,end=freq) {
    if(!context||!enabled) return;
    const time=context.currentTime+delay, osc=context.createOscillator(), amp=context.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,time);
    if(end!==freq) osc.frequency.exponentialRampToValueAtTime(end,time+length*.82);
    amp.gain.setValueAtTime(.001,time);
    amp.gain.exponentialRampToValueAtTime(volume,time+.01);
    amp.gain.exponentialRampToValueAtTime(.001,time+length);
    osc.connect(amp);amp.connect(master);osc.start(time);osc.stop(time+length+.01);
  }
  function texture(length,level,frequency,delay=0) {
    if(!context||!enabled) return;
    const time=context.currentTime+delay,source=context.createBufferSource();
    const filter=context.createBiquadFilter(),amp=context.createGain();
    filter.type="bandpass";filter.frequency.value=frequency;filter.Q.value=.9;
    source.buffer=noise;
    amp.gain.setValueAtTime(level,time);amp.gain.exponentialRampToValueAtTime(.001,time+length);
    source.connect(filter);filter.connect(amp);amp.connect(master);
    source.start(time);source.stop(time+length+.01);
  }
  function bells(notes,spacing) {
    notes.forEach((frequency,i)=>{
      tone(frequency,.26,.18,"sine",i*spacing);
      tone(2*frequency,.11,.045,"sine",i*spacing);
    });
  }
  function effect(name) {
    switch(name) {
      case "bubble": tone(245,.095,.21,"sine",0,650);tone(590,.12,.09,"sine",.04,970);break;
      case "water": texture(.12,.43,1770);tone(410,.1,.10,"sine",0,155);break;
      case "pop": texture(.075,.24,1160);tone(320,.13,.23,"sine",0,130);break;
      case "jump": tone(218,.15,.24,"sine",0,500);texture(.08,.14,990);break;
      case "coin": bells([784,1175],.052);break;
      case "ouch": tone(129,.24,.23,"sine",0,67);texture(.12,.18,650);break;
      case "open": bells([660,990],.06);break;
      case "win": bells([392,494,587,784,988],.11);break;
      case "help": bells([523,698,880],.075);break;
    }
  }
  return {wake,mute,tone,playMusic,pauseMusic,effect};
})();
