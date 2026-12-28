"use strict";
/* js/world.js — 日程、地图、时间、关系、农场、礼物、红心事件、邀请约会 */
/* ============ Alex 日程与地图 ============ */
function getFestivalDay(s=state){
  for(const f of FESTIVALS){if(f.season===s.season&&f.days.indexOf(s.day)>=0)return f;}
  return null;
}
function getFestival(s=state){
  const f=getFestivalDay(s);
  if(f&&s.minutes>=f.time[0]&&s.minutes<=f.time[1])return f;
  return null;
}
function getAlexScheduleLocation(s=state){
  if(s.activeInvite&&s.activeInvite.accepted&&!s.activeInvite.met){
    if(s.day===s.activeInvite.day&&s.season===s.activeInvite.season&&s.minutes>=s.activeInvite.startMinutes-20&&s.minutes<=s.activeInvite.endMinutes)return s.activeInvite.location;
  }
  const fest=getFestival(s);
  if(fest)return fest.location;
  const h=s.minutes/60;
  if(s.married&&h>=8&&h<12)return "农场";
  if(s.weather==="雨"||s.weather==="雷雨"){
    if(h<8)return"Alex家";if(h<13)return"河间大道";if(h<16)return"Alex家";if(h<18.5)return"狗窝";if(h<20)return"河间大道";return"Alex家";
  }
  if(s.season==="冬"){
    if(h>=8&&h<18)return"温泉";if(h>=18.5&&h<20)return"河间大道";return"Alex家";
  }
  if(s.season==="夏"){
    if(h>=8&&h<12)return"海滩";if(h>=12&&h<18)return"鹈鹕镇";if(h>=18.5&&h<20)return"河间大道";return"Alex家";
  }
  if(h>=8&&h<12)return"河间大道";if(h>=12&&h<18.5)return"狗窝";if(h>=18.5&&h<20)return"河间大道";return"Alex家";
}
function getAlexLocationText(s=state){
  const loc=getAlexScheduleLocation(s);
  if(loc==="河间大道")return"河间大道树下/家门口";
  if(loc==="鹈鹕镇")return"博物馆旁冰淇淋摊";
  if(loc==="温泉")return"温泉健身房";
  return loc;
}
function checkMapUnlocks(){
  let changed=false;
  Object.keys(LOCATIONS).forEach(k=>{
    if(state.unlockedLocations.indexOf(k)>=0)return;
    const fn=LOCATIONS[k].unlock;
    if(fn&&fn(state)){
      state.unlockedLocations.push(k);changed=true;
      showToast("地图更新：解锁【"+k+"】");
      state.memories.push("地图解锁："+k);
      logTodayEvent("地图解锁："+k);
    }
  });
  if(changed)saveAll();
}
function updateMapDot(){
  const dot=document.getElementById("mapDot");if(!dot)return;
  const unseen=state.unlockedLocations.some(x=>state.mapSeen.indexOf(x)<0);
  dot.style.display=unseen?"inline-block":"none";
}
function getLocationDesc(k){const m=SEASON_DESC[k];return m?(m[state.season]||""):"";}
function getAlexPref(loc){
  if(["海滩","星之果实餐吧","狗窝","河间大道"].indexOf(loc)>=0)return"喜欢";
  if(["农场","鹈鹕镇","餐吧里屋"].indexOf(loc)>=0)return"不错";
  return"一般";
}
function isAlexNearby(){
  const alexLoc=getAlexScheduleLocation();
  if(alexLoc===state.location)return true;
  const cluster=["河间大道","狗窝","Alex家"];
  if(cluster.indexOf(alexLoc)>=0&&cluster.indexOf(state.location)>=0)return true;
  return false;
}
function alexPresentHere(){
  const alexLoc=getAlexScheduleLocation();
  return alexLoc===state.location||(state.location==="河间大道"&&alexLoc==="河间大道");
}
function evaluateInvite(loc){
  if(state.unlockedLocations.indexOf(loc)<0)return{ok:false,reason:"尚未解锁"};
  if(loc===state.location)return{ok:false,reason:"你们已经在这里"};
  if(state.activeInvite)return{ok:false,reason:"今天已有约定"};
  if(state.minutes<420)return{ok:false,reason:"太早了，Alex还要晨练"};
  if(state.minutes+80>1380)return{ok:false,reason:"太晚了，今天来不及"};
  const h=state.heart;
  if(h<2)return{ok:false,reason:"还没熟到能单独约出去"};
  let allowed=false;
  if(["河间大道","狗窝","鹈鹕镇","农场"].indexOf(loc)>=0)allowed=true;
  if(h>=4&&["海滩","煤矿森林","星之果实餐吧"].indexOf(loc)>=0)allowed=true;
  if(h>=6&&["深山","温泉"].indexOf(loc)>=0)allowed=true;
  if(h>=8)allowed=true;
  if(state.married)allowed=true;
  if(loc==="餐吧里屋")allowed=state.triggeredEvents.indexOf("e14")>=0;
  if(!allowed)return{ok:false,reason:"关系或剧情还没到"};
  if(loc==="海滩"&&["雨","雷雨","雪"].indexOf(state.weather)>=0)return{ok:false,reason:"这种天气去海滩不合适"};
  if(loc==="煤矿森林"&&["雨","雷雨","雪"].indexOf(state.weather)>=0)return{ok:false,reason:"林子里太湿了"};
  if(loc==="深山"&&state.weather==="雪")return{ok:false,reason:"雪天山路难走"};
  if(loc==="星之果实餐吧"&&h<6&&state.minutes<1020)return{ok:false,reason:"餐吧晚上去才合适"};
  if(loc==="温泉"&&h<6&&state.season!=="冬"&&["雨","雷雨"].indexOf(state.weather)<0)return{ok:false,reason:"这个天气去温泉有点怪"};
  return{ok:true,reason:"",pref:getAlexPref(loc)};
}

/* ============ 时间推进 / 换日 / 睡觉 ============ */
function advanceTime(mins,skipRender){
  state.minutes+=mins;
  while(state.minutes>=1440){state.minutes-=1440;nextDay();}
  checkInviteExpiry();checkRelationshipStage();saveAll();
  if(!skipRender) renderAll();
}
function checkInviteExpiry(){
  if(state.activeInvite&&!state.activeInvite.met&&!state.activeInvite.missed){
    if(state.day!==state.activeInvite.day||state.season!==state.activeInvite.season||state.minutes>state.activeInvite.endMinutes+60){
      state.activeInvite.missed=true;
      showToast("约定的时间已经过了，Alex还在等。","error");
      saveAll();
    }
  }
}
function nextDay(){
  const ended={
    year:state.year,season:state.season,day:state.day,weather:state.weather,location:state.location,
    heart:state.heart,relationship:state.relationship,events:state.todayEvents.slice()
  };
  if(state.activeInvite){
    if(!state.activeInvite.met && !state.activeInvite.missed){
      ended.events.push("没去赴约："+state.activeInvite.location);
      addAffection(-10);
      state.memories.push("没有赴约，Alex有点不痛快。");
      showToast("昨天没赴约，Alex有点不痛快（好感-10）。","error");
    }
    state.activeInvite=null;
  }
  if(!state.talkedToday&&state.affection>0)state.affection=Math.max(0,state.affection-2);
  checkRelationshipStage();
  ended.heart=state.heart;ended.relationship=state.relationship;
  createDiaryForEndedDay(ended);
  state.todayEvents=[];
  state.inviteBonusToday=false;
  state.dailyLogs.push({day:ended.season+ended.day+"日",weather:ended.weather,summary:state.memories[state.memories.length-1]||"平常的一天。"});
  state.day++;
  if(state.day>28){state.day=1;const idx=SEASONS.indexOf(state.season);state.season=SEASONS[(idx+1)%4];if(state.season==="春")state.year++;}
  if(state.day-state.weekStartDay>=7||state.day<state.weekStartDay){state.giftsThisWeek=0;state.weekStartDay=state.day;}
  state.talkedToday=false;
  state.npcTalked={george:false,evelyn:false};
  state.festivalDone=[];
  const r=Math.random();
  if(state.season==="冬")state.weather=r<0.35?"雪":"晴";
  else if(state.season==="夏")state.weather=r<0.25?"雨":(r<0.35?"雷雨":"晴");
  else state.weather=r<0.25?"雨":"晴";
  state.minutes=360;
  // 每日体力恢复
  if(state.subHealth) state.stamina=Math.min(100,state.stamina+40);
  else state.stamina=100;
  // 事件上下文过期
  state._eventAge=999;
  if(state.proposed&&!state.married&&state.weddingDay&&state.weddingDay.year===state.year&&state.weddingDay.season===state.season&&state.weddingDay.day===state.day){
    runWedding();
  }
  showToast("—— "+state.season+state.day+"日 · "+state.weather+" · 新的一天 ——");
}
function sleepToNextDay(){
  const h=state.minutes/60;
  const msg=h<18?"现在才"+TIME_LABEL(h)+"，天还亮着。确定要睡到明天吗？":"准备睡觉，进入下一天？";
  if(!confirm(msg)) return;
  state.minutes=1440;
  nextDay();
  pushTurn("sys-note",{text:"—— 你睡下了，"+state.season+state.day+"日 "+state.weather+" ——"},{});
  saveAll();renderAll();
}
function addAffection(d){state.affection=Math.max(0,Math.min(3500,state.affection+d));checkRelationshipStage();saveAll();}
function checkRelationshipStage(){
  state.heart=Math.floor(state.affection/250);
  if(state.married)state.relationship="婚后";
  else if(state.dating||state.heart>=10)state.relationship="恋人";
  else if(state.heart>=8)state.relationship="暧昧";
  else if(state.heart>=4)state.relationship="朋友";
  else if(state.heart>=2)state.relationship="熟人";
  else state.relationship="初识";
}

function moveTo(loc){
  if(state.unlockedLocations.indexOf(loc)<0){showToast("【"+loc+"】还没有解锁。");return;}
  if(loc===state.location){showToast("你已经在"+loc+"。");return;}
  state.location=loc;
  advanceTime(20,true);
  showToast("你来到【"+loc+"】。耗时约20分钟。");
  pushTurn("move",{narration:[getLocationDesc(loc)||"周围的空气换了味道。"],dialogues:[],innerOs:[]},{payload:{label:"前往"+loc}});
  if(state.activeInvite&&state.activeInvite.accepted&&!state.activeInvite.met&&state.activeInvite.location===loc&&state.day===state.activeInvite.day&&state.season===state.activeInvite.season&&state.minutes>=state.activeInvite.startMinutes-20&&state.minutes<=state.activeInvite.endMinutes+15)completeDate();
  else if(alexPresentHere())pushTurn("presence",makeLocalReply("presence","",0),{payload:{label:"遇见Alex"}});
  saveAll();renderAll();
}

function completeDate(){
  const inv=state.activeInvite;if(!inv)return;
  inv.met=true;inv.completed=true;addAffection(20);
  pushTurn("date",makeDateTurn(inv.location,0),{payload:{dateLocation:inv.location,label:"在"+inv.location+"约会"}});
  state.memories.push("和Alex在"+inv.location+"约会。");
  logTodayEvent("和Alex在"+inv.location+"约会");
  state.activeInvite=null;saveAll();showToast("约会完成：好感 +20");renderAll();
}

function openInviteModal(){
  if(!isAlexNearby()){showToast("Alex现在不在附近（他在"+getAlexLocationText()+"）。先去找他。");return;}
  if(state.activeInvite){showToast("今天已经有约定了。先赴约。");return;}
  const el=document.getElementById("inviteList");
  el.innerHTML=Object.keys(LOCATIONS).filter(k=>state.unlockedLocations.indexOf(k)>=0).map(k=>{
    const ev=evaluateInvite(k);
    return '<div class="list-item"><div><div><b>'+escapeHtml(k)+'</b> <span class="tag">'+getAlexPref(k)+'</span></div><div class="meta">'+(ev.ok?"可以邀请":escapeHtml(ev.reason))+'</div></div><button class="btn small '+(ev.ok?"primary":"")+'" '+(ev.ok?"":"disabled")+' onclick="inviteToLocation(\''+k+'\')">邀请</button></div>';
  }).join("");
  document.getElementById("inviteModal").classList.add("open");
}

function closeInviteModal(){document.getElementById("inviteModal").classList.remove("open");}

function inviteToLocation(loc){
  const ev=evaluateInvite(loc);if(!ev.ok){showToast(ev.reason,"error");return;}
  const start=state.minutes+20,end=start+60;
  state.activeInvite={location:loc,day:state.day,season:state.season,startMinutes:start,endMinutes:end,accepted:true,met:false,completed:false,missed:false};
  state.inviteHistory.push({loc:loc,day:state.dayLabel,start:start});
  if(!state.inviteBonusToday){addAffection(15);state.inviteBonusToday=true;}
  pushTurn("invite",makeInviteTurn(loc,0),{payload:{inviteLocation:loc,label:"邀请去"+loc}});
  state.memories.push("邀请Alex去"+loc+"，他答应了。约定 "+fmtTime(start));
  logTodayEvent("邀请Alex去"+loc);
  closeInviteModal();saveAll();renderAll();showToast("已约好：前往【"+loc+"】约会（"+fmtTime(start)+"）");
}

function giveGift(){
  if(state.giftsThisWeek>=2){showToast("本周送礼次数已满（2/2）。");return;}
  const sel=document.getElementById("giftSelect");if(!sel)return;
  const name=sel.value,g=GIFTS[name];
  if(!g){showToast("请先选择礼物。");return;}
  if((state.inventory[name]||0)<1){showToast("背包里没有「"+name+"」。","error");return;}
  state.inventory[name]--;
  state.giftsThisWeek++;
  if(state.giftedTypes.indexOf(name)<0)state.giftedTypes.push(name);
  const isBirthday=state.season==="夏"&&state.day===13;
  const delta=g.score*(isBirthday?8:1);
  addAffection(delta);
  state.memories.push("送Alex「"+name+"」（"+g.level+"），好感+"+delta);
  logTodayEvent("送Alex「"+name+"」（"+g.level+"）");
  pushTurn("gift",getGiftReaction(g.level,0),{payload:{giftName:name,giftLevel:g.level,label:"送出「"+name+"」"}});
  advanceTime(10,true);
  renderAll();
}

function doFarmWork(cost){
  if(state.stamina<cost){showToast("体力不够了，你喘得厉害，手腕也有点酸。先休息吧。");return;}
  state.stamina-=cost;
  const timeCost=state.subHealth?90:60;
  const gain=60+state.farmStage*40;
  state.money+=gain;
  if(Math.random()<0.6&&state.farmStage<3){state.farmStage++;if(state.farmStage===3)state.subHealth=false;}
  const stageName=["荒地","清理中","初步种植","稳定运转"][state.farmStage];
  state.memories.push("在农场劳作，进度到「"+stageName+"」，收入"+gain+"金");
  logTodayEvent("农场劳作，进度到"+stageName);
  advanceTime(timeCost,true);
  showToast("劳作完成。耗时"+timeCost+"分钟，体力-"+cost+"，金钱+"+gain+"。");
  saveAll();renderAll();
}

function rest(){state.stamina=Math.min(100,state.stamina+40);advanceTime(60);showToast("你歇了一会儿，呼吸慢慢平下来。");renderAll();}

function giveBouquet(){
  state.bouquet=true;state.dating=true;checkRelationshipStage();
  logTodayEvent("送花束确认恋爱");
  pushTurn("event",{narration:["河间大道的风把花束包装吹得轻响。"],dialogues:[{time:TIME_LABEL(state.minutes/60),text:"……你确定是给我的？",action:"他把花束抱在怀里，耳根有点热，视线落在旁边的树上。"}],innerOs:["她/他\n真的送了","我该怎么回话","别说错","这花\n不能弄坏","原来\n我也能\n被人选"]},{payload:{eventId:"bouquet",label:"送花束确认恋爱"}});
  saveAll();renderAll();
}

function tryTriggerHeartEvent(forceId){
  for(const ev of HEART_EVENTS){
    if(forceId&&ev.id!==forceId)continue;
    if(state.triggeredEvents.indexOf(ev.id)>=0)continue;
    if(state.heart<ev.heart)continue;
    if(ev.cond(state)){runHeartEvent(ev.id);return;}
  }
  showToast("当前没有满足条件的红心事件。检查季节、天气、时间和地点。");
}

function runHeartEvent(id){
  state.currentEvent=id;
  state._eventAge=0;
  if(state.triggeredEvents.indexOf(id)<0)state.triggeredEvents.push(id);
  const ev=HEART_EVENTS_BY_ID[id];
  pushTurn("event",getEventScript(id,0),{payload:{eventId:id,label:ev?ev.title:"红心事件"}});
  state.memories.push("触发事件："+(ev?ev.title:id));
  logTodayEvent("触发事件："+(ev?ev.title:id));
  const bonus=ev?Math.max(20,ev.heart*10):20;
  addAffection(bonus);
  saveAll();renderAll();
}

/* ============ 婚恋 / 节日 / 家人 / 商店 / 采集 / 成就 ============ */
function addDays(date,n){
  const r={year:date.year,season:date.season,day:date.day};
  for(let i=0;i<n;i++){
    r.day++;
    if(r.day>28){r.day=1;const idx=SEASONS.indexOf(r.season);r.season=SEASONS[(idx+1)%4];if(r.season==="春")r.year++;}
  }
  return r;
}
function propose(){
  if(!state.dating){showToast("要先确认恋爱关系（8心送花束）。","error");return;}
  if(state.heart<10){showToast("好感还不够（需10心）。","error");return;}
  if((state.inventory["美人鱼吊坠"]||0)<1){showToast("需要美人鱼吊坠（杂货店购买）。","error");return;}
  if(state.location!=="海滩"){showToast("求婚还是去【海滩】吧。","error");return;}
  state.inventory["美人鱼吊坠"]--;
  state.proposed=true;
  state.weddingDay=addDays({year:state.year,season:state.season,day:state.day},3);
  pushTurn("proposal",getProposalTurn(0),{payload:{label:"求婚"}});
  state.memories.push("在海滩向Alex求婚，他答应了。");
  logTodayEvent("求婚成功");
  addAffection(30);
  showToast("Alex答应了！婚礼将在 "+state.weddingDay.season+state.weddingDay.day+"日 举行。");
  renderAll();
}
function runWedding(){
  state.married=true;state.weddingDone=true;state.proposed=false;
  checkRelationshipStage();
  pushTurn("wedding",getWeddingTurn(0),{payload:{label:"婚礼"}});
  state.memories.push("和Alex举行了婚礼，成为家人。");
  logTodayEvent("举行婚礼");
  addAffection(50);
  showToast("你与 Alex 结为夫妻！");
}
function marriedDaily(){
  if(!state.married){showToast("你们还没有结婚。");return;}
  pushTurn("married",makeMarriedReply(0),{payload:{label:"婚后的日常"}});
  state.memories.push("婚后与Alex共度日常。");
  logTodayEvent("婚后日常");
  advanceTime(10);
}
function runFestival(id){
  const f=getFestival(state);
  if(!f){showToast("今天没有正在进行的节日。","error");return;}
  if(f.id!==id){showToast("现在不是这个节日。","error");return;}
  if(state.location!==f.location){showToast("节日在【"+f.location+"】，先过去吧。","error");return;}
  if(state.festivalDone.indexOf(id)>=0){showToast("你已经参加过"+f.name+"了。");return;}
  state.festivalDone.push(id);
  if(state.festivalAttended.indexOf(id)<0)state.festivalAttended.push(id);
  pushTurn("festival",makeFestivalTurn(id,0),{payload:{festivalId:id,label:"参加"+f.name}});
  state.memories.push("和Alex一起参加了"+f.name+"。");
  logTodayEvent("参加节日："+f.name);
  addAffection(30);
  advanceTime(60,true);
  renderAll();
}
function festivalAction(){
  const f=getFestival(state);
  if(!f){showToast("今天没有正在进行的节日。");return;}
  runFestival(f.id);
}
function talkToNpc(npcId){
  const npc=NPCS[npcId];if(!npc)return;
  if(state.location!=="Alex家"){showToast(npc.name+"在【Alex家】，先过去吧。");return;}
  if(state.npcTalked[npcId]){showToast("今天已经和"+npc.name+"聊过了。");return;}
  state.npcTalked[npcId]=true;
  state.npcAffection[npcId]=Math.min(500,(state.npcAffection[npcId]||0)+10);
  pushTurn("npc",makeNpcReply(npcId,0),{payload:{npcId:npcId,label:"和"+npc.name+"说话"}});
  state.memories.push("和"+npc.name+"聊了聊。");
  logTodayEvent("和"+npc.name+"说话");
  advanceTime(10,true);
  renderAll();
}
function buyItem(name){
  const item=SHOP.filter(x=>x.name===name)[0];if(!item)return;
  if(state.location!=="鹈鹕镇"){showToast("杂货店在【鹈鹕镇】。");return;}
  if(item.cond&&!item.cond(state)){showToast("现在还不卖这个。","error");return;}
  if(state.money<item.price){showToast("钱不够（需 "+item.price+" 金）。","error");return;}
  state.money-=item.price;
  state.inventory[name]=(state.inventory[name]||0)+1;
  state.memories.push("在杂货店买了「"+name+"」。");
  logTodayEvent("购买了"+name);
  advanceTime(10,true);
  renderAll();
  showToast("买到「"+name+"」。");
}
function forage(){
  const table=FORAGE[state.location];
  if(!table){showToast("这里没什么可采的。","error");return;}
  if(state.stamina<5){showToast("太累了，先休息。","error");return;}
  const total=table.reduce((a,b)=>a+b.w,0);
  let r=Math.random()*total,pick=table[0];
  for(const it of table){r-=it.w;if(r<0){pick=it;break;}}
  state.stamina-=5;
  state.inventory[pick.name]=(state.inventory[pick.name]||0)+1;
  state.memories.push("采集到"+pick.name+"。");
  logTodayEvent("采集到"+pick.name);
  advanceTime(30,true);
  renderAll();
  showToast("你在【"+state.location+"】采到了「"+pick.name+"」。");
}
function checkAchievements(){
  if(!Array.isArray(state.achievements))state.achievements=[];
  let changed=false;
  ACHIEVEMENTS.forEach(a=>{
    if(state.achievements.indexOf(a.id)>=0)return;
    let ok=false;try{ok=!!a.check(state);}catch(e){ok=false;}
    if(ok){state.achievements.push(a.id);changed=true;showToast("成就解锁："+a.name);state.memories.push("成就解锁："+a.name);}
  });
  if(changed)saveAll();
}
