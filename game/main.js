import {Journey,clamp} from './rules.js';
import {chapters,moonChapters} from './chapters.js';
import {formationHint} from './formations.js';
import {Collection,routeOf,seals} from './records.js';
import {paintButton} from './ink.js';
import {Scene,drawDemo} from './scene.js';
import {Music} from './music.js';
import {paintScroll,saveScroll} from './scroll.js';
import {connectHost} from './host.js';
import {challengeTitle} from './challenge.js';
import {Gallery} from './gallery.js';
import {pavilion} from './pavilion.js';

const $=id=>document.getElementById(id);
const screen=$('screen'),board=$('world'),dialog=$('modal'),sound=new Music();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new Scene(board,$('dragon'),reduced,$('landscape'));
const game=new Journey(1200,740,onGame);
const collection=new Collection(),gallery=new Gallery();
let currentCard=null,printCard=null,replayFrame=0;
const downKeys=new Set();
let mode='home',guide=false,lock=false,pointer=null,keyboardDrawing=false;
let lastTick=0,elapsed=0,clock=0,playClock=0,accumulator=0,hintUntil=0,hint='',lastRender=0;
let lastWidth=0,lastHeight=0,lastDpr=0,stampUntil=0,selectedSeal='',saveToAlbum=null;
const coarse=matchMedia('(pointer:coarse)').matches;
const fixed=1/120;

function restore() {
  try {
    sound.on=localStorage.getItem('molong.sound')!=='off';
  } catch {}
}
function save(key,value) {
  try{localStorage.setItem('molong.'+key,String(value))}catch{}
}
function put(id,str) {
  if($(id).textContent!==str)$(id).textContent=str;
}
function icon(id,sym,label,key) {
  const el=$(id);
  el.querySelector('use').setAttribute('href','#'+sym);
  el.setAttribute('aria-label',label);el.title=label+' ('+key+')';
}
function soundIcon(){
  icon('sound',sound.on?'speaker':'muted',sound.on?'静音':'开启声音','M');
}
function fullscreenIcon(){
  const full=Boolean(document.fullscreenElement);
  icon('fullscreen',full?'shrink':'expand',full?'退出全屏':'全屏','F');
  $('fullscreen').hidden=mode==='playing'||!document.fullscreenEnabled;
}
async function toggleScreen(){
  if(!document.fullscreenEnabled)return;
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{fullscreenIcon()}
}
function toggleSound(){
  sound.setEnabled(!sound.on);save('sound',sound.on?'on':'off');soundIcon();
}
function cancelInput(){
  const id=pointer;pointer=null;
  if(id!==null&&board.hasPointerCapture(id))board.releasePointerCapture(id);
  keyboardDrawing=false;downKeys.clear();game.release(false);
}
function bestLabel(){
  const {sun,moon}=collection.scores;
  $('best').hidden=!(sun||moon);
  put('best',[sun?'逐日 '+sun.toLocaleString('zh-CN'):'',moon?'追月 '+moon.toLocaleString('zh-CN'):''].filter(Boolean).join('  ·  '));
}
function setMode(next) {
  mode=next;screen.dataset.mode=next;
  $('home').hidden=mode!=='home';
  $('result').hidden=mode!=='end';
  $('hud').hidden=mode!=='playing';
  $('freeze').hidden=mode!=='playing';
  bestLabel();
  updateSky();
  if(mode!=='playing') {
    cancelInput();scene.clear();$('sky').style.opacity='';put('announce','');
    if(mode==='home')game.phase='idle';
  }
  fullscreenIcon();
}
function updateSky(){
  const playing=mode==='playing';
  screen.classList.toggle('night',playing&&game.night);
  screen.classList.toggle('moonlit',playing&&game.moon);
  screen.dataset.scene=playing?(game.level.form??(game.level.finale?'finale':String(game.stage))):'';
  $('sky').style.opacity=playing&&game.stage===1&&!game.moon?'.32':'';
}
function resize(){
  const {width,height}=screen.getBoundingClientRect();
  if(!width||!height)return;
  if(width===lastWidth&&height===lastHeight&&lastDpr===window.devicePixelRatio)return;
  lastWidth=width;lastHeight=height;lastDpr=window.devicePixelRatio;
  const s=Math.min(width/560,height/740);
  const w=width/s,h=height/s;
  cancelInput();
  scene.resize(w,h,s);
  game.resize(w,h);
  if(scene.keys)scene.keys=game.center;
}
function say(str,seconds=2.6) {
  hint=str;hintUntil=game.runTime+seconds;put('announce',str);
}
function objective() {
  if(game.unlocked)return game.moon?'圈住任一半月，让双龙合璧':'绕日轮外沿画一整圈';
  if(game.level.form)return formationHint(game);
  if(coarse&&!game.moon&&!game.stage)return '用手指绕鱼画圈，让龙首碰回龙身';
  return game.level.hint;
}
function chapterMarks(){
  const row=$('folio');
  row.classList.toggle('trial',!!game.challenge);
  if(game.challenge){
    const str=(game.challenge==='daily'?'今日':'第 '+(game.round+1)+' 卷')+' · '+game.roundInfo.vow.name;
    row.textContent=str;row.setAttribute('aria-label',str);
    return;
  }
  row.setAttribute('aria-label','第 '+(game.stage+1)+' 卷，共 '+game.levels.length+' 卷');
  row.replaceChildren(...game.levels.map((level,i)=>{
    const mark=document.createElement('i');
    if(i===game.stage)mark.className='current';
    else if(i<game.stage&&!game.practice)mark.className='passed';
    return mark;
  }));
}
function onGame(e) {
  scene.effect(e,game);
  sound.cue(e);
  if(['capture','pass','dawn'].includes(e.type)){
    const before=collection.fresh.length;
    collection.collect(game);
    if(before<collection.fresh.length){
      put('stamp-toast','得印 · '+collection.fresh.slice(before).join(' '));
      stampUntil=game.runTime+2.35;
    }
  }
  switch(e.type) {
    case 'stage':
      updateSky();chapterMarks();
      $('hud').hidden=false;$('freeze').hidden=false;
      say(objective(),3.3);
      lastTick=0;
      break;
    case 'capture':
      if(!game.moon&&game.stage===0&&game.history.length===1)say('一圈多鲤有加分，松开可重新落笔',2.6);
      if(game.level.form)hintUntil=0;
      break;
    case 'unlock':cancelInput();say(objective(),99);break;
    case 'penalty':say(game.practice?'墨涡入圈，连击中断':'墨涡入圈，损失 3 秒',1.55);break;
    case 'lost':case 'pass':case 'dawn':
      cancelInput();$('freeze').hidden=true;$('hud').hidden=true;break;
    case 'end':finish(e.won);break;
  }
}
function hud() {
  const g=game;
  if(!g.canDraw)return;
  put('score',String(g.score).padStart(lastWidth<600?4:6,'0'));
  put('chain',g.chain>=2?'连击 × '+g.chain:'');
  put('chapter',g.level.title);
  const count=Math.min(g.progress,g.level.quota)+' / '+g.level.quota;
  put('target',g.unlocked?(g.moon?'合璧':'围日'):g.level.goal+' '+count);
  $('stamp-toast').hidden=g.runTime>=stampUntil;
  $('timer').querySelector('b').style.width=100*(g.practice?Math.min(1,g.progress/g.level.quota):g.remaining/g.level.seconds)+'%';
  const sec=Math.ceil(g.remaining);
  put('time',g.practice?'研习':sec+'s');
  $('timer').classList.toggle('urgent',!g.practice&&sec<=6);
  if(!g.practice&&sec!==lastTick&&sec<=5){sound.tone(392,0,.08,.29);lastTick=sec}
  let help=g.runTime<hintUntil?hint:'';
  if(g.drawing&&g.trail.length>1&&g.trail.at(-1).s-g.trail[0].s>g.maxLength*.97)help='已到龙尾，缩小圈再试';
  else if(!help&&(g.level.form||g.moon||g.unlocked))help=objective();
  else if(!help&&!g.drawing&&g.stage===0&&g.progress===0)help='围着鱼画一圈，首尾相交';
  else if(!help&&g.stage===1&&g.progress===0)help=g.practice?'圈住红鲤，避开墨涡':'圈进黑色墨涡会损失 3 秒';
  else if(!help&&g.eclipse&&!g.unlocked)help='圈住金鲤，避开墨涡';
  put('hint',help);
  $('vow').hidden=!g.challenge||g.phase!=='ready';
  if(!$('vow').hidden)put('vow',g.roundInfo.vow.hint);
}
function finish(won) {
  const record=collection.finish(game);
  const route=game.moon?'追月':'逐日';
  currentCard=gallery.add(game);
  hall.result();
  $('board-open').hidden=game.practice;
  put('board-open',game.challenge?'试炼龙榜':'连击龙榜');
  put('outcome-top',game.challenge?challengeTitle(game):
    route+' · '+(game.practice?game.level.title:won?'十二卷完':'卷'+game.level.index+' '+game.level.title));
  const title=game.practice?'研习有成':won?(game.moon?'双龙合璧':'日出云开'):(game.moon?'月隐云深':'墨尽日隐');
  put('outcome',game.challenge?(won?'今日卷成':game.challenge==='daily'?'惜墨再试':'暂歇云间'):title);
  put('points',game.score.toLocaleString('zh-CN'));$('record').hidden=!record;
  put('total-label',game.practice?game.level.goal:'收鲤');
  put('total',String(game.practice?game.progress:game.count));
  put('max-combo',String(game.bestChain));
  put('loop-label',game.practice?'失误':'一圈最多');
  put('max-loop',String(game.practice?game.misses+game.snared:game.bestLoop));
  if(game.challenge){
    const daily=game.challenge==='daily';
    put('total-label',daily?game.level.goal:'已过卷数');
    put('total',String(daily?game.progress:game.round));
    put('loop-label',daily?'失误':'本卷进度');
    put('max-loop',daily?String(game.misses+game.snared):game.progress+'/'+game.level.quota);
  }
  $('print').hidden=!currentCard;
  $('choose-stage').hidden=!game.practice;
  $('from-start').hidden=!!game.challenge||game.practice||won||game.stage===0;
  $('earned').hidden=!collection.fresh.length;
  const fresh=collection.fresh;
  put('earned','新印  '+(fresh.length>3?fresh.slice(0,2).join(' · ')+' 等 '+fresh.length+' 枚':fresh.join(' · ')));
  put('again-label',game.challenge?'再次挑战':game.practice?'再练一遍':won?'再游一局':'重试本卷');
  setMode('end');
  $('again').focus({preventScroll:true});
}
function transition(action) {
  if(lock)return;
  lock=true;cancelInput();
  const wipe=$('wipe');
  wipe.hidden=false;
  setTimeout(()=>{action();scene.draw(game,mode!=='playing')},reduced?15:307);
  setTimeout(()=>{wipe.hidden=true;playClock=performance.now();accumulator=0;lock=false},reduced?45:686);
}
function launch(route='sun',stage=null) {
  if(lock)return;
  if(dialog.open)dialog.close();
  if($('ledger').open)$('ledger').close();
  if($('pavilion').open)$('pavilion').close();
  sound.unlock();
  transition(()=>{
    collection.begin();stampUntil=0;
    game.start(route,stage);setMode('playing');hud();
    board.focus({preventScroll:true});
  });
}
function retry(){
  sound.unlock();
  transition(()=>{
    stampUntil=0;game.retry();setMode('playing');hud();
    board.focus({preventScroll:true});
  });
}
function goHome(){
  if(dialog.open)dialog.close();
  sound.hold(false);
  transition(()=>setMode('home'));
}
function showDialog(showGuide=false) {
  if(lock || (mode==='playing'&&!game.canDraw))return;
  const inRun=mode==='playing';
  guide=showGuide;cancelInput();
  if(inRun)sound.hold(true);
  put('modal-title',guide?'玩法说明':'暂歇片刻');
  $('pause-tip').hidden=guide;
  if(!guide)put('pause-tip',(game.challenge?challengeTitle(game):'卷'+game.level.index)+' · '+game.level.title+'　'+objective()+
    (game.challenge?'　'+game.roundInfo.vow.hint:''));
  $('instructions').hidden=!guide;
  $('pause-actions').hidden=guide;
  put('proceed-label',inRun?(guide?'我知道了':'继续游戏'):'逐日十二卷');
  $('guide-moon').hidden=inRun;
  put('restart',game.practice?'重练本卷':'重新开始');
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('proceed').focus({preventScroll:true});
}
function dismiss() {
  if(mode==='playing'&&guide) {showDialog(false);return}
  dialog.close();playClock=performance.now();sound.hold(false);
  if(mode==='playing')board.focus({preventScroll:true});
}
function pause() {
  if(mode==='playing'&&game.canDraw&&!dialog.open)showDialog(false);
}
function point(e,rect=board.getBoundingClientRect()) {
  return {x:clamp((e.clientX-rect.left)*game.w/rect.width,0,game.w),y:clamp((e.clientY-rect.top)*game.h/rect.height,0,game.h)};
}
function enabled(){return !lock&&!dialog.open&&mode==='playing'&&game.canDraw}
function drag(e){
  if(e.pointerId!==pointer||!enabled())return;
  const rect=board.getBoundingClientRect(),samples=e.getCoalescedEvents?.();
  if(samples?.length)for(const p of samples)game.drag(point(p,rect));
  game.drag(point(e,rect));
}
board.addEventListener('pointerdown',e=>{
  if(!enabled()||pointer!==null||e.button!==0)return;
  if(keyboardDrawing)cancelInput();
  e.preventDefault();sound.unlock();board.focus({preventScroll:true});
  pointer=e.pointerId;scene.keys=null;board.setPointerCapture(e.pointerId);
  game.begin(point(e),e.pointerType==='touch');
});
board.addEventListener('pointermove',drag);
board.addEventListener('pointerup',e=>{
  if(pointer!==e.pointerId)return;
  drag(e);pointer=null;game.release();
});
for(const name of ['pointercancel','lostpointercapture'])board.addEventListener(name,e=>{
  if(e.pointerId===pointer)cancelInput();
});
board.addEventListener('contextmenu',e=>e.preventDefault());
const moves=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyW','KeyS'];
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||dialog.open||$('album').open||$('ledger').open||$('pavilion').open||lock)return;
  if(mode==='playing')advancePlay(e.timeStamp);
  if(e.code==='KeyM'&&!e.repeat)toggleSound();
  if(e.code==='KeyF'&&!e.repeat)toggleScreen();
  if(e.code==='Escape'&&!e.repeat&&mode==='playing'&&game.canDraw){
    e.preventDefault();
    pause();return;
  }
  if(mode!=='playing'&&e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'&&!e.repeat)launch();
  if(!enabled()||pointer!==null)return;
  if(moves.includes(e.code)||e.code==='Space'){
    if(e.code==='Space'&&document.activeElement.tagName==='BUTTON')return;
    e.preventDefault();
    board.focus({preventScroll:true});
    scene.keys??={x:game.center.x-game.unit*.15,y:game.center.y};
    downKeys.add(e.code);
    if(e.code==='Space'&&!e.repeat){
      keyboardDrawing=!keyboardDrawing;
      if(game.phase==='ready'&&!game.moon)say('方向键移动，空格抬笔',2.3);
      if(keyboardDrawing){game.begin(scene.keys,true);sound.unlock()}
      else game.release();
    }
  }
});
window.addEventListener('keyup',e=>{
  if(downKeys.has(e.code))advancePlay(e.timeStamp);
  downKeys.delete(e.code);
});
function moveKeys(dt){
  if(!scene.keys||!downKeys.size||!enabled())return;
  const held=(a,b)=>Number(downKeys.has(a)||downKeys.has(b));
  const dx=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
  const dy=held('ArrowDown','KeyS')-held('ArrowUp','KeyW');
  if(dx||dy){
    const speed=dt*game.unit*(keyboardDrawing?.55:.83)/Math.hypot(dx,dy);
    const p=scene.keys;
    p.x=clamp(p.x+dx*speed,0,game.w);p.y=clamp(p.y+dy*speed,0,game.h);
    if(keyboardDrawing)game.drag(p);
  }
}

// A press and its release may fall between two animation frames.
function advancePlay(ms){
  if(ms<=playClock||document.hidden||mode!=='playing'||lock||dialog.open)return;
  accumulator+=Math.min(.6,(ms-playClock)*.001);
  playClock=ms;
  while(accumulator>=fixed) {
    moveKeys(fixed);game.step(fixed);accumulator-=fixed;
  }
}
function tick(ms) {
  requestAnimationFrame(tick);
  if(document.hidden){clock=ms;return}
  if($('pavilion').open)hall.checkDay();
  const dt=Math.min(.125,Math.max(0,(ms-clock)*.001));
  clock=ms;elapsed+=dt;
  if($('album').open||$('pavilion').open)return;
  if(dialog.open){
    if(guide)drawDemo($('demo'),$('dragon'),elapsed);
    return;
  }
  if(mode==='playing'&&!lock) {
    advancePlay(ms);
    if(game.canDraw)sound.tick(game.level,game.moon);
    hud();
  }else accumulator=0;
  if(mode==='playing'||ms-lastRender>=(reduced?160:32)){
    scene.update(mode==='playing'?dt:Math.min(.18,(ms-lastRender)*.001),game);
    scene.draw(game,mode!=='playing');lastRender=ms;
  }
}
function openLedger(){
  if(lock)return;
  showVolume(routeOf(game));
  $('ledger').showModal();$('ledger').scrollTop=0;
}
function showVolume(route){
  const levels=route==='moon'?moonChapters:chapters;
  for(const id of ['sun','moon'])$('study-'+id).setAttribute('aria-pressed',String(id===route));
  const section=document.createElement('section');
  section.className='volume '+route;
  const heading=document.createElement('h3');
  const score=document.createElement('span');
  const owned=seals[route].filter(s=>collection.stamps.has(s.name)).length;
  heading.textContent='集印 '+owned+' / '+seals[route].length;
  score.textContent='最高得分  '+collection.scores[route].toLocaleString('zh-CN');
  heading.append(score);
  const stages=document.createElement('div');
  stages.className='study';
  levels.forEach((item,i)=>{
    const button=document.createElement('button');
    const index=document.createElement('span');
    index.textContent=item.index;
    button.append(index,item.title);
    button.title=item.hint;
    button.setAttribute('aria-label','研习'+item.title);
    button.onclick=()=>launch(route,i);
    stages.append(button);
  });
  const stamps=document.createElement('div');
  stamps.className='stamps';
  for(const seal of seals[route]){
    const label=document.createElement('div');
    const mark=document.createElement('b');
    mark.textContent=seal.name;
    const has=collection.stamps.has(seal.name);
    mark.classList.toggle('collected',has);
    mark.setAttribute('aria-label',seal.name+(has?'，已获得':'，未获得'));
    label.append(mark,seal.goal);
    stamps.append(label);
  }
  section.append(stages,heading,stamps);
  $('volumes').replaceChildren(section);
}
function showPaper(progress=1){
  paintScroll($('painting'),printCard,$('dragon'),$('landscape'),document.querySelector('h1 img'),selectedSeal,progress);
  $('seal-print').hidden=!collection.stamps.size;
  put('seal-print',selectedSeal?'换印 · '+selectedSeal:'落印');
}
for(const b of document.querySelectorAll('.brush'))paintButton(b);
$('start').onclick=()=>launch();
for(const name of ['chase','guide-moon'])$(name).onclick=()=>launch('moon');
for(const name of ['from-start','restart'])$(name).onclick=()=>launch(game.challenge||routeOf(game),game.practice?game.stage:null);
$('again').onclick=()=>game.challenge||game.practice||game.won?launch(game.challenge||routeOf(game),game.practice?game.stage:null):retry();
for(const route of ['sun','moon'])$('study-'+route).onclick=()=>showVolume(route);
for(const name of ['book-open','choose-stage','earned'])$(name).onclick=openLedger;
$('ledger-close').onclick=()=>$('ledger').close();
for(const name of ['guide','review'])$(name).onclick=()=>showDialog(true);
for(const name of ['back','leave'])$(name).onclick=goHome;
function openCard(card){
  printCard=card;
  selectedSeal=collection.fresh.at(-1)??[...collection.stamps].at(-1)??'';
  showPaper();
  if(!$('save-print').disabled)put('save-print',saveToAlbum?'保存到相册':'保存画笺');
  $('album').showModal();sound.pluck(8);
}
const hall=pavilion({collection,gallery,game,launch,openCard,onSync:bestLabel});
$('print').onclick=()=>openCard(currentCard);
function stopReplay(){
  cancelAnimationFrame(replayFrame);replayFrame=0;
  put('replay','回放');
  if($('album').open)showPaper();
}
$('replay').onclick=()=>{
  if(replayFrame){stopReplay();return}
  sound.unlock();
  const tune=printCard.tune,duration=Math.max(2300,tune.length*310);
  let last=0,time=0,note=0,painted=-100;
  put('replay','停止');
  function play(now){
    if(!$('album').open){stopReplay();return}
    if(last)time+=Math.min(70,now-last);
    last=now;
    if(note<tune.length&&time>=note*310)sound.inkNote(tune[note++]);
    if(time>=duration){stopReplay();return}
    if(!reduced&&time-painted>40){showPaper(time/duration);painted=time}
    replayFrame=requestAnimationFrame(play);
  }
  replayFrame=requestAnimationFrame(play);
};
$('album').addEventListener('close',stopReplay);
$('seal-print').onclick=()=>{
  if(replayFrame)stopReplay();
  const options=['',...collection.stamps];
  selectedSeal=options[(options.indexOf(selectedSeal)+1)%options.length];
  if(saveToAlbum)put('save-print','保存到相册');
  showPaper();sound.pluck(10);
};
$('save-print').onclick=async()=>{
  if(replayFrame)stopReplay();
  if(!saveToAlbum)return saveScroll($('painting'),printCard);
  const button=$('save-print');
  if(button.disabled)return;
  button.disabled=true;$('seal-print').disabled=true;
  put('save-print','保存中…');
  const card=printCard,stamp=selectedSeal;
  let message;
  try{await saveToAlbum($('painting'));message='已存入相册'}
  catch{message='重试保存'}
  finally{
    button.disabled=false;$('seal-print').disabled=false;
    put('save-print',card===printCard&&stamp===selectedSeal?message:'保存到相册');
  }
};
$('close-print').onclick=()=>$('album').close();
$('sound').onclick=toggleSound;$('fullscreen').onclick=toggleScreen;
$('freeze').onclick=pause;$('dismiss').onclick=dismiss;
$('proceed').onclick=()=>mode==='playing'?dismiss():launch();
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
});
window.addEventListener('resize',resize);
if('ResizeObserver' in window)new ResizeObserver(resize).observe(screen);
document.addEventListener('fullscreenchange',fullscreenIcon);
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{
  clock=playClock=performance.now();
  if(document.hidden){pause();sound.hold(true)}
  else if(!dialog.open)sound.hold(false);
});
restore();soundIcon();resize();setMode('home');
async function bindHost(){
  hall.connect(window.toy);
  saveToAlbum=await connectHost(window.toy,document.documentElement.style,resize);
  if(saveToAlbum)put('save-print','保存到相册');
}
if(window.toy)bindHost();
else $('toy-sdk')?.addEventListener('load',bindHost,{once:true});
requestAnimationFrame(tick);
