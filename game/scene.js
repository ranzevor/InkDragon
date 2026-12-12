import {challengeRound} from './challenge.js';
import {TAU,clamp} from './rules.js';
import {rng,disc,line,halo,flare,motes,guideRing,koi,whirl} from './ink.js';
import {dragon,welcomeDragon,flight} from './dragon.js';
import {mirrorPath,reflected} from './moon.js';
import {moonSky,moonObjects,moonEnding,moonTarget,rise} from './moonlight.js';
import {ornaments} from './ornaments.js';

const {sin,cos,PI}=Math;
const face='"Kaiti SC",STKaiti,KaiTi,"Noto Serif CJK SC",serif';
function text(c,message,p,size,color,night=false) {
  c.save();
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font='bold '+size+'px '+face;
  c.lineWidth=size*.15;c.lineJoin='round';
  c.strokeStyle=night?'#142233be':'#fff4dda8';c.strokeText(message,p.x,p.y);
  c.fillText(message,p.x,p.y);
  c.restore();
}

function redSun(c,p,r,t,opacity) {
  c.save();c.translate(p.x,p.y);c.globalAlpha*=opacity;
  const g=c.createLinearGradient(0,-r,0,r);
  g.addColorStop(0,'#e3411c');g.addColorStop(.65,'#dc4c23');g.addColorStop(1,'#da572524');
  disc(c,0,0,r,g);
  c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
  const rand=rng(59);
  c.fillStyle='#ffd6929a';
  for(let i=0;i<130;i++)c.fillRect((rand()*2-1)*r,(rand()*2-1)*r,.5+rand()*1.65,.6+rand()*1.32);
  c.fillStyle='#fff3dabc';
  for(let i=0;i<20;i++){
    const dx=sin(i*8+t*.18)*r,dy=sin(i*6+1)*r*.6+r*.46;
    c.beginPath();c.ellipse(dx,dy,rand()*r*1.5,rand()*r*.034,0,0,TAU);c.fill();
  }
  c.restore();
}

function eclipse(c,p,r,t,lit,unlocked) {
  c.save();c.translate(p.x,p.y);
  const glow=unlocked?'#ffd468':'#ff7932';
  halo(c,0,0,r*2.4,unlocked?'#ffd46ab3':'#f856298a','#ff6f3700');
  c.save();c.rotate(t*.13);
  for(let i=0;i<139;i++){
    c.rotate(TAU/139);
    c.globalAlpha=.16+.18*(1+cos(i*3+t*4));
    c.beginPath();c.strokeStyle=glow;c.lineWidth=1.2;
    c.moveTo(0,r*.93);c.quadraticCurveTo(-2,r*1.2,7,r*(1.12+.27*sin(t*3+i*19)**4));c.stroke();
  }
  c.restore();
  c.shadowColor=glow;c.shadowBlur=12;
  disc(c,0,0,r*1.035,glow);
  disc(c,0,0,r*1.016,'#fff1b3');
  c.shadowBlur=0;
  const fill=c.createRadialGradient(-r*.05,r*.25,r*.1,0,0,r);
  fill.addColorStop(0,'#0a111e');fill.addColorStop(.85,'#130f1c');fill.addColorStop(1,'#421f27');
  disc(c,0,0,r,fill);
  if(unlocked) {
    const rr=r*(.09+.03*sin(t*5));
    halo(c,0,0,r,'#ffb443b0','#ff981500');
    flare(c,0,0,rr*3);disc(c,0,0,rr,'#ffdf75');
  } else {
    for(let i=0;i<3;i++){
      const x=(i-1)*r*.44;
      if(lit>i)halo(c,x,0,25,'#ffb640b0','#ffab3000');
      c.save();c.translate(x,0);c.rotate(PI/4);
      c.lineWidth=1.8;c.strokeStyle='#bf8c50';
      c.strokeRect(-5,-5,10,10);
      if(lit>i){c.fillStyle='#ffdc69';c.fillRect(-5,-5,10,10)}
      c.restore();
    }
  }
  c.restore();
}

function flock(c,w,h,t) {
  c.save();c.strokeStyle='#2d2a28ac';c.lineCap='round';
  const v=(t*16+w*.3)%(w+320)-100;
  for(let i=0;i<9;i++){
    const x=v-i*18,y=h*.28+sin(i*1.73)*18-35*sin(t*.24+i*.3);
    const flap=sin(t*4+i*1.8)*3;
    c.lineWidth=1.25;
    c.beginPath();c.moveTo(x-6,y-flap);c.quadraticCurveTo(x-1,y-2,x,y+1.5);
    c.quadraticCurveTo(x+2,y-2,x+6,y-flap);c.stroke();
  }
  c.restore();
}

export class Scene {
  constructor(canvas,img,reduced,valley) {
    this.el=canvas;this.c=canvas.getContext('2d');this.img=img;
    this.reduced=reduced;this.t=0;this.rand=rng(192);this.valley=valley;
    this.dust=Array.from({length:145},(_,i)=>({x:this.rand(),y:this.rand(),z:this.rand(),p:this.rand()*TAU,special:i%13===0}));
    this.clear();
  }
  clear() {
    this.fx=[];this.sparks=[];this.ripples=[];this.notice=[];this.keys=null;this.cinema=[];this.lastInk=null;this.broken=false;
  }
  resize(w,h,scale) {
    this.w=w;this.h=h;
    const density=Math.min(2,window.devicePixelRatio||1,Math.sqrt(4100000/(w*h*scale*scale)));
    this.el.width=Math.round(w*scale*density);this.el.height=Math.round(h*scale*density);
    this.c.setTransform(this.el.width/w,0,0,this.el.height/h,0,0);
    this.c.lineJoin='round';this.c.lineCap='round';
    this.fx=[];this.sparks=[];this.ripples=[];this.notice=[];
  }
  ripple(p,good=true,r=110) {
    this.ripples.push({x:p.x,y:p.y,age:0,life:.78,r,good});
  }
  burst(p,n,tone='gold',force=1) {
    const rand=this.rand;
    for(let i=0;i<(this.reduced?Math.ceil(n/4):n);i++){
      const a=rand()*TAU,k=(42+rand()**2*300)*force;
      this.sparks.push({x:p.x,y:p.y,vx:k*cos(a),vy:k*sin(a),tone,
        age:0,life:.35+rand()*.82,size:(rand()**2*3.58+.67)*Math.min(1.6,force),spin:rand()*8});
    }
    if(this.sparks.length>620)this.sparks.splice(0,this.sparks.length-620);
  }
  notify(p,label,kind='score',duration=1.15) {
    const margin=Math.min(this.w/2,Math.max(94,label.length*16));
    this.notice.push({x:clamp(p.x,margin,this.w-margin),y:clamp(p.y,160,this.h-40),label,kind,age:0,life:duration});
  }
  effect(e,g) {
    switch(e.type){
      case 'stage':this.clear();break;
      case 'down':this.ripple(e.p,false,48);this.lastInk=e.p;break;
      case 'fade':this.fx.push({path:e.path,mode:'fade',age:0,life:.38});break;
      case 'capture':{
        const xp=e.units;
        this.fx.push({mode:'gold',path:e.path,age:0,life:1.32});
        if(e.mirrored)this.fx.push({mode:'jade',path:mirrorPath(e.path,this.w),age:0,life:1.32});
        for(const a of e.items) {
          if(a.kind==='lamp')this.fx.push({mode:'lift',item:a,age:0,life:1.46});
          this.ripple(a);this.burst(a,51);this.burst(a,12,'red',.74);
        }
        this.notify(e.center,(xp>1?xp+' '+e.measure+'  ':'')+'+'+e.points);
        break;
      }
      case 'penalty':
        this.fx.push({mode:'bad',path:e.path,age:0,life:.57});
        if(g.mirrored)this.fx.push({mode:'bad',path:mirrorPath(e.path,this.w),age:0,life:.57});
        this.burst(e.center,34,'ink');this.burst(e.center,16,'red');
        this.notify(e.items[0],e.practice?'避开墨涡':'墨涡  −3 秒','bad');break;
      case 'miss':
        this.fx.push({mode:'miss',path:e.path,age:0,life:.48});
        if(e.message)this.notify(e.center,e.message,'bad');
        break;
      case 'unlock':this.burst(g.center,110);this.ripple(g.center,true,260);break;
      case 'dawn':
        this.burst(g.center,100);
        // Space the returning dragons across the whole journey, including the final stroke.
        this.cinema=Array.from({length:Math.min(20,g.history.length)},(_,i)=>{
          const u=i/Math.max(1,Math.min(20,g.history.length)-1);
          const index=Math.round(u*(g.history.length-1));
          return {path:g.history[index],mirrored:g.mirroredStrokes.has(index),delay:u*1.52};
        });
        break;
    }
  }
  update(dt,g){
    this.t+=dt;
    for(const f of this.fx)f.age+=dt;
    this.fx=this.fx.filter(f=>f.age<f.life);
    for(const arr of [this.ripples,this.notice]){
      for(let i=arr.length-1;i>=0;i--) {
        arr[i].age+=dt;
        if(arr[i].age>=arr[i].life)arr.splice(i,1);
      }
    }
    for(let i=this.sparks.length-1;i>=0;i--) {
      const a=this.sparks[i];a.age+=dt;
      if(a.age>=a.life){this.sparks.splice(i,1);continue}
      a.x+=a.vx*dt;a.y+=a.vy*dt;
      a.vx*=Math.exp(-dt*2.3);a.vy*=Math.exp(-dt*2.3);a.vy+=48*dt;
    }
    if(g.drawing&&g.trail.length>2){
      const edge=g.trail.at(-1);
      if(this.lastInk && Math.hypot(this.lastInk.x-edge.x,this.lastInk.y-edge.y)>16){
        this.burst(this.lastInk,2,g.night?'gold':'ink',.4);
        if(this.rand()>.6)this.burst(edge,1,'gold',.54);
        this.lastInk=edge;
      }
    }
    if(g.phase==='dawn'&&g.phaseTime>=(g.moon?2.8:3.23)&&!this.broken){
      this.broken=true;this.burst(g.center,332,'gold',3.8);this.ripple(g.center,true,this.w);
    }else if(g.phase!=='dawn')this.broken=false;
  }
  skyTarget(g) {
    if(g.moon)return moonTarget(g);
    return g.eclipse?g.center:{x:this.w*.754,y:this.h*(g.level.form?.147:.216)};
  }
  background(g) {
    const {w,h,c,t}=this;
    if(g.moon){moonSky(this,g);return}
    if(!g.eclipse){
      redSun(c,this.skyTarget(g),g.unit*(g.level.form?.079:.119),t,g.stage===0?.52:.86);
      flock(c,w,h,t);
    }else if(g.phase!=='dawn'||g.phaseTime<3.27){
      eclipse(c,g.center,g.sunRadius,t,g.progress,g.unlocked);
      if(g.unlocked && g.phase==='active' && !g.drawing) guideRing(c,g.center,g.sunRadius*1.48,t,true);
    }
    motes(c,w,h,t,this.dust,false,g.eclipse,this.reduced);
  }
  traces(g) {
    const {c,t}=this;
    for(const f of this.fx){
      const u=f.age/f.life;
      if(f.mode==='lift'){rise(c,f.item,u,t);continue}
      c.save();c.globalAlpha=1-u;
      if(f.mode==='fade') {
        line(c,f.path,'#161c2270',10*(1-u));line(c,f.path,'#d49f4e',1.5);
      }else{
        const jade=f.mode==='jade',good=f.mode==='gold'||jade,bad=f.mode==='bad';
        const color=jade?'#8bfff5':good?'#ffba2c':bad?'#b92314':'#625648';
        c.fillStyle=jade?'#33e5da40':good?'#ffbe4144':bad?'#ac150833':'#2a221216';
        line(c,f.path,color,good?5:2,true);c.fill();
        if(good){
          line(c,f.path,'#fffbc9',2,true);
          c.globalAlpha=Math.min(1,(1-u)*2);
          const path=flight(f.path,this.skyTarget(g),u*2.78);
          dragon(c,this.img,path,t,{scale:.68,light:true,jade,ghost:true});
        }
      }
      c.restore();
    }
    for(const v of this.ripples){
      const u=v.age/v.life;
      c.save();c.globalAlpha=(1-u)*.89;
      c.strokeStyle=v.good?'#e3a340':'#664a31';
      c.lineWidth=2.3-u*1.6;
      c.beginPath();c.arc(v.x,v.y,v.r*Math.sqrt(u),0,TAU);c.stroke();
      c.globalAlpha*=.56;
      c.beginPath();c.arc(v.x,v.y,v.r*Math.sqrt(u)*.8,0,TAU);c.stroke();c.restore();
    }
  }
  particles() {
    const c=this.c;
    c.save();
    for(const a of this.sparks) {
      const k=1-a.age/a.life,r=a.size;
      c.globalAlpha=clamp(k*1.62,0,1);
      const color=a.tone==='red'?'#db3a16':a.tone==='ink'?'#1c1c20':a.spin>4?'#ffc431':'#de8c19';
      c.beginPath();c.moveTo(a.x,a.y);
      c.lineTo(a.x-a.vx*.054-r*cos(a.spin+a.age*8),a.y-a.vy*.054-r*sin(a.spin+a.age*8));
      c.strokeStyle=color;c.lineWidth=Math.max(.5,k*r*1.4);c.stroke();
      if(a.tone==='gold'&&a.spin<2)flare(c,a.x,a.y,r*3.5);
    }
    c.restore();
  }
  caption(g) {
    const {c}=this;
    for(const n of this.notice){
      const u=n.age/n.life;
      c.save();c.globalAlpha=clamp((1-u)*2.1,0,1);
      const color=n.kind==='bad'?(g.night?'#ff9973':'#a82412'):(g.night?'#ffdc75':'#9c381b');
      text(c,n.label,{x:n.x,y:n.y-15-Math.sqrt(u)*63},(n.label.length>9?29:36)+sin(u*PI)*3,color,g.night);
      c.restore();
    }
  }
  drawEnding(g) {
    const {c,t,w,h}=this, age=g.phaseTime,p=g.center;
    if(age<3.65) {
      for(const echo of this.cinema) {
        const u=(age-echo.delay)*1.15;
        if(u<0||u>2.83) continue;
        const pts=flight(echo.path,{x:.5,y:.495},u,60).map(a=>({x:a.x*w,y:a.y*h}));
        if(!pts.length)continue;
        c.save();
        c.globalAlpha=clamp((2.57-u)*1.35,0,.94);
        line(c,pts,'#ffb52b27',26);
        dragon(c,this.img,pts,t,{scale:.56,light:true,ghost:true});c.restore();
      }
      c.save();c.translate(p.x,p.y);
      for(let i=0;i<5;i++){
        c.rotate(TAU/5);c.strokeStyle='#ffb44764';c.lineWidth=1.9;
        const radius=g.sunRadius*(2.45-.43*age);
        c.beginPath();c.arc(0,0,radius,age*3+i*.02,age*3+.46);c.stroke();
      }
      c.restore();
      halo(c,p.x,p.y,g.sunRadius*(1+age*.8),'#ffca5055','#ffbf2000');
    }
    if(age>3.11){
      const k=clamp((age-3.11)/.54,0,1);
      c.save();c.globalAlpha=k;
      const r=Math.hypot(w,h)*.57;
      halo(c,p.x,p.y,r*k,'#fffadc','#ffc24500');
      c.globalAlpha*=.94;c.fillStyle='#fff3d4';
      c.beginPath();c.arc(p.x,p.y,r*k*k,0,TAU);c.fill();
      c.restore();
      if(k>=.98){
        c.save();
        const fade=clamp((age-3.6)*1.48,0,1);
        c.globalAlpha=fade;
        if(this.valley?.naturalWidth) c.drawImage(this.valley,0,0,w,h);
        const light=c.createRadialGradient(p.x,p.y,1,p.x,p.y,g.unit*.7);
        light.addColorStop(0,'#ffe9aa');light.addColorStop(.42,'#ffdc813d');light.addColorStop(1,'#e48a2800');
        c.fillStyle=light;c.fillRect(0,0,w,h);
        c.save();c.translate(p.x,p.y);c.rotate(age*.12);
        const beam=c.createLinearGradient(0,0,0,-g.unit*.82);
        beam.addColorStop(0,'#fffacd98');beam.addColorStop(1,'#fff3aa00');
        c.fillStyle=beam;
        for(let i=0;i<22;i++) {
          c.rotate(TAU/22);c.beginPath();c.moveTo(0,0);
          c.lineTo(g.unit*(.025+.11*sin(i*31)**2),-g.unit*.82);
          c.lineTo(-g.unit*.024,-g.unit*.82);c.fill();
        }
        c.restore();
        redSun(c,p,g.unit*.196,t,fade);
        flock(c,w,h,age*2.6);
        motes(c,w,h,t*2,this.dust,true,false,this.reduced);
        const path=[];
        for(let i=0;i<146;i++){
          const u=i/145;
          const a=(age-3.72)*2.26-(1-u)*5.07-.84;
          const radius=g.unit*(.261+.072*(1-u)+.019*sin(a*3.1+age));
          path.push({x:p.x+radius*cos(a)*1.22,y:p.y+radius*sin(a)});
        }
        c.globalAlpha=clamp((age-3.68)*3,0,1);
        dragon(c,this.img,path,t,{scale:1.62,light:true});
        c.restore();
      }
    }
  }
  draw(g,home) {
    const {c,t,w,h}=this;
    c.clearRect(0,0,w,h);
    if(home){
      motes(c,w,h,t,this.dust,true,false,this.reduced);
      return;
    }
    this.background(g);
    if(g.phase==='ready'&&g.stage===0&&!g.moon){
      const r=g.unit*.148;
      guideRing(c,g.center,r,t);
      welcomeDragon(c,this.img,g.center,r,t);
    }
    if(g.level.form)ornaments(this,g);
    else if(g.moon)moonObjects(this,g);
    else for(const a of g.items) {
      const k=g.elapsed===0?1:clamp(a.age*4+.38,.48,1);
      if(a.kind==='vortex')whirl(c,a,t,g.eclipse);
      else koi(c,a,t,k*(a.kind==='gold'?1.33:1.12));
    }
    this.traces(g);
    if(g.drawing){
      if(g.mirrored)dragon(c,this.img,mirrorPath(g.trail,w),t,{light:true,jade:true,scale:.87});
      dragon(c,this.img,g.trail,t,{light:g.night,scale:.96,skin:g.skin});
    }
    if(this.keys&&!g.drawing&&g.canDraw) {
      if(g.mirrored)disc(c,reflected(this.keys,w).x,this.keys.y,7,'#8afff4');
      disc(c,this.keys.x,this.keys.y,7,g.night?'#ffdd71':'#b92612');
      disc(c,this.keys.x,this.keys.y,3,'#fff3d3');
    }
    if(g.phase==='dawn') g.moon?moonEnding(this,g):this.drawEnding(g);
    this.particles();
    this.caption(g);
    if(g.phase==='passing'||g.phase==='lost'){
      const u=g.phaseTime/(g.phase==='lost'?1.18:1.55);
      c.save();c.globalAlpha=clamp((u-.12)*4,0,1);
      c.fillStyle=g.night?'#081223d4':'#fff2dbd5';c.fillRect(0,0,w,h);
      const msg=g.phase==='lost'?'时辰已尽':g.level.title+' · 卷成';
      text(c,msg,g.center,55,g.night?'#fff3cb':'#282321',g.night);
      if(g.phase==='passing'){
        text(c,g.practice?'研习完成':'卷成加分  +'+g.passBonus,{x:w/2,y:h*.495+70},27,g.night?'#abf5f5':'#a32815',g.night);
        if(!g.practice&&g.challenge!=='daily'){
          const next=g.challenge?challengeRound(g.challenge,g.day,g.round+1).level:g.levels[g.stage+1];
          text(c,'下一卷 · '+next.title,{x:w/2,y:h*.495-78},27,g.night?'#c5ecec':'#674832',g.night);
        }
      }
      c.restore();
    }
  }
}

export function drawDemo(canvas,img,t){
  const c=canvas.getContext('2d'),u=(t%3.75)/3.75;
  const center={x:330,y:119},path=[];
  c.clearRect(0,0,660,236);
  const last=clamp(u*1.48,0,1);
  c.save();c.translate(center.x,center.y);c.scale(1.4,.77);
  guideRing(c,{x:0,y:0},109,t);c.restore();
  koi(c,{...center,angle:-.45,seed:0},t,1.54);
  for(let i=0;i<=last*100;i++){
    const a=i/100*TAU-PI*.74;
    path.push({x:center.x+153*cos(a),y:center.y+84*sin(a)});
  }
  c.save();
  c.globalAlpha=Math.min(1,(1-u)*4);
  dragon(c,img,path,t,{scale:.74,light:last===1});
  if(last===1){line(c,path,'#ffd075',8,true);flare(c,330,119,47)}
  c.restore();
}
