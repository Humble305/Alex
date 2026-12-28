"use strict";
/* js/data.js — 静态游戏数据与默认状态/设置 */
const SEASONS=["春","夏","秋","冬"];
const TIME_LABEL=h=>h<6?"凌晨":h<9?"清晨":h<12?"上午":h<14?"正午":h<18?"午后":h<21?"傍晚":"夜晚";
const fmtTime=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
const makeId=()=>"t_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,5);
const makeDiaryId=()=>"d_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,5);
const truncateText=(s,n)=>{s=String(s||"");return s.length>n?s.slice(0,n)+"…":s;};

const INITIAL_LOCATIONS=["农场","鹈鹕镇","河间大道","Alex家","狗窝"];
const SEASON_DESC={
  "农场":{春:"翻过的土和露水，旧木栅栏边有新芽。",夏:"日头晒得土发白，田埂边有热气。",秋:"落叶卷过田角，空气里有干草味。",冬:"雪压在旧栅栏上，翻地要等开春。"},
  "鹈鹕镇":{春:"石板路干净，店铺门口摆着新到的种子。",夏:"广场晒得发亮，冰淇淋摊前排着人。",秋:"落叶堆在长椅边，杂货店门口有南瓜。",冬:"镇子安静，哈维诊所的窗上结着薄雾。"},
  "河间大道":{春:"土路干爽，晾衣绳被风掀起一角。",夏:"树影压着路面，午后有蝉声。",秋:"风卷落叶过树根，干草味更重。",冬:"雪把路踩实了，树下的影子很淡。"},
  "Alex家":{春:"书柜和举重器材都带着屋里暖味。",夏:"窗开着，风扇和铁器声混在一起。",秋:"厨房飘着烘烤味，书柜木头泛旧。",冬:"屋里比外面暖，窗上有一层水汽。"},
  "狗窝":{春:"达斯迪趴在窝边，干草味混着土腥。",夏:"树荫落在狗窝上，达斯迪懒懒摇尾巴。",秋:"木屑和落叶堆在窝角。",冬:"狗窝垫了旧毯子，呼出的气是白的。"},
  "海滩":{春:"海风还凉，沙上留着潮水线。",夏:"阳光很亮，沙踩下去发软，海鸥盘旋。",秋:"潮风带咸味，码头木板发湿。",冬:"海面灰白，风很硬，沙粒打在鞋边。"},
  "煤矿森林":{春:"潮湿落叶和树影，巫师塔方向飘冷雾。",夏:"林间闷热，虫声压在树叶底下。",秋:"落叶厚，牧场围栏边有蘑菇味。",冬:"雪压枝头，林子里很静。"},
  "深山":{春:"山路回声，矿石味混着湿土。",夏:"山石发烫，温泉方向浮着热气。",秋:"风过山谷，落叶在矿洞口打转。",冬:"山路积雪，温泉雾气很重。"},
  "温泉":{春:"雾气贴着窗，健身房铁器声传出来。",夏:"温泉热汽和外面暑气混在一起。",秋:"雾气混着凉风，窗玻璃有水珠。",冬:"室外冷，室内暖雾浓，铁器声沉闷。"},
  "星之果实餐吧":{春:"暖黄灯和木桌，小提琴声贴着墙走。",夏:"夜里酒吧更热闹，杯沿有水汽。",秋:"进门有烘烤和酒味，灯光偏暖。",冬:"窗上起雾，里屋电视光从门缝漏出来。"},
  "餐吧里屋":{春:"电视亮着，格球纪念品挂满半面墙。",夏:"里屋电视亮着，几个人坐在椅背边看球。",秋:"纪念品和旧海报贴满半墙，电视声音很低。",冬:"暖灯照着电视，外面风雪被门挡住。"}
};
const LOCATIONS={
  "农场":{neighbors:["鹈鹕镇","煤矿森林","深山"],group:"西北",unlock:null,hint:"初始开放"},
  "鹈鹕镇":{neighbors:["农场","河间大道","海滩","煤矿森林","深山"],group:"中心",unlock:null,hint:"初始开放"},
  "河间大道":{neighbors:["鹈鹕镇","Alex家","狗窝"],group:"镇北",unlock:null,hint:"初始开放"},
  "Alex家":{neighbors:["河间大道"],group:"镇北",unlock:null,hint:"初始开放"},
  "狗窝":{neighbors:["河间大道","Alex家"],group:"镇北",unlock:null,hint:"初始开放"},
  "海滩":{neighbors:["鹈鹕镇"],group:"南侧",unlock:s=>s.day>=2||s.affection>=20,hint:"春2日以后或与Alex搭话后解锁"},
  "煤矿森林":{neighbors:["农场","鹈鹕镇"],group:"西南",unlock:s=>s.triggeredEvents.indexOf("e4")>=0,hint:"触发4心狗屋坦白后解锁"},
  "深山":{neighbors:["农场","鹈鹕镇"],group:"北侧",unlock:s=>s.triggeredEvents.indexOf("e5")>=0||s.triggeredEvents.indexOf("e6")>=0,hint:"触发5心书柜事件后解锁"},
  "温泉":{neighbors:["深山"],group:"北侧",unlock:s=>s.season==="冬"||s.heart>=6,hint:"冬季第1天或6心后解锁"},
  "星之果实餐吧":{neighbors:["鹈鹕镇"],group:"中心",unlock:s=>s.heart>=6,hint:"6心后解锁"},
  "餐吧里屋":{neighbors:["星之果实餐吧"],group:"餐吧",unlock:s=>s.triggeredEvents.indexOf("e14")>=0,hint:"14心秘密项目后解锁"}
};
const GIFTS={
  "完美早餐":{level:"最爱",score:80},"鲑鱼晚餐":{level:"最爱",score:80},"五彩碎片":{level:"最爱",score:80},
  "兔子的脚":{level:"最爱",score:80},"珍珠":{level:"最爱",score:80},"黄金南瓜":{level:"最爱",score:80},
  "防风草":{level:"喜欢",score:45},"鸡蛋":{level:"喜欢",score:45},"咖啡":{level:"喜欢",score:45},
  "苹果":{level:"喜欢",score:45},"香豌豆":{level:"喜欢",score:45},"枫糖浆":{level:"喜欢",score:45},
  "面包":{level:"一般",score:20},"小麦":{level:"一般",score:20},"黄水仙":{level:"一般",score:20},
  "野山葵":{level:"不喜欢",score:-20},"山洞萝卜":{level:"不喜欢",score:-20},"浮木":{level:"不喜欢",score:-20},
  "石英":{level:"讨厌",score:-40},"树液":{level:"讨厌",score:-40},"海草":{level:"讨厌",score:-40},
  "铜矿石":{level:"讨厌",score:-40},"铁矿石":{level:"讨厌",score:-40}
};
const HEART_EVENTS=[
  {id:"e2",heart:2,title:"2心 · 海滩传球",cond:s=>s.season==="夏"&&s.weather==="晴"&&s.location==="海滩"&&s.minutes>=530&&s.minutes<=720,hint:"夏季晴天 8:50—12:00，在【海滩】"},
  {id:"e4",heart:4,title:"4心 · 狗屋旁的坦白",cond:s=>(s.location==="狗窝"||s.location==="鹈鹕镇")&&s.minutes>=540&&s.minutes<=960,hint:"9:00—16:00，在【狗窝】或【鹈鹕镇】"},
  {id:"e5",heart:5,title:"5心 · 书柜前的自我怀疑",cond:s=>s.location==="Alex家",hint:"进入【Alex家】"},
  {id:"e6",heart:6,title:"6心 · 道歉与重新振作",cond:s=>s.location==="Alex家",hint:"进入【Alex家】"},
  {id:"e8",heart:8,title:"8心 · 母亲忌日与音乐盒",cond:s=>s.season==="夏"&&s.weather==="晴"&&s.location==="海滩"&&s.minutes>=530&&s.minutes<=720,hint:"夏季晴天 8:50—12:00，在【海滩】"},
  {id:"e10",heart:10,title:"10心 · 酒吧晚餐与告白",cond:s=>s.location==="星之果实餐吧"&&s.minutes>=1140&&s.minutes<=1320&&s.heart>=10,hint:"19:00—22:00，在【星之果实餐吧】"},
  {id:"e14",heart:14,title:"14心 · 秘密项目",cond:s=>s.year>=2&&s.money>=2000&&s.location==="星之果实餐吧",hint:"第二年、2000金以上，在【星之果实餐吧】"},
  {id:"e12",heart:10,title:"婚后 · 一起做早餐",cond:s=>s.married&&s.location==="农场"&&s.minutes<720,hint:"婚后清晨在【农场】"},
  {id:"e13",heart:12,title:"婚后 · 家庭晚餐",cond:s=>s.married&&s.npcAffection&&s.npcAffection.george>=50&&s.npcAffection.evelyn>=50&&s.location==="Alex家",hint:"婚后、与祖父母关系好，在【Alex家】"}
];
const HEART_EVENTS_BY_ID={};
HEART_EVENTS.forEach(ev=>{HEART_EVENTS_BY_ID[ev.id]=ev;});
const HEART_EVENT_KW={
  e2:["海滩","传球","职业队"],e4:["狗屋","父亲","达斯迪"],e5:["书柜","读书","自我怀疑"],
  e6:["道歉","重新训练"],e8:["海滩","母亲忌日","音乐盒"],e10:["餐吧","告白","小提琴"],
  e14:["餐吧里屋","观赛室","秘密项目"],
  e12:["早餐","农场","婚后"],e13:["家庭晚餐","乔治","艾芙琳"]
};
const EXPRESSIONS=["normal","smile","awkward","serious","sad","shy"];
const EXP_LABEL={normal:"常态",smile:"笑",awkward:"别开眼",serious:"认真",sad:"低落",shy:"微窘"};

/* ============ 家人 / 节日 / 商店 / 采集 / 成就 ============ */
const NPCS={
  george:{id:"george",name:"乔治",role:"祖父",loc:"Alex家"},
  evelyn:{id:"evelyn",name:"艾芙琳",role:"祖母",loc:"Alex家"}
};
const FESTIVALS=[
  {id:"flower",name:"花舞节",season:"春",days:[24],time:[540,1080],location:"鹈鹕镇",desc:"鹈鹕镇广场的花舞节，青年们成对跳舞。可以邀 Alex 跳一支。"},
  {id:"jelly",name:"月光水母",season:"夏",days:[28],time:[1140,1320],location:"海滩",desc:"夏末的夜晚，月光水母游过海岸。和 Alex 一起去看看。"},
  {id:"nightmarket",name:"冬夜集市",season:"冬",days:[15,16,17],time:[1020,1380],location:"鹈鹕镇",desc:"冬夜的码头集市，灯火通明，摊位热闹。"}
];
const SHOP=[
  {name:"咖啡",price:50},
  {name:"苹果",price:40},
  {name:"鸡蛋",price:60},
  {name:"防风草",price:45},
  {name:"面包",price:70},
  {name:"香豌豆",price:35},
  {name:"枫糖浆",price:120},
  {name:"花束",price:300},
  {name:"美人鱼吊坠",price:5000,cond:s=>s.dating&&s.heart>=10}
];
const FORAGE={
  "农场":[{name:"防风草",w:3},{name:"鸡蛋",w:1},{name:"树液",w:2}],
  "海滩":[{name:"海草",w:3},{name:"浮木",w:2}],
  "煤矿森林":[{name:"野山葵",w:2},{name:"山洞萝卜",w:2},{name:"黄水仙",w:1}],
  "深山":[{name:"石英",w:2},{name:"铜矿石",w:1},{name:"铁矿石",w:1}],
  "鹈鹕镇":[{name:"香豌豆",w:2},{name:"苹果",w:1}]
};
const ACHIEVEMENTS=[
  {id:"meet",name:"初次见面",desc:"与 Alex 初遇",check:s=>s.memories.some(m=>m.indexOf("初遇")>=0)},
  {id:"friend",name:"朋友",desc:"好感达到 4 心",check:s=>s.heart>=4},
  {id:"lover",name:"恋人",desc:"与 Alex 确认恋爱",check:s=>s.dating},
  {id:"pendant",name:"定情信物",desc:"买到美人鱼吊坠",check:s=>((s.inventory&&s.inventory["美人鱼吊坠"])>0)||s.proposed},
  {id:"married",name:"喜结连理",desc:"与 Alex 结婚",check:s=>s.married},
  {id:"flower",name:"花舞节之约",desc:"参加花舞节",check:s=>(s.festivalAttended||[]).indexOf("flower")>=0},
  {id:"jelly",name:"水母之约",desc:"参加月光水母",check:s=>(s.festivalAttended||[]).indexOf("jelly")>=0},
  {id:"nightmarket",name:"冬夜集市",desc:"参加冬夜集市",check:s=>(s.festivalAttended||[]).indexOf("nightmarket")>=0},
  {id:"collector",name:"礼物收藏家",desc:"送出过 10 种不同礼物",check:s=>(s.giftedTypes||[]).length>=10},
  {id:"farm",name:"农场主",desc:"农场达到稳定运转",check:s=>s.farmStage>=3},
  {id:"family",name:"一家人",desc:"与乔治、艾芙琳关系亲密",check:s=>s.npcAffection&&s.npcAffection.george>=100&&s.npcAffection.evelyn>=100}
];

/* ============ 状态默认值（v2，含事件上下文年龄） ============ */
const DEFAULT_STATE={
  schemaVersion:3,
  year:1,season:"春",day:1,minutes:500,weather:"晴",location:"河间大道",
  heart:0,affection:0,relationship:"初识",talkedToday:false,giftsThisWeek:0,weekStartDay:1,
  triggeredEvents:[],memories:[],dailyLogs:[],money:500,farmStage:0,stamina:60,subHealth:true,
  bouquet:false,dating:false,married:false,proposed:false,weddingDay:null,weddingDone:false,
  currentEvent:null,_eventAge:999,
  chatHistory:[],
  unlockedLocations:INITIAL_LOCATIONS.slice(),mapSeen:INITIAL_LOCATIONS.slice(),
  activeInvite:null,inviteHistory:[],inviteBonusToday:false,
  diaryEntries:[],todayEvents:[],
  npcAffection:{george:0,evelyn:0},npcTalked:{george:false,evelyn:false},
  inventory:{苹果:1},giftedTypes:[],festivalAttended:[],festivalDone:[],achievements:[],
  activeChar:"alex",expressions:{alex:"normal",george:"normal",evelyn:"normal"}
};
const SETTINGS_DEFAULT={
  mode:"local",preset:"siliconflow",base:"https://api.siliconflow.cn/v1",key:"",proxy:"",
  modelSelect:"",modelInput:"deepseek-ai/DeepSeek-V3",priceIn:0.001,priceOut:0.002,
  balance:"",temp:0.85,fetchedModels:[],
  userProfile:"26岁女性，从祖祖城来的社畜，亚健康，清秀偏白，肩颈僵硬，爬坡会喘。"
};
