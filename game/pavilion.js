import {challengeRound,dayAt,dayLabel} from './challenge.js';
import {dragon,skins} from './dragon.js';
import {boards,rankings,entryFor,submitEntry,syncProgress,toyFeatures,ProgressConflict} from './online.js';
import {paintScroll} from './scroll.js';
import {inkName} from './gallery.js';
import {read,write} from './records.js';

const $=id=>document.getElementById(id);
const label=(id,value)=>{$(id).textContent=value};
const select=(element,on)=>element.setAttribute('aria-pressed',String(on));
const fmt=n=>n.toLocaleString('zh-CN');

export function pavilion({collection,gallery,game,launch,openCard,onSync}){
  const panel=$('pavilion');
  const pages=['trials','ranks','art'];
  const img=$('dragon');
  const publish=$('publish-score');
  let tab='trials',key='daily',features={},api,request=0;
  let pending=false,entry=null,submitting=null,submitted=null,shownDay;
  const owned=i=>skins[i]&&skins[i].need<=collection.stamps.size;
  const chosen=Number(read('molong.skin'));
  game.skin=Number.isInteger(chosen)&&owned(chosen)?chosen:0;

  function trials(){
    shownDay=dayAt();
    const {level,vow}=challengeRound('daily',shownDay);
    label('daily-date',dayLabel(shownDay)+'　·　今日同题');
    label('daily-title',level.title+'　'+level.seconds+' 秒');
    label('daily-rule',vow.name+' · '+vow.hint);
    label('daily-best','今日最高　'+fmt(collection.today())+' 分');
    label('endless-best','最远 '+collection.rounds+' 卷 · '+fmt(collection.endless)+' 分');
  }
  function equip(index){
    if(!owned(index))return;
    game.skin=index;
    label('skin-title','龙形 · '+skins[index].name+'　　集印 '+collection.stamps.size+' / 16');
    const c=$('specimen').getContext('2d');
    c.clearRect(0,0,840,170);
    const path=Array.from({length:155},(_,i)=>({x:88+i*4.3,y:86+36*Math.sin(i/14)}));
    dragon(c,img,path,1.1,{scale:1.96,skin:index});
    [...$('skin-picker').children].forEach((b,i)=>select(b,i===index));
  }
  function art(){
    gallery.refresh();
    $('skin-picker').replaceChildren(...skins.map((skin,i)=>{
      const b=document.createElement('button');
      b.textContent=skin.name;b.disabled=!owned(i);
      if(b.disabled){
        const s=document.createElement('small');s.textContent=skin.need+' 印';b.append(s);
      }
      b.onclick=()=>{equip(i);write('molong.skin',i)};
      return b;
    }));
    equip(game.skin);
    $('gallery').replaceChildren(...gallery.cards.map(card=>{
      const b=document.createElement('button'),preview=document.createElement('canvas');
      preview.width=240;preview.height=320;
      paintScroll(preview,card,img,$('landscape'),document.querySelector('h1 img'));
      b.append(preview,inkName(card)+' · '+fmt(card.score));
      b.title=dayLabel(card.day)+' · '+skins[card.skin].name;
      b.onclick=()=>openCard(card);
      return b;
    }));
    label('gallery-info',!gallery.cards.length?'正式闯关收鲤或试炼合圈后，在结算时留下一幅画笺。':
      gallery.saved===false?'本次画笺仅留在当前页面。':'点画笺可回放笔迹与琴音。画笺保存在此设备。');
  }
  function action(){
    const can=features.publish&&entry&&key===entry.key;
    publish.hidden=!can;
    if(can){
      const stale=entry.key==='daily'&&entry.day!==dayAt();
      publish.disabled=stale||!!submitting||submitted===entry;
      publish.textContent=stale?'已过换题时间':submitted===entry?'本局已提交':submitting?'正在提交…':
        '提交本局 '+fmt(entry.score)+' '+boards[key].unit;
    }
  }
  async function rank(){
    const id=++request;
    shownDay=dayAt();
    const board=boards[key];
    for(const b of $('board-picker').children)select(b,b.dataset.board===key);
    const best=key==='daily'?collection.today():collection[key];
    label('personal',board.name+' · 个人最佳 '+fmt(best)+' '+board.unit);
    $('rank-list').replaceChildren();
    $('cloud-row').hidden=!features.cloud;
    $('refresh-rank').hidden=!features.rank;
    action();
    if(!features.rank){label('online-state','在支持排行榜的哔哩哔哩 Toy 内可查看玩家排名。');return}
    label('online-state','正在读取龙榜…');
    $('refresh-rank').disabled=true;
    try{
      const {list,me}=await rankings(api,key,features.mine);
      if(id!==request)return;
      label('online-state',list.length?(me?.ranked?'我的名次 · 第 '+me.rank+' 名':'前十名'):'榜上尚无成绩');
      for(const row of list){
        const li=document.createElement('li'),place=document.createElement('b');
        const name=document.createElement('span'),points=document.createElement('strong');
        place.textContent=String(row.rank).padStart(2,'0');
        name.textContent=row.nickname||'无名客';points.textContent=fmt(row.score);
        li.append(place,name,points);$('rank-list').append(li);
      }
    }catch{
      if(id===request)label('online-state','暂时无法读取龙榜，请稍后刷新。');
    }finally{
      if(id===request)$('refresh-rank').disabled=false;
    }
  }
  publish.onclick=async()=>{
    if(!entry||key!==entry.key||publish.disabled)return;
    const current=submitting=entry;
    ++request;action();
    try{
      await submitEntry(api,current);submitted=current;
      if(panel.open&&tab==='ranks'&&entry===current&&key===current.key)rank();
    }catch(e){
      if(entry===current&&key===current.key){
        label('online-state',e.message==='expired'?'今日已换题，请重新挑战。':'未确认上榜，请登录后刷新或稍后重试。');
        $('refresh-rank').disabled=false;
      }
    }finally{submitting=null;action()}
  };
  $('sync-progress').onclick=async()=>{
    if(pending)return;
    pending=true;$('sync-progress').disabled=true;
    label('sync-state','正在合并纪录…');
    try{
      await syncProgress(api,collection);
      label('sync-state','已同步 · 最高分与印章合并完成');
    }catch(error){
      label('sync-state',error instanceof ProgressConflict?
        '存档仍在变化，请在另一台设备完成后再同步。':'同步未完成，请检查登录或网络后重试。');
    }finally{
      pending=false;$('sync-progress').disabled=false;
      onSync();
      if(panel.open)show(tab);
    }
  };
  function show(page){
    ++request;tab=page;
    collection.merge({});
    for(const name of pages){
      $(name).hidden=name!==page;
      select($('tab-'+name),name===page);
    }
    if(page==='art')art();
    else if(page==='trials')trials();
    else rank();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  for(const page of pages)$('tab-'+page).onclick=()=>{if(tab!==page)show(page)};
  $('trial-open').onclick=()=>show('trials');
  $('gallery-open').onclick=()=>show('art');
  $('board-open').onclick=()=>{key=entry?.key??game.challenge??'chain';show('ranks')};
  $('pavilion-close').onclick=()=>panel.close();
  panel.onclose=()=>{++request};
  for(const id of ['daily','endless'])$(id).onclick=()=>{
    if(shownDay!==dayAt()){trials();return}
    launch(id);
  };
  for(const b of $('board-picker').children)b.onclick=()=>{
    if(key!==b.dataset.board){key=b.dataset.board;rank()}
  };
  $('refresh-rank').onclick=rank;
  return {
    async connect(host){
      api=host;features=await toyFeatures(api);
      if(panel.open&&tab==='ranks')rank();
    },
    result(){entry=entryFor(game);submitted=null},
    checkDay(){if(panel.open&&tab!=='art'&&shownDay!==dayAt())show(tab)}
  };
}
