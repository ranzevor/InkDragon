import {dayAt} from './challenge.js';

const cleared=title=>g=>g.level?.title===title&&g.phase==='passing';
const clean=title=>g=>cleared(title)(g)&&!g.snared&&!g.misses;

export const seals={
  sun:[
    {name:'丰收',goal:'一圈收三尾鲤',earned:g=>g.bestLoop>=3},
    {name:'行云',goal:'连击六次',earned:g=>g.bestChain>=6},
    {name:'澄波',goal:'惊澜不碰墨涡',earned:g=>g.stage===1&&g.phase==='passing'&&!g.snared},
    {name:'破晓',goal:'完成逐日篇',earned:g=>g.won},
    {name:'并蒂',goal:'完成连枝',earned:cleared('连枝')},
    {name:'惜花',goal:'护莲无误圈',earned:clean('护莲')},
    {name:'登门',goal:'完成跃门',earned:cleared('跃门')},
    {name:'乘风',goal:'扶摇无误圈',earned:clean('扶摇')}
  ],
  moon:[
    {name:'流灯',goal:'二十秒内点齐灯',earned:g=>g.stage===0&&g.progress===5&&g.elapsed<=20},
    {name:'重影',goal:'镜湖一圈收两对',earned:g=>g.mirrorBest>=2},
    {name:'清辉',goal:'衔月不碰墨涡',earned:g=>g.won&&!g.snared},
    {name:'望舒',goal:'完成追月篇',earned:g=>g.won},
    {name:'星罗',goal:'完成北斗',earned:cleared('北斗')},
    {name:'知音',goal:'弦歌无错音',earned:clean('弦歌')},
    {name:'两岸',goal:'完成渔火',earned:cleared('渔火')},
    {name:'静澜',goal:'潮镜无误圈',earned:clean('潮镜')}
  ]
};

const scoreKeys={sun:'molong.best',moon:'molong.moon.best',endless:'molong.endless',chain:'molong.chain',rounds:'molong.rounds'};
const validScore=n=>Number.isSafeInteger(n)&&n>0?n:0;
const marks=Object.values(seals).flat().map(s=>s.name);
export const routeOf=g=>g.moon?'moon':'sun';

export function read(key) {
  try{return localStorage.getItem(key)}catch{return null}
}
export function write(key,value){
  try{localStorage.setItem(key,String(value));return true}catch{return false}
}
function best(route) {
  const score=Number(read(scoreKeys[route]));
  return validScore(score);
}
function unlocked(name) {
  return read('molong.seal.'+name)==='1';
}

export class Collection {
  constructor(){
    this.scores={sun:best('sun'),moon:best('moon')};
    this.endless=best('endless');this.rounds=best('rounds');this.chain=best('chain');
    this.daily=readDaily();
    this.stamps=new Set(marks.filter(unlocked));
    this.fresh=[];
  }
  begin(){this.fresh=[]}
  collect(g) {
    if(g.practice||g.challenge)return;
    for(const {name,earned} of seals[routeOf(g)]){
      if(!this.stamps.has(name)&&earned(g)){
        this.stamps.add(name);
        if(unlocked(name))continue;
        this.fresh.push(name);
        write('molong.seal.'+name,1);
      }
    }
  }
  finish(g) {
    if(g.practice)return false;
    if(g.challenge==='daily'){
      if(!g.won||g.day!==dayAt())return false;
      const disk=readDaily();
      const before=Math.max(this.today(g.day),disk.day===g.day?disk.score:0);
      this.merge({daily:{day:g.day,score:g.score}},g.day);
      return g.score>before&&this.today(g.day)===g.score;
    }
    const key=g.challenge==='endless'?'endless':routeOf(g);
    const before=Math.max(this.snapshot()[key],best(key));
    this.merge({[key]:g.score,rounds:g.challenge?g.round:0,chain:g.challenge?0:g.bestChain});
    return this.snapshot()[key]>before;
  }
  today(day=dayAt()){
    return this.daily.day===day?this.daily.score:0;
  }
  snapshot(){
    return {...this.scores,endless:this.endless,rounds:this.rounds,chain:this.chain,
      daily:this.daily,stamps:marks.filter(name=>this.stamps.has(name))};
  }
  merge(other,day=dayAt()){
    const own=this.snapshot();
    for(const key of Object.keys(scoreKeys)){
      const saved=best(key);
      const value=Math.max(validScore(other?.[key]),own[key],saved);
      if(value>saved)write(scoreKeys[key],value);
      if(key in this.scores)this.scores[key]=value;
      else this[key]=value;
    }
    const disk=readDaily();
    const score=Math.max(...[other?.daily,disk,this.daily].map(d=>d?.day===day?validScore(d.score):0));
    this.daily={day,score};
    if(score&&(disk.day!==day||score>disk.score))write('molong.daily',JSON.stringify(this.daily));
    for(const name of marks){
      if(unlocked(name))this.stamps.add(name);
      else if(this.stamps.has(name)||(Array.isArray(other?.stamps)&&other.stamps.includes(name))){
        this.stamps.add(name);write('molong.seal.'+name,1);
      }
    }
  }
}

function readDaily(){
  let d;
  try{d=JSON.parse(read('molong.daily'))}catch{}
  return {day:Number.isSafeInteger(d?.day)?d.day:0,score:validScore(d?.score)};
}
