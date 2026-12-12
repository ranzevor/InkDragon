const numerals=['壹','贰','叁','肆','伍','陆','柒','捌','玖','拾','拾壹','拾贰'];

function volume(stages) {
  return stages.map((stage,i)=>({
    index:numerals[i],length:1.78,measure:'尾鲤',goal:'收鲤',points:100,
    danger:0,beat:.52-i*.016,...stage
  }));
}

export const chapters=volume([
  {title:'游鳞',quota:9,seconds:30,fish:7,speed:31,length:1.5,beat:.58,
    hint:'按住拖动，绕鱼画圈，让龙首碰回龙身'},
  {title:'惊澜',quota:13,seconds:32,fish:9,speed:48,length:1.64,danger:3,beat:.44,
    hint:'圈住锦鲤，避开旋转的墨涡'},
  {title:'连枝',form:'bond',group:['koi','gold'],quota:5,seconds:32,points:240,goal:'双鲤',measure:'对鲤',
    hint:'把金线相连的两尾鲤圈在一起'},
  {title:'流霞',form:'relay',order:['koi','gold'],quota:8,seconds:34,points:180,danger:1,
    hint:'红、金交替，每圈只收一尾亮鲤'},
  {title:'护莲',form:'lotus',quota:6,seconds:35,points:220,danger:1,
    hint:'小圈收鲤，别把莲花圈进去'},
  {title:'回风',form:'wind',turns:true,quota:6,seconds:36,points:250,danger:1,
    hint:'顺着每尾鲤身边的箭头画圈'},
  {title:'跃门',form:'gate',quota:8,seconds:42,points:310,goal:'金鲤',
    hint:'鲤鱼游到门下亮起时，圈住它。共两轮'},
  {title:'织锦',form:'bond',group:['koi','gold','silver'],quota:4,seconds:34,points:430,danger:2,goal:'鱼群',measure:'群鲤',
    hint:'把金线相连的红、金、银三尾鲤一起圈住'},
  {title:'拾阳',form:'stars',quota:9,seconds:39,points:280,danger:2,goal:'日芒',measure:'缕光',
    hint:'沿光路依次圈住亮起的九道日芒'},
  {title:'扶摇',form:'bond',group:['koi','gold'],turns:true,quota:5,seconds:38,points:380,danger:2,goal:'双鲤',measure:'对鲤',
    hint:'顺着箭头，把金线相连的两尾鲤一起圈住'},
  {title:'龙庭',form:'relay',turns:true,order:['koi','gold','silver'],quota:9,seconds:44,points:360,danger:2,
    hint:'红、金、银轮换，顺箭头单收亮鲤'},
  {title:'逐日',finale:true,quota:3,seconds:25,fish:3,speed:52,length:1.84,danger:2,beat:.33,points:300,goal:'金鲤',
    hint:'圈住三尾金鲤，唤醒日轮'}
]);

export const moonChapters=volume([
  {title:'点灯',quota:5,seconds:32,length:1.64,beat:.54,points:250,goal:'灯火',measure:'盏灯',
    hint:'把灯和绕着它游的红鲤圈在一起'},
  {title:'镜湖',mirror:true,quota:6,seconds:34,length:1.68,beat:.42,points:320,goal:'双鲤',measure:'对鲤',
    hint:'圈一侧，收一对。两边都要避开墨涡'},
  {title:'北斗',form:'stars',quota:7,seconds:32,points:210,goal:'斗星',measure:'颗星',
    hint:'从斗口到斗柄，依次圈亮北斗七星'},
  {title:'流萤',form:'bond',group:['lamp','silver','silver'],quota:5,seconds:35,points:350,danger:1,goal:'灯火',measure:'盏灯',
    hint:'把一盏灯和环游的两尾银鲤一起圈住'},
  {title:'潮生',form:'tide',quota:8,seconds:38,points:270,goal:'潮珠',measure:'颗珠',
    hint:'趁贝壳张开，圈住发光的潮珠'},
  {title:'对影',form:'lotus',mirror:true,quota:6,seconds:39,points:350,danger:1,goal:'双鲤',measure:'对鲤',
    hint:'圈一侧收一对，避开两边的莲花和墨涡'},
  {title:'弦歌',form:'melody',quota:12,seconds:48,points:200,goal:'琴音',measure:'声',
    hint:'从左到右读谱，每次圈响一枚音铃'},
  {title:'河汉',form:'stars',mirror:true,quota:6,seconds:36,points:370,danger:2,goal:'双星',measure:'对星',
    hint:'沿星河圈亮双星，影龙也要避开墨涡'},
  {title:'渔火',form:'bond',group:['lamp','koi'],mirror:true,quota:4,seconds:35,points:520,danger:2,goal:'双灯',measure:'对灯',
    hint:'一侧圈住灯和红鲤，两岸同时放灯'},
  {title:'晦明',form:'relay',order:['silver','gold'],mirror:true,quota:6,seconds:38,points:390,danger:2,goal:'双鲤',measure:'对鲤',
    hint:'银、金交替，每圈只收一对发光的鲤'},
  {title:'潮镜',form:'tide',mirror:true,quota:6,seconds:40,points:420,danger:2,goal:'双珠',measure:'对珠',
    hint:'趁贝壳张开圈取双珠，避开两边的墨涡'},
  {title:'衔月',finale:true,quota:5,seconds:35,length:1.7,beat:.31,points:450,goal:'月珠',measure:'颗珠',
    hint:'依次圈住发光的月珠，避开龙嘴前的墨涡'}
]);

export const scoreNotes=[0,1,2,4, 3,2,1,0, 2,3,4,2];
export const tones=['宫','商','角','徵','羽'];
