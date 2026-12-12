import {chapters,moonChapters,scoreNotes} from './chapters.js';

export const dayAt=(time=Date.now())=>Math.floor((time+8*3600000)/86400000);
export const dayLabel=day=>new Date(day*86400000).toISOString().slice(5,10).replace('-','月')+'日';
export const modes={daily:'每日一卷',endless:'无尽画卷'};
export const vows=[
  {name:'无瑕',hint:'避开墨涡、不误圈，卷成多得 800 分',reward:g=>g.misses||g.snared?0:800},
  {name:'疾书',hint:'结束时，每剩 1 秒再得 20 分',reward:g=>Math.ceil(g.remaining)*20},
  {name:'连环',hint:'卷末每段连击再得 100 分',reward:g=>Math.max(0,g.chain-1)*100}
];

// A stride coprime to 18 visits each formation once before the next circuit.
export function challengeRound(kind,day,round=0){
  const daily=kind==='daily';
  const n=day*5+round*7;
  const moon=n%2===1;
  const stage=2+Math.floor(n%18/2);
  const level={...(moon?moonChapters:chapters)[stage]};
  const variation=Math.floor(n/18);
  const vow=vows[(variation+round)%vows.length];
  const rate=daily?.85:Math.max(.65,1-.05*Math.floor(round/3));
  level.seconds=Math.ceil(level.seconds*rate);
  if(level.order&&variation%2)level.order=[...level.order].reverse();
  if(level.turns)level.reverse=Boolean(variation%2);
  if(level.form==='melody')level.notes=scoreNotes.map(v=>(v+variation)%5);
  return {moon,stage,level,vow};
}

export function challengeTitle(g){
  return g.challenge==='daily'?dayLabel(g.day)+' · 每日一卷':'无尽画卷 · 第 '+(g.round+1)+' 卷';
}

export function strokeNote(loop,caught,width,height) {
  if(caught.note!=null)return caught.note;
  const {x,y}=loop.reduce((p,a)=>({x:p.x+a.x/loop.length,y:p.y+a.y/loop.length}),{x:0,y:0});
  const key=Math.max(0,Math.min(4,Math.floor(x/width*5)));
  return key+(y<height*.43?5:0);
}
