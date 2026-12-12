const {PI,sin,cos}=Math;
const turn=2*PI;
export const moonChapters=[
  {title:'点灯',index:'壹',quota:5,seconds:32,length:1.64,goal:'灯火',hint:'把灯和绕着它游的红鲤圈在一起'},
  {title:'镜湖',index:'贰',quota:6,seconds:34,length:1.68,goal:'双鲤',hint:'圈一侧，收一对。两边都要避开墨涡'},
  {title:'衔月',index:'叁',quota:5,seconds:35,length:1.7,goal:'月珠',hint:'依次圈住发光的月珠，避开龙嘴前的墨涡'}
];

export const reflected=(p,width)=>({x:width-p.x,y:p.y});
export const mirrorPath=(path,width)=>path.map(p=>reflected(p,width));

export function halves(g){
  const offset=g.unit*.192;
  return [-1,1].map(side=>({x:g.center.x+offset*side,y:g.center.y}));
}

// The pearls and the dragon share one curve, including after an orientation change.
export function serpent(g,u) {
  const a=.26+g.elapsed*.28+u*turn*.79;
  const r=.308+.022*sin(4*a-g.elapsed*1.2);
  const rx=Math.min(g.w*.39,g.unit*.56),ry=Math.min(g.h*.295,g.unit*.49);
  return {x:g.center.x+rx*cos(a)*r/.33,y:g.center.y+ry*sin(a)*r/.33};
}

function lanternPair(g,id,age) {
  const wide=g.w>=g.h;
  const slots=[[0,0],[-1,-1],[1,1],[1,-1],[-1,1]];
  const [dx,dy]=slots[id], s=g.unit;
  const x=g.center.x+dx*Math.min(g.w*(wide?.275:.287),s*.64);
  const y=g.center.y+dy*Math.min(g.h*(wide?.206:.243),s*.48);
  const phi=id*2.48+age*.74;
  const lamp={x:x+s*.017*sin(phi),y:y+s*.014*cos(phi*1.3)};
  const a=id*2.17+age*(id%2?-.92:.92);
  const fish={x:lamp.x+s*.099*cos(a),y:lamp.y+s*.082*sin(a),angle:a+(id%2?-1:1)*PI/2};
  return [lamp,fish];
}

function lakePair(g,id,t){
  const s=g.unit;
  const lane=Math.min(g.w*.43,s*.78);
  const x=(id%2===0?.34:.8)*lane+sin(t*.77+id*2.8)*s*.047;
  const y=(Math.floor(id/2)-1)*Math.min(g.h*.227,s*.455)+cos(t*.83+id*2.8)*s*.052;
  const angle=Math.atan2(-.83*.052*sin(t*.83+id*2.8),.77*.047*cos(t*.77+id*2.8));
  return [{x:g.center.x-x,y:g.center.y+y,angle:PI-angle},{x:g.center.x+x,y:g.center.y+y,angle}];
}

export function populateMoon(g) {
  const put=(kind,id,side=0)=>g.items.push({kind,id,side,age:0,seed:id*2.3+side*PI});
  if(g.stage===0){
    for(let i=0;i<g.level.quota;i++){put('lamp',i);put('koi',i,1)}
  }else if(g.stage===1){
    for(let i=0;i<g.level.quota;i++){put('silver',i);put('gold',i,1)}
    put('vortex',0);put('vortex',1);
  }else{
    for(let i=0;i<g.level.quota;i++)put('pearl',i);
    put('vortex',0);
  }
  moveMoon(g,0);
}

export function moveMoon(g,dt) {
  const t=g.elapsed;
  for(const a of g.items) {
    a.age+=dt;
    if(g.stage===0) Object.assign(a,lanternPair(g,a.id,t)[a.side]);
    else if(g.stage===1) {
      if(a.kind==='vortex'){
        const side=a.id===0?1:-1;
        a.x=g.center.x+side*Math.min(g.w*.43,g.unit*.78)*(.545+.27*sin(t*.82+a.id*2.6));
        a.y=g.center.y+side*Math.min(g.h*.115,g.unit*.224)+g.unit*.03*cos(t*1.24+a.id);
      }else Object.assign(a,lakePair(g,a.id,t)[a.side]);
    }else Object.assign(a,serpent(g,a.kind==='vortex'?1.074:.08+.177*a.id));
  }
}

// Each object is counted once even when the stroke crosses its reflection.
export function moonCatch(g,enclosed) {
  if(g.stage===0) {
    const pairs=new Set(enclosed.filter(a=>a.kind==='lamp'&&enclosed.some(b=>b.kind==='koi'&&a.id===b.id)).map(a=>a.id));
    return {items:enclosed.filter(a=>pairs.has(a.id)),units:pairs.size,message:'把灯和它的红鲤一起圈住'};
  }
  if(g.stage===1) {
    const pairs=new Set(enclosed.map(a=>a.id));
    return {items:g.items.filter(a=>a.kind!=='vortex'&&pairs.has(a.id)),units:pairs.size,message:''};
  }
  const pearl=enclosed.find(a=>a.kind==='pearl'&&a.id===g.progress);
  return {items:pearl?[pearl]:[],units:pearl?1:0,message:'先圈发光的第'+'一二三四五'[g.progress]+'颗月珠'};
}
