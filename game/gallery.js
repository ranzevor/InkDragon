import {read,write} from './records.js';
import {modes} from './challenge.js';
import {skins} from './dragon.js';

const key='molong.gallery';
const finished=card=>Number.isSafeInteger(card.finishedAt)&&card.finishedAt>0?card.finishedAt:0;
export const inkName=g=>modes[g.challenge]??(g.moon?'追月':'逐日');

function valid(card){
  if(!card||!['daily','endless',null].includes(card.challenge)||typeof card.moon!=='boolean')return false;
  if(![card.count,card.bestChain,card.bestLoop,card.score,card.skin,card.day].every(n=>Number.isSafeInteger(n)&&n>=0))return false;
  if(!skins[card.skin]||card.day>=1000000||!Array.isArray(card.tune)||card.tune.length>16||
    !card.tune.every(v=>Number.isInteger(v)&&v>=0&&v<=9))return false;
  const path=card.bestStroke;
  if(!Array.isArray(path)||path.length<3||path.length>600||
    !path.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<1e6&&Math.abs(p.y)<1e6))return false;
  return path.some(p=>p.x!==path[0].x)&&path.some(p=>p.y!==path[0].y);
}

export function keepsake(g){
  if(g.practice||!g.bestStroke)return null;
  const {count,score,bestLoop,bestChain,day,challenge}=g;
  const bestStroke=g.bestStroke.map(p=>({x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10}));
  const card={count,score,bestLoop,bestChain,day,challenge,skin:g.skin??0,
    moon:g.bestMoon??g.moon,tune:g.tune.slice(-16),bestStroke};
  return valid(card)?card:null;
}

export class Gallery {
  constructor(){
    this.cards=[];
    this.pending=new Set();
    this.refresh();
  }
  refresh(){
    let data;
    try{data=JSON.parse(read(key))}catch{}
    if(Array.isArray(data)){
      this.cards=data.filter(valid).concat([...this.pending])
        .sort((a,b)=>finished(b)-finished(a)).slice(0,6);
      this.pending=new Set(this.cards.filter(card=>this.pending.has(card)));
      this.saved=!this.pending.size;
    }
  }
  add(game){
    const card=keepsake(game);
    if(card){
      this.refresh();
      card.finishedAt=Date.now();
      this.cards.unshift(card);
      this.cards.length=Math.min(this.cards.length,6);
      this.saved=write(key,JSON.stringify(this.cards));
      if(this.saved)this.pending.clear();
      else{
        this.pending.add(card);
        for(const item of this.pending)if(!this.cards.includes(item))this.pending.delete(item);
      }
    }
    return card;
  }
}
