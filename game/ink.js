import {TAU,clamp} from './rules.js';

const {sin,cos,PI}=Math;
export function rng(seed) {
  let n=seed;
  return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296};
}
export function disc(c,x,y,r,color) {
  c.fillStyle=color;
  c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
export function line(c,path,color,width,close=false) {
  if(path.length<2) return;
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(path[0].x,path[0].y);
  for(let i=1;i<path.length;i++) c.lineTo(path[i].x,path[i].y);
  if(close)c.closePath();
  c.stroke();
}
export function halo(c,x,y,r,inner,outer) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,inner);g.addColorStop(1,outer);
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
export function flare(c,x,y,r,alpha=1) {
  c.save();c.translate(x,y);c.globalAlpha*=alpha;
  c.fillStyle='#fffbd3';
  c.beginPath();c.moveTo(0,-r);c.quadraticCurveTo(1,0,r*.65,0);c.quadraticCurveTo(1,0,0,r);
  c.quadraticCurveTo(-1,0,-r*.65,0);c.quadraticCurveTo(-1,0,0,-r);c.fill();
  c.restore();
}
export function paintButton(el) {
  const img=document.createElement('canvas');
  img.width=840;img.height=232;el.prepend(img);
  const c=img.getContext('2d'),rand=rng(1227);
  const g=c.createLinearGradient(0,0,730,128);
  const cool=el.classList.contains('jade');
  g.addColorStop(0,cool?'#102b36':'#b12313');g.addColorStop(.48,cool?'#215266':'#ce2d17');g.addColorStop(1,cool?'#102836':'#ab2312');
  function brush(y,width,alpha) {
    const v=sin(y/58)*12;
    let x=52+rand()*76+v,z=798-rand()*55+v;
    if(y<35||y>198){x+=rand()*112;z-=rand()*135}
    c.globalAlpha=alpha;
    c.strokeStyle=g;c.lineWidth=width;c.beginPath();c.moveTo(x,y+7);
    c.bezierCurveTo(320,y-3,490,y-4,z,y-7);c.stroke();
  }
  c.lineCap='butt';
  for(let i=0;i<50;i++) brush(26+rand()*183,rand()*7+1,.35+rand()*.51);
  for(let i=37;i<199;i+=1.4)brush(i,6+rand()*6,.88+rand()*.12);
  for(let i=0;i<250;i++) {
    const y=20+rand()*193,x=rand()<.5 ? 20+rand()*163 : 655+rand()*155;
    c.globalAlpha=rand()*.63;
    const w=rand()*40;
    c.fillStyle=cool?'#214555':'#bd2c17';c.fillRect(x,y,w,.65+rand()*2);
  }
  for(let i=0;i<840;i++) {
    c.globalAlpha=.08+rand()*.2;
    disc(c,120+rand()*606,34+rand()*157,.2+rand()*1.35,rand()>.4?(cool?'#051e26':'#641209'):'#fff5ba');
  }
  for(let i=0;i<68;i++){
    const x=rand()<.5 ? 21+rand()*101 : 728+rand()*99;
    c.globalAlpha=.82*rand();disc(c,x,26+rand()*175,.6+rand()**3*5,cool?'#193b4a':'#ae1f10');
  }
  c.globalAlpha=.93;
  for(const x of (el.querySelector('svg')?[]:[160,680])){
    c.fillStyle='#f7d097';c.save();c.translate(x,116);c.rotate(PI/4);c.fillRect(-6,-6,12,12);c.restore();
  }
}

export function motes(c,w,h,t,particles,cover,night,reduced) {
  c.save();
  for(const a of particles){
    const f=1+a.z;
    const x=(a.x*w+(reduced?0:t*(7+10*a.z)+sin(a.p+t*.65)*12))%(w+40)-20;
    const y=(a.y*h+(reduced?0:t*(9+6*a.z)+20*sin(a.p+t*.5)))%(h+50)-22;
    const b=.53+.45*sin(t*1.35+a.p);
    if(a.special && cover) {
      c.save();c.translate(x,y);c.rotate(a.p+t*.68);
      c.scale(f*(.63+sin(t*1.2+a.p)*.34),f*.7);
      c.globalAlpha=.36+.43*a.z;
      c.fillStyle=a.z>.44?'#bf3116':'#d56a2c';
      c.beginPath();c.moveTo(-5,0);c.quadraticCurveTo(-1,-4,7,-1);
      c.quadraticCurveTo(0,4,-5,0);c.fill();c.restore();
    } else {
      c.globalAlpha=night?.85:cover?.73:.34;
      c.globalAlpha*=b;
      disc(c,x,y,.65+1.27*a.z,night||cover&&x>w*.55?'#ffd586':'#b87e35');
      if(a.z>.72&&b>.65)flare(c,x,y,5.5*f*b);
    }
  }
  c.restore();
}

export function guideRing(c,p,r,t,night=false) {
  c.save();c.translate(p.x,p.y);
  c.rotate(t*.22);c.lineWidth=1.55;c.strokeStyle=night?'#fff2a8bb':'#9c392d99';
  c.setLineDash([7,8]);c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.setLineDash([]);
  const a=t*2.05;
  for(let i=0;i<24;i++) {
    c.globalAlpha=(1-i/24)*.73;
    disc(c,cos(a-i*.031)*r,sin(a-i*.031)*r,4-i*.119,night?'#ffe992':'#bf3016');
  }
  c.restore();
}

function fin(c,x,y,s,roll,color,highlight) {
  c.save();c.translate(x,y);c.scale(1,s);c.rotate(roll);
  c.beginPath();c.moveTo(1,0);c.bezierCurveTo(6,14,-7,17,-18,19);c.bezierCurveTo(-10,14,-14,2,-5,-1);
  c.fillStyle=color;c.fill();
  c.strokeStyle=highlight;c.lineWidth=.75;
  for(let i=0;i<3;i++){
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(1-4*i,10,-13+i*5,17-i*2);c.stroke();
  }
  c.restore();
}

export function koi(c,a,t,scale=1) {
  const silver=a.kind==='silver',gold=a.kind==='gold'||silver, phase=t*4.65+a.seed;
  const bright=silver?'#e5fffa':gold?'#fff789':'#ff631f',deep=silver?'#299896':gold?'#df680b':'#bd1a0c',pale=gold?'#fffbe0':'#fff4ce';
  c.save();c.translate(a.x,a.y);
  c.rotate(a.angle+.045*sin(phase));
  c.scale(scale,scale);
  if(gold) halo(c,0,0,56,silver?'#71f6ff99':'#ffac3899',silver?'#4feadd00':'#ff9d1500');
  const sway=sin(phase)*8, tail=sin(phase-1.34)*15;
  // A forked, translucent caudal fin driven out of phase with the body.
  c.save();c.translate(-15,sway*.48);c.rotate(-sway*.046);
  for(const s of [-1,1]){
    c.save();c.scale(1,s);
    const t1=tail*s;
    const g=c.createLinearGradient(0,0,-45,10);
    g.addColorStop(0,bright);g.addColorStop(.43,silver?'#68e6e5da':gold?'#ffc53ad9':'#f54614ba');g.addColorStop(1,silver?'#bbfff845':gold?'#fffba142':'#e83d1c12');
    c.fillStyle=g;c.beginPath();c.moveTo(3,1);
    c.bezierCurveTo(-10,-2,-13,24+t1*.55,-48,15+t1);
    c.bezierCurveTo(-26,14+t1,-21,-5+t1*.55,3,-2);c.fill();
    c.lineWidth=.8;
    for(let i=0;i<4;i++){
      c.strokeStyle=i%2? (gold?'#fff6bbad':'#ffddaaa6') : (gold?'#ffd45ccc':'#d9472590');
      c.beginPath();c.moveTo(2,1);
      c.bezierCurveTo(-12,i*2,-18,10+i*4+t1*.45,-45+i*3,15+t1);
      c.stroke();
    }
    c.restore();
  }
  c.restore();
  for(const s of [1,-1]) fin(c,8,s*6,s,sin(phase-.7)*.24, silver?'#65eaedca':gold?'#ffc52ebd':'#f04118af',pale);
  const body=c.createLinearGradient(-2,-10,3,11);
  body.addColorStop(0,deep);body.addColorStop(.28,bright);body.addColorStop(.5,silver?'#9cfff2':gold?'#ffca26':'#fa3711');
  body.addColorStop(.88,deep);body.addColorStop(1,silver?'#72ebeb':gold?'#ee9f0f':'#fb5524');
  c.beginPath();c.moveTo(25,0);c.bezierCurveTo(25,-7,14,-12,1,-9);
  c.bezierCurveTo(-12,-7,-16,sway-1,-25,sway+1);
  c.bezierCurveTo(-16,sway+1,-12,7,1,9);c.bezierCurveTo(14,12,25,7,25,0);
  c.fillStyle=body;c.fill();c.lineWidth=.9;c.strokeStyle=gold?'#ffffb4':'#b8210d';c.stroke();
  c.fillStyle=pale;
  c.beginPath();c.moveTo(12,-8.4);c.quadraticCurveTo(2,-5,8,-1);c.quadraticCurveTo(10,4,14,8.2);
  c.lineTo(8,9);c.quadraticCurveTo(9,5,3,5);c.quadraticCurveTo(-1,2,4,0);c.lineTo(3,-9);c.fill();
  c.beginPath();c.moveTo(-5,-7);c.quadraticCurveTo(-1,-3,-7,0);c.lineTo(-6,7);c.lineTo(-11,4+sway*.22);c.lineTo(-9,-5+sway*.2);c.fill();
  c.strokeStyle='#ffde8cce';c.lineWidth=.9;
  for(let i=-1;i<2;i++)for(let j=0;j<4;j++){
    c.beginPath();c.arc(-10+j*4+Math.abs(i)*1.4,i*3.2,2.5,PI*.6,PI*1.4);c.stroke();
  }
  for(const s of [1,-1]){
    disc(c,18,6*s,1.8,'#ffdb7f');disc(c,18.3,6*s,1.15,'#260e0a');
    c.strokeStyle=gold?'#ffdb73':'#be482a';c.lineWidth=.7;
    c.beginPath();c.moveTo(24,s*2);c.quadraticCurveTo(29,s*3,29,s*10);c.stroke();
  }
  c.restore();
}

export function whirl(c,a,t,night) {
  c.save();c.translate(a.x,a.y);
  c.rotate(-t*1.7+a.seed);
  const size=1+.06*sin(t*3+a.seed);c.scale(size,size);
  halo(c,0,0,52,night?'#fa644ddd':'#1b19277d','#23131000');
  for(let i=0;i<7;i++){
    c.rotate(TAU/7);
    c.fillStyle=night?'#100f1b':'#242227';
    c.beginPath();c.moveTo(-4,-16);c.bezierCurveTo(6,-23,10,-39,0,-46);
    c.quadraticCurveTo(23,-36,17,-11);c.lineTo(6,-4);c.closePath();c.fill();
    c.strokeStyle=night?'#ff714fc9':'#100d15c0';c.lineWidth=1.1;
    c.beginPath();c.moveTo(4,-42);c.quadraticCurveTo(19,-37,20,-13);c.stroke();
    disc(c,6+(i*15%21),-43+i,1.25,'#23212a');
  }
  disc(c,0,0,21,'#12111b');
  c.strokeStyle='#ff6240';c.lineWidth=2.5;
  c.beginPath();c.arc(0,0,13,t*4,t*4+5.2);c.stroke();
  halo(c,0,0,12,'#ff4018','#ff581700');disc(c,0,0,4,'#ffbc6e');
  c.restore();
}
