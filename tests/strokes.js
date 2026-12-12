import assert from 'node:assert/strict';
import {distance} from '../game/rules.js';

export function advance(g,seconds){
  for(let i=0;i<Math.round(seconds*120);i++)g.step(1/120);
}

export function circle(g,{x,y},r,{touch=false,direction=1,seconds=0}={}){
  const steps=48;
  g.begin({x:x+r,y},touch);
  for(let i=1;i<=steps;i++){
    advance(g,seconds/steps);
    const a=i/steps*2*Math.PI*direction;
    g.drag({x:x+r*Math.cos(a),y:y+r*Math.sin(a)});
  }
  g.release();
}

const sizes={bond:.148,lotus:.066,wind:.096,relay:.083,stars:.087,gate:.126,tide:.085,melody:.094};

export function playFormation(g,touch){
  const {form,turns}=g.level;
  const r=g.unit*sizes[form];
  // Aim only at visible positions, with travel time between strokes.
  const hub=a=>form==='bond'||form==='gate'?{x:a.cx,y:a.cy}:a;
  const dangers=g.items.filter(a=>a.kind==='vortex'||a.kind==='lotus');
  const room=p=>Math.min(...dangers.flatMap(v=>[distance(p,v),g.mirrored?distance({x:g.w-p.x,y:p.y},v):Infinity]));
  let attempts=0;
  while(g.canDraw&&attempts++<125){
    const aims=g.items.filter(a=>a.lit&&a.side===1&&a.part===(form==='lotus'?1:0))
      .sort((a,b)=>room(hub(b))-room(hub(a)));
    const a=aims[0];
    if(!a||room(hub(a))<r*1.04){
      if(g.phase==='ready'){g.begin(g.center);g.release()}
      advance(g,.15);continue;
    }
    const p=hub(a);
    assert.ok(p.x>=r&&p.x<=g.w-r&&p.y>=r&&p.y<=g.h-r,g.level.title);
    const direction=turns&&!a.clockwise?-1:1;
    circle(g,p,r,{touch,seconds:.46,direction});
    if(g.canDraw)advance(g,.35);
  }
  assert.equal(g.phase,'passing',g.level.title+' '+g.progress+'/'+g.level.quota+' '+g.remaining);
  assert.equal(g.progress,g.level.quota);
}
