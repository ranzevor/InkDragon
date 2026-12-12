export const TAU = 2 * Math.PI;
export const clamp = (n, min, max) => Math.max(min, Math.min(max,n));
export const distance = (p,q) => Math.hypot(p.x-q.x,p.y-q.y);
export const chapters = [
  {title:'游鳞', index:'壹', quota:9, seconds:30, fish:7, speed:31, length:1.5, danger:0},
  {title:'惊澜', index:'贰', quota:13, seconds:32, fish:9, speed:48, length:1.64, danger:3},
  {title:'逐日', index:'叁', quota:3, seconds:25, fish:3, speed:52, length:1.84, danger:2}
];

export function contains(poly, p) {
  let inside=false;
  for (let i=0, j=poly.length-1; i<poly.length; j=i++) {
    const a=poly[i], b=poly[j];
    if ((a.y>p.y)!==(b.y>p.y) && p.x < a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y)) inside=!inside;
  }
  return inside;
}

function segmentDistanceSq(p,a,b) {
  const dx=b.x-a.x, dy=b.y-a.y;
  const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy || 1),0,1);
  return (p.x-a.x-t*dx)**2+(p.y-a.y-t*dy)**2;
}

// The newest closing segment wins when a line brushes several previous bends.
export function closePath(points, tolerance) {
  const n=points.length, p=points[n-1];
  let area2=0, perimeter=0;
  for(let i=n-2;i>=0;i--) {
    const a=points[i],b=points[i+1];
    perimeter+=b.s-a.s;
    area2+=(a.x-p.x)*(b.y-p.y)-(b.x-p.x)*(a.y-p.y);
    if(perimeter<88 || Math.abs(area2)<1180) continue;
    if(segmentDistanceSq(p,a,b)<=tolerance*tolerance) return points.slice(i);
  }
  return null;
}

export class Journey {
  constructor(w,h,emit=()=>{},random=Math.random) {
    this.w=w;
    this.h=h;
    this.emit=emit;
    this.roll=random;
    this.phase='idle';
    this.trail=[];
    this.items=[];
    this.history=[];
  }
  get level() {return chapters[this.stage]}
  get unit() {return Math.min(this.w,this.h,820)}
  get center() {return {x:this.w/2,y:this.h*.495}}
  get sunRadius() {return this.unit*.104}
  get maxLength() {return this.unit*this.level.length}
  get eclipse() {return this.stage===2}
  get unlocked() {return this.eclipse && this.progress>=this.level.quota}
  get canDraw() {return this.phase==='ready' || this.phase==='active'}
  resize(w,h) {
    const sx=w/this.w,sy=h/this.h;
    this.w=w;this.h=h;
    for(const a of this.items) {
      a.x*=sx;a.y*=sy;
      if(this.eclipse) a.radius=clamp(a.radius*Math.min(sx,sy),this.unit*.205,this.unit*.39);
    }
    this.release(false);
    if(this.phase==='ready') this.populate();
  }
  start() {
    this.chain=0;this.bestChain=0;this.bestLoop=0;
    this.count=0;this.score=0;this.runTime=0;this.history=[];this.bestStroke=null;
    this.enter(0);
  }
  enter(index) {
    this.stage=index;
    this.phase='ready';
    this.remaining=this.level.seconds;
    this.progress=0;
    this.chain=0;this.chainTime=0;
    this.elapsed=0;this.phaseTime=0;this.snared=0;
    this.release(false);
    this.populate();
    this.emit({type:'stage',stage:index});
  }
  populate() {
    this.items=[];
    if(this.eclipse){
      for(let i=0;i<3;i++) this.spawn('gold',-Math.PI/2+i*TAU/3,.299);
      for(let i=0;i<2;i++) this.spawn('vortex',.44+Math.PI*i,.207);
      return;
    }
    const initial = this.stage === 0 ?
      [[-.075*this.unit/this.w,.018],[.075*this.unit/this.w,-.018],[-.31,-.25],[-.235,-.282],[.268,-.092],[.301,.143],[-.186,.24]]:
      [[-.044,-.16],[.045,-.179],[-.27,.13],[-.314,.045],[.254,.148],[.31,.089],[.242,-.15],[-.285,-.166],[0,.19],[0,0],[-.173,-.055],[.17,.04]];
    for(const [i,[dx,dy]] of initial.entries()) {
      const type=i<this.level.fish?'koi':'vortex';
      const a=this.spawn(type);
      a.x=this.w*(.5+dx);
      a.y=this.h*(.495+dy);
      if(this.stage===0&&i<2) a.y=this.center.y+(i?-1:1)*this.unit*.018;
      a.angle=i===0?-.62:i===1?Math.PI-.42:a.angle;
      a.speed=(type==='vortex'? .41 : 1)*this.level.speed*(.8+.4*this.roll());
    }
  }
  spawn(kind,orbit=0,radius=0) {
    const a={kind,angle:this.roll()*TAU,seed:this.roll()*TAU,speed:this.level.speed*(.75+.52*this.roll()),
      radius:radius*this.unit,orbit,age:0,x:0,y:0};
    if(this.eclipse) this.positionOrbit(a);
    else {
      const mx=Math.max(95,this.w*.105),my=Math.max(140,this.h*.188);
      let best=-1;
      for(let i=0;i<18;i++) {
        const p={x:mx+this.roll()*(this.w-2*mx),y:my+this.roll()*(this.h-2*my)};
        const min=Math.min(...this.items.map(b=>distance(p,b)),...(this.trail.length?[distance(p,this.trail.at(-1))*.62]:[]));
        if(min>best) {a.x=p.x;a.y=p.y;best=min}
        if(min>114) break;
      }
      if(kind==='vortex') a.speed*=.45;
    }
    this.items.push(a);
    return a;
  }
  positionOrbit(a) {
    const r=a.radius+this.unit*.019*Math.sin(a.seed+this.elapsed*1.2);
    a.x=this.center.x+Math.cos(a.orbit)*r;
    a.y=this.center.y+Math.sin(a.orbit)*r;
    a.angle=a.orbit+(a.kind==='vortex'?-1:1)*Math.PI*.5;
  }
  moveItems(dt) {
    for(const a of this.items){
      a.age+=dt;
      if(this.eclipse) {
        a.orbit+=(a.kind==='vortex'?-.36:.265)*dt;
        this.positionOrbit(a);
        continue;
      }
      a.angle+=dt*(.69*Math.sin(a.seed+a.age*1.45)+.29*Math.cos(a.seed+a.age*.65));
      let vx=Math.cos(a.angle)*a.speed,vy=Math.sin(a.angle)*a.speed;
      for(const b of this.items) if(b!==a) {
        const r=distance(a,b),safe=(a.kind==='vortex'||b.kind==='vortex')?112:68;
        if(r<safe && r>0){
          const k=(safe-r)*.83/r;
          vx+=(a.x-b.x)*k;vy+=(a.y-b.y)*k;
        }
      }
      const mx=Math.max(79,this.w*.08),top=Math.max(130,this.h*.175),bottom=this.h-Math.max(102,this.h*.148);
      a.x+=vx*dt;a.y+=vy*dt;
      if(a.x<mx || a.x>this.w-mx){
        a.x=clamp(a.x,mx,this.w-mx);
        a.angle=a.x===mx? (this.roll()-.5)*1.8 : Math.PI+(this.roll()-.5)*1.8;
      }
      if(a.y<top || a.y>bottom) {
        a.y=clamp(a.y,top,bottom);
        a.angle=(a.y===top?Math.PI/2:-Math.PI/2)+(this.roll()-.5)*1.9;
      }
    }
  }
  begin(p,touch=false) {
    if(!this.canDraw) return;
    this.phase='active';this.touch=touch;
    this.drawing=true;this.trail=[{x:p.x,y:p.y,s:0}];
    this.emit({type:'down',p});
  }
  drag(p) {
    if(!this.drawing || this.phase!=='active') return;
    const last=this.trail.at(-1),d=distance(last,p);
    if(d<2.8) return;
    // Use spatial samples so quick strokes and low refresh rates still close.
    const n=Math.ceil(d/6);
    for(let i=1;i<=n && this.drawing;i++){
      const q={x:last.x+(p.x-last.x)*i/n,y:last.y+(p.y-last.y)*i/n,s:last.s+d*i/n};
      this.trail.push(q);
      while(q.s-this.trail[0].s>this.maxLength) this.trail.shift();
      const loop=closePath(this.trail,this.touch?19:12);
      if(loop) this.resolve(loop);
    }
  }
  release(snap=true) {
    if(this.drawing && this.trail.length>1) {
      const loop=snap && closePath(this.trail,this.touch?36:25);
      if(loop) this.resolve(loop);
      if(this.trail.length>2) this.emit({type:'fade',path:this.trail});
    }
    this.drawing=false;
    this.trail=[];
  }
  resolve(loop) {
    const enclosed=this.items.filter(a=>contains(loop,a));
    const hazards=enclosed.filter(a=>a.kind==='vortex');
    const last=loop.at(-1);
    this.trail=[last];
    const center=loop.reduce((c,a)=>({x:c.x+a.x/loop.length,y:c.y+a.y/loop.length}),{x:0,y:0});
    if(hazards.length) {
      this.remaining=Math.max(0,this.remaining-3);
      this.chain=0;this.chainTime=0;
      this.emit({type:'penalty',path:loop,center,items:hazards});
      if(!this.remaining) this.finish(false);
      return;
    }
    if(this.unlocked && contains(loop,this.center)){
      const edge=Math.min(...loop.map((p,i)=>segmentDistanceSq(this.center,p,loop[(i+1)%loop.length])));
      if(edge < (this.sunRadius*.78)**2) {
        this.emit({type:'miss',path:loop,center,message:'沿日轮外侧合圈'});
        return;
      }
      this.remember(loop);
      this.score+=1500+Math.ceil(this.remaining)*50;
      this.finish(true);
      return;
    }
    if(!enclosed.length) {
      this.emit({type:'miss',path:loop,center,message:''});
      return;
    }
    this.remember(loop);
    const n=enclosed.length;
    this.progress+=n;
    this.count+=n;
    this.chain=this.chainTime>0?this.chain+1:1;
    if(n>this.bestLoop || (n===this.bestLoop && loop.length>this.bestStroke.length)) {
      this.bestStroke=loop.map(({x,y})=>({x,y}));
    }
    this.bestLoop=Math.max(n,this.bestLoop);
    this.bestChain=Math.max(this.chain,this.bestChain);
    this.chainTime=3.25;
    const earned=(this.eclipse?300:100)*n*n+50*(this.chain-1)*n;
    this.score+=earned;
    this.items=this.items.filter(a=>!enclosed.includes(a));
    this.emit({type:'capture',path:loop,center,items:enclosed,points:earned,chain:this.chain});
    if(this.unlocked) {
      this.items=[];this.release(false);
      this.emit({type:'unlock'});
    } else if(this.progress>=this.level.quota) {
      const bonus=Math.ceil(this.remaining)*20;
      this.score+=bonus;
      this.phase='passing';this.phaseTime=0;this.release(false);
      this.emit({type:'pass',bonus});
    } else if(!this.eclipse) {
      for(let i=0;i<n;i++) this.spawn('koi');
    }
  }
  remember(loop) {
    this.history.push(loop.map(p=>({x:p.x/this.w,y:p.y/this.h})));
  }
  finish(won) {
    this.phase=won?'dawn':'lost';
    this.phaseTime=0;this.release(false);
    this.emit({type:this.phase});
  }
  step(dt) {
    if(this.phase==='idle'||this.phase==='done')return;
    this.phaseTime+=dt;
    if(this.phase==='passing') {
      if(this.phaseTime>=1.55) this.enter(this.stage+1);
      return;
    }
    if(this.phase==='dawn'||this.phase==='lost'){
      const won=this.phase==='dawn';
      if(this.phaseTime>=(won?5.6:1.18)){
        this.phase='done';
        this.emit({type:'end',won});
      }
      return;
    }
    if(this.phase==='ready')return;
    this.runTime+=dt;
    this.elapsed+=dt;
    this.remaining=Math.max(0,this.remaining-dt);
    this.chainTime=Math.max(0,this.chainTime-dt);
    if(!this.chainTime) this.chain=0;
    if(!this.remaining) {this.finish(false);return}
    this.moveItems(dt);
  }
}
