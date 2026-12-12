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

const scoreKeys={sun:'molong.best',moon:'molong.moon.best'};
export const routeOf=g=>g.moon?'moon':'sun';

function read(key) {
  try{return localStorage.getItem(key)}catch{return null}
}
function write(key,value){
  try{localStorage.setItem(key,String(value))}catch{}
}
function best(route) {
  const score=Number(read(scoreKeys[route]));
  return Number.isSafeInteger(score)&&score>0?score:0;
}
function unlocked(name) {
  return read('molong.seal.'+name)==='1';
}

export class Collection {
  constructor(){
    this.scores={sun:best('sun'),moon:best('moon')};
    this.stamps=new Set(Object.values(seals).flat().map(s=>s.name).filter(unlocked));
    this.fresh=[];
  }
  begin(){this.fresh=[]}
  collect(g) {
    if(g.practice)return;
    for(const {name,earned} of seals[routeOf(g)]){
      if(!this.stamps.has(name)&&earned(g)){
        this.stamps.add(name);
        this.fresh.push(name);
        write('molong.seal.'+name,1);
      }
    }
  }
  finish(g) {
    if(g.practice)return false;
    const route=routeOf(g);
    this.scores[route]=Math.max(this.scores[route],best(route));
    if(g.score<=this.scores[route])return false;
    this.scores[route]=g.score;
    write(scoreKeys[route],g.score);
    return true;
  }
}
