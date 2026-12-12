import {dayAt} from './challenge.js';

const storageKey='molong_progress_1';
export const boards={
  daily:{board:1,period:'day',name:'每日一卷',unit:'分'},
  endless:{board:2,period:'all',name:'无尽画卷',unit:'分'},
  chain:{board:3,period:'all',name:'两篇连击',unit:'连'}
};

export function entryFor(g,day=dayAt()){
  if(g.phase!=='done'||g.practice)return null;
  if(g.challenge==='daily'&&(!g.won||g.day!==day))return null;
  const key=g.challenge||'chain';
  const score=key==='chain'?g.bestChain:g.score;
  return Number.isSafeInteger(score)&&score>0&&score<=16777215?{key,score,day:g.day}:null;
}

function timed(task){
  let id;
  const timeout=new Promise((_,reject)=>{id=setTimeout(()=>reject(new Error('timeout')),8000)});
  return Promise.race([task,timeout]).finally(()=>clearTimeout(id));
}

export async function toyFeatures(api){
  const required=async (...names)=>{
    for(const name of names){
      try{
        if(typeof api?.[name]!=='function'||!(await timed(api.isSupport(name))))return false;
      }catch{return false}
    }
    return true;
  };
  const [cloud,rank,publish,mine]=await Promise.all([
    required('getCloudStorage','setCloudStorage'),required('getRankList'),
    required('submitScore'),required('getMyRank')
  ]);
  return {cloud,rank,publish,mine};
}

export class ProgressConflict extends Error {}

async function readProgress(api){
  const remote=await timed(api.getCloudStorage([storageKey]));
  if(!remote||Array.isArray(remote)||typeof remote!=='object')throw new Error('read');
  const value=remote[storageKey];
  const state=value===undefined?{}:JSON.parse(value);
  if(!state||Array.isArray(state)||typeof state!=='object')throw new Error('save');
  return state;
}

function covers(remote,local){
  return ['sun','moon','chain','rounds','endless'].every(k=>remote[k]===local[k])&&
    remote.daily?.day===local.daily.day&&remote.daily.score===local.daily.score&&
    Array.isArray(remote.stamps)&&local.stamps.every(name=>remote.stamps.includes(name));
}

export async function syncProgress(api,collection){
  // Reconcile the value actually read back, including progress earned during a write.
  for(let writes=0;writes<=3;writes++){
    const remote=await readProgress(api);
    collection.merge(remote);
    const local=collection.snapshot();
    if(covers(remote,local))return;
    if(writes===3)throw new ProgressConflict();
    await timed(api.setCloudStorage({[storageKey]:JSON.stringify(local)}));
  }
}

export async function rankings(api,key,mine){
  const {board,period}=boards[key];
  const [list,me]=await Promise.all([
    timed(api.getRankList({board,period,limit:10})),
    mine?timed(Promise.resolve().then(()=>api.getMyRank({board,period}))).catch(()=>null):null
  ]);
  if(!Array.isArray(list))throw new Error('list');
  return {list:list.slice(0,10),me};
}

export async function submitEntry(api,entry){
  if(!entry||!Object.hasOwn(boards,entry.key)||!Number.isInteger(entry.score)||entry.score<1||entry.score>16777215)throw new Error('score');
  if(entry.key==='daily'&&entry.day!==dayAt())throw new Error('expired');
  await timed(api.submitScore({board:boards[entry.key].board,score:entry.score}));
}
