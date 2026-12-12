import {challengeRound,dayAt,strokeNote} from './challenge.js';
import {chapters,moonChapters} from './chapters.js';
import {populateFormation,moveFormation,formationCatch} from './formations.js';
import {populateMoon,moveMoon,moonCatch,reflected,halves} from './moon.js';
export {chapters};

export const TAU = 2 * Math.PI;
export const clamp = (n, min, max) => Math.max(min, Math.min(max,n));
export const distance = (p,q) => Math.hypot(p.x-q.x,p.y-q.y);

// Fixed steps must land on the exact second used by the timer, bonuses and seals.
function clockSeconds(value) {
  const whole=Math.round(value);
  return Math.abs(value-whole)<1e-9?whole:value;
}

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
  get levels() {return this.moon?moonChapters:chapters}
  get level() {return this.challenge?this.roundInfo.level:this.levels[this.stage]}
  get unit() {return Math.min(this.w,this.h,820)}
  get center() {return {x:this.w/2,y:this.h*.495}}
  get sunRadius() {return this.unit*.104}
  get maxLength() {return this.unit*this.level.length}
  get eclipse() {return !this.moon&&Boolean(this.level?.finale)}
  get night() {return this.moon||this.eclipse}
  get unlocked() {return Boolean(this.level?.finale)&&this.progress>=this.level.quota}
  get mirrored() {return this.moon&&Boolean(this.level.mirror||this.unlocked)}
  get partRadius() {return this.unit*.069}
  get canDraw() {return this.phase==='ready' || this.phase==='active'}
  resize(w,h) {
    const sx=w/this.w,sy=h/this.h;
    const oldUnit=this.unit;
    this.w=w;this.h=h;
    if(this.level?.form) moveFormation(this,0);
    else if(this.moon) moveMoon(this,0);
    else for(const a of this.items) {
      if(this.eclipse) {
        a.radius*=this.unit/oldUnit;
        this.positionOrbit(a);
      }else {a.x*=sx;a.y*=sy}
    }
    this.release(false);
    if(this.phase==='ready'&&!this.moon&&!this.level.form) this.populate();
  }
  start(route='sun',practiceStage=null,day=dayAt()) {
    this.bestMoon=null;
    this.challenge=['daily','endless'].includes(route)?route:null;
    this.day=day;this.round=0;this.tune=[];
    this.moon=route==='moon';this.practice=!this.challenge&&practiceStage!==null;
    this.chain=0;this.bestChain=0;this.bestLoop=0;
    this.count=0;this.score=0;this.runTime=0;this.history=[];this.bestStroke=null;
    this.mirroredStrokes=new Set();
    this.mirrorBest=0;this.won=false;
    this.enter(this.practice?practiceStage:0);
  }
  enter(index) {
    const {score,count,bestLoop,bestChain,bestStroke,bestMoon,mirrorBest,runTime}=this;
    this.checkpoint={score,count,bestLoop,bestChain,bestStroke,bestMoon,mirrorBest,runTime};
    if(this.challenge){
      this.round=index;
      this.roundInfo=challengeRound(this.challenge,this.day,index);
      this.moon=this.roundInfo.moon;
      index=this.roundInfo.stage;
      // Earlier rounds cannot be retried in a challenge. Keep only the current paths.
      this.history=[];this.mirroredStrokes.clear();
      this.tune=this.tune.slice(-16);
    }
    this.strokeStart=this.history.length;
    this.tuneStart=this.tune.length;
    this.stage=index;
    this.phase='ready';
    this.remaining=this.level.seconds;
    this.progress=0;
    this.chain=0;this.chainTime=0;
    this.elapsed=0;this.phaseTime=0;this.snared=0;this.misses=0;
    this.release(false);
    this.populate();
    this.emit({type:'stage',stage:index,moon:this.moon,form:this.level.form});
  }
  retry() {
    if(this.practice||this.challenge||this.phase!=='done'||this.won)return;
    this.tune.length=this.tuneStart;
    Object.assign(this,this.checkpoint);
    this.history.length=this.strokeStart;
    for(const i of this.mirroredStrokes)if(i>=this.strokeStart)this.mirroredStrokes.delete(i);
    this.enter(this.stage);
  }
  populate() {
    this.items=[];
    if(this.level.form){populateFormation(this);return}
    if(this.moon) {populateMoon(this);return}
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
    if(this.level.form){moveFormation(this,dt);return}
    if(this.moon){moveMoon(this,dt);return}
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
    const enclosed=this.items.filter(a=>contains(loop,a)||(this.mirrored&&contains(loop,reflected(a,this.w))));
    const hazards=enclosed.filter(a=>a.kind==='vortex');
    const last=loop.at(-1);
    this.trail=[last];
    const center=loop.reduce((c,a)=>({x:c.x+a.x/loop.length,y:c.y+a.y/loop.length}),{x:0,y:0});
    if(hazards.length) {
      if(!this.practice)this.remaining=Math.max(0,this.remaining-3);
      this.snared++;
      this.chain=0;this.chainTime=0;
      this.emit({type:'penalty',path:loop,center,items:hazards,practice:this.practice});
      if(!this.remaining) this.finish(false);
      return;
    }
    if(this.unlocked){
      const targets=this.moon?halves(this):[this.center];
      const radius=this.moon?this.partRadius:this.sunRadius*.78;
      const complete=targets.some(p=>contains(loop,p)&&loop.every((a,i)=>
        segmentDistanceSq(p,a,loop[(i+1)%loop.length])>=radius**2));
      if(!complete) {
        this.misses++;
        this.emit({type:'miss',path:loop,center,message:this.moon?'沿半月外侧合圈':'沿日轮外侧合圈'});
        return;
      }
      this.remember(loop);
      this.score+=1500+(this.practice?0:Math.ceil(this.remaining)*50);
      this.finish(true);
      return;
    }
    if(!enclosed.length) {
      this.emit({type:'miss',path:loop,center,message:''});
      return;
    }
    const caught=this.level.form?formationCatch(this,enclosed,loop):
      this.moon?moonCatch(this,enclosed):{items:enclosed,units:enclosed.length};
    if(!caught.units){
      this.misses++;
      this.emit({type:'miss',path:loop,center,message:caught.message});
      return;
    }
    this.remember(loop);
    const n=caught.items.filter(a=>['koi','gold','silver'].includes(a.kind)).length;
    this.progress+=caught.units;
    this.count+=n;
    this.chain=this.chainTime>0?this.chain+1:1;
    if(this.moon&&this.stage===1)this.mirrorBest=Math.max(this.mirrorBest,caught.units);
    if(n>this.bestLoop || (n>0&&n===this.bestLoop&&loop.length>this.bestStroke.length)||(!this.bestStroke&&this.challenge)){
      this.bestStroke=loop.map(({x,y})=>({x,y}));
      this.bestMoon=this.moon;
    }
    this.bestLoop=Math.max(n,this.bestLoop);
    this.bestChain=Math.max(this.chain,this.bestChain);
    this.chainTime=3.25;
    const earned=this.level.points*caught.units**2+50*(this.chain-1)*caught.units;
    this.score+=earned;
    if(this.level.form!=='melody')this.items=this.items.filter(a=>!caught.items.includes(a));
    if(this.level.form&&this.progress<this.level.quota){
      if(this.level.form==='gate'&&!this.items.length)this.populate();
      else moveFormation(this,0);
    }
    const note=strokeNote(loop,caught,this.w,this.h);
    this.tune.push(note);
    this.emit({type:'capture',path:loop,center,items:caught.items,points:earned,units:caught.units,
      chain:this.chain,mirrored:Boolean(this.level.mirror),moon:this.moon,stage:this.stage,
      finale:this.level.finale,note:caught.note,pitch:note,measure:this.level.measure});
    if(this.unlocked) {
      this.items=[];this.release(false);
      this.emit({type:'unlock',moon:this.moon});
    } else if(this.progress>=this.level.quota) {
      const extra=this.challenge?this.roundInfo.vow.reward(this):0;
      const bonus=this.practice?0:Math.ceil(this.remaining)*20+extra;
      this.passBonus=bonus;
      this.score+=bonus;
      this.phase='passing';this.phaseTime=0;this.release(false);
      this.emit({type:'pass',bonus});
    } else if(!this.level.form&&!this.eclipse&&!this.moon) {
      for(let i=0;i<n;i++) this.spawn('koi');
    }
  }
  remember(loop) {
    if(this.mirrored)this.mirroredStrokes.add(this.history.length);
    this.history.push(loop.map(p=>({x:p.x/this.w,y:p.y/this.h})));
  }
  finish(won) {
    this.won=won;
    this.phase=won?'dawn':'lost';
    this.phaseTime=0;this.release(false);
    this.emit({type:this.phase,moon:this.moon});
  }
  step(dt) {
    if(this.phase==='idle'||this.phase==='done')return;
    this.phaseTime+=dt;
    if(this.phase==='passing') {
      if(this.phaseTime>=1.55) {
        if(this.practice||this.challenge==='daily'){
          this.phase='done';this.won=true;this.emit({type:'end',won:true});
        }else this.enter(this.challenge?this.round+1:this.stage+1);
      }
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
    this.elapsed=clockSeconds(this.elapsed+dt);
    if(!this.practice)this.remaining=Math.max(0,clockSeconds(this.remaining-dt));
    this.chainTime=Math.max(0,clockSeconds(this.chainTime-dt));
    if(!this.chainTime) this.chain=0;
    if(!this.remaining) {this.finish(false);return}
    this.moveItems(dt);
  }
}
