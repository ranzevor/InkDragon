import test from 'node:test';
import assert from 'node:assert/strict';
import {Journey} from '../game/rules.js';
import {chapters,moonChapters,tones,scoreNotes} from '../game/chapters.js';
import {formationHint,formationCatch} from '../game/formations.js';
import {Music} from '../game/music.js';
import {Collection} from '../game/records.js';
import {circle,advance,playFormation} from './strokes.js';

function setup(title,practice=false) {
  const events=[];
  const run=new Journey(1315,740,e=>events.push(e));
  const route=chapters.some(c=>c.title===title)?'sun':'moon';
  const stages=route==='sun'?chapters:moonChapters;
  const index=stages.findIndex(c=>c.title===title);
  assert.ok(index>=0);
  run.start(route,practice?index:null);
  if(!practice)run.enter(index);
  return {run,events};
}
const find=(g,id,part=0)=>g.items.find(a=>a.id===id&&a.part===part&&a.side===1);
const hub=a=>({x:a.cx,y:a.cy});

test('两篇各十二卷，所有卷都有能显示的提示、目标、分数和节拍，只有末卷进入天象',()=>{
  for(const levels of [chapters,moonChapters]){
    assert.equal(levels.length,12);
    assert.equal(new Set(levels.map(l=>l.index)).size,12);
    for(const [i,l] of levels.entries()){
      assert.ok(l.hint&&l.goal&&l.measure);
      assert.ok(l.beat>0&&l.points>0&&l.seconds>0&&l.quota>0);
      assert.equal(Boolean(l.finale),i===levels.length-1);
    }
  }
  assert.equal(new Set([...chapters,...moonChapters].map(l=>l.title)).size,24);
});

test('连枝和织锦整组收取，缺一尾时鱼和分数保持原样',()=>{
  for(const title of ['连枝','织锦','流萤','渔火']){
    const {run:g}=setup(title);
    const first=find(g,0);
    const size=g.items.length;
    circle(g,first,32);
    assert.equal(g.progress,0);
    assert.equal(g.items.length,size);
    assert.equal(g.score,0);
    circle(g,hub(first),103);
    assert.equal(g.progress,1,title);
    assert.equal(g.score,g.level.points);
    assert.equal(g.count,title==='织锦'?3:2);
    assert.equal(g.items.length,size-g.level.group.length*(g.mirrored?2:1));
    assert.equal(g.mirroredStrokes.size,g.mirrored?1:0);
  }
});

test('流霞的颜色按有效笔迹推进，错色、多圈同色和混色都不能跳过轮次',()=>{
  const {run:g}=setup('流霞');
  const first=find(g,0),other=find(g,1),same=find(g,2);
  assert.match(formationHint(g),/红鲤/);
  circle(g,other,42);
  Object.assign(same,{x:first.x+12,y:first.y});
  circle(g,first,42);
  Object.assign(other,{x:first.x-12,y:first.y});
  circle(g,first,42);
  assert.equal(g.misses,3);
  assert.equal(g.progress,0);
  assert.equal(g.score,0);
  advance(g,.05);
  circle(g,first,46);
  assert.match(formationHint(g),/金鲤/);
  circle(g,other,46);
  assert.equal(g.progress,2);
  assert.equal(g.score,410);
});

test('护莲只收花外的鱼，镜像侧收鱼不会移除莲花',()=>{
  for(const title of ['护莲','对影']){
    const {run:g}=setup(title);
    const plant=find(g,0),fish=find(g,0,1);
    circle(g,{x:(plant.x+fish.x)/2,y:(plant.y+fish.y)/2},70);
    assert.equal(g.misses,1);
    assert.ok(g.items.includes(plant)&&g.items.includes(fish));
    circle(g,fish,43,{touch:true});
    assert.equal(g.progress,1);
    assert.equal(g.count,g.mirrored?2:1);
    assert.equal(g.items.filter(a=>a.kind==='lotus').length,g.level.quota*(g.mirrored?2:1));
  }
});

test('对影的鱼落在笔迹边缘时整对收取，保留同号莲花',()=>{
  const {run:g,events}=setup('对影');
  const x=228.41031004817617,y=288.23192250604666;
  for(const fish of g.items.filter(a=>a.kind==='silver'&&a.id===1)){
    fish.x=fish.side===1?x:g.w-x;
    fish.y=y;
  }
  assert.notEqual(g.w-(g.w-x),x);
  g.begin({x,y:y-22});
  for(const [px,py] of [[x,y+22],[x-41,y+22],[x-41,y-22],[x,y-22]])g.drag({x:px,y:py});
  g.release();
  assert.equal(g.progress,1);
  assert.equal(g.count,2);
  assert.equal(g.items.filter(a=>a.id===1&&a.kind==='silver').length,0);
  assert.equal(g.items.filter(a=>a.id===1&&a.kind==='lotus').length,2);
  assert.equal(g.items.filter(a=>a.kind==='vortex').length,g.level.danger);
  assert.deepEqual(events.find(e=>e.type==='capture').items.map(a=>a.side),[1,-1]);
});

test('双星、双珠和双鲤的单侧命中只展开对应目标，不带入同号墨涡或遗漏另一侧',()=>{
  for(const title of ['河汉','潮镜','晦明']){
    const {run:g}=setup(title);
    const first=find(g,0);
    const caught=formationCatch(g,[first],[]);
    assert.equal(caught.units,1,title);
    assert.equal(caught.items.length,2);
    assert.ok(caught.items.every(a=>a.kind===first.kind&&a.id===0));
  }
  const {run:g}=setup('渔火');
  assert.equal(formationCatch(g,[find(g,0)],[]).units,0);
  const both=formationCatch(g,[find(g,0),find(g,0,1)],[]);
  assert.equal(both.units,1);
  assert.deepEqual(both.items.map(a=>a.kind),['lamp','lamp','koi','koi']);
});

test('回风、扶摇和龙庭的顺逆向按合圈路径计算，误画不消耗目标',()=>{
  for(const title of ['回风','扶摇','龙庭']){
    const {run:g,events}=setup(title);
    for(let i=0;i<2;i++){
      const a=find(g,i),p=hub(a),r=title==='扶摇'?106:54;
      const direction=i?-1:1;
      circle(g,p,r,{direction:-direction});
      assert.equal(g.progress,i);
      assert.ok(g.items.includes(a));
      assert.equal(g.misses,i+1);
      assert.equal(g.snared,0);
      assert.equal(events.findLast(e=>e.type==='miss').message,i?'沿箭头逆时针画圈':'沿箭头顺时针画圈');
      circle(g,p,r,{direction});
      assert.equal(g.progress,i+1,title);
    }
  }
});

test('跃门按合圈时刻判定，首轮四门收齐才补第二轮',()=>{
  const {run:g}=setup('跃门');
  circle(g,find(g,1),50);
  assert.equal(g.progress,0);
  for(const i of [0,2])circle(g,find(g,i),60);
  assert.equal(g.items.length,2);
  advance(g,1.7);
  for(const i of [1,3])circle(g,find(g,i),60);
  assert.equal(g.progress,4);
  assert.equal(g.items.length,4);
  assert.equal(g.phase,'active');
  assert.match(formationHint(g),/第二轮/);
  for(const i of [1,3])circle(g,find(g,i),60);
  advance(g,1.7);
  for(const i of [0,2])circle(g,find(g,i),60);
  assert.equal(g.phase,'passing');
  assert.equal(g.progress,8);
  assert.equal(g.items.length,0);
});

test('退潮时不能取珠，贝壳打开后立即可收，影龙碰涡整笔作废',()=>{
  const {run:g}=setup('潮生');
  const closed=g.items.find(a=>!a.lit);
  circle(g,closed,50);
  assert.equal(g.progress,0);
  advance(g,2);
  assert.ok(closed.lit);
  circle(g,closed,50);
  assert.equal(g.progress,1);
  const {run:m}=setup('潮镜');
  const open=find(m,0);
  const vortex=m.items.find(a=>a.kind==='vortex');
  Object.assign(vortex,{x:m.w-open.x,y:open.y});
  circle(m,open,45);
  assert.equal(m.remaining,m.level.seconds-3);
  assert.equal(m.progress,0);
  assert.equal(m.history.length,0);
});

test('星路不能跳号，镜像两侧只记一次，已亮星不重复计分',()=>{
  for(const title of ['拾阳','北斗','河汉']){
    const {run:g}=setup(title);
    const first=find(g,0);
    circle(g,find(g,1),38);
    assert.equal(g.progress,0);
    circle(g,first,38);
    circle(g,first,38);
    assert.equal(g.progress,1);
    assert.equal(g.count,0);
    assert.equal(g.score,g.level.points);
    assert.equal(g.history.length,1);
    assert.ok(find(g,1).lit);
  }
});

test('宫商角徵羽五铃按五声音阶发声，余音高一个八度',()=>{
  const music=new Music();
  music.ctx={};
  const pitches=[];
  music.tone=f=>pitches.push(f);
  for(let i=0;i<tones.length;i++){
    pitches.length=0;
    music.cue({type:'capture',note:i});
    const ratio=pitches[0]/392;
    assert.ok(Math.abs(12*Math.log2(ratio)-[0,2,4,7,9][i])<.001,tones[i]);
    assert.equal(pitches.at(-1),pitches[0]*2);
  }
});

test('弦歌错音不推进，十二音能重复使用同一组五铃，空圈不会打乱乐谱',()=>{
  const {run:g,events}=setup('弦歌');
  circle(g,find(g,1),52);
  assert.equal(g.progress,0);
  assert.equal(g.misses,1);
  assert.equal(scoreNotes.length,g.level.quota);
  for(const [i,n] of scoreNotes.entries()){
    assert.match(formationHint(g),new RegExp(tones[n]));
    circle(g,find(g,n),52);
    assert.equal(g.progress,i+1);
    assert.equal(g.items.length,5);
  }
  assert.equal(g.phase,'passing');
  assert.equal(g.count,0);
  assert.deepEqual(events.filter(e=>e.type==='capture').map(e=>e.note),scoreNotes);
});

test('重试本卷只撤回该卷的分数、最高连击、最佳一笔和镜像回放，不能叠加失败成绩',()=>{
  const {run:g}=setup('北斗');
  playFormation(g,true);advance(g,1.6);
  const points=g.score;
  const history=structuredClone(g.history);
  assert.equal(g.level.title,'流萤');
  assert.equal(g.bestStroke,null);
  for(let i=0;i<2;i++){
    circle(g,hub(find(g,0)),107);
    assert.equal(g.count,2);
    assert.ok(g.bestStroke);
    const before=g.score;
    g.retry();
    assert.equal(g.score,before);
    advance(g,38);
    assert.equal(g.phase,'done');
    g.retry();
    assert.equal(g.phase,'ready');
    assert.equal(g.level.title,'流萤');
    assert.equal(g.score,points);
    assert.equal(g.count,0);
    assert.equal(g.bestChain,7);
    assert.equal(g.bestStroke,null);
    assert.deepEqual(g.history,history);
    assert.equal(g.remaining,35);
  }
  g.enter(7);
  circle(g,find(g,0),45);
  assert.equal(g.mirroredStrokes.size,1);
  advance(g,40);
  g.retry();
  assert.equal(g.mirroredStrokes.size,0);
  assert.deepEqual(g.history,history);
  assert.equal(g.score,points);
});

test('十八个新增卷可逐卷研习、转屏、独立结算，不能写入正式成绩和印章',()=>{
  const book=new Collection();
  for(const level of [...chapters,...moonChapters].filter(l=>l.form)){
    const {run:g,events}=setup(level.title,true);
    g.begin(g.center);
    for(const [w,h] of [[740,740],[1750,740],[560,1212]]){
      g.resize(w,h);
      assert.ok(!g.drawing);
      advance(g,16);
      assert.ok(g.items.every(a=>a.x>0&&a.x<w&&a.y>0&&a.y<h));
    }
    playFormation(g,true);
    book.collect(g);
    advance(g,2);
    assert.equal(g.remaining,level.seconds);
    assert.equal(g.level.title,level.title);
    assert.equal(g.phase,'done');
    assert.ok(g.won);
    assert.equal(events.filter(e=>e.type==='end').length,1);
    assert.equal(book.finish(g),false);
  }
  assert.deepEqual(book.fresh,[]);
  assert.deepEqual(book.scores,{sun:0,moon:0});
});
