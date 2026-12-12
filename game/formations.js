import {scoreNotes,tones} from './chapters.js';

const {sin,cos,PI}=Math;
const turn=2*PI;
const colours={koi:'红',gold:'金',silver:'银'};
const dipper=[[-1,-.44],[-.81,.48],[-.23,.31],[-.39,-.56],[.08,-.42],[.54,-.09],[1,-.47]];
const river=[[-.35,-1],[-.96,-.68],[-.48,-.23],[-.92,.18],[-.33,.62],[-.86,1]];
const suns=[[0,0],[0,-1],[.86,-.76],[1,.12],[.64,.96],[-.23,1],[-.95,.64],[-1,-.39],[-.71,-1]];

function spot(g,x,y) {
  return {
    x:g.center.x+x*Math.min(g.w*.322,g.unit*.58),
    y:g.center.y+y*Math.min(g.h*.216,g.unit*.43)
  };
}

export function constellation(g) {
  const map=g.moon?(g.mirrored?river:dipper):suns;
  return map.map(([x,y],i)=>spot(g,x+.035*sin(g.elapsed*.4+i),y+.065*cos(g.elapsed*.48+i)));
}

function station(g,i) {
  const {form,quota,mirror}=g.level;
  const t=g.elapsed;
  if(form==='melody'){
    const a=(i-2)*PI*.4;
    return spot(g,sin(a),cos(a)*.84+.19);
  }
  if(form==='gate')return spot(g,i%2?.62:-.62,i<2?-.8:.8);
  if(form==='bond'){
    if(i===4)return spot(g,0,0);
    const x=mirror?(i%2?-.96:-.34):(i%2?.81:-.81);
    return spot(g,x+.043*sin(t*.68+i), (i<2?-.82:.82)+.053*sin(t*.72+2*i));
  }
  if(mirror){
    return spot(g,(i%2?-.96:-.36)+.032*sin(t*.67+i),Math.floor(i/2)-1+.04*cos(t*.85+i));
  }
  if(form==='lotus'){
    const x=i%3-1,y=i<3?-1:1;
    return g.w>=g.h?spot(g,x*.92,y*.75):spot(g,y*.68,x*.83);
  }
  const a=turn*i/quota-PI/2+(form==='relay'?t*.17:form==='tide'?.08*sin(t*.7+i):0);
  return spot(g,cos(a),sin(a)*1.045);
}

// Mirror copies share an id and a motion phase. A pair pays once even across the axis.
export function populateFormation(g) {
  const {form,group,mirror,quota,danger}=g.level;
  const put=(kind,id,part=0,side=1)=>g.items.push({kind,id,part,side,age:0,
    seed:id*2.13+part*PI,clockwise:id%2===Number(Boolean(g.level.reverse))});
  const count=form==='gate'?quota/2:form==='melody'?tones.length:quota;
  for(let i=0;i<count;i++){
    let kinds;
    switch(form){
      case 'relay':kinds=[g.level.order[i%g.level.order.length]];break;
      case 'lotus':kinds=['lotus',g.moon?'silver':'koi'];break;
      case 'bond':kinds=group;break;
      case 'stars':kinds=['star'];break;
      case 'tide':kinds=['shell'];break;
      case 'melody':kinds=['bell'];break;
      case 'gate':kinds=['gold'];break;
      case 'wind':kinds=[i%2?'gold':'koi'];break;
    }
    kinds.forEach((kind,j)=>{
      put(kind,i,j);
      if(mirror)put(kind,i,j,-1);
    });
  }
  for(let i=0;i<danger;i++)put('vortex',i);
  moveFormation(g,0);
}

function orbit(a,angle,r,rate) {
  a.x+=r*cos(angle);
  a.y+=r*sin(angle);
  a.angle=angle+Math.sign(rate)*PI/2;
}

function place(g,a,stars) {
  const {id,part}=a,{form,group}=g.level;
  const t=g.elapsed,s=g.unit;
  if(a.kind==='vortex'){
    // Leave an opening for the first ray and for the indicated pair at the start.
    const start=form==='stars'&&!g.moon?.68:.12;
    const x=.86*sin(t*(id?.83:.72)+id*PI+start);
    const offset=form==='bond'?(g.mirrored?1.32:0):form==='lotus'&&g.mirrored?PI/2:1.08;
    const y=(g.level.danger===1?.51:.69)*cos(t*.95+id*PI+offset);
    Object.assign(a,spot(g,x,y));
    return;
  }
  const p=stars?stars[id]:station(g,id);
  a.x=p.x;a.y=p.y;
  a.cx=p.x;a.cy=p.y;
  a.lit=true;
  if(form==='bond'){
    const lamp=group[0]==='lamp',rate=id%2?-.86:.86;
    if(a.kind!=='lamp'){
      const angle=t*rate+id*1.74+(part-Number(lamp))*turn/(group.length-Number(lamp));
      orbit(a,angle,s*(lamp?.097:group.length===3?.089:.072),rate);
    }
  }else if(form==='lotus'&&part){
    const angle=t*.76+id%2*PI;
    if(g.mirrored){
      a.x+=s*.046*cos(angle);
      a.y+=s*(.106+.018*sin(angle));
      a.angle=Math.atan2(.018*cos(angle),-.046*sin(angle));
    }else orbit(a,angle,s*.137,.76);
  }else if(form==='wind'){
    const rate=a.clockwise?.92:-.92;
    orbit(a,t*rate+id*PI/3,s*.028,rate);
  }else if(form==='relay'){
    a.lit=a.kind===g.level.order[g.progress%g.level.order.length];
    if(g.mirrored){
      orbit(a,t*.82+id*2.1,s*.033,.82);
    }else{
      const angle=turn*id/g.level.quota-PI/2+t*.17;
      const velocity=spot(g,-sin(angle),1.045*cos(angle));
      a.angle=Math.atan2(velocity.y-g.center.y,velocity.x-g.center.x);
    }
  }else if(form==='gate'){
    const phase=t*.92+id*PI/2;
    a.x+=s*.17*sin(phase);a.y+=s*.024*cos(phase);
    a.angle=Math.atan2(-.024*sin(phase),.17*cos(phase));
    a.lit=Math.abs(sin(phase))<.54;
  }else if(form==='tide'){
    a.phase=t*1.42+id*turn/g.level.quota;
    a.lit=sin(a.phase)>-.32;
  }else if(form==='stars')a.lit=id===g.progress;
  else if(form==='melody')a.lit=id===(g.level.notes??scoreNotes)[g.progress];
  if(a.side<0){
    a.cx=g.w-a.cx;a.x=g.w-a.x;
    if(a.angle!=null)a.angle=PI-a.angle;
  }
}

export function moveFormation(g,dt) {
  const stars=g.level.form==='stars'?constellation(g):null;
  for(const a of g.items){
    a.age+=dt;
    place(g,a,stars);
  }
}

export function formationHint(g) {
  const {form,order,turns}=g.level;
  if(form==='relay'){
    const next=colours[order[g.progress%order.length]];
    return '本笔只圈一'+(g.mirrored?'对':'尾')+next+'鲤'+(turns?'，沿箭头画圈':'，按'+order.map(k=>colours[k]).join('、')+'轮换');
  }
  if(form==='gate')return (g.progress<g.level.quota/2?'第一轮':'第二轮')+' · 鲤鱼游到门下亮起时，圈住它';
  if(form==='melody')return '依谱圈铃，下一音「'+tones[(g.level.notes??scoreNotes)[g.progress]]+'」';
  return g.level.hint;
}

function clockwise(loop) {
  let area=0;
  for(let i=0;i<loop.length;i++){
    const a=loop[i],b=loop[(i+1)%loop.length];
    area+=a.x*b.y-b.x*a.y;
  }
  return area>0;
}

const miss=message=>({items:[],units:0,message});

export function formationCatch(g,enclosed,loop) {
  const {form,turns,group}=g.level;
  if(g.mirrored){
    // Reflection can round a point on a stroke edge differently on each bank.
    // Resolve each matched part on both banks without claiming its neighbours.
    const key=a=>a.id+':'+a.part;
    const hits=new Set(enclosed.map(key));
    enclosed=g.items.filter(a=>a.kind!=='vortex'&&hits.has(key(a)));
  }
  if(form==='lotus'&&enclosed.some(a=>a.kind==='lotus'))return miss('留住莲花，只圈鲤鱼');
  const ids=new Set(enclosed.map(a=>a.id));
  if(form==='relay'&&(ids.size!==1||!enclosed[0].lit))return miss('只圈亮起的'+colours[g.level.order[g.progress%g.level.order.length]]+'鲤');
  if(form==='melody'){
    if(ids.size!==1||!enclosed[0].lit)return miss('轮到「'+tones[(g.level.notes??scoreNotes)[g.progress]]+'」了');
    return {items:enclosed,units:1,note:enclosed[0].id};
  }
  if(form==='bond'){
    for(const id of ids){
      if(enclosed.filter(a=>a.id===id).length<group.length*(g.mirrored?2:1))ids.delete(id);
    }
    if(!ids.size)return miss(group[0]==='lamp'?'把灯和绕灯的鱼一起圈住':'圈住连线两端的整群鲤');
  }
  if(turns){
    const right=clockwise(loop);
    for(const a of enclosed)if(a.clockwise!==right)ids.delete(a.id);
    if(!ids.size)return miss(right?'沿箭头逆时针画圈':'沿箭头顺时针画圈');
  }
  if(['stars','gate','tide'].includes(form)){
    for(const a of enclosed)if(!a.lit)ids.delete(a.id);
    if(!ids.size)return miss(form==='gate'?'等鲤鱼游到门下':form==='tide'?'等贝壳张开':'先圈发光的那一颗');
  }
  return {items:enclosed.filter(a=>ids.has(a.id)),units:ids.size};
}
