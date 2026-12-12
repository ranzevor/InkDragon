import {disc,halo,flare,line,koi,whirl,guideRing} from './ink.js';
import {lamp} from './moonlight.js';
import {constellation} from './formations.js';
import {scoreNotes,tones} from './chapters.js';

const {sin,cos,PI}=Math,turn=PI*2;
const face=' KaiTi,"Kaiti SC","Noto Serif CJK SC",serif';

function arc(c,x,y,r,color,width=1,start=0,end=turn) {
  c.beginPath();c.arc(x,y,r,start,end);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

function letter(c,ch,x,y,size,fill) {
  c.fillStyle=fill;c.font='bold '+size+'px'+face;
  c.textAlign='center';c.textBaseline='middle';c.fillText(ch,x,y);
}

function wind(c,x,y,r,clockwise,t) {
  c.save();c.translate(x,y);
  c.scale(1,clockwise?1:-1);
  c.rotate(t*.56);
  for(let i=0;i<2;i++){
    c.rotate(PI);
    arc(c,0,0,r,'#fff6d9',7,.19,2.54);
    arc(c,0,0,r,clockwise?'#aa2a13':'#075c64',3.6,.19,2.54);
    c.save();c.rotate(2.54);
    c.beginPath();c.moveTo(r-10,-4);c.lineTo(r+10,-4);c.lineTo(r,16);c.closePath();
    c.fillStyle=c.strokeStyle;c.strokeStyle='#fff5d3';c.lineWidth=3;c.stroke();c.fill();c.restore();
  }
  c.restore();
}

function lotus(c,t) {
  c.save();c.rotate(.13*sin(t));
  for(let i=0;i<3;i++){
    c.rotate(2.3);
    c.fillStyle=i===1?'#35695d':'#458172';
    c.beginPath();c.ellipse(12,0,23,16,-.28,.46,turn);c.lineTo(11,0);c.fill();
    for(let j=-2;j<=2;j++){
      line(c,[{x:11,y:0},{x:13+18*cos(j*.56),y:12*sin(j*.56)}],'#c8dfa961',1);
    }
  }
  for(let j=0;j<2;j++){
    for(let i=0;i<8;i++){
      c.rotate(PI/4);
      const r=j?16:25;
      const fill=c.createLinearGradient(0,0,0,-r);
      fill.addColorStop(0,'#faaf87');fill.addColorStop(.55,'#fff6df');fill.addColorStop(1,'#d8335e');
      c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(-14,-10,1,-r);
      c.quadraticCurveTo(13,-10,0,1);c.fillStyle=fill;c.fill();
    }
    c.rotate(.35);
  }
  disc(c,0,0,5,'#dd8115');disc(c,0,0,3,'#ffdf7b');c.restore();
}

function gate(c,lit,t) {
  c.save();
  if(lit)halo(c,0,0,115,'#ffda5cbe','#ffdd4800');
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    c.fillStyle='#8d2918';c.fillRect(62,-38,9,80);
    c.fillStyle='#f2a535';c.fillRect(63,-29,2,65);
    c.fillStyle='#653326';c.fillRect(56,35,20,6);
    c.beginPath();c.moveTo(0,-62);c.quadraticCurveTo(65,-40,92,-64);
    c.quadraticCurveTo(84,-37,54,-37);c.lineTo(0,-37);c.closePath();
    c.fillStyle='#302d2b';c.fill();
    c.beginPath();c.moveTo(0,-57);c.quadraticCurveTo(69,-39,88,-60);
    c.strokeStyle=lit?'#ffde75':'#b68641';c.lineWidth=3;c.stroke();
    for(let i=0;i<3;i++){
      const x=22+i*30;
      arc(c,x,54,17+1.8*sin(t*2+i),'#536f6db0',2,PI,turn);
      arc(c,x,54,12,'#faf2d5',2,PI,turn);
    }
    c.restore();
  }
  disc(c,0,-49,15,'#962610');arc(c,0,-49,15,'#ffd488',2);
  letter(c,'龍',0,-48,20,'#fff4d8');
  c.restore();
}

function shell(c,a,t) {
  const opening=Math.min(1,Math.max(0,(sin(a.phase)+.52)*3));
  if(a.lit)halo(c,0,0,74,'#4fffe4ae','#1789af00');
  c.save();c.translate(0,19);
  for(let i=-4;i<=4;i++){
    c.save();c.rotate(i*.274);
    const l=53-1.05*i*i;
    const fill=c.createLinearGradient(0,0,0,-l);
    fill.addColorStop(0,'#11516d');fill.addColorStop(.77,a.lit?'#419998':'#27506d');
    fill.addColorStop(1,a.lit?'#b1fff5':'#658297');
    c.beginPath();c.moveTo(0,3);c.quadraticCurveTo(-19,-l,0,-l);
    c.quadraticCurveTo(18,-l,0,3);c.fillStyle=fill;c.fill();
    c.strokeStyle='#a5e2ef63';c.lineWidth=1;c.stroke();c.restore();
  }
  c.restore();
  if(a.lit){
    const g=c.createRadialGradient(-5,-6,1,0,0,16);
    g.addColorStop(0,'#ffffff');g.addColorStop(.65,'#fbf5c0');g.addColorStop(1,'#f39b46');
    disc(c,0,0,16,g);flare(c,-6,-6,10);
    const remaining=(PI+Math.asin(.32)-a.phase%turn+turn)%turn;
    arc(c,0,0,43,'#ffe5a3',3,-PI/2,-PI/2+turn*remaining/(PI+2*Math.asin(.32)));
  }
  c.save();c.translate(0,19);c.scale(1,.41+.58*(1-opening));
  c.fillStyle='#18344d';c.strokeStyle=a.lit?'#c5f7ec':'#7189a5';c.lineWidth=2;
  c.beginPath();c.moveTo(-32,-18);c.quadraticCurveTo(0,14,32,-18);
  c.quadraticCurveTo(0,36,-32,-18);c.fill();c.stroke();c.restore();
  if(!a.lit)arc(c,0,0,41+sin(t*2)*1.5,'#89aebe77',1.1);
}

function starPath(c,g,t,mirror=false) {
  const path=constellation(g),night=g.night;
  if(mirror)for(const p of path)p.x=g.w-p.x;
  const ink=night?'#d5fff9':'#a83b0d';
  c.save();
  if(!night)halo(c,g.center.x,g.center.y,g.unit*.44,'#ffb54154','#fff0b900');
  c.setLineDash([4,8]);line(c,path,night?'#c4fff675':'#84351c88',2);
  c.setLineDash([]);
  const done=path.slice(0,g.progress);
  line(c,done,ink,3);
  for(const p of done){
    disc(c,p.x,p.y,7,ink);flare(c,p.x,p.y,17);
  }
  path.slice(g.progress).forEach((p,j)=>{
    const hot=!j,r=hot?25:16;
    if(hot){
      halo(c,p.x,p.y,83,night?'#50fff7bd':'#ff9725cb','#fea74000');
      arc(c,p.x,p.y,36+2*sin(t*3),ink,1.8);
      for(let k=0;k<4;k++){
        const a=t*.7+k*PI/2;
        flare(c,p.x+36*cos(a),p.y+36*sin(a),13);
      }
    }
    disc(c,p.x,p.y,r,night?(hot?'#dffff2':'#12324a'):(hot?'#b83911':'#fff4d5'));
    arc(c,p.x,p.y,r,ink,1.7);
    letter(c,'一二三四五六七八九'[g.progress+j],p.x,p.y+1,hot?28:20,
      night?(hot?'#103e50':'#b1d8e3'):(hot?'#fff8d8':'#90401f'));
  });
  c.restore();
}

function musicLine(c,g) {
  const step=g.unit*.066;
  const y=g.h*.246;
  const x=i=>g.center.x+step*(i-5.5+(Math.floor(i/4)-1)*.4);
  line(c,[{x:x(0),y},{x:x(11),y}],'#caa964',2);
  for(const [i,n] of (g.level.notes??scoreNotes).entries()){
    const lit=i===g.progress;
    const r=(lit?.48:.405)*step;
    disc(c,x(i),y,r,lit?'#ffe6a2':i<g.progress?'#28726e':'#102c44');
    arc(c,x(i),y,r,lit?'#ffdf7e':'#90bac6',lit?3:1);
    letter(c,tones[n],x(i),y+1,r*1.31,lit?'#51300e':i<g.progress?'#dcfff6':'#b5d2dc');
  }
}

function bell(c,a,t) {
  c.rotate(sin(t*1.7+a.id)*.06);
  if(a.lit)halo(c,0,0,95,'#ffc563ad','#f0ab3300');
  arc(c,0,-38,9,'#d6aa6a',4);
  const brass=c.createLinearGradient(-37,0,37,0);
  brass.addColorStop(0,'#734729');brass.addColorStop(.33,a.lit?'#ffeb80':'#78a9a2');
  brass.addColorStop(.8,a.lit?'#d27419':'#1e4b4a');brass.addColorStop(1,'#d9b474');
  c.fillStyle=brass;c.strokeStyle='#e7c184';c.lineWidth=2;
  c.beginPath();c.moveTo(-37,36);c.quadraticCurveTo(-26,10,-27,-22);
  c.bezierCurveTo(-24,-40,24,-40,27,-22);c.quadraticCurveTo(26,10,37,36);
  c.quadraticCurveTo(0,20,-37,36);c.closePath();c.fill();c.stroke();
  for(const s of [-1,1])for(let i=0;i<5;i++)disc(c,22*s,i*9-17,2.4,'#e9bc67');
  disc(c,0,0,19,'#14281fed');
  letter(c,tones[a.id],0,1,29,a.lit?'#ffe27a':'#d7f5ed');
  if(a.lit)arc(c,0,0,54+sin(t*3)*3,'#ffe394',2.5);
}

function bonds(c,g,t) {
  const groups=new Map();
  for(const a of g.items){
    if(a.kind==='vortex')continue;
    const key=(a.id+1)*a.side;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(a);
  }
  for(const group of groups.values()){
    line(c,group,g.night?'#1d455e':'#813a1aab',5,group.length>2);
    line(c,group,'#ffda7d',2.5,group.length>2);
    const a=group[0];
    if(g.level.turns)wind(c,a.cx,a.cy,g.unit*.141,a.clockwise,t);
  }
}

export function ornaments(scene,g) {
  const {c}=scene,t=scene.reduced?0:scene.t;
  const {form,turns}=g.level;
  const scale=Math.min(1,g.unit/720);
  if(form==='stars'){
    starPath(c,g,t);
    if(g.mirrored)starPath(c,g,t,true);
  }
  if(form==='melody')musicLine(c,g);
  if(form==='bond')bonds(c,g,t);
  for(const a of g.items){
    if(a.kind==='vortex'||a.kind==='star')continue;
    c.save();
    if(form==='gate'){
      c.save();c.translate(a.cx,a.cy);c.scale(scale,scale);gate(c,a.lit,t);c.restore();
    }
    if(form==='relay'||form==='gate'){
      if(a.lit){
        halo(c,a.x,a.y,73*scale,g.night?'#80fffca8':'#ffad3eab','#ffc22800');
        if(!turns)arc(c,a.x,a.y,47*scale,g.night?'#b6fff9':'#9c3512',2.5);
      }else c.globalAlpha=.46;
    }
    if(turns&&form!=='bond'&&a.lit)wind(c,a.x,a.y,55*scale,a.clockwise,t);
    if(a.kind==='lamp')lamp(c,a,t,scale,false);
    else if(a.kind==='lotus'||a.kind==='shell'||a.kind==='bell'){
      c.translate(a.x,a.y);c.scale(scale,scale);
      if(a.kind==='lotus')lotus(c,t+a.seed);
      if(a.kind==='shell')shell(c,a,t);
      if(a.kind==='bell')bell(c,a,t);
    }else koi(c,a,t,scale*(form==='bond'?.91:1.06));
    c.restore();
  }
  for(const a of g.items)if(a.kind==='vortex')whirl(c,a,t,g.night);
  if(g.phase==='ready'&&!turns&&form==='bond'){
    const p=g.items[0];
    guideRing(c,{x:p.cx,y:p.cy},g.unit*.15,t,g.night);
  }
}
