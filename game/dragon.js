import {TAU,clamp,distance} from './rules.js';
import {line,flare,disc,halo} from './ink.js';
const {cos,sin,PI}=Math;

function normals(path,t,scale) {
  let total=0;
  const pts=path.map((p,i)=>{
    const a=path[Math.max(0,i-2)],b=path[Math.min(path.length-1,i+2)];
    const len=distance(a,b)||1;
    if(i) total+=distance(path[i-1],p);
    return {x:p.x,y:p.y,nx:(a.y-b.y)/len,ny:(b.x-a.x)/len,s:total};
  });
  for(const p of pts){
    const u=p.s/(total||1), f=Math.pow(u,.7);
    const offset=sin(p.s*.028-t*5)*2.8*(1-f)*scale;
    p.x+=p.nx*offset;p.y+=p.ny*offset;
    p.r=scale*(1.2+(13.5+sin(u*PI)*3.7)*f);
    p.u=u;
  }
  return pts;
}

function band(c,pts,from,to,color,jitter=0) {
  c.fillStyle=color;
  c.beginPath();
  for(let i=0;i<pts.length;i++){
    const p=pts[i],w=p.r*from+jitter*sin(552*i+from);
    c.lineTo(p.x+p.nx*w,p.y+p.ny*w);
  }
  for(let i=pts.length-1;i>=0;i--){
    const p=pts[i],w=p.r*to+jitter*cos(12*i+to);
    c.lineTo(p.x+p.nx*w,p.y+p.ny*w);
  }
  c.closePath();c.fill();
}

function mane(c,pts,t,scale,light) {
  c.lineCap='round';
  for(const s of [-1,1]){
    for(let i=0;i<5;i++) {
      const a=[];
      for(let j=0;j<pts.length;j++){
        const p=pts[j];
        const v=p.r*(.87+i*.075)+scale*(sin(p.s*.04-t*3+s+i)*3+sin(p.s*.016+t*2+i*.8)*4);
        a.push({x:p.x+s*p.nx*v,y:p.y+s*p.ny*v});
      }
      line(c,a,i===2?'#e5ad55b3':light?'#ffd87888':'#1a1b1daa',(i===0?2.45:i===1?1.5:.77)*scale);
    }
    c.fillStyle=light?'#ffca59':'#1a2027';
    for(let j=4;j<pts.length-1;j+=3) {
      const p=pts[j],q=pts[j-2];
      const w=(1.4+.45*sin(p.s*.1+t*2))*p.r*s;
      c.beginPath();c.moveTo(p.x+s*p.nx*p.r*.6,p.y+s*p.ny*p.r*.6);
      c.quadraticCurveTo(p.x+p.nx*w,p.y+p.ny*w,q.x+q.nx*w-q.ny*scale*5,q.y+q.ny*w+q.nx*scale*5);
      c.lineTo(q.x+s*q.nx*q.r*.63,q.y+s*q.ny*q.r*.63);c.fill();
    }
  }
}

function scales(c,pts,scale,gold) {
  let prev=0;
  c.lineWidth=.92*scale;
  c.strokeStyle=gold?'#ffefb9dc':'#d19f5bad';c.beginPath();
  for(const p of pts){
    if(p.s-prev<scale*(4.2+p.r*.28))continue;
    prev=p.s;
    const {nx,ny,x,y,r}=p;
    for(let i=-1;i<=1;i++){
      const a=r*(i*.58-.29),b=r*(i*.58+.29),d=r*(i*.58),k=Math.abs(i)*r*.28;
      c.moveTo(x+a*nx+k*ny,y+a*ny-k*nx);
      c.quadraticCurveTo(x+nx*d+ny*(k+.65*r),y+ny*d-nx*(k+.65*r),x+b*nx+k*ny,y+b*ny-k*nx);
    }
  }
  c.stroke();
}

function whiskers(c,t,light) {
  for(const s of [-1,1]) {
    c.save();c.scale(s,1);
    const b=sin(t*3+s)*12;
    for(let i=0;i<2;i++){
      c.strokeStyle=i?'#ffcd73':light?'#ffd879':'#523516';
      c.lineWidth=i?.95:2.2;
      c.beginPath();c.moveTo(3,-21);
      c.bezierCurveTo(23,-38,51,-22,52,12+b);
      c.bezierCurveTo(53,67+b,27,71,50+b,105+b*.5);c.stroke();
    }
    c.lineWidth=1.55;c.strokeStyle=light?'#ffdc86':'#231f1c';c.beginPath();
    c.moveTo(5,-17);c.quadraticCurveTo(27,-12,33,13);c.quadraticCurveTo(40,44+b,49,38+b);c.stroke();
    c.restore();
  }
}

function head(c,img,p,angle,t,scale,light,jade) {
  c.save();c.translate(p.x,p.y);c.rotate(angle+PI/2);c.scale(scale,scale);
  if(light)halo(c,0,5,76,jade?'#77fefcaa':'#ffcf5899',jade?'#63dedd00':'#ffb72a00');
  whiskers(c,t,light);
  if(img.naturalWidth) c.drawImage(img,-54,-29,108,108);
  else{
    disc(c,0,0,17,'#191d21');
    for(const s of [1,-1])disc(c,s*9,-5,3,'#ffb041');
  }
  for(const s of [1,-1]){
    halo(c,11.3*s,1.7,6.6,'#ff9c31d0','#ff852900');
    disc(c,11.3*s,1.7,1.45,'#fffab1');
    if(light)flare(c,11.3*s,1.7,5);
  }
  c.restore();
}

export const skins=[
  {name:'玄墨',need:0},
  {name:'朱霞',need:2,colors:['#ffce73','#841d22','#e44724','#ffe494'],tails:3},
  {name:'青瓷',need:6,colors:['#dffff8','#073e47','#2ea9a2','#dcfff9'],tails:4},
  {name:'鎏金',need:10,colors:['#fff3aa','#803b0d','#e49629','#fffbce'],tails:5},
  {name:'紫霄',need:16,colors:['#ffdefc','#2a194f','#8856bc','#ffe1ff'],tails:6}
];

export function dragon(c,img,path,t,{scale=1,light=false,jade=false,ghost=false,angle=0,skin=0}={}) {
  const paint=skins[skin]??skins[0];
  const colors=paint.colors;
  const len=path.length;
  if(!len) return;
  c.save();
  if(len>=2){
    const pts=normals(path,t,scale);
    const last=pts[len-1];
    const q=pts[Math.max(0,len-4)];
    angle=Math.atan2(last.y-q.y,last.x-q.x);
    if(!ghost) mane(c,pts,t,scale,light);
    band(c,pts,-1.15,1.15,colors?.[0]??(jade?'#bcfffacd':light?'#ffbf44b3':'#261e1885'),1.2*scale);
    band(c,pts,-1,1,colors?.[1]??(jade?'#00777c':light?'#cd7219':'#111820'),.72*scale);
    band(c,pts,-.88,.47,colors?.[2]??(jade?'#40c9c5':light?'#ffbc42':'#293038'));
    band(c,pts,-.64,-.28,colors?.[3]??(jade?'#ccfff7':light?'#ffdb7c':'#43474a'));
    if(colors){
      for(let i=5;i<len-5;i+=13){
        const p=pts[i],r=(2+1.5*cos(i+t*4))*scale;
        disc(c,p.x+p.nx*p.r*1.4,p.y+p.ny*p.r*1.4,r,colors[0]);
      }
    }
    band(c,pts,-.99,-.89,light?'#fff7b8':'#d6a458',.3*scale);
    band(c,pts,.8,.87,'#f8c66ab0');
    if(!ghost) scales(c,pts,scale,light);
    band(c,pts,-.07,.09,light?'#fff8ae':'#c6985699');
    if(len>14 && !ghost){
      const p=pts[1];
      c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(-p.nx,p.ny));
      c.scale(scale,scale);
      const tails=paint.tails??2;
      for(let i=-tails;i<=tails;i++){
        const v=sin(t*4+i*.8)*7;
        c.fillStyle=colors?colors[i%2?3:2]:i%2?'#c69346':light?'#ffdc80':'#252329';
        c.beginPath();c.moveTo(15,0);
        c.quadraticCurveTo(-12,i*9,-46+Math.abs(i)*8,v+6*i);
        c.quadraticCurveTo(-20,i*2,15,0);c.fill();
      }
      c.restore();
    }
  }
  head(c,img,path[len-1],angle,t,scale,light,jade);
  c.restore();
}

export function welcomeDragon(c,img,p,r,t,scale=1) {
  const path=[];
  const wide=clamp((p.x/r-3.3)/2.5,0,1);
  const tail=2.7+wide*1.3;
  const controls=[
    [-tail,-.04],[-tail+.03,.76],[-1.83-.97*wide,1.18],
    [-1.69-.47*wide,.19],[-1.64-.58*wide,-.61],[-1.42-.25*wide,-1.4],[-.75,-.76]
  ];
  for(let i=0;i<115;i++){
    const k=i<57?0:3,u=(i-k*19)/57,v=1-u;
    const at=d=>v*v*v*controls[k][d]+3*v*v*u*controls[k+1][d]+3*v*u*u*controls[k+2][d]+u*u*u*controls[k+3][d];
    path.push({x:p.x+r*(at(0)+sin(i*.073+t*1.7)*.055),y:p.y+r*(at(1)+sin(i*.075-t*1.65)*.11)});
  }
  dragon(c,img,path,t,{scale});
}

export function along(points,t) {
  const f=clamp(t,0,1)*(points.length-1);
  const a=points[Math.floor(f)],b=points[Math.ceil(f)];
  return {x:a.x+(b.x-a.x)*(f%1),y:a.y+(b.y-a.y)*(f%1)};
}

export function flight(points,p,t,n=44) {
  const path=[];
  const last=points.at(-1);
  for(let i=0;i<=n;i++){
    const v=t-(n-i)*.83/n;
    if(v<0)continue;
    if(v<1)path.push(along(points,v));
    else if(v<2) {
      const q=v-1,k=q*(1-q);
      path.push({x:last.x+(p.x-last.x)*q+(p.y-last.y)*k*.78,y:last.y+(p.y-last.y)*q-(p.x-last.x)*k*.78});
    }
  }
  return path;
}
