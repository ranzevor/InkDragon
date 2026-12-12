import test from 'node:test';
import assert from 'node:assert/strict';
import { Journey, contains, distance } from '../game/rules.js';
import { rng } from '../game/ink.js';
import { playFormation } from './strokes.js';

const pi = Math.PI;

function play(width = 1315, height = 740, seed = 1) {
  const events = [];
  const run = new Journey(width, height, e => events.push(e), rng(seed));
  run.start();
  return { run, events };
}

function advance(run, seconds) {
  for (let i = 0; i < Math.round(seconds * 120); i++) run.step(1 / 120);
}

function loop(run, center, radius, { frames = 44, seconds = 0, touch = false, sign = 1 } = {}) {
  const { x, y } = center;
  run.begin({ x: x + radius, y }, touch);
  for (let i = 1; i <= frames; i++) {
    advance(run, seconds / frames);
    const a = sign * i * 2 * pi / frames;
    run.drag({ x: x + radius * Math.cos(a), y: y + radius * Math.sin(a) });
  }
  run.release();
}

test('凹形笔迹只收实际围住的目标，顺逆方向一致', () => {
  const line = [[0, 0], [9, 0], [9, 3], [3, 3], [3, 9], [0, 9]].map(([x, y]) => ({ x, y }));
  for (const polygon of [line, line.toReversed()]) {
    assert.equal(contains(polygon, { x: 1, y: 7 }), true);
    assert.equal(contains(polygon, { x: 7, y: 7 }), false);
  }
});

test('首笔前不计时，未闭合、空圈和抬笔取消均不计分', () => {
  const { run } = play();
  advance(run, 35);
  assert.equal(run.remaining, 30);
  run.begin({ x: 180, y: 250 });
  run.drag({ x: 930, y: 250 });
  run.release(false);
  loop(run, { x: 110, y: 500 }, 50);
  assert.equal(run.score, 0);
  assert.equal(run.history.length, 0);
  assert.equal(run.drawing, false);
  assert.equal(run.items.length, 7);
});

test('极少采样点也能合圈，一次收两尾得 400 分且只触发一次', () => {
  for (const sign of [1, -1]) {
    const { run, events } = play();
    loop(run, run.center, 110, { frames: 4, sign });
    run.release();
    assert.equal(run.score, 400);
    assert.equal(run.progress, 2);
    assert.equal(run.bestLoop, 2);
    assert.equal(run.items.length, 7);
    assert.equal(events.filter(e => e.type === 'capture').length, 1);
  }
});

test('超过龙身长度的起笔点不能继续用于合圈', () => {
  const { run } = play();
  loop(run, run.center, 245, { frames: 90 });
  assert.equal(run.progress, 0);
  assert.equal(run.history.length, 0);
});

test('计时结束只结算一次，重开清除当局记录', () => {
  const { run, events } = play();
  loop(run, run.center, 110);
  advance(run, 3.6);
  assert.equal(run.chain, 0);
  assert.equal(run.bestChain, 1);
  advance(run, 30);
  const end = events.filter(event => event.type === 'end');
  assert.equal(end.length, 1);
  assert.equal(end[0].won, false);
  loop(run, run.center, 110);
  assert.equal(run.score, 400);
  run.start();
  assert.equal(run.score, 0);
  assert.equal(run.bestStroke, null);
  assert.equal(run.history.length, 0);
  assert.equal(run.phase, 'ready');
});

test('一圈同时包住鱼和墨涡时，扣三秒，鱼仍留在原处', () => {
  const { run, events } = play();
  run.enter(1);
  const fish = run.items.find(a => a.kind === 'koi');
  Object.assign(fish, { x: run.center.x - 27, y: run.center.y });
  loop(run, run.center, 55);
  assert.equal(run.remaining, 29);
  assert.equal(run.progress, 0);
  assert.ok(run.items.includes(fish));
  assert.equal(events.filter(e => e.type === 'penalty').length, 1);
  assert.equal(run.history.length, 0);
});

test('窗口尺寸变化会抬笔并保持已取得的分数', () => {
  const { run } = play();
  loop(run, run.center, 110);
  run.begin({ x: 115, y: 200 });
  run.drag({ x: 600, y: 610 });
  run.resize(560, 1212);
  assert.equal(run.drawing, false);
  assert.equal(run.score, 400);
  assert.ok(run.items.every(a => a.x >= 0 && a.x <= 560 && a.y >= 0 && a.y <= 1212));
  assert.ok(run.history.flat().every(p => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1));
});

test('尚未收齐金鲤时，围住日轮也不会提前过关', () => {
  const { run } = play();
  run.enter(run.levels.length-1);
  loop(run, run.center, 100);
  assert.equal(run.unlocked, false);
  assert.equal(run.phase, 'active');
  assert.equal(run.progress, 0);
});

for (const [width, height, touch] of [[1315, 740, false], [560, 1212, true], [740, 740, true], [1750, 740, false]]) {
  test('逐日十二卷连续通关与笔迹回放 ' + width + '×' + height, () => {
    const { run, events } = play(width, height, 17);
    loop(run, run.center, run.unit * .148, { seconds: .55, touch });
    for (let i = 0; i < 45 && !run.unlocked; i++) {
      if (run.phase === 'passing') advance(run, 1.6);
      assert.ok(run.canDraw);
      if (run.level.form) {
        playFormation(run,touch);
        continue;
      }
      const dangers = run.items.filter(a => a.kind === 'vortex');
      const gap = p => Math.min(...dangers.map(a => distance(a, p)));
      const candidates = run.items.filter(a => a.kind !== 'vortex');
      const target = candidates.sort((a, b) => gap(b) - gap(a))[0];
      const radius = Math.min(run.unit * .126, Math.max(gap(target) * .65, 46));
      loop(run, target, radius, { touch, seconds: .63, sign: i % 2 ? -1 : 1 });
      if (run.phase === 'active') advance(run, .37);
    }
    assert.equal(run.unlocked, true);
    assert.equal(run.items.length, 0);
    assert.deepEqual(events.filter(e => e.type === 'stage').map(e => e.stage), Array.from({length:12},(_,i)=>i));
    loop(run, run.center, run.sunRadius * .51);
    assert.equal(run.phase, 'active');
    assert.ok(events.some(e => e.type === 'miss' && e.message));
    loop(run, run.center, run.sunRadius * 1.37, { touch, seconds: .8 });
    assert.equal(run.phase, 'dawn');
    assert.ok(run.count >= 25+10+8+6+6+8+12+10+9);
    assert.equal(run.history.length, events.filter(e => e.type === 'capture').length + 1);
    assert.ok(run.bestStroke.length > 0);
    advance(run, 6);
    assert.equal(run.phase, 'done');
    assert.equal(events.at(-1).won, true);
  });
}
