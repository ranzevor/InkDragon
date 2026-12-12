import {disc,halo,flare,line,koi,whirl,guideRing,motes} from './ink.js';
import {dragon,flight} from './dragon.js';
import {halves,serpent,mirrorPath} from './moon.js';

const {PI,sin,cos}=Math,turn=PI*2;
const arc=(c,x,y,r,color,width=1)=>{
  c.strokeStyle=color;c.lineWidth=width;
  c.beginPath();c.arc(x,y,r,0,turn);c.stroke();
};

function moon(c,p,r,light=1) {
  c.save();c.translate(p.x,p.y);
  halo(c,0,0,r*3.6,'#adfaff50','#82f7ff00');
  arc(c,0,0,r*1.11,'#c1fcff35');
  disc(c,0,0,r,'#13293c');
  const shade=c.createLinearGradient(0,-r,0,r);
  shade.addColorStop(0,'#ffffe7');shade.addColorStop(.68,'#c2f8eb');shade.addColorStop(1,'#5dabbc');
  c.beginPath();c.arc(0,0,r,-PI/2,PI/2);
  c.ellipse(0,0,r*Math.abs(1-2*light),r,0,PI/2,-PI/2,light<.5);
  c.fillStyle=shade;c.fill();
  c.clip();
  for(let i=0;i<32;i++) {
    c.fillStyle=i%2?'#28657810':'#fffddd47';
    c.beginPath();c.ellipse(sin(i*8)*r,cos(i*5)*r,r*(.04+.19*cos(i)**2),r*.035,i*.3,0,turn);c.fill();
  }
  c.restore();
}

export function lamp(c,p,t,scale,lit) {
  c.save();c.translate(p.x,p.y);c.scale(scale,scale);
  c.rotate(.093*sin(t*1.75+p.seed));
  halo(c,0,0,lit?79:56,lit?'#ffad27ba':'#ffa44a48','#ed521500');
  const silk=c.createLinearGradient(-23,0,23,0);
  silk.addColorStop(0,'#a12e18');silk.addColorStop(.23,'#f97428');
  silk.addColorStop(.49,lit?'#fffbd0':'#ffd470');
  silk.addColorStop(.77,'#ff8928');silk.addColorStop(1,'#ab1c16');
  c.lineWidth=1.6;c.strokeStyle='#ffdc89';
  c.beginPath();c.ellipse(0,0,23,21,0,0,turn);c.fillStyle=silk;c.fill();c.stroke();
  for(const k of [-.7,-.28,.28,.7]){
    c.beginPath();c.moveTo(k*10,-20);c.quadraticCurveTo(k*37,0,k*10,20);
    c.strokeStyle='#9c331379';c.lineWidth=1.4;c.stroke();
  }
  for(const s of [-1,1]){
    c.fillStyle='#752f1d';c.fillRect(-11,20*s-2.5,22,5);
    c.fillStyle='#ffdf8b';c.fillRect(-12,20*s-1,24,2);
  }
  line(c,[{x:-7,y:-22},{x:0,y:-30},{x:7,y:-22}],'#fce09f',1.2);
  disc(c,0,26,3.2,'#ffca4e');
  for(let i=-3;i<=3;i++) {
    c.beginPath();c.moveTo(0,28);c.quadraticCurveTo(i,32,i+4*sin(t*2+p.seed),43-Math.abs(i));
    c.strokeStyle=i%2?'#ffc255':'#fa672b';c.lineWidth=1.4;c.stroke();
  }
  if(lit)flare(c,0,0,21);
  c.restore();
}

function lanternSky(scene,g,t) {
  const {c,w,h}=scene;
  const density=g.phase==='dawn'?24:12;
  for(let i=0;i<density;i++){
    const a=scene.dust[i];
    const k=(a.y+t*(.008+.014*a.z))%1;
    const x=a.x*w+sin(i+t*.28)*24;
    const y=(1-k)*h;
    c.save();
    c.globalAlpha=sin(k*PI)*.72;
    lamp(c,{x,y,seed:a.p},t,.1+.18*a.z,true);
    c.restore();
  }
}

function lake(scene,p,t) {
  const {w,h,c}=scene;
  const lower=h*.706;
  const fill=c.createLinearGradient(0,lower,0,h);
  fill.addColorStop(0,'#99faff00');fill.addColorStop(.28,'#0b506044');fill.addColorStop(1,'#031129ab');
  c.fillStyle=fill;c.fillRect(0,lower,w,h-lower);
  c.save();
  for(const [i,a] of scene.dust.entries()){
    const v=(a.y+t*.015)%1;
    const x=i%3?w*a.x:p.x+sin(13*i+t*.4)*w*(.018+.085*v);
    const y=lower+(h-lower)*v;
    c.globalAlpha=(.24+.17*cos(t*2+a.p*9))*sin(PI*v)*(i%3?.35:1);
    c.fillStyle='#e4fff3';
    c.fillRect(x-14*a.z,y,(14+28*a.z)*(.38+sin(t+a.p)**2),.42+v*1.7);
  }
  c.restore();
}

export function moonTarget(g){
  if(g.level.finale)return g.center;
  return {x:g.w*.745,y:g.h*(g.w>g.h?.145:.16)};
}

export function moonSky(scene,g) {
  const {w,h,c}=scene,t=scene.reduced?0:scene.t;
  const p=moonTarget(g);
  if(g.phase!=='dawn'){
    if(!g.level.finale)moon(c,p,g.unit*(g.stage===0?.068:.055),g.stage===0?.73:.54+.46*g.progress/g.level.quota);
    else if(!g.unlocked) {
      moon(c,p,g.unit*.116,.09+.175*g.progress);
      for(let i=0;i<5;i++){
        const a=PI*.5+(i-2)*.31;
        const x=p.x+cos(a)*g.unit*.146,y=p.y+sin(a)*g.unit*.146;
        arc(c,x,y,4.5,'#c5f9ea9c');
        if(i<g.progress) {disc(c,x,y,4,'#adfff6');flare(c,x,y,10)}
      }
    }
  }
  motes(c,w,h,t,scene.dust,false,true,scene.reduced);
  if(g.stage===0||g.level.group?.includes('lamp')||g.phase==='dawn')lanternSky(scene,g,t);
  lake(scene,p,t);
  if(g.mirrored&&g.phase!=='dawn'){
    c.save();
    const axis=c.createLinearGradient(0,0,0,h);
    axis.addColorStop(0,'#b2ffef00');axis.addColorStop(.5,'#d5fff2ba');axis.addColorStop(1,'#b2ffef00');
    c.strokeStyle=axis;c.lineWidth=1.4;c.beginPath();c.moveTo(w/2,h*.14);c.lineTo(w/2,h*.9);c.stroke();
    for(let i=0;i<7;i++)flare(c,w/2,h*(.24+i*.093),8+3*sin(t*2+i),.8);
    c.restore();
  }
}

function pearl(c,item,t,active) {
  c.save();c.translate(item.x,item.y);
  const r=active?24:17;
  if(active) {
    halo(c,0,0,77,'#39fff2d9','#43d5e400');
    arc(c,0,0,33+sin(4*t)*2,'#a3fdff',1.8);
    for(let i=0;i<3;i++){
      const a=i*turn/3+t*.82;
      flare(c,33*cos(a),33*sin(a),13);
    }
  }
  disc(c,0,0,r,active?'#cbfff6':'#152d3e');
  arc(c,0,0,r,active?'#ffffff':'#a0cedb',2);
  c.fillStyle=active?'#004756':'#c5e0df';c.textAlign='center';c.textBaseline='middle';
  c.font='bold '+(active?28:21)+'px KaiTi,serif';
  c.fillText('一二三四五'[item.id],0,1);c.restore();
}

export function moonObjects(scene,g) {
  const {c,t,w}=scene;
  if(g.phase==='dawn')return;
  if(g.level.finale){
    if(g.unlocked){
      halves(g).forEach((p,i)=>{
        c.save();c.translate(p.x,p.y);c.scale(i?1:-1,1);
        moon(c,{x:0,y:0},g.partRadius,.5);
        arc(c,0,0,g.partRadius,'#defffc91',1.4);
        c.restore();
        if(!g.drawing)guideRing(c,p,g.partRadius*1.59,t,true);
      });
      return;
    }
    const path=Array.from({length:156},(_,i)=>serpent(g,i/155));
    line(c,path,'#0715299a',27);
    line(c,path,'#63e6ff32',37);
    dragon(c,scene.img,path,t,{scale:1.35});
    for(const a of g.items){
      if(a.kind==='vortex')whirl(c,a,t,true);
      else pearl(c,a,t,a.id===g.progress);
    }
    if(g.phase==='ready')guideRing(c,g.items[0],g.unit*.094,t,true);
    return;
  }
  for(const a of g.items) {
    if(a.kind==='lamp')lamp(c,a,t,1,false);
    else if(a.kind==='vortex')whirl(c,a,t,true);
    else koi(c,a,t,g.stage===0?.97:1.06);
  }
  if(g.phase==='ready') {
    const p=g.items[0];
    if(g.stage===0)guideRing(c,p,g.unit*.148,t,true);
    else {
      guideRing(c,p,g.unit*.103,t,true);
      guideRing(c,{x:w-p.x,y:p.y},g.unit*.103,-t,true);
    }
  }
}

export function rise(c,item,age,t) {
  c.save();c.globalAlpha=1-age**3;
  lamp(c,{...item,x:item.x+sin(age*4)*17,y:item.y-230*age**1.5},t,1-.6*age,true);
  c.restore();
}

export function moonEnding(scene,g) {
  const {w,h,c,t}=scene;
  const age=g.phaseTime,p=g.center,r=g.unit;
  const joined=Math.min(1,age/2.8);
  const distance=.192*r*(1-joined**2);
  if(joined<1){
    for(const side of [-1,1]){
      c.save();c.translate(p.x+side*distance,p.y);c.scale(side,1);
      moon(c,{x:0,y:0},g.partRadius+joined*.08*r,.5);c.restore();
    }
  }else{
    const k=Math.min(1,(age-2.8)*1.45);
    halo(c,p.x,p.y,r*(.49+k*.56),'#e3fff9bb','#86ffef00');
    moon(c,p,r*(.149+.028*k),1);
    arc(c,p.x,p.y,r*(.22+k*.39),'rgba(206,255,244,'+(.72*(1-k))+')',3);
  }
  for(const echo of scene.cinema){
    const u=(age-echo.delay)*1.3;
    if(u<0||u>2.83)continue;
    const path=flight(echo.path,{x:.5,y:.495},u,44).map(a=>({x:a.x*w,y:a.y*h}));
    if(!path.length)continue;
    c.save();c.globalAlpha=Math.min(.9,Math.max(0,(2.76-u)*2));
    dragon(c,scene.img,path,t,{scale:.49,light:true,ghost:true});
    if(echo.mirrored)dragon(c,scene.img,mirrorPath(path,w),t,{scale:.49,light:true,jade:true,ghost:true});
    c.restore();
  }
  if(age>2.45){
    c.save();c.globalAlpha=Math.min(1,(age-2.45)*1.65);
    for(let i=0;i<2;i++){
      const path=Array.from({length:102},(_,j)=>{
        const a=(age-3)*1.98+j*.026+i*PI;
        const d=r*(.268+.023*sin(a*3-t*3));
        return {x:p.x+cos(a)*d,y:p.y+sin(a)*d};
      });
      dragon(c,scene.img,path,t,{scale:1.18,light:true,jade:i===0});
    }
    c.restore();
  }
}
