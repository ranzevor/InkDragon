const notes=[146.83,164.81,196,220,246.94,293.66,329.63,392,440,493.88,587.33,659.25,783.99,880,987.77,1174.66];
const phrase=[0,5,7,null,8,7,5,null,2,7,9,10,null,8,5,null,3,5,8,null,7,5,3,null,2,4,5,7,null,4,0,null];
const moonPhrase=[5,null,9,12,11,9,7,null,4,7,10,null,9,7,5,null,2,5,7,9,12,14,12,null,11,9,7,null,4,5,2,null];
export class Music {
  constructor() {
    this.on=true;this.ctx=null;
    this.beat=0;this.next=0;
  }
  unlock() {
    const Engine=window.AudioContext||window.webkitAudioContext;
    if(!Engine||!this.on)return;
    if(!this.ctx){
      const a=this.ctx=new Engine();
      const output=this.gain=a.createGain(),echo=this.echo=a.createDelay();
      const mix=a.createGain(),limiter=a.createDynamicsCompressor();
      echo.delayTime.value=.34;mix.gain.value=.23;
      echo.connect(mix);mix.connect(echo);mix.connect(output);
      output.gain.value=.66;
      output.connect(limiter);limiter.connect(a.destination);
      this.rustle=a.createBuffer(1,a.sampleRate*1.4,a.sampleRate);
      const f=this.rustle.getChannelData(0);
      for(let i=0;i<f.length;i++)f[i]=Math.random()*2-1;
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  }
  setEnabled(on){
    this.on=on;if(on)this.unlock();
    if(this.ctx){
      const a=this.ctx;
      this.gain.gain.setTargetAtTime(on ? .66 : 0,a.currentTime,.025);
      if(on)this.pluck(8,0,.16);
    }
  }
  hold(frozen){
    if(!this.ctx)return;
    if(frozen)this.ctx.suspend().catch(()=>{});
    else if(this.on)this.unlock();
  }
  tone(f,delay,gain,length,tail=.995) {
    if(!this.on||!this.ctx)return;
    const c=this.ctx, start=c.currentTime+delay;
    const osc=c.createOscillator(),v=c.createGain();
    osc.frequency.setValueAtTime(f,start);osc.frequency.exponentialRampToValueAtTime(f*tail,start+length*.7);
    v.gain.setValueAtTime(.0001,start);v.gain.exponentialRampToValueAtTime(gain,start+.009);
    v.gain.exponentialRampToValueAtTime(.0001,start+length);
    osc.connect(v);v.connect(this.gain);v.connect(this.echo);
    osc.start(start);osc.stop(start+length+.02);
  }
  pluck(i,delay=0,gain=.12,duration=1.65) {
    const f=notes[i];
    this.tone(f,delay,gain,duration);
    this.tone(f*2.006,delay,gain*.36,duration*.54);
    this.tone(f*3.01,delay,gain*.12,duration*.32);
    this.tone(f*4.07,delay,gain*.055,.19);
  }
  wind(duration=1.1,volume=.16,low=340) {
    if(!this.on||!this.ctx)return;
    const c=this.ctx,t=c.currentTime,noise=c.createBufferSource(),v=c.createGain(),filter=c.createBiquadFilter();
    noise.buffer=this.rustle;filter.type='bandpass';filter.Q.value=.7;
    filter.frequency.setValueAtTime(low,t);filter.frequency.exponentialRampToValueAtTime(low*3,t+duration*.31);
    filter.frequency.exponentialRampToValueAtTime(low*.7,t+duration);
    v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(volume,t+duration*.2);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
    noise.connect(filter);filter.connect(v);v.connect(this.gain);noise.start(t);noise.stop(t+duration);
  }
  inkNote(pitch){
    const f=notes[7+pitch%5]*(pitch>=5?2:1);
    this.tone(f,0,.145,1.42);
    this.tone(f*2.006,.014,.046,.66);
    this.tone(f*3,.019,.022,.42);
  }
  cue(e) {
    if(!this.on||!this.ctx)return;
    switch(e.type) {
      case 'stage':
        this.beat=e.stage*8;this.next=this.ctx.currentTime+.89;
        this.wind();this.tone(114,0,.195,1.5,.48);
        (e.moon?[12,9,7,5]:[2,5,7]).forEach((n,i)=>this.pluck(n,i*.095,.115));break;
      case 'down':this.wind(.26,.092,1000);break;
      case 'capture':{
        if(e.note!=null){
          const pitch=7+e.note;
          this.pluck(pitch,0,.16,2.5);
          this.tone(notes[pitch]*2,.03,.1,1.3,1);
          break;
        }
        if(e.moon&&e.finale){
          const note=8+e.items[0].id;
          this.inkNote(e.pitch);
          this.pluck(note+3,.12,.09,2.2);
          this.tone(notes[note]*2,.05,.06,1.6);break;
        }
        if(e.pitch!=null)this.inkNote(e.pitch);
        const first=6+Math.min(5,e.chain-1);
        if(e.mirrored)this.pluck(first-5,.05,.11,2.5);
        if(e.pitch==null)this.pluck(first);
        if(e.units>1)this.pluck(first+2,.11,.068);
        this.wind(.49,.12,1600);
        break;
      }
      case 'penalty':this.tone(132,0,.19,.98,.29);this.tone(179,.08,.13,.82,.34);this.wind(.62,.3,255);break;
      case 'unlock':case 'pass':
        [5,8,10,12].forEach((n,i)=>this.pluck(n,.12*i,.14));break;
      case 'dawn':
        this.wind(1.35,.31,228);
        (e.moon?[12,9,7,5,2,5,7,9,11,12,14,15]:[0,2,5,7,8,10,12,13,10,8,12,13,14,15])
          .forEach((n,i)=>this.pluck(n,i*.224,.129,2.4));
        this.tone(81,e.moon?2.75:3.18,.28,2.35,.76);
        (e.moon?[2,7,9,12,14]:[0,5,7,10,12]).forEach((n,i)=>this.pluck(n,(e.moon?2.8:3.23)+i*.103,.17,3.7));break;
      case 'lost':this.pluck(3,0);this.pluck(0,.14);this.wind(.88,.22,180);break;
    }
  }
  tick(level,moon=false) {
    if(!this.on||!this.ctx||this.ctx.state!=='running'||level.form==='melody')return;
    const now=this.ctx.currentTime;
    if(now>=this.next){
      const melody=moon?moonPhrase:phrase;
      const n=melody[this.beat++%melody.length];
      if(n!==null)this.pluck(n,0,.057,2.3);
      if(this.beat%8===1)this.tone(notes[n||0]/2,0,.086,4.25);
      if(level.finale&&this.beat%2)this.tone(97,0,.11,.66,.43);
      this.next=now+level.beat;
    }
  }
}
