import {TAU} from './rules.js';
import {inkName} from './gallery.js';
import {dragon} from './dragon.js';
import {rng,disc,line,koi,flare} from './ink.js';

const face='"Kaiti SC",STKaiti,KaiTi,"Songti SC","Noto Serif CJK SC",serif';
function inscription(c,str,x,y,px,color='#201e1a') {
  c.fillStyle=color;c.font='bold '+px+'px '+face;c.fillText(str,x,y);
}

function arrange(stroke) {
  const xx=stroke.map(p=>p.x),yy=stroke.map(p=>p.y);
  const l=Math.min(...xx),r=Math.max(...xx),t=Math.min(...yy),b=Math.max(...yy);
  const s=Math.min(860/(r-l),713/(b-t));
  let path=stroke.map(p=>({x:600+(p.x-(l+r)*.5)*s,y:727+(p.y-(t+b)*.5)*s}));
  // Smooth hand tremor while retaining the shape of the player's loop.
  for(let pass=0;pass<4;pass++)path=path.map((p,i)=>{
    const prev=path.at(i-1),next=path[(i+1)%path.length];
    return {x:(prev.x+p.x*2+next.x)*.25,y:(prev.y+p.y*2+next.y)*.25};
  });
  return path;
}

export function paintScroll(canvas,g,img,bg,title,stamp='',progress=1) {
  const c=canvas.getContext('2d'),random=rng(g.score+g.bestStroke.length);
  c.save();c.scale(canvas.width/1200,canvas.height/1600);c.fillStyle='#fff0d7';c.fillRect(0,0,1200,1600);
  if(bg.naturalWidth){
    c.drawImage(bg,0,0,1200,1600);
    const shade=c.createLinearGradient(0,1090,0,1600);
    shade.addColorStop(0,'#fff1db00');shade.addColorStop(.47,'#fff1dbac');shade.addColorStop(1,'#ffe6c43b');
    c.fillStyle=shade;c.fillRect(0,1090,1200,510);
  }
  c.strokeStyle='#a7783d91';c.lineWidth=2;c.strokeRect(32,32,1136,1536);
  c.textAlign='center';c.textBaseline='middle';c.lineCap='round';c.lineJoin='round';
  if(title.naturalWidth){
    c.save();c.globalCompositeOperation='multiply';c.translate(110,113);c.rotate(-.08);c.drawImage(title,0,0,335,168);c.restore();
  }
  c.fillStyle=g.moon?'#205266':'#b1321a';c.fillRect(459,161,45,88);
  inscription(c,g.moon?'追':'逐',481,184,35,'#ffe8bd');inscription(c,g.moon?'月':'日',481,224,35,'#ffe8bd');
  inscription(c,g.bestLoop?'一 笔 收 鲤':'一 气 呵 成',964,143,33,'#6f4729');
  inscription(c,g.bestLoop?g.bestLoop+' 尾':g.bestChain+' 连',964,218,66,'#ae2f19');
  const full=arrange(g.bestStroke);
  const path=full.slice(0,Math.max(2,Math.ceil(full.length*progress)));
  const sun=c.createLinearGradient(0,355,0,939);
  sun.addColorStop(0,g.moon?'#143c58':'#c82b13');sun.addColorStop(.7,g.moon?'#308593':'#e55326');sun.addColorStop(1,g.moon?'#65bfbc32':'#eb6c3721');
  disc(c,677,668,281,sun);
  c.save();c.clip();c.fillStyle='#ffe9bc';
  if(g.moon){
    disc(c,731,566,137,'#ffffe4');
    c.fillStyle='#e7fffe';
  }
  for(let i=0;i<14;i++){
    c.globalAlpha=.1+.42*random();
    c.beginPath();c.ellipse(370+random()*630,484+random()*428,360*random(),random()*8,0,0,TAU);c.fill();
  }
  c.restore();
  for(let i=0;i<175;i++){
    const p=full[Math.floor(random()*full.length)],a=random()*TAU,v=136*random()**2;
    const x=p.x+Math.cos(a)*v,y=p.y+Math.sin(a)*v;
    c.globalAlpha=.3+random()*.7;disc(c,x,y,1+random()**4*9,i%3?'#161b1d':'#cf982c');
  }
  c.globalAlpha=1;
  for(let i=0;i<6;i++){
    const stroke=path.map((p,j)=>({x:p.x+20*Math.sin(j*.041+i*12)+14*i-38,y:p.y+43*Math.cos(j*.06+i)}));
    line(c,stroke,i===0?'#d69739':'#23190936',i===0?4:1+random()*4);
  }
  dragon(c,img,path,1.06*progress,{scale:2.84,light:g.moon,jade:g.moon,skin:g.skin});
  for(let i=0;i<Math.min(g.bestLoop,5);i++){
    const a=i*2.4+.96;
    koi(c,{x:600+Math.cos(a)*(141+i*14),y:731+Math.sin(a)*(141+i*14),angle:a-1.42,kind:g.moon&&i%2?'silver':'gold',seed:i*14},.51,1.95);
  }
  for(let i=0;i<34;i++)flare(c,115+random()*955,348+random()*765,5+random()*14);
  inscription(c,'收鲤  '+g.count+'  尾     ·     最高连击  '+g.bestChain,600,1234,40);
  c.font='bold 100px Georgia,serif';c.fillStyle='#251e18';c.fillText(g.score.toLocaleString('zh-CN'),600,1351);
  inscription(c,'墨  龙     ·     '+[...inkName(g)].join('  '),600,1476,32,'#92311a');
  if(stamp) {
    c.save();c.translate(1010,1360);c.rotate(-.074);
    c.fillStyle='#b12714';c.fillRect(-46,-86,92,172);
    c.strokeStyle='#ffebc8';c.lineWidth=3;c.strokeRect(-39,-79,78,158);
    inscription(c,stamp[0],0,-35,62,'#ffedc9');inscription(c,stamp[1],0,36,62,'#ffedc9');
    c.restore();
  }
  c.restore();
}

export function saveScroll(canvas,g) {
  const link=canvas.ownerDocument.createElement('a');
  link.download='墨龙-'+inkName(g)+'-'+g.score+'.png';
  link.href=canvas.toDataURL('image/png');
  link.click();
}
