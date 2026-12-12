import test from 'node:test';
import assert from 'node:assert/strict';
import {Journey} from '../game/rules.js';
import {dayAt,challengeRound,strokeNote} from '../game/challenge.js';
import {chapters,moonChapters,scoreNotes} from '../game/chapters.js';
import {playFormation,advance,circle} from './strokes.js';
import {Collection} from '../game/records.js';
import {Gallery,keepsake} from '../game/gallery.js';
import {entryFor} from '../game/online.js';
import {Music} from '../game/music.js';

test('北京时间零点换题，每 18 天轮过全部试炼，谱序和箭头不改动原卷',()=>{
  const midnight=Date.parse('2026-12-12T00:00:00+08:00');
  const today=dayAt(midnight);
  assert.equal(dayAt(midnight-1),today-1);
  assert.equal(dayAt(midnight+86399999),today);
  const saved=JSON.stringify([chapters,moonChapters,scoreNotes]);
  const levels=new Set();
  for(let i=0;i<18;i++){
    const a=challengeRound('daily',today+i);
    const b=challengeRound('daily',dayAt(midnight+(i+1)*86400000-1));
    assert.deepEqual(a,b);
    levels.add(a.level.title);
    assert.notEqual(a.level,(a.moon?moonChapters:chapters)[a.stage]);
  }
  assert.equal(levels.size,18);
  assert.equal(JSON.stringify([chapters,moonChapters,scoreNotes]),saved);
});

test('同日同场同分，手机和桌面每日一卷均可完成，成功后不会进入相邻主线卷',()=>{
  const g=new Journey(1336,740),peer=new Journey(1336,740);
  for(let i=0;i<18;i++){
    const day=dayAt()+i;
    for(const [w,h,touch] of [[1336,740,false],[560,1180,true]]){
      g.start('daily',null,day);
      g.resize(w,h);
      peer.resize(w,h);peer.start('daily',null,day);
      advance(g,5);
      assert.equal(g.remaining,g.level.seconds);
      assert.deepEqual(g.items,peer.items);
      playFormation(g,touch);
      playFormation(peer,touch);
      assert.equal(g.score,peer.score);
      assert.equal(g.passBonus,Math.ceil(g.remaining)*20+g.roundInfo.vow.reward(g));
      const level=g.level.title;
      advance(g,2);
      assert.equal(g.level.title,level);
      assert.equal(g.phase,'done');
      assert.ok(g.won);
      assert.equal(entryFor(g,day).score,g.score);
      assert.equal(entryFor(g,day+1),null);
    }
  }
});

test('无尽连过两轮，日月轮换，时限逐步缩短，分数累计而轨迹和音符有界',()=>{
  const g=new Journey(560,1160);
  g.start('endless',null,20799);
  let score=0;
  const titles=new Set();
  const start=g.moon;
  for(let i=0;i<36;i++){
    assert.equal(g.round,i);
    assert.equal(g.moon,i%2?!start:start);
    assert.equal(g.history.length,0);
    assert.ok(g.tune.length<=16);
    const base=(g.moon?moonChapters:chapters)[g.stage];
    assert.equal(g.remaining,Math.ceil(base.seconds*Math.max(.65,1-.05*Math.floor(i/3))));
    titles.add(g.level.title);
    if(i===17)assert.equal(titles.size,18);
    playFormation(g,true);
    assert.ok(g.score>score);
    score=g.score;
    advance(g,1.7);
    assert.equal(g.phase,'ready');
    assert.equal(g.score,score);
  }
  g.begin(g.center);g.release();advance(g,48);
  assert.equal(g.phase,'done');
  assert.equal(g.won,false);
  assert.equal(entryFor(g).key,'endless');
  g.retry();
  assert.equal(g.phase,'done');
  g.start('moon');
  assert.equal(g.challenge,null);assert.equal(g.stage,0);assert.equal(g.score,0);
  assert.equal(g.level,moonChapters[0]);
});

test('挑战独立于两篇印谱，未完成日卷、过期日卷与研习均不入榜',()=>{
  const c=new Collection(),g=new Journey(1100,740);
  g.start('daily');
  g.begin(g.center);g.release();advance(g,50);
  assert.equal(entryFor(g),null);assert.equal(c.finish(g),false);
  g.start('daily');playFormation(g,false);advance(g,2);
  c.collect(g);assert.equal(c.fresh.length,0);
  assert.equal(c.finish(g),true);assert.equal(c.finish(g),false);
  assert.equal(c.today(),g.score);assert.equal(c.today(g.day+1),0);
  const saved=g.score;
  g.start('endless');playFormation(g,false);advance(g,1.7);
  g.begin(g.center);g.release();advance(g,50);
  c.finish(g);
  assert.equal(c.endless,g.score);assert.equal(c.rounds,1);assert.equal(c.today(),saved);
  assert.deepEqual(c.scores,{sun:0,moon:0});assert.equal(c.chain,0);
  g.start('sun',2);playFormation(g,false);advance(g,2);
  assert.equal(entryFor(g),null);assert.equal(keepsake(g),null);
});

test('按落笔位置取五声音阶，音铃优先，重试会撤回本卷音符',()=>{
  const music=new Music(),notes=[];
  music.tone=f=>notes.push(f);
  for(let i=0;i<5;i++){
    const loop=[{x:100*i+50,y:300}];
    const n=strokeNote(loop,{},500,500);
    assert.equal(n,i);
    assert.equal(strokeNote(loop,{note:0},500,500),0);
    const high=strokeNote([{...loop[0],y:10}],{},500,500);
    assert.equal(high,n+5);
    music.inkNote(n);music.inkNote(high);
    assert.equal(notes.at(-3),notes.at(-6)*2);
  }
  const g=new Journey(1240,740);
  g.start();
  circle(g,g.center,103);
  assert.equal(g.tune.length,1);
  advance(g,33);g.retry();
  assert.deepEqual(g.tune,[]);
});

test('衔月五颗月珠实时奏出的主音与画笺回放一致',()=>{
  const music=new Music(),played=[],notes=[];
  music.ctx={};
  music.tone=f=>notes.push(f);
  const game=new Journey(1240,740,e=>{
    if(e.type!=='capture')return;
    notes.length=0;
    music.cue(e);
    played.push(notes[0]);
  });
  game.start('moon');
  game.enter(game.levels.length-1);
  for(let id=0;id<5;id++)circle(game,game.items.find(a=>a.kind==='pearl'&&a.id===id),52);
  assert.equal(game.progress,5);
  const replay=game.tune.map(pitch=>{
    notes.length=0;
    music.inkNote(pitch);
    return notes[0];
  });
  assert.deepEqual(replay,[587.33,493.88,440,392,880]);
  assert.deepEqual(played,replay);
});

test('藏画阁保存最近六幅，独立保留笔迹与乐句，空手失败不挤掉已有画笺',()=>{
  const gallery=new Gallery(),g=new Journey(960,740);
  for(let day=20750;day<20757;day++){
    g.start('daily',null,day);playFormation(g,false);advance(g,2);
    const card=gallery.add(g);
    assert.equal(card.day,day);
    assert.notEqual(card.bestStroke,g.bestStroke);
    assert.ok(card.tune.length>0&&card.tune.length<=16);
    assert.deepEqual(card.tune,g.tune.slice(-16));
  }
  assert.equal(gallery.cards.length,6);
  assert.equal(gallery.cards.at(-1).day,20751);
  g.start();
  assert.equal(gallery.add(g),null);
  assert.equal(gallery.cards.length,6);
});
