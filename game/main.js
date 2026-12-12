import {Journey,clamp} from './rules.js';
import {paintButton} from './ink.js';
import {Scene,drawDemo} from './scene.js';
import {Music} from './music.js';
import {paintScroll,saveScroll} from './scroll.js';

const $=id=>document.getElementById(id);
const screen=$('screen'),board=$('world'),dialog=$('modal'),sound=new Music();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new Scene(board,$('dragon'),reduced,$('landscape'));
const game=new Journey(1200,740,onGame);
const downKeys=new Set();
let scale=1,mode='home',guide=false,lock=false,pointer=null,keyboardDrawing=false;
let topScore=0,lastTick=0,elapsed=0,clock=0,accumulator=0,hintUntil=0,hint='',lastRender=0;
const coarse=matchMedia('(pointer:coarse)').matches;
const fixed=1/120;

function restore() {
  try {
    const score=Number(localStorage.getItem('molong.best'));
    if(Number.isSafeInteger(score)&&score>0)topScore=score;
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
function setMode(next) {
  mode=next;screen.dataset.mode=next;
  $('home').hidden=mode!=='home';
  $('result').hidden=mode!=='end';
  $('hud').hidden=mode!=='playing';
  $('freeze').hidden=mode!=='playing';
  $('best').hidden=!topScore;put('best','最高得分  '+topScore.toLocaleString('zh-CN'));
  screen.classList.toggle('night',mode==='playing'&&game.eclipse);
  if(mode!=='playing') {
    cancelInput();scene.clear();$('sky').style.opacity='';put('announce','');
    if(mode==='home')game.phase='idle';
  }
  fullscreenIcon();
}
function resize(){
  const {width,height}=screen.getBoundingClientRect();
  if(!width||!height)return;
  const s=Math.min(width/560,height/740);
  const w=width/s,h=height/s;
  cancelInput();
  scale=s;
  scene.resize(w,h,s);
  game.resize(w,h);
  if(scene.keys)scene.keys=game.center;
}
function say(str,seconds=2.6) {
  hint=str;hintUntil=game.runTime+seconds;put('announce',str);
}
function onGame(e) {
  scene.effect(e,game);
  sound.cue(e);
  switch(e.type) {
    case 'stage':
      screen.classList.toggle('night',game.eclipse);
      $('sky').style.opacity=game.stage===1?'.32':'';
      $('hud').hidden=false;$('freeze').hidden=false;
      say([coarse?'用手指绕鱼画圈，让龙首碰回龙身':'按住拖动，绕鱼画圈，让龙首碰回龙身','圈住锦鲤，避开旋转的墨涡','圈住三尾金鲤，唤醒日轮'][game.stage],3.3);
      lastTick=0;
      break;
    case 'capture':
      if(game.stage===0&&game.history.length===1)say('一圈多鲤有加分，松开可重新落笔',2.6);
      break;
    case 'unlock':cancelInput();say('绕日轮外沿画一整圈',99);break;
    case 'penalty':say('墨涡入圈，损失 3 秒',1.55);break;
    case 'lost':case 'pass':case 'dawn':
      cancelInput();$('freeze').hidden=true;$('hud').hidden=true;break;
    case 'end':finish(e.won);break;
  }
}
function hud() {
  const g=game;
  if(!g.canDraw)return;
  put('score',String(g.score).padStart(screen.clientWidth<600?4:6,'0'));
  put('chain',g.chain>=2?'连击 × '+g.chain:'');
  put('chapter',g.level.title);
  const count=Math.min(g.progress,g.level.quota)+' / '+g.level.quota;
  put('target',g.unlocked?'围日':(g.eclipse?'金鲤 ':'收鲤 ')+count);
  $('timer').querySelector('b').style.width=100*g.remaining/g.level.seconds+'%';
  const sec=Math.ceil(g.remaining);
  put('time',sec+'s');
  $('timer').classList.toggle('urgent',sec<=6);
  if(sec!==lastTick&&sec<=5){sound.tone(392,0,.08,.29);lastTick=sec}
  let help=g.runTime<hintUntil?hint:'';
  if(!help&&!g.drawing&&g.stage===0&&g.progress===0)help='围着鱼画一圈，首尾相交';
  else if(g.drawing&&g.trail.length>1&&g.trail.at(-1).s-g.trail[0].s>g.maxLength*.97)help='已到龙尾，缩小圈再试';
  else if(!help&&g.stage===1&&g.progress===0)help='圈进黑色墨涡会损失 3 秒';
  else if(!help&&g.eclipse&&!g.unlocked)help='圈住金鲤，避开墨涡';
  put('hint',help);
}
function finish(won) {
  const record=game.score>topScore;
  if(record){topScore=game.score;save('best',topScore)}
  put('outcome-top',won?'三 卷 完':'卷'+game.level.index+' · '+game.level.title);
  put('outcome',won?'日出云开':'墨尽日隐');
  put('points',game.score.toLocaleString('zh-CN'));$('record').hidden=!record;
  put('total',String(game.count));put('max-combo',String(game.bestChain));put('max-loop',String(game.bestLoop));
  $('print').hidden=!game.bestStroke;
  setMode('end');
  $('again').focus({preventScroll:true});
}
function transition(action) {
  if(lock)return;
  lock=true;cancelInput();
  const wipe=$('wipe');
  wipe.hidden=false;
  setTimeout(()=>{action();scene.draw(game,mode!=='playing')},reduced?15:307);
  setTimeout(()=>{wipe.hidden=true;lock=false},reduced?45:686);
}
function launch() {
  if(lock)return;
  if(dialog.open)dialog.close();
  sound.unlock();
  transition(()=>{
    game.start();setMode('playing');hud();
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
  $('instructions').hidden=!guide;
  $('pause-actions').hidden=guide;
  put('proceed-label',inRun?(guide?'我知道了':'继续游戏'):'开始游戏');
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('proceed').focus({preventScroll:true});
}
function dismiss() {
  if(mode==='playing'&&guide) {showDialog(false);return}
  dialog.close();sound.hold(false);
  if(mode==='playing')board.focus({preventScroll:true});
}
function pause() {
  if(mode==='playing'&&game.canDraw&&!dialog.open)showDialog(false);
}
function point(e) {return {x:clamp(e.clientX/scale,0,game.w),y:clamp(e.clientY/scale,0,game.h)}}
function enabled(){return !lock&&!dialog.open&&mode==='playing'&&game.canDraw}
function drag(e){
  if(e.pointerId!==pointer||!enabled())return;
  const samples=e.getCoalescedEvents?.();
  if(samples?.length)for(const p of samples)game.drag(point(p));
  game.drag(point(e));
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
  if(e.altKey||e.metaKey||e.ctrlKey||dialog.open||$('album').open||lock)return;
  if(e.code==='KeyM'&&!e.repeat)toggleSound();
  if(e.code==='KeyF'&&!e.repeat)toggleScreen();
  if(e.code==='Escape'&&!e.repeat)pause();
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
      if(game.phase==='ready')say('方向键移动，空格抬笔',2.3);
      if(keyboardDrawing){game.begin(scene.keys,true);sound.unlock()}
      else game.release();
    }
  }
});
window.addEventListener('keyup',e=>{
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

function tick(ms) {
  requestAnimationFrame(tick);
  if(document.hidden){clock=ms;return}
  const dt=Math.min(.125,Math.max(0,(ms-clock)*.001));
  clock=ms;elapsed+=dt;
  if(dialog.open){
    if(guide)drawDemo($('demo'),$('dragon'),elapsed);
    return;
  }
  if(mode==='playing'&&!lock) {
    accumulator+=dt;
    while(accumulator>=fixed) {
      moveKeys(fixed);game.step(fixed);accumulator-=fixed;
    }
    if(game.canDraw)sound.tick(game.stage);
    hud();
  }else accumulator=0;
  if(mode==='playing'||ms-lastRender>=(reduced?160:32)){
    scene.update(mode==='playing'?dt:Math.min(.18,(ms-lastRender)*.001),game);
    scene.draw(game,mode!=='playing');lastRender=ms;
  }
}
for(const b of document.querySelectorAll('.brush'))paintButton(b);
for(const name of ['start','again','restart'])$(name).onclick=launch;
for(const name of ['guide','review'])$(name).onclick=()=>showDialog(true);
for(const name of ['back','leave'])$(name).onclick=goHome;
$('print').onclick=()=>{
  paintScroll($('painting'),game,$('dragon'),$('landscape'),document.querySelector('h1 img'));
  $('album').showModal();sound.pluck(8);
};
$('save-print').onclick=()=>saveScroll($('painting'),game.score);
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
document.addEventListener('fullscreenchange',fullscreenIcon);
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{
  clock=performance.now();
  if(document.hidden){pause();sound.hold(true)}
  else if(!dialog.open)sound.hold(false);
});
restore();soundIcon();resize();setMode('home');
requestAnimationFrame(tick);
