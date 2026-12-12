import test from 'node:test';
import assert from 'node:assert/strict';
import {Journey,distance,chapters} from '../game/rules.js';
import {mirrorPath,halves,serpent,moonChapters} from '../game/moon.js';
import {playFormation} from './strokes.js';
import {Collection} from '../game/records.js';

const dt=1/120;
const last=moonChapters.length-1;
function advance(g,seconds){
  for(let k=0;k<Math.round(seconds/dt);k++)g.step(dt);
}
function start(w=1315,h=740,study=null,collection=null){
  const events=[];
  const g=new Journey(w,h,e=>{
    events.push(e);
    if(collection&&['capture','pass','dawn'].includes(e.type))collection.collect(g);
  });
  g.start('moon',study);
  return {g,events};
}
function ring(g,{x,y},radius,{seconds=0,touch=false,direction=1}={}){
  const n=60;
  g.begin({x:x+radius,y},touch);
  for(let i=1;i<=n;i++){
    advance(g,seconds/n);
    const a=direction*i*2*Math.PI/n;
    g.drag({x:x+radius*Math.cos(a),y:y+radius*Math.sin(a)});
  }
  g.release();
}
const get=(g,kind,id)=>g.items.find(a=>a.kind===kind&&(id==null||id===a.id));

test('二十四卷均在最后一帧结束，整秒过关不多算余时奖励',()=>{
  const {g,events}=start();
  for(const route of ['sun','moon']){
    g.start(route);
    for(const stage of g.levels.keys()){
      if(stage)g.enter(stage);
      g.begin(g.center);
      advance(g,g.level.seconds-dt);
      assert.equal(g.phase,'active');
      assert.ok(g.remaining>0&&g.remaining<2*dt);
      g.step(dt);
      assert.equal(g.phase,'lost',g.level.title);
      assert.equal(g.remaining,0);
    }
  }
  g.start('moon');
  g.begin(g.center);
  advance(g,20);
  for(let i=0;i<5;i++)ring(g,get(g,'lamp',i),105);
  assert.equal(g.elapsed,20);
  assert.equal(g.remaining,12);
  assert.equal(events.at(-1).type,'pass');
  assert.equal(events.at(-1).bonus,240);
});

test('镜湖两侧的鱼头都朝向各自游动的方向',()=>{
  const {g}=start(560,1212,1);
  g.begin(g.center);
  for(let k=0;k<34;k++){
    const fish=g.items.filter(a=>a.kind!=='vortex');
    const before=fish.map(a=>({...a}));
    g.step(dt);
    fish.forEach(({x,y},i)=>{
      const a=before[i];
      const forward=(x-a.x)*Math.cos(a.angle)+(y-a.y)*Math.sin(a.angle);
      assert.ok(forward>0,a.kind+' '+a.id);
    });
    advance(g,1-dt);
  }
});

test('点灯要同时围住同组鱼和灯，漏掉或配错时完整保留目标',()=>{
  const {g,events}=start();
  assert.equal(g.remaining,32);
  assert.equal(g.items.length,10);
  const light=get(g,'lamp',0),fish=get(g,'koi',0);
  ring(g,light,38);
  ring(g,fish,38);
  assert.equal(g.score,0);
  assert.equal(g.items.length,10);
  assert.equal(events.filter(e=>e.type==='miss'&&e.message).length,2);
  const other=get(g,'koi',1);
  [other.x,fish.x]=[fish.x,other.x];
  [other.y,fish.y]=[fish.y,other.y];
  ring(g,light,110);
  assert.equal(g.progress,0);
  advance(g,.1);
  ring(g,light,110);
  assert.equal(g.items.length,8);
  assert.equal(g.progress,1);
  assert.equal(g.count,1);
  assert.equal(g.score,250);
  assert.equal(g.bestLoop,1);
  assert.equal(g.bestStroke.length,g.history[0].length);
});

test('镜湖从任一侧入圈都可同收一对，横跨镜轴也只计一次',()=>{
  for(const kind of ['silver','gold','both']){
    const {g,events}=start(560,1212,1);
    const p=get(g,'silver',0),q=get(g,'gold',0);
    assert.equal(p.y,q.y);
    assert.equal(p.x+q.x,g.w);
    ring(g,kind==='both'?{x:g.center.x,y:p.y}:kind==='silver'?p:q,kind==='both'?111:45);
    assert.equal(g.progress,1);
    assert.equal(g.count,2);
    assert.equal(g.items.length,12);
    assert.equal(g.score,320);
    assert.equal(g.bestLoop,2);
    const capture=events.find(e=>e.type==='capture');
    assert.equal(capture.mirrored,true);
    assert.equal(capture.items.length,2);
    assert.ok(!g.items.includes(p)&&!g.items.includes(q));
    assert.ok(g.mirroredStrokes.has(0));
  }
});

test('镜湖能一圈收两对，镜像卷入墨涡时整笔作废且只扣一次',()=>{
  const {g,events}=start(560,1212);
  g.enter(1);
  const a=get(g,'silver',0),b=get(g,'silver',1);
  const p={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  ring(g,p,93);
  assert.equal(g.progress,2);
  assert.equal(g.score,1280);
  assert.equal(g.count,4);
  assert.equal(g.mirrorBest,2);
  const target=get(g,'gold',2);
  const [flipped]=mirrorPath([target],g.w);
  for(const v of g.items.filter(a=>a.kind==='vortex'))Object.assign(v,flipped);
  ring(g,target,48);
  assert.equal(g.remaining,31);
  assert.equal(g.chain,0);
  assert.equal(g.history.length,1);
  assert.ok(g.items.includes(target));
  assert.equal(events.filter(e=>e.type==='penalty').length,1);
});

test('衔月按顺序取珠，碰到墨涡不取珠，取齐前围月无效',()=>{
  const {g,events}=start();
  g.enter(last);
  ring(g,g.center,103);
  ring(g,get(g,'pearl',2),61);
  assert.equal(g.progress,0);
  assert.match(events.find(e=>e.type==='miss'&&e.message).message,/一/);
  const first=get(g,'pearl',0),v=get(g,'vortex');
  Object.assign(v,{x:first.x,y:first.y});
  ring(g,first,58);
  assert.equal(g.remaining,32);
  assert.equal(g.progress,0);
  advance(g,.1);
  ring(g,first,69);
  assert.equal(g.count,0);
  assert.equal(g.progress,1);
  assert.equal(g.score,450);
  assert.ok(!g.mirrored);
  assert.equal(g.items.length,5);
});

test('衔月不把同一圈内尚未点亮的下一颗珠提前取走',()=>{
  const {g}=start(560,1212,last);
  const first=get(g,'pearl',0);
  const second=get(g,'pearl',1);
  Object.assign(second,{x:first.x+9,y:first.y});
  ring(g,first,62);
  assert.equal(g.progress,1);
  assert.ok(g.items.includes(second));
  assert.equal(g.count,0);
});

test('研习独立结算，时间、墨涡、成绩和印谱互不串用',()=>{
  const collection=new Collection();
  const {g,events}=start(560,1212,0,collection);
  while(g.canDraw)ring(g,get(g,'lamp'),80);
  advance(g,2);
  assert.equal(g.phase,'done');
  assert.equal(g.stage,0);
  assert.equal(g.score,1750);
  assert.equal(events.filter(e=>e.type==='end').length,1);
  assert.equal(collection.finish(g),false);
  assert.deepEqual(collection.fresh,[]);
  g.start('moon',1);
  ring(g,get(g,'vortex'),55);
  advance(g,64);
  assert.equal(g.phase,'active');
  assert.equal(g.remaining,34);
  assert.equal(g.chain,0);
  g.start('sun',chapters.length-1);
  assert.equal(g.moon,false);
  assert.ok(g.eclipse);
  assert.equal(g.score,0);
  assert.equal(g.history.length,0);
  g.start();
  assert.equal(g.practice,false);
  assert.equal(g.level.title,'游鳞');
  assert.equal(g.remaining,30);
});

test('限时追月局超时后只结算一次，重新开始不继承旧笔迹和月相',()=>{
  const {g,events}=start();
  g.enter(1);
  ring(g,get(g,'silver'),55);
  advance(g,38);
  assert.equal(events.filter(e=>e.type==='end').length,1);
  assert.equal(g.won,false);
  assert.equal(g.phase,'done');
  assert.ok(g.mirroredStrokes.size);
  g.start('moon');
  assert.equal(g.mirroredStrokes.size,0);
  assert.equal(g.stage,0);
  assert.equal(g.progress,0);
  assert.equal(g.bestStroke,null);
  assert.equal(g.items.length,10);
});

for(const [w,h,touch] of [[1315,740,false],[560,1212,true],[740,740,true],[1750,740,false]]){
  test('追月全程实笔合圈、成对收鱼、双龙合璧 '+w+'×'+h,()=>{
    const collection=new Collection();
    const {g,events}=start(w,h,null,collection);
    advance(g,40);
    assert.equal(g.remaining,32);
    for(let i=0;i<5;i++){
      const p=get(g,'lamp',i);
      ring(g,p,g.unit*.149,{seconds:1,touch,direction:i%2?1:-1});
      assert.equal(g.progress,i+1);
    }
    assert.equal(g.phase,'passing');
    advance(g,1.6);
    assert.equal(g.stage,1);
    assert.equal(g.remaining,34);
    assert.ok(g.mirrored);
    for(let i=0;i<20&&g.canDraw;i++){
      const vortices=g.items.filter(a=>a.kind==='vortex');
      const gap=p=>Math.min(...vortices.flatMap(v=>[distance(v,p),distance(v,{x:g.w-p.x,y:p.y})]));
      const fish=g.items.filter(a=>a.kind==='silver').sort((a,b)=>gap(b)-gap(a))[0];
      ring(g,fish,g.unit*.091,{seconds:.5,touch});
      if(g.canDraw)advance(g,.3);
    }
    assert.equal(g.phase,'passing');
    assert.equal(g.progress,6);
    assert.equal(g.count,17);
    advance(g,1.6);
    for(let stage=2;stage<last;stage++){
      assert.equal(g.stage,stage);
      playFormation(g,touch);
      advance(g,1.6);
    }
    assert.equal(g.stage,last);
    assert.equal(g.mirrored,false);
    for(let i=0;i<5;i++){
      ring(g,get(g,'pearl',i),g.unit*.137,{seconds:.5,touch});
      assert.equal(g.progress,i+1);
      advance(g,.16);
    }
    assert.equal(g.unlocked,true);
    assert.equal(g.items.length,0);
    assert.equal(g.mirrored,true);
    assert.equal(g.count,17+10+12+8+12);
    assert.equal(g.phase,'active');
    const target=halves(g)[touch?1:0];
    ring(g,target,g.partRadius*.75,{touch});
    assert.equal(g.phase,'active');
    const subtotal=g.score;
    ring(g,target,g.unit*.117,{seconds:.5,touch});
    assert.equal(g.phase,'dawn');
    assert.equal(g.score,subtotal+1500+Math.ceil(g.remaining)*50);
    assert.ok(g.mirroredStrokes.has(g.history.length-1));
    assert.equal(g.history.length,events.filter(e=>e.type==='capture').length+1);
    assert.deepEqual(events.filter(e=>e.type==='stage').map(e=>e.stage),Array.from({length:12},(_,i)=>i));
    advance(g,6);
    assert.equal(g.phase,'done');
    assert.equal(events.at(-1).won,true);
    assert.ok(collection.stamps.has('流灯')&&collection.stamps.has('清辉')&&collection.stamps.has('望舒'));
  });
}

test('转屏后保留已取月珠和位置，龙头与墨涡不重合',()=>{
  const {g}=start(1315,740,last);
  ring(g,get(g,'pearl',0),75);
  g.begin(g.center);
  g.drag({x:g.center.x+50,y:g.center.y+60});
  for(const [w,h] of [[560,1212],[740,740],[1800,740],[560,820]]){
    g.resize(w,h);
    assert.equal(g.drawing,false);
    assert.equal(g.progress,1);
    assert.equal(get(g,'pearl',0),undefined);
    for(let i=0;i<150;i++){
      advance(g,.15);
      assert.ok(distance(serpent(g,1),get(g,'vortex'))>g.unit*.088);
      assert.ok(g.items.every(a=>a.x>0&&a.x<w&&a.y>0&&a.y<h));
      assert.equal(g.remaining,35);
    }
  }
});
