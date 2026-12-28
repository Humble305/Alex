"use strict";
/* js/store.js — 本地存储、存档读写、状态迁移与保存 */
/* ============ 存储层（返回布尔值告知调用方是否成功） ============ */
const store={
  mem:{},
  get(k){try{return localStorage.getItem(k);}catch(e){return this.mem[k]??null;}},
  set(k,v){try{localStorage.setItem(k,v);return true;}catch(e){this.mem[k]=v;return false;}},
  remove(k){try{localStorage.removeItem(k);}catch(e){delete this.mem[k];}}
};
try{localStorage.setItem("__test","1");localStorage.removeItem("__test");}
catch(e){showErr("当前打开方式限制了本地存储，进度可能无法保存。建议用 Safari / Chrome / Edge 打开。");}

let state=loadState()||JSON.parse(JSON.stringify(DEFAULT_STATE));
let settings=loadSettings()||Object.assign({},SETTINGS_DEFAULT);
function loadState(){try{const r=store.get("stardew_alex_state");return r?JSON.parse(r):null}catch(e){return null}}
function loadSettings(){try{const r=store.get("stardew_alex_settings");return r?Object.assign({},SETTINGS_DEFAULT,JSON.parse(r)):null}catch(e){return null}}

/* ============ 默认值补全 + v1 → v2 迁移 ============ */
function ensureStateDefaults(){
  if(state.schemaVersion===undefined) state.schemaVersion=1;
  if(!Array.isArray(state.chatHistory))state.chatHistory=[];
  if(!Array.isArray(state.unlockedLocations))state.unlockedLocations=INITIAL_LOCATIONS.slice();
  if(!Array.isArray(state.mapSeen))state.mapSeen=[];
  if(state.activeInvite===undefined)state.activeInvite=null;
  if(!Array.isArray(state.inviteHistory))state.inviteHistory=[];
  if(state.inviteBonusToday===undefined)state.inviteBonusToday=false;
  if(!Array.isArray(state.diaryEntries))state.diaryEntries=[];
  if(!Array.isArray(state.todayEvents))state.todayEvents=[];
  if(!state.unlockedLocations.length)state.unlockedLocations=INITIAL_LOCATIONS.slice();
  if(LOCATIONS[state.location]&&state.unlockedLocations.indexOf(state.location)<0)state.unlockedLocations.push(state.location);
  if(state.schemaVersion<2){
    state.schemaVersion=2;
    if(typeof state.stamina!=="number") state.stamina=60;
    if(state._eventAge===undefined) state._eventAge=999;
    if(state.currentEvent===undefined) state.currentEvent=null;
  }
  if(state.schemaVersion<3){
    state.schemaVersion=3;
  }
  if(state.proposed===undefined) state.proposed=false;
  if(state.weddingDay===undefined) state.weddingDay=null;
  if(state.weddingDone===undefined) state.weddingDone=false;
  if(!state.npcAffection) state.npcAffection={george:0,evelyn:0};
  if(typeof state.npcAffection.george!=="number") state.npcAffection.george=0;
  if(typeof state.npcAffection.evelyn!=="number") state.npcAffection.evelyn=0;
  if(!state.npcTalked) state.npcTalked={george:false,evelyn:false};
  if(!state.inventory) state.inventory={苹果:1};
  if(!Array.isArray(state.giftedTypes)) state.giftedTypes=[];
  if(!Array.isArray(state.festivalAttended)) state.festivalAttended=[];
  if(!Array.isArray(state.festivalDone)) state.festivalDone=[];
  if(!Array.isArray(state.achievements)) state.achievements=[];
  if(state.activeChar===undefined) state.activeChar="alex";
  if(!state.expressions) state.expressions={alex:"normal",george:"normal",evelyn:"normal"};
  if(state.expression!==undefined){state.expressions.alex=state.expression;delete state.expression;}
  if(state._eventAge===undefined) state._eventAge=999;
  if(state.currentEvent===undefined) state.currentEvent=null;
}

/* ============ 存档截断 + 保存 ============ */
function trimState(){
  if(state.memories.length>200) state.memories=state.memories.slice(-200);
  if(state.chatHistory.length>120) state.chatHistory=state.chatHistory.slice(-120);
  if(state.dailyLogs.length>60) state.dailyLogs=state.dailyLogs.slice(-60);
  if(state.inviteHistory.length>30) state.inviteHistory=state.inviteHistory.slice(-30);
  if(state.todayEvents.length>24) state.todayEvents=state.todayEvents.slice(-24);
}
function saveAll(){
  trimState();
  let json=JSON.stringify(state);
  if(json.length>3*1024*1024){
    state.chatHistory=state.chatHistory.slice(-60);
    state.memories=state.memories.slice(-80);
    json=JSON.stringify(state);
    showToast("存档体积过大，已自动裁剪旧记录。","error");
  }
  const ok1=store.set("stardew_alex_state",json);
  const ok2=store.set("stardew_alex_settings",JSON.stringify(settings));
  if(!ok1||!ok2) showToast("存档保存失败：localStorage 已满。建议导出存档后重置。","error");
}
function escapeHtml(str){return String(str).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));}

function logTodayEvent(text){
  if(!text)return;
  if(!Array.isArray(state.todayEvents))state.todayEvents=[];
  if(text.indexOf("农场劳作，进度到")===0)state.todayEvents=state.todayEvents.filter(x=>x.indexOf("农场劳作，进度到")!==0);
  if(text.indexOf("和Alex说话")===0&&state.todayEvents.some(x=>x.indexOf("和Alex说话")===0))return;
  if(state.todayEvents.indexOf(text)>=0)return;
  state.todayEvents.push(text);
  if(state.todayEvents.length>24)state.todayEvents=state.todayEvents.slice(-24);
}
