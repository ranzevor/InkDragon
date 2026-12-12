import test from 'node:test';
import assert from 'node:assert/strict';
import {dayAt} from '../game/challenge.js';
import {Collection} from '../game/records.js';
import {entryFor,submitEntry,syncProgress,toyFeatures,rankings,ProgressConflict} from '../game/online.js';

test('仅用支持的榜单和云存档能力，不联网也能进入本地挑战',async()=>{
  const none={cloud:false,rank:false,mine:false,publish:false};
  assert.deepEqual(await toyFeatures(null),none);
  const host={isSupport:async name=>name!=='setCloudStorage',
    getCloudStorage(){},setCloudStorage(){},getRankList(){},submitScore(){}};
  assert.deepEqual(await toyFeatures(host),{...none,rank:true,publish:true});
  host.isSupport=()=>{throw Error('offline')};
  assert.deepEqual(await toyFeatures(host),none);
});

test('同步只写进度键，取最高分、最远卷、当日最佳与两端印章并集',async()=>{
  const c=new Collection();
  const date=dayAt();
  c.merge({sun:4000,moon:2200,chain:13,stamps:['丰收'],daily:{day:date,score:850}});
  let writes=0;
  let cloud=JSON.stringify({sun:1200,moon:5600,endless:9300,rounds:4,chain:11,stamps:['知音','错误'],daily:{day:date-1,score:9900}});
  const host={
    getCloudStorage:async keys=>{
      assert.deepEqual(keys,['molong_progress_1']);
      return {molong_progress_1:cloud};
    },
    setCloudStorage:async items=>{
      assert.deepEqual(Object.keys(items),['molong_progress_1']);
      writes++;cloud=items.molong_progress_1;
      assert.ok(Buffer.byteLength(cloud)<=1024);
    }
  };
  await syncProgress(host,c);
  assert.deepEqual(JSON.parse(cloud),{sun:4000,moon:5600,endless:9300,rounds:4,chain:13,
    daily:{day:date,score:850},stamps:['丰收','知音']});
  assert.deepEqual(c.fresh,[]);
  await syncProgress(host,c);
  assert.equal(writes,1);
  cloud='bad json';
  await assert.rejects(syncProgress(host,c));assert.equal(writes,1);
  host.getCloudStorage=async()=>{throw Error('network')};
  await assert.rejects(syncProgress(host,c));assert.equal(writes,1);
  assert.equal(c.today(),850);
});

test('同步失败不抹掉本地进度，同步期间取得的新成绩合并后仍可读取',async()=>{
  const c=new Collection();
  const host={getCloudStorage:async()=>{
    c.merge({moon:2200,chain:9,stamps:['并蒂']});
    return {molong_progress_1:JSON.stringify({moon:1200,sun:900,chain:-2,stamps:['知音']})};
  },setCloudStorage:async()=>{throw Error('quota')}};
  await assert.rejects(syncProgress(host,c));
  assert.equal(c.scores.moon,2200);assert.equal(c.chain,9);
  assert.deepEqual([...c.stamps],['并蒂','知音']);
});

test('两台设备同时读到旧进度，写后合并两端分数、印章与当日成绩',async()=>{
  const a=new Collection(),b=new Collection(),day=dayAt();
  a.merge({sun:9000,stamps:['丰收'],daily:{day,score:480}});
  b.merge({moon:7000,stamps:['知音'],daily:{day,score:650}});
  const key='molong_progress_1';
  let cloud={},reads=0,writes=0;
  const api={
    async getCloudStorage(){reads++;return {...cloud}},
    async setCloudStorage(value){
      assert.ok(reads>=2);
      writes++;cloud={...value};
    }
  };
  await Promise.all([syncProgress(api,a),syncProgress(api,b)]);
  const result=JSON.parse(cloud[key]);
  assert.equal(result.sun,9000);
  assert.equal(result.moon,7000);
  assert.deepEqual(result.daily,{day,score:650});
  assert.deepEqual(result.stamps,['丰收','知音']);
  const count=writes;
  result.stamps.reverse();
  cloud[key]=JSON.stringify(result);
  await syncProgress(api,b);
  assert.equal(writes,count);
  assert.equal(b.scores.sun,9000);
});

test('写入中取得新成绩与印章，读回包含新进度才完成同步',async()=>{
  const local=new Collection();
  local.merge({sun:211});
  let cloud={},writes=0;
  const api={
    async getCloudStorage(){return {...cloud}},
    async setCloudStorage(value){
      cloud=value;
      if(++writes===1)local.merge({sun:777,stamps:['丰收']});
    }
  };
  await syncProgress(api,local);
  const result=JSON.parse(cloud.molong_progress_1);
  assert.equal(result.sun,777);
  assert.deepEqual(result.stamps,['丰收']);
  assert.equal(writes,2);
});

test('持续冲突有重试上限，读回错误不报成功也不反复写入',async()=>{
  const local=new Collection();
  local.merge({chain:15});
  let writes=0;
  const api={
    async getCloudStorage(){return {molong_progress_1:JSON.stringify({moon:512})}},
    async setCloudStorage(){writes++}
  };
  await assert.rejects(syncProgress(api,local),ProgressConflict);
  assert.equal(writes,3);
  assert.equal(local.scores.moon,512);
  assert.equal(local.chain,15);
  api.getCloudStorage=async()=>{if(writes>3)throw Error('offline');return {}};
  await assert.rejects(syncProgress(api,local),/offline/);
  assert.equal(writes,4);
  api.getCloudStorage=async()=>[];
  await assert.rejects(syncProgress(api,local),/read/);
  assert.equal(writes,4);
});

test('今日分、无尽分、主线连击三榜分开，跨日与越界分数不提交',async()=>{
  const sent=[];
  const host={submitScore:async payload=>sent.push(payload)};
  const run={phase:'done',day:dayAt(),score:6500,bestChain:7,won:true};
  for(const challenge of ['daily','endless',null])await submitEntry(host,entryFor({...run,challenge}));
  assert.deepEqual(sent,[{board:1,score:6500},{board:2,score:6500},{board:3,score:7}]);
  for(const bad of [{key:'daily',day:dayAt()-1,score:30},{key:'now',score:80},
    ...[0,Infinity,1.5,-10,16777216].map(score=>({key:'endless',score}))]){
    await assert.rejects(submitEntry(host,bad));
  }
  assert.equal(sent.length,3);
  assert.equal(entryFor({...run,phase:'passing'}),null);
  assert.equal(entryFor({...run,practice:true}),null);
});

test('排行榜使用对应周期，我的排名不可用时仍可展示前十名',async()=>{
  const requests=[];
  const host={
    getRankList:async opt=>{
      requests.push(opt);
      return Array.from({length:11},(_,i)=>({rank:i+1,nickname:'画客',score:1000-i}));
    },
    getMyRank:async opt=>{assert.equal(opt.period,'day');throw Error('offline')}
  };
  const daily=await rankings(host,'daily',true);
  assert.equal(daily.list.length,10);
  assert.equal(daily.me,null);
  host.getMyRank=()=>{throw Error('signed out')};
  const endless=await rankings(host,'endless',true);
  assert.equal(endless.list.length,10);
  assert.equal(endless.me,null);
  await rankings(host,'chain',false);
  assert.deepEqual(requests,[{board:1,period:'day',limit:10},{board:2,period:'all',limit:10},{board:3,period:'all',limit:10}]);
});
