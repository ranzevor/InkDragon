import test from 'node:test';
import assert from 'node:assert/strict';
import {Collection,seals} from '../game/records.js';
import {connectHost} from '../game/host.js';
import {saveScroll} from '../game/scroll.js';

test('浏览器下载画笺时按实际篇名和成绩命名 PNG',()=>{
  for(const [moon,title] of [[false,'逐日'],[true,'追月']]){
    let saved;
    const canvas={
      ownerDocument:{createElement:tag=>{
        assert.equal(tag,'a');
        return {click(){saved=this}};
      }},
      toDataURL:type=>'data:'+type+';base64,abc'
    };
    saveScroll(canvas,{moon,score:10810});
    assert.equal(saved.download,'墨龙-'+title+'-10810.png');
    assert.equal(saved.href,'data:image/png;base64,abc');
  }
});

function storage(t,values={}){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map(Object.entries(values));
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value))
  }});
  t.after(()=>{
    if(old)Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  });
  return data;
}

test('旧逐日纪录和声音偏好不被追月写入覆盖，纪录只增不降',t=>{
  const data=storage(t,{'molong.best':'5620','molong.sound':'off'});
  const a=new Collection(),b=new Collection();
  assert.deepEqual(a.scores,{sun:5620,moon:0});
  assert.equal(a.finish({moon:true,score:980}),true);
  assert.equal(b.finish({moon:true,score:700}),false);
  assert.equal(b.finish({moon:false,score:210}),false);
  assert.equal(b.finish({moon:false,score:7010,practice:true}),false);
  assert.deepEqual(new Collection().scores,{sun:5620,moon:980});
  assert.equal(a.finish({moon:false,score:7440}),true);
  assert.deepEqual(new Collection().scores,{sun:7440,moon:980});
  assert.equal(data.get('molong.sound'),'off');
});

test('印章按条件逐枚解锁，失败不撤销，再次开局不重复报新印',t=>{
  storage(t);
  const a=new Collection();
  const run={moon:false,bestLoop:2,bestChain:5,stage:1,phase:'passing',snared:1};
  a.collect(run);
  assert.equal(a.stamps.size,0);
  a.collect({...run,bestLoop:3,bestChain:6,snared:0});
  assert.deepEqual(a.fresh,['丰收','行云','澄波']);
  a.collect({...run,stage:2,phase:'dawn',won:true});
  a.begin();
  assert.equal(a.fresh.length,0);
  a.collect({...run,bestLoop:5,bestChain:9,snared:0});
  assert.equal(a.fresh.length,0);
  a.collect({moon:true,stage:0,progress:5,elapsed:20.01});
  a.collect({moon:true,stage:1,mirrorBest:1});
  assert.equal(a.fresh.length,0);
  a.collect({moon:true,stage:0,progress:5,elapsed:20});
  a.collect({moon:true,stage:1,mirrorBest:2});
  a.collect({moon:true,stage:2,won:true,snared:1});
  assert.deepEqual(a.fresh,['流灯','重影','望舒']);
  const b=new Collection();
  assert.equal(b.stamps.size,7);
  b.collect({moon:true,stage:2,won:true,snared:0,practice:true});
  assert.equal(b.stamps.size,7);
  b.collect({moon:true,stage:2,won:true,snared:0});
  assert.deepEqual(b.fresh,['清辉']);
  assert.equal(b.stamps.size,8);
  for(const [moon,title] of [[false,'护莲'],[false,'扶摇'],[true,'弦歌'],[true,'潮镜']]){
    const g={moon,level:{title},phase:'passing'};
    b.collect({...g,misses:1});
    b.collect({...g,snared:1});
    b.collect({...g,practice:true});
    b.collect({...g,phase:'active'});
  }
  assert.equal(b.stamps.size,8);
  for(const title of ['连枝','护莲','跃门','扶摇'])b.collect({moon:false,level:{title},phase:'passing'});
  for(const title of ['北斗','弦歌','渔火','潮镜'])b.collect({moon:true,level:{title},phase:'passing'});
  assert.equal(b.stamps.size,16);
  assert.deepEqual(new Collection().stamps,b.stamps);
  assert.deepEqual(b.stamps,new Set(Object.values(seals).flat().map(s=>s.name)));
});

test('无效存档不影响开局，拒绝读写时本次游戏仍可正常记分和集印',t=>{
  storage(t,{'molong.best':'NaN','molong.moon.best':'-1','molong.seal.丰收':'0'});
  const a=new Collection();
  assert.deepEqual(a.scores,{sun:0,moon:0});
  assert.equal(a.stamps.size,0);
  Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('unavailable')}});
  const b=new Collection();
  b.collect({moon:false,bestLoop:4});
  assert.ok(b.stamps.has('丰收'));
  assert.ok(b.finish({moon:true,score:320}));
  assert.equal(b.scores.moon,320);
});

test('容器初始安全区、旋转后边距、画笺保存以及不支持 SDK 的浏览器',async()=>{
  const styles=new Map(),style={setProperty:(name,value)=>styles.set(name,value)};
  let update,resize=0,req;
  const save=await connectHost({
    isSupport:async()=>true,
    getContainerState:async()=>({safeArea:{top:33,left:20}}),
    onContainerChange:callback=>{update=callback},
    saveImageToAlbum:p=>{req=p}
  },style,()=>resize++);
  assert.equal(styles.get('--toy-top'),'33px');
  assert.equal(styles.get('--toy-left'),'20px');
  assert.equal(req,undefined);
  update({safeArea:{right:60,top:-1,bottom:'bad'}});
  assert.equal(resize,2);
  assert.equal(styles.get('--toy-right'),'60px');
  for(const side of ['top','bottom','left'])assert.equal(styles.get('--toy-'+side),'0px');
  await save({toDataURL:type=>type});
  assert.equal(req.base64Data,'image/png');
  const formats=[];
  await save({toDataURL:(type,q)=>{formats.push([type,q]);return q===.8?'small':{length:4800001}}});
  assert.deepEqual(formats,[['image/png',undefined],['image/jpeg',.92],['image/jpeg',.8]]);
  assert.equal(req.base64Data,'small');
  assert.equal(await connectHost(null,style,()=>{}),null);
  assert.equal(await connectHost({isSupport:async()=>{throw new Error('offline')}},style,()=>{}),null);
});
